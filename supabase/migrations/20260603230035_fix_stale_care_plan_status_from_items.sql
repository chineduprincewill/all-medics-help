/*
  # Fix stale care_plan_status in clinical_workflows

  ## Problem
  Existing workflow rows have care_plan_status = 'not_started' on services
  even though their prescription_items or lab_requests contain collected /
  resulted entries. The old save logic omitted the status update.

  ## Fix
  For every service element inside the services JSONB array:
  - 'Prescribe Medications': recompute from prescription_items statuses
  - 'Order Laboratory Tests': recompute from lab_requests statuses
  - Other services already marked 'done': force 'completed'
*/

UPDATE clinical_workflows
SET services = (
  SELECT jsonb_agg(
    CASE
      -- Mark done services as completed
      WHEN (svc->>'status') = 'done'
        THEN jsonb_set(svc, '{care_plan_status}', '"completed"')

      -- Prescribe Medications: derive from prescription_items
      WHEN (svc->>'name') = 'Prescribe Medications'
        AND jsonb_array_length(COALESCE(svc->'data'->'prescription_items', '[]'::jsonb)) > 0
        THEN (
          WITH items AS (
            SELECT
              COUNT(*) FILTER (WHERE (item->>'status') != 'cancelled') AS active_count,
              COUNT(*) FILTER (WHERE (item->>'status') = 'collected')  AS collected_count
            FROM jsonb_array_elements(svc->'data'->'prescription_items') AS item
          )
          SELECT CASE
            WHEN active_count > 0 AND collected_count = active_count
              THEN jsonb_set(svc, '{care_plan_status}', '"completed"')
            WHEN collected_count > 0
              THEN jsonb_set(svc, '{care_plan_status}', '"in_progress"')
            ELSE svc
          END
          FROM items
        )

      -- Order Laboratory Tests: derive from lab_requests
      WHEN (svc->>'name') = 'Order Laboratory Tests'
        AND jsonb_array_length(COALESCE(svc->'data'->'lab_requests', '[]'::jsonb)) > 0
        THEN (
          WITH reqs AS (
            SELECT
              COUNT(*) FILTER (WHERE (req->>'status') != 'cancelled') AS active_count,
              COUNT(*) FILTER (WHERE (req->>'status') = 'resulted')   AS resulted_count
            FROM jsonb_array_elements(svc->'data'->'lab_requests') AS req
          )
          SELECT CASE
            WHEN active_count > 0 AND resulted_count = active_count
              THEN jsonb_set(svc, '{care_plan_status}', '"completed"')
            WHEN resulted_count > 0
              THEN jsonb_set(svc, '{care_plan_status}', '"in_progress"')
            ELSE svc
          END
          FROM reqs
        )

      ELSE svc
    END
    ORDER BY ordinality
  )
  FROM jsonb_array_elements(services) WITH ORDINALITY AS t(svc, ordinality)
)
WHERE services IS NOT NULL
  AND jsonb_array_length(services) > 0;
