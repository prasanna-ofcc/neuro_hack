# Quick Start Guide

## 🔐 Login Credentials

### 3 User Roles Available:

1. **Hospital Admin** (CityCare General)
   - Username: `hospital1`
   - Password: `pass123`
   - Can: Scan QR codes, verify drugs, manage billing, view inventory

2. **Vendor/Manufacturer** (MediSupply Co.)
   - Username: `vendor1`
   - Password: `pass123`
   - Can: Register drug batches, generate QR codes, transfer ownership, demand forecasting

3. **Blockchain Inspector** (Drug Verification Authority)
   - Username: `inspector1`
   - Password: `pass123`
   - Can: Verify any batch on blockchain, view complete provenance history, audit all batches

## 📱 Features by Role

### Hospital Admin
- **Dashboard**: Real-time KPIs, stock levels, revenue tracking
- **Inventory**: View and manage hospital stock
- **Drug Provenance**: 
  - 📸 Scan QR codes on medicine packaging
  - Verify drug authenticity on blockchain
  - View full supply chain history
- **Billing**: Patient checkout system with auto stock updates
- **Reports**: Analytics and insights

### Vendor/Manufacturer
- **Dashboard**: Vendor-specific metrics
- **Drug Provenance**:
  - Register new drug batches on blockchain
  - Generate QR codes for each batch
  - Transfer batch ownership to hospitals/distributors
- **Demand Forecasting**: AI-powered demand prediction
- **Reports**: Sales and inventory analytics

### Blockchain Inspector
- **Dashboard**: System-wide overview
- **Inventory**: View all inventory across system
- **Drug Provenance**:
  - Verify any batch authenticity
  - View complete provenance timeline
  - Audit all blockchain transactions
  - Check ownership history
- **Reports**: Compliance and audit reports

## 🚀 Getting Started

1. **Start the app**: Already running at http://localhost:5173
2. **Select role**: Choose from 3 options
3. **Login**: Use credentials above
4. **Navigate**: Use sidebar to access features

## 🔗 Blockchain Features

### For Hospitals (Scan & Verify):
1. Go to "Drug Provenance" page
2. Click "📸 Scan QR Code"
3. Paste QR data from medicine packaging
4. View medicine details instantly
5. Click "View Full Provenance" to see blockchain history

### For Vendors (Register & Track):
1. Go to "Drug Provenance" page
2. Fill in batch details (Batch ID, Drug Name, etc.)
3. Click "Register on Blockchain"
4. QR code generated automatically
5. Download and attach to physical packaging
6. Transfer ownership when shipping to hospital

### For Inspectors (Audit & Verify):
1. Go to "Drug Provenance" page
2. Enter any Batch ID
3. Click "Verify" to check on blockchain
4. Click "View History" to see complete timeline
5. All transactions are immutable and traceable

## 📊 Database Tables

- `drugs` - Drug master data
- `hospitals` - Hospital information
- `hospital_stocks` - Current inventory
- `hospital_bills` - Billing records
- `vendors` - Vendor information
- `user_credentials` - Login credentials
- `drug_batches` - Blockchain-synced batch data
- `consumption_logs` - Usage history for forecasting

## ⚠️ Important Notes

1. **Blockchain**: Contract needs to be deployed to Polygon Mumbai
2. **MetaMask**: Required for blockchain transactions
3. **Test MATIC**: Get free testnet tokens from faucet
4. **QR Codes**: Generated automatically on batch registration

## 🔧 Next Steps

1. Run SQL script for `drug_batches` table in Supabase
2. Deploy smart contract (see BLOCKCHAIN_GUIDE.md)
3. Update contract address in blockchain.ts
4. Test QR scanning workflow
5. Deploy to production

---

**Current Status**: ✅ All features working locally
**Ready for**: Testing and blockchain deployment
