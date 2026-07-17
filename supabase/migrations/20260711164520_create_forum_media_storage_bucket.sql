
-- Create forum-media storage bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'forum-media',
  'forum-media',
  true,
  52428800,
  ARRAY[
    'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp',
    'video/mp4', 'video/webm', 'video/ogg',
    'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/webm',
    'application/pdf', 'text/plain',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
) ON CONFLICT (id) DO NOTHING;

-- Storage policies for forum-media
CREATE POLICY "Authenticated users can upload forum media"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'forum-media');

CREATE POLICY "Public read access to forum media"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'forum-media');

CREATE POLICY "Users can delete their own forum media"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'forum-media' AND auth.uid() = owner);
