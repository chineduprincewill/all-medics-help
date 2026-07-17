CREATE TABLE IF NOT EXISTS product_inventory_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  change_qty integer NOT NULL,
  reason text NOT NULL DEFAULT 'restock',
  notes text,
  quantity_after integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

ALTER TABLE product_inventory_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "provider_select_own_history" ON product_inventory_history FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM products p WHERE p.id = product_id AND p.provider_id = auth.uid())
  );

CREATE POLICY "provider_insert_own_history" ON product_inventory_history FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM products p WHERE p.id = product_id AND p.provider_id = auth.uid())
  );

CREATE POLICY "provider_update_own_history" ON product_inventory_history FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM products p WHERE p.id = product_id AND p.provider_id = auth.uid())
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM products p WHERE p.id = product_id AND p.provider_id = auth.uid())
  );

CREATE POLICY "provider_delete_own_history" ON product_inventory_history FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM products p WHERE p.id = product_id AND p.provider_id = auth.uid())
  );
