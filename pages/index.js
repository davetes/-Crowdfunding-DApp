import { useState, useEffect } from 'react';
import Head from 'next/head';
import { ethers } from 'ethers';
import CrowdfundingABI from '../frontend/contracts/Crowdfunding.json';
import contractAddress from '../frontend/contracts/contract-address.json';

export default function Home() {
  const [account, setAccount] = useState('');
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [contract, setContract] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showContributeModal, setShowContributeModal] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState(null);

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    goal: '',
    deadline: '',
    rewardAmounts: [''],
    rewardDescriptions: ['']
  });

  useEffect(() => {
    checkWalletConnection();
  }, []);

  useEffect(() => {
    if (contract) {
      loadCampaigns();
      // Set up event listeners for real-time updates
      setupEventListeners();
    }
  }, [contract]);

  const checkWalletConnection = async () => {
    if (typeof window.ethereum !== 'undefined') {
      try {
        const accounts = await window.ethereum.request({
          method: 'eth_accounts',
        });
        if (accounts.length > 0) {
          await connectWallet();
        }
      } catch (err) {
        console.error('Error checking wallet:', err);
      }
    }
    setLoading(false);
  };

  const connectWallet = async () => {
    try {
      if (typeof window.ethereum === 'undefined') {
        setError('Please install MetaMask!');
        return;
      }

      const provider = new ethers.BrowserProvider(window.ethereum);
      const accounts = await provider.send('eth_requestAccounts', []);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(
        contractAddress.address,
        CrowdfundingABI.abi,
        signer
      );

      setProvider(provider);
      setSigner(signer);
      setContract(contract);
      setAccount(accounts[0]);
      setError('');

      // Listen for account changes
      window.ethereum.on('accountsChanged', (accounts) => {
        if (accounts.length > 0) {
          setAccount(accounts[0]);
          connectWallet();
        } else {
          setAccount('');
          setProvider(null);
          setSigner(null);
          setContract(null);
        }
      });

      // Listen for chain changes
      window.ethereum.on('chainChanged', () => {
        window.location.reload();
      });
    } catch (err) {
      console.error('Error connecting wallet:', err);
      setError('Failed to connect wallet');
    }
  };

  const setupEventListeners = () => {
    if (!contract) return;

    contract.on('CampaignCreated', (campaignId, creator, title) => {
      console.log('New campaign created:', campaignId);
      loadCampaigns();
    });

    contract.on('ContributionMade', (campaignId, contributor, amount) => {
      console.log('New contribution:', campaignId, amount);
      loadCampaigns();
    });

    contract.on('FundsWithdrawn', (campaignId) => {
      console.log('Funds withdrawn:', campaignId);
      loadCampaigns();
    });

    contract.on('RefundIssued', (campaignId) => {
      console.log('Refund issued:', campaignId);
      loadCampaigns();
    });
  };

  const loadCampaigns = async () => {
    try {
      if (!contract) return;
      const allCampaigns = await contract.getAllCampaigns();
      const campaignsWithDetails = await Promise.all(
        allCampaigns.map(async (campaign) => {
          const rewards = await contract.getCampaignRewards(campaign.id);
          const contributions = await contract.getCampaignContributions(campaign.id);
          let userContribution = ethers.parseEther('0');
          if (account) {
            userContribution = await contract.getUserContribution(campaign.id, account);
          }
          return {
            id: campaign.id.toString(),
            creator: campaign.creator,
            title: campaign.title,
            description: campaign.description,
            goal: campaign.goal.toString(),
            deadline: campaign.deadline.toString(),
            totalRaised: campaign.totalRaised.toString(),
            isActive: campaign.isActive,
            goalReached: campaign.goalReached,
            rewards,
            contributions: contributions.length,
            userContribution: userContribution.toString()
          };
        })
      );
      setCampaigns(campaignsWithDetails);
    } catch (err) {
      console.error('Error loading campaigns:', err);
      setError('Failed to load campaigns');
    }
  };

  const handleCreateCampaign = async (e) => {
    e.preventDefault();
    try {
      if (!contract) {
        setError('Please connect your wallet first');
        return;
      }

      setError('');
      setSuccess('Creating campaign...');

      const goal = ethers.parseEther(formData.goal);
      const deadline = Math.floor(new Date(formData.deadline).getTime() / 1000);
      
      const rewardAmounts = formData.rewardAmounts
        .filter(amount => amount.trim() !== '')
        .map(amount => ethers.parseEther(amount));
      
      const rewardDescriptions = formData.rewardDescriptions
        .filter(desc => desc.trim() !== '');

      const tx = await contract.createCampaign(
        formData.title,
        formData.description,
        goal,
        deadline,
        rewardAmounts,
        rewardDescriptions
      );

      await tx.wait();
      setSuccess('Campaign created successfully!');
      setShowCreateModal(false);
      setFormData({
        title: '',
        description: '',
        goal: '',
        deadline: '',
        rewardAmounts: [''],
        rewardDescriptions: ['']
      });
      loadCampaigns();
    } catch (err) {
      console.error('Error creating campaign:', err);
      setError(err.reason || 'Failed to create campaign');
      setSuccess('');
    }
  };

  const handleContribute = async (campaignId, amount, rewardTier) => {
    try {
      if (!contract) {
        setError('Please connect your wallet first');
        return;
      }

      setError('');
      setSuccess('Processing contribution...');

      const tx = await contract.contribute(campaignId, rewardTier, {
        value: ethers.parseEther(amount)
      });

      await tx.wait();
      setSuccess('Contribution successful!');
      setShowContributeModal(false);
      loadCampaigns();
    } catch (err) {
      console.error('Error contributing:', err);
      setError(err.reason || 'Failed to contribute');
      setSuccess('');
    }
  };

  const handleWithdraw = async (campaignId) => {
    try {
      if (!contract) {
        setError('Please connect your wallet first');
        return;
      }

      setError('');
      setSuccess('Withdrawing funds...');

      const tx = await contract.withdrawFunds(campaignId);
      await tx.wait();
      setSuccess('Funds withdrawn successfully!');
      loadCampaigns();
    } catch (err) {
      console.error('Error withdrawing:', err);
      setError(err.reason || 'Failed to withdraw funds');
      setSuccess('');
    }
  };

  const handleRefund = async (campaignId) => {
    try {
      if (!contract) {
        setError('Please connect your wallet first');
        return;
      }

      setError('');
      setSuccess('Processing refund...');

      const tx = await contract.requestRefund(campaignId);
      await tx.wait();
      setSuccess('Refund processed successfully!');
      loadCampaigns();
    } catch (err) {
      console.error('Error requesting refund:', err);
      setError(err.reason || 'Failed to process refund');
      setSuccess('');
    }
  };

  const addRewardTier = () => {
    setFormData({
      ...formData,
      rewardAmounts: [...formData.rewardAmounts, ''],
      rewardDescriptions: [...formData.rewardDescriptions, '']
    });
  };

  const removeRewardTier = (index) => {
    setFormData({
      ...formData,
      rewardAmounts: formData.rewardAmounts.filter((_, i) => i !== index),
      rewardDescriptions: formData.rewardDescriptions.filter((_, i) => i !== index)
    });
  };

  const formatAddress = (address) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const formatEther = (value) => {
    return ethers.formatEther(value);
  };

  const formatDate = (timestamp) => {
    return new Date(Number(timestamp) * 1000).toLocaleDateString();
  };

  const getProgress = (raised, goal) => {
    const progress = (Number(raised) / Number(goal)) * 100;
    return Math.min(progress, 100);
  };

  const isDeadlinePassed = (deadline) => {
    return Date.now() / 1000 > Number(deadline);
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <>
      <Head>
        <title>Crowdfunding DApp</title>
        <meta name="description" content="Decentralized crowdfunding platform" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <div className="header">
        <div className="header-content">
          <div className="logo">🚀 Crowdfunding DApp</div>
          {account ? (
            <div className="wallet-info">
              <span className="wallet-address">{formatAddress(account)}</span>
              <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
                Create Campaign
              </button>
            </div>
          ) : (
            <button className="wallet-button" onClick={connectWallet}>
              Connect Wallet
            </button>
          )}
        </div>
      </div>

      <div className="container">
        {error && <div className="error">{error}</div>}
        {success && <div className="success">{success}</div>}

        <h1 style={{ color: 'white', marginBottom: '30px', textAlign: 'center' }}>
          Active Campaigns
        </h1>

        {campaigns.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '60px' }}>
            <p style={{ fontSize: '18px', color: '#666' }}>
              No campaigns yet. {account && 'Create the first one!'}
            </p>
          </div>
        ) : (
          <div className="grid">
            {campaigns.map((campaign) => (
              <div key={campaign.id} className="card campaign-card">
                <div className="campaign-header">
                  <div>
                    <h2 className="campaign-title">{campaign.title}</h2>
                    <p style={{ fontSize: '14px', color: '#999' }}>
                      by {formatAddress(campaign.creator)}
                    </p>
                  </div>
                </div>
                <p className="campaign-description">{campaign.description}</p>
                
                <div className="campaign-stats">
                  <div className="stat">
                    <div className="stat-label">Raised</div>
                    <div className="stat-value">{formatEther(campaign.totalRaised)} ETH</div>
                  </div>
                  <div className="stat">
                    <div className="stat-label">Goal</div>
                    <div className="stat-value">{formatEther(campaign.goal)} ETH</div>
                  </div>
                  <div className="stat">
                    <div className="stat-label">Deadline</div>
                    <div className="stat-value">{formatDate(campaign.deadline)}</div>
                  </div>
                  <div className="stat">
                    <div className="stat-label">Contributors</div>
                    <div className="stat-value">{campaign.contributions}</div>
                  </div>
                </div>

                <div className="progress-bar">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${getProgress(campaign.totalRaised, campaign.goal)}%`
                    }}
                  />
                </div>

                {campaign.rewards && campaign.rewards.length > 0 && (
                  <div className="reward-tiers">
                    <strong style={{ display: 'block', marginBottom: '12px' }}>Reward Tiers:</strong>
                    {campaign.rewards.map((reward, idx) => (
                      <div key={idx} className="reward-tier">
                        <div className="reward-amount">{formatEther(reward.amount)} ETH</div>
                        <div className="reward-description">{reward.description}</div>
                      </div>
                    ))}
                  </div>
                )}

                {Number(campaign.userContribution) > 0 && (
                  <div style={{ marginBottom: '12px', padding: '8px', background: '#d4edda', borderRadius: '6px' }}>
                    <strong>Your Contribution:</strong> {formatEther(campaign.userContribution)} ETH
                  </div>
                )}

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '16px' }}>
                  {campaign.isActive && !isDeadlinePassed(campaign.deadline) && (
                    <button
                      className="btn btn-primary"
                      onClick={() => {
                        setSelectedCampaign(campaign);
                        setShowContributeModal(true);
                      }}
                    >
                      Contribute
                    </button>
                  )}
                  {campaign.creator.toLowerCase() === account?.toLowerCase() &&
                    campaign.goalReached &&
                    isDeadlinePassed(campaign.deadline) && (
                      <button
                        className="btn btn-success"
                        onClick={() => handleWithdraw(campaign.id)}
                      >
                        Withdraw
                      </button>
                    )}
                  {!campaign.goalReached &&
                    isDeadlinePassed(campaign.deadline) &&
                    Number(campaign.userContribution) > 0 && (
                      <button
                        className="btn btn-danger"
                        onClick={() => handleRefund(campaign.id)}
                      >
                        Request Refund
                      </button>
                    )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Campaign Modal */}
      {showCreateModal && (
        <div className="modal" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Campaign</h2>
              <button
                className="close-button"
                onClick={() => setShowCreateModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCreateCampaign}>
              <div className="form-group">
                <label className="form-label">Title</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Goal (ETH)</label>
                <input
                  type="number"
                  step="0.001"
                  className="form-input"
                  value={formData.goal}
                  onChange={(e) =>
                    setFormData({ ...formData, goal: e.target.value })
                  }
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Deadline</label>
                <input
                  type="datetime-local"
                  className="form-input"
                  value={formData.deadline}
                  onChange={(e) =>
                    setFormData({ ...formData, deadline: e.target.value })
                  }
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Reward Tiers</label>
                {formData.rewardAmounts.map((amount, idx) => (
                  <div key={idx} style={{ marginBottom: '12px' }}>
                    <div style={{ display: 'flex', gap: '10px', marginBottom: '8px' }}>
                      <input
                        type="number"
                        step="0.001"
                        placeholder="Amount (ETH)"
                        className="form-input"
                        style={{ flex: 1 }}
                        value={amount}
                        onChange={(e) => {
                          const newAmounts = [...formData.rewardAmounts];
                          newAmounts[idx] = e.target.value;
                          setFormData({ ...formData, rewardAmounts: newAmounts });
                        }}
                      />
                      {formData.rewardAmounts.length > 1 && (
                        <button
                          type="button"
                          className="btn btn-danger"
                          onClick={() => removeRewardTier(idx)}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      placeholder="Reward description"
                      className="form-input"
                      value={formData.rewardDescriptions[idx]}
                      onChange={(e) => {
                        const newDescriptions = [...formData.rewardDescriptions];
                        newDescriptions[idx] = e.target.value;
                        setFormData({ ...formData, rewardDescriptions: newDescriptions });
                      }}
                    />
                  </div>
                ))}
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={addRewardTier}
                >
                  Add Reward Tier
                </button>
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                Create Campaign
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Contribute Modal */}
      {showContributeModal && selectedCampaign && (
        <div className="modal" onClick={() => setShowContributeModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Contribute to {selectedCampaign.title}</h2>
              <button
                className="close-button"
                onClick={() => setShowContributeModal(false)}
              >
                ×
              </button>
            </div>
            <ContributeForm
              campaign={selectedCampaign}
              onContribute={handleContribute}
            />
          </div>
        </div>
      )}
    </>
  );
}

function ContributeForm({ campaign, onContribute }) {
  const [amount, setAmount] = useState('');
  const [selectedTier, setSelectedTier] = useState(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!amount || Number(amount) <= 0) {
      alert('Please enter a valid amount');
      return;
    }
    onContribute(campaign.id, amount, selectedTier || 0);
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="form-group">
        <label className="form-label">Amount (ETH)</label>
        <input
          type="number"
          step="0.001"
          className="form-input"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          min="0.001"
          required
        />
      </div>
      {campaign.rewards && campaign.rewards.length > 0 && (
        <div className="form-group">
          <label className="form-label">Select Reward Tier (Optional)</label>
          <select
            className="form-input"
            value={selectedTier || ''}
            onChange={(e) => setSelectedTier(e.target.value ? Number(e.target.value) : null)}
          >
            <option value="">No reward tier</option>
            {campaign.rewards.map((reward, idx) => (
              <option key={idx} value={idx}>
                {ethers.formatEther(reward.amount)} ETH - {reward.description}
              </option>
            ))}
          </select>
        </div>
      )}
      <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
        Contribute
      </button>
    </form>
  );
}

