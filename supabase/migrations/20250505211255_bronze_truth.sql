-- Drop existing policies to start fresh
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON profiles;
DROP POLICY IF EXISTS "Enable update for users based on user_id" ON profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can view related healthcare profiles" ON profiles;

-- Create simplified policies
CREATE POLICY "Enable insert for authenticated users only" 
ON profiles FOR INSERT 
TO authenticated 
WITH CHECK (auth.uid() = id);

CREATE POLICY "Enable select for users based on user_id" 
ON profiles FOR SELECT 
TO authenticated 
USING (
  auth.uid() = id OR 
  EXISTS (
    SELECT 1 FROM appointments 
    WHERE (provider_id = profiles.id AND patient_id = auth.uid()) OR 
          (patient_id = profiles.id AND provider_id = auth.uid())
  )
);

CREATE POLICY "Enable update for users based on user_id" 
ON profiles FOR UPDATE 
TO authenticated 
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- Modify name constraints to allow spaces
ALTER TABLE profiles
DROP CONSTRAINT IF EXISTS first_name_check,
DROP CONSTRAINT IF EXISTS last_name_check;

ALTER TABLE profiles
ADD CONSTRAINT first_name_check CHECK (first_name ~ '^[A-Za-z\-\s]+$'),
ADD CONSTRAINT last_name_check CHECK (last_name ~ '^[A-Za-z\-\s]+$');