-- ─── user_notifications table ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_notifications (
  id          uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title       text NOT NULL,
  message     text NOT NULL,
  type        text NOT NULL CHECK (type IN ('forum', 'appointment', 'message', 'system', 'hmo_verification', 'clinical_workflow')),
  read        boolean DEFAULT false,
  source_type text,
  source_id   uuid,
  created_at  timestamptz DEFAULT now()
);

ALTER TABLE user_notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "user_notifications_select_own" ON user_notifications
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "user_notifications_update_own" ON user_notifications
  FOR UPDATE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "user_notifications_insert_system" ON user_notifications
  FOR INSERT TO authenticated WITH CHECK (true);

ALTER PUBLICATION supabase_realtime ADD TABLE user_notifications;

-- ─── Forum post trigger ────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION notify_on_forum_post()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_forum_id    uuid;
  v_forum_name  text;
  v_topic_title text;
BEGIN
  SELECT ft.forum_id, gf.name, ft.title
  INTO   v_forum_id, v_forum_name, v_topic_title
  FROM   forum_topics ft
  JOIN   general_forums gf ON gf.id = ft.forum_id
  WHERE  ft.id = NEW.topic_id;

  IF v_forum_id IS NULL THEN RETURN NEW; END IF;

  INSERT INTO user_notifications (user_id, title, message, type, source_type, source_id)
  SELECT fm.user_id,
         'New message in ' || COALESCE(v_forum_name, 'Forum'),
         COALESCE(v_topic_title, 'Topic') || ' — ' || LEFT(COALESCE(NEW.content, '(media)'), 80),
         'forum',
         'forum_post',
         NEW.id
  FROM   forum_memberships fm
  WHERE  fm.forum_id   = v_forum_id
    AND  fm.is_active  = true
    AND  fm.id        != NEW.membership_id
    AND  fm.user_id   IS NOT NULL;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_forum_post ON forum_posts;
CREATE TRIGGER trg_notify_forum_post
  AFTER INSERT ON forum_posts
  FOR EACH ROW EXECUTE FUNCTION notify_on_forum_post();

-- ─── Support group post trigger ───────────────────────────────────────────────
CREATE OR REPLACE FUNCTION notify_on_support_group_post()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_group_id    uuid;
  v_group_name  text;
  v_topic_title text;
BEGIN
  SELECT sgt.support_group_id, sg.name, sgt.title
  INTO   v_group_id, v_group_name, v_topic_title
  FROM   support_group_topics sgt
  JOIN   support_groups sg ON sg.id = sgt.support_group_id
  WHERE  sgt.id = NEW.topic_id;

  IF v_group_id IS NULL THEN RETURN NEW; END IF;

  INSERT INTO user_notifications (user_id, title, message, type, source_type, source_id)
  SELECT sgm.user_id,
         'New message in ' || COALESCE(v_group_name, 'Support Group'),
         COALESCE(v_topic_title, 'Topic') || ' — ' || LEFT(COALESCE(NEW.content, '(media)'), 80),
         'forum',
         'support_group_post',
         NEW.id
  FROM   support_group_memberships sgm
  WHERE  sgm.support_group_id = v_group_id
    AND  sgm.status           = 'active'
    AND  sgm.id              != NEW.membership_id
    AND  sgm.user_id         IS NOT NULL;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_sg_post ON support_group_posts;
CREATE TRIGGER trg_notify_sg_post
  AFTER INSERT ON support_group_posts
  FOR EACH ROW EXECUTE FUNCTION notify_on_support_group_post();

-- ─── Clinical workflow trigger ────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION notify_on_clinical_workflow_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_provider_user_id uuid;
  v_patient_user_id  uuid;
BEGIN
  -- Resolve auth.users IDs from profiles IDs
  SELECT p.user_id INTO v_provider_user_id FROM profiles p WHERE p.id = NEW.provider_id LIMIT 1;
  SELECT p.user_id INTO v_patient_user_id  FROM profiles p WHERE p.id = NEW.patient_id  LIMIT 1;

  -- INSERT: new visit created — notify provider
  IF TG_OP = 'INSERT' THEN
    IF v_provider_user_id IS NOT NULL THEN
      INSERT INTO user_notifications (user_id, title, message, type, source_type, source_id)
      VALUES (
        v_provider_user_id,
        'New client visit created',
        COALESCE(NEW.visit_type, 'Visit') || ' visit for patient — ' || COALESCE(NEW.chief_complaint, 'No complaint noted'),
        'clinical_workflow',
        'clinical_workflow',
        NEW.id
      );
    END IF;
    RETURN NEW;
  END IF;

  -- UPDATE: check what changed and notify patient
  IF TG_OP = 'UPDATE' AND v_patient_user_id IS NOT NULL THEN
    -- Services added (services array grew)
    IF NEW.services IS DISTINCT FROM OLD.services
       AND jsonb_array_length(COALESCE(NEW.services, '[]'::jsonb)) > jsonb_array_length(COALESCE(OLD.services, '[]'::jsonb))
    THEN
      INSERT INTO user_notifications (user_id, title, message, type, source_type, source_id)
      VALUES (
        v_patient_user_id,
        'Services added to your visit',
        'New services have been added to your ' || COALESCE(NEW.visit_type, '') || ' visit.',
        'clinical_workflow',
        'clinical_workflow',
        NEW.id
      );
    END IF;

    -- Status changed to completed — notify both patient and provider
    IF NEW.status = 'completed' AND OLD.status != 'completed' THEN
      IF v_patient_user_id IS NOT NULL THEN
        INSERT INTO user_notifications (user_id, title, message, type, source_type, source_id)
        VALUES (
          v_patient_user_id,
          'Visit completed',
          'Your ' || COALESCE(NEW.visit_type, '') || ' visit has been marked as completed.',
          'clinical_workflow',
          'clinical_workflow',
          NEW.id
        );
      END IF;
      IF v_provider_user_id IS NOT NULL AND v_provider_user_id != v_patient_user_id THEN
        INSERT INTO user_notifications (user_id, title, message, type, source_type, source_id)
        VALUES (
          v_provider_user_id,
          'Visit completed',
          'A ' || COALESCE(NEW.visit_type, '') || ' visit has been marked as completed.',
          'clinical_workflow',
          'clinical_workflow',
          NEW.id
        );
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_clinical_workflow ON clinical_workflows;
CREATE TRIGGER trg_notify_clinical_workflow
  AFTER INSERT OR UPDATE ON clinical_workflows
  FOR EACH ROW EXECUTE FUNCTION notify_on_clinical_workflow_change();
