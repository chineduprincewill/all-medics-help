/*
# Add reply + attachment columns to chat tables, create chat-media storage bucket

## Changes
1. Add reply_to_id, media_url, media_type, file_name, file_size to order_messages
2. Add reply_to_id, media_url, media_type, file_name, file_size to payout_messages
3. Drop and recreate get_order_chat with reply_to fields
4. Drop and recreate get_payout_chat with reply_to fields
5. Create chat-media storage bucket with public read
*/

-- ── 1. Add columns to order_messages ──────────────────────────────
ALTER TABLE order_messages
  ADD COLUMN IF NOT EXISTS reply_to_id  uuid REFERENCES order_messages(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS media_url    text,
  ADD COLUMN IF NOT EXISTS media_type   text CHECK (media_type IS NULL OR media_type IN ('image','video','audio','document')),
  ADD COLUMN IF NOT EXISTS file_name    text,
  ADD COLUMN IF NOT EXISTS file_size    bigint;

CREATE INDEX IF NOT EXISTS idx_order_messages_reply_to ON order_messages(reply_to_id);

-- ── 2. Add columns to payout_messages ─────────────────────────────
ALTER TABLE payout_messages
  ADD COLUMN IF NOT EXISTS reply_to_id  uuid REFERENCES payout_messages(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS media_url    text,
  ADD COLUMN IF NOT EXISTS media_type   text CHECK (media_type IS NULL OR media_type IN ('image','video','audio','document')),
  ADD COLUMN IF NOT EXISTS file_name    text,
  ADD COLUMN IF NOT EXISTS file_size    bigint;

CREATE INDEX IF NOT EXISTS idx_payout_messages_reply_to ON payout_messages(reply_to_id);

-- ── 3. Recreate get_order_chat with reply_to fields ───────────────
DROP FUNCTION IF EXISTS get_order_chat(uuid) CASCADE;

CREATE FUNCTION get_order_chat(p_order_id uuid)
RETURNS TABLE(
  id uuid, sender_id uuid, sender_role text, message text,
  read_at timestamptz, created_at timestamptz, sender_name text,
  reply_to_id uuid, reply_to_sender_name text, reply_to_message text,
  media_url text, media_type text, file_name text, file_size bigint
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM orders o WHERE o.id = p_order_id AND o.user_id = auth.uid()
  ) AND NOT EXISTS (
    SELECT 1 FROM order_items oi
    JOIN products p ON p.id = oi.product_id
    WHERE oi.order_id = p_order_id AND p.provider_id = auth.uid()
  ) AND NOT EXISTS (
    SELECT 1 FROM admin_users au WHERE au.id = auth.uid() AND au.is_active = true AND au.role IN ('admin','super_admin')
  ) THEN
    RAISE EXCEPTION 'Not authorized to view this chat';
  END IF;

  RETURN QUERY
  SELECT m.id, m.sender_id, m.sender_role, m.message, m.read_at, m.created_at,
    COALESCE(pr.full_name, '')::text AS sender_name,
    m.reply_to_id,
    COALESCE(rp.full_name, '')::text AS reply_to_sender_name,
    COALESCE(rm.message, '')::text AS reply_to_message,
    m.media_url, m.media_type, m.file_name, m.file_size
  FROM order_messages m
  LEFT JOIN profiles pr ON pr.id = m.sender_id
  LEFT JOIN order_messages rm ON rm.id = m.reply_to_id
  LEFT JOIN profiles rp ON rp.id = rm.sender_id
  WHERE m.order_id = p_order_id
  ORDER BY m.created_at ASC;
END;
$$;

GRANT EXECUTE ON FUNCTION get_order_chat TO authenticated;

-- ── 4. Recreate get_payout_chat with reply_to fields ──────────────
DROP FUNCTION IF EXISTS get_payout_chat(uuid) CASCADE;

CREATE FUNCTION get_payout_chat(p_payout_request_id uuid)
RETURNS TABLE(
  id uuid, sender_id uuid, sender_role text, message text,
  read_at timestamptz, created_at timestamptz, sender_name text,
  reply_to_id uuid, reply_to_sender_name text, reply_to_message text,
  media_url text, media_type text, file_name text, file_size bigint
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM payout_requests pr WHERE pr.id = p_payout_request_id AND pr.provider_id = auth.uid()
  ) AND NOT EXISTS (
    SELECT 1 FROM admin_users au WHERE au.id = auth.uid() AND au.is_active = true AND au.role IN ('admin','super_admin')
  ) THEN
    RAISE EXCEPTION 'Not authorized to view this chat';
  END IF;

  RETURN QUERY
  SELECT m.id, m.sender_id, m.sender_role, m.message, m.read_at, m.created_at,
    COALESCE(pr.full_name, '')::text AS sender_name,
    m.reply_to_id,
    COALESCE(rp.full_name, '')::text AS reply_to_sender_name,
    COALESCE(rm.message, '')::text AS reply_to_message,
    m.media_url, m.media_type, m.file_name, m.file_size
  FROM payout_messages m
  LEFT JOIN profiles pr ON pr.id = m.sender_id
  LEFT JOIN payout_messages rm ON rm.id = m.reply_to_id
  LEFT JOIN profiles rp ON rp.id = rm.sender_id
  WHERE m.payout_request_id = p_payout_request_id
  ORDER BY m.created_at ASC;
END;
$$;

GRANT EXECUTE ON FUNCTION get_payout_chat TO authenticated;

-- ── 5. Create chat-media storage bucket ───────────────────────────
INSERT INTO storage.buckets (id, name, public)
VALUES ('chat-media', 'chat-media', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read chat media" ON storage.objects;
CREATE POLICY "Public read chat media"
ON storage.objects FOR SELECT TO public
USING (bucket_id = 'chat-media');

DROP POLICY IF EXISTS "Authenticated upload chat media" ON storage.objects;
CREATE POLICY "Authenticated upload chat media"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'chat-media');

DROP POLICY IF EXISTS "Authenticated update own chat media" ON storage.objects;
CREATE POLICY "Authenticated update own chat media"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'chat-media' AND owner = auth.uid())
WITH CHECK (bucket_id = 'chat-media');

DROP POLICY IF EXISTS "Authenticated delete own chat media" ON storage.objects;
CREATE POLICY "Authenticated delete own chat media"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'chat-media' AND owner = auth.uid());
