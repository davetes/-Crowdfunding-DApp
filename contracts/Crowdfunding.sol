// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract Crowdfunding {
    struct Campaign {
        uint256 id;
        address creator;
        string title;
        string description;
        uint256 goal;
        uint256 deadline;
        uint256 totalRaised;
        bool isActive;
        bool goalReached;
    }

    struct RewardTier {
        uint256 amount;
        string description;
        bool exists;
    }

    struct Contribution {
        address contributor;
        uint256 amount;
        uint256 timestamp;
        uint256 rewardTier;
    }

    mapping(uint256 => Campaign) public campaigns;
    mapping(uint256 => RewardTier[]) public campaignRewards;
    mapping(uint256 => Contribution[]) public campaignContributions;
    mapping(uint256 => mapping(address => uint256)) public contributionsByUser;
    mapping(address => uint256[]) public userCampaigns;

    uint256 public campaignCount;
    uint256 public constant MIN_CONTRIBUTION = 0.001 ether;

    event CampaignCreated(
        uint256 indexed campaignId,
        address indexed creator,
        string title,
        uint256 goal,
        uint256 deadline
    );

    event ContributionMade(
        uint256 indexed campaignId,
        address indexed contributor,
        uint256 amount,
        uint256 rewardTier
    );

    event FundsWithdrawn(
        uint256 indexed campaignId,
        address indexed creator,
        uint256 amount
    );

    event RefundIssued(
        uint256 indexed campaignId,
        address indexed contributor,
        uint256 amount
    );

    modifier campaignExists(uint256 _campaignId) {
        require(_campaignId < campaignCount, "Campaign does not exist");
        _;
    }

    modifier onlyCreator(uint256 _campaignId) {
        require(
            campaigns[_campaignId].creator == msg.sender,
            "Only creator can perform this action"
        );
        _;
    }

    function createCampaign(
        string memory _title,
        string memory _description,
        uint256 _goal,
        uint256 _deadline,
        uint256[] memory _rewardAmounts,
        string[] memory _rewardDescriptions
    ) public returns (uint256) {
        require(_goal > 0, "Goal must be greater than 0");
        require(
            _deadline > block.timestamp,
            "Deadline must be in the future"
        );
        require(
            _rewardAmounts.length == _rewardDescriptions.length,
            "Reward arrays must have same length"
        );

        uint256 campaignId = campaignCount;
        campaigns[campaignId] = Campaign({
            id: campaignId,
            creator: msg.sender,
            title: _title,
            description: _description,
            goal: _goal,
            deadline: _deadline,
            totalRaised: 0,
            isActive: true,
            goalReached: false
        });

        // Add reward tiers
        for (uint256 i = 0; i < _rewardAmounts.length; i++) {
            campaignRewards[campaignId].push(
                RewardTier({
                    amount: _rewardAmounts[i],
                    description: _rewardDescriptions[i],
                    exists: true
                })
            );
        }

        userCampaigns[msg.sender].push(campaignId);
        campaignCount++;

        emit CampaignCreated(campaignId, msg.sender, _title, _goal, _deadline);
        return campaignId;
    }

    function contribute(uint256 _campaignId, uint256 _rewardTier)
        public
        payable
        campaignExists(_campaignId)
    {
        Campaign storage campaign = campaigns[_campaignId];
        require(campaign.isActive, "Campaign is not active");
        require(
            block.timestamp < campaign.deadline,
            "Campaign deadline has passed"
        );
        require(msg.value >= MIN_CONTRIBUTION, "Contribution too small");

        if (_rewardTier < campaignRewards[_campaignId].length) {
            RewardTier memory tier = campaignRewards[_campaignId][_rewardTier];
            require(msg.value >= tier.amount, "Insufficient amount for reward tier");
        }

        campaign.totalRaised += msg.value;
        contributionsByUser[_campaignId][msg.sender] += msg.value;

        campaignContributions[_campaignId].push(
            Contribution({
                contributor: msg.sender,
                amount: msg.value,
                timestamp: block.timestamp,
                rewardTier: _rewardTier
            })
        );

        if (campaign.totalRaised >= campaign.goal && !campaign.goalReached) {
            campaign.goalReached = true;
        }

        emit ContributionMade(_campaignId, msg.sender, msg.value, _rewardTier);
    }

    function withdrawFunds(uint256 _campaignId)
        public
        campaignExists(_campaignId)
        onlyCreator(_campaignId)
    {
        Campaign storage campaign = campaigns[_campaignId];
        require(campaign.goalReached, "Goal not reached");
        require(
            block.timestamp >= campaign.deadline,
            "Campaign deadline not reached"
        );
        require(campaign.totalRaised > 0, "No funds to withdraw");

        uint256 amount = campaign.totalRaised;
        campaign.totalRaised = 0;
        campaign.isActive = false;

        (bool success, ) = payable(msg.sender).call{value: amount}("");
        require(success, "Withdrawal failed");

        emit FundsWithdrawn(_campaignId, msg.sender, amount);
    }

    function requestRefund(uint256 _campaignId)
        public
        campaignExists(_campaignId)
    {
        Campaign storage campaign = campaigns[_campaignId];
        require(
            block.timestamp >= campaign.deadline,
            "Campaign deadline not reached"
        );
        require(!campaign.goalReached, "Goal was reached, no refunds");
        require(
            contributionsByUser[_campaignId][msg.sender] > 0,
            "No contributions to refund"
        );

        uint256 refundAmount = contributionsByUser[_campaignId][msg.sender];
        contributionsByUser[_campaignId][msg.sender] = 0;

        (bool success, ) = payable(msg.sender).call{value: refundAmount}("");
        require(success, "Refund failed");

        emit RefundIssued(_campaignId, msg.sender, refundAmount);
    }

    function getCampaign(uint256 _campaignId)
        public
        view
        campaignExists(_campaignId)
        returns (
            uint256 id,
            address creator,
            string memory title,
            string memory description,
            uint256 goal,
            uint256 deadline,
            uint256 totalRaised,
            bool isActive,
            bool goalReached
        )
    {
        Campaign memory campaign = campaigns[_campaignId];
        return (
            campaign.id,
            campaign.creator,
            campaign.title,
            campaign.description,
            campaign.goal,
            campaign.deadline,
            campaign.totalRaised,
            campaign.isActive,
            campaign.goalReached
        );
    }

    function getCampaignRewards(uint256 _campaignId)
        public
        view
        campaignExists(_campaignId)
        returns (RewardTier[] memory)
    {
        return campaignRewards[_campaignId];
    }

    function getCampaignContributions(uint256 _campaignId)
        public
        view
        campaignExists(_campaignId)
        returns (Contribution[] memory)
    {
        return campaignContributions[_campaignId];
    }

    function getUserContribution(uint256 _campaignId, address _user)
        public
        view
        campaignExists(_campaignId)
        returns (uint256)
    {
        return contributionsByUser[_campaignId][_user];
    }

    function getAllCampaigns() public view returns (Campaign[] memory) {
        Campaign[] memory allCampaigns = new Campaign[](campaignCount);
        for (uint256 i = 0; i < campaignCount; i++) {
            allCampaigns[i] = campaigns[i];
        }
        return allCampaigns;
    }
}


