/*
  # Add product tags support

  1. Changes
    - Add tags array column to products table
    - Create tags table for tracking tag usage
    - Add function to update tag counts

  2. Security
    - Enable RLS on tags table
    - Add policies for tag management
*/

-- Add tags column to products table
ALTER TABLE products ADD COLUMN IF NOT EXISTS tags text[] DEFAULT '{}';

-- Create tags table for analytics
CREATE TABLE IF NOT EXISTS product_tags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  usage_count integer DEFAULT 1,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE product_tags ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Anyone can view tags"
ON product_tags FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Only admins can manage tags"
ON product_tags FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'admin'
  )
);

-- Create function to update tag counts
CREATE OR REPLACE FUNCTION update_tag_counts()
RETURNS TRIGGER AS $$
BEGIN
  -- For new/updated tags
  IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
    -- Insert or update tag counts
    INSERT INTO product_tags (name, usage_count)
    SELECT UNNEST(NEW.tags), 1
    ON CONFLICT (name) DO UPDATE
    SET usage_count = product_tags.usage_count + 1,
        updated_at = now();
  END IF;

  -- For removed tags (on update)
  IF TG_OP = 'UPDATE' THEN
    UPDATE product_tags
    SET usage_count = usage_count - 1,
        updated_at = now()
    WHERE name = ANY(OLD.tags)
    AND name != ALL(NEW.tags);

    -- Clean up unused tags
    DELETE FROM product_tags
    WHERE usage_count <= 0;
  END IF;

  -- For deleted products
  IF TG_OP = 'DELETE' THEN
    UPDATE product_tags
    SET usage_count = usage_count - 1,
        updated_at = now()
    WHERE name = ANY(OLD.tags);

    -- Clean up unused tags
    DELETE FROM product_tags
    WHERE usage_count <= 0;
  END IF;

  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create trigger
CREATE TRIGGER update_product_tags
AFTER INSERT OR UPDATE OR DELETE ON products
FOR EACH ROW
EXECUTE FUNCTION update_tag_counts();