-- Drug Orders table for hospital-to-vendor ordering
-- Run in Supabase SQL editor

CREATE TABLE IF NOT EXISTS drug_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hospital_id TEXT NOT NULL REFERENCES hospitals(id) ON DELETE CASCADE,
  vendor_id TEXT NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
  drug_id TEXT NOT NULL REFERENCES drugs(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  status TEXT NOT NULL CHECK (status IN ('pending','confirmed','rejected')) DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT now(),
  confirmed_at TIMESTAMPTZ,
  notes TEXT
);

CREATE INDEX IF NOT EXISTS idx_drug_orders_hospital ON drug_orders(hospital_id);
CREATE INDEX IF NOT EXISTS idx_drug_orders_vendor ON drug_orders(vendor_id);
CREATE INDEX IF NOT EXISTS idx_drug_orders_status ON drug_orders(status);

-- Simple RLS (adjust as needed)
ALTER TABLE drug_orders ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "allow all select" ON drug_orders;
DROP POLICY IF EXISTS "allow all insert" ON drug_orders;
DROP POLICY IF EXISTS "allow all update" ON drug_orders;

CREATE POLICY "allow all select" ON drug_orders FOR SELECT USING (true);
CREATE POLICY "allow all insert" ON drug_orders FOR INSERT WITH CHECK (true);
CREATE POLICY "allow all update" ON drug_orders FOR UPDATE USING (true) WITH CHECK (true);

-- NOTE: On confirm in app, hospital stock is incremented programmatically.
