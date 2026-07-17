/*
  # Fix login stats trigger

  1. Changes
    - Update the update_login_stats function to use NEW.user_id instead of auth.uid()
    - Add better error handling to prevent login failures
    - Make the function security definer with proper search path
  
  2. Notes
    - This fixes the "Database error granting user" issue during login
    - The trigger now uses the user_id from the session record directly
*/

-- Drop and recreate the function with proper error handling
DROP FUNCTION IF EXISTS update_login_stats() CASCADE;

CREATE OR REPLACE FUNCTION update_login_stats()
RETURNS trigger
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  -- Use NEW.user_id from the session record instead of auth.uid()
  UPDATE public.profiles
  SET 
    last_login = now(),
    login_count = COALESCE(login_count, 0) + 1
  WHERE id = NEW.user_id;
  
  -- Don't fail the login if the update fails
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log the error but don't block the login
    RAISE WARNING 'Failed to update login stats for user %: %', NEW.user_id, SQLERRM;
    RETURN NEW;
END;
$$;

-- Recreate the trigger
DROP TRIGGER IF EXISTS on_auth_user_login ON auth.sessions;

CREATE TRIGGER on_auth_user_login
  AFTER INSERT ON auth.sessions
  FOR EACH ROW
  EXECUTE FUNCTION update_login_stats();
