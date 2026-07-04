-- access_token: unguessable per-investor URL token
ALTER TABLE investors
  ADD COLUMN IF NOT EXISTS access_token TEXT UNIQUE DEFAULT uuid_generate_v4()::TEXT NOT NULL;

-- company_url: investor's own company/fund website
ALTER TABLE investors
  ADD COLUMN IF NOT EXISTS company_url TEXT;

-- slot_minutes: default slot duration (set by admin, used when auto-generating slots)
ALTER TABLE investors
  ADD COLUMN IF NOT EXISTS slot_minutes INTEGER NOT NULL DEFAULT 45
  CHECK (slot_minutes IN (30, 45, 60, 90));

-- Ensure all existing rows have a token (idempotent)
UPDATE investors SET access_token = uuid_generate_v4()::TEXT WHERE access_token IS NULL;
