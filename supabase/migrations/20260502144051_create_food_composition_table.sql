
/*
  # Create food_composition table

  1. New Tables
    - `food_composition`
      - `id` (uuid, primary key)
      - `food_group` (text) - e.g. "Cereals and their products"
      - `food_code` (text) - e.g. "01_188"
      - `food_name` (text) - e.g. "Biscuit (sweet, plain, unfortified)"
      - `scientific_name` (text, nullable)
      - `country` (text, nullable)
      - `food_form` (text) - e.g. "Ultra-processed"
      - `description` (text) - e.g. "Industrially produced"
      - `constituent` (text) - e.g. "Macronutrient"
      - `category` (text) - e.g. "Alcohol", "Carbohydrate", "Protein"
      - `component` (text) - e.g. "Alcohol", "Carbohydrates", "Proteins", "Tryptophan"
      - `unit` (text) - e.g. "g", "mg"
      - `concentration` (numeric, nullable) - numeric value of concentration
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS
    - Authenticated users can read all rows
    - Only admins (via admin_users table) can insert/update/delete
*/

CREATE TABLE IF NOT EXISTS food_composition (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  food_group text NOT NULL DEFAULT '',
  food_code text NOT NULL DEFAULT '',
  food_name text NOT NULL DEFAULT '',
  scientific_name text,
  country text,
  food_form text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  constituent text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT '',
  component text NOT NULL DEFAULT '',
  unit text NOT NULL DEFAULT '',
  concentration numeric,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE food_composition ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read food composition data"
  ON food_composition FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can insert food composition data"
  ON food_composition FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users WHERE admin_users.id = auth.uid()
    )
  );

CREATE POLICY "Admins can update food composition data"
  ON food_composition FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users WHERE admin_users.id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users WHERE admin_users.id = auth.uid()
    )
  );

CREATE POLICY "Admins can delete food composition data"
  ON food_composition FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users WHERE admin_users.id = auth.uid()
    )
  );
