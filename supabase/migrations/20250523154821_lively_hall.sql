/*
  # Clean up profiles table logic and constraints

  1. Changes
    - Consolidate all profile-related constraints
    - Fix check constraints
    - Clean up insert trigger logic
    - Use explicit public schema references
*/

-- Drop existing constraints
ALTER TABLE public.profiles
DROP CONSTRAINT IF EXISTS profiles_role_check,
DROP CONSTRAINT IF EXISTS last_name_check,
DROP CONSTRAINT IF EXISTS first_name_check,
DROP CONSTRAINT IF EXISTS first_name_length,
DROP CONSTRAINT IF EXISTS last_name_length;

-- Add consolidated constraints
ALTER TABLE public.profiles
ADD CONSTRAINT profiles_role_check 
  CHECK (role IN ('customer', 'healthcare', 'regulator', 'admin')),
ADD CONSTRAINT last_name_check
  CHECK (
    role != 'customer' OR 
    (last_name IS NOT NULL AND char_length(trim(last_name)) > 1 AND last_name ~ '^[A-Za-z\-\s]+$')
  ),
ADD CONSTRAINT first_name_check 
  CHECK (first_name ~ '^[A-Za-z\-\s]+$'),
ADD CONSTRAINT first_name_length 
  CHECK (length(first_name) <= 50),
ADD CONSTRAINT last_name_length 
  CHECK (length(last_name) <= 50);

-- Drop and recreate the handle_new_user function
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  -- Check if profile already exists
  IF EXISTS (
    SELECT 1 FROM public.profiles WHERE id = NEW.id
  ) THEN
    RETURN NEW;
  END IF;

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
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'role', 'customer'),
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    CASE 
      WHEN NEW.raw_user_meta_data->>'role' = 'customer' 
      THEN split_part(COALESCE(NEW.raw_user_meta_data->>'full_name', ''), ' ', 1)
      ELSE COALESCE(NEW.raw_user_meta_data->>'full_name', '')
    END,
    CASE 
      WHEN NEW.raw_user_meta_data->>'role' = 'customer' 
      THEN nullif(trim(array_to_string(array_remove(string_to_array(COALESCE(NEW.raw_user_meta_data->>'full_name', ''), ' '), split_part(COALESCE(NEW.raw_user_meta_data->>'full_name', ''), ' ', 1)), ' ')), '')
      ELSE ''
    END,
    false,
    'active',
    'pending',
    COALESCE((NEW.raw_user_meta_data->>'terms_accepted')::boolean, false),
    CASE 
      WHEN (NEW.raw_user_meta_data->>'terms_accepted')::boolean = true 
      THEN now()
      ELSE null
    END
  );
  RETURN NEW;
EXCEPTION
  WHEN unique_violation THEN
    -- Handle concurrent inserts gracefully
    RETURN NEW;
  WHEN check_violation THEN
    RAISE EXCEPTION 'Invalid profile data: %', SQLERRM;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Ensure indexes exist
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_last_name 
  ON public.profiles(last_name) 
  WHERE role = 'customer';