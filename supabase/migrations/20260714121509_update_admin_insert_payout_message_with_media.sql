-- Update admin_insert_payout_message to support media + reply_to fields
DROP FUNCTION IF EXISTS admin_insert_payout_message(uuid, text) CASCADE;

CREATE FUNCTION admin_insert_payout_message(
  p_payout_request_id uuid,
  p_message text,
  p_media_url text DEFAULT NULL,
  p_media_type text DEFAULT NULL,
  p_file_name text DEFAULT NULL,
  p_file_size bigint DEFAULT NULL,
  p_reply_to_id uuid DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_id uuid;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM admin_users au WHERE au.id = auth.uid() AND au.is_active = true AND au.role IN ('admin','super_admin')
  ) THEN
    RAISE EXCEPTION 'Unauthorized: admin access required';
  END IF;

  INSERT INTO payout_messages (payout_request_id, sender_id, sender_role, message, media_url, media_type, file_name, file_size, reply_to_id)
  VALUES (p_payout_request_id, auth.uid(), 'admin', p_message, p_media_url, p_media_type, p_file_name, p_file_size, p_reply_to_id)
  RETURNING id INTO v_id;

  RETURN jsonb_build_object('id', v_id);
END;
$$;

GRANT EXECUTE ON FUNCTION admin_insert_payout_message TO authenticated;
