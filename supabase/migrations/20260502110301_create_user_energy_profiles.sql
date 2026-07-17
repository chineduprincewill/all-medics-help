/*
  # Create User Energy Profiles Table

  ## Purpose
  Stores personal biometric data used to calculate daily energy requirements (DER)
  using the Mifflin-St Jeor equation (BMR) multiplied by a Physical Activity Level (PAL) factor.

  ## New Tables

  ### `user_energy_profiles`
  - `id` (uuid, PK) - unique identifier
  - `user_id` (uuid, FK -> profiles.id) - one profile per user
  - `weight_kg` (numeric) - body weight in kilograms
  - `height_cm` (numeric) - height in centimetres
  - `age_years` (integer) - age in years
  - `sex` (text) - 'male' or 'female' (determines BMR offset)
  - `activity_level` (text) - sedentary | lightly_active | moderately_active | very_active | extra_active
  - `bmr_kcal` (numeric) - computed Basal Metabolic Rate in kcal (stored for display)
  - `der_kcal` (numeric) - computed Daily Energy Requirement in kcal (stored for display)
  - `der_kj` (numeric) - DER converted to kJ (1 kcal = 4.184 kJ)
  - `created_at` / `updated_at` timestamps

  ## Security
  - RLS enabled; users can only read/write their own record
*/

CREATE TABLE IF NOT EXISTS user_energy_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  weight_kg numeric(6,2) NOT NULL CHECK (weight_kg > 0),
  height_cm numeric(6,2) NOT NULL CHECK (height_cm > 0),
  age_years integer NOT NULL CHECK (age_years > 0 AND age_years < 130),
  sex text NOT NULL CHECK (sex IN ('male', 'female')),
  activity_level text NOT NULL DEFAULT 'sedentary' CHECK (
    activity_level IN ('sedentary', 'lightly_active', 'moderately_active', 'very_active', 'extra_active')
  ),
  bmr_kcal numeric(8,2),
  der_kcal numeric(8,2),
  der_kj numeric(10,2),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE (user_id)
);

ALTER TABLE user_energy_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own energy profile"
  ON user_energy_profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own energy profile"
  ON user_energy_profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own energy profile"
  ON user_energy_profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own energy profile"
  ON user_energy_profiles FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Keep updated_at current
CREATE OR REPLACE FUNCTION update_user_energy_profiles_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_user_energy_profiles_updated_at
  BEFORE UPDATE ON user_energy_profiles
  FOR EACH ROW EXECUTE FUNCTION update_user_energy_profiles_updated_at();
