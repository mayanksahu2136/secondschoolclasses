-- Second School Classes (SSC) — Additive Production Migration v4 (Test Builder & Question Bank)
-- Non-destructive: preserves ALL existing rows, indexes, and attempt uniqueness restrictions.

ALTER TABLE tests ADD COLUMN IF NOT EXISTS assigned_batch_ids uuid[] NOT NULL DEFAULT '{}';
ALTER TABLE tests ADD COLUMN IF NOT EXISTS show_answer_key text NOT NULL DEFAULT 'after_submit';
ALTER TABLE tests ADD COLUMN IF NOT EXISTS show_leaderboard boolean NOT NULL DEFAULT true;
ALTER TABLE tests ADD COLUMN IF NOT EXISTS is_closed boolean NOT NULL DEFAULT false;
ALTER TABLE tests ADD COLUMN IF NOT EXISTS negative_marking_note text NOT NULL DEFAULT '';

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'tests_show_answer_key_check') THEN
    ALTER TABLE tests ADD CONSTRAINT tests_show_answer_key_check
      CHECK (show_answer_key IN ('after_submit','after_close','never'));
  END IF;
END $$;

ALTER TABLE questions ADD COLUMN IF NOT EXISTS image_url text NOT NULL DEFAULT '';
ALTER TABLE questions ADD COLUMN IF NOT EXISTS subject text NOT NULL DEFAULT '';
ALTER TABLE questions ADD COLUMN IF NOT EXISTS topic text NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_questions_subject ON questions(subject);
