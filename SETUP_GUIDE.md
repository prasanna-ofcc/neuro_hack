# Drug Provenance System - Quick Setup

## ✅ What's Working

### Role-Based Access
- **Hospital Admin**: Can scan medicine QR codes and verify authenticity
- **Vendor**: Can register batches and transfer ownership
- **Procurement Officer**: Can register batches
- **Central Authority (Inspector)**: Can verify batches

### Features Implemented

#### 1. Hospital Users (Hospital Admin)
- **Scan Medicine QR** - Click "📸 Scan QR Code" button to scan the QR on medicine packaging
- **Paste QR Data** - Use your mobile camera app to scan QR, copy the result, and paste it
- **View Details** - See all medicine batch information after scanning
- **Verify Authenticity** - Click "View Full Provenance" to see the complete blockchain history
- **Enter Batch ID** - Alternative: Enter batch ID manually to verify

#### 2. Vendors/Manufacturers
- **Register New Batch** - Fill in batch details (ID, drug name, manufacturer, dates)
- **Connect Wallet** - Click "Connect Wallet" to link MetaMask
- **Generate QR** - QR code is automatically generated and saved
- **Download QR** - Use the "QR" button in the batches table to download
- **Transfer Batch** - As vendor, transfer ownership to hospital/distributor

#### 3. Blockchain Storage
- All batch registrations are stored on **Polygon Mumbai testnet**
- QR codes are stored in **Supabase** and linked to blockchain

## 🚀 First Time Setup

### 1. Install MetaMask
- Go to https://metamask.io and install the browser extension
- Create/import a wallet

### 2. Add Polygon Mumbai Network
MetaMask should auto-add when you try to connect, or manually:
- Network Name: Polygon Mumbai
- RPC URL: https://rpc-mumbai.maticvigil.com
- Chain ID: 80001
- Currency: MATIC

### 3. Get Test MATIC Tokens
- Go to https://faucet.polygon.technology
- Select Mumbai network
- Paste your wallet address
- Get free test tokens

### 4. Create Supabase Table (One-time)
Run this in Supabase > SQL Editor:
```sql
CREATE TABLE IF NOT EXISTS drug_batches (
  batch_id TEXT PRIMARY KEY,
  drug_name TEXT NOT NULL,
  manufacturer TEXT NOT NULL,
  manufacture_date DATE NOT NULL,
  expiry_date DATE NOT NULL,
  current_owner TEXT NOT NULL,
  current_owner_role TEXT NOT NULL,
  blockchain_verified BOOLEAN DEFAULT false,
  qr_code TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE drug_batches ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Enable read for all users" ON drug_batches;
DROP POLICY IF EXISTS "Enable insert for all users" ON drug_batches;
DROP POLICY IF EXISTS "Enable update for all users" ON drug_batches;

CREATE POLICY "Enable read for all users" ON drug_batches FOR SELECT USING (true);
CREATE POLICY "Enable insert for all users" ON drug_batches FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable update for all users" ON drug_batches FOR UPDATE USING (true) WITH CHECK (true);
```

### 5. Deploy Smart Contract
Use https://remix.ethereum.org:
1. Create new file: `DrugProvenance.sol`
2. Copy code from `contracts/DrugProvenance.sol`
3. Compile with Solidity 0.8.20
4. Click "Deploy & Run Transactions"
5. Environment: "Injected Provider - MetaMask"
6. Connect MetaMask (select Mumbai)
7. Click "Deploy"
8. Copy the contract address from the logs

### 6. Update Frontend
Edit `src/utils/blockchain.ts` line 18:
```typescript
const CONTRACT_ADDRESS = '0xYOUR_CONTRACT_ADDRESS_HERE';
```

## 📱 How to Scan QR Codes

### On Mobile Phone
1. Open your phone's camera app
2. Point at the QR code on the medicine box
3. Tap the notification that appears
4. Or use a QR scanner app

### On Desktop/Web
1. Most modern phones have built-in QR scanner in camera
2. After scanning, copy the result (usually long JSON text)
3. In the app, click "📸 Scan QR Code"
4. Paste the copied text into the textarea

## 🔗 Testing Credentials

**Hospital Admin**
- Role: hospital-admin
- Username: hospital1
- Password: pass123

**Vendor**
- Role: vendor
- Username: vendor1
- Password: pass123

**Procurement Officer**
- Role: procurement-officer
- Username: procure1
- Password: pass123

**Inspector**
- Role: central-authority
- Username: inspector1
- Password: pass123

## ✨ Example Workflow

### Manufacturer Registers Medicine
1. Login as vendor (vendor1/pass123)
2. Go to "Drug Provenance" page
3. Click "Connect Wallet"
4. Fill in batch details:
   - Batch ID: `BATCH-2024-001`
   - Drug Name: `Aspirin 500mg`
   - Manufacturer: `Health Labs Inc`
   - Mfg Date: 2024-01-01
   - Expiry Date: 2026-01-01
5. Click "Register on Blockchain"
6. Approve transaction in MetaMask
7. QR code automatically generated and displayed
8. Click "QR" button to download and print

### Hospital Receives Medicine
1. Login as hospital-admin (hospital1/pass123)
2. Go to "Drug Provenance" page
3. Click "📸 Scan QR Code"
4. Scan the QR code on the medicine package
5. System shows:
   - Batch ID
   - Drug name
   - Manufacturer
   - Manufacture & Expiry dates
6. Click "View Full Provenance"
7. See complete blockchain history:
   - When registered
   - All transfers
   - Current owner
   - Timestamps

### Verify Authenticity
1. Enter any Batch ID
2. Click "Verify on Blockchain"
3. System confirms:
   - ✓ Batch exists on blockchain
   - Current owner address
   - Number of transfers
   - All data is tamper-proof

## 🔧 Troubleshooting

### MetaMask Won't Connect
- Clear browser cache
- Ensure Mumbai network is in MetaMask
- Check wallet has test MATIC

### QR Scanner Shows Nothing
- Ensure you have test MATIC for gas fees
- Check CONTRACT_ADDRESS is updated in code
- Verify contract is deployed to Mumbai

### No Batches Showing
- Check Supabase drug_batches table exists
- Run the SQL setup script
- Verify RLS policies are permissive (USING true)

### Transaction Fails
- Insufficient gas (get more test MATIC)
- Wrong network selected
- Contract address outdated

## 📚 Additional Resources
- Polygon Faucet: https://faucet.polygon.technology
- Remix IDE: https://remix.ethereum.org
- MetaMask: https://metamask.io
- Supabase: https://supabase.com
