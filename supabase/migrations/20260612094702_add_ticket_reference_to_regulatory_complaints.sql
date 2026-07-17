-- Add ticket_id (auto-generated) and reference_id (links to external entity like MT tracking ID)
ALTER TABLE regulatory_complaints
  ADD COLUMN IF NOT EXISTS ticket_id text,
  ADD COLUMN IF NOT EXISTS reference_id text,
  ADD COLUMN IF NOT EXISTS workflow_id uuid,
  ADD COLUMN IF NOT EXISTS service_id text;

-- Auto-generate ticket_id on insert if not provided
CREATE OR REPLACE FUNCTION generate_complaint_ticket_id()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.ticket_id IS NULL OR NEW.ticket_id = '' THEN
    NEW.ticket_id := 'TKT-' || upper(substring(NEW.id::text, 1, 4)) || '-' || to_char(now(), 'YYYYMMDD') || '-' || lpad((floor(random() * 9000) + 1000)::text, 4, '0');
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_complaint_ticket_id ON regulatory_complaints;
CREATE TRIGGER set_complaint_ticket_id
  BEFORE INSERT ON regulatory_complaints
  FOR EACH ROW EXECUTE FUNCTION generate_complaint_ticket_id();

-- Backfill existing rows
UPDATE regulatory_complaints
SET ticket_id = 'TKT-' || upper(substring(id::text, 1, 4)) || '-' || to_char(created_at, 'YYYYMMDD') || '-' || lpad((floor(random() * 9000) + 1000)::text, 4, '0')
WHERE ticket_id IS NULL;
