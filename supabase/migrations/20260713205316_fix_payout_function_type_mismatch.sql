
/*
# Fix admin_get_payout_requests type mismatch

auth.users.email is varchar(255) but return type declared text.
Fix by casting to text and also casting full_name to text.
Also adds explicit grants for all payout-related functions.
*/

CREATE OR REPLACE FUNCTION admin_get_payout_requests(p_status text DEFAULT NULL)
RETURNS TABLE (
  id               uuid,
  provider_id      uuid,
  provider_name    text,
  provider_email   text,
  amount_requested numeric,
  commission_pct   numeric,
  commission_amount numeric,
  payout_amount    numeric,
  bank_name        text,
  account_number   text,
  account_name     text,
  status           text,
  admin_notes      text,
  processed_at     timestamptz,
  created_at       timestamptz
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    pr.id,
    pr.provider_id,
    COALESCE(p.full_name, '')::text                  AS provider_name,
    COALESCE(u.email, '')::text                      AS provider_email,
    pr.amount_requested,
    pr.commission_pct,
    pr.commission_amount,
    pr.payout_amount,
    pr.bank_name,
    pr.account_number,
    pr.account_name,
    pr.status,
    pr.admin_notes,
    pr.processed_at,
    pr.created_at
  FROM payout_requests pr
  LEFT JOIN profiles p ON p.id = pr.provider_id
  LEFT JOIN auth.users u ON u.id = pr.provider_id
  WHERE p_status IS NULL OR pr.status = p_status
  ORDER BY pr.created_at DESC;
END;
$$;

CREATE OR REPLACE FUNCTION admin_process_payout_request(
  p_request_id uuid,
  p_action     text,
  p_notes      text DEFAULT NULL
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF p_action NOT IN ('approved','rejected','paid') THEN
    RAISE EXCEPTION 'Invalid action: %', p_action;
  END IF;
  UPDATE payout_requests
  SET status=p_action, admin_notes=COALESCE(p_notes,admin_notes),
      processed_by=auth.uid(), processed_at=now(), updated_at=now()
  WHERE id=p_request_id;
END;
$$;

GRANT EXECUTE ON FUNCTION admin_get_payout_requests TO authenticated, anon;
GRANT EXECUTE ON FUNCTION admin_process_payout_request TO authenticated;
GRANT EXECUTE ON FUNCTION get_provider_earnings TO authenticated;
