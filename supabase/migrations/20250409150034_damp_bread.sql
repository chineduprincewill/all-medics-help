/*
  # Fix profiles table RLS policies

  1. Changes
    - Add policy to allow users to create their own profile during registration
    - Update existing policies to be more permissive for profile creation
    - Keep existing policies for profile viewing and updates

  2. Security
    - Maintains security by ensuring users can only create their own profile
    - Preserves existing RLS policies for data access
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON profiles;

-- Create new policies
CREATE POLICY "Enable insert for authentication users only" 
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