/*
  # Create Location Reference Tables and Populate Data

  1. New Tables
    - continents: Master list of continents
    - countries: Countries with continent references
    - states: States/provinces with country references
    - regions: Regions/counties with state references
    - cities: Cities with region references
    - districts: Districts/LGAs with city references

  2. Security
    - Enable RLS on all tables
    - Add policies for read access
    - Add policies for admin management

  3. Data Population
    - Insert sample data for hierarchical location structure
*/

-- Create continents table
CREATE TABLE IF NOT EXISTS continents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  code text UNIQUE NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create countries table
CREATE TABLE IF NOT EXISTS countries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text UNIQUE NOT NULL,
  continent_id uuid REFERENCES continents(id) NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create states table
CREATE TABLE IF NOT EXISTS states (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text,
  country_id uuid REFERENCES countries(id) NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(name, country_id)
);

-- Create regions table
CREATE TABLE IF NOT EXISTS regions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  state_id uuid REFERENCES states(id) NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(name, state_id)
);

-- Create cities table
CREATE TABLE IF NOT EXISTS cities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  region_id uuid REFERENCES regions(id) NOT NULL,
  latitude decimal(10, 8),
  longitude decimal(11, 8),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(name, region_id)
);

-- Create districts table
CREATE TABLE IF NOT EXISTS districts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  city_id uuid REFERENCES cities(id) NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(name, city_id)
);

-- Enable RLS on all tables
ALTER TABLE continents ENABLE ROW LEVEL SECURITY;
ALTER TABLE countries ENABLE ROW LEVEL SECURITY;
ALTER TABLE states ENABLE ROW LEVEL SECURITY;
ALTER TABLE regions ENABLE ROW LEVEL SECURITY;
ALTER TABLE cities ENABLE ROW LEVEL SECURITY;
ALTER TABLE districts ENABLE ROW LEVEL SECURITY;

-- Create policies for read access
CREATE POLICY "Anyone can view continents"
  ON continents FOR SELECT TO authenticated USING (true);

CREATE POLICY "Anyone can view countries"
  ON countries FOR SELECT TO authenticated USING (true);

CREATE POLICY "Anyone can view states"
  ON states FOR SELECT TO authenticated USING (true);

CREATE POLICY "Anyone can view regions"
  ON regions FOR SELECT TO authenticated USING (true);

CREATE POLICY "Anyone can view cities"
  ON cities FOR SELECT TO authenticated USING (true);

CREATE POLICY "Anyone can view districts"
  ON districts FOR SELECT TO authenticated USING (true);

-- Create policies for admin management
CREATE POLICY "Admins can manage continents"
  ON continents FOR ALL TO authenticated
  USING (current_setting('request.jwt.claims', true)::jsonb->>'role' = 'admin')
  WITH CHECK (current_setting('request.jwt.claims', true)::jsonb->>'role' = 'admin');

CREATE POLICY "Admins can manage countries"
  ON countries FOR ALL TO authenticated
  USING (current_setting('request.jwt.claims', true)::jsonb->>'role' = 'admin')
  WITH CHECK (current_setting('request.jwt.claims', true)::jsonb->>'role' = 'admin');

CREATE POLICY "Admins can manage states"
  ON states FOR ALL TO authenticated
  USING (current_setting('request.jwt.claims', true)::jsonb->>'role' = 'admin')
  WITH CHECK (current_setting('request.jwt.claims', true)::jsonb->>'role' = 'admin');

CREATE POLICY "Admins can manage regions"
  ON regions FOR ALL TO authenticated
  USING (current_setting('request.jwt.claims', true)::jsonb->>'role' = 'admin')
  WITH CHECK (current_setting('request.jwt.claims', true)::jsonb->>'role' = 'admin');

CREATE POLICY "Admins can manage cities"
  ON cities FOR ALL TO authenticated
  USING (current_setting('request.jwt.claims', true)::jsonb->>'role' = 'admin')
  WITH CHECK (current_setting('request.jwt.claims', true)::jsonb->>'role' = 'admin');

CREATE POLICY "Admins can manage districts"
  ON districts FOR ALL TO authenticated
  USING (current_setting('request.jwt.claims', true)::jsonb->>'role' = 'admin')
  WITH CHECK (current_setting('request.jwt.claims', true)::jsonb->>'role' = 'admin');

-- Create indexes for performance
CREATE INDEX idx_countries_continent_id ON countries(continent_id);
CREATE INDEX idx_states_country_id ON states(country_id);
CREATE INDEX idx_regions_state_id ON regions(state_id);
CREATE INDEX idx_cities_region_id ON cities(region_id);
CREATE INDEX idx_districts_city_id ON districts(city_id);
CREATE INDEX idx_cities_coordinates ON cities(latitude, longitude);

-- Insert continents
INSERT INTO continents (name, code) VALUES
  ('Africa', 'AF'),
  ('Asia', 'AS'),
  ('Europe', 'EU'),
  ('North America', 'NA'),
  ('South America', 'SA'),
  ('Oceania', 'OC'),
  ('Antarctica', 'AN')
ON CONFLICT (code) DO NOTHING;

-- Insert countries for Africa
INSERT INTO countries (name, code, continent_id) 
SELECT 'Nigeria', 'NG', id FROM continents WHERE code = 'AF'
ON CONFLICT (code) DO NOTHING;

INSERT INTO countries (name, code, continent_id) 
SELECT 'South Africa', 'ZA', id FROM continents WHERE code = 'AF'
ON CONFLICT (code) DO NOTHING;

INSERT INTO countries (name, code, continent_id) 
SELECT 'Kenya', 'KE', id FROM continents WHERE code = 'AF'
ON CONFLICT (code) DO NOTHING;

INSERT INTO countries (name, code, continent_id) 
SELECT 'Egypt', 'EG', id FROM continents WHERE code = 'AF'
ON CONFLICT (code) DO NOTHING;

INSERT INTO countries (name, code, continent_id) 
SELECT 'Ghana', 'GH', id FROM continents WHERE code = 'AF'
ON CONFLICT (code) DO NOTHING;

-- Insert countries for North America
INSERT INTO countries (name, code, continent_id) 
SELECT 'United States', 'US', id FROM continents WHERE code = 'NA'
ON CONFLICT (code) DO NOTHING;

INSERT INTO countries (name, code, continent_id) 
SELECT 'Canada', 'CA', id FROM continents WHERE code = 'NA'
ON CONFLICT (code) DO NOTHING;

INSERT INTO countries (name, code, continent_id) 
SELECT 'Mexico', 'MX', id FROM continents WHERE code = 'NA'
ON CONFLICT (code) DO NOTHING;

-- Insert countries for Europe
INSERT INTO countries (name, code, continent_id) 
SELECT 'United Kingdom', 'GB', id FROM continents WHERE code = 'EU'
ON CONFLICT (code) DO NOTHING;

INSERT INTO countries (name, code, continent_id) 
SELECT 'Germany', 'DE', id FROM continents WHERE code = 'EU'
ON CONFLICT (code) DO NOTHING;

INSERT INTO countries (name, code, continent_id) 
SELECT 'France', 'FR', id FROM continents WHERE code = 'EU'
ON CONFLICT (code) DO NOTHING;

INSERT INTO countries (name, code, continent_id) 
SELECT 'Italy', 'IT', id FROM continents WHERE code = 'EU'
ON CONFLICT (code) DO NOTHING;

-- Insert countries for Asia
INSERT INTO countries (name, code, continent_id) 
SELECT 'China', 'CN', id FROM continents WHERE code = 'AS'
ON CONFLICT (code) DO NOTHING;

INSERT INTO countries (name, code, continent_id) 
SELECT 'India', 'IN', id FROM continents WHERE code = 'AS'
ON CONFLICT (code) DO NOTHING;

INSERT INTO countries (name, code, continent_id) 
SELECT 'Japan', 'JP', id FROM continents WHERE code = 'AS'
ON CONFLICT (code) DO NOTHING;

-- Insert states for Nigeria
INSERT INTO states (name, code, country_id) 
SELECT 'Lagos', 'LA', id FROM countries WHERE code = 'NG'
ON CONFLICT (name, country_id) DO NOTHING;

INSERT INTO states (name, code, country_id) 
SELECT 'Abuja FCT', 'FC', id FROM countries WHERE code = 'NG'
ON CONFLICT (name, country_id) DO NOTHING;

INSERT INTO states (name, code, country_id) 
SELECT 'Kano', 'KN', id FROM countries WHERE code = 'NG'
ON CONFLICT (name, country_id) DO NOTHING;

INSERT INTO states (name, code, country_id) 
SELECT 'Rivers', 'RI', id FROM countries WHERE code = 'NG'
ON CONFLICT (name, country_id) DO NOTHING;

INSERT INTO states (name, code, country_id) 
SELECT 'Oyo', 'OY', id FROM countries WHERE code = 'NG'
ON CONFLICT (name, country_id) DO NOTHING;

-- Insert states for United States
INSERT INTO states (name, code, country_id) 
SELECT 'California', 'CA', id FROM countries WHERE code = 'US'
ON CONFLICT (name, country_id) DO NOTHING;

INSERT INTO states (name, code, country_id) 
SELECT 'New York', 'NY', id FROM countries WHERE code = 'US'
ON CONFLICT (name, country_id) DO NOTHING;

INSERT INTO states (name, code, country_id) 
SELECT 'Texas', 'TX', id FROM countries WHERE code = 'US'
ON CONFLICT (name, country_id) DO NOTHING;

INSERT INTO states (name, code, country_id) 
SELECT 'Florida', 'FL', id FROM countries WHERE code = 'US'
ON CONFLICT (name, country_id) DO NOTHING;

-- Insert states for United Kingdom
INSERT INTO states (name, code, country_id) 
SELECT 'England', 'EN', id FROM countries WHERE code = 'GB'
ON CONFLICT (name, country_id) DO NOTHING;

INSERT INTO states (name, code, country_id) 
SELECT 'Scotland', 'SC', id FROM countries WHERE code = 'GB'
ON CONFLICT (name, country_id) DO NOTHING;

INSERT INTO states (name, code, country_id) 
SELECT 'Wales', 'WA', id FROM countries WHERE code = 'GB'
ON CONFLICT (name, country_id) DO NOTHING;

-- Insert regions for Lagos State
INSERT INTO regions (name, state_id) 
SELECT 'Lagos Island', s.id FROM states s 
JOIN countries c ON s.country_id = c.id 
WHERE s.name = 'Lagos' AND c.code = 'NG'
ON CONFLICT (name, state_id) DO NOTHING;

INSERT INTO regions (name, state_id) 
SELECT 'Lagos Mainland', s.id FROM states s 
JOIN countries c ON s.country_id = c.id 
WHERE s.name = 'Lagos' AND c.code = 'NG'
ON CONFLICT (name, state_id) DO NOTHING;

INSERT INTO regions (name, state_id) 
SELECT 'Ikorodu', s.id FROM states s 
JOIN countries c ON s.country_id = c.id 
WHERE s.name = 'Lagos' AND c.code = 'NG'
ON CONFLICT (name, state_id) DO NOTHING;

INSERT INTO regions (name, state_id) 
SELECT 'Badagry', s.id FROM states s 
JOIN countries c ON s.country_id = c.id 
WHERE s.name = 'Lagos' AND c.code = 'NG'
ON CONFLICT (name, state_id) DO NOTHING;

INSERT INTO regions (name, state_id) 
SELECT 'Epe', s.id FROM states s 
JOIN countries c ON s.country_id = c.id 
WHERE s.name = 'Lagos' AND c.code = 'NG'
ON CONFLICT (name, state_id) DO NOTHING;

-- Insert regions for California
INSERT INTO regions (name, state_id) 
SELECT 'Bay Area', s.id FROM states s 
JOIN countries c ON s.country_id = c.id 
WHERE s.name = 'California' AND c.code = 'US'
ON CONFLICT (name, state_id) DO NOTHING;

INSERT INTO regions (name, state_id) 
SELECT 'Los Angeles County', s.id FROM states s 
JOIN countries c ON s.country_id = c.id 
WHERE s.name = 'California' AND c.code = 'US'
ON CONFLICT (name, state_id) DO NOTHING;

INSERT INTO regions (name, state_id) 
SELECT 'Orange County', s.id FROM states s 
JOIN countries c ON s.country_id = c.id 
WHERE s.name = 'California' AND c.code = 'US'
ON CONFLICT (name, state_id) DO NOTHING;

INSERT INTO regions (name, state_id) 
SELECT 'San Diego County', s.id FROM states s 
JOIN countries c ON s.country_id = c.id 
WHERE s.name = 'California' AND c.code = 'US'
ON CONFLICT (name, state_id) DO NOTHING;

-- Insert regions for New York
INSERT INTO regions (name, state_id) 
SELECT 'New York City', s.id FROM states s 
JOIN countries c ON s.country_id = c.id 
WHERE s.name = 'New York' AND c.code = 'US'
ON CONFLICT (name, state_id) DO NOTHING;

INSERT INTO regions (name, state_id) 
SELECT 'Long Island', s.id FROM states s 
JOIN countries c ON s.country_id = c.id 
WHERE s.name = 'New York' AND c.code = 'US'
ON CONFLICT (name, state_id) DO NOTHING;

-- Insert cities for Lagos Island
INSERT INTO cities (name, region_id, latitude, longitude) 
SELECT 'Victoria Island', r.id, 6.4281, 3.4219 FROM regions r 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE r.name = 'Lagos Island' AND s.name = 'Lagos' AND c.code = 'NG'
ON CONFLICT (name, region_id) DO NOTHING;

INSERT INTO cities (name, region_id, latitude, longitude) 
SELECT 'Ikoyi', r.id, 6.4474, 3.4553 FROM regions r 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE r.name = 'Lagos Island' AND s.name = 'Lagos' AND c.code = 'NG'
ON CONFLICT (name, region_id) DO NOTHING;

INSERT INTO cities (name, region_id, latitude, longitude) 
SELECT 'Lagos Island', r.id, 6.4541, 3.3947 FROM regions r 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE r.name = 'Lagos Island' AND s.name = 'Lagos' AND c.code = 'NG'
ON CONFLICT (name, region_id) DO NOTHING;

-- Insert cities for Lagos Mainland
INSERT INTO cities (name, region_id, latitude, longitude) 
SELECT 'Ikeja', r.id, 6.5954, 3.3364 FROM regions r 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE r.name = 'Lagos Mainland' AND s.name = 'Lagos' AND c.code = 'NG'
ON CONFLICT (name, region_id) DO NOTHING;

INSERT INTO cities (name, region_id, latitude, longitude) 
SELECT 'Yaba', r.id, 6.5158, 3.3696 FROM regions r 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE r.name = 'Lagos Mainland' AND s.name = 'Lagos' AND c.code = 'NG'
ON CONFLICT (name, region_id) DO NOTHING;

-- Insert cities for Bay Area
INSERT INTO cities (name, region_id, latitude, longitude) 
SELECT 'San Francisco', r.id, 37.7749, -122.4194 FROM regions r 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE r.name = 'Bay Area' AND s.name = 'California' AND c.code = 'US'
ON CONFLICT (name, region_id) DO NOTHING;

INSERT INTO cities (name, region_id, latitude, longitude) 
SELECT 'San Jose', r.id, 37.3382, -121.8863 FROM regions r 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE r.name = 'Bay Area' AND s.name = 'California' AND c.code = 'US'
ON CONFLICT (name, region_id) DO NOTHING;

INSERT INTO cities (name, region_id, latitude, longitude) 
SELECT 'Oakland', r.id, 37.8044, -122.2712 FROM regions r 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE r.name = 'Bay Area' AND s.name = 'California' AND c.code = 'US'
ON CONFLICT (name, region_id) DO NOTHING;

-- Insert cities for Los Angeles County
INSERT INTO cities (name, region_id, latitude, longitude) 
SELECT 'Los Angeles', r.id, 34.0522, -118.2437 FROM regions r 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE r.name = 'Los Angeles County' AND s.name = 'California' AND c.code = 'US'
ON CONFLICT (name, region_id) DO NOTHING;

INSERT INTO cities (name, region_id, latitude, longitude) 
SELECT 'Long Beach', r.id, 33.7701, -118.1937 FROM regions r 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE r.name = 'Los Angeles County' AND s.name = 'California' AND c.code = 'US'
ON CONFLICT (name, region_id) DO NOTHING;

-- Insert districts for Victoria Island
INSERT INTO districts (name, city_id) 
SELECT 'Oniru', ct.id FROM cities ct 
JOIN regions r ON ct.region_id = r.id 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE ct.name = 'Victoria Island' AND r.name = 'Lagos Island' AND s.name = 'Lagos' AND c.code = 'NG'
ON CONFLICT (name, city_id) DO NOTHING;

INSERT INTO districts (name, city_id) 
SELECT 'Lekki Phase 1', ct.id FROM cities ct 
JOIN regions r ON ct.region_id = r.id 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE ct.name = 'Victoria Island' AND r.name = 'Lagos Island' AND s.name = 'Lagos' AND c.code = 'NG'
ON CONFLICT (name, city_id) DO NOTHING;

INSERT INTO districts (name, city_id) 
SELECT 'Eko Atlantic', ct.id FROM cities ct 
JOIN regions r ON ct.region_id = r.id 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE ct.name = 'Victoria Island' AND r.name = 'Lagos Island' AND s.name = 'Lagos' AND c.code = 'NG'
ON CONFLICT (name, city_id) DO NOTHING;

-- Insert districts for Ikeja
INSERT INTO districts (name, city_id) 
SELECT 'Ikeja GRA', ct.id FROM cities ct 
JOIN regions r ON ct.region_id = r.id 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE ct.name = 'Ikeja' AND r.name = 'Lagos Mainland' AND s.name = 'Lagos' AND c.code = 'NG'
ON CONFLICT (name, city_id) DO NOTHING;

INSERT INTO districts (name, city_id) 
SELECT 'Allen Avenue', ct.id FROM cities ct 
JOIN regions r ON ct.region_id = r.id 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE ct.name = 'Ikeja' AND r.name = 'Lagos Mainland' AND s.name = 'Lagos' AND c.code = 'NG'
ON CONFLICT (name, city_id) DO NOTHING;

-- Insert districts for San Francisco
INSERT INTO districts (name, city_id) 
SELECT 'Downtown', ct.id FROM cities ct 
JOIN regions r ON ct.region_id = r.id 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE ct.name = 'San Francisco' AND r.name = 'Bay Area' AND s.name = 'California' AND c.code = 'US'
ON CONFLICT (name, city_id) DO NOTHING;

INSERT INTO districts (name, city_id) 
SELECT 'Mission District', ct.id FROM cities ct 
JOIN regions r ON ct.region_id = r.id 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE ct.name = 'San Francisco' AND r.name = 'Bay Area' AND s.name = 'California' AND c.code = 'US'
ON CONFLICT (name, city_id) DO NOTHING;

INSERT INTO districts (name, city_id) 
SELECT 'Marina District', ct.id FROM cities ct 
JOIN regions r ON ct.region_id = r.id 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE ct.name = 'San Francisco' AND r.name = 'Bay Area' AND s.name = 'California' AND c.code = 'US'
ON CONFLICT (name, city_id) DO NOTHING;

-- Insert districts for Los Angeles
INSERT INTO districts (name, city_id) 
SELECT 'Hollywood', ct.id FROM cities ct 
JOIN regions r ON ct.region_id = r.id 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE ct.name = 'Los Angeles' AND r.name = 'Los Angeles County' AND s.name = 'California' AND c.code = 'US'
ON CONFLICT (name, city_id) DO NOTHING;

INSERT INTO districts (name, city_id) 
SELECT 'Downtown LA', ct.id FROM cities ct 
JOIN regions r ON ct.region_id = r.id 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE ct.name = 'Los Angeles' AND r.name = 'Los Angeles County' AND s.name = 'California' AND c.code = 'US'
ON CONFLICT (name, city_id) DO NOTHING;

INSERT INTO districts (name, city_id) 
SELECT 'Venice', ct.id FROM cities ct 
JOIN regions r ON ct.region_id = r.id 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE ct.name = 'Los Angeles' AND r.name = 'Los Angeles County' AND s.name = 'California' AND c.code = 'US'
ON CONFLICT (name, city_id) DO NOTHING;

-- Update statistics
ANALYZE continents;
ANALYZE countries;
ANALYZE states;
ANALYZE regions;
ANALYZE cities;
ANALYZE districts;