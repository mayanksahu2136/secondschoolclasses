-- v7: Optional password hash on parents for dual Password + OTP login
ALTER TABLE parents
  ADD COLUMN IF NOT EXISTS password_hash TEXT;
