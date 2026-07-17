/*
  # Add Provider Association to Products

  1. Changes
    - Add provider_id column to products table
    - Add foreign key constraint to profiles table
    - Update RLS policies to allow healthcare providers to manage their own products
    - Add index on provider_id for better query performance

  2. Security
    - Enable RLS for products table
    - Add policies for healthcare providers to manage their products
    - Add policies for customers to view published products
*/

-- Add provider_id to products table
ALTER TABLE products
ADD COLUMN provider_id uuid REFERENCES profiles(id);

-- Create index for better query performance
CREATE INDEX products_provider_id_idx ON products(provider_id);

-- Update RLS policies for products
DROP POLICY IF EXISTS "Anyone can view products" ON products;
DROP POLICY IF EXISTS "Only admins can insert products" ON products;
DROP POLICY IF EXISTS "Only admins can update products" ON products;

-- Create new policies for products
CREATE POLICY "Anyone can view published products"
  ON products
  FOR SELECT
  TO authenticated
  USING (is_published = true);

CREATE POLICY "Healthcare providers can manage their own products"
  ON products
  FOR ALL
  TO authenticated
  USING (
    (provider_id = auth.uid() AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'healthcare'
    ))
    OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    (provider_id = auth.uid() AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'healthcare'
    ))
    OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Update inventory policies
DROP POLICY IF EXISTS "Only admins can view inventory" ON product_inventory;
DROP POLICY IF EXISTS "Only admins can modify inventory" ON product_inventory;

CREATE POLICY "Healthcare providers can manage their inventory"
  ON product_inventory
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM products
      WHERE products.id = product_inventory.product_id
      AND (
        (products.provider_id = auth.uid() AND EXISTS (
          SELECT 1 FROM profiles
          WHERE profiles.id = auth.uid()
          AND profiles.role = 'healthcare'
        ))
        OR
        EXISTS (
          SELECT 1 FROM profiles
          WHERE profiles.id = auth.uid()
          AND profiles.role = 'admin'
        )
      )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM products
      WHERE products.id = product_inventory.product_id
      AND (
        (products.provider_id = auth.uid() AND EXISTS (
          SELECT 1 FROM profiles
          WHERE profiles.id = auth.uid()
          AND profiles.role = 'healthcare'
        ))
        OR
        EXISTS (
          SELECT 1 FROM profiles
          WHERE profiles.id = auth.uid()
          AND profiles.role = 'admin'
        )
      )
    )
  );

-- Update product images policies
DROP POLICY IF EXISTS "Only admins can modify product images" ON product_images;

CREATE POLICY "Healthcare providers can manage their product images"
  ON product_images
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM products
      WHERE products.id = product_images.product_id
      AND (
        (products.provider_id = auth.uid() AND EXISTS (
          SELECT 1 FROM profiles
          WHERE profiles.id = auth.uid()
          AND profiles.role = 'healthcare'
        ))
        OR
        EXISTS (
          SELECT 1 FROM profiles
          WHERE profiles.id = auth.uid()
          AND profiles.role = 'admin'
        )
      )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM products
      WHERE products.id = product_images.product_id
      AND (
        (products.provider_id = auth.uid() AND EXISTS (
          SELECT 1 FROM profiles
          WHERE profiles.id = auth.uid()
          AND profiles.role = 'healthcare'
        ))
        OR
        EXISTS (
          SELECT 1 FROM profiles
          WHERE profiles.id = auth.uid()
          AND profiles.role = 'admin'
        )
      )
    )
  );