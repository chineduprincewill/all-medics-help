/*
  # Fix Product Tags and RLS Policies

  1. New Tables
    - `product_tags` table for tracking product tag usage
      - `id` (uuid, primary key)
      - `name` (text, unique)
      - `usage_count` (integer)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on product_tags table
    - Add policies for read access and admin management
    
  3. Changes
    - Fix profiles table RLS policies to prevent recursion
    - Add distance calculation function
*/

-- Create product_tags table
CREATE TABLE IF NOT EXISTS product_tags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  usage_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE product_tags ENABLE ROW LEVEL SECURITY;

-- Add policies for product_tags
CREATE POLICY "Anyone can view product tags"
  ON product_tags
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Only admins can modify product tags"
  ON product_tags
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Fix profiles RLS policies to prevent recursion
DROP POLICY IF EXISTS "Users can view related healthcare profiles" ON profiles;

CREATE POLICY "Users can view related healthcare profiles"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (
    id IN (
      SELECT provider_id FROM appointments WHERE patient_id = auth.uid()
      UNION
      SELECT patient_id FROM appointments WHERE provider_id = auth.uid()
    )
  );

-- Create distance calculation function
CREATE OR REPLACE FUNCTION calculate_distance(
  lat1 float8,
  lon1 float8,
  lat2 float8,
  lon2 float8
)
RETURNS float8
LANGUAGE plpgsql
AS $$
DECLARE
  R float8 := 6371000; -- Earth radius in meters
  φ1 float8;
  φ2 float8;
  Δφ float8;
  Δλ float8;
  a float8;
  c float8;
  d float8;
BEGIN
  -- Convert latitude and longitude to radians
  φ1 := radians(lat1);
  φ2 := radians(lat2);
  Δφ := radians(lat2 - lat1);
  Δλ := radians(lon2 - lon1);

  -- Haversine formula
  a := sin(Δφ/2) * sin(Δφ/2) +
       cos(φ1) * cos(φ2) *
       sin(Δλ/2) * sin(Δλ/2);
  c := 2 * atan2(sqrt(a), sqrt(1-a));
  d := R * c;

  RETURN d;
END;
$$;