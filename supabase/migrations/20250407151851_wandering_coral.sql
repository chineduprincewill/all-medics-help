/*
  # Add Location Coordinates and Distance Filtering

  1. Changes
    - Add latitude and longitude columns to products table
    - Add index for location-based queries
    - Add function to calculate distance between two points
*/

-- Add coordinates columns
ALTER TABLE products
ADD COLUMN latitude decimal(10, 8),
ADD COLUMN longitude decimal(11, 8);

-- Create index for location-based queries
CREATE INDEX products_location_coords_idx ON products(latitude, longitude);

-- Create function to calculate distance between two points (using Haversine formula)
CREATE OR REPLACE FUNCTION calculate_distance(
  lat1 float,
  lon1 float,
  lat2 float,
  lon2 float,
  OUT distance float
)
LANGUAGE plpgsql
AS $$
DECLARE
  R float := 6371; -- Earth's radius in kilometers
  rad float := pi()/180; -- Convert degrees to radians
  lat1_rad float := lat1 * rad;
  lat2_rad float := lat2 * rad;
  delta_lat float := (lat2 - lat1) * rad;
  delta_lon float := (lon2 - lon1) * rad;
  a float;
  c float;
BEGIN
  -- Haversine formula
  a := sin(delta_lat/2) * sin(delta_lat/2) +
       cos(lat1_rad) * cos(lat2_rad) *
       sin(delta_lon/2) * sin(delta_lon/2);
  c := 2 * atan2(sqrt(a), sqrt(1-a));
  distance := R * c * 1000; -- Convert to meters
END;
$$;