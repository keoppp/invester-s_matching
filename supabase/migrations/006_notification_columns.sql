-- 商談確定通知の送信日時を記録するカラム
ALTER TABLE slots
  ADD COLUMN IF NOT EXISTS notified_at TIMESTAMPTZ;
