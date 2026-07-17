/*
  # Seed Energy Conversion Factors and Nutrient Reference Data

  ## Summary
  Populates the database with data from two standard nutrition reference tables:

  ### 1. energy_conversion_factors (new table)
  Atwater metabolizable energy conversion factors:
  - Protein: 4 kcal/g, Fat: 9 kcal/g, Carbohydrate: 4 kcal/g,
    Fibre: 2 kcal/g, Alcohol: 7 kcal/g
  - kJ/g is auto-computed as a generated column (1 kcal = 4.184 kJ)

  ### 2. nutrient_types additions
  All nutrient components from the recommended daily intake table that are
  not yet in the database: Alcohol, Fats (Lipids), fatty acid sub-fractions,
  all essential amino acids, additional vitamins and minerals.

  ### 3. physiological_states addition
  "General Adult (Healthy)" state added as reference state for the general
  recommended daily intakes (dietary_requirements requires a physiological
  or clinical condition).

  ### 4. dietary_requirements additions
  One reference row per nutrient using recommended daily intake values.
  - Qualitative-only rows (e.g. "45–65% of total energy") use
    recommended_daily_intake = 0 and store the text in recommendation_text.
  - Numeric rows store the mid-point / representative value.
  - Ranges stored in lower_limit / upper_limit.
  - Additional notes stored in remark column (new column).

  ## Modified Tables
  - dietary_requirements: adds recommendation_text (text) and remark (text) columns
  - energy_conversion_factors: new reference table

  ## Security
  - energy_conversion_factors: RLS enabled, authenticated SELECT
*/

-- ============================================================
-- 1. Energy conversion factors table
-- ============================================================
CREATE TABLE IF NOT EXISTS energy_conversion_factors (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  component    text NOT NULL UNIQUE,
  kcal_per_g   numeric(5,2) NOT NULL,
  kj_per_g     numeric(6,3) GENERATED ALWAYS AS (kcal_per_g * 4.184) STORED,
  created_at   timestamptz DEFAULT now()
);

ALTER TABLE energy_conversion_factors ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'energy_conversion_factors'
      AND policyname = 'Anyone can view energy conversion factors'
  ) THEN
    CREATE POLICY "Anyone can view energy conversion factors"
      ON energy_conversion_factors FOR SELECT
      TO authenticated
      USING (true);
  END IF;
END $$;

INSERT INTO energy_conversion_factors (component, kcal_per_g) VALUES
  ('Protein',       4),
  ('Fat',           9),
  ('Carbohydrate',  4),
  ('Fibre',         2),
  ('Alcohol',       7)
ON CONFLICT (component) DO UPDATE SET kcal_per_g = EXCLUDED.kcal_per_g;

-- ============================================================
-- 2. Add recommendation_text and remark columns
-- ============================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'dietary_requirements' AND column_name = 'recommendation_text'
  ) THEN
    ALTER TABLE dietary_requirements ADD COLUMN recommendation_text text;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'dietary_requirements' AND column_name = 'remark'
  ) THEN
    ALTER TABLE dietary_requirements ADD COLUMN remark text;
  END IF;
END $$;

-- ============================================================
-- 3. Insert missing nutrient types
-- ============================================================
INSERT INTO nutrient_types (id, name, unit, category, description) VALUES
  (gen_random_uuid(), 'Alcohol',                        'g',   'macronutrient', 'Ethyl alcohol'),
  (gen_random_uuid(), 'Fats (Lipids)',                  'g',   'macronutrient', 'Total lipids / fats'),
  (gen_random_uuid(), 'Saturated fatty acids',          'g',   'macronutrient', 'Saturated fat fraction'),
  (gen_random_uuid(), 'Polyunsaturated fatty acids',    'g',   'macronutrient', 'Polyunsaturated fat fraction'),
  (gen_random_uuid(), 'Omega-3 fatty acids',            'g',   'macronutrient', 'Omega-3 PUFA'),
  (gen_random_uuid(), 'Omega-6 fatty acids',            'g',   'macronutrient', 'Omega-6 PUFA'),
  (gen_random_uuid(), 'Dietary Fiber',                  'g',   'macronutrient', 'Total dietary fibre 25–38 g/day'),
  (gen_random_uuid(), 'Histidine',                      'mg',  'amino_acid',    'Essential amino acid'),
  (gen_random_uuid(), 'Isoleucine',                     'mg',  'amino_acid',    'Essential branched-chain amino acid'),
  (gen_random_uuid(), 'Leucine',                        'mg',  'amino_acid',    'Essential branched-chain amino acid'),
  (gen_random_uuid(), 'Lysine',                         'mg',  'amino_acid',    'Essential amino acid'),
  (gen_random_uuid(), 'Methionine + Cysteine',          'mg',  'amino_acid',    'Sulfur-containing amino acids'),
  (gen_random_uuid(), 'Phenylalanine + Tyrosine',       'mg',  'amino_acid',    'Aromatic amino acids'),
  (gen_random_uuid(), 'Threonine',                      'mg',  'amino_acid',    'Essential amino acid'),
  (gen_random_uuid(), 'Tryptophan',                     'mg',  'amino_acid',    'Essential amino acid'),
  (gen_random_uuid(), 'Valine',                         'mg',  'amino_acid',    'Essential branched-chain amino acid'),
  (gen_random_uuid(), 'Vitamin A',                      'mcg', 'vitamin',       'Retinol activity equivalents (RAE)'),
  (gen_random_uuid(), 'Vitamin D',                      'mcg', 'vitamin',       'Cholecalciferol / ergocalciferol'),
  (gen_random_uuid(), 'Vitamin E',                      'mg',  'vitamin',       'Alpha-tocopherol'),
  (gen_random_uuid(), 'Vitamin K',                      'mcg', 'vitamin',       'Phylloquinone / menaquinone'),
  (gen_random_uuid(), 'Vitamin B1 (Thiamine)',          'mg',  'vitamin',       'Thiamine'),
  (gen_random_uuid(), 'Vitamin B2 (Riboflavin)',        'mg',  'vitamin',       'Riboflavin'),
  (gen_random_uuid(), 'Vitamin B3 (Niacin)',            'mg',  'vitamin',       'Niacin / nicotinic acid'),
  (gen_random_uuid(), 'Vitamin B5 (Pantothenic acid)',  'mg',  'vitamin',       'Pantothenic acid'),
  (gen_random_uuid(), 'Vitamin B6 (Pyridoxine)',        'mg',  'vitamin',       'Pyridoxine'),
  (gen_random_uuid(), 'Vitamin B7 (Biotin)',            'mcg', 'vitamin',       'Biotin'),
  (gen_random_uuid(), 'Vitamin C (Ascorbic acid)',      'mg',  'vitamin',       'Ascorbic acid'),
  (gen_random_uuid(), 'Phosphorus',                     'mg',  'mineral',       'Phosphorus mineral'),
  (gen_random_uuid(), 'Magnesium',                      'mg',  'mineral',       'Magnesium mineral'),
  (gen_random_uuid(), 'Zinc',                           'mg',  'mineral',       'Zinc mineral'),
  (gen_random_uuid(), 'Manganese',                      'mg',  'mineral',       'Manganese mineral'),
  (gen_random_uuid(), 'Iodine',                         'mcg', 'mineral',       'Iodine mineral'),
  (gen_random_uuid(), 'Selenium',                       'mcg', 'mineral',       'Selenium mineral'),
  (gen_random_uuid(), 'Fluoride',                       'mg',  'mineral',       'Fluoride mineral'),
  (gen_random_uuid(), 'Chromium',                       'mcg', 'mineral',       'Chromium mineral'),
  (gen_random_uuid(), 'Molybdenum',                     'mcg', 'mineral',       'Molybdenum mineral'),
  (gen_random_uuid(), 'Chloride',                       'mg',  'mineral',       'Chloride mineral')
ON CONFLICT DO NOTHING;

-- ============================================================
-- 4. Ensure "General Adult (Healthy)" physiological state exists
-- ============================================================
INSERT INTO physiological_states (id, name)
VALUES ('00000000-0000-0000-0000-000000000001', 'General Adult (Healthy)')
ON CONFLICT (id) DO NOTHING;

-- ============================================================
-- 5. Insert dietary requirement reference rows
--    recommended_daily_intake = 0 for qualitative-only entries
--    (full text stored in recommendation_text)
-- ============================================================
INSERT INTO dietary_requirements (
  id, nutrient_type_id, physiological_state_id,
  gender, age_min, age_max,
  recommended_daily_intake, lower_limit, upper_limit,
  recommendation_text, remark
)
SELECT
  gen_random_uuid(),
  nt.id,
  '00000000-0000-0000-0000-000000000001',
  'all', 0, 99,
  v.rdi, v.lo, v.hi,
  v.rec_text, v.rmk
FROM (VALUES
  -- name, rdi, lo, hi, rec_text, remark
  -- 0 = qualitative only (text in recommendation_text)
  ('Carbohydrate',                  0::numeric, NULL::numeric, NULL::numeric, '45–65% of total energy',        NULL::text),
  ('Protein',                       0,          NULL,          NULL,          '0.8 g/kg body weight',          'Minimum'),
  ('Histidine',                     0,          NULL,          NULL,          '10 mg/kg body weight',          'Required'),
  ('Isoleucine',                    0,          NULL,          NULL,          '20 mg/kg body weight',          'Required'),
  ('Leucine',                       0,          NULL,          NULL,          '39 mg/kg body weight',          'Required'),
  ('Lysine',                        0,          NULL,          NULL,          '30 mg/kg body weight',          'Required'),
  ('Methionine + Cysteine',         0,          NULL,          NULL,          '15 mg/kg body weight',          'Required'),
  ('Phenylalanine + Tyrosine',      0,          NULL,          NULL,          '25 mg/kg body weight',          'Required'),
  ('Threonine',                     0,          NULL,          NULL,          '15 mg/kg body weight',          'Required'),
  ('Tryptophan',                    0,          NULL,          NULL,          '4 mg/kg body weight',           'Required'),
  ('Valine',                        0,          NULL,          NULL,          '26 mg/kg body weight',          'Required'),
  ('Fats (Lipids)',                 0,          NULL,          NULL,          '20–35% of total energy',        NULL),
  ('Saturated fatty acids',         0,          NULL,          NULL,          '<10% of total energy',          NULL),
  ('Polyunsaturated fatty acids',   0,          NULL,          NULL,          '5–10% of total energy',         NULL),
  ('Omega-3 fatty acids',           0,          NULL,          NULL,          '~0.6–1.2% of energy',           '≈1.1–1.6 g/day'),
  ('Omega-6 fatty acids',           0,          NULL,          NULL,          '5–10% of energy',               '≈11–17 g/day'),
  ('Dietary Fiber',                 31.5,       25,            38,            '25–38 g',                       NULL),
  ('Vitamin A',                     800,        700,           900,           '700–900 µg',                    NULL),
  ('Vitamin D',                     15,         NULL,          NULL,          '15 µg',                         '600 IU'),
  ('Vitamin E',                     15,         NULL,          NULL,          '15 mg',                         NULL),
  ('Vitamin K',                     105,        90,            120,           '90–120 µg',                     NULL),
  ('Vitamin B1 (Thiamine)',         1.15,       1.1,           1.2,           '1.1–1.2 mg',                    NULL),
  ('Vitamin B2 (Riboflavin)',       1.2,        1.1,           1.3,           '1.1–1.3 mg',                    NULL),
  ('Vitamin B3 (Niacin)',           15,         14,            16,            '14–16 mg',                      NULL),
  ('Vitamin B5 (Pantothenic acid)', 5,          NULL,          NULL,          '5 mg',                          'Adequate Intake'),
  ('Vitamin B6 (Pyridoxine)',       1.5,        1.3,           1.7,           '1.3–1.7 mg',                    NULL),
  ('Vitamin B7 (Biotin)',           30,         NULL,          NULL,          '30 µg',                         'Adequate Intake'),
  ('Folate',                        400,        NULL,          NULL,          '400 µg',                        NULL),
  ('Vitamin B12',                   2.4,        NULL,          NULL,          '2.4 µg',                        NULL),
  ('Vitamin C (Ascorbic acid)',     82.5,       75,            90,            '75–90 mg',                      NULL),
  ('Calcium',                       1000,       NULL,          NULL,          '1000 mg',                       NULL),
  ('Phosphorus',                    700,        NULL,          NULL,          '700 mg',                        NULL),
  ('Potassium',                     4100,       3500,          4700,          '3500–4700 mg',                  'Adequate Intake'),
  ('Sodium',                        0,          NULL,          2000,          '<2000 mg',                      NULL),
  ('Chloride',                      2300,       NULL,          NULL,          '2300 mg',                       '≈5 g salt'),
  ('Magnesium',                     365,        310,           420,           '310–420 mg',                    NULL),
  ('Iron',                          13,         8,             18,            '8–18 mg',                       NULL),
  ('Zinc',                          9.5,        8,             11,            '8–11 mg',                       NULL),
  ('Copper',                        0.9,        NULL,          NULL,          '900 µg',                        NULL),
  ('Manganese',                     2.05,       1.8,           2.3,           '1.8–2.3 mg',                    'Adequate Intake'),
  ('Iodine',                        150,        NULL,          NULL,          '150 µg',                        NULL),
  ('Selenium',                      55,         NULL,          NULL,          '55 µg',                         NULL),
  ('Fluoride',                      3.5,        3,             4,             '3–4 mg',                        'Adequate Intake'),
  ('Chromium',                      30,         25,            35,            '25–35 µg',                      'Adequate Intake'),
  ('Molybdenum',                    45,         NULL,          NULL,          '45 µg',                         NULL)
) AS v(nutrient_name, rdi, lo, hi, rec_text, rmk)
JOIN nutrient_types nt ON nt.name = v.nutrient_name
WHERE NOT EXISTS (
  SELECT 1 FROM dietary_requirements dr
  WHERE dr.nutrient_type_id = nt.id
    AND dr.physiological_state_id = '00000000-0000-0000-0000-000000000001'
    AND dr.gender = 'all'
);
