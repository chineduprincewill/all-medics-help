/*
  # Add Admin Management Policy for Forum Posts

  1. Changes
    - Add RLS policy allowing admins to manage all forum posts (SELECT, UPDATE, DELETE)
    - This enables admins to approve, reject, and moderate posts

  2. Security
    - Policy checks if user has 'admin' role in profiles table
    - Only affects authenticated admin users
*/

DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'forum_posts' 
    AND policyname = 'Admins can manage all posts'
  ) THEN
    CREATE POLICY "Admins can manage all posts"
      ON forum_posts
      FOR ALL
      TO authenticated
      USING (
        EXISTS (
          SELECT 1
          FROM profiles
          WHERE profiles.id = auth.uid()
          AND profiles.role = 'admin'
        )
      );
  END IF;
END $$;
