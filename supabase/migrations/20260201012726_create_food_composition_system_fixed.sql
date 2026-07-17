/*
  # Create Food Composition and Nutrition Monitoring System

  1. New Tables
    - `nutrient_types` - Master list of nutrients (carbohydrate, protein, fat, etc.)
    - `food_items` - Staple foods with base information
    - `food_nutrients` - Nutrient concentrations per food item
    - `production_methods` - Food production methods (Husbandry, etc.)
    - `handling_exposures` - Environmental exposures (Light, Heat, Oxygen, etc.)
    - `processing_methods` - Processing techniques (Freezing, Canning, etc.)
    - `preparation_methods` - Preparation techniques (Cooking, Cutting, etc.)
    - `food_production` - Links food to production methods
    - `food_handling` - Links food to handling exposures
    - `food_processing` - Links food to processing methods with yield/retention factors
    - `food_preparation` - Links food to preparation methods with duration
    - `physiological_states` - Life stages (growth, pregnancy, etc.)
    - `clinical_conditions` - Medical conditions (Diabetes, Obesity, etc.)
    - `dietary_requirements` - Reference nutrient values per condition/state
    - `user_nutrition_profiles` - User's physiological state and conditions
    - `user_food_logs` - Daily food consumption tracking

  2. Security
    - Enable RLS on all tables
    - Customers can view food data and manage their own logs
    - Admin can manage food composition data (via separate admin authentication)
    - Healthcare providers can view patient nutrition data
*/

-- =====================================================
-- NUTRIENT TYPES
-- =====================================================
CREATE TABLE IF NOT EXISTS nutrient_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  unit text NOT NULL, -- mg, g, mcg, IU, etc.
  category text NOT NULL, -- macronutrient, vitamin, mineral, other
  description text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE nutrient_types ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view nutrient types"
  ON nutrient_types FOR SELECT
  TO authenticated
  USING (true);

-- Admin policies will be handled via admin edge functions

-- =====================================================
-- FOOD ITEMS
-- =====================================================
CREATE TABLE IF NOT EXISTS food_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text NOT NULL, -- staple, vegetable, fruit, protein, dairy, etc.
  description text,
  standard_serving_size numeric(10,2) NOT NULL, -- in grams
  standard_serving_unit text DEFAULT 'g',
  energy_value_kcal numeric(10,2) NOT NULL DEFAULT 0, -- Energy per 100g
  energy_value_kj numeric(10,2) NOT NULL DEFAULT 0, -- Energy per 100g
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE food_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active food items"
  ON food_items FOR SELECT
  TO authenticated
  USING (is_active = true);

-- =====================================================
-- FOOD NUTRIENTS
-- =====================================================
CREATE TABLE IF NOT EXISTS food_nutrients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  food_item_id uuid NOT NULL REFERENCES food_items(id) ON DELETE CASCADE,
  nutrient_type_id uuid NOT NULL REFERENCES nutrient_types(id) ON DELETE CASCADE,
  concentration numeric(10,4) NOT NULL, -- per 100g of food
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(food_item_id, nutrient_type_id)
);

ALTER TABLE food_nutrients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view food nutrients"
  ON food_nutrients FOR SELECT
  TO authenticated
  USING (true);

-- =====================================================
-- PRODUCTION METHODS
-- =====================================================
CREATE TABLE IF NOT EXISTS production_methods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  description text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE production_methods ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view production methods"
  ON production_methods FOR SELECT
  TO authenticated
  USING (true);

-- =====================================================
-- HANDLING EXPOSURES
-- =====================================================
CREATE TABLE IF NOT EXISTS handling_exposures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  description text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE handling_exposures ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view handling exposures"
  ON handling_exposures FOR SELECT
  TO authenticated
  USING (true);

-- =====================================================
-- PROCESSING METHODS
-- =====================================================
CREATE TABLE IF NOT EXISTS processing_methods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  description text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE processing_methods ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view processing methods"
  ON processing_methods FOR SELECT
  TO authenticated
  USING (true);

-- =====================================================
-- PREPARATION METHODS
-- =====================================================
CREATE TABLE IF NOT EXISTS preparation_methods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  description text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE preparation_methods ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view preparation methods"
  ON preparation_methods FOR SELECT
  TO authenticated
  USING (true);

-- =====================================================
-- FOOD PRODUCTION (Junction)
-- =====================================================
CREATE TABLE IF NOT EXISTS food_production (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  food_item_id uuid NOT NULL REFERENCES food_items(id) ON DELETE CASCADE,
  production_method_id uuid NOT NULL REFERENCES production_methods(id) ON DELETE CASCADE,
  notes text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(food_item_id, production_method_id)
);

ALTER TABLE food_production ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view food production"
  ON food_production FOR SELECT
  TO authenticated
  USING (true);

-- =====================================================
-- FOOD HANDLING (Junction)
-- =====================================================
CREATE TABLE IF NOT EXISTS food_handling (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  food_item_id uuid NOT NULL REFERENCES food_items(id) ON DELETE CASCADE,
  handling_exposure_id uuid NOT NULL REFERENCES handling_exposures(id) ON DELETE CASCADE,
  impact_level text, -- low, medium, high
  notes text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(food_item_id, handling_exposure_id)
);

ALTER TABLE food_handling ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view food handling"
  ON food_handling FOR SELECT
  TO authenticated
  USING (true);

-- =====================================================
-- FOOD PROCESSING (Junction with factors)
-- =====================================================
CREATE TABLE IF NOT EXISTS food_processing (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  food_item_id uuid NOT NULL REFERENCES food_items(id) ON DELETE CASCADE,
  processing_method_id uuid NOT NULL REFERENCES processing_methods(id) ON DELETE CASCADE,
  yield_factor numeric(5,3) DEFAULT 1.000, -- Weight change after processing
  retention_factor numeric(5,3) DEFAULT 1.000, -- Nutrient retention after processing
  notes text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(food_item_id, processing_method_id)
);

ALTER TABLE food_processing ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view food processing"
  ON food_processing FOR SELECT
  TO authenticated
  USING (true);

-- =====================================================
-- FOOD PREPARATION (Junction with duration)
-- =====================================================
CREATE TABLE IF NOT EXISTS food_preparation (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  food_item_id uuid NOT NULL REFERENCES food_items(id) ON DELETE CASCADE,
  preparation_method_id uuid NOT NULL REFERENCES preparation_methods(id) ON DELETE CASCADE,
  duration_minutes integer, -- Optional duration
  temperature_celsius integer, -- For cooking methods
  yield_factor numeric(5,3) DEFAULT 1.000,
  retention_factor numeric(5,3) DEFAULT 1.000,
  notes text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(food_item_id, preparation_method_id)
);

ALTER TABLE food_preparation ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view food preparation"
  ON food_preparation FOR SELECT
  TO authenticated
  USING (true);

-- =====================================================
-- PHYSIOLOGICAL STATES
-- =====================================================
CREATE TABLE IF NOT EXISTS physiological_states (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  description text,
  age_group text, -- infant, child, adolescent, adult, elderly
  created_at timestamptz DEFAULT now()
);

ALTER TABLE physiological_states ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view physiological states"
  ON physiological_states FOR SELECT
  TO authenticated
  USING (true);

-- =====================================================
-- CLINICAL CONDITIONS
-- =====================================================
CREATE TABLE IF NOT EXISTS clinical_conditions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  description text,
  dietary_focus text, -- What to focus on nutritionally
  created_at timestamptz DEFAULT now()
);

ALTER TABLE clinical_conditions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view clinical conditions"
  ON clinical_conditions FOR SELECT
  TO authenticated
  USING (true);

-- =====================================================
-- DIETARY REQUIREMENTS (Reference Values)
-- =====================================================
CREATE TABLE IF NOT EXISTS dietary_requirements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nutrient_type_id uuid NOT NULL REFERENCES nutrient_types(id) ON DELETE CASCADE,
  physiological_state_id uuid REFERENCES physiological_states(id) ON DELETE CASCADE,
  clinical_condition_id uuid REFERENCES clinical_conditions(id) ON DELETE CASCADE,
  gender text, -- male, female, all
  age_min integer,
  age_max integer,
  recommended_daily_intake numeric(10,2) NOT NULL,
  upper_limit numeric(10,2),
  lower_limit numeric(10,2),
  created_at timestamptz DEFAULT now(),
  CHECK (physiological_state_id IS NOT NULL OR clinical_condition_id IS NOT NULL)
);

ALTER TABLE dietary_requirements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view dietary requirements"
  ON dietary_requirements FOR SELECT
  TO authenticated
  USING (true);

-- =====================================================
-- USER NUTRITION PROFILES
-- =====================================================
CREATE TABLE IF NOT EXISTS user_nutrition_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  age integer NOT NULL,
  gender text NOT NULL,
  weight_kg numeric(5,2),
  height_cm numeric(5,2),
  physiological_state_id uuid REFERENCES physiological_states(id),
  activity_level text DEFAULT 'moderate', -- sedentary, light, moderate, active, very_active
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id)
);

ALTER TABLE user_nutrition_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own nutrition profile"
  ON user_nutrition_profiles FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can manage own nutrition profile"
  ON user_nutrition_profiles FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own nutrition profile"
  ON user_nutrition_profiles FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Healthcare providers can view patient nutrition profiles"
  ON user_nutrition_profiles FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'healthcare'
    AND profiles.verification_status = 'verified'
  ));

-- =====================================================
-- USER CLINICAL CONDITIONS (Many-to-Many)
-- =====================================================
CREATE TABLE IF NOT EXISTS user_clinical_conditions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  clinical_condition_id uuid NOT NULL REFERENCES clinical_conditions(id) ON DELETE CASCADE,
  diagnosed_date date,
  notes text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, clinical_condition_id)
);

ALTER TABLE user_clinical_conditions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own clinical conditions"
  ON user_clinical_conditions FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can manage own clinical conditions"
  ON user_clinical_conditions FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Healthcare providers can view patient clinical conditions"
  ON user_clinical_conditions FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'healthcare'
    AND profiles.verification_status = 'verified'
  ));

-- =====================================================
-- USER FOOD LOGS
-- =====================================================
CREATE TABLE IF NOT EXISTS user_food_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  food_item_id uuid NOT NULL REFERENCES food_items(id) ON DELETE CASCADE,
  consumed_at timestamptz NOT NULL DEFAULT now(),
  meal_type text NOT NULL, -- breakfast, lunch, dinner, snack
  weight_grams numeric(10,2) NOT NULL,
  processing_method_id uuid REFERENCES processing_methods(id),
  preparation_method_id uuid REFERENCES preparation_methods(id),
  notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE user_food_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own food logs"
  ON user_food_logs FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can manage own food logs"
  ON user_food_logs FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Healthcare providers can view patient food logs"
  ON user_food_logs FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.id = auth.uid() 
    AND profiles.role = 'healthcare'
    AND profiles.verification_status = 'verified'
  ));

-- =====================================================
-- INDEXES
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_food_nutrients_food_id ON food_nutrients(food_item_id);
CREATE INDEX IF NOT EXISTS idx_food_nutrients_nutrient_id ON food_nutrients(nutrient_type_id);
CREATE INDEX IF NOT EXISTS idx_user_food_logs_user_id ON user_food_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_user_food_logs_consumed_at ON user_food_logs(consumed_at);
CREATE INDEX IF NOT EXISTS idx_user_food_logs_food_id ON user_food_logs(food_item_id);
CREATE INDEX IF NOT EXISTS idx_dietary_requirements_nutrient ON dietary_requirements(nutrient_type_id);
CREATE INDEX IF NOT EXISTS idx_dietary_requirements_state ON dietary_requirements(physiological_state_id);
CREATE INDEX IF NOT EXISTS idx_dietary_requirements_condition ON dietary_requirements(clinical_condition_id);

-- =====================================================
-- UPDATED_AT TRIGGERS
-- =====================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_nutrient_types_updated_at
  BEFORE UPDATE ON nutrient_types
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trigger_food_items_updated_at
  BEFORE UPDATE ON food_items
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trigger_food_nutrients_updated_at
  BEFORE UPDATE ON food_nutrients
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trigger_user_nutrition_profiles_updated_at
  BEFORE UPDATE ON user_nutrition_profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();