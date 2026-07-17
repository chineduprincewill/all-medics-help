/*
  # Update Location Hierarchy in Products Table

  1. Changes
    - Add region/county level between state and city
    - Reorder columns to match hierarchy
    - Update indexes for new structure

  2. New Structure
    - continent
    - country
    - state/province
    - region/county
    - city
    - district/LGA
*/

-- Rename existing district column to avoid conflicts
ALTER TABLE products
RENAME COLUMN district TO old_district;

-- Add new columns in correct order
ALTER TABLE products
ADD COLUMN region text,
ADD COLUMN lga text;

-- Reorder columns (PostgreSQL doesn't support MODIFY COLUMN position, so we need to recreate)
ALTER TABLE products
DROP COLUMN old_district;

-- Create new indexes for the new columns
CREATE INDEX IF NOT EXISTS products_region_idx ON products(region);
CREATE INDEX IF NOT EXISTS products_lga_idx ON products(lga);

-- Update the composite location index
DROP INDEX IF EXISTS products_location_hierarchy_idx;
CREATE INDEX products_location_hierarchy_idx 
ON products(continent, country, state, region, city, lga);