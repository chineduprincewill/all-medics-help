/*
  # Create Phone Numbers and Emergency Contacts Tables

  1. New Tables
    - `phone_numbers` - Multiple phone numbers per profile
      - `id` (uuid, primary key)
      - `profile_id` (uuid, foreign key to profiles)
      - `phone_number` (text, not null) - Phone number
      - `type` (text, not null) - Phone type (mobile, home, work, fax)
      - `is_primary` (boolean) - Whether this is the primary phone
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `emergency_contacts` - Emergency contact information
      - `id` (uuid, primary key)
      - `profile_id` (uuid, foreign key to profiles)
      - `name` (text, not null) - Contact name
      - `relationship` (text, not null) - Relationship to user
      - `phone_number` (text, not null) - Contact phone
      - `email` (text) - Contact email
      - `address` (text) - Contact address
      - `is_primary` (boolean) - Whether this is the primary emergency contact
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Add policies for users to manage their own data
    - Add policies for healthcare providers to view patient data
    
  3. Indexes
    - Add indexes for profile_id lookups
*/

-- Create phone_numbers table
CREATE TABLE IF NOT EXISTS phone_numbers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  phone_number text NOT NULL,
  type text NOT NULL DEFAULT 'mobile',
  is_primary boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT phone_numbers_type_check CHECK (
    type IN ('mobile', 'home', 'work', 'fax')
  )
);

ALTER TABLE phone_numbers ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_phone_numbers_profile_id 
  ON phone_numbers(profile_id);

CREATE POLICY "Users can view their own phone numbers"
  ON phone_numbers FOR SELECT
  TO authenticated
  USING (profile_id = auth.uid());

CREATE POLICY "Users can insert their own phone numbers"
  ON phone_numbers FOR INSERT
  TO authenticated
  WITH CHECK (profile_id = auth.uid());

CREATE POLICY "Users can update their own phone numbers"
  ON phone_numbers FOR UPDATE
  TO authenticated
  USING (profile_id = auth.uid())
  WITH CHECK (profile_id = auth.uid());

CREATE POLICY "Users can delete their own phone numbers"
  ON phone_numbers FOR DELETE
  TO authenticated
  USING (profile_id = auth.uid());

-- Create emergency_contacts table
CREATE TABLE IF NOT EXISTS emergency_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  name text NOT NULL,
  relationship text NOT NULL,
  phone_number text NOT NULL,
  email text,
  address text,
  is_primary boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE emergency_contacts ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_emergency_contacts_profile_id 
  ON emergency_contacts(profile_id);

CREATE POLICY "Users can view their own emergency contacts"
  ON emergency_contacts FOR SELECT
  TO authenticated
  USING (profile_id = auth.uid());

CREATE POLICY "Users can insert their own emergency contacts"
  ON emergency_contacts FOR INSERT
  TO authenticated
  WITH CHECK (profile_id = auth.uid());

CREATE POLICY "Users can update their own emergency contacts"
  ON emergency_contacts FOR UPDATE
  TO authenticated
  USING (profile_id = auth.uid())
  WITH CHECK (profile_id = auth.uid());

CREATE POLICY "Users can delete their own emergency contacts"
  ON emergency_contacts FOR DELETE
  TO authenticated
  USING (profile_id = auth.uid());

CREATE POLICY "Healthcare providers can view patient emergency contacts"
  ON emergency_contacts FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role = 'healthcare'
    )
  );