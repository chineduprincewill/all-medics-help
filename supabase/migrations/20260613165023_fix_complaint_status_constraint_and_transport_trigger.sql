-- 1. Expand status check constraint to include UI-used values
ALTER TABLE regulatory_complaints DROP CONSTRAINT regulatory_complaints_status_check;
ALTER TABLE regulatory_complaints ADD CONSTRAINT regulatory_complaints_status_check
  CHECK (status = ANY (ARRAY[
    'submitted'::text,
    'under_review'::text,
    'investigating'::text,
    'resolved'::text,
    'dismissed'::text,
    'escalated'::text,
    -- keep legacy values so existing rows are not affected
    'forwarded_to_regulator'::text,
    'regulator_investigating'::text
  ]));

-- 2. Rewrite the trigger function to fix two bugs:
--    a) nested DECLARE inside FOR loop (fragile in some PG versions)
--    b) falls through silently when service_id is NULL — now also matches
--       Medical Transport by name when service_id is not set
--    c) add EXCEPTION guard so trigger failure never blocks the complaint UPDATE
CREATE OR REPLACE FUNCTION public.resolve_complaint_complete_transport()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_services      jsonb;
  v_updated       jsonb := '[]'::jsonb;
  v_svc           jsonb;
  v_idx           int;
BEGIN
  IF (OLD.status IS DISTINCT FROM NEW.status)
    AND NEW.status IN ('resolved', 'dismissed')
    AND NEW.workflow_id IS NOT NULL
  THEN
    SELECT services INTO v_services
    FROM clinical_workflows
    WHERE id = NEW.workflow_id;

    IF v_services IS NULL OR jsonb_array_length(v_services) = 0 THEN
      RETURN NEW;
    END IF;

    FOR v_idx IN 0 .. jsonb_array_length(v_services) - 1 LOOP
      v_svc := v_services -> v_idx;

      -- Match by explicit service_id when provided, otherwise update any
      -- Medical Transport service in the workflow
      IF (
        (NEW.service_id IS NOT NULL AND (v_svc ->> 'id') = NEW.service_id)
        OR
        (NEW.service_id IS NULL     AND (v_svc ->> 'name') = 'Medical Transport')
      ) THEN
        v_svc := jsonb_set(v_svc, '{data,mt_status}',      '"Arrived/Delivered"');
        v_svc := jsonb_set(v_svc, '{care_plan_status}',    '"completed"');
        v_svc := jsonb_set(v_svc, '{status}',              '"done"');
      END IF;

      v_updated := v_updated || v_svc;
    END LOOP;

    UPDATE clinical_workflows
    SET services   = v_updated,
        updated_at = now()
    WHERE id = NEW.workflow_id;
  END IF;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Never block the complaint status change if the trigger fails
  RETURN NEW;
END;
$$;
