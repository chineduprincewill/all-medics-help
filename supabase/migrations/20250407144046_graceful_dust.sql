/*
  # Add Location Field to Products Table

  1. New Fields
    - location: text - The location/region where the product is available
    - location_index: Index for faster location-based searches

  2. Changes
    - Add location column to products table
    - Add index for location-based queries
*/

-- Add location column to products table
ALTER TABLE products
ADD COLUMN IF NOT EXISTS location text;

-- Create index for location-based searches
CREATE INDEX IF NOT EXISTS products_location_idx ON products(location);