-- Track which admin created each admin account
ALTER TABLE admin_users
  ADD COLUMN IF NOT EXISTS created_by      uuid,
  ADD COLUMN IF NOT EXISTS created_by_name text;
