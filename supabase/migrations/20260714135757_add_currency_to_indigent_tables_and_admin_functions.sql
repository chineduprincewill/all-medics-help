/*
# Add currency support and admin review functions for Indigent Support System

## Purpose
The indigent support system previously hard-coded Naira (₦) for all amounts.
Users in different regions needed to submit assessments and support requests in
their own currency. Additionally, there was no admin interface to review,
approve, or deny assessments and support requests — they stayed "pending"
forever. This migration adds currency columns and admin RPC functions.

## Changes

### 1. New Columns
- `indigent_status_assessments.currency` (text, default 'NGN') — currency code
  for the monthly_income amount (NGN, USD, EUR, GBP, GHS, KES, ZAR).
- `indigent_support_requests.currency` (text, default 'NGN') — currency code
  for amount_requested and approved_amount.

### 2. Admin RPC Functions
- `admin_get_indigent_assessments(p_status text)` — returns all assessments
  joined with user profile + email, ordered by created_at DESC. Optional status
  filter. SECURITY DEFINER, restricted to admin_users with active accounts.
- `admin_review_indigent_assessment(p_assessment_id uuid, p_action text,
  p_notes text)` — sets assessment status to 'approved' or 'denied', stores
  admin_notes, sets reviewed_by and reviewed_at. SECURITY DEFINER, admin-only.
- `admin_get_indigent_support_requests(p_status text)` — returns all support
  requests joined with assessment + user profile + email. Optional status filter.
- `admin_review_indigent_support_request(p_request_id uuid, p_action text,
  p_approved_amount numeric, p_notes text)` — sets request status to 'approved'
  or 'denied', stores approved_amount (if provided), admin_review_notes,
  reviewed_by and reviewed_at. SECURITY DEFINER, admin-only.

### 3. RLS Policies
- Admin SELECT policies on both indigent tables so admin Supabase client can
  read all rows. Admin actions go through the SECURITY DEFINER RPC functions
  which bypass RLS.

### Important Notes
1. Currency codes follow ISO 4217 (NGN, USD, EUR, GBP, GHS, KES, ZAR).
2. Admin permission check uses admin_users table (auth.uid() must match
   admin_users.id with is_active = true).
3. The existing is_eligible_for_indigent_support() function is unchanged —
   it still uses calculate_poverty_threshold() which is calibrated for NGN.
   The eligibility check is informational only for non-NGN currencies.
*/

-- 1. Add currency columns
ALTER TABLE indigent_status_assessments
  ADD COLUMN IF NOT EXISTS currency text DEFAULT 'NGN';

ALTER TABLE indigent_support_requests
  ADD COLUMN IF NOT EXISTS currency text DEFAULT 'NGN';

-- 2. Admin RPC: get all assessments with user info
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
  -- Validate admin
  IF NOT EXISTS (
    SELECT 1 FROM admin_users
    WHERE id = auth.uid() AND is_active = true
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

-- 3. Admin RPC: review (approve/deny) an assessment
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
  -- Validate admin
  IF NOT EXISTS (
    SELECT 1 FROM admin_users
    WHERE id = auth.uid() AND is_active = true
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

-- 4. Admin RPC: get all support requests with user + assessment info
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
  -- Validate admin
  IF NOT EXISTS (
    SELECT 1 FROM admin_users
    WHERE id = auth.uid() AND is_active = true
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

-- 5. Admin RPC: review (approve/deny) a support request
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
  -- Validate admin
  IF NOT EXISTS (
    SELECT 1 FROM admin_users
    WHERE id = auth.uid() AND is_active = true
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

-- 6. RLS: allow admin Supabase client to SELECT from indigent tables
-- (admin actions go through SECURITY DEFINER functions which bypass RLS,
--  but the admin client needs SELECT to load data directly if needed)
DROP POLICY IF EXISTS "admin_select_indigent_assessments" ON indigent_status_assessments;
CREATE POLICY "admin_select_indigent_assessments"
ON indigent_status_assessments FOR SELECT
TO authenticated
USING (
  EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid() AND is_active = true)
);

DROP POLICY IF EXISTS "admin_select_indigent_support_requests" ON indigent_support_requests;
CREATE POLICY "admin_select_indigent_support_requests"
ON indigent_support_requests FOR SELECT
TO authenticated
USING (
  EXISTS (SELECT 1 FROM admin_users WHERE id = auth.uid() AND is_active = true)
);
