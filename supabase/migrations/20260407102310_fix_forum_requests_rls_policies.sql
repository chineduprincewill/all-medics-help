/*
  # Fix Forum Requests RLS Policies

  1. Issue
    - forum_requests table has RLS enabled but NO policies
    - Users cannot submit forum requests because inserts are blocked
    - Admins cannot view or manage requests

  2. Changes
    - Add policy for authenticated users to insert their own requests
    - Add policy for authenticated users to view their own requests
    - Add policy for admins to view all requests
    - Add policy for admins to update requests (approve/reject)

  3. Security
    - Users can only create requests for themselves
    - Users can only view their own requests
    - Admins can view and manage all requests
*/

-- Policy for users to submit their own forum requests
CREATE POLICY "Users can submit forum requests"
  ON forum_requests
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Policy for users to view their own requests
CREATE POLICY "Users can view own requests"
  ON forum_requests
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Policy for admins to view all requests
CREATE POLICY "Admins can view all requests"
  ON forum_requests
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Policy for admins to update requests
CREATE POLICY "Admins can update requests"
  ON forum_requests
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );
