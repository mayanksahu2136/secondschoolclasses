-- Second School Classes (SSC) — Additive Production Migration v6 (Maygam SMS Gateway Tracking)
-- Non-destructive: adds non-sensitive SMS job tracking columns to otp_verifications.
-- Plaintext OTPs are NEVER stored. QUEUED / SENT_TO_MODEM are tracked separately from DELIVERED.

ALTER TABLE otp_verifications ADD COLUMN IF NOT EXISTS sms_provider text NOT NULL DEFAULT 'maygam';
ALTER TABLE otp_verifications ADD COLUMN IF NOT EXISTS gateway_job_id text;
ALTER TABLE otp_verifications ADD COLUMN IF NOT EXISTS gateway_status text NOT NULL DEFAULT 'QUEUED';
ALTER TABLE otp_verifications ADD COLUMN IF NOT EXISTS gateway_reason text;
ALTER TABLE otp_verifications ADD COLUMN IF NOT EXISTS gateway_updated_at timestamptz;
ALTER TABLE otp_verifications ADD COLUMN IF NOT EXISTS segment_count integer;

CREATE INDEX IF NOT EXISTS idx_otp_gateway_job
  ON otp_verifications(gateway_job_id)
  WHERE gateway_job_id IS NOT NULL;
