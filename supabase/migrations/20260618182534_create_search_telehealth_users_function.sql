
-- Returns profiles the current user can select as the other party in a telemedicine session.
-- Healthcare users get customer profiles; all others get healthcare profiles.
CREATE OR REPLACE FUNCTION public.search_telehealth_users(search_query text DEFAULT '')
RETURNS TABLE (
  id uuid,
  full_name text,
  specialization text,
  profile_picture_url text
)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
DECLARE
  caller_role text;
  target_role text;
BEGIN
  SELECT role INTO caller_role FROM profiles WHERE profiles.id = auth.uid();

  IF caller_role = 'healthcare' THEN
    target_role := 'customer';
  ELSE
    target_role := 'healthcare';
  END IF;

  RETURN QUERY
  SELECT
    p.id,
    p.full_name,
    p.specialization,
    p.profile_picture_url
  FROM profiles p
  WHERE
    p.role = target_role
    AND p.id <> auth.uid()
    AND (
      search_query = ''
      OR p.full_name ILIKE '%' || search_query || '%'
      OR p.specialization ILIKE '%' || search_query || '%'
    )
  ORDER BY p.full_name
  LIMIT 100;
END;
$$;

GRANT EXECUTE ON FUNCTION public.search_telehealth_users(text) TO authenticated;
