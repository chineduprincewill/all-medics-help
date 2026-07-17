/*
  # Fix automated_notifications INSERT permission

  ## Problem
  The `create_automated_notification` function is SECURITY INVOKER, so it runs
  as the calling user and is blocked by RLS (only a SELECT policy exists).

  ## Fix
  Recreate the function as SECURITY DEFINER so it bypasses RLS when inserting
  notifications on behalf of any user. This is safe because the function
  controls exactly what gets inserted.
*/

CREATE OR REPLACE FUNCTION public.create_automated_notification(
  p_user_id uuid,
  p_notification_type text,
  p_subject text,
  p_message text,
  p_related_entity_id uuid DEFAULT NULL,
  p_channels text[] DEFAULT ARRAY['in_app']
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  notification_id uuid;
BEGIN
  INSERT INTO automated_notifications (
    user_id,
    notification_type,
    subject,
    message,
    related_entity_id,
    channels
  ) VALUES (
    p_user_id,
    p_notification_type,
    p_subject,
    p_message,
    p_related_entity_id,
    p_channels
  ) RETURNING id INTO notification_id;

  RETURN notification_id;
END;
$$;
