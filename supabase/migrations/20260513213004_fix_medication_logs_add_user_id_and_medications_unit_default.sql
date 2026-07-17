/*
  # Fix medications and medication_logs tables

  1. medications
     - Make `unit` nullable (component never collects it; forcing NOT NULL blocks all inserts)

  2. medication_logs
     - Add `user_id` column (uuid, FK → auth.users) so the component's user_id filter works
     - Backfill existing rows from the parent medications table
     - Update RLS policies to use the simpler direct user_id check
*/

-- 1. Make unit nullable so inserts without it succeed
ALTER TABLE medications ALTER COLUMN unit DROP NOT NULL;

-- 2. Add user_id to medication_logs
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'medication_logs' AND column_name = 'user_id'
  ) THEN
    ALTER TABLE medication_logs ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;

-- 3. Backfill user_id from parent medications rows
UPDATE medication_logs ml
SET user_id = m.user_id
FROM medications m
WHERE ml.medication_id = m.id
  AND ml.user_id IS NULL;

-- 4. Drop old RLS policies that relied on a subquery join
DROP POLICY IF EXISTS "Users can manage own medication logs" ON medication_logs;
DROP POLICY IF EXISTS "Users can view own medication logs" ON medication_logs;

-- 5. Re-create simple, direct policies using user_id
CREATE POLICY "Users can select own medication logs"
  ON medication_logs FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own medication logs"
  ON medication_logs FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own medication logs"
  ON medication_logs FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own medication logs"
  ON medication_logs FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());
