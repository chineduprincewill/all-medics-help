-- Allow anyone (anon + authenticated) to read inventory for published products
CREATE POLICY "Anyone can view inventory of published products"
  ON product_inventory FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM products
      WHERE products.id = product_inventory.product_id
        AND products.is_published = true
    )
  );

-- Also ensure products table has anon SELECT access (belt-and-suspenders)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'products'
      AND policyname = 'Anon can view published products'
  ) THEN
    CREATE POLICY "Anon can view published products"
      ON products FOR SELECT
      TO anon
      USING (is_published = true);
  END IF;
END $$;
