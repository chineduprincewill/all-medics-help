-- Drop existing trigger and function
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user CASCADE;

-- Create or replace the handle_new_user function with improved error handling
CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS trigger 
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  -- Wrap in exception block to prevent transaction abort
  BEGIN
    -- Check if profile already exists
    IF EXISTS (
      SELECT 1 FROM public.profiles WHERE id = NEW.id
    ) THEN
      RETURN NEW;
    END IF;

    -- Insert profile with safe handling of metadata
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
      COALESCE(NEW.raw_user_meta_data->>'role', 'customer'),
      COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
      CASE 
        WHEN COALESCE(NEW.raw_user_meta_data->>'role', 'customer') = 'customer' 
        THEN split_part(COALESCE(NEW.raw_user_meta_data->>'full_name', ''), ' ', 1)
        ELSE COALESCE(NEW.raw_user_meta_data->>'full_name', '')
      END,
      CASE 
        WHEN COALESCE(NEW.raw_user_meta_data->>'role', 'customer') = 'customer' 
        THEN nullif(
          trim(
            array_to_string(
              array_remove(
                string_to_array(COALESCE(NEW.raw_user_meta_data->>'full_name', ''), ' '),
                split_part(COALESCE(NEW.raw_user_meta_data->>'full_name', ''), ' ', 1)
              ),
              ' '
            )
          ),
          ''
        )
        ELSE ''
      END,
      false,
      'active',
      'pending',
      COALESCE((NEW.raw_user_meta_data->>'terms_accepted')::boolean, false),
      CASE 
        WHEN COALESCE((NEW.raw_user_meta_data->>'terms_accepted')::boolean, false) = true 
        THEN now()
        ELSE null 
      END
    );

    RETURN NEW;
  EXCEPTION 
    WHEN others THEN
      -- Log error but don't abort transaction
      RAISE WARNING 'Error in handle_new_user: %', SQLERRM;
      RETURN NEW;
  END;
END;
$$;

-- Recreate trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Update RLS policies to use subqueries for better transaction handling
DROP POLICY IF EXISTS "profiles_select_policy" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_policy" ON public.profiles;

CREATE POLICY "profiles_select_policy"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    id = (SELECT auth.uid()) OR 
    id IN (
      SELECT provider_id FROM appointments WHERE patient_id = (SELECT auth.uid())
      UNION
      SELECT patient_id FROM appointments WHERE provider_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "profiles_update_policy"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (id = (SELECT auth.uid()))
  WITH CHECK (id = (SELECT auth.uid()));