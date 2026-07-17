/*
  # Auto-create care plan on visit creation and add service-level care plan fields

  ## Overview
  1. Adds per-service care plan columns to the services JSONB in clinical_workflows
     (goal, due_date, follow_up_date, additional_notes, care_plan_status) — these live
     inside the existing `services` JSONB array, no schema column needed.
  2. Adds a DB trigger that automatically creates a care_plan record immediately when a
     clinical_workflow row is inserted, using the chief_complaint as the condition and
     the services list as the description seed.
  3. Adds a DB function `upsert_care_plan_for_workflow` that syncs the care plan whenever
     the workflow is updated (live updates: any service completion updates the linked plan).
  4. Adds a trigger on UPDATE of clinical_workflows to call the sync function.

  ## New DB function: auto_create_care_plan()
  - Trigger function on INSERT on clinical_workflows
  - Creates a care_plans row for the patient
  - Links workflow to the new care plan via care_plan_id

  ## New DB function: sync_care_plan_from_workflow()
  - Trigger function on UPDATE on clinical_workflows
  - Updates the linked care_plans row status and fields to stay in sync
*/

-- ── 1. Auto-create care plan on INSERT ────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.auto_create_care_plan()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  v_care_plan_id uuid;
  v_provider_name text;
  v_title text;
  v_svc_names text;
BEGIN
  -- Get provider name
  SELECT full_name INTO v_provider_name
  FROM profiles WHERE id = NEW.provider_id;

  -- Build title from chief_complaint or visit_type
  v_title := COALESCE(
    CASE WHEN NEW.chief_complaint IS NOT NULL AND NEW.chief_complaint <> ''
         THEN NEW.chief_complaint
         ELSE NULL END,
    NEW.visit_type || ' Visit'
  );

  -- Build services summary from JSONB array
  SELECT string_agg(svc->>'name', ', ')
  INTO v_svc_names
  FROM jsonb_array_elements(COALESCE(NEW.services, '[]'::jsonb)) AS svc;

  -- Insert care plan
  INSERT INTO care_plans (
    user_id, title, description, condition, created_by,
    start_date, status, workflow_id
  ) VALUES (
    NEW.patient_id,
    v_title,
    COALESCE('Services: ' || v_svc_names, 'Visit care plan'),
    NEW.chief_complaint,
    v_provider_name,
    CURRENT_DATE,
    'active',
    NEW.id
  )
  RETURNING id INTO v_care_plan_id;

  -- Link back on the workflow row
  NEW.care_plan_id := v_care_plan_id;
  RETURN NEW;
END;
$$;

-- Drop old trigger if it exists, then recreate
DROP TRIGGER IF EXISTS trg_auto_create_care_plan ON clinical_workflows;

CREATE TRIGGER trg_auto_create_care_plan
  BEFORE INSERT ON clinical_workflows
  FOR EACH ROW
  EXECUTE FUNCTION auto_create_care_plan();

-- ── 2. Sync care plan on UPDATE ───────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.sync_care_plan_from_workflow()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  v_all_done boolean;
  v_new_title text;
  v_svc_names text;
BEGIN
  IF NEW.care_plan_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Check if all services are done
  SELECT (
    jsonb_array_length(COALESCE(NEW.services, '[]'::jsonb)) > 0
    AND NOT EXISTS (
      SELECT 1 FROM jsonb_array_elements(NEW.services) AS s
      WHERE s->>'status' <> 'done'
    )
  ) INTO v_all_done;

  -- Build updated title
  v_new_title := COALESCE(
    CASE WHEN NEW.chief_complaint IS NOT NULL AND NEW.chief_complaint <> ''
         THEN NEW.chief_complaint ELSE NULL END,
    NEW.visit_type || ' Visit'
  );

  -- Build services summary
  SELECT string_agg(svc->>'name', ', ')
  INTO v_svc_names
  FROM jsonb_array_elements(COALESCE(NEW.services, '[]'::jsonb)) AS svc;

  UPDATE care_plans SET
    title       = v_new_title,
    condition   = COALESCE(NEW.chief_complaint, condition),
    description = COALESCE('Services: ' || v_svc_names, description),
    status      = CASE WHEN NEW.status = 'completed' THEN 'completed'
                       WHEN v_all_done THEN 'active'
                       ELSE 'active' END,
    end_date    = CASE WHEN NEW.follow_up_date IS NOT NULL
                       THEN NEW.follow_up_date::date ELSE end_date END,
    updated_at  = now()
  WHERE id = NEW.care_plan_id;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_care_plan ON clinical_workflows;

CREATE TRIGGER trg_sync_care_plan
  AFTER UPDATE ON clinical_workflows
  FOR EACH ROW
  EXECUTE FUNCTION sync_care_plan_from_workflow();
