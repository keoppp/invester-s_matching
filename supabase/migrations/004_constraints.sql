-- FK: slots.venture_id → ventures.id
-- Needed for PostgREST embedded selects (slots + ventures)
ALTER TABLE slots
  ADD CONSTRAINT slots_venture_id_fkey
  FOREIGN KEY (venture_id) REFERENCES ventures(id) ON DELETE SET NULL;

-- Unique constraint on meetings.slot_id for upsert on conflict
ALTER TABLE meetings
  ADD CONSTRAINT meetings_slot_id_key UNIQUE (slot_id);
