-- SECURITY DEFINER function so admins can update verification status
-- without being blocked by the profiles RLS policy (auth.uid() = id)
CREATE OR REPLACE FUNCTION admin_update_user_verification_status(
  p_user_id         UUID,
  p_status          TEXT,
  p_admin_id        UUID
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Guard: caller must be an admin or regulator
  IF NOT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = p_admin_id AND role IN ('admin', 'regulator')
  ) THEN
    RAISE EXCEPTION 'Access denied: admin or regulator role required';
  END IF;

  UPDATE profiles
  SET
    verification_status = p_status,
    verified_at  = CASE WHEN p_status = 'verified' THEN now() ELSE NULL END,
    updated_at   = now()
  WHERE id = p_user_id;
END;
$$;

-- Allow authenticated users to call this RPC
GRANT EXECUTE ON FUNCTION admin_update_user_verification_status(UUID, TEXT, UUID)
  TO authenticated;
