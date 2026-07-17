-- Fix dosage_form CHECK constraint to allow NULL (column is nullable but constraint blocks it)
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_dosage_form_check;
ALTER TABLE products ADD CONSTRAINT products_dosage_form_check
  CHECK (dosage_form IS NULL OR dosage_form = ANY (ARRAY[
    'Tablet', 'Capsule', 'Liquid', 'Injection', 'Cream',
    'Ointment', 'Gel', 'Powder', 'Spray', 'Patch', 'Other'
  ]));

-- Add verification_url column to products
ALTER TABLE products ADD COLUMN IF NOT EXISTS verification_url text;

-- Create product_hmo_coverage table
CREATE TABLE IF NOT EXISTS product_hmo_coverage (
  id              uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id      uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  hmo_name        text NOT NULL,
  policy_category text NOT NULL,
  notes           text,
  created_at      timestamptz DEFAULT now(),
  updated_at      timestamptz DEFAULT now()
);

ALTER TABLE product_hmo_coverage ENABLE ROW LEVEL SECURITY;

-- Providers manage their own product's HMO coverage
CREATE POLICY "hmo_coverage_select_all" ON product_hmo_coverage
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "hmo_coverage_insert_provider" ON product_hmo_coverage
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM products p WHERE p.id = product_id AND p.provider_id = auth.uid()
    )
  );

CREATE POLICY "hmo_coverage_update_provider" ON product_hmo_coverage
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM products p WHERE p.id = product_id AND p.provider_id = auth.uid()
    )
  );

CREATE POLICY "hmo_coverage_delete_provider" ON product_hmo_coverage
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM products p WHERE p.id = product_id AND p.provider_id = auth.uid()
    )
  );
