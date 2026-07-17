/*
  # Create Nutritional Analysis Functions and Seed Initial Data

  1. Functions
    - `calculate_nutrient_intake` - Calculate total nutrient intake for a period (i=∑(W1C1 + W2C2 + … WnCn))
    - `get_user_dietary_requirements` - Get recommended daily intake based on user profile
    - `assess_dietary_adequacy` - Compare intake vs requirements to show adequacy/inadequacy

  2. Seed Data
    - Common nutrients
    - Physiological states
    - Clinical conditions
    - Common food items with their nutrients
    - Production, handling, processing, and preparation methods
*/

-- =====================================================
-- FUNCTION: Calculate Nutrient Intake
-- Formula: i = ∑(W * C * RF) where:
-- i = nutrient intake
-- W = weight of food (converted to 100g units)
-- C = concentration of nutrient per 100g
-- RF = retention factor (from processing/preparation)
-- =====================================================
CREATE OR REPLACE FUNCTION calculate_nutrient_intake(
  p_user_id uuid,
  p_start_date timestamptz,
  p_end_date timestamptz
)
RETURNS TABLE (
  nutrient_name text,
  nutrient_unit text,
  total_intake numeric,
  recommended_daily_intake numeric,
  adequacy_percentage numeric,
  adequacy_status text
) AS $$
BEGIN
  RETURN QUERY
  WITH user_profile AS (
    SELECT age, gender, physiological_state_id
    FROM user_nutrition_profiles
    WHERE user_id = p_user_id
  ),
  user_conditions AS (
    SELECT clinical_condition_id
    FROM user_clinical_conditions
    WHERE user_id = p_user_id AND is_active = true
  ),
  food_intake AS (
    SELECT 
      nt.id as nutrient_type_id,
      nt.name as nutrient_name,
      nt.unit as nutrient_unit,
      SUM(
        (ufl.weight_grams / 100.0) * -- Convert to 100g units
        fn.concentration * -- Nutrient concentration per 100g
        COALESCE(fp.retention_factor, 1.0) * -- Processing retention factor
        COALESCE(fprep.retention_factor, 1.0) -- Preparation retention factor
      ) as total_intake
    FROM user_food_logs ufl
    JOIN food_items fi ON ufl.food_item_id = fi.id
    JOIN food_nutrients fn ON fi.id = fn.food_item_id
    JOIN nutrient_types nt ON fn.nutrient_type_id = nt.id
    LEFT JOIN food_processing fp ON fi.id = fp.food_item_id AND ufl.processing_method_id = fp.processing_method_id
    LEFT JOIN food_preparation fprep ON fi.id = fprep.food_item_id AND ufl.preparation_method_id = fprep.preparation_method_id
    WHERE ufl.user_id = p_user_id
      AND ufl.consumed_at BETWEEN p_start_date AND p_end_date
    GROUP BY nt.id, nt.name, nt.unit
  ),
  recommended_intake AS (
    SELECT DISTINCT ON (dr.nutrient_type_id)
      dr.nutrient_type_id,
      dr.recommended_daily_intake,
      dr.lower_limit,
      dr.upper_limit
    FROM dietary_requirements dr
    CROSS JOIN user_profile up
    WHERE (
      -- Match physiological state
      (dr.physiological_state_id = up.physiological_state_id)
      OR
      -- Match clinical conditions
      (dr.clinical_condition_id IN (SELECT clinical_condition_id FROM user_conditions))
    )
    AND (dr.gender = up.gender OR dr.gender = 'all')
    AND (dr.age_min IS NULL OR up.age >= dr.age_min)
    AND (dr.age_max IS NULL OR up.age <= dr.age_max)
    ORDER BY dr.nutrient_type_id, 
             CASE WHEN dr.clinical_condition_id IS NOT NULL THEN 1 ELSE 2 END -- Prioritize clinical conditions
  )
  SELECT 
    fi.nutrient_name,
    fi.nutrient_unit,
    COALESCE(fi.total_intake, 0)::numeric(10,2) as total_intake,
    COALESCE(ri.recommended_daily_intake, 0)::numeric(10,2) as recommended_daily_intake,
    CASE 
      WHEN ri.recommended_daily_intake > 0 
      THEN (COALESCE(fi.total_intake, 0) / ri.recommended_daily_intake * 100)::numeric(10,2)
      ELSE NULL
    END as adequacy_percentage,
    CASE 
      WHEN ri.recommended_daily_intake IS NULL THEN 'no_guideline'
      WHEN fi.total_intake IS NULL OR fi.total_intake = 0 THEN 'inadequate'
      WHEN ri.upper_limit IS NOT NULL AND fi.total_intake > ri.upper_limit THEN 'excessive'
      WHEN fi.total_intake < ri.lower_limit THEN 'deficient'
      WHEN fi.total_intake >= ri.recommended_daily_intake THEN 'adequate'
      WHEN fi.total_intake >= (ri.recommended_daily_intake * 0.7) THEN 'borderline'
      ELSE 'inadequate'
    END as adequacy_status
  FROM food_intake fi
  LEFT JOIN recommended_intake ri ON fi.nutrient_type_id = ri.nutrient_type_id
  ORDER BY fi.nutrient_name;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- FUNCTION: Get User Dietary Requirements
-- =====================================================
CREATE OR REPLACE FUNCTION get_user_dietary_requirements(p_user_id uuid)
RETURNS TABLE (
  nutrient_name text,
  nutrient_unit text,
  recommended_daily_intake numeric,
  lower_limit numeric,
  upper_limit numeric,
  source text
) AS $$
BEGIN
  RETURN QUERY
  WITH user_profile AS (
    SELECT age, gender, physiological_state_id
    FROM user_nutrition_profiles
    WHERE user_id = p_user_id
  ),
  user_conditions AS (
    SELECT cc.id, cc.name
    FROM user_clinical_conditions ucc
    JOIN clinical_conditions cc ON ucc.clinical_condition_id = cc.id
    WHERE ucc.user_id = p_user_id AND ucc.is_active = true
  )
  SELECT DISTINCT ON (nt.name)
    nt.name as nutrient_name,
    nt.unit as nutrient_unit,
    dr.recommended_daily_intake,
    dr.lower_limit,
    dr.upper_limit,
    COALESCE(cc.name, ps.name, 'General') as source
  FROM dietary_requirements dr
  JOIN nutrient_types nt ON dr.nutrient_type_id = nt.id
  CROSS JOIN user_profile up
  LEFT JOIN clinical_conditions cc ON dr.clinical_condition_id = cc.id
  LEFT JOIN physiological_states ps ON dr.physiological_state_id = ps.id
  WHERE (
    (dr.physiological_state_id = up.physiological_state_id)
    OR
    (dr.clinical_condition_id IN (SELECT id FROM user_conditions))
  )
  AND (dr.gender = up.gender OR dr.gender = 'all')
  AND (dr.age_min IS NULL OR up.age >= dr.age_min)
  AND (dr.age_max IS NULL OR up.age <= dr.age_max)
  ORDER BY nt.name, 
           CASE WHEN dr.clinical_condition_id IS NOT NULL THEN 1 ELSE 2 END;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- SEED DATA: Nutrient Types
-- =====================================================
INSERT INTO nutrient_types (name, unit, category, description) VALUES
  ('Carbohydrate', 'g', 'macronutrient', 'Total carbohydrates including sugars and starches'),
  ('Protein', 'g', 'macronutrient', 'Total protein content'),
  ('Fat', 'g', 'macronutrient', 'Total fat content'),
  ('Fibre', 'g', 'macronutrient', 'Dietary fiber'),
  ('Sodium', 'mg', 'mineral', 'Sodium mineral'),
  ('Potassium', 'mg', 'mineral', 'Potassium mineral'),
  ('Calcium', 'mg', 'mineral', 'Calcium mineral'),
  ('Iron', 'mg', 'mineral', 'Iron mineral'),
  ('Copper', 'mg', 'mineral', 'Copper mineral'),
  ('Folate', 'mcg', 'vitamin', 'Folate (Vitamin B9)'),
  ('Vitamin B12', 'mcg', 'vitamin', 'Vitamin B12 (Cobalamin)'),
  ('Cholesterol', 'mg', 'other', 'Dietary cholesterol'),
  ('Sucrose', 'g', 'other', 'Sucrose sugar'),
  ('Lactose', 'g', 'other', 'Lactose sugar'),
  ('Fructose', 'g', 'other', 'Fructose sugar'),
  ('Galactose', 'g', 'other', 'Galactose sugar'),
  ('Gluten', 'g', 'other', 'Gluten protein')
ON CONFLICT (name) DO NOTHING;

-- =====================================================
-- SEED DATA: Production Methods
-- =====================================================
INSERT INTO production_methods (name, description) VALUES
  ('Husbandry', 'Animal farming and husbandry'),
  ('Organic Farming', 'Organic agricultural methods'),
  ('Conventional Farming', 'Conventional agricultural methods'),
  ('Aquaculture', 'Fish and seafood farming'),
  ('Wild Harvested', 'Gathered from wild sources')
ON CONFLICT (name) DO NOTHING;

-- =====================================================
-- SEED DATA: Handling Exposures
-- =====================================================
INSERT INTO handling_exposures (name, description) VALUES
  ('Light', 'Exposure to light during handling'),
  ('Heat', 'Heat exposure during handling'),
  ('Oxygen', 'Oxygen exposure during handling'),
  ('Moisture', 'Moisture exposure during handling'),
  ('Acidity', 'Acidic environment exposure'),
  ('Alkalinity', 'Alkaline environment exposure')
ON CONFLICT (name) DO NOTHING;

-- =====================================================
-- SEED DATA: Processing Methods
-- =====================================================
INSERT INTO processing_methods (name, description) VALUES
  ('Freezing', 'Frozen preservation'),
  ('Canning', 'Canned preservation'),
  ('Drying', 'Dehydration preservation'),
  ('Extrusion', 'Extrusion processing'),
  ('Pasteurization', 'Heat pasteurization'),
  ('Fermentation', 'Fermentation processing')
ON CONFLICT (name) DO NOTHING;

-- =====================================================
-- SEED DATA: Preparation Methods
-- =====================================================
INSERT INTO preparation_methods (name, description) VALUES
  ('Holding', 'Holding at temperature'),
  ('Cutting', 'Cutting and chopping'),
  ('Cooking', 'General cooking'),
  ('Boiling', 'Boiling in water'),
  ('Steaming', 'Steam cooking'),
  ('Frying', 'Frying in oil'),
  ('Baking', 'Oven baking'),
  ('Grilling', 'Grilling/broiling'),
  ('Adding Fat', 'Adding fat or oil'),
  ('Adding Moisture', 'Adding water or liquid'),
  ('Removing Fat', 'Removing visible fat'),
  ('Removing Moisture', 'Draining or squeezing')
ON CONFLICT (name) DO NOTHING;

-- =====================================================
-- SEED DATA: Physiological States
-- =====================================================
INSERT INTO physiological_states (name, description, age_group) VALUES
  ('Growth (Child)', 'Children in growth phase', 'child'),
  ('Growth (Adolescent)', 'Adolescents in growth phase', 'adolescent'),
  ('Reproduction', 'Adults of reproductive age', 'adult'),
  ('Pregnancy (1st Trimester)', 'First trimester of pregnancy', 'adult'),
  ('Pregnancy (2nd Trimester)', 'Second trimester of pregnancy', 'adult'),
  ('Pregnancy (3rd Trimester)', 'Third trimester of pregnancy', 'adult'),
  ('Breastfeeding', 'Lactating mothers', 'adult'),
  ('Ageing (50-65)', 'Adults aged 50-65', 'adult'),
  ('Ageing (65+)', 'Elderly aged 65 and above', 'elderly'),
  ('Physical Performance', 'Athletes and highly active individuals', 'adult')
ON CONFLICT (name) DO NOTHING;

-- =====================================================
-- SEED DATA: Clinical Conditions
-- =====================================================
INSERT INTO clinical_conditions (name, description, dietary_focus) VALUES
  ('Diabetes Mellitus', 'Type 1 or Type 2 Diabetes', 'Control carbohydrate intake, focus on low glycemic index foods'),
  ('Obesity', 'Body Mass Index > 30', 'Calorie restriction, balanced macronutrients'),
  ('Underweight', 'Body Mass Index < 18.5', 'Calorie surplus, nutrient-dense foods'),
  ('Hypertension', 'High blood pressure', 'Reduce sodium, increase potassium'),
  ('Renal Disease', 'Chronic kidney disease', 'Limit protein, sodium, potassium, phosphorus'),
  ('Anaemia', 'Iron deficiency anaemia', 'Increase iron, vitamin B12, folate'),
  ('Hyperlipidaemias', 'High cholesterol/triglycerides', 'Reduce saturated fat and cholesterol'),
  ('Gall Bladder Disease', 'Gallstones or cholecystitis', 'Low fat diet'),
  ('Wilsons Disease', 'Copper accumulation disorder', 'Restrict copper intake'),
  ('Lactose Intolerance', 'Cannot digest lactose', 'Avoid lactose-containing foods'),
  ('Gluten Intolerance', 'Celiac disease or gluten sensitivity', 'Avoid gluten-containing foods')
ON CONFLICT (name) DO NOTHING;

-- =====================================================
-- SEED DATA: Sample Food Items (Nigerian Staples)
-- =====================================================
INSERT INTO food_items (name, category, description, standard_serving_size, energy_value_kcal, energy_value_kj) VALUES
  ('White Rice (Raw)', 'staple', 'Polished white rice', 100, 365, 1527),
  ('Brown Rice (Raw)', 'staple', 'Whole grain brown rice', 100, 370, 1548),
  ('Yam (Raw)', 'staple', 'Fresh yam tuber', 100, 118, 494),
  ('Cassava (Raw)', 'staple', 'Fresh cassava root', 100, 160, 670),
  ('Plantain (Raw)', 'staple', 'Green plantain', 100, 122, 510),
  ('Beans (Dried)', 'protein', 'Dried beans/legumes', 100, 333, 1393),
  ('Eggs (Whole)', 'protein', 'Chicken eggs', 50, 143, 599),
  ('Chicken Breast (Raw)', 'protein', 'Skinless chicken breast', 100, 165, 691),
  ('Beef (Raw)', 'protein', 'Lean beef', 100, 250, 1046),
  ('Fish (Tilapia)', 'protein', 'Fresh tilapia', 100, 128, 536),
  ('Milk (Whole)', 'dairy', 'Full fat cows milk', 250, 61, 255),
  ('Tomatoes (Fresh)', 'vegetable', 'Fresh tomatoes', 100, 18, 75),
  ('Spinach (Fresh)', 'vegetable', 'Fresh spinach leaves', 100, 23, 96),
  ('Palm Oil', 'fat', 'Red palm oil', 15, 884, 3699),
  ('Groundnut Oil', 'fat', 'Peanut/groundnut oil', 15, 884, 3699)
ON CONFLICT DO NOTHING;

-- =====================================================
-- COMMENTS
-- =====================================================
COMMENT ON FUNCTION calculate_nutrient_intake IS 
  'Calculates total nutrient intake for a user over a specified period using formula: i = ∑(W * C * RF). Returns intake, requirements, and adequacy assessment.';

COMMENT ON FUNCTION get_user_dietary_requirements IS 
  'Returns dietary requirements for a user based on their physiological state and clinical conditions.';