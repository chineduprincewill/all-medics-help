/*
  # Create Specializations and Licensing Tables

  1. New Tables
    - `specializations` - Medical specializations for healthcare providers
      - `id` (uuid, primary key)
      - `name` (text, not null) - Specialization name
      - `description` (text) - Description of the specialization
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `licensing_authorities` - Healthcare licensing authorities
      - `id` (uuid, primary key)
      - `name` (text, not null) - Authority name
      - `country` (text, not null) - Country where authority operates
      - `website` (text) - Authority website URL
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Add policies for public read access
    - Add policies for authenticated users to manage data
*/

-- Create specializations table
CREATE TABLE IF NOT EXISTS specializations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE specializations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view specializations"
  ON specializations FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Authenticated users can manage specializations"
  ON specializations FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create licensing_authorities table
CREATE TABLE IF NOT EXISTS licensing_authorities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  country text NOT NULL,
  website text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(name, country)
);

ALTER TABLE licensing_authorities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view licensing authorities"
  ON licensing_authorities FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Authenticated users can manage licensing authorities"
  ON licensing_authorities FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);