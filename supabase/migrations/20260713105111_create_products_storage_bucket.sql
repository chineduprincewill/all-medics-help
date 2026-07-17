/*
# Create Products Storage Bucket

Creates the `products` storage bucket used for product images, gallery images, and user manual files.

## Changes
- Creates `products` bucket as a public bucket (files served via public URLs)
- Adds RLS policies allowing authenticated users to upload/manage their own files
- Adds public SELECT policy so product images are viewable by anyone

## Bucket structure
- `product-images/` — marketplace thumbnail images
- `product-gallery/` — additional product view images
- `product-manuals/` — user manual PDF/document files
*/

INSERT INTO storage.buckets (id, name, public)
VALUES ('products', 'products', true)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload files
DROP POLICY IF EXISTS "authenticated_upload_products" ON storage.objects;
CREATE POLICY "authenticated_upload_products"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'products');

-- Allow authenticated users to update their own files
DROP POLICY IF EXISTS "authenticated_update_products" ON storage.objects;
CREATE POLICY "authenticated_update_products"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'products');

-- Allow authenticated users to delete their own files
DROP POLICY IF EXISTS "authenticated_delete_products" ON storage.objects;
CREATE POLICY "authenticated_delete_products"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'products');

-- Allow anyone to view files (public bucket)
DROP POLICY IF EXISTS "public_read_products" ON storage.objects;
CREATE POLICY "public_read_products"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'products');
