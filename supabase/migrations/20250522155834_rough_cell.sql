-- Drop existing policies and triggers
DROP POLICY IF EXISTS "Allow self insert" ON profiles;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON profiles;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Add role validation check
ALTER TABLE profiles
DROP CONSTRAINT IF EXISTS profiles_role_check;

ALTER TABLE profiles
ADD CONSTRAINT profiles_role_check 
CHECK (role IN ('customer', 'healthcare', 'regulator', 'admin'));

-- Create new insert policy with role validation
CREATE POLICY "Allow self insert"
ON profiles
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = id AND
  role IN ('customer', 'healthcare', 'regulator')
);

-- Create index for role-based queries
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);