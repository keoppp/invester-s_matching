-- Add is_all_day support to own_events
ALTER TABLE own_events
  ADD COLUMN IF NOT EXISTS is_all_day boolean NOT NULL DEFAULT false;

ALTER TABLE own_events
  ALTER COLUMN start_time DROP NOT NULL;

ALTER TABLE own_events
  ALTER COLUMN end_time DROP NOT NULL;

-- Add constraint: timed events must have start_time and end_time
ALTER TABLE own_events
  ADD CONSTRAINT own_events_times_check
  CHECK (
    (is_all_day = true) OR
    (is_all_day = false AND start_time IS NOT NULL AND end_time IS NOT NULL)
  );
