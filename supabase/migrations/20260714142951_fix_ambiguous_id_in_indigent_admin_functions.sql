/*
# Fix ambiguous "id" in indigent admin function bodies

## Problem
The functions admin_get_indigent_assessments and admin_get_indigent_support_requests
declare RETURNS TABLE(id uuid, ...). In plpgsql, output column names become
variables in the function body. The admin validation check used
`WHERE id = auth.uid()` which was ambiguous between admin_users.id and the
function's own output parameter named "id".

The two admin_review_* functions (RETURNS void) had the same unqualified `id`
in their admin check — not ambiguous today (no output params) but qualified
now for safety and consistency.

## Fix
Qualify every reference as `admin_users.id` in all 4 admin check subqueries.

## Security
No security changes — same access control, disambiguated syntax only.
*/

-- 1. admin_get_indigent_assessments
CREATE OR REPLACE FUNCTION public.admin_get_indigent_assessments(p_status text DEFAULT NULL)
RETURNS TABLE(
  id uuid,
  user_id uuid,
  user_name text,
  user_email text,
  monthly_income numeric,
  currency text,
  household_size integer,
  employment_status text,
  has_health_insurance boolean,
  housing_status text,
  dependents_count integer,
  assessment_date date,
  status text,
  admin_notes text,
  is_situational boolean,
  situation_type text,
  situation_description text,
  situation_duration_months integer,
  is_eligible boolean,
  created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM admin_users
    WHERE admin_users.id = auth.uid() AND admin_users.is_active = true
  ) THEN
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
    is_eligible_for_indigent_support(a.monthly_income, a.household_size, COALESCE(a.is_situational, false)),
    a.created_at
  FROM indigent_status_assessments a
  LEFT JOIN profiles p ON p.id = a.user_id
  LEFT JOIN auth.users u ON u.id = a.user_id
  WHERE p_status IS NULL OR a.status = p_status
  ORDER BY a.created_at DESC;
END;
$function$;

-- 2. admin_get_indigent_support_requests
CREATE OR REPLACE FUNCTION public.admin_get_indigent_support_requests(p_status text DEFAULT NULL)
RETURNS TABLE(
  id uuid,
  assessment_id uuid,
  user_id uuid,
  user_name text,
  user_email text,
  request_type text,
  amount_requested numeric,
  approved_amount numeric,
  currency text,
  justification text,
  status text,
  admin_review_notes text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz,
  assessment_status text,
  is_situational boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM admin_users
    WHERE admin_users.id = auth.uid() AND admin_users.is_active = true
  ) THEN
    RAISE EXCEPTION 'Only administrators can access this data';
  END IF;

  RETURN QUERY
  SELECT
    r.id,
    r.assessment_id,
    r.user_id,
    COALESCE(p.full_name, p.first_name || ' ' || COALESCE(p.last_name, ''), 'Unknown')::text,
    COALESCE(u.email, '')::text,
    r.request_type,
    r.amount_requested,
    r.approved_amount,
    r.currency,
    r.justification,
    r.status,
    r.admin_review_notes,
    r.reviewed_by,
    r.reviewed_at,
    r.created_at,
    a.status,
    COALESCE(a.is_situational, false)
  FROM indigent_support_requests r
  LEFT JOIN indigent_status_assessments a ON a.id = r.assessment_id
  LEFT JOIN profiles p ON p.id = r.user_id
  LEFT JOIN auth.users u ON u.id = r.user_id
  WHERE p_status IS NULL OR r.status = p_status
  ORDER BY r.created_at DESC;
END;
$function$;

-- 3. admin_review_indigent_assessment
CREATE OR REPLACE FUNCTION public.admin_review_indigent_assessment(
  p_assessment_id uuid,
  p_action text,
  p_notes text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM admin_users
    WHERE admin_users.id = auth.uid() AND admin_users.is_active = true
  ) THEN
    RAISE EXCEPTION 'Only administrators can perform this action';
  END IF;

  IF p_action NOT IN ('approved', 'denied') THEN
    RAISE EXCEPTION 'Invalid action: %', p_action;
  END IF;

  UPDATE indigent_status_assessments
  SET
    status = p_action,
    admin_notes = COALESCE(p_notes, admin_notes),
    updated_at = now()
  WHERE id = p_assessment_id;
END;
$function$;

-- 4. admin_review_indigent_support_request
CREATE OR REPLACE FUNCTION public.admin_review_indigent_support_request(
  p_request_id uuid,
  p_action text,
  p_approved_amount numeric DEFAULT NULL,
  p_notes text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM admin_users
    WHERE admin_users.id = auth.uid() AND admin_users.is_active = true
  ) THEN
    RAISE EXCEPTION 'Only administrators can perform this action';
  END IF;

  IF p_action NOT IN ('approved', 'denied') THEN
    RAISE EXCEPTION 'Invalid action: %', p_action;
  END IF;

  UPDATE indigent_support_requests
  SET
    status = p_action,
    approved_amount = CASE WHEN p_action = 'approved' AND p_approved_amount IS NOT NULL THEN p_approved_amount ELSE approved_amount END,
    admin_review_notes = COALESCE(p_notes, admin_review_notes),
    reviewed_by = auth.uid(),
    reviewed_at = now(),
    updated_at = now()
  WHERE id = p_request_id;
END;
$function$;
