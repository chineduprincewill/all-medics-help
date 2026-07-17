-- Create storage bucket for clinical procedure files
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'clinical-files',
  'clinical-files',
  false,
  10485760, -- 10MB limit
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']
)
ON CONFLICT (id) DO NOTHING;

-- RLS: authenticated users can upload
CREATE POLICY "authenticated_upload_clinical_files"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'clinical-files');

-- RLS: authenticated users can read
CREATE POLICY "authenticated_read_clinical_files"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'clinical-files');

-- RLS: owners can delete their own files
CREATE POLICY "authenticated_delete_clinical_files"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'clinical-files' AND auth.uid()::text = (storage.foldername(name))[1]);
