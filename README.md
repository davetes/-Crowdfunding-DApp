# Crowdfunding DApp

A decentralized crowdfunding platform built with Solidity, Hardhat, Next.js, and ethers.js. This DApp allows users to create campaigns, contribute ETH, set up reward tiers, withdraw funds, and request refunds.

## Features

- 🚀 **Campaign Creation**: Create crowdfunding campaigns with goals, deadlines, and descriptions
- 💰 **ETH Contributions**: Contribute to campaigns using MetaMask
- 🎁 **Reward Tiers**: Set up multiple reward tiers for different contribution amounts
- 💸 **Withdrawals**: Campaign creators can withdraw funds when goals are reached
- 🔄 **Refunds**: Contributors can request refunds if campaign goals aren't met
- 📊 **Real-time Tracking**: Live updates of campaign progress and contributions
- 🎨 **Modern UI**: Beautiful, responsive design with gradient backgrounds

## Tech Stack

- **Smart Contracts**: Solidity ^0.8.20
- **Development Framework**: Hardhat
- **Frontend**: Next.js 14
- **Blockchain Interaction**: ethers.js v6
- **Wallet Integration**: MetaMask

## Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- MetaMask browser extension
- Git

## Installation

1. Clone the repository:
```bash
git clone <your-repo-url>
cd DApp
```

2. Install dependencies:
```bash
npm install
```

3. Compile the smart contracts:
```bash
npm run compile
```

## Running the Application

### 1. Start Hardhat Local Network

In one terminal, start a local Hardhat node:
```bash
npm run node
```

This will start a local blockchain network and display a list of accounts with private keys.

### 2. Deploy the Contract

In another terminal, deploy the contract to the local network:
```bash
npm run deploy:local
```

This will:
- Deploy the Crowdfunding contract
- Save the contract address to `frontend/contracts/contract-address.json`
- Save the ABI to `frontend/contracts/Crowdfunding.json`

### 3. Start the Frontend

In a third terminal, start the Next.js development server:
```bash
npm run dev
```

The application will be available at `http://localhost:3000`

## Usage

### Connecting MetaMask

1. Open the application in your browser
2. Click "Connect Wallet"
3. Approve the connection in MetaMask
4. If using local network, add the Hardhat network to MetaMask:
   - Network Name: Hardhat Local
   - RPC URL: http://127.0.0.1:8545
   - Chain ID: 1337
   - Currency Symbol: ETH

### Creating a Campaign

1. Click "Create Campaign" button
2. Fill in the form:
   - Title: Campaign name
   - Description: Detailed description
   - Goal: Funding goal in ETH
   - Deadline: Campaign end date
   - Reward Tiers: Add reward tiers with amounts and descriptions
3. Click "Create Campaign"
4. Confirm the transaction in MetaMask

### Contributing to a Campaign

1. Browse available campaigns
2. Click "Contribute" on a campaign
3. Enter the contribution amount
4. Optionally select a reward tier
5. Confirm the transaction in MetaMask

### Withdrawing Funds (Campaign Creator)

1. Wait for the campaign deadline to pass
2. Ensure the goal was reached
3. Click "Withdraw" button
4. Confirm the transaction in MetaMask

### Requesting a Refund

1. Wait for the campaign deadline to pass
2. Ensure the goal was NOT reached
3. Click "Request Refund" button
4. Confirm the transaction in MetaMask

## Project Structure

```
DApp/
├── contracts/          # Solidity smart contracts
│   └── Crowdfunding.sol
├── scripts/            # Deployment scripts
│   └── deploy.js
├── frontend/           # Next.js frontend
│   ├── pages/          # Next.js pages
│   │   ├── _app.js
│   │   └── index.js
│   ├── styles/         # CSS styles
│   │   └── globals.css
│   └── contracts/      # Contract ABIs and addresses
├── artifacts/          # Compiled contracts (generated)
├── cache/             # Hardhat cache (generated)
├── hardhat.config.js  # Hardhat configuration
├── next.config.js     # Next.js configuration
└── package.json       # Dependencies
```

## Smart Contract Functions

### Campaign Management
- `createCampaign()`: Create a new crowdfunding campaign
- `getCampaign()`: Get campaign details
- `getAllCampaigns()`: Get all campaigns

### Contributions
- `contribute()`: Contribute ETH to a campaign
- `getCampaignContributions()`: Get all contributions for a campaign
- `getUserContribution()`: Get user's contribution to a campaign

### Rewards
- `getCampaignRewards()`: Get reward tiers for a campaign

### Fund Management
- `withdrawFunds()`: Withdraw funds (campaign creator only)
- `requestRefund()`: Request a refund if goal not met

## Security Features

- Minimum contribution amount (0.001 ETH)
- Deadline validation
- Goal validation
- Creator-only withdrawals
- Refund eligibility checks
- Reentrancy protection

## Development

### Running Tests
```bash
npm test
```

### Compiling Contracts
```bash
npm run compile
```

### Building for Production
```bash
npm run build
npm start
```

## Troubleshooting

### MetaMask Connection Issues
- Ensure MetaMask is installed and unlocked
- Check that you're on the correct network
- Try refreshing the page

### Contract Deployment Issues
- Ensure Hardhat node is running
- Check that contracts are compiled
- Verify network configuration in `hardhat.config.js`

### Frontend Issues
- Clear browser cache
- Check browser console for errors
- Ensure contract address is correct in `frontend/contracts/contract-address.json`

## License

MIT

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.


