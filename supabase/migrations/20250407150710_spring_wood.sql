/*
  # Update Location Hierarchy in Products Table

  1. Changes
    - Combine District/LGA into a single level
    - Update indexes for new structure

  2. New Structure
    - continent
    - country
    - state/province
    - region/county
    - city
    - district/lga
*/

-- Rename lga column to district to combine them
ALTER TABLE products
RENAME COLUMN lga TO district;

-- Drop existing indexes
DROP INDEX IF EXISTS products_lga_idx;
DROP INDEX IF EXISTS products_location_hierarchy_idx;

-- Create new composite index with updated hierarchy
CREATE INDEX products_location_hierarchy_idx 
ON products(continent, country, state, region, city, district);