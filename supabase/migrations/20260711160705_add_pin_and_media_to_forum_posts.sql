-- Add pin support to forum_posts
ALTER TABLE forum_posts ADD COLUMN IF NOT EXISTS is_pinned boolean DEFAULT false;
ALTER TABLE forum_posts ADD COLUMN IF NOT EXISTS pinned_at timestamptz;
ALTER TABLE forum_posts ADD COLUMN IF NOT EXISTS pinned_by_membership_id uuid REFERENCES forum_memberships(id) ON DELETE SET NULL;

-- Add media columns that may be missing from initial migration
ALTER TABLE forum_posts ADD COLUMN IF NOT EXISTS media_url text;
ALTER TABLE forum_posts ADD COLUMN IF NOT EXISTS media_type text;
ALTER TABLE forum_posts ADD COLUMN IF NOT EXISTS file_name text;
ALTER TABLE forum_posts ADD COLUMN IF NOT EXISTS file_size bigint;
ALTER TABLE forum_posts ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
