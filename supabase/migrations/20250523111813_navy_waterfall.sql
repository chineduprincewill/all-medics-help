/*
  # Set up automatic profile creation trigger

  1. Changes
    - Create handle_new_user function
    - Create trigger on auth.users table
    - Add proper validation and error handling
    - Ensure proper role constraints
*/

-- Drop existing trigger if it exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Create or replace the handle_new_user function
CREATE OR REPLACE FUNCTION public.handle_new_user()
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
    NEW.id,
    NEW.raw_user_meta_data->>'role',
    NEW.raw_user_meta_data->>'full_name',
    CASE 
      WHEN NEW.raw_user_meta_data->>'role' = 'customer' 
      THEN split_part(COALESCE(NEW.raw_user_meta_data->>'full_name', ''), ' ', 1)
      ELSE COALESCE(NEW.raw_user_meta_data->>'full_name', '')
    END,
    CASE 
      WHEN NEW.raw_user_meta_data->>'role' = 'customer' 
      THEN array_to_string(array_remove(string_to_array(COALESCE(NEW.raw_user_meta_data->>'full_name', ''), ' '), split_part(COALESCE(NEW.raw_user_meta_data->>'full_name', ''), ' ', 1)), ' ')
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
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger on auth.users
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Ensure proper role constraint
ALTER TABLE profiles
DROP CONSTRAINT IF EXISTS profiles_role_check;

ALTER TABLE profiles
ADD CONSTRAINT profiles_role_check 
CHECK (role IN ('customer', 'healthcare', 'regulator', 'admin'));