/*
# Configurable Poverty Threshold System

## Summary
Replaces the hardcoded poverty threshold calculation (base 15,000 + 5,000 per additional person)
with an admin-managed configuration table. Admins can create new threshold configs per currency
as economic conditions change. Each assessment stores a snapshot of which config was used and
what the computed values were at time of evaluation.

## New Tables
### poverty_threshold_configs
- `id` — primary key
- `currency` — ISO currency code (NGN, USD, GHS, etc.)
- `base_amount` — annual base poverty line for a single-person household
- `per_additional_person_amount` — added per additional household member
- `effective_from` — date the config takes effect
- `notes` — admin description of change reason
- `created_by` — admin who created it
- `is_active` — only active configs are used for new evaluations
- `created_at`

## Modified Tables
### indigent_status_assessments
Four new nullable snapshot columns:
- `poverty_threshold_config_id` — FK to the config used during evaluation
- `poverty_threshold_used` — the computed poverty threshold at time of evaluation
- `annual_income_used` — annual income (monthly × 12) at time of evaluation
- `eligibility_pct_threshold` — income ceiling (threshold × 150% or × 200%)

## New/Updated Functions
- `calculate_poverty_threshold` — now looks up the active config table; falls back to hardcoded legacy values if empty
- `is_eligible_for_indigent_support` — updated to pass currency through
- `admin_evaluate_assessment_eligibility` — admin runs this to evaluate/re-evaluate against a chosen config, saves snapshot
- `admin_create_poverty_threshold_config` — admin creates a new config (optionally deactivates previous for same currency)
- `admin_get_poverty_threshold_configs` — lists all configs for admin management UI
- `admin_get_indigent_assessments` — updated return type with threshold snapshot columns

## Security
- RLS enabled on poverty_threshold_configs
- Admin users: full CRUD via policy
- Authenticated users: read active configs only (patient UI can show current thresholds)
*/

-- ─── 1. Create poverty_threshold_configs ──────────────────────────────────────

CREATE TABLE IF NOT EXISTS poverty_threshold_configs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  currency text NOT NULL DEFAULT 'NGN',
  base_amount numeric NOT NULL CHECK (base_amount > 0),
  per_additional_person_amount numeric NOT NULL CHECK (per_additional_person_amount >= 0),
  effective_from date NOT NULL DEFAULT CURRENT_DATE,
  notes text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE poverty_threshold_configs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_manage_poverty_configs" ON poverty_threshold_configs;
CREATE POLICY "admin_manage_poverty_configs" ON poverty_threshold_configs
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM admin_users au WHERE au.id = auth.uid() AND au.is_active = true))
  WITH CHECK (EXISTS (SELECT 1 FROM admin_users au WHERE au.id = auth.uid() AND au.is_active = true));

DROP POLICY IF EXISTS "users_read_active_poverty_configs" ON poverty_threshold_configs;
CREATE POLICY "users_read_active_poverty_configs" ON poverty_threshold_configs
  FOR SELECT TO authenticated
  USING (is_active = true);

-- Seed initial config matching previous hardcoded values
INSERT INTO poverty_threshold_configs (currency, base_amount, per_additional_person_amount, effective_from, notes, is_active)
SELECT 'NGN', 15000, 5000, CURRENT_DATE, 'Initial default — migrated from hardcoded values', true
WHERE NOT EXISTS (SELECT 1 FROM poverty_threshold_configs WHERE currency = 'NGN');

-- ─── 2. Add snapshot columns to indigent_status_assessments ───────────────────

ALTER TABLE indigent_status_assessments
  ADD COLUMN IF NOT EXISTS poverty_threshold_config_id uuid REFERENCES poverty_threshold_configs(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS poverty_threshold_used numeric,
  ADD COLUMN IF NOT EXISTS annual_income_used numeric,
  ADD COLUMN IF NOT EXISTS eligibility_pct_threshold numeric;

-- ─── 3. Update calculate_poverty_threshold ────────────────────────────────────

CREATE OR REPLACE FUNCTION public.calculate_poverty_threshold(
  p_household_size integer,
  p_currency text DEFAULT 'NGN',
  p_config_id uuid DEFAULT NULL
)
RETURNS numeric
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $func$
DECLARE
  v_base       numeric;
  v_per_person numeric;
BEGIN
  IF p_config_id IS NOT NULL THEN
    SELECT base_amount, per_additional_person_amount
    INTO v_base, v_per_person
    FROM poverty_threshold_configs WHERE id = p_config_id;
  END IF;

  IF v_base IS NULL THEN
    SELECT base_amount, per_additional_person_amount
    INTO v_base, v_per_person
    FROM poverty_threshold_configs
    WHERE currency = p_currency AND is_active = true
    ORDER BY effective_from DESC, created_at DESC
    LIMIT 1;
  END IF;

  IF v_base IS NULL AND p_currency <> 'NGN' THEN
    SELECT base_amount, per_additional_person_amount
    INTO v_base, v_per_person
    FROM poverty_threshold_configs
    WHERE currency = 'NGN' AND is_active = true
    ORDER BY effective_from DESC, created_at DESC
    LIMIT 1;
  END IF;

  -- Hard fallback to legacy values if table is empty
  IF v_base IS NULL THEN
    v_base := 15000;
    v_per_person := 5000;
  END IF;

  RETURN v_base + ((GREATEST(p_household_size, 1) - 1) * v_per_person);
END;
$func$;

-- ─── 4. Update is_eligible_for_indigent_support ───────────────────────────────

CREATE OR REPLACE FUNCTION public.is_eligible_for_indigent_support(
  p_monthly_income numeric,
  p_household_size integer,
  p_is_situational boolean DEFAULT false,
  p_currency text DEFAULT 'NGN'
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $func$
BEGIN
  RETURN (p_monthly_income * 12) < (
    calculate_poverty_threshold(p_household_size, p_currency)
    * CASE WHEN p_is_situational THEN 2.0 ELSE 1.5 END
  );
END;
$func$;

-- ─── 5. Admin: evaluate / re-evaluate an assessment ──────────────────────────

CREATE OR REPLACE FUNCTION public.admin_evaluate_assessment_eligibility(
  p_assessment_id uuid,
  p_config_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $func$
DECLARE
  v_assessment indigent_status_assessments%ROWTYPE;
  v_config     poverty_threshold_configs%ROWTYPE;
  v_threshold  numeric;
  v_annual     numeric;
  v_multiplier numeric;
  v_ceiling    numeric;
  v_eligible   boolean;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM admin_users WHERE admin_users.id = auth.uid() AND admin_users.is_active = true) THEN
    RAISE EXCEPTION 'Only administrators can perform this action';
  END IF;

  SELECT * INTO v_assessment FROM indigent_status_assessments WHERE id = p_assessment_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Assessment not found'; END IF;

  SELECT * INTO v_config FROM poverty_threshold_configs WHERE id = p_config_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Poverty threshold config not found'; END IF;

  v_annual     := v_assessment.monthly_income * 12;
  v_threshold  := v_config.base_amount + ((GREATEST(v_assessment.household_size, 1) - 1) * v_config.per_additional_person_amount);
  v_multiplier := CASE WHEN COALESCE(v_assessment.is_situational, false) THEN 2.0 ELSE 1.5 END;
  v_ceiling    := v_threshold * v_multiplier;
  v_eligible   := v_annual < v_ceiling;

  UPDATE indigent_status_assessments SET
    poverty_threshold_config_id = p_config_id,
    poverty_threshold_used      = v_threshold,
    annual_income_used          = v_annual,
    eligibility_pct_threshold   = v_ceiling,
    updated_at                  = now()
  WHERE id = p_assessment_id;

  RETURN jsonb_build_object(
    'eligible',              v_eligible,
    'annual_income',         v_annual,
    'poverty_threshold',     v_threshold,
    'eligibility_ceiling',   v_ceiling,
    'multiplier_pct',        (v_multiplier * 100)::int,
    'is_situational',        COALESCE(v_assessment.is_situational, false),
    'config_id',             v_config.id,
    'config_currency',       v_config.currency,
    'config_base_amount',    v_config.base_amount,
    'config_per_person',     v_config.per_additional_person_amount,
    'config_effective_from', v_config.effective_from::text,
    'config_notes',          v_config.notes
  );
END;
$func$;

-- ─── 6. Admin: create a new poverty threshold config ─────────────────────────

CREATE OR REPLACE FUNCTION public.admin_create_poverty_threshold_config(
  p_currency text,
  p_base_amount numeric,
  p_per_additional_person_amount numeric,
  p_effective_from date DEFAULT CURRENT_DATE,
  p_notes text DEFAULT NULL,
  p_deactivate_previous boolean DEFAULT true
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $func$
DECLARE
  v_new_id uuid;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM admin_users WHERE admin_users.id = auth.uid() AND admin_users.is_active = true) THEN
    RAISE EXCEPTION 'Only administrators can perform this action';
  END IF;
  IF p_base_amount <= 0 THEN RAISE EXCEPTION 'Base amount must be greater than zero'; END IF;
  IF p_per_additional_person_amount < 0 THEN RAISE EXCEPTION 'Per-person amount cannot be negative'; END IF;

  IF p_deactivate_previous THEN
    UPDATE poverty_threshold_configs SET is_active = false
    WHERE currency = p_currency AND is_active = true;
  END IF;

  INSERT INTO poverty_threshold_configs (currency, base_amount, per_additional_person_amount, effective_from, notes, created_by, is_active)
  VALUES (p_currency, p_base_amount, p_per_additional_person_amount, p_effective_from, p_notes, auth.uid(), true)
  RETURNING id INTO v_new_id;

  RETURN v_new_id;
END;
$func$;

-- ─── 7. Admin: list all configs ───────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.admin_get_poverty_threshold_configs()
RETURNS TABLE (
  id                           uuid,
  currency                     text,
  base_amount                  numeric,
  per_additional_person_amount numeric,
  effective_from               date,
  notes                        text,
  is_active                    boolean,
  created_at                   timestamptz,
  created_by_name              text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $func$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM admin_users WHERE admin_users.id = auth.uid() AND admin_users.is_active = true) THEN
    RAISE EXCEPTION 'Only administrators can access this data';
  END IF;

  RETURN QUERY
  SELECT
    ptc.id, ptc.currency, ptc.base_amount, ptc.per_additional_person_amount,
    ptc.effective_from, ptc.notes, ptc.is_active, ptc.created_at,
    COALESCE(p.full_name, p.first_name || ' ' || COALESCE(p.last_name, ''), 'System')::text
  FROM poverty_threshold_configs ptc
  LEFT JOIN profiles p ON p.id = ptc.created_by
  ORDER BY ptc.currency ASC, ptc.effective_from DESC, ptc.created_at DESC;
END;
$func$;

-- ─── 8. Rebuild admin_get_indigent_assessments with extended return type ──────

DROP FUNCTION IF EXISTS public.admin_get_indigent_assessments(text);

CREATE FUNCTION public.admin_get_indigent_assessments(p_status text DEFAULT NULL)
RETURNS TABLE (
  id                          uuid,
  user_id                     uuid,
  user_name                   text,
  user_email                  text,
  monthly_income              numeric,
  currency                    text,
  household_size              integer,
  employment_status           text,
  has_health_insurance        boolean,
  housing_status              text,
  dependents_count            integer,
  assessment_date             date,
  status                      text,
  admin_notes                 text,
  is_situational              boolean,
  situation_type              text,
  situation_description       text,
  situation_duration_months   integer,
  is_eligible                 boolean,
  poverty_threshold_config_id uuid,
  poverty_threshold_used      numeric,
  annual_income_used          numeric,
  eligibility_pct_threshold   numeric,
  created_at                  timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $func$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM admin_users WHERE admin_users.id = auth.uid() AND admin_users.is_active = true) THEN
    RAISE EXCEPTION 'Only administrators can access this data';
  END IF;

  RETURN QUERY
  SELECT
    a.id,
    a.user_id,
    COALESCE(p.full_name, p.first_name || ' ' || COALESCE(p.last_name, ''), 'Unknown')::text,
    COALESCE(u.email, '')::text,
    a.monthly_income,
    a.currency,
    a.household_size,
    a.employment_status,
    a.has_health_insurance,
    a.housing_status,
    a.dependents_count,
    a.assessment_date,
    a.status,
    a.admin_notes,
    a.is_situational,
    a.situation_type,
    a.situation_description,
    a.situation_duration_months,
    -- Use stored snapshot if already evaluated, otherwise compute live
    CASE
      WHEN a.annual_income_used IS NOT NULL AND a.eligibility_pct_threshold IS NOT NULL
        THEN a.annual_income_used < a.eligibility_pct_threshold
      ELSE is_eligible_for_indigent_support(a.monthly_income, a.household_size, COALESCE(a.is_situational, false), COALESCE(a.currency, 'NGN'))
    END,
    a.poverty_threshold_config_id,
    a.poverty_threshold_used,
    a.annual_income_used,
    a.eligibility_pct_threshold,
    a.created_at
  FROM indigent_status_assessments a
  LEFT JOIN profiles p ON p.id = a.user_id
  LEFT JOIN auth.users u ON u.id = a.user_id
  WHERE p_status IS NULL OR a.status = p_status
  ORDER BY a.created_at DESC;
END;
$func$;
