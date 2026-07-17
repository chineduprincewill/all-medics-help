/*
  # Fix calculate_nutrient_intake RPC

  ## Changes
  1. Gracefully handle missing user_nutrition_profiles (no rows) by falling back
     to dietary_requirements where physiological_state_id IS NULL (general adult).
  2. Keep alias mapping for component name differences.
  3. No longer references non-existent food_items/food_nutrients tables.
*/

CREATE OR REPLACE FUNCTION calculate_nutrient_intake(
  p_user_id    uuid,
  p_start_date timestamptz,
  p_end_date   timestamptz
)
RETURNS TABLE (
  nutrient_name            text,
  nutrient_unit            text,
  total_intake             numeric,
  recommended_daily_intake numeric,
  adequacy_percentage      numeric,
  adequacy_status          text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_phys_state_id uuid;
BEGIN
  -- Try to get user's physiological state; NULL if no profile saved
  SELECT physiological_state_id INTO v_phys_state_id
  FROM user_nutrition_profiles
  WHERE user_id = p_user_id
  LIMIT 1;

  RETURN QUERY
  WITH
  -- Resolve each log to a food_name
  resolved_logs AS (
    SELECT
      ufl.weight_grams,
      COALESCE(ufl.food_name, fc_fallback.food_name) AS resolved_food_name
    FROM user_food_logs ufl
    LEFT JOIN food_composition fc_fallback ON fc_fallback.id = ufl.food_item_id
    WHERE ufl.user_id = p_user_id
      AND ufl.consumed_at BETWEEN p_start_date AND p_end_date
      AND COALESCE(ufl.food_name, fc_fallback.food_name) IS NOT NULL
  ),

  -- Sum nutrient intake from food_composition (all components including macros)
  food_intake AS (
    SELECT
      fc.component  AS nutrient_name,
      fc.unit       AS nutrient_unit,
      SUM((rl.weight_grams / 100.0) * COALESCE(fc.concentration, 0)) AS total_intake
    FROM resolved_logs rl
    JOIN food_composition fc ON fc.food_name = rl.resolved_food_name
    WHERE fc.concentration IS NOT NULL
    GROUP BY fc.component, fc.unit
  ),

  -- Recommended daily intakes — prefer user's physiological state, fall back to NULL state rows
  recommended_intake AS (
    SELECT DISTINCT ON (nt.name)
      nt.name                        AS nutrient_name,
      dr.recommended_daily_intake,
      dr.lower_limit,
      dr.upper_limit
    FROM dietary_requirements dr
    JOIN nutrient_types nt ON nt.id = dr.nutrient_type_id
    WHERE (
      (v_phys_state_id IS NOT NULL AND dr.physiological_state_id = v_phys_state_id)
      OR dr.physiological_state_id IS NULL
      OR dr.physiological_state_id = '00000000-0000-0000-0000-000000000001'
    )
    AND dr.recommended_daily_intake > 0
    ORDER BY nt.name,
      CASE
        WHEN v_phys_state_id IS NOT NULL AND dr.physiological_state_id = v_phys_state_id THEN 1
        WHEN dr.physiological_state_id IS NULL THEN 2
        ELSE 3
      END
  ),

  -- Join with alias mapping for component → nutrient_type name mismatches
  aliased_intake AS (
    SELECT
      fi.nutrient_name   AS component_name,
      fi.nutrient_unit,
      fi.total_intake,
      COALESCE(ri_exact.recommended_daily_intake, ri_alias.recommended_daily_intake) AS rdi,
      COALESCE(ri_exact.lower_limit, ri_alias.lower_limit)   AS lower_limit,
      COALESCE(ri_exact.upper_limit, ri_alias.upper_limit)   AS upper_limit
    FROM food_intake fi
    LEFT JOIN recommended_intake ri_exact
      ON ri_exact.nutrient_name = fi.nutrient_name
    LEFT JOIN recommended_intake ri_alias
      ON ri_alias.nutrient_name = CASE fi.nutrient_name
           WHEN 'Proteins'      THEN 'Protein'
           WHEN 'Carbohydrates' THEN 'Carbohydrate'
           WHEN 'Fats'          THEN 'Fats (Lipids)'
           WHEN 'Fibers'        THEN 'Dietary Fiber'
           WHEN 'Dietary fibre' THEN 'Dietary Fiber'
           ELSE fi.nutrient_name
         END
  )

  SELECT
    ai.component_name,
    ai.nutrient_unit,
    ROUND(ai.total_intake::numeric, 2)                       AS total_intake,
    ROUND(COALESCE(ai.rdi, 0)::numeric, 2)                  AS recommended_daily_intake,
    CASE
      WHEN ai.rdi > 0
      THEN ROUND((ai.total_intake / ai.rdi * 100)::numeric, 2)
      ELSE NULL
    END                                                       AS adequacy_percentage,
    CASE
      WHEN ai.rdi IS NULL OR ai.rdi = 0       THEN 'no_guideline'
      WHEN ai.total_intake = 0               THEN 'inadequate'
      WHEN ai.upper_limit IS NOT NULL
       AND ai.total_intake > ai.upper_limit  THEN 'excessive'
      WHEN ai.lower_limit IS NOT NULL
       AND ai.total_intake < ai.lower_limit  THEN 'deficient'
      WHEN ai.total_intake >= ai.rdi         THEN 'adequate'
      WHEN ai.total_intake >= ai.rdi * 0.7  THEN 'borderline'
      ELSE 'inadequate'
    END                                                       AS adequacy_status
  FROM aliased_intake ai
  ORDER BY ai.component_name;
END;
$$;
