/*
  # Add Hierarchical Location Fields to Products Table

  1. New Fields
    - continent: The continent where the product is available
    - country: The country where the product is available
    - state: The state/province where the product is available
    - city: The city where the product is available
    - district: The district/area where the product is available

  2. Changes
    - Add location-related columns to products table
    - Add indexes for location-based queries
    - Add composite index for hierarchical queries
*/

-- Add location-related columns
ALTER TABLE products
DROP COLUMN IF EXISTS location;

ALTER TABLE products
ADD COLUMN continent text,
ADD COLUMN country text,
ADD COLUMN state text,
ADD COLUMN city text,
ADD COLUMN district text;

-- Create individual indexes for each location field
CREATE INDEX IF NOT EXISTS products_continent_idx ON products(continent);
CREATE INDEX IF NOT EXISTS products_country_idx ON products(country);
CREATE INDEX IF NOT EXISTS products_state_idx ON products(state);
CREATE INDEX IF NOT EXISTS products_city_idx ON products(city);
CREATE INDEX IF NOT EXISTS products_district_idx ON products(district);

-- Create composite index for hierarchical queries
CREATE INDEX IF NOT EXISTS products_location_hierarchy_idx 
ON products(continent, country, state, city, district);