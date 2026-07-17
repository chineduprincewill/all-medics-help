/*
  # Fix Terms Acceptance Fields

  1. Changes
    - Ensure terms_accepted and terms_accepted_at columns exist
    - Add proper constraints and defaults
    - Update handle_new_user function to properly set terms fields
    - Add index for terms_accepted field

  2. Security
    - Maintain existing RLS policies
*/

-- Ensure terms columns exist with proper types
ALTER TABLE profiles
ALTER COLUMN terms_accepted SET DEFAULT false,
ALTER COLUMN terms_accepted SET NOT NULL,
ALTER COLUMN terms_accepted_at TYPE timestamptz;

-- Create index for terms_accepted if it doesn't exist
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes 
    WHERE schemaname = 'public' 
    AND tablename = 'profiles' 
    AND indexname = 'idx_profiles_terms_accepted'
  ) THEN
    CREATE INDEX idx_profiles_terms_accepted ON profiles(terms_accepted);
  END IF;
END $$;

-- Update handle_new_user function to properly handle terms fields
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (
    id,
    role,
    full_name,
    first_name,
    last_name,
    email_verified,
    account_status,
    verification_status,
    terms_accepted,
    terms_accepted_at
  )
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'role', 'customer'),
    COALESCE(new.raw_user_meta_data->>'full_name', ''),
    CASE 
      WHEN new.raw_user_meta_data->>'role' = 'customer' 
      THEN split_part(COALESCE(new.raw_user_meta_data->>'full_name', ''), ' ', 1)
      ELSE COALESCE(new.raw_user_meta_data->>'full_name', '')
    END,
    CASE 
      WHEN new.raw_user_meta_data->>'role' = 'customer' 
      THEN array_to_string(array_remove(string_to_array(COALESCE(new.raw_user_meta_data->>'full_name', ''), ' '), split_part(COALESCE(new.raw_user_meta_data->>'full_name', ''), ' ', 1)), ' ')
      ELSE ''
    END,
    false,
    'active',
    'pending',
    COALESCE((new.raw_user_meta_data->>'terms_accepted')::boolean, false),
    CASE 
      WHEN (new.raw_user_meta_data->>'terms_accepted')::boolean = true 
      THEN COALESCE(
        (new.raw_user_meta_data->>'terms_accepted_at')::timestamptz,
        now()
      )
      ELSE null
    END
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;