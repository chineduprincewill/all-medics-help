/*
  # Update Location Hierarchy in Products Table

  1. Changes
    - Separate Region and LGA into distinct levels
    - Update indexes for new structure

  2. New Structure
    - continent
    - country
    - state/province
    - region/county
    - city
    - lga (Local Government Area)
*/

-- Drop existing indexes
DROP INDEX IF EXISTS products_location_hierarchy_idx;

-- Create new composite index with correct hierarchy
CREATE INDEX products_location_hierarchy_idx 
ON products(continent, country, state, region, city, lga);