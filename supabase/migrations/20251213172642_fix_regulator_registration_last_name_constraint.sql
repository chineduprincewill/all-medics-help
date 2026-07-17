/*
  # Fix Regulator Registration - Last Name Constraint Issue

  1. Problem
    - The handle_new_user function sets last_name to empty string ('') for non-customer roles
    - The last_name_check constraint requires: (last_name IS NULL) OR (last_name matches pattern)
    - Empty string fails the regex pattern check
    - This causes regulator and healthcare provider registration to fail

  2. Solution
    - Update handle_new_user function to set last_name to NULL instead of empty string
    - This satisfies the constraint: (last_name IS NULL) OR (pattern match)

  3. Security
    - Maintains existing security model
    - Only affects profile creation during signup
*/

-- Drop and recreate the handle_new_user function with the fix
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user CASCADE;

CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS trigger 
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  v_role text;
  v_full_name text;
  v_first_name text;
  v_last_name text;
BEGIN
  -- Get metadata
  v_role := COALESCE(NEW.raw_user_meta_data->>'role', 'customer');
  v_full_name := COALESCE(NEW.raw_user_meta_data->>'full_name', '');

  -- Process name based on role
  IF v_role = 'customer' THEN
    -- For customers, split full name into first and last
    v_first_name := split_part(v_full_name, ' ', 1);
    v_last_name := nullif(
      trim(
        array_to_string(
          array_remove(
            string_to_array(v_full_name, ' '),
            split_part(v_full_name, ' ', 1)
          ),
          ' '
        )
      ),
      ''
    );
  ELSE
    -- For healthcare and regulator, use full name as first_name
    v_first_name := v_full_name;
    -- Set last_name to NULL (not empty string) to satisfy constraint
    v_last_name := NULL;
  END IF;

  -- Insert profile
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
  ) VALUES (
    NEW.id,
    v_role,
    v_full_name,
    v_first_name,
    v_last_name,
    false,
    'active',
    'pending',
    COALESCE((NEW.raw_user_meta_data->>'terms_accepted')::boolean, false),
    CASE 
      WHEN COALESCE((NEW.raw_user_meta_data->>'terms_accepted')::boolean, false) = true 
      THEN now()
      ELSE NULL
    END
  );

  RETURN NEW;
EXCEPTION
  WHEN unique_violation THEN
    -- Profile already exists, ignore
    RETURN NEW;
  WHEN OTHERS THEN
    -- Log error and re-raise
    RAISE NOTICE 'Error in handle_new_user: %, %', SQLERRM, SQLSTATE;
    RAISE;
END;
$$;

-- Recreate trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();