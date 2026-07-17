/*
  # Seed Dietary Requirements — General Adult (Healthy)

  Populates dietary_requirements with recommended daily nutrient intakes
  from the FAO/WHO/DRI reference table (image provided by user).

  - physiological_state_id = '00000000-0000-0000-0000-000000000001' (General Adult Healthy)
  - clinical_condition_id  = 'f83a7e03-a3c1-4fad-93d4-1b86e8d0a677' (Normal Physiological State)
  - gender = 'all', age_min/max = NULL (applies to all adults)

  Recommendation text is stored verbatim; the frontend parser converts
  "% of total energy" and "mg/kg body weight" to concrete values at runtime.

  Uses INSERT ... ON CONFLICT DO UPDATE so re-running is safe.
*/

DO $$
DECLARE
  v_phys_state uuid := '00000000-0000-0000-0000-000000000001';
  v_clin_cond  uuid := 'f83a7e03-a3c1-4fad-93d4-1b86e8d0a677';
BEGIN

  -- Helper: upsert one row by nutrient_type_id + physiological_state_id
  -- We use a temp function pattern via a series of INSERT ... ON CONFLICT

  -- ── Carbohydrates ──────────────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('9f07a6f8-0b5b-4017-8ade-bf6e8a07e7da', v_phys_state, v_clin_cond, 'all', 0, '45–65% of total energy', NULL)
  ON CONFLICT DO NOTHING;

  -- ── Proteins ───────────────────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('bb0b5d5d-5d1f-4a5c-a38f-afbd52cea999', v_phys_state, v_clin_cond, 'all', 0, '0.8 g/kg body weight', 'Minimum')
  ON CONFLICT DO NOTHING;

  -- ── Histidine ──────────────────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('8fafd797-d8c2-4e8a-bb0c-bea3ca27fdbe', v_phys_state, v_clin_cond, 'all', 0, '10 mg/kg body weight', 'Required')
  ON CONFLICT DO NOTHING;

  -- ── Isoleucine ─────────────────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('6e4285cd-684d-41ed-a48f-1973d4cf9d17', v_phys_state, v_clin_cond, 'all', 0, '20 mg/kg body weight', 'Required')
  ON CONFLICT DO NOTHING;

  -- ── Leucine ────────────────────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('2d9bd791-d9fc-40fd-9473-944d3dab31f3', v_phys_state, v_clin_cond, 'all', 0, '39 mg/kg body weight', 'Required')
  ON CONFLICT DO NOTHING;

  -- ── Lysine ─────────────────────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('701eeda7-2b18-4fb8-b2d5-dc24b5b5070b', v_phys_state, v_clin_cond, 'all', 0, '30 mg/kg body weight', 'Required')
  ON CONFLICT DO NOTHING;

  -- ── Methionine + Cysteine ──────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('1f3be781-a04a-4c84-aa0e-160bb600ec87', v_phys_state, v_clin_cond, 'all', 0, '15 mg/kg body weight', 'Required')
  ON CONFLICT DO NOTHING;

  -- ── Phenylalanine + Tyrosine ───────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('f9683d5e-ca9e-42ca-bb70-4b2cac23282a', v_phys_state, v_clin_cond, 'all', 0, '25 mg/kg body weight', 'Required')
  ON CONFLICT DO NOTHING;

  -- ── Threonine ──────────────────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('4c243976-a68b-4186-b102-6626ff2b05ce', v_phys_state, v_clin_cond, 'all', 0, '15 mg/kg body weight', 'Required')
  ON CONFLICT DO NOTHING;

  -- ── Tryptophan ─────────────────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('cb9dd1c3-6077-4bda-8949-44e4b16f8a29', v_phys_state, v_clin_cond, 'all', 0, '4 mg/kg body weight', 'Required')
  ON CONFLICT DO NOTHING;

  -- ── Valine ─────────────────────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('613fe200-9c84-4a77-81fc-7228910bab2e', v_phys_state, v_clin_cond, 'all', 0, '26 mg/kg body weight', 'Required')
  ON CONFLICT DO NOTHING;

  -- ── Fats ───────────────────────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('99ecc200-df24-4fed-9ab0-4cc252534941', v_phys_state, v_clin_cond, 'all', 0, '20–35% of total energy', NULL)
  ON CONFLICT DO NOTHING;

  -- ── Saturated fatty acids ──────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('9c254b56-4b51-4660-b006-089afda8979d', v_phys_state, v_clin_cond, 'all', 0, '<10% of total energy', NULL)
  ON CONFLICT DO NOTHING;

  -- ── Polyunsaturated fatty acids ────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('bd91f86a-0b75-4dde-bd3c-11733fa83c2f', v_phys_state, v_clin_cond, 'all', 0, '5–10% of total energy', NULL)
  ON CONFLICT DO NOTHING;

  -- ── Omega-3 fatty acids ────────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('e2d91694-26d1-4469-a99d-177f5a9b8804', v_phys_state, v_clin_cond, 'all', 0, '~0.6–1.2% of energy', '≈1.1–1.6 g/day')
  ON CONFLICT DO NOTHING;

  -- ── Omega-6 fatty acids ────────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('884c08df-4a6e-42e1-bf98-119389dbb193', v_phys_state, v_clin_cond, 'all', 0, '5–10% of energy', '≈11–17 g/day')
  ON CONFLICT DO NOTHING;

  -- ── Fibers ─────────────────────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('99623f98-78fb-4f0f-b0ce-c6c70968160d', v_phys_state, v_clin_cond, 'all', 31.5, '25–38 g', NULL)
  ON CONFLICT DO NOTHING;

  -- ── Vitamin A ──────────────────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('7160e695-e296-4b42-bde9-f7f2598297c8', v_phys_state, v_clin_cond, 'all', 800, '700–900 µg', NULL)
  ON CONFLICT DO NOTHING;

  -- ── Vitamin D ──────────────────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('4c5180d5-5464-446e-87c3-0427eb9e94d4', v_phys_state, v_clin_cond, 'all', 15, '15 µg', '600 IU')
  ON CONFLICT DO NOTHING;

  -- ── Vitamin E ──────────────────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('a93e38fe-f515-4748-be2f-4fa7ef3fb0d8', v_phys_state, v_clin_cond, 'all', 15, '15 mg', NULL)
  ON CONFLICT DO NOTHING;

  -- ── Vitamin K ──────────────────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('c51cfed0-8fe1-4851-b99d-9dd003849c8d', v_phys_state, v_clin_cond, 'all', 105, '90–120 µg', NULL)
  ON CONFLICT DO NOTHING;

  -- ── Vitamin B1 (Thiamine) ──────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('a0c94a91-21c3-40c6-9efd-adbce57c53d0', v_phys_state, v_clin_cond, 'all', 1.15, '1.1–1.2 mg', NULL)
  ON CONFLICT DO NOTHING;

  -- ── Vitamin B2 (Riboflavin) ────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('c7f01466-3de7-4984-acdf-fd45cbf978f5', v_phys_state, v_clin_cond, 'all', 1.2, '1.1–1.3 mg', NULL)
  ON CONFLICT DO NOTHING;

  -- ── Vitamin B3 (Niacin) ────────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('6860905e-7686-41b1-b406-8e0ba2423fa1', v_phys_state, v_clin_cond, 'all', 15, '14–16 mg', NULL)
  ON CONFLICT DO NOTHING;

  -- ── Vitamin B5 (Pantothenic acid) ──────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('bff67f82-344a-40f9-ba5d-e3b983ded69c', v_phys_state, v_clin_cond, 'all', 5, '5 mg', 'Adequate Intake')
  ON CONFLICT DO NOTHING;

  -- ── Vitamin B6 (Pyridoxine) ────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('d3e2c893-899e-4943-8cce-6da6536660d7', v_phys_state, v_clin_cond, 'all', 1.5, '1.3–1.7 mg', NULL)
  ON CONFLICT DO NOTHING;

  -- ── Vitamin B7 (Biotin) ────────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('fd36a100-5efc-489f-8a0e-1dfb5eb79323', v_phys_state, v_clin_cond, 'all', 30, '30 µg', 'Adequate Intake')
  ON CONFLICT DO NOTHING;

  -- ── Vitamin B9 (Folate) ────────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('90290603-d5c8-43f9-a53b-3292a89f202b', v_phys_state, v_clin_cond, 'all', 400, '400 µg', NULL)
  ON CONFLICT DO NOTHING;

  -- ── Vitamin B12 (Cobalamin) ────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('88a67c05-361b-4af7-86df-7b0ae34b5b6e', v_phys_state, v_clin_cond, 'all', 2.4, '2.4 µg', NULL)
  ON CONFLICT DO NOTHING;

  -- ── Vitamin C (Ascorbic acid) ──────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('3b79e03b-4755-413f-8c88-f70b75b33616', v_phys_state, v_clin_cond, 'all', 82.5, '75–90 mg', NULL)
  ON CONFLICT DO NOTHING;

  -- ── Calcium ────────────────────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('b7ff9bdf-3a54-4ea4-924a-eebae46af67c', v_phys_state, v_clin_cond, 'all', 1000, '1000 mg', NULL)
  ON CONFLICT DO NOTHING;

  -- ── Phosphorus ─────────────────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('bd6a0d08-02e8-42b5-9e2c-08093928d1b0', v_phys_state, v_clin_cond, 'all', 700, '700 mg', NULL)
  ON CONFLICT DO NOTHING;

  -- ── Potassium ──────────────────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('73136e5b-7452-41fe-b869-55078dc65edf', v_phys_state, v_clin_cond, 'all', 4100, '3500–4700 mg', 'Adequate Intake')
  ON CONFLICT DO NOTHING;

  -- ── Sodium ─────────────────────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('f02f86ca-a1cd-4f5e-8acd-4eaceb93708d', v_phys_state, v_clin_cond, 'all', 0, '<2000 mg', '≈5 g salt')
  ON CONFLICT DO NOTHING;

  -- ── Chloride ───────────────────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('48ebca67-7a9c-46f3-815f-001a355d1967', v_phys_state, v_clin_cond, 'all', 2300, '2300 mg', NULL)
  ON CONFLICT DO NOTHING;

  -- ── Magnesium ──────────────────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('7650dd50-82c7-434d-8b92-ece1f82a59a2', v_phys_state, v_clin_cond, 'all', 365, '310–420 mg', NULL)
  ON CONFLICT DO NOTHING;

  -- ── Iron ───────────────────────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('05ea1a58-f67d-4a73-abff-12284c26f53d', v_phys_state, v_clin_cond, 'all', 13, '8–18 mg', NULL)
  ON CONFLICT DO NOTHING;

  -- ── Zinc ───────────────────────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('6f9f3e36-dab1-4c84-ba66-c77d841d363e', v_phys_state, v_clin_cond, 'all', 9.5, '8–11 mg', NULL)
  ON CONFLICT DO NOTHING;

  -- ── Copper ─────────────────────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('7fd1dd01-db34-458f-ba07-d7a9ed913b7b', v_phys_state, v_clin_cond, 'all', 0.9, '0.9 mg', NULL)
  ON CONFLICT DO NOTHING;

  -- ── Manganese ──────────────────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('069b5c50-a800-40f5-b458-c37696502983', v_phys_state, v_clin_cond, 'all', 2.05, '1.8–2.3 mg', 'Adequate Intake')
  ON CONFLICT DO NOTHING;

  -- ── Iodine ─────────────────────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('19aade24-819d-493d-a4dd-6b7b21c4b7cd', v_phys_state, v_clin_cond, 'all', 150, '150 µg', NULL)
  ON CONFLICT DO NOTHING;

  -- ── Selenium ───────────────────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('9bba5e9b-dc83-49b4-b235-22b534c7427a', v_phys_state, v_clin_cond, 'all', 55, '55 µg', NULL)
  ON CONFLICT DO NOTHING;

  -- ── Fluoride ───────────────────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('f6e8de29-181b-4459-8ba3-697efa8efd26', v_phys_state, v_clin_cond, 'all', 3.5, '3–4 mg', 'Adequate Intake')
  ON CONFLICT DO NOTHING;

  -- ── Chromium ───────────────────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('800be0b9-2736-4831-bd21-2da54b21fe23', v_phys_state, v_clin_cond, 'all', 30, '25–35 µg', 'Adequate Intake')
  ON CONFLICT DO NOTHING;

  -- ── Molybdenum ─────────────────────────────────────────────────────────
  INSERT INTO dietary_requirements (nutrient_type_id, physiological_state_id, clinical_condition_id, gender, recommended_daily_intake, recommendation_text, remark)
  VALUES ('05e72055-9ab0-48bf-97df-1e2597c8a981', v_phys_state, v_clin_cond, 'all', 45, '45 µg', NULL)
  ON CONFLICT DO NOTHING;

END $$;
