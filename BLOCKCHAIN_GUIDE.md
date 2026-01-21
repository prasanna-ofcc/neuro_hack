# Blockchain Provenance Integration Guide

## Overview
This project now includes blockchain-based drug provenance tracking using Ethereum smart contracts deployed on Polygon Mumbai testnet.

## Features Implemented
✓ Smart contract for immutable batch tracking (DrugProvenance.sol)
✓ Blockchain utility functions with ethers.js
✓ QR code generation and scanning
✓ Drug batch registration UI
✓ Batch ownership transfer
✓ Complete provenance history viewer
✓ MetaMask wallet integration
✓ Supabase database sync

## Prerequisites
1. **MetaMask Wallet**: Install from https://metamask.io
2. **Polygon Mumbai Testnet**: 
   - Network: Polygon Mumbai
   - RPC: https://rpc-mumbai.maticvigil.com
   - Chain ID: 80001
3. **Test MATIC**: Get free testnet tokens from https://faucet.polygon.technology

## Setup Instructions

### 1. Database Setup
Run the SQL script in Supabase SQL Editor:
```bash
# File: supabase_drug_batches.sql
```
This creates the `drug_batches` table with proper indexes and RLS policies.

### 2. Deploy Smart Contract

#### Option A: Using Remix IDE (Easiest)
1. Go to https://remix.ethereum.org
2. Create new file: `DrugProvenance.sol`
3. Copy contents from `contracts/DrugProvenance.sol`
4. Compile with Solidity 0.8.20
5. Switch to "Deploy & Run Transactions"
6. Environment: "Injected Provider - MetaMask"
7. Connect MetaMask (ensure Mumbai network selected)
8. Click "Deploy" and confirm transaction
9. **COPY THE CONTRACT ADDRESS** (e.g., 0xABC123...)

#### Option B: Using Hardhat (Advanced)
```bash
npm install --save-dev hardhat @nomicfoundation/hardhat-toolbox
npx hardhat init

# Copy contract to contracts/DrugProvenance.sol
# Configure hardhat.config.js for Mumbai
# Create deployment script
npx hardhat run scripts/deploy.js --network mumbai
```

### 3. Update Frontend Configuration
Edit `src/utils/blockchain.ts`:
```typescript
// Line 18: Replace with your deployed contract address
const CONTRACT_ADDRESS = '0xYOUR_CONTRACT_ADDRESS_HERE';
```

### 4. Run the Application
```bash
npm run dev
```
Navigate to: http://localhost:5173

### 5. Using the Provenance System

#### For Manufacturers (Register Batch)
1. Click "Connect Wallet" in Drug Provenance page
2. Approve MetaMask connection to Polygon Mumbai
3. Fill in batch details:
   - Batch ID (e.g., BATCH-2024-001)
   - Drug Name
   - Manufacturer
   - Manufacture Date
   - Expiry Date
4. Click "Register on Blockchain"
5. Confirm transaction in MetaMask (~0.001 MATIC gas fee)
6. QR code is automatically generated

#### For Vendors/Hospitals (Transfer Batch)
1. Connect wallet
2. Enter Batch ID to transfer
3. Enter new owner's wallet address
4. Select new owner role (vendor/hospital/distributor)
5. Click "Transfer Ownership"
6. Confirm transaction

#### For Inspectors (View Provenance)
1. Enter Batch ID
2. Click "View History"
3. See complete timeline:
   - All ownership transfers
   - Timestamps
   - Wallet addresses
   - Data hashes

#### Verify Batch Authenticity
1. Scan QR code or enter Batch ID
2. Click "Verify" button
3. System checks blockchain for:
   - Batch existence
   - Current owner
   - Number of transfers
   - Data integrity

## Architecture

### Smart Contract (DrugProvenance.sol)
```solidity
- registerBatch(): Create new batch record
- transferBatch(): Transfer ownership with access control
- getProvenance(): Read full history
- verifyBatch(): Check authenticity
```

### Frontend Components
```
src/
├── utils/
│   ├── blockchain.ts      # ethers.js integration
│   └── qrcode.ts          # QR generation/parsing
├── pages/
│   └── DrugProvenance.tsx # Main UI
└── contracts/
    └── DrugProvenance.sol # Smart contract
```

### Database Schema
```sql
drug_batches (
  batch_id TEXT PRIMARY KEY,
  drug_name TEXT,
  manufacturer TEXT,
  current_owner TEXT,        -- Wallet address
  current_owner_role TEXT,   -- manufacturer/vendor/hospital
  blockchain_verified BOOLEAN,
  qr_code TEXT               -- Base64 data URL
)
```

## Benefits of Blockchain Integration

### 1. Immutability
- Once registered, batch data cannot be altered
- All transfers are permanently recorded
- Audit trail is tamper-proof

### 2. Transparency
- Any party can verify batch authenticity
- Complete ownership history visible
- Real-time provenance tracking

### 3. Trust
- No central authority can manipulate records
- Cryptographic verification
- Public ledger ensures accountability

### 4. Counterfeit Prevention
- QR codes link physical drugs to blockchain
- Hospitals can verify before dispensing
- Patients can check drug authenticity

### 5. Regulatory Compliance
- Automated audit trails
- Timestamped records
- Non-repudiation of transactions

## Cost Analysis

### Gas Fees (Polygon Mumbai - FREE Testnet)
- Register Batch: ~0.001 MATIC
- Transfer Batch: ~0.0008 MATIC
- View Provenance: FREE (read-only)

### Mainnet Costs (Production)
On Polygon Mainnet:
- Register: ~$0.001 USD
- Transfer: ~$0.0008 USD
- 1000x cheaper than Ethereum mainnet!

## Security Considerations

1. **Access Control**: Only current owner can transfer batch
2. **Role Validation**: Smart contract enforces valid roles
3. **Data Integrity**: SHA256 hashes prevent tampering
4. **Wallet Security**: Users control private keys via MetaMask
5. **RLS Policies**: Supabase restricts database access

## Troubleshooting

### MetaMask Connection Issues
- Ensure Mumbai network is added
- Check wallet has test MATIC
- Clear browser cache

### Transaction Failures
- Insufficient gas (get more test MATIC)
- Wrong network selected
- Contract address not updated in code

### QR Code Not Generated
- Check batch registration completed
- Verify data saved to Supabase
- Check browser console for errors

## Next Steps (Production)

1. **Deploy to Mainnet**: Switch from Mumbai to Polygon mainnet
2. **Multi-Signature**: Add multi-sig for critical transfers
3. **NFT Integration**: Convert batches to NFTs for enhanced tracking
4. **IPFS Storage**: Store large documents on IPFS, hash on-chain
5. **Mobile App**: Build React Native app with camera QR scanner
6. **API Integration**: Connect with national drug registries

## Resources

- Polygon Mumbai Faucet: https://faucet.polygon.technology
- Remix IDE: https://remix.ethereum.org
- Ethers.js Docs: https://docs.ethers.org
- Polygon Docs: https://docs.polygon.technology

## Support

For issues or questions:
1. Check browser console for errors
2. Verify MetaMask connection
3. Ensure contract is deployed
4. Check Supabase table exists

---

**Built with**: Solidity 0.8.20, ethers.js, React 18, Polygon Mumbai, Supabase
