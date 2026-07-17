-- Return full contact + profile details for a given user.
-- Restricted to admin users only (checked inside the function).
-- SECURITY DEFINER so it can read auth.users for email.

CREATE OR REPLACE FUNCTION public.admin_get_user_contact(p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  result jsonb;
BEGIN
  -- Only allow active admin users
  IF NOT EXISTS (
    SELECT 1 FROM admin_users WHERE user_id = auth.uid() AND is_active = true
  ) THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  SELECT jsonb_build_object(
    'id',                   p.id,
    'full_name',            p.full_name,
    'first_name',           p.first_name,
    'last_name',            p.last_name,
    'role',                 p.role,
    'email',                u.email,
    'phone_number',         p.phone_number,
    'professional_email',   p.professional_email,
    'official_email',       p.official_email,
    'date_of_birth',        p.date_of_birth,
    'gender',               p.gender,
    'verification_status',  p.verification_status,
    'account_status',       p.account_status,
    'specialization',       p.specialization,
    'registration_number',  p.registration_number,
    'street_address',       p.street_address,
    'phone_numbers',        (
      SELECT jsonb_agg(jsonb_build_object(
        'phone_number', pn.phone_number,
        'type',         pn.type,
        'is_primary',   pn.is_primary,
        'is_verified',  pn.is_verified
      ) ORDER BY pn.is_primary DESC)
      FROM phone_numbers pn
      WHERE pn.profile_id = p.id
    )
  )
  INTO result
  FROM profiles p
  JOIN auth.users u ON u.id = p.id
  WHERE p.id = p_user_id;

  RETURN result;
END;
$$;