-- When a dispute complaint is resolved or dismissed, mark the linked MT service as completed
CREATE OR REPLACE FUNCTION resolve_complaint_complete_transport()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_workflow jsonb;
  v_services jsonb;
  v_updated_services jsonb;
  v_idx int;
BEGIN
  -- Only act when status changes to 'resolved' or 'dismissed'
  IF (OLD.status IS DISTINCT FROM NEW.status)
     AND NEW.status IN ('resolved', 'dismissed')
     AND NEW.workflow_id IS NOT NULL
     AND NEW.service_id IS NOT NULL
  THEN
    SELECT services INTO v_services
    FROM clinical_workflows
    WHERE id = NEW.workflow_id;

    IF v_services IS NULL THEN RETURN NEW; END IF;

    -- Find the service by id and update its mt_status + care_plan_status
    v_updated_services := '[]'::jsonb;
    FOR v_idx IN 0 .. jsonb_array_length(v_services) - 1 LOOP
      DECLARE v_svc jsonb := v_services -> v_idx;
      BEGIN
        IF (v_svc ->> 'id') = NEW.service_id AND (v_svc ->> 'name') = 'Medical Transport' THEN
          v_svc := jsonb_set(v_svc, '{data,mt_status}', '"Arrived/Delivered"');
          v_svc := jsonb_set(v_svc, '{care_plan_status}', '"completed"');
          v_svc := jsonb_set(v_svc, '{status}', '"done"');
        END IF;
        v_updated_services := v_updated_services || v_svc;
      END;
    END LOOP;

    UPDATE clinical_workflows
    SET services = v_updated_services,
        updated_at = now()
    WHERE id = NEW.workflow_id;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_resolve_complaint_complete_transport ON regulatory_complaints;
CREATE TRIGGER trg_resolve_complaint_complete_transport
  AFTER UPDATE ON regulatory_complaints
  FOR EACH ROW EXECUTE FUNCTION resolve_complaint_complete_transport();
