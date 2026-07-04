-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- investors
-- ============================================================
CREATE TABLE investors (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  org TEXT,
  role TEXT,
  email TEXT,
  phone TEXT,
  bio TEXT,
  tags TEXT[] DEFAULT '{}',
  mode_default TEXT NOT NULL DEFAULT 'どちらでも' CHECK (mode_default IN ('対面', 'オンライン', 'どちらでも')),
  online_note TEXT,
  color TEXT NOT NULL DEFAULT '#2d5b8a',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- sessions (商談会)
-- ============================================================
CREATE TABLE sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  investor_id UUID NOT NULL REFERENCES investors(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  venue TEXT,
  is_online BOOLEAN NOT NULL DEFAULT false,
  slot_minutes INTEGER NOT NULL DEFAULT 45 CHECK (slot_minutes IN (30, 45, 60, 90)),
  zoom_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- slots (枠)
-- ============================================================
CREATE TABLE slots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  status TEXT NOT NULL DEFAULT '空き' CHECK (status IN ('空き', '仮予約', '確定', '照合済み', 'キャンセル')),
  venture_id UUID,
  contact_name TEXT,
  reminder_status TEXT NOT NULL DEFAULT '未送信' CHECK (reminder_status IN ('未送信', '送信済', '返信あり', '未返信')),
  reminder_sent_at TIMESTAMPTZ,
  replied_at TIMESTAMPTZ,
  online_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- ventures (ベンチャー企業)
-- ============================================================
CREATE TABLE ventures (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  hp TEXT,
  biz_summary TEXT,
  founded TEXT,
  capital BIGINT,
  employees INTEGER,
  revenue_latest BIGINT,
  revenue_history JSONB DEFAULT '[]',
  docs JSONB DEFAULT '{"hp": null, "pres": null, "sheet": null}',
  pres_file_url TEXT,
  sheet_file_url TEXT,
  availability JSONB DEFAULT '{"timing": null, "mode": "どちらでも", "days": [], "note": null}',
  status TEXT NOT NULL DEFAULT '未対応' CHECK (status IN ('未対応', '提案待ち', 'マッチング済み', '見送り')),
  candidate_investor_ids UUID[] DEFAULT '{}',
  source TEXT NOT NULL DEFAULT '申込' CHECK (source IN ('申込', '手動')),
  ref_no TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ref_no auto-generation
CREATE SEQUENCE ref_no_seq START 1000;
CREATE OR REPLACE FUNCTION set_ref_no()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.ref_no IS NULL THEN
    NEW.ref_no := 'V' || LPAD(NEXTVAL('ref_no_seq')::TEXT, 5, '0');
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_set_ref_no BEFORE INSERT ON ventures
  FOR EACH ROW EXECUTE FUNCTION set_ref_no();

-- ============================================================
-- proposals (自動提案)
-- ============================================================
CREATE TABLE proposals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  venture_id UUID NOT NULL REFERENCES ventures(id) ON DELETE CASCADE,
  investor_id UUID REFERENCES investors(id),
  session_id UUID REFERENCES sessions(id),
  slot_id UUID REFERENCES slots(id),
  has_conflict BOOLEAN NOT NULL DEFAULT false,
  reason TEXT,
  score INTEGER DEFAULT 0,
  no_slot BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT '提案中' CHECK (status IN ('提案中', '承認', '見送り')),
  generated_for_date DATE NOT NULL DEFAULT CURRENT_DATE,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- own_events (代表の予定)
-- ============================================================
CREATE TABLE own_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  label TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT '手動' CHECK (source IN ('手動', 'google')),
  external_id TEXT,
  busy BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- meetings (確定面談・履歴)
-- ============================================================
CREATE TABLE meetings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slot_id UUID REFERENCES slots(id),
  venture_id UUID NOT NULL REFERENCES ventures(id),
  investor_id UUID NOT NULL REFERENCES investors(id),
  scheduled_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT '確定' CHECK (status IN ('確定', '照合済み', 'キャンセル', '完了')),
  online_url TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- audit_logs
-- ============================================================
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT,
  detail JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- Indexes
-- ============================================================
CREATE INDEX idx_sessions_investor_id ON sessions(investor_id);
CREATE INDEX idx_sessions_date ON sessions(date);
CREATE INDEX idx_slots_session_id ON slots(session_id);
CREATE INDEX idx_slots_venture_id ON slots(venture_id);
CREATE INDEX idx_slots_status ON slots(status);
CREATE INDEX idx_ventures_status ON ventures(status);
CREATE INDEX idx_proposals_venture_id ON proposals(venture_id);
CREATE INDEX idx_proposals_status ON proposals(status);
CREATE INDEX idx_own_events_date ON own_events(date);
CREATE INDEX idx_meetings_venture_id ON meetings(venture_id);
CREATE INDEX idx_meetings_investor_id ON meetings(investor_id);

-- ============================================================
-- Row Level Security
-- ============================================================
ALTER TABLE investors ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE ventures ENABLE ROW LEVEL SECURITY;
ALTER TABLE proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE own_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE meetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Public read for investors (for venture site roster)
CREATE POLICY "investors_public_read" ON investors FOR SELECT USING (is_active = true);
-- Admin full access (authenticated users)
CREATE POLICY "investors_admin" ON investors FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "sessions_admin" ON sessions FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "slots_admin" ON slots FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "ventures_admin" ON ventures FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "proposals_admin" ON proposals FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "own_events_admin" ON own_events FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "meetings_admin" ON meetings FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "audit_logs_admin" ON audit_logs FOR ALL USING (auth.role() = 'authenticated');

-- Public insert for ventures (venture site applications)
CREATE POLICY "ventures_public_insert" ON ventures FOR INSERT WITH CHECK (true);
-- Public read slots for venture site (checking availability) -- only non-sensitive fields
-- This is handled via API routes, not direct DB access

-- ============================================================
-- Seed data (demo)
-- ============================================================
INSERT INTO investors (name, org, role, bio, tags, mode_default, color) VALUES
('山田 太郎', 'キャピタル株式会社', 'マネージングパートナー', 'IT・SaaS領域を中心に投資。スタートアップのグロース支援に20年の経験。', ARRAY['IT', 'SaaS', 'B2B'], 'どちらでも', '#2d5b8a'),
('鈴木 花子', 'イノベーション投資組合', 'ゼネラルパートナー', 'ヘルスケア・バイオテック専門。シード〜シリーズAを中心に投資。', ARRAY['ヘルスケア', 'バイオ', 'メドテック'], '対面', '#5b3a8a'),
('田中 一郎', 'グローバルVC Asia', '投資部長', 'フィンテック・決済領域のエキスパート。海外展開支援も積極的。', ARRAY['フィンテック', '決済', 'グローバル'], 'オンライン', '#8a3a3a');
