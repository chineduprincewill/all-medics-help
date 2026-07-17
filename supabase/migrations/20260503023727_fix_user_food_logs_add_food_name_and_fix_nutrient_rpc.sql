/*
  # Fix user_food_logs and calculate_nutrient_intake

  ## Problem
  1. user_food_logs.food_item_id references a single food_composition row (one nutrient),
     not a stable food identity — energy_kcal lookup fails because the id rarely points
     to the energy row.
  2. calculate_nutrient_intake RPC joins food_items and food_nutrients tables that do not
     exist; the schema uses food_composition instead, so the function always returns nothing.

  ## Changes
  1. Add food_name column to user_food_logs so logs carry a stable food identifier
     independent of which food_composition row was chosen as food_item_id.
  2. Backfill food_name from food_composition for existing rows.
  3. Drop and recreate calculate_nutrient_intake to query food_composition directly.
*/

-- 1. Add food_name column (nullable so existing rows aren't broken)
ALTER TABLE user_food_logs
  ADD COLUMN IF NOT EXISTS food_name text;

-- 2. Backfill food_name from food_composition for existing rows where it is missing
UPDATE user_food_logs ufl
SET food_name = fc.food_name
FROM food_composition fc
WHERE ufl.food_item_id = fc.id
  AND ufl.food_name IS NULL;

-- 3. Recreate calculate_nutrient_intake using food_composition
CREATE OR REPLACE FUNCTION calculate_nutrient_intake(
  p_user_id   uuid,
  p_start_date timestamptz,
  p_end_date   timestamptz
)
RETURNS TABLE (
  nutrient_name           text,
  nutrient_unit           text,
  total_intake            numeric,
  recommended_daily_intake numeric,
  adequacy_percentage     numeric,
  adequacy_status         text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  WITH
  -- Resolve each log to a food_name (prefer explicit column, fall back to food_composition join)
  resolved_logs AS (
    SELECT
      ufl.id,
      ufl.weight_grams,
      COALESCE(ufl.food_name, fc_fallback.food_name) AS resolved_food_name
    FROM user_food_logs ufl
    LEFT JOIN food_composition fc_fallback ON fc_fallback.id = ufl.food_item_id
    WHERE ufl.user_id = p_user_id
      AND ufl.consumed_at BETWEEN p_start_date AND p_end_date
      AND (ufl.food_name IS NOT NULL OR fc_fallback.food_name IS NOT NULL)
  ),

  -- Sum nutrient intake across all logged foods using food_composition
  food_intake AS (
    SELECT
      fc.component          AS nutrient_name,
      fc.unit               AS nutrient_unit,
      SUM(
        (rl.weight_grams / 100.0) * COALESCE(fc.concentration, 0)
      )                     AS total_intake
    FROM resolved_logs rl
    JOIN food_composition fc ON fc.food_name = rl.resolved_food_name
    WHERE fc.concentration IS NOT NULL
    GROUP BY fc.component, fc.unit
  ),

  -- Get the user's physiological state for RDI lookup
  user_state AS (
    SELECT physiological_state_id
    FROM user_nutrition_profiles
    WHERE user_id = p_user_id
    LIMIT 1
  ),

  -- Recommended daily intakes — match component names via nutrient_types
  recommended_intake AS (
    SELECT DISTINCT ON (nt.name)
      nt.name                          AS nutrient_name,
      dr.recommended_daily_intake,
      dr.lower_limit,
      dr.upper_limit
    FROM dietary_requirements dr
    JOIN nutrient_types nt ON nt.id = dr.nutrient_type_id
    CROSS JOIN user_state us
    WHERE dr.physiological_state_id = us.physiological_state_id
      OR dr.physiological_state_id = '00000000-0000-0000-0000-000000000001' -- default/general
    ORDER BY nt.name,
      CASE WHEN dr.physiological_state_id = (SELECT physiological_state_id FROM user_state LIMIT 1)
           THEN 1 ELSE 2 END
  ),

  -- Alias map: food_composition component → nutrient_types name
  aliased_intake AS (
    SELECT
      fi.nutrient_name   AS component_name,
      fi.nutrient_unit,
      fi.total_intake,
      COALESCE(
        ri_exact.recommended_daily_intake,
        ri_alias.recommended_daily_intake
      )                  AS rdi,
      COALESCE(ri_exact.lower_limit,  ri_alias.lower_limit)  AS lower_limit,
      COALESCE(ri_exact.upper_limit,  ri_alias.upper_limit)  AS upper_limit
    FROM food_intake fi
    -- Exact match
    LEFT JOIN recommended_intake ri_exact
      ON ri_exact.nutrient_name = fi.nutrient_name
    -- Alias match (Proteins→Protein, Carbohydrates→Carbohydrate, Fats→Fats (Lipids))
    LEFT JOIN recommended_intake ri_alias
      ON ri_alias.nutrient_name = CASE fi.nutrient_name
           WHEN 'Proteins'           THEN 'Protein'
           WHEN 'Carbohydrates'      THEN 'Carbohydrate'
           WHEN 'Fats'               THEN 'Fats (Lipids)'
           WHEN 'Dietary fibre'      THEN 'Dietary Fiber'
           WHEN 'Energy'             THEN NULL
           ELSE fi.nutrient_name
         END
  )

  SELECT
    ai.component_name                                            AS nutrient_name,
    ai.nutrient_unit,
    ROUND(ai.total_intake::numeric, 2)                          AS total_intake,
    ROUND(COALESCE(ai.rdi, 0)::numeric, 2)                     AS recommended_daily_intake,
    CASE
      WHEN ai.rdi > 0
      THEN ROUND((ai.total_intake / ai.rdi * 100)::numeric, 2)
      ELSE NULL
    END                                                          AS adequacy_percentage,
    CASE
      WHEN ai.rdi IS NULL OR ai.rdi = 0        THEN 'no_guideline'
      WHEN ai.total_intake IS NULL
        OR ai.total_intake = 0                 THEN 'inadequate'
      WHEN ai.upper_limit IS NOT NULL
        AND ai.total_intake > ai.upper_limit   THEN 'excessive'
      WHEN ai.lower_limit IS NOT NULL
        AND ai.total_intake < ai.lower_limit   THEN 'deficient'
      WHEN ai.total_intake >= ai.rdi           THEN 'adequate'
      WHEN ai.total_intake >= ai.rdi * 0.7    THEN 'borderline'
      ELSE 'inadequate'
    END                                                          AS adequacy_status
  FROM aliased_intake ai
  WHERE ai.component_name NOT ILIKE '%energy%'
  ORDER BY ai.component_name;
END;
$$;
