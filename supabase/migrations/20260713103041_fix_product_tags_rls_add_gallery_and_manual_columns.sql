-- Fix product_tags RLS
DROP POLICY IF EXISTS "Only admins can modify product tags" ON product_tags;
DROP POLICY IF EXISTS "Only admins can manage tags" ON product_tags;

CREATE POLICY "authenticated_upsert_tags" ON product_tags
  FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "authenticated_update_tags" ON product_tags
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

-- Add gallery images
ALTER TABLE products ADD COLUMN IF NOT EXISTS gallery_images text[] DEFAULT '{}';

-- Add user manual fields
ALTER TABLE products ADD COLUMN IF NOT EXISTS user_manual_url text;
ALTER TABLE products ADD COLUMN IF NOT EXISTS user_manual_is_paid boolean NOT NULL DEFAULT false;
ALTER TABLE products ADD COLUMN IF NOT EXISTS user_manual_password text;

-- Secure RPC: verify password server-side and return manual URL
CREATE OR REPLACE FUNCTION get_product_manual_url(p_product_id uuid, p_password text DEFAULT NULL)
RETURNS text
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT user_manual_url
  FROM products
  WHERE id = p_product_id
    AND is_published = true
    AND user_manual_url IS NOT NULL
    AND (
      user_manual_is_paid = false
      OR (user_manual_is_paid = true AND user_manual_password = p_password)
    );
$$;
