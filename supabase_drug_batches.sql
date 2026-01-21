-- Drug Batches Table for Blockchain Provenance Tracking
-- Run this SQL in Supabase SQL Editor

CREATE TABLE IF NOT EXISTS drug_batches (
  batch_id TEXT PRIMARY KEY,
  drug_name TEXT NOT NULL,
  manufacturer TEXT NOT NULL,
  manufacture_date DATE NOT NULL,
  expiry_date DATE NOT NULL,
  current_owner TEXT NOT NULL, -- Wallet address
  current_owner_role TEXT NOT NULL CHECK (current_owner_role IN ('manufacturer', 'vendor', 'hospital', 'distributor')),
  blockchain_verified BOOLEAN DEFAULT false,
  qr_code TEXT, -- Base64 QR code data URL
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for faster queries
CREATE INDEX idx_drug_batches_owner ON drug_batches(current_owner);
CREATE INDEX idx_drug_batches_drug ON drug_batches(drug_name);

-- Enable Row Level Security (optional)
ALTER TABLE drug_batches ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Allow authenticated read access" ON drug_batches;
DROP POLICY IF EXISTS "Allow authenticated insert access" ON drug_batches;
DROP POLICY IF EXISTS "Allow authenticated update access" ON drug_batches;

-- Policy: Allow all users to read (select)
CREATE POLICY "Enable read for all users" ON drug_batches
  FOR SELECT
  USING (true);

-- Policy: Allow all users to insert
CREATE POLICY "Enable insert for all users" ON drug_batches
  FOR INSERT
  WITH CHECK (true);

-- Policy: Allow all users to update
CREATE POLICY "Enable update for all users" ON drug_batches
  FOR UPDATE
  USING (true)
  WITH CHECK (true);

COMMENT ON TABLE drug_batches IS 'Stores drug batch information synced with blockchain provenance data';
