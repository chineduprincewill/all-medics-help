/*
  # Update Name Length Constraints

  1. Changes
    - Increase maximum length for first_name, last_name, and full_name to 250 characters
    - Update existing constraints
    - Maintain existing validation patterns
*/

-- Drop existing name-related constraints
ALTER TABLE public.profiles
DROP CONSTRAINT IF EXISTS first_name_check,
DROP CONSTRAINT IF EXISTS first_name_length,
DROP CONSTRAINT IF EXISTS last_name_check,
DROP CONSTRAINT IF EXISTS last_name_length;

-- Add updated constraints with new length limits
ALTER TABLE public.profiles
ADD CONSTRAINT first_name_check 
  CHECK (first_name ~ '^[A-Za-z\-\s]+$'),
ADD CONSTRAINT first_name_length 
  CHECK (length(first_name) <= 250),
ADD CONSTRAINT last_name_check 
  CHECK (
    role != 'customer' OR 
    (last_name IS NOT NULL AND char_length(trim(last_name)) > 1 AND last_name ~ '^[A-Za-z\-\s]+$')
  ),
ADD CONSTRAINT last_name_length 
  CHECK (length(last_name) <= 250);

-- Add constraint for full_name length
ALTER TABLE public.profiles
ADD CONSTRAINT full_name_length
  CHECK (length(full_name) <= 250);

-- Ensure indexes exist
CREATE INDEX IF NOT EXISTS idx_profiles_first_name ON public.profiles(first_name);
CREATE INDEX IF NOT EXISTS idx_profiles_last_name ON public.profiles(last_name) WHERE role = 'customer';