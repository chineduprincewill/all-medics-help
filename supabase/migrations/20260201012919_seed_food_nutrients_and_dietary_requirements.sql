/*
  # Seed Food Nutrients and Dietary Requirements

  1. Food Nutrients
    - Add nutrient composition data for the sample foods
    
  2. Dietary Requirements
    - Add recommended daily intakes for various states and conditions
*/

-- =====================================================
-- SEED DATA: Food Nutrients (per 100g)
-- =====================================================

-- White Rice
INSERT INTO food_nutrients (food_item_id, nutrient_type_id, concentration)
SELECT 
  fi.id,
  nt.id,
  CASE nt.name
    WHEN 'Carbohydrate' THEN 80.0
    WHEN 'Protein' THEN 7.1
    WHEN 'Fat' THEN 0.7
    WHEN 'Fibre' THEN 1.3
    WHEN 'Iron' THEN 0.8
    WHEN 'Calcium' THEN 28.0
    WHEN 'Sodium' THEN 5.0
    WHEN 'Potassium' THEN 115.0
    ELSE 0
  END
FROM food_items fi
CROSS JOIN nutrient_types nt
WHERE fi.name = 'White Rice (Raw)'
  AND nt.name IN ('Carbohydrate', 'Protein', 'Fat', 'Fibre', 'Iron', 'Calcium', 'Sodium', 'Potassium')
ON CONFLICT (food_item_id, nutrient_type_id) DO NOTHING;

-- Brown Rice
INSERT INTO food_nutrients (food_item_id, nutrient_type_id, concentration)
SELECT 
  fi.id,
  nt.id,
  CASE nt.name
    WHEN 'Carbohydrate' THEN 77.2
    WHEN 'Protein' THEN 7.9
    WHEN 'Fat' THEN 2.9
    WHEN 'Fibre' THEN 3.5
    WHEN 'Iron' THEN 1.5
    WHEN 'Calcium' THEN 23.0
    WHEN 'Sodium' THEN 7.0
    WHEN 'Potassium' THEN 223.0
    ELSE 0
  END
FROM food_items fi
CROSS JOIN nutrient_types nt
WHERE fi.name = 'Brown Rice (Raw)'
  AND nt.name IN ('Carbohydrate', 'Protein', 'Fat', 'Fibre', 'Iron', 'Calcium', 'Sodium', 'Potassium')
ON CONFLICT (food_item_id, nutrient_type_id) DO NOTHING;

-- Yam
INSERT INTO food_nutrients (food_item_id, nutrient_type_id, concentration)
SELECT 
  fi.id,
  nt.id,
  CASE nt.name
    WHEN 'Carbohydrate' THEN 27.9
    WHEN 'Protein' THEN 1.5
    WHEN 'Fat' THEN 0.2
    WHEN 'Fibre' THEN 4.1
    WHEN 'Iron' THEN 0.5
    WHEN 'Calcium' THEN 17.0
    WHEN 'Sodium' THEN 9.0
    WHEN 'Potassium' THEN 816.0
    ELSE 0
  END
FROM food_items fi
CROSS JOIN nutrient_types nt
WHERE fi.name = 'Yam (Raw)'
  AND nt.name IN ('Carbohydrate', 'Protein', 'Fat', 'Fibre', 'Iron', 'Calcium', 'Sodium', 'Potassium')
ON CONFLICT (food_item_id, nutrient_type_id) DO NOTHING;

-- Beans
INSERT INTO food_nutrients (food_item_id, nutrient_type_id, concentration)
SELECT 
  fi.id,
  nt.id,
  CASE nt.name
    WHEN 'Carbohydrate' THEN 63.0
    WHEN 'Protein' THEN 21.0
    WHEN 'Fat' THEN 1.2
    WHEN 'Fibre' THEN 15.5
    WHEN 'Iron' THEN 6.7
    WHEN 'Calcium' THEN 143.0
    WHEN 'Sodium' THEN 12.0
    WHEN 'Potassium' THEN 1393.0
    WHEN 'Folate' THEN 394.0
    ELSE 0
  END
FROM food_items fi
CROSS JOIN nutrient_types nt
WHERE fi.name = 'Beans (Dried)'
  AND nt.name IN ('Carbohydrate', 'Protein', 'Fat', 'Fibre', 'Iron', 'Calcium', 'Sodium', 'Potassium', 'Folate')
ON CONFLICT (food_item_id, nutrient_type_id) DO NOTHING;

-- Eggs
INSERT INTO food_nutrients (food_item_id, nutrient_type_id, concentration)
SELECT 
  fi.id,
  nt.id,
  CASE nt.name
    WHEN 'Protein' THEN 12.6
    WHEN 'Fat' THEN 9.5
    WHEN 'Carbohydrate' THEN 1.1
    WHEN 'Iron' THEN 1.8
    WHEN 'Calcium' THEN 56.0
    WHEN 'Sodium' THEN 142.0
    WHEN 'Potassium' THEN 138.0
    WHEN 'Vitamin B12' THEN 1.1
    WHEN 'Cholesterol' THEN 372.0
    ELSE 0
  END
FROM food_items fi
CROSS JOIN nutrient_types nt
WHERE fi.name = 'Eggs (Whole)'
  AND nt.name IN ('Protein', 'Fat', 'Carbohydrate', 'Iron', 'Calcium', 'Sodium', 'Potassium', 'Vitamin B12', 'Cholesterol')
ON CONFLICT (food_item_id, nutrient_type_id) DO NOTHING;

-- Chicken Breast
INSERT INTO food_nutrients (food_item_id, nutrient_type_id, concentration)
SELECT 
  fi.id,
  nt.id,
  CASE nt.name
    WHEN 'Protein' THEN 31.0
    WHEN 'Fat' THEN 3.6
    WHEN 'Carbohydrate' THEN 0.0
    WHEN 'Iron' THEN 0.7
    WHEN 'Calcium' THEN 15.0
    WHEN 'Sodium' THEN 74.0
    WHEN 'Potassium' THEN 256.0
    WHEN 'Vitamin B12' THEN 0.3
    ELSE 0
  END
FROM food_items fi
CROSS JOIN nutrient_types nt
WHERE fi.name = 'Chicken Breast (Raw)'
  AND nt.name IN ('Protein', 'Fat', 'Carbohydrate', 'Iron', 'Calcium', 'Sodium', 'Potassium', 'Vitamin B12')
ON CONFLICT (food_item_id, nutrient_type_id) DO NOTHING;

-- Spinach
INSERT INTO food_nutrients (food_item_id, nutrient_type_id, concentration)
SELECT 
  fi.id,
  nt.id,
  CASE nt.name
    WHEN 'Carbohydrate' THEN 3.6
    WHEN 'Protein' THEN 2.9
    WHEN 'Fat' THEN 0.4
    WHEN 'Fibre' THEN 2.2
    WHEN 'Iron' THEN 2.7
    WHEN 'Calcium' THEN 99.0
    WHEN 'Sodium' THEN 79.0
    WHEN 'Potassium' THEN 558.0
    WHEN 'Folate' THEN 194.0
    ELSE 0
  END
FROM food_items fi
CROSS JOIN nutrient_types nt
WHERE fi.name = 'Spinach (Fresh)'
  AND nt.name IN ('Carbohydrate', 'Protein', 'Fat', 'Fibre', 'Iron', 'Calcium', 'Sodium', 'Potassium', 'Folate')
ON CONFLICT (food_item_id, nutrient_type_id) DO NOTHING;

-- Milk
INSERT INTO food_nutrients (food_item_id, nutrient_type_id, concentration)
SELECT 
  fi.id,
  nt.id,
  CASE nt.name
    WHEN 'Carbohydrate' THEN 4.8
    WHEN 'Protein' THEN 3.2
    WHEN 'Fat' THEN 3.3
    WHEN 'Calcium' THEN 113.0
    WHEN 'Sodium' THEN 43.0
    WHEN 'Potassium' THEN 143.0
    WHEN 'Vitamin B12' THEN 0.4
    WHEN 'Lactose' THEN 4.8
    ELSE 0
  END
FROM food_items fi
CROSS JOIN nutrient_types nt
WHERE fi.name = 'Milk (Whole)'
  AND nt.name IN ('Carbohydrate', 'Protein', 'Fat', 'Calcium', 'Sodium', 'Potassium', 'Vitamin B12', 'Lactose')
ON CONFLICT (food_item_id, nutrient_type_id) DO NOTHING;

-- =====================================================
-- SEED DATA: Dietary Requirements
-- =====================================================

-- General Adult Requirements
INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, gender, age_min, age_max, recommended_daily_intake, lower_limit, upper_limit)
SELECT 
  nt.id,
  ps.id,
  'all',
  19,
  50,
  CASE nt.name
    WHEN 'Carbohydrate' THEN 130.0
    WHEN 'Protein' THEN 50.0
    WHEN 'Fat' THEN 70.0
    WHEN 'Fibre' THEN 25.0
    WHEN 'Sodium' THEN 1500.0
    WHEN 'Potassium' THEN 3500.0
    WHEN 'Calcium' THEN 1000.0
    WHEN 'Iron' THEN 18.0
    WHEN 'Folate' THEN 400.0
    WHEN 'Vitamin B12' THEN 2.4
    ELSE NULL
  END,
  CASE nt.name
    WHEN 'Protein' THEN 30.0
    WHEN 'Fibre' THEN 15.0
    WHEN 'Calcium' THEN 700.0
    WHEN 'Iron' THEN 8.0
    ELSE NULL
  END,
  CASE nt.name
    WHEN 'Sodium' THEN 2300.0
    WHEN 'Calcium' THEN 2500.0
    WHEN 'Iron' THEN 45.0
    ELSE NULL
  END
FROM nutrient_types nt
CROSS JOIN physiological_states ps
WHERE ps.name = 'Reproduction'
  AND nt.name IN ('Carbohydrate', 'Protein', 'Fat', 'Fibre', 'Sodium', 'Potassium', 'Calcium', 'Iron', 'Folate', 'Vitamin B12')
ON CONFLICT DO NOTHING;

-- Pregnancy Requirements
INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, gender, age_min, age_max, recommended_daily_intake, lower_limit, upper_limit)
SELECT 
  nt.id,
  ps.id,
  'female',
  19,
  50,
  CASE nt.name
    WHEN 'Carbohydrate' THEN 175.0
    WHEN 'Protein' THEN 71.0
    WHEN 'Fat' THEN 70.0
    WHEN 'Fibre' THEN 28.0
    WHEN 'Calcium' THEN 1000.0
    WHEN 'Iron' THEN 27.0
    WHEN 'Folate' THEN 600.0
    WHEN 'Vitamin B12' THEN 2.6
    ELSE NULL
  END,
  NULL,
  NULL
FROM nutrient_types nt
CROSS JOIN physiological_states ps
WHERE ps.name = 'Pregnancy (2nd Trimester)'
  AND nt.name IN ('Carbohydrate', 'Protein', 'Fat', 'Fibre', 'Calcium', 'Iron', 'Folate', 'Vitamin B12')
ON CONFLICT DO NOTHING;

-- Diabetes Requirements
INSERT INTO dietary_requirements (nutrient_type_id, clinical_condition_id, gender, age_min, age_max, recommended_daily_intake, lower_limit, upper_limit)
SELECT 
  nt.id,
  cc.id,
  'all',
  NULL,
  NULL,
  CASE nt.name
    WHEN 'Carbohydrate' THEN 130.0
    WHEN 'Fibre' THEN 35.0
    WHEN 'Sodium' THEN 1500.0
    ELSE NULL
  END,
  NULL,
  CASE nt.name
    WHEN 'Carbohydrate' THEN 200.0
    WHEN 'Sodium' THEN 2300.0
    ELSE NULL
  END
FROM nutrient_types nt
CROSS JOIN clinical_conditions cc
WHERE cc.name = 'Diabetes Mellitus'
  AND nt.name IN ('Carbohydrate', 'Fibre', 'Sodium')
ON CONFLICT DO NOTHING;

-- Hypertension Requirements
INSERT INTO dietary_requirements (nutrient_type_id, clinical_condition_id, gender, age_min, age_max, recommended_daily_intake, lower_limit, upper_limit)
SELECT 
  nt.id,
  cc.id,
  'all',
  NULL,
  NULL,
  CASE nt.name
    WHEN 'Sodium' THEN 1500.0
    WHEN 'Potassium' THEN 4700.0
    ELSE NULL
  END,
  NULL,
  CASE nt.name
    WHEN 'Sodium' THEN 1500.0
    ELSE NULL
  END
FROM nutrient_types nt
CROSS JOIN clinical_conditions cc
WHERE cc.name = 'Hypertension'
  AND nt.name IN ('Sodium', 'Potassium')
ON CONFLICT DO NOTHING;

-- Anaemia Requirements
INSERT INTO dietary_requirements (nutrient_type_id, clinical_condition_id, gender, age_min, age_max, recommended_daily_intake, lower_limit, upper_limit)
SELECT 
  nt.id,
  cc.id,
  'all',
  NULL,
  NULL,
  CASE nt.name
    WHEN 'Iron' THEN 25.0
    WHEN 'Folate' THEN 600.0
    WHEN 'Vitamin B12' THEN 3.0
    ELSE NULL
  END,
  NULL,
  NULL
FROM nutrient_types nt
CROSS JOIN clinical_conditions cc
WHERE cc.name = 'Anaemia'
  AND nt.name IN ('Iron', 'Folate', 'Vitamin B12')
ON CONFLICT DO NOTHING;

-- Renal Disease Requirements
INSERT INTO dietary_requirements (nutrient_type_id, clinical_condition_id, gender, age_min, age_max, recommended_daily_intake, lower_limit, upper_limit)
SELECT 
  nt.id,
  cc.id,
  'all',
  NULL,
  NULL,
  CASE nt.name
    WHEN 'Protein' THEN 40.0
    WHEN 'Sodium' THEN 1500.0
    WHEN 'Potassium' THEN 2000.0
    ELSE NULL
  END,
  NULL,
  CASE nt.name
    WHEN 'Protein' THEN 50.0
    WHEN 'Sodium' THEN 2000.0
    WHEN 'Potassium' THEN 2500.0
    ELSE NULL
  END
FROM nutrient_types nt
CROSS JOIN clinical_conditions cc
WHERE cc.name = 'Renal Disease'
  AND nt.name IN ('Protein', 'Sodium', 'Potassium')
ON CONFLICT DO NOTHING;

-- Wilsons Disease Requirements
INSERT INTO dietary_requirements (nutrient_type_id, clinical_condition_id, gender, age_min, age_max, recommended_daily_intake, lower_limit, upper_limit)
SELECT 
  nt.id,
  cc.id,
  'all',
  NULL,
  NULL,
  1.0,
  NULL,
  1.0
FROM nutrient_types nt
CROSS JOIN clinical_conditions cc
WHERE cc.name = 'Wilsons Disease'
  AND nt.name = 'Copper'
ON CONFLICT DO NOTHING;

-- Lactose Intolerance
INSERT INTO dietary_requirements (nutrient_type_id, clinical_condition_id, gender, age_min, age_max, recommended_daily_intake, lower_limit, upper_limit)
SELECT 
  nt.id,
  cc.id,
  'all',
  NULL,
  NULL,
  0.0,
  NULL,
  0.0
FROM nutrient_types nt
CROSS JOIN clinical_conditions cc
WHERE cc.name = 'Lactose Intolerance'
  AND nt.name = 'Lactose'
ON CONFLICT DO NOTHING;

-- Gluten Intolerance
INSERT INTO dietary_requirements (nutrient_type_id, clinical_condition_id, gender, age_min, age_max, recommended_daily_intake, lower_limit, upper_limit)
SELECT 
  nt.id,
  cc.id,
  'all',
  NULL,
  NULL,
  0.0,
  NULL,
  0.0
FROM nutrient_types nt
CROSS JOIN clinical_conditions cc
WHERE cc.name = 'Gluten Intolerance'
  AND nt.name = 'Gluten'
ON CONFLICT DO NOTHING;