/*
  # Fix health_notes INSERT for customer users

  The existing ALL policy should cover INSERT but in some Postgres versions
  the USING clause of an ALL policy is evaluated for INSERT visibility checks,
  which can cause issues. Adding an explicit INSERT policy for customers
  ensures clean separation and guaranteed INSERT access.
*/

DROP POLICY IF EXISTS "Users can manage own health notes" ON health_notes;

CREATE POLICY "Users can select own health notes"
  ON health_notes FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own health notes"
  ON health_notes FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own health notes"
  ON health_notes FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own health notes"
  ON health_notes FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());
