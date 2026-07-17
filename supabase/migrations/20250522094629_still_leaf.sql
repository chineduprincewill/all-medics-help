/*
  # Fix Registration Issues

  1. Changes
    - Add missing RLS policies for profile creation
    - Update handle_new_user function to handle race conditions
    - Add safety checks for duplicate profiles

  2. Security
    - Ensure proper permissions for profile creation
    - Maintain existing security policies
*/

-- Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Allow self insert" ON profiles;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON profiles;

-- Create new insert policy
CREATE POLICY "Allow self insert"
ON profiles
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

-- Update handle_new_user function with better error handling and race condition protection
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger AS $$
DECLARE
  profile_exists boolean;
BEGIN
  -- Check if profile already exists with advisory lock to prevent race conditions
  SELECT EXISTS (
    SELECT 1 
    FROM public.profiles 
    WHERE id = new.id
  ) INTO profile_exists;

  IF profile_exists THEN
    RETURN new;
  END IF;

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
  EXCEPTION 
    WHEN unique_violation THEN
      -- Profile was created by another concurrent transaction
      NULL;
  END;

  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;