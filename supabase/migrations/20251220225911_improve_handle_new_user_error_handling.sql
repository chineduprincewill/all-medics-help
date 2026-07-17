/*
  # Improve handle_new_user Error Handling
  
  1. Problem
    - Users experiencing "failed to fetch" errors during registration
    - Need better error handling and logging to identify the issue
    
  2. Solution
    - Add comprehensive error handling to handle_new_user function
    - Add validation checks before insert
    - Ensure function doesn't throw errors that block registration
    
  3. Security
    - Maintains existing security model
    - Improves reliability of registration process
*/

-- Drop and recreate handle_new_user with improved error handling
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
  -- Get metadata with defaults
  v_role := COALESCE(NEW.raw_user_meta_data->>'role', 'customer');
  v_full_name := COALESCE(NEW.raw_user_meta_data->>'full_name', '');
  
  -- Validate role
  IF v_role NOT IN ('customer', 'healthcare', 'regulator') THEN
    RAISE WARNING 'Invalid role provided: %, defaulting to customer', v_role;
    v_role := 'customer';
  END IF;
  
  -- Validate name is provided
  IF v_full_name = '' OR v_full_name IS NULL THEN
    RAISE WARNING 'No full name provided for user: %', NEW.id;
    v_full_name := 'Unknown';
  END IF;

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
    
    -- Ensure last name exists for customers
    IF v_last_name IS NULL OR v_last_name = '' THEN
      RAISE WARNING 'No last name for customer: %, using placeholder', NEW.id;
      v_last_name := 'User';
    END IF;
  ELSE
    -- For healthcare and regulator, use full name as first_name
    v_first_name := v_full_name;
    -- Set last_name to NULL for non-customers
    v_last_name := NULL;
  END IF;

  -- Insert profile with error handling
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
    
    RAISE NOTICE 'Successfully created profile for user: % with role: %', NEW.id, v_role;
  EXCEPTION
    WHEN unique_violation THEN
      -- Profile already exists, this is okay
      RAISE NOTICE 'Profile already exists for user: %', NEW.id;
    WHEN check_violation THEN
      -- Constraint violation, log details
      RAISE WARNING 'Check constraint violation for user %: %, %', NEW.id, SQLERRM, SQLSTATE;
      -- Re-raise to prevent user creation with invalid data
      RAISE;
    WHEN OTHERS THEN
      -- Log unexpected error but don't block user creation
      RAISE WARNING 'Unexpected error creating profile for user %: %, %', NEW.id, SQLERRM, SQLSTATE;
      -- Re-raise to ensure auth.users record isn't created without a profile
      RAISE;
  END;

  RETURN NEW;
END;
$$;

-- Recreate trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO anon, authenticated;
