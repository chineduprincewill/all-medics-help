/*
  # Update Profiles Table with Missing Columns (Fixed)

  1. New Columns
    - Geographic location foreign keys
    - Profile completion tracking
    - Healthcare provider details
    - Licensing information
    - Organization details
    - HMO and billing information

  2. Foreign Keys
    - Add foreign keys to geographic hierarchy tables
    - Add foreign key to specializations table
    - Add foreign key to licensing_authorities table

  3. Constraints
    - Update last_name constraint to allow NULL values
*/

-- Add geographic location foreign key columns
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'continent_id'
  ) THEN
    ALTER TABLE profiles ADD COLUMN continent_id uuid REFERENCES continents(id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'country_id'
  ) THEN
    ALTER TABLE profiles ADD COLUMN country_id uuid REFERENCES countries(id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'state_id'
  ) THEN
    ALTER TABLE profiles ADD COLUMN state_id uuid REFERENCES states(id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'region_id'
  ) THEN
    ALTER TABLE profiles ADD COLUMN region_id uuid REFERENCES regions(id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'city_id'
  ) THEN
    ALTER TABLE profiles ADD COLUMN city_id uuid REFERENCES cities(id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'district_id'
  ) THEN
    ALTER TABLE profiles ADD COLUMN district_id uuid REFERENCES districts(id);
  END IF;
END $$;

-- Add profile completion tracking columns
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'profile_completion_percentage'
  ) THEN
    ALTER TABLE profiles ADD COLUMN profile_completion_percentage integer DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'profile_completion_dont_show'
  ) THEN
    ALTER TABLE profiles ADD COLUMN profile_completion_dont_show boolean DEFAULT false;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'profile_completion_reminder_dismissed_at'
  ) THEN
    ALTER TABLE profiles ADD COLUMN profile_completion_reminder_dismissed_at timestamptz;
  END IF;
END $$;

-- Add address and location columns
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'street_address'
  ) THEN
    ALTER TABLE profiles ADD COLUMN street_address text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'latitude'
  ) THEN
    ALTER TABLE profiles ADD COLUMN latitude numeric(10, 8);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'longitude'
  ) THEN
    ALTER TABLE profiles ADD COLUMN longitude numeric(11, 8);
  END IF;
END $$;

-- Add healthcare provider columns
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'specialization_id'
  ) THEN
    ALTER TABLE profiles ADD COLUMN specialization_id uuid REFERENCES specializations(id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'sub_specialty'
  ) THEN
    ALTER TABLE profiles ADD COLUMN sub_specialty text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'name_tags'
  ) THEN
    ALTER TABLE profiles ADD COLUMN name_tags text[];
  END IF;
END $$;

-- Add licensing columns
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'licensing_authority_id'
  ) THEN
    ALTER TABLE profiles ADD COLUMN licensing_authority_id uuid REFERENCES licensing_authorities(id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'registration_date'
  ) THEN
    ALTER TABLE profiles ADD COLUMN registration_date date;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'registration_number'
  ) THEN
    ALTER TABLE profiles ADD COLUMN registration_number text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'license_expiration_date'
  ) THEN
    ALTER TABLE profiles ADD COLUMN license_expiration_date date;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'license_image_url'
  ) THEN
    ALTER TABLE profiles ADD COLUMN license_image_url text;
  END IF;
END $$;

-- Add organization columns
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'entity_type'
  ) THEN
    ALTER TABLE profiles ADD COLUMN entity_type text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'website'
  ) THEN
    ALTER TABLE profiles ADD COLUMN website text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'professional_email'
  ) THEN
    ALTER TABLE profiles ADD COLUMN professional_email text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'official_email'
  ) THEN
    ALTER TABLE profiles ADD COLUMN official_email text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'acronym'
  ) THEN
    ALTER TABLE profiles ADD COLUMN acronym text;
  END IF;
END $$;

-- Add regulatory columns
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'establishment_act_title'
  ) THEN
    ALTER TABLE profiles ADD COLUMN establishment_act_title text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'establishment_act_pdf_url'
  ) THEN
    ALTER TABLE profiles ADD COLUMN establishment_act_pdf_url text;
  END IF;
END $$;

-- Add provider categories and information columns
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'provider_categories'
  ) THEN
    ALTER TABLE profiles ADD COLUMN provider_categories text[];
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'hmo_information'
  ) THEN
    ALTER TABLE profiles ADD COLUMN hmo_information jsonb DEFAULT '{}'::jsonb;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'billing_information'
  ) THEN
    ALTER TABLE profiles ADD COLUMN billing_information jsonb DEFAULT '{}'::jsonb;
  END IF;
END $$;

-- Create indexes for new foreign keys
CREATE INDEX IF NOT EXISTS idx_profiles_continent_id 
  ON profiles(continent_id);

CREATE INDEX IF NOT EXISTS idx_profiles_country_id 
  ON profiles(country_id);

CREATE INDEX IF NOT EXISTS idx_profiles_state_id 
  ON profiles(state_id);

CREATE INDEX IF NOT EXISTS idx_profiles_region_id 
  ON profiles(region_id);

CREATE INDEX IF NOT EXISTS idx_profiles_city_id 
  ON profiles(city_id);

CREATE INDEX IF NOT EXISTS idx_profiles_district_id 
  ON profiles(district_id);

CREATE INDEX IF NOT EXISTS idx_profiles_location 
  ON profiles(continent_id, country_id, state_id, region_id, city_id, district_id);