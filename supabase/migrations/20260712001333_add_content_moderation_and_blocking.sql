-- Add flagging columns to forum_posts
ALTER TABLE forum_posts
  ADD COLUMN IF NOT EXISTS is_flagged boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS flag_reason text,
  ADD COLUMN IF NOT EXISTS blur_cleared boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS blur_cleared_at timestamptz;

-- Add flagging columns to support_group_posts
ALTER TABLE support_group_posts
  ADD COLUMN IF NOT EXISTS is_flagged boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS flag_reason text,
  ADD COLUMN IF NOT EXISTS blur_cleared boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS blur_cleared_at timestamptz;

-- Add posting block columns to forum_memberships
ALTER TABLE forum_memberships
  ADD COLUMN IF NOT EXISTS is_posting_blocked boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS posting_blocked_at timestamptz,
  ADD COLUMN IF NOT EXISTS posting_blocked_reason text;

-- Add posting block columns to support_group_memberships
ALTER TABLE support_group_memberships
  ADD COLUMN IF NOT EXISTS is_posting_blocked boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS posting_blocked_at timestamptz;
