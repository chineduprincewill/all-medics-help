
/*
# Add Avatar URL and Minor Status Fields to Profiles

## Summary
Extends the profiles table to support profile avatars and minor-user compliance
requirements. Customers under 18 must declare their minor status before accessing
most of the platform.

## New Columns on `profiles`

### Avatar
- `avatar_url` (text, nullable): Public URL of the user's profile photo, stored in
  the `avatars` Supabase Storage bucket.

### Minor Status
- `minor_status` (text, nullable, enum): One of 'emancipated', 'mature', or
  'caregiver_declaration'. NULL means the user is either ≥18 or has not yet
  declared their status.
- `caregiver_name` (text, nullable): Full name of the parent/guardian.
- `caregiver_relationship` (text, nullable): Relationship to the minor
  (e.g. "Mother", "Legal Guardian").
- `caregiver_phone` (text, nullable): Caregiver's contact phone number.
- `caregiver_email` (text, nullable): Caregiver's email address (optional).
- `caregiver_declaration_accepted` (boolean, default false): Whether the caregiver
  has accepted the declaration on the platform.
- `caregiver_declaration_date` (timestamptz, nullable): Timestamp when the
  declaration was accepted.

## Storage
- Creates the `avatars` storage bucket (public, 5 MB per file, images only).
- Adds four storage policies so authenticated users can manage only their own
  avatar files (stored under their user ID folder), while anyone can read them.

## Security
- No new RLS policies on `profiles` are required — the existing policies already
  cover SELECT/UPDATE for authenticated users on their own row.
- Storage policies scope uploads to `{user_id}/` so users cannot overwrite each
  other's avatars.
*/

-- ── Profiles table additions ─────────────────────────────────────────────────

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS avatar_url text;

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS minor_status text
  CHECK (minor_status IN ('emancipated', 'mature', 'caregiver_declaration'));

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS caregiver_name text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS caregiver_relationship text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS caregiver_phone text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS caregiver_email text;

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS caregiver_declaration_accepted boolean
  NOT NULL DEFAULT false;

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS caregiver_declaration_date timestamptz;

-- ── Avatars storage bucket ───────────────────────────────────────────────────

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'avatars',
  'avatars',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO NOTHING;

-- Public read so any browser can display the photo in an <img> tag
DROP POLICY IF EXISTS "avatars_public_select" ON storage.objects;
CREATE POLICY "avatars_public_select"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'avatars');

-- Users may only upload into their own folder (first path segment = user id)
DROP POLICY IF EXISTS "avatars_authenticated_insert" ON storage.objects;
CREATE POLICY "avatars_authenticated_insert"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'avatars'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "avatars_authenticated_update" ON storage.objects;
CREATE POLICY "avatars_authenticated_update"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'avatars'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "avatars_authenticated_delete" ON storage.objects;
CREATE POLICY "avatars_authenticated_delete"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'avatars'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
