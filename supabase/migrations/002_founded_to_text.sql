-- Change ventures.founded from DATE to TEXT
-- Rationale: the application form captures year-month only (YYYY-MM).
-- Storing as DATE would require fabricating a day (e.g. YYYY-MM-01),
-- which implies a false precision. TEXT preserves the original input.

ALTER TABLE ventures
  ALTER COLUMN founded TYPE TEXT USING to_char(founded, 'YYYY-MM');
