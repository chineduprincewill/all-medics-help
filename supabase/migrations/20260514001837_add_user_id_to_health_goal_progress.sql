/*
  # Add user_id to health_goal_progress

  ## Changes
  - Adds `user_id` column (uuid, references auth.users) to `health_goal_progress`
  - Backfills user_id from the parent health_goals table
  - Adds RLS policy so users can only insert/view their own progress rows
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'health_goal_progress' AND column_name = 'user_id'
  ) THEN
    ALTER TABLE public.health_goal_progress
      ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Backfill from parent health_goals
UPDATE public.health_goal_progress hgp
SET user_id = hg.user_id
FROM public.health_goals hg
WHERE hgp.health_goal_id = hg.id
  AND hgp.user_id IS NULL;

-- Add insert policy for users
DROP POLICY IF EXISTS "Users can insert own progress" ON public.health_goal_progress;
CREATE POLICY "Users can insert own progress"
  ON public.health_goal_progress
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Add select policy for users
DROP POLICY IF EXISTS "Users can view own progress" ON public.health_goal_progress;
CREATE POLICY "Users can view own progress"
  ON public.health_goal_progress
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);
