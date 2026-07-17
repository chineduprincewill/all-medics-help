/*
  # Create health-notes storage bucket and policies

  Creates a private Supabase Storage bucket for health note file attachments.
  Users can only upload/read/delete their own files.
*/

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'health-notes',
  'health-notes',
  false,
  10485760,
  ARRAY['image/jpeg','image/png','image/gif','image/webp','application/pdf','text/plain','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Users can upload their own health note files"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'health-notes' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users can view their own health note files"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'health-notes' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users can delete their own health note files"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'health-notes' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );
