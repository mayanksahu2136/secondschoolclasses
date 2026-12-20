-- Second School Classes (SSC) — Additive Production Migration v5 (Query Performance Indexes)
-- Non-destructive: adds safe IF NOT EXISTS indexes supporting batch-scoped RBAC queries.

CREATE INDEX IF NOT EXISTS idx_students_batch ON students(batch_id);
CREATE INDEX IF NOT EXISTS idx_doubts_batch ON doubts(batch_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_feedback_batch ON student_feedback(batch_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_fees_batch ON fee_records(batch_id, status);
CREATE INDEX IF NOT EXISTS idx_timetable_teacher ON timetable_entries(teacher_id);
