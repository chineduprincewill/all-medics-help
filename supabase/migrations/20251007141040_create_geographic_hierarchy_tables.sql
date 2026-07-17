/*
  # Create Geographic Hierarchy Tables

  1. New Tables
    - `continents` - Top-level geographic division
      - `id` (uuid, primary key)
      - `name` (text, unique) - Continent name
      - `code` (text, unique) - Continent code
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `countries` - Countries within continents
      - `id` (uuid, primary key)
      - `name` (text) - Country name
      - `code` (text, unique) - ISO country code
      - `continent_id` (uuid, foreign key to continents)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `states` - States/provinces within countries
      - `id` (uuid, primary key)
      - `name` (text) - State name
      - `code` (text) - State code
      - `country_id` (uuid, foreign key to countries)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `regions` - Regions within states
      - `id` (uuid, primary key)
      - `name` (text) - Region name
      - `state_id` (uuid, foreign key to states)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `cities` - Cities within regions
      - `id` (uuid, primary key)
      - `name` (text) - City name
      - `region_id` (uuid, foreign key to regions)
      - `latitude` (numeric)
      - `longitude` (numeric)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `districts` - Districts within cities
      - `id` (uuid, primary key)
      - `name` (text) - District name
      - `city_id` (uuid, foreign key to cities)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Add policies for public read access
    - Add policies for authenticated users to manage data
    
  3. Indexes
    - Add indexes for foreign keys
    - Add indexes for location coordinates
*/

-- Create continents table
CREATE TABLE IF NOT EXISTS continents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  code text NOT NULL UNIQUE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE continents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view continents"
  ON continents FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Authenticated users can manage continents"
  ON continents FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create countries table
CREATE TABLE IF NOT EXISTS countries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text NOT NULL UNIQUE,
  continent_id uuid NOT NULL REFERENCES continents(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE countries ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_countries_continent_id 
  ON countries(continent_id);

CREATE POLICY "Anyone can view countries"
  ON countries FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Authenticated users can manage countries"
  ON countries FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create states table
CREATE TABLE IF NOT EXISTS states (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text,
  country_id uuid NOT NULL REFERENCES countries(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(name, country_id)
);

ALTER TABLE states ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_states_country_id 
  ON states(country_id);

CREATE POLICY "Anyone can view states"
  ON states FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Authenticated users can manage states"
  ON states FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create regions table
CREATE TABLE IF NOT EXISTS regions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  state_id uuid NOT NULL REFERENCES states(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(name, state_id)
);

ALTER TABLE regions ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_regions_state_id 
  ON regions(state_id);

CREATE POLICY "Anyone can view regions"
  ON regions FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Authenticated users can manage regions"
  ON regions FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create cities table
CREATE TABLE IF NOT EXISTS cities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  region_id uuid NOT NULL REFERENCES regions(id),
  latitude numeric(10, 8),
  longitude numeric(11, 8),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(name, region_id)
);

ALTER TABLE cities ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_cities_region_id 
  ON cities(region_id);

CREATE INDEX IF NOT EXISTS idx_cities_coordinates 
  ON cities(latitude, longitude);

CREATE POLICY "Anyone can view cities"
  ON cities FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Authenticated users can manage cities"
  ON cities FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create districts table
CREATE TABLE IF NOT EXISTS districts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  city_id uuid NOT NULL REFERENCES cities(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(name, city_id)
);

ALTER TABLE districts ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_districts_city_id 
  ON districts(city_id);

CREATE POLICY "Anyone can view districts"
  ON districts FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Authenticated users can manage districts"
  ON districts FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);