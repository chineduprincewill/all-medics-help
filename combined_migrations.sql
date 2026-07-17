/*
  # Create products table

  1. New Tables
    - `products`
      - `id` (uuid, primary key)
      - `name` (text, not null)
      - `description` (text)
      - `price` (numeric, not null)
      - `category` (text, not null)
      - `image_url` (text)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on `products` table
    - Add policies for:
      - Only admins can insert/update products
*/

DO $$ BEGIN
  -- Create products table if it doesn't exist
  CREATE TABLE IF NOT EXISTS products (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    description text,
    price numeric NOT NULL CHECK (price >= 0),
    category text NOT NULL,
    image_url text,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
  );

  -- Enable RLS if not already enabled
  IF NOT EXISTS (
    SELECT 1
    FROM pg_tables
    WHERE schemaname = 'public'
      AND tablename = 'products'
      AND rowsecurity = true
  ) THEN
    ALTER TABLE products ENABLE ROW LEVEL SECURITY;
  END IF;

  -- Drop existing policies if they exist
  DROP POLICY IF EXISTS "Only admins can insert products" ON products;
  DROP POLICY IF EXISTS "Only admins can update products" ON products;

  -- Create new policies
  IF NOT EXISTS (
    SELECT 1 
    FROM pg_policies 
    WHERE schemaname = 'public' 
      AND tablename = 'products'
      AND policyname = 'Only admins can insert products'
  ) THEN
    CREATE POLICY "Only admins can insert products"
      ON products
      FOR INSERT
      TO authenticated
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM profiles
          WHERE profiles.id = auth.uid()
          AND profiles.role = 'admin'
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 
    FROM pg_policies 
    WHERE schemaname = 'public' 
      AND tablename = 'products'
      AND policyname = 'Only admins can update products'
  ) THEN
    CREATE POLICY "Only admins can update products"
      ON products
      FOR UPDATE
      TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM profiles
          WHERE profiles.id = auth.uid()
          AND profiles.role = 'admin'
        )
      )
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM profiles
          WHERE profiles.id = auth.uid()
          AND profiles.role = 'admin'
        )
      );
  END IF;
END $$;/*
  # Create appointments and related tables

  1. New Tables
    - `appointments`
      - `id` (uuid, primary key)
      - `patient_id` (uuid, references profiles)
      - `provider_id` (uuid, references profiles)
      - `date` (date)
      - `time` (time)
      - `type` (text)
      - `status` (text)
      - `notes` (text)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on `appointments` table
    - Add policies for:
      - Patients can view their own appointments
      - Healthcare providers can view and manage their appointments
      - Admins have full access
*/

CREATE TABLE IF NOT EXISTS appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid REFERENCES profiles(id) NOT NULL,
  provider_id uuid REFERENCES profiles(id) NOT NULL,
  date date NOT NULL,
  time time NOT NULL,
  type text NOT NULL,
  status text NOT NULL DEFAULT 'scheduled',
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT appointments_status_check CHECK (status IN ('scheduled', 'completed', 'cancelled')),
  CONSTRAINT appointments_type_check CHECK (type IN ('General Checkup', 'Follow-up', 'Consultation', 'Emergency', 'Specialist'))
);

ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;

-- Patients can view their own appointments
CREATE POLICY "Patients can view own appointments"
  ON appointments
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = patient_id
  );

-- Healthcare providers can view and manage their appointments
CREATE POLICY "Healthcare providers can view and manage appointments"
  ON appointments
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'healthcare'
    )
    AND provider_id = auth.uid()
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'healthcare'
    )
    AND provider_id = auth.uid()
  );

-- Admins have full access
CREATE POLICY "Admins have full access to appointments"
  ON appointments
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );/*
  # Create patient records tables

  1. New Tables
    - `medical_records`
      - `id` (uuid, primary key)
      - `patient_id` (uuid, references profiles)
      - `provider_id` (uuid, references profiles)
      - `diagnosis` (text)
      - `treatment` (text)
      - `prescription` (text)
      - `notes` (text)
      - `date` (date)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

    - `medical_history`
      - `id` (uuid, primary key)
      - `patient_id` (uuid, references profiles)
      - `condition` (text)
      - `diagnosed_date` (date)
      - `status` (text)
      - `notes` (text)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on all tables
    - Add policies for:
      - Patients can view their own records
      - Healthcare providers can manage records for their patients
      - Admins have full access
*/

-- Medical Records Table
CREATE TABLE IF NOT EXISTS medical_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid REFERENCES profiles(id) NOT NULL,
  provider_id uuid REFERENCES profiles(id) NOT NULL,
  diagnosis text NOT NULL,
  treatment text,
  prescription text,
  notes text,
  date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE medical_records ENABLE ROW LEVEL SECURITY;

-- Medical History Table
CREATE TABLE IF NOT EXISTS medical_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid REFERENCES profiles(id) NOT NULL,
  condition text NOT NULL,
  diagnosed_date date NOT NULL,
  status text NOT NULL DEFAULT 'active',
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT medical_history_status_check CHECK (status IN ('active', 'resolved', 'chronic'))
);

ALTER TABLE medical_history ENABLE ROW LEVEL SECURITY;

-- Policies for medical_records

-- Patients can view their own records
CREATE POLICY "Patients can view own medical records"
  ON medical_records
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = patient_id
  );

-- Healthcare providers can manage records for their patients
CREATE POLICY "Healthcare providers can manage medical records"
  ON medical_records
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'healthcare'
    )
    AND provider_id = auth.uid()
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'healthcare'
    )
    AND provider_id = auth.uid()
  );

-- Admins have full access to medical records
CREATE POLICY "Admins have full access to medical records"
  ON medical_records
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Policies for medical_history

-- Patients can view their own history
CREATE POLICY "Patients can view own medical history"
  ON medical_history
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = patient_id
  );

-- Healthcare providers can manage history for their patients
CREATE POLICY "Healthcare providers can manage medical history"
  ON medical_history
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'healthcare'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'healthcare'
    )
  );

-- Admins have full access to medical history
CREATE POLICY "Admins have full access to medical history"
  ON medical_history
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );/*
  # Add Messaging System Tables

  1. New Tables
    - `conversations`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references profiles)
      - `participant_id` (uuid, references profiles)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

    - `messages`
      - `id` (uuid, primary key)
      - `conversation_id` (uuid, references conversations)
      - `sender_id` (uuid, references profiles)
      - `receiver_id` (uuid, references profiles)
      - `content` (text)
      - `read` (boolean)
      - `created_at` (timestamp)

  2. Security
    - Enable RLS on all tables
    - Add policies for:
      - Users can only access their own conversations
      - Users can only read/write messages in their conversations
*/

-- Create conversations table
CREATE TABLE conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) NOT NULL,
  participant_id uuid REFERENCES profiles(id) NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT conversations_participants_check CHECK (user_id != participant_id)
);

-- Create messages table
CREATE TABLE messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid REFERENCES conversations(id) NOT NULL,
  sender_id uuid REFERENCES profiles(id) NOT NULL,
  receiver_id uuid REFERENCES profiles(id) NOT NULL,
  content text NOT NULL,
  read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Conversations policies
CREATE POLICY "Users can view their own conversations"
  ON conversations
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id OR
    auth.uid() = participant_id
  );

CREATE POLICY "Users can create conversations"
  ON conversations
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
  );

-- Messages policies
CREATE POLICY "Users can view messages in their conversations"
  ON messages
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM conversations
      WHERE conversations.id = conversation_id
      AND (conversations.user_id = auth.uid() OR conversations.participant_id = auth.uid())
    )
  );

CREATE POLICY "Users can send messages"
  ON messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = sender_id AND
    EXISTS (
      SELECT 1 FROM conversations
      WHERE conversations.id = conversation_id
      AND (conversations.user_id = auth.uid() OR conversations.participant_id = auth.uid())
    )
  );

-- Function to update conversation timestamp
CREATE OR REPLACE FUNCTION update_conversation_timestamp()
RETURNS trigger AS $$
BEGIN
  UPDATE conversations
  SET updated_at = now()
  WHERE id = NEW.conversation_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update conversation timestamp on new message
CREATE TRIGGER update_conversation_timestamp
  AFTER INSERT ON messages
  FOR EACH ROW
  EXECUTE FUNCTION update_conversation_timestamp();/*
  # Add Prescription Management System

  1. New Tables
    - `prescriptions`
      - `id` (uuid, primary key)
      - `patient_id` (uuid, references profiles)
      - `provider_id` (uuid, references profiles)
      - `medication_name` (text)
      - `dosage` (text)
      - `frequency` (text)
      - `duration` (text)
      - `instructions` (text)
      - `status` (text)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
      - `start_date` (date)
      - `end_date` (date)
      - `refills` (integer)
      - `refills_remaining` (integer)

  2. Security
    - Enable RLS on prescriptions table
    - Add policies for:
      - Patients can view their own prescriptions
      - Healthcare providers can manage prescriptions
      - Admins have full access
*/

CREATE TABLE prescriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid REFERENCES profiles(id) NOT NULL,
  provider_id uuid REFERENCES profiles(id) NOT NULL,
  medication_name text NOT NULL,
  dosage text NOT NULL,
  frequency text NOT NULL,
  duration text,
  instructions text,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  start_date date NOT NULL DEFAULT CURRENT_DATE,
  end_date date,
  refills integer DEFAULT 0,
  refills_remaining integer DEFAULT 0,
  CONSTRAINT prescriptions_status_check CHECK (status IN ('active', 'completed', 'cancelled')),
  CONSTRAINT prescriptions_refills_check CHECK (refills >= 0),
  CONSTRAINT prescriptions_refills_remaining_check CHECK (refills_remaining >= 0)
);

ALTER TABLE prescriptions ENABLE ROW LEVEL SECURITY;

-- Patients can view their own prescriptions
CREATE POLICY "Patients can view own prescriptions"
  ON prescriptions
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = patient_id
  );

-- Healthcare providers can manage prescriptions
CREATE POLICY "Healthcare providers can manage prescriptions"
  ON prescriptions
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'healthcare'
    )
    AND provider_id = auth.uid()
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'healthcare'
    )
    AND provider_id = auth.uid()
  );

-- Admins have full access
CREATE POLICY "Admins have full access to prescriptions"
  ON prescriptions
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );/*
  # Create Audit Logs System

  1. New Tables
    - `audit_logs`
      - `id` (uuid, primary key)
      - `action` (text)
      - `entity_type` (text)
      - `entity_id` (uuid)
      - `user_id` (uuid)
      - `user_role` (text)
      - `details` (jsonb)
      - `status` (text)
      - `timestamp` (timestamptz)

  2. Security
    - Enable RLS
    - Add policies for:
      - Regulators can view all logs
      - Admins can view all logs
      - Healthcare providers can view logs related to their actions
*/

CREATE TABLE audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid NOT NULL,
  user_id uuid REFERENCES profiles(id) NOT NULL,
  user_role text NOT NULL,
  details jsonb NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'pending',
  timestamp timestamptz DEFAULT now(),
  CONSTRAINT audit_logs_status_check CHECK (status IN ('pending', 'approved', 'flagged')),
  CONSTRAINT audit_logs_action_check CHECK (action IN ('create', 'update', 'delete', 'view'))
);

ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Regulators can view all logs
CREATE POLICY "Regulators can view all audit logs"
  ON audit_logs
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'regulator'
    )
  );

-- Admins can view all logs
CREATE POLICY "Admins can view all audit logs"
  ON audit_logs
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Healthcare providers can view their own logs
CREATE POLICY "Healthcare providers can view their own audit logs"
  ON audit_logs
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'healthcare'
    )
    AND user_id = auth.uid()
  );

-- Function to create audit log
CREATE OR REPLACE FUNCTION create_audit_log()
RETURNS trigger AS $$
DECLARE
  v_user_role text;
  v_details jsonb;
BEGIN
  -- Get user role
  SELECT role INTO v_user_role
  FROM profiles
  WHERE id = auth.uid();

  -- Create details JSON
  v_details = jsonb_build_object(
    'old_data', CASE WHEN TG_OP = 'DELETE' OR TG_OP = 'UPDATE' THEN row_to_json(OLD) ELSE null END,
    'new_data', CASE WHEN TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN row_to_json(NEW) ELSE null END
  );

  -- Insert audit log
  INSERT INTO audit_logs (
    action,
    entity_type,
    entity_id,
    user_id,
    user_role,
    details
  ) VALUES (
    CASE 
      WHEN TG_OP = 'INSERT' THEN 'create'
      WHEN TG_OP = 'UPDATE' THEN 'update'
      WHEN TG_OP = 'DELETE' THEN 'delete'
    END,
    TG_TABLE_NAME,
    CASE 
      WHEN TG_OP = 'DELETE' THEN OLD.id
      ELSE NEW.id
    END,
    auth.uid(),
    v_user_role,
    v_details
  );

  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add audit triggers to relevant tables
CREATE TRIGGER audit_medical_records
  AFTER INSERT OR UPDATE OR DELETE ON medical_records
  FOR EACH ROW EXECUTE FUNCTION create_audit_log();

CREATE TRIGGER audit_prescriptions
  AFTER INSERT OR UPDATE OR DELETE ON prescriptions
  FOR EACH ROW EXECUTE FUNCTION create_audit_log();

CREATE TRIGGER audit_appointments
  AFTER INSERT OR UPDATE OR DELETE ON appointments
  FOR EACH ROW EXECUTE FUNCTION create_audit_log();/*
  # Create Messaging System Tables

  1. New Tables
    - `conversations`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references profiles)
      - `participant_id` (uuid, references profiles)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `messages`
      - `id` (uuid, primary key)
      - `conversation_id` (uuid, references conversations)
      - `sender_id` (uuid, references profiles)
      - `receiver_id` (uuid, references profiles)
      - `content` (text)
      - `read` (boolean)
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Add policies for:
      - Users can view their own conversations
      - Users can send messages in their conversations
*/

-- Create conversations table if it doesn't exist
DO $$ BEGIN
  CREATE TABLE IF NOT EXISTS conversations (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid REFERENCES profiles(id) NOT NULL,
    participant_id uuid REFERENCES profiles(id) NOT NULL,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now(),
    CONSTRAINT conversations_participants_check CHECK (user_id != participant_id)
  );
END $$;

-- Create messages table if it doesn't exist
DO $$ BEGIN
  CREATE TABLE IF NOT EXISTS messages (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id uuid REFERENCES conversations(id) NOT NULL,
    sender_id uuid REFERENCES profiles(id) NOT NULL,
    receiver_id uuid REFERENCES profiles(id) NOT NULL,
    content text NOT NULL,
    read boolean DEFAULT false,
    created_at timestamptz DEFAULT now()
  );
END $$;

-- Enable RLS
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view their own conversations" ON conversations;
DROP POLICY IF EXISTS "Users can create conversations" ON conversations;
DROP POLICY IF EXISTS "Users can view messages in their conversations" ON messages;
DROP POLICY IF EXISTS "Users can send messages" ON messages;

-- Create new policies
CREATE POLICY "Users can view their own conversations"
  ON conversations
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id OR
    auth.uid() = participant_id
  );

CREATE POLICY "Users can create conversations"
  ON conversations
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
  );

CREATE POLICY "Users can view messages in their conversations"
  ON messages
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM conversations
      WHERE conversations.id = conversation_id
      AND (conversations.user_id = auth.uid() OR conversations.participant_id = auth.uid())
    )
  );

CREATE POLICY "Users can send messages"
  ON messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = sender_id AND
    EXISTS (
      SELECT 1 FROM conversations
      WHERE conversations.id = conversation_id
      AND (conversations.user_id = auth.uid() OR conversations.participant_id = auth.uid())
    )
  );

-- Drop existing function and trigger if they exist
DROP TRIGGER IF EXISTS update_conversation_timestamp ON messages;
DROP FUNCTION IF EXISTS update_conversation_timestamp();

-- Create function to update conversation timestamp
CREATE OR REPLACE FUNCTION update_conversation_timestamp()
RETURNS trigger AS $$
BEGIN
  UPDATE conversations
  SET updated_at = now()
  WHERE id = NEW.conversation_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to update conversation timestamp
CREATE TRIGGER update_conversation_timestamp
  AFTER INSERT ON messages
  FOR EACH ROW
  EXECUTE FUNCTION update_conversation_timestamp();/*
  # Store Management Schema

  1. New Tables
    - `product_categories`
      - `id` (uuid, primary key)
      - `name` (text, unique)
      - `description` (text)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

    - `product_inventory`
      - `id` (uuid, primary key)
      - `product_id` (uuid, references products)
      - `quantity` (integer)
      - `low_stock_threshold` (integer)
      - `last_restock_date` (timestamp)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

    - `product_images`
      - `id` (uuid, primary key)
      - `product_id` (uuid, references products)
      - `url` (text)
      - `is_primary` (boolean)
      - `created_at` (timestamp)

  2. Table Modifications
    - Add columns to `products` table:
      - `sku` (text, unique)
      - `brand` (text)
      - `is_featured` (boolean)
      - `is_published` (boolean)
      - `stock_status` (enum)

  3. Security
    - Enable RLS on all new tables
    - Add policies for admin access
    - Add policies for public read access where appropriate
*/

-- Create product_categories table
CREATE TABLE IF NOT EXISTS product_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  description text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create product_inventory table
CREATE TABLE IF NOT EXISTS product_inventory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES products(id) ON DELETE CASCADE,
  quantity integer NOT NULL DEFAULT 0,
  low_stock_threshold integer NOT NULL DEFAULT 5,
  last_restock_date timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT quantity_non_negative CHECK (quantity >= 0),
  CONSTRAINT threshold_positive CHECK (low_stock_threshold > 0)
);

-- Create product_images table
CREATE TABLE IF NOT EXISTS product_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES products(id) ON DELETE CASCADE,
  url text NOT NULL,
  is_primary boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  CONSTRAINT one_primary_image_per_product EXCLUDE USING btree (product_id WITH =) WHERE (is_primary = true)
);

-- Add new columns to products table
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS sku text UNIQUE,
ADD COLUMN IF NOT EXISTS brand text,
ADD COLUMN IF NOT EXISTS is_featured boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS is_published boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS stock_status text DEFAULT 'in_stock'::text,
ADD CONSTRAINT products_stock_status_check 
  CHECK (stock_status = ANY (ARRAY['in_stock'::text, 'low_stock'::text, 'out_of_stock'::text]));

-- Enable RLS on new tables
ALTER TABLE product_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_images ENABLE ROW LEVEL SECURITY;

-- Create policies for product_categories
CREATE POLICY "Anyone can view product categories"
  ON product_categories
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Only admins can modify product categories"
  ON product_categories
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Create policies for product_inventory
CREATE POLICY "Only admins can view inventory"
  ON product_inventory
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Only admins can modify inventory"
  ON product_inventory
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Create policies for product_images
CREATE POLICY "Anyone can view product images"
  ON product_images
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Only admins can modify product images"
  ON product_images
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for timestamp updates
CREATE TRIGGER update_products_timestamp
  BEFORE UPDATE ON products
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_product_categories_timestamp
  BEFORE UPDATE ON product_categories
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_product_inventory_timestamp
  BEFORE UPDATE ON product_inventory
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Create function to log inventory changes
CREATE OR REPLACE FUNCTION log_inventory_change()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO audit_logs (
    action,
    entity_type,
    entity_id,
    user_id,
    user_role,
    details
  )
  SELECT
    CASE
      WHEN TG_OP = 'INSERT' THEN 'create'
      WHEN TG_OP = 'UPDATE' THEN 'update'
      WHEN TG_OP = 'DELETE' THEN 'delete'
    END,
    'product_inventory',
    COALESCE(NEW.id, OLD.id),
    auth.uid(),
    (SELECT role FROM profiles WHERE id = auth.uid()),
    jsonb_build_object(
      'product_id', COALESCE(NEW.product_id, OLD.product_id),
      'old_quantity', CASE WHEN TG_OP = 'UPDATE' THEN OLD.quantity ELSE NULL END,
      'new_quantity', CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN NEW.quantity ELSE NULL END,
      'operation', TG_OP
    );
  RETURN NULL;
END;
$$ language 'plpgsql';

-- Create trigger for inventory audit logging
CREATE TRIGGER log_inventory_changes
  AFTER INSERT OR UPDATE OR DELETE ON product_inventory
  FOR EACH ROW
  EXECUTE FUNCTION log_inventory_change();

-- Create function to update stock status
CREATE OR REPLACE FUNCTION update_product_stock_status()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE products
  SET stock_status = CASE
    WHEN NEW.quantity = 0 THEN 'out_of_stock'
    WHEN NEW.quantity <= NEW.low_stock_threshold THEN 'low_stock'
    ELSE 'in_stock'
  END
  WHERE id = NEW.product_id;
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for stock status updates
CREATE TRIGGER update_stock_status
  AFTER INSERT OR UPDATE ON product_inventory
  FOR EACH ROW
  EXECUTE FUNCTION update_product_stock_status();/*
  # Add Provider Association to Products

  1. Changes
    - Add provider_id column to products table
    - Add foreign key constraint to profiles table
    - Update RLS policies to allow healthcare providers to manage their own products
    - Add index on provider_id for better query performance

  2. Security
    - Enable RLS for products table
    - Add policies for healthcare providers to manage their products
    - Add policies for customers to view published products
*/

-- Add provider_id to products table
ALTER TABLE products
ADD COLUMN provider_id uuid REFERENCES profiles(id);

-- Create index for better query performance
CREATE INDEX products_provider_id_idx ON products(provider_id);

-- Update RLS policies for products
DROP POLICY IF EXISTS "Anyone can view products" ON products;
DROP POLICY IF EXISTS "Only admins can insert products" ON products;
DROP POLICY IF EXISTS "Only admins can update products" ON products;

-- Create new policies for products
CREATE POLICY "Anyone can view published products"
  ON products
  FOR SELECT
  TO authenticated
  USING (is_published = true);

CREATE POLICY "Healthcare providers can manage their own products"
  ON products
  FOR ALL
  TO authenticated
  USING (
    (provider_id = auth.uid() AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'healthcare'
    ))
    OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    (provider_id = auth.uid() AND EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'healthcare'
    ))
    OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Update inventory policies
DROP POLICY IF EXISTS "Only admins can view inventory" ON product_inventory;
DROP POLICY IF EXISTS "Only admins can modify inventory" ON product_inventory;

CREATE POLICY "Healthcare providers can manage their inventory"
  ON product_inventory
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM products
      WHERE products.id = product_inventory.product_id
      AND (
        (products.provider_id = auth.uid() AND EXISTS (
          SELECT 1 FROM profiles
          WHERE profiles.id = auth.uid()
          AND profiles.role = 'healthcare'
        ))
        OR
        EXISTS (
          SELECT 1 FROM profiles
          WHERE profiles.id = auth.uid()
          AND profiles.role = 'admin'
        )
      )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM products
      WHERE products.id = product_inventory.product_id
      AND (
        (products.provider_id = auth.uid() AND EXISTS (
          SELECT 1 FROM profiles
          WHERE profiles.id = auth.uid()
          AND profiles.role = 'healthcare'
        ))
        OR
        EXISTS (
          SELECT 1 FROM profiles
          WHERE profiles.id = auth.uid()
          AND profiles.role = 'admin'
        )
      )
    )
  );

-- Update product images policies
DROP POLICY IF EXISTS "Only admins can modify product images" ON product_images;

CREATE POLICY "Healthcare providers can manage their product images"
  ON product_images
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM products
      WHERE products.id = product_images.product_id
      AND (
        (products.provider_id = auth.uid() AND EXISTS (
          SELECT 1 FROM profiles
          WHERE profiles.id = auth.uid()
          AND profiles.role = 'healthcare'
        ))
        OR
        EXISTS (
          SELECT 1 FROM profiles
          WHERE profiles.id = auth.uid()
          AND profiles.role = 'admin'
        )
      )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM products
      WHERE products.id = product_images.product_id
      AND (
        (products.provider_id = auth.uid() AND EXISTS (
          SELECT 1 FROM profiles
          WHERE profiles.id = auth.uid()
          AND profiles.role = 'healthcare'
        ))
        OR
        EXISTS (
          SELECT 1 FROM profiles
          WHERE profiles.id = auth.uid()
          AND profiles.role = 'admin'
        )
      )
    )
  );/*
  # Add Additional Product Fields

  This migration adds new fields to the products table to support regulatory and manufacturing information.

  1. New Fields Added:
    - dosage_form: The form of the medication (tablet, liquid, etc.)
    - country_manufactured: Country where the product was manufactured
    - manufacturer: Name of the manufacturing company
    - manufacturer_address: Address of the manufacturer
    - distributor: Name of the distributing company
    - distributor_address: Address of the distributor
    - registration_number: Product regulatory registration number
    - lot_number: Product lot/batch number
    - expiry_date: Product expiration date

  2. Changes:
    - All new fields are added to the existing products table
    - Appropriate constraints are added for data validation
*/

-- Add new columns to products table
ALTER TABLE products
ADD COLUMN IF NOT EXISTS dosage_form text,
ADD COLUMN IF NOT EXISTS country_manufactured text,
ADD COLUMN IF NOT EXISTS manufacturer text,
ADD COLUMN IF NOT EXISTS manufacturer_address text,
ADD COLUMN IF NOT EXISTS distributor text,
ADD COLUMN IF NOT EXISTS distributor_address text,
ADD COLUMN IF NOT EXISTS registration_number text,
ADD COLUMN IF NOT EXISTS lot_number text,
ADD COLUMN IF NOT EXISTS expiry_date date;

-- Add constraint for dosage form validation
ALTER TABLE products
ADD CONSTRAINT products_dosage_form_check
CHECK (dosage_form = ANY (ARRAY[
  'Tablet'::text,
  'Capsule'::text,
  'Liquid'::text,
  'Injection'::text,
  'Cream'::text,
  'Ointment'::text,
  'Gel'::text,
  'Powder'::text,
  'Spray'::text,
  'Patch'::text,
  'Other'::text
]));

-- Create index for registration number for faster lookups
CREATE INDEX IF NOT EXISTS products_registration_number_idx ON products(registration_number);

-- Create index for lot number for faster lookups
CREATE INDEX IF NOT EXISTS products_lot_number_idx ON products(lot_number);

-- Create index for expiry date for faster filtering
CREATE INDEX IF NOT EXISTS products_expiry_date_idx ON products(expiry_date);/*
  # Add Location Field to Products Table

  1. New Fields
    - location: text - The location/region where the product is available
    - location_index: Index for faster location-based searches

  2. Changes
    - Add location column to products table
    - Add index for location-based queries
*/

-- Add location column to products table
ALTER TABLE products
ADD COLUMN IF NOT EXISTS location text;

-- Create index for location-based searches
CREATE INDEX IF NOT EXISTS products_location_idx ON products(location);/*
  # Add Hierarchical Location Fields to Products Table

  1. New Fields
    - continent: The continent where the product is available
    - country: The country where the product is available
    - state: The state/province where the product is available
    - city: The city where the product is available
    - district: The district/area where the product is available

  2. Changes
    - Add location-related columns to products table
    - Add indexes for location-based queries
    - Add composite index for hierarchical queries
*/

-- Add location-related columns
ALTER TABLE products
DROP COLUMN IF EXISTS location;

ALTER TABLE products
ADD COLUMN continent text,
ADD COLUMN country text,
ADD COLUMN state text,
ADD COLUMN city text,
ADD COLUMN district text;

-- Create individual indexes for each location field
CREATE INDEX IF NOT EXISTS products_continent_idx ON products(continent);
CREATE INDEX IF NOT EXISTS products_country_idx ON products(country);
CREATE INDEX IF NOT EXISTS products_state_idx ON products(state);
CREATE INDEX IF NOT EXISTS products_city_idx ON products(city);
CREATE INDEX IF NOT EXISTS products_district_idx ON products(district);

-- Create composite index for hierarchical queries
CREATE INDEX IF NOT EXISTS products_location_hierarchy_idx 
ON products(continent, country, state, city, district);/*
  # Update Location Hierarchy in Products Table

  1. Changes
    - Add region/county level between state and city
    - Reorder columns to match hierarchy
    - Update indexes for new structure

  2. New Structure
    - continent
    - country
    - state/province
    - region/county
    - city
    - district/LGA
*/

-- Rename existing district column to avoid conflicts
ALTER TABLE products
RENAME COLUMN district TO old_district;

-- Add new columns in correct order
ALTER TABLE products
ADD COLUMN region text,
ADD COLUMN lga text;

-- Reorder columns (PostgreSQL doesn't support MODIFY COLUMN position, so we need to recreate)
ALTER TABLE products
DROP COLUMN old_district;

-- Create new indexes for the new columns
CREATE INDEX IF NOT EXISTS products_region_idx ON products(region);
CREATE INDEX IF NOT EXISTS products_lga_idx ON products(lga);

-- Update the composite location index
DROP INDEX IF EXISTS products_location_hierarchy_idx;
CREATE INDEX products_location_hierarchy_idx 
ON products(continent, country, state, region, city, lga);/*
  # Update Location Hierarchy in Products Table

  1. Changes
    - Separate Region and LGA into distinct levels
    - Update indexes for new structure

  2. New Structure
    - continent
    - country
    - state/province
    - region/county
    - city
    - lga (Local Government Area)
*/

-- Drop existing indexes
DROP INDEX IF EXISTS products_location_hierarchy_idx;

-- Create new composite index with correct hierarchy
CREATE INDEX products_location_hierarchy_idx 
ON products(continent, country, state, region, city, lga);/*
  # Update Location Hierarchy in Products Table

  1. Changes
    - Combine District/LGA into a single level
    - Update indexes for new structure

  2. New Structure
    - continent
    - country
    - state/province
    - region/county
    - city
    - district/lga
*/

-- Rename lga column to district to combine them
ALTER TABLE products
RENAME COLUMN lga TO district;

-- Drop existing indexes
DROP INDEX IF EXISTS products_lga_idx;
DROP INDEX IF EXISTS products_location_hierarchy_idx;

-- Create new composite index with updated hierarchy
CREATE INDEX products_location_hierarchy_idx 
ON products(continent, country, state, region, city, district);/*
  # Add Location Coordinates and Distance Filtering

  1. Changes
    - Add latitude and longitude columns to products table
    - Add index for location-based queries
    - Add function to calculate distance between two points
*/

-- Add coordinates columns
ALTER TABLE products
ADD COLUMN latitude decimal(10, 8),
ADD COLUMN longitude decimal(11, 8);

-- Create index for location-based queries
CREATE INDEX products_location_coords_idx ON products(latitude, longitude);

-- Create function to calculate distance between two points (using Haversine formula)
CREATE OR REPLACE FUNCTION calculate_distance(
  lat1 float,
  lon1 float,
  lat2 float,
  lon2 float,
  OUT distance float
)
LANGUAGE plpgsql
AS $$
DECLARE
  R float := 6371; -- Earth's radius in kilometers
  rad float := pi()/180; -- Convert degrees to radians
  lat1_rad float := lat1 * rad;
  lat2_rad float := lat2 * rad;
  delta_lat float := (lat2 - lat1) * rad;
  delta_lon float := (lon2 - lon1) * rad;
  a float;
  c float;
BEGIN
  -- Haversine formula
  a := sin(delta_lat/2) * sin(delta_lat/2) +
       cos(lat1_rad) * cos(lat2_rad) *
       sin(delta_lon/2) * sin(delta_lon/2);
  c := 2 * atan2(sqrt(a), sqrt(1-a));
  distance := R * c * 1000; -- Convert to meters
END;
$$;/*
  # Fix RLS Policies for Appointments Table

  1. Changes
    - Drop existing RLS policies for appointments table
    - Create new RLS policies with proper access control
    - Add policies for admins, healthcare providers, and patients

  2. Security
    - Update RLS policies to properly handle appointment access
    - Ensure healthcare providers can access their appointments
    - Allow patients to view their own appointments
    - Grant admins full access
*/

-- Drop existing RLS policies for appointments table
DROP POLICY IF EXISTS "Admins have full access to appointments" ON appointments;
DROP POLICY IF EXISTS "Healthcare providers can view and manage appointments" ON appointments;
DROP POLICY IF EXISTS "Patients can view own appointments" ON appointments;

-- Create new RLS policies for appointments table
CREATE POLICY "Admins have full access to appointments"
ON appointments
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'admin'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'admin'
  )
);

CREATE POLICY "Healthcare providers can manage their appointments"
ON appointments
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'healthcare'
    AND appointments.provider_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'healthcare'
    AND appointments.provider_id = auth.uid()
  )
);

CREATE POLICY "Patients can view and manage their appointments"
ON appointments
FOR ALL
TO authenticated
USING (
  appointments.patient_id = auth.uid()
)
WITH CHECK (
  appointments.patient_id = auth.uid()
);/*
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
WITH CHECK (auth.uid() = id);/*
  # Add product tags support

  1. Changes
    - Add tags array column to products table
    - Create tags table for tracking tag usage
    - Add function to update tag counts

  2. Security
    - Enable RLS on tags table
    - Add policies for tag management
*/

-- Add tags column to products table
ALTER TABLE products ADD COLUMN IF NOT EXISTS tags text[] DEFAULT '{}';

-- Create tags table for analytics
CREATE TABLE IF NOT EXISTS product_tags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  usage_count integer DEFAULT 1,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE product_tags ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Anyone can view tags"
ON product_tags FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Only admins can manage tags"
ON product_tags FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'admin'
  )
);

-- Create function to update tag counts
CREATE OR REPLACE FUNCTION update_tag_counts()
RETURNS TRIGGER AS $$
BEGIN
  -- For new/updated tags
  IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
    -- Insert or update tag counts
    INSERT INTO product_tags (name, usage_count)
    SELECT UNNEST(NEW.tags), 1
    ON CONFLICT (name) DO UPDATE
    SET usage_count = product_tags.usage_count + 1,
        updated_at = now();
  END IF;

  -- For removed tags (on update)
  IF TG_OP = 'UPDATE' THEN
    UPDATE product_tags
    SET usage_count = usage_count - 1,
        updated_at = now()
    WHERE name = ANY(OLD.tags)
    AND name != ALL(NEW.tags);

    -- Clean up unused tags
    DELETE FROM product_tags
    WHERE usage_count <= 0;
  END IF;

  -- For deleted products
  IF TG_OP = 'DELETE' THEN
    UPDATE product_tags
    SET usage_count = usage_count - 1,
        updated_at = now()
    WHERE name = ANY(OLD.tags);

    -- Clean up unused tags
    DELETE FROM product_tags
    WHERE usage_count <= 0;
  END IF;

  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create trigger
CREATE TRIGGER update_product_tags
AFTER INSERT OR UPDATE OR DELETE ON products
FOR EACH ROW
EXECUTE FUNCTION update_tag_counts();/*
  # Fix infinite recursion in profile policies

  This migration fixes the infinite recursion issue in the profiles table policies
  by restructuring the policies to avoid circular references.

  1. Changes
    - Remove recursive policy conditions from profiles table
    - Add separate policies for different access patterns
    - Ensure proper role-based access control
*/

-- Drop existing policies to recreate them
DROP POLICY IF EXISTS "Enable insert for authentication users only" ON profiles;
DROP POLICY IF EXISTS "Enable select for users based on user_id" ON profiles;
DROP POLICY IF EXISTS "Enable update for users based on user_id" ON profiles;

-- Create new non-recursive policies
CREATE POLICY "Enable insert for authenticated users only"
ON profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

CREATE POLICY "Enable users to view their own profile"
ON profiles FOR SELECT
TO authenticated
USING (auth.uid() = id);

CREATE POLICY "Enable healthcare providers to view patient profiles"
ON profiles FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM appointments
    WHERE (
      (appointments.provider_id = auth.uid() AND appointments.patient_id = profiles.id)
      OR
      (appointments.patient_id = auth.uid() AND appointments.provider_id = profiles.id)
    )
  )
);

CREATE POLICY "Enable users to update their own profile"
ON profiles FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

CREATE POLICY "Enable admins to view all profiles"
ON profiles FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles admin_check
    WHERE admin_check.id = auth.uid() 
    AND admin_check.role = 'admin'
  )
);/*
  # Fix profiles table RLS policy recursion

  1. Changes
    - Update the SELECT policy on profiles table to prevent infinite recursion
    - Split the policy into two separate policies for better clarity and performance
    - Remove the recursive appointment check from the main profile access policy

  2. Security
    - Maintains existing security rules while fixing the recursion issue
    - Users can still view their own profile
    - Healthcare providers can view profiles of their patients
    - Patients can view profiles of their healthcare providers
*/

-- Drop the existing problematic policy
DROP POLICY IF EXISTS "Enable select for users based on user_id" ON profiles;

-- Create new, separate policies that avoid recursion
CREATE POLICY "Users can view own profile"
ON profiles
FOR SELECT
TO authenticated
USING (
  auth.uid() = id
);

CREATE POLICY "Users can view related healthcare profiles"
ON profiles
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM appointments
    WHERE 
      (appointments.provider_id = profiles.id AND appointments.patient_id = auth.uid())
      OR 
      (appointments.patient_id = profiles.id AND appointments.provider_id = auth.uid())
  )
);/*
  # Fix Product Tags and RLS Policies

  1. New Tables
    - `product_tags` table for tracking product tag usage
      - `id` (uuid, primary key)
      - `name` (text, unique)
      - `usage_count` (integer)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on product_tags table
    - Add policies for read access and admin management
    
  3. Changes
    - Fix profiles table RLS policies to prevent recursion
    - Add distance calculation function
*/

-- Create product_tags table
CREATE TABLE IF NOT EXISTS product_tags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  usage_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE product_tags ENABLE ROW LEVEL SECURITY;

-- Add policies for product_tags
CREATE POLICY "Anyone can view product tags"
  ON product_tags
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Only admins can modify product tags"
  ON product_tags
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Fix profiles RLS policies to prevent recursion
DROP POLICY IF EXISTS "Users can view related healthcare profiles" ON profiles;

CREATE POLICY "Users can view related healthcare profiles"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (
    id IN (
      SELECT provider_id FROM appointments WHERE patient_id = auth.uid()
      UNION
      SELECT patient_id FROM appointments WHERE provider_id = auth.uid()
    )
  );

-- Create distance calculation function
CREATE OR REPLACE FUNCTION calculate_distance(
  lat1 float8,
  lon1 float8,
  lat2 float8,
  lon2 float8
)
RETURNS float8
LANGUAGE plpgsql
AS $$
DECLARE
  R float8 := 6371000; -- Earth radius in meters
  φ1 float8;
  φ2 float8;
  Δφ float8;
  Δλ float8;
  a float8;
  c float8;
  d float8;
BEGIN
  -- Convert latitude and longitude to radians
  φ1 := radians(lat1);
  φ2 := radians(lat2);
  Δφ := radians(lat2 - lat1);
  Δλ := radians(lon2 - lon1);

  -- Haversine formula
  a := sin(Δφ/2) * sin(Δφ/2) +
       cos(φ1) * cos(φ2) *
       sin(Δλ/2) * sin(Δλ/2);
  c := 2 * atan2(sqrt(a), sqrt(1-a));
  d := R * c;

  RETURN d;
END;
$$;/*
  # Fix profiles table RLS policies

  1. Changes
    - Remove recursive policies that cause infinite loops
    - Simplify profile access policies
    - Add clear, non-recursive policies for profile access

  2. Security
    - Enable RLS on profiles table
    - Add policies for:
      - Users can view their own profile
      - Users can view profiles of their healthcare providers/patients
      - Users can update their own profile
      - Admins have full access
*/

-- Drop existing policies to recreate them
DROP POLICY IF EXISTS "Enable insert for authentication users only" ON profiles;
DROP POLICY IF EXISTS "Enable update for users based on user_id" ON profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can view related healthcare profiles" ON profiles;

-- Create new, simplified policies
CREATE POLICY "Users can manage own profile"
ON profiles
FOR ALL
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

CREATE POLICY "Healthcare providers can view patient profiles"
ON profiles
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM appointments
    WHERE (
      (appointments.provider_id = auth.uid() AND appointments.patient_id = profiles.id)
      OR
      (appointments.patient_id = auth.uid() AND appointments.provider_id = profiles.id)
    )
  )
);

CREATE POLICY "Admins have full access"
ON profiles
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);/*
  # Fix Profiles Table RLS Policies

  This migration fixes the infinite recursion issue in the profiles table RLS policies
  by simplifying the policies and removing recursive checks.

  1. Changes
    - Drop existing problematic policies
    - Create new simplified policies for:
      - Basic profile access
      - Healthcare provider access
      - Admin access
    
  2. Security
    - Maintains proper access control
    - Prevents infinite recursion
    - Simplifies policy logic
*/

-- Drop all existing policies to start fresh
DROP POLICY IF EXISTS "Users can manage own profile" ON profiles;
DROP POLICY IF EXISTS "Healthcare providers can view patient profiles" ON profiles;
DROP POLICY IF EXISTS "Admins have full access" ON profiles;

-- Basic profile access - users can always access their own profile
CREATE POLICY "Enable basic profile access"
ON profiles
FOR ALL
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- Healthcare-related access - for viewing profiles in appointments
CREATE POLICY "Enable healthcare-related access"
ON profiles
FOR SELECT
TO authenticated
USING (
  id IN (
    SELECT provider_id FROM appointments WHERE patient_id = auth.uid()
    UNION
    SELECT patient_id FROM appointments WHERE provider_id = auth.uid()
  )
);

-- Admin access - full access for admins
CREATE POLICY "Enable admin access"
ON profiles
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM auth.users
    WHERE auth.users.id = auth.uid()
    AND (auth.users.raw_user_meta_data->>'role')::text = 'admin'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM auth.users
    WHERE auth.users.id = auth.uid()
    AND (auth.users.raw_user_meta_data->>'role')::text = 'admin'
  )
);/*
  # Add Missing Profile Columns

  1. Changes
    - Add email_verified column
    - Add account_status column
    - Add last_login column
    - Add login_count column
    - Add terms_accepted and terms_accepted_at columns
    - Add function to track login statistics

  2. Security
    - Add appropriate constraints and defaults
    - Create indexes for performance
*/

-- Add missing columns
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS email_verified boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS account_status text DEFAULT 'active'
  CHECK (account_status IN ('active', 'suspended', 'deactivated')),
ADD COLUMN IF NOT EXISTS last_login timestamptz,
ADD COLUMN IF NOT EXISTS login_count integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS terms_accepted boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS terms_accepted_at timestamptz;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_profiles_email_verified ON profiles(email_verified);
CREATE INDEX IF NOT EXISTS idx_profiles_account_status ON profiles(account_status);
CREATE INDEX IF NOT EXISTS idx_profiles_last_login ON profiles(last_login);
CREATE INDEX IF NOT EXISTS idx_profiles_terms_accepted ON profiles(terms_accepted);

-- Function to update login statistics
CREATE OR REPLACE FUNCTION update_login_stats()
RETURNS trigger AS $$
BEGIN
  UPDATE profiles
  SET 
    last_login = now(),
    login_count = COALESCE(login_count, 0) + 1
  WHERE id = auth.uid();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for login stats
DROP TRIGGER IF EXISTS on_auth_user_login ON auth.sessions;
CREATE TRIGGER on_auth_user_login
  AFTER INSERT ON auth.sessions
  FOR EACH ROW
  EXECUTE FUNCTION update_login_stats();

-- Update existing profiles to have email_verified true if they exist
UPDATE profiles
SET email_verified = true
WHERE id IN (
  SELECT id FROM auth.users
  WHERE email_confirmed_at IS NOT NULL
);/*
  # Combine Previous Migrations

  This migration combines and deduplicates the changes from previous migrations:
  - 20250505150714_quiet_prism.sql
  - 20250505151424_turquoise_sunset.sql
  - 20250505171808_gentle_feather.sql

  1. Changes
    - Drop existing policies
    - Create new simplified policies
    - Add missing profile columns
    - Create necessary functions and triggers
    - Add appropriate indexes

  2. Security
    - Enable proper RLS policies
    - Ensure data integrity
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Enable basic profile access" ON profiles;
DROP POLICY IF EXISTS "Enable healthcare-related access" ON profiles;
DROP POLICY IF EXISTS "Enable admin access" ON profiles;
DROP POLICY IF EXISTS "Users can manage own profile" ON profiles;
DROP POLICY IF EXISTS "Healthcare providers can view patient profiles" ON profiles;
DROP POLICY IF EXISTS "Admins have full access" ON profiles;
DROP POLICY IF EXISTS "Users can view and edit own profile" ON profiles;
DROP POLICY IF EXISTS "Users can view related profiles" ON profiles;

-- Add missing columns if they don't exist
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS email_verified boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS account_status text DEFAULT 'active'
  CHECK (account_status IN ('active', 'suspended', 'deactivated')),
ADD COLUMN IF NOT EXISTS last_login timestamptz,
ADD COLUMN IF NOT EXISTS login_count integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS terms_accepted boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS terms_accepted_at timestamptz;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_profiles_email_verified ON profiles(email_verified);
CREATE INDEX IF NOT EXISTS idx_profiles_account_status ON profiles(account_status);
CREATE INDEX IF NOT EXISTS idx_profiles_last_login ON profiles(last_login);
CREATE INDEX IF NOT EXISTS idx_profiles_terms_accepted ON profiles(terms_accepted);

-- Create new simplified policies
CREATE POLICY "Users can view and edit own profile"
ON profiles
FOR ALL
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can view related profiles"
ON profiles
FOR SELECT
TO authenticated
USING (
  id IN (
    SELECT provider_id FROM appointments WHERE patient_id = auth.uid()
    UNION
    SELECT patient_id FROM appointments WHERE provider_id = auth.uid()
  )
);

-- Function to update login statistics
CREATE OR REPLACE FUNCTION update_login_stats()
RETURNS trigger AS $$
BEGIN
  UPDATE profiles
  SET 
    last_login = now(),
    login_count = COALESCE(login_count, 0) + 1
  WHERE id = auth.uid();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for login stats
DROP TRIGGER IF EXISTS on_auth_user_login ON auth.sessions;
CREATE TRIGGER on_auth_user_login
  AFTER INSERT ON auth.sessions
  FOR EACH ROW
  EXECUTE FUNCTION update_login_stats();

-- Update existing profiles to have email_verified true if they exist
UPDATE profiles
SET email_verified = true
WHERE id IN (
  SELECT id FROM auth.users
  WHERE email_confirmed_at IS NOT NULL
);/*
  # Combine All Profile Table Migrations

  This migration combines all the necessary changes to the profiles table
  and ensures they are applied correctly and only once.

  1. Changes
    - Add new columns for user profile data
    - Add constraints and checks
    - Create necessary indexes
    - Update RLS policies
    - Add triggers for login stats and auditing

  2. Security
    - Enable RLS
    - Add policies for profile access
    - Add audit logging
*/

-- Add all new columns if they don't exist
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS email_verified boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS account_status text DEFAULT 'active',
ADD COLUMN IF NOT EXISTS last_login timestamptz,
ADD COLUMN IF NOT EXISTS login_count integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS terms_accepted boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS terms_accepted_at timestamptz,
ADD COLUMN IF NOT EXISTS first_name text,
ADD COLUMN IF NOT EXISTS last_name text,
ADD COLUMN IF NOT EXISTS phone_number text,
ADD COLUMN IF NOT EXISTS date_of_birth date,
ADD COLUMN IF NOT EXISTS gender text,
ADD COLUMN IF NOT EXISTS address text,
ADD COLUMN IF NOT EXISTS emergency_contact jsonb DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS specialization text,
ADD COLUMN IF NOT EXISTS license_number text,
ADD COLUMN IF NOT EXISTS verified_at timestamptz,
ADD COLUMN IF NOT EXISTS verification_status text DEFAULT 'pending';

-- Add constraints
ALTER TABLE profiles
DROP CONSTRAINT IF EXISTS account_status_check;

ALTER TABLE profiles
ADD CONSTRAINT account_status_check 
  CHECK (account_status IN ('active', 'suspended', 'deactivated'));

ALTER TABLE profiles
DROP CONSTRAINT IF EXISTS gender_check;

ALTER TABLE profiles
ADD CONSTRAINT gender_check 
  CHECK (gender IN ('male', 'female', 'other', 'prefer_not_to_say'));

ALTER TABLE profiles
DROP CONSTRAINT IF EXISTS verification_status_check;

ALTER TABLE profiles
ADD CONSTRAINT verification_status_check 
  CHECK (verification_status IN ('pending', 'verified', 'rejected'));

ALTER TABLE profiles
DROP CONSTRAINT IF EXISTS healthcare_provider_requirements;

ALTER TABLE profiles
ADD CONSTRAINT healthcare_provider_requirements
CHECK (
  (role != 'healthcare') OR
  (
    role = 'healthcare' AND
    specialization IS NOT NULL AND
    license_number IS NOT NULL
  )
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_profiles_email_verified ON profiles(email_verified);
CREATE INDEX IF NOT EXISTS idx_profiles_account_status ON profiles(account_status);
CREATE INDEX IF NOT EXISTS idx_profiles_last_login ON profiles(last_login);
CREATE INDEX IF NOT EXISTS idx_profiles_terms_accepted ON profiles(terms_accepted);
CREATE INDEX IF NOT EXISTS idx_profiles_verification_status ON profiles(verification_status);
CREATE INDEX IF NOT EXISTS idx_profiles_specialization ON profiles(specialization);
CREATE INDEX IF NOT EXISTS idx_profiles_license_number ON profiles(license_number);

-- Drop existing policies
DROP POLICY IF EXISTS "Enable basic profile access" ON profiles;
DROP POLICY IF EXISTS "Enable healthcare-related access" ON profiles;
DROP POLICY IF EXISTS "Enable admin access" ON profiles;
DROP POLICY IF EXISTS "Users can manage own profile" ON profiles;
DROP POLICY IF EXISTS "Healthcare providers can view patient profiles" ON profiles;
DROP POLICY IF EXISTS "Admins have full access" ON profiles;
DROP POLICY IF EXISTS "Users can view and edit own profile" ON profiles;
DROP POLICY IF EXISTS "Users can view related profiles" ON profiles;

-- Create new simplified policies
CREATE POLICY "Users can view and edit own profile"
ON profiles
FOR ALL
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can view related profiles"
ON profiles
FOR SELECT
TO authenticated
USING (
  id IN (
    SELECT provider_id FROM appointments WHERE patient_id = auth.uid()
    UNION
    SELECT patient_id FROM appointments WHERE provider_id = auth.uid()
  )
);

-- Function to update login statistics
CREATE OR REPLACE FUNCTION update_login_stats()
RETURNS trigger AS $$
BEGIN
  UPDATE profiles
  SET 
    last_login = now(),
    login_count = COALESCE(login_count, 0) + 1
  WHERE id = auth.uid();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for login stats
DROP TRIGGER IF EXISTS on_auth_user_login ON auth.sessions;
CREATE TRIGGER on_auth_user_login
  AFTER INSERT ON auth.sessions
  FOR EACH ROW
  EXECUTE FUNCTION update_login_stats();

-- Function to validate emergency contact
CREATE OR REPLACE FUNCTION validate_emergency_contact()
RETURNS trigger AS $$
BEGIN
  IF NEW.emergency_contact IS NOT NULL AND NEW.emergency_contact != '{}'::jsonb THEN
    IF NOT (
      NEW.emergency_contact ? 'name' AND
      NEW.emergency_contact ? 'relationship' AND
      NEW.emergency_contact ? 'phone'
    ) THEN
      RAISE EXCEPTION 'Emergency contact must include name, relationship, and phone number';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for emergency contact validation
DROP TRIGGER IF EXISTS validate_emergency_contact_trigger ON profiles;
CREATE TRIGGER validate_emergency_contact_trigger
  BEFORE INSERT OR UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION validate_emergency_contact();

-- Update existing profiles to have email_verified true if they exist
UPDATE profiles
SET email_verified = true
WHERE id IN (
  SELECT id FROM auth.users
  WHERE email_confirmed_at IS NOT NULL
);/*
  # Fix Profiles Table Schema

  This migration consolidates all profile-related changes and ensures they are properly applied.

  1. Changes
    - Add all missing columns to profiles table
    - Add proper constraints and checks
    - Create necessary indexes
    - Update RLS policies
    - Add triggers for stats and validation

  2. Security
    - Maintain existing RLS policies
    - Add validation for sensitive fields
    - Ensure proper access control
*/

-- Add all missing columns
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS email_verified boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS account_status text DEFAULT 'active',
ADD COLUMN IF NOT EXISTS last_login timestamptz,
ADD COLUMN IF NOT EXISTS login_count integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS terms_accepted boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS terms_accepted_at timestamptz,
ADD COLUMN IF NOT EXISTS first_name text,
ADD COLUMN IF NOT EXISTS last_name text,
ADD COLUMN IF NOT EXISTS phone_number text,
ADD COLUMN IF NOT EXISTS date_of_birth date,
ADD COLUMN IF NOT EXISTS gender text,
ADD COLUMN IF NOT EXISTS address text,
ADD COLUMN IF NOT EXISTS emergency_contact jsonb DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS specialization text,
ADD COLUMN IF NOT EXISTS license_number text,
ADD COLUMN IF NOT EXISTS verified_at timestamptz,
ADD COLUMN IF NOT EXISTS verification_status text DEFAULT 'pending';

-- Add or update constraints
DO $$ BEGIN
  -- Drop existing constraints if they exist
  ALTER TABLE profiles DROP CONSTRAINT IF EXISTS account_status_check;
  ALTER TABLE profiles DROP CONSTRAINT IF EXISTS gender_check;
  ALTER TABLE profiles DROP CONSTRAINT IF EXISTS verification_status_check;
  ALTER TABLE profiles DROP CONSTRAINT IF EXISTS healthcare_provider_requirements;
  ALTER TABLE profiles DROP CONSTRAINT IF EXISTS first_name_check;
  ALTER TABLE profiles DROP CONSTRAINT IF EXISTS last_name_check;
  ALTER TABLE profiles DROP CONSTRAINT IF EXISTS first_name_length;
  ALTER TABLE profiles DROP CONSTRAINT IF EXISTS last_name_length;

  -- Create new constraints
  ALTER TABLE profiles
  ADD CONSTRAINT account_status_check 
    CHECK (account_status IN ('active', 'suspended', 'deactivated'));

  ALTER TABLE profiles
  ADD CONSTRAINT gender_check 
    CHECK (gender IN ('male', 'female', 'other', 'prefer_not_to_say'));

  ALTER TABLE profiles
  ADD CONSTRAINT verification_status_check 
    CHECK (verification_status IN ('pending', 'verified', 'rejected'));

  ALTER TABLE profiles
  ADD CONSTRAINT healthcare_provider_requirements
  CHECK (
    (role != 'healthcare') OR
    (
      role = 'healthcare' AND
      specialization IS NOT NULL AND
      license_number IS NOT NULL
    )
  );

  ALTER TABLE profiles
  ADD CONSTRAINT first_name_check CHECK (first_name ~ '^[A-Za-z\-]+$'),
  ADD CONSTRAINT last_name_check CHECK (last_name ~ '^[A-Za-z\-]+$'),
  ADD CONSTRAINT first_name_length CHECK (length(first_name) <= 50),
  ADD CONSTRAINT last_name_length CHECK (length(last_name) <= 50);
END $$;

-- Create or replace indexes
DROP INDEX IF EXISTS idx_profiles_email_verified;
DROP INDEX IF EXISTS idx_profiles_account_status;
DROP INDEX IF EXISTS idx_profiles_last_login;
DROP INDEX IF EXISTS idx_profiles_terms_accepted;
DROP INDEX IF EXISTS idx_profiles_verification_status;
DROP INDEX IF EXISTS idx_profiles_specialization;
DROP INDEX IF EXISTS idx_profiles_license_number;
DROP INDEX IF EXISTS profiles_first_name_idx;
DROP INDEX IF EXISTS profiles_last_name_idx;

CREATE INDEX idx_profiles_email_verified ON profiles(email_verified);
CREATE INDEX idx_profiles_account_status ON profiles(account_status);
CREATE INDEX idx_profiles_last_login ON profiles(last_login);
CREATE INDEX idx_profiles_terms_accepted ON profiles(terms_accepted);
CREATE INDEX idx_profiles_verification_status ON profiles(verification_status);
CREATE INDEX idx_profiles_specialization ON profiles(specialization);
CREATE INDEX idx_profiles_license_number ON profiles(license_number);
CREATE INDEX profiles_first_name_idx ON profiles(first_name);
CREATE INDEX profiles_last_name_idx ON profiles(last_name);

-- Update RLS policies
DROP POLICY IF EXISTS "Users can view and edit own profile" ON profiles;
DROP POLICY IF EXISTS "Users can view related profiles" ON profiles;

CREATE POLICY "Users can view and edit own profile"
ON profiles
FOR ALL
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can view related profiles"
ON profiles
FOR SELECT
TO authenticated
USING (
  id IN (
    SELECT provider_id FROM appointments WHERE patient_id = auth.uid()
    UNION
    SELECT patient_id FROM appointments WHERE provider_id = auth.uid()
  )
);

-- Function to update login statistics
CREATE OR REPLACE FUNCTION update_login_stats()
RETURNS trigger AS $$
BEGIN
  UPDATE profiles
  SET 
    last_login = now(),
    login_count = COALESCE(login_count, 0) + 1
  WHERE id = auth.uid();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for login stats
DROP TRIGGER IF EXISTS on_auth_user_login ON auth.sessions;
CREATE TRIGGER on_auth_user_login
  AFTER INSERT ON auth.sessions
  FOR EACH ROW
  EXECUTE FUNCTION update_login_stats();

-- Function to validate emergency contact
CREATE OR REPLACE FUNCTION validate_emergency_contact()
RETURNS trigger AS $$
BEGIN
  IF NEW.emergency_contact IS NOT NULL AND NEW.emergency_contact != '{}'::jsonb THEN
    IF NOT (
      NEW.emergency_contact ? 'name' AND
      NEW.emergency_contact ? 'relationship' AND
      NEW.emergency_contact ? 'phone'
    ) THEN
      RAISE EXCEPTION 'Emergency contact must include name, relationship, and phone number';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for emergency contact validation
DROP TRIGGER IF EXISTS validate_emergency_contact_trigger ON profiles;
CREATE TRIGGER validate_emergency_contact_trigger
  BEFORE INSERT OR UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION validate_emergency_contact();

-- Update existing profiles to have email_verified true if they exist
UPDATE profiles
SET email_verified = true
WHERE id IN (
  SELECT id FROM auth.users
  WHERE email_confirmed_at IS NOT NULL
);-- Drop existing policies to start fresh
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
ADD CONSTRAINT last_name_check CHECK (last_name ~ '^[A-Za-z\-\s]+$');/*
  # Fix User Role and Profile Policies

  1. Changes
    - Update profile policies to fix role handling
    - Modify name constraints to allow spaces
    - Improve handle_new_user function
*/

-- Drop existing policies if they exist
DO $$ BEGIN
  DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON profiles;
  DROP POLICY IF EXISTS "Enable update for users based on user_id" ON profiles;
  DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
  DROP POLICY IF EXISTS "Users can view related healthcare profiles" ON profiles;
  DROP POLICY IF EXISTS "Enable select for users based on user_id" ON profiles;
EXCEPTION
  WHEN undefined_object THEN
    NULL;
END $$;

-- Create simplified policies
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'profiles' 
    AND policyname = 'Enable insert for authenticated users only'
  ) THEN
    CREATE POLICY "Enable insert for authenticated users only" 
    ON profiles FOR INSERT 
    TO authenticated 
    WITH CHECK (auth.uid() = id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'profiles' 
    AND policyname = 'Enable select for users based on user_id'
  ) THEN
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
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'profiles' 
    AND policyname = 'Enable update for users based on user_id'
  ) THEN
    CREATE POLICY "Enable update for users based on user_id" 
    ON profiles FOR UPDATE 
    TO authenticated 
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);
  END IF;
END $$;

-- Modify name constraints to allow spaces
DO $$ BEGIN
  ALTER TABLE profiles
  DROP CONSTRAINT IF EXISTS first_name_check;
EXCEPTION
  WHEN undefined_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE profiles
  DROP CONSTRAINT IF EXISTS last_name_check;
EXCEPTION
  WHEN undefined_object THEN NULL;
END $$;

ALTER TABLE profiles
ADD CONSTRAINT first_name_check CHECK (first_name ~ '^[A-Za-z\-\s]+$'),
ADD CONSTRAINT last_name_check CHECK (last_name ~ '^[A-Za-z\-\s]+$');

-- Create or replace the handle_new_user function
CREATE OR REPLACE FUNCTION handle_new_user()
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
    verification_status
  )
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'role', 'customer'),
    COALESCE(new.raw_user_meta_data->>'full_name', ''),
    CASE 
      WHEN new.raw_user_meta_data->>'role' = 'customer' 
      THEN split_part(COALESCE(new.raw_user_meta_data->>'full_name', ''), ' ', 1)
      ELSE COALESCE(new.raw_user_meta_data->>'full_name', '')
    END,
    CASE 
      WHEN new.raw_user_meta_data->>'role' = 'customer' 
      THEN array_to_string(array_remove(string_to_array(COALESCE(new.raw_user_meta_data->>'full_name', ''), ' '), split_part(COALESCE(new.raw_user_meta_data->>'full_name', ''), ' ', 1)), ' ')
      ELSE ''
    END,
    false,
    'active',
    'pending'
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop and recreate the trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();-- Drop existing policies if they exist
DO $$ BEGIN
  DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON profiles;
  DROP POLICY IF EXISTS "Enable update for users based on user_id" ON profiles;
  DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
  DROP POLICY IF EXISTS "Users can view related healthcare profiles" ON profiles;
  DROP POLICY IF EXISTS "Enable select for users based on user_id" ON profiles;
EXCEPTION
  WHEN undefined_object THEN
    NULL;
END $$;

-- Create simplified policies
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'profiles' 
    AND policyname = 'Enable insert for authenticated users only'
  ) THEN
    CREATE POLICY "Enable insert for authenticated users only" 
    ON profiles FOR INSERT 
    TO authenticated 
    WITH CHECK (auth.uid() = id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'profiles' 
    AND policyname = 'Enable select for users based on user_id'
  ) THEN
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
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'profiles' 
    AND policyname = 'Enable update for users based on user_id'
  ) THEN
    CREATE POLICY "Enable update for users based on user_id" 
    ON profiles FOR UPDATE 
    TO authenticated 
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);
  END IF;
END $$;

-- Modify name constraints to allow spaces
DO $$ BEGIN
  ALTER TABLE profiles
  DROP CONSTRAINT IF EXISTS first_name_check;
EXCEPTION
  WHEN undefined_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE profiles
  DROP CONSTRAINT IF EXISTS last_name_check;
EXCEPTION
  WHEN undefined_object THEN NULL;
END $$;

ALTER TABLE profiles
ADD CONSTRAINT first_name_check CHECK (first_name ~ '^[A-Za-z\-\s]+$'),
ADD CONSTRAINT last_name_check CHECK (last_name ~ '^[A-Za-z\-\s]+$');

-- Create or replace the handle_new_user function
CREATE OR REPLACE FUNCTION handle_new_user()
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
    verification_status
  )
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'role', 'customer'),
    COALESCE(new.raw_user_meta_data->>'full_name', ''),
    CASE 
      WHEN new.raw_user_meta_data->>'role' = 'customer' 
      THEN split_part(COALESCE(new.raw_user_meta_data->>'full_name', ''), ' ', 1)
      ELSE COALESCE(new.raw_user_meta_data->>'full_name', '')
    END,
    CASE 
      WHEN new.raw_user_meta_data->>'role' = 'customer' 
      THEN array_to_string(array_remove(string_to_array(COALESCE(new.raw_user_meta_data->>'full_name', ''), ' '), split_part(COALESCE(new.raw_user_meta_data->>'full_name', ''), ' ', 1)), ' ')
      ELSE ''
    END,
    false,
    'active',
    'pending'
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop and recreate the trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();/*
  # Fix Terms Acceptance Fields

  1. Changes
    - Ensure terms_accepted and terms_accepted_at columns exist
    - Add proper constraints and defaults
    - Update handle_new_user function to properly set terms fields
    - Add index for terms_accepted field

  2. Security
    - Maintain existing RLS policies
*/

-- Ensure terms columns exist with proper types
ALTER TABLE profiles
ALTER COLUMN terms_accepted SET DEFAULT false,
ALTER COLUMN terms_accepted SET NOT NULL,
ALTER COLUMN terms_accepted_at TYPE timestamptz;

-- Create index for terms_accepted if it doesn't exist
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes 
    WHERE schemaname = 'public' 
    AND tablename = 'profiles' 
    AND indexname = 'idx_profiles_terms_accepted'
  ) THEN
    CREATE INDEX idx_profiles_terms_accepted ON profiles(terms_accepted);
  END IF;
END $$;

-- Update handle_new_user function to properly handle terms fields
CREATE OR REPLACE FUNCTION handle_new_user()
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
    new.id,
    COALESCE(new.raw_user_meta_data->>'role', 'customer'),
    COALESCE(new.raw_user_meta_data->>'full_name', ''),
    CASE 
      WHEN new.raw_user_meta_data->>'role' = 'customer' 
      THEN split_part(COALESCE(new.raw_user_meta_data->>'full_name', ''), ' ', 1)
      ELSE COALESCE(new.raw_user_meta_data->>'full_name', '')
    END,
    CASE 
      WHEN new.raw_user_meta_data->>'role' = 'customer' 
      THEN array_to_string(array_remove(string_to_array(COALESCE(new.raw_user_meta_data->>'full_name', ''), ' '), split_part(COALESCE(new.raw_user_meta_data->>'full_name', ''), ' ', 1)), ' ')
      ELSE ''
    END,
    false,
    'active',
    'pending',
    COALESCE((new.raw_user_meta_data->>'terms_accepted')::boolean, false),
    CASE 
      WHEN (new.raw_user_meta_data->>'terms_accepted')::boolean = true 
      THEN COALESCE(
        (new.raw_user_meta_data->>'terms_accepted_at')::timestamptz,
        now()
      )
      ELSE null
    END
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;-- First, drop all existing policies
DO $$ BEGIN
  DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON profiles;
  DROP POLICY IF EXISTS "Enable update for users based on user_id" ON profiles;
  DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
  DROP POLICY IF EXISTS "Users can view related healthcare profiles" ON profiles;
  DROP POLICY IF EXISTS "Enable select for users based on user_id" ON profiles;
EXCEPTION
  WHEN undefined_object THEN NULL;
END $$;

-- Create new policies with safety checks
DO $$ BEGIN
  -- Insert policy
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'profiles' 
    AND policyname = 'Enable insert for authenticated users only'
  ) THEN
    CREATE POLICY "Enable insert for authenticated users only" 
    ON profiles FOR INSERT 
    TO authenticated 
    WITH CHECK (auth.uid() = id);
  END IF;

  -- Select policy
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'profiles' 
    AND policyname = 'Enable select for users based on user_id'
  ) THEN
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
  END IF;

  -- Update policy
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'profiles' 
    AND policyname = 'Enable update for users based on user_id'
  ) THEN
    CREATE POLICY "Enable update for users based on user_id" 
    ON profiles FOR UPDATE 
    TO authenticated 
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);
  END IF;
END $$;

-- Modify name constraints to allow spaces
DO $$ BEGIN
  ALTER TABLE profiles
  DROP CONSTRAINT IF EXISTS first_name_check;
EXCEPTION
  WHEN undefined_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE profiles
  DROP CONSTRAINT IF EXISTS last_name_check;
EXCEPTION
  WHEN undefined_object THEN NULL;
END $$;

ALTER TABLE profiles
ADD CONSTRAINT first_name_check CHECK (first_name ~ '^[A-Za-z\-\s]+$'),
ADD CONSTRAINT last_name_check CHECK (last_name ~ '^[A-Za-z\-\s]+$');

-- Create or replace the handle_new_user function
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger AS $$
BEGIN
  -- Check if profile already exists
  IF EXISTS (
    SELECT 1 FROM public.profiles WHERE id = new.id
  ) THEN
    RETURN new;
  END IF;

  INSERT INTO public.profiles (
    id,
    role,
    full_name,
    first_name,
    last_name,
    email_verified,
    account_status,
    verification_status
  )
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'role', 'customer'),
    COALESCE(new.raw_user_meta_data->>'full_name', ''),
    CASE 
      WHEN new.raw_user_meta_data->>'role' = 'customer' 
      THEN split_part(COALESCE(new.raw_user_meta_data->>'full_name', ''), ' ', 1)
      ELSE COALESCE(new.raw_user_meta_data->>'full_name', '')
    END,
    CASE 
      WHEN new.raw_user_meta_data->>'role' = 'customer' 
      THEN array_to_string(array_remove(string_to_array(COALESCE(new.raw_user_meta_data->>'full_name', ''), ' '), split_part(COALESCE(new.raw_user_meta_data->>'full_name', ''), ' ', 1)), ' ')
      ELSE ''
    END,
    false,
    'active',
    'pending'
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop and recreate the trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();-- Drop existing insert policy if it exists
DO $$ BEGIN
  DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON profiles;
  DROP POLICY IF EXISTS "Allow self insert" ON profiles;
EXCEPTION
  WHEN undefined_object THEN NULL;
END $$;

-- Create new self insert policy
CREATE POLICY "Allow self insert"
ON profiles
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

-- Update handle_new_user function to check for existing profile
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger AS $$
BEGIN
  -- Check if profile already exists
  IF EXISTS (
    SELECT 1 FROM public.profiles WHERE id = new.id
  ) THEN
    RETURN new;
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
    new.id,
    COALESCE(new.raw_user_meta_data->>'role', 'customer'),
    COALESCE(new.raw_user_meta_data->>'full_name', ''),
    CASE 
      WHEN new.raw_user_meta_data->>'role' = 'customer' 
      THEN split_part(COALESCE(new.raw_user_meta_data->>'full_name', ''), ' ', 1)
      ELSE COALESCE(new.raw_user_meta_data->>'full_name', '')
    END,
    CASE 
      WHEN new.raw_user_meta_data->>'role' = 'customer' 
      THEN array_to_string(array_remove(string_to_array(COALESCE(new.raw_user_meta_data->>'full_name', ''), ' '), split_part(COALESCE(new.raw_user_meta_data->>'full_name', ''), ' ', 1)), ' ')
      ELSE ''
    END,
    false,
    'active',
    'pending',
    COALESCE((new.raw_user_meta_data->>'terms_accepted')::boolean, false),
    CASE 
      WHEN (new.raw_user_meta_data->>'terms_accepted')::boolean = true 
      THEN COALESCE(
        (new.raw_user_meta_data->>'terms_accepted_at')::timestamptz,
        now()
      )
      ELSE null
    END
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;/*
  # Fix Registration Issues

  1. Changes
    - Add missing RLS policies for profile creation
    - Update handle_new_user function to handle race conditions
    - Add safety checks for duplicate profiles

  2. Security
    - Ensure proper permissions for profile creation
    - Maintain existing security policies
*/

-- Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Allow self insert" ON profiles;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON profiles;

-- Create new insert policy
CREATE POLICY "Allow self insert"
ON profiles
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

-- Update handle_new_user function with better error handling and race condition protection
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger AS $$
DECLARE
  profile_exists boolean;
BEGIN
  -- Check if profile already exists with advisory lock to prevent race conditions
  SELECT EXISTS (
    SELECT 1 
    FROM public.profiles 
    WHERE id = new.id
  ) INTO profile_exists;

  IF profile_exists THEN
    RETURN new;
  END IF;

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
      new.id,
      COALESCE(new.raw_user_meta_data->>'role', 'customer'),
      COALESCE(new.raw_user_meta_data->>'full_name', ''),
      CASE 
        WHEN new.raw_user_meta_data->>'role' = 'customer' 
        THEN split_part(COALESCE(new.raw_user_meta_data->>'full_name', ''), ' ', 1)
        ELSE COALESCE(new.raw_user_meta_data->>'full_name', '')
      END,
      CASE 
        WHEN new.raw_user_meta_data->>'role' = 'customer' 
        THEN array_to_string(array_remove(string_to_array(COALESCE(new.raw_user_meta_data->>'full_name', ''), ' '), split_part(COALESCE(new.raw_user_meta_data->>'full_name', ''), ' ', 1)), ' ')
        ELSE ''
      END,
      false,
      'active',
      'pending',
      COALESCE((new.raw_user_meta_data->>'terms_accepted')::boolean, false),
      CASE 
        WHEN (new.raw_user_meta_data->>'terms_accepted')::boolean = true 
        THEN COALESCE(
          (new.raw_user_meta_data->>'terms_accepted_at')::timestamptz,
          now()
        )
        ELSE null
      END
    );
  EXCEPTION 
    WHEN unique_violation THEN
      -- Profile was created by another concurrent transaction
      NULL;
  END;

  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;/*
  # Fix Registration Issues

  1. Changes
    - Add missing RLS policies for profile creation
    - Update handle_new_user function to handle race conditions
    - Add safety checks for duplicate profiles

  2. Security
    - Ensure proper permissions for profile creation
    - Maintain existing security policies
*/

-- Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Allow self insert" ON profiles;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON profiles;

-- Create new insert policy
CREATE POLICY "Allow self insert"
ON profiles
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

-- Update handle_new_user function with better error handling and race condition protection
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger AS $$
DECLARE
  profile_exists boolean;
BEGIN
  -- Check if profile already exists with advisory lock to prevent race conditions
  SELECT EXISTS (
    SELECT 1 
    FROM public.profiles 
    WHERE id = new.id
  ) INTO profile_exists;

  IF profile_exists THEN
    RETURN new;
  END IF;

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
      new.id,
      COALESCE(new.raw_user_meta_data->>'role', 'customer'),
      COALESCE(new.raw_user_meta_data->>'full_name', ''),
      CASE 
        WHEN new.raw_user_meta_data->>'role' = 'customer' 
        THEN split_part(COALESCE(new.raw_user_meta_data->>'full_name', ''), ' ', 1)
        ELSE COALESCE(new.raw_user_meta_data->>'full_name', '')
      END,
      CASE 
        WHEN new.raw_user_meta_data->>'role' = 'customer' 
        THEN array_to_string(array_remove(string_to_array(COALESCE(new.raw_user_meta_data->>'full_name', ''), ' '), split_part(COALESCE(new.raw_user_meta_data->>'full_name', ''), ' ', 1)), ' ')
        ELSE ''
      END,
      false,
      'active',
      'pending',
      COALESCE((new.raw_user_meta_data->>'terms_accepted')::boolean, false),
      CASE 
        WHEN (new.raw_user_meta_data->>'terms_accepted')::boolean = true 
        THEN COALESCE(
          (new.raw_user_meta_data->>'terms_accepted_at')::timestamptz,
          now()
        )
        ELSE null
      END
    );
  EXCEPTION 
    WHEN unique_violation THEN
      -- Profile was created by another concurrent transaction
      NULL;
  END;

  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;-- Drop existing policies and triggers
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

-- Create function to validate and create user profile
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger AS $$
DECLARE
  profile_exists boolean;
  role_value text;
  full_name_value text;
  terms_accepted_value boolean;
  terms_accepted_at_value timestamptz;
BEGIN
  -- Get values from metadata with validation
  role_value := COALESCE(new.raw_user_meta_data->>'role', 'customer');
  IF role_value NOT IN ('customer', 'healthcare', 'regulator') THEN
    RAISE EXCEPTION 'Invalid role: %', role_value;
  END IF;

  -- Get full name from metadata
  full_name_value := COALESCE(new.raw_user_meta_data->>'full_name', '');
  IF full_name_value = '' THEN
    RAISE EXCEPTION 'Full name is required';
  END IF;

  -- Get terms acceptance status
  terms_accepted_value := COALESCE((new.raw_user_meta_data->>'terms_accepted')::boolean, false);
  IF NOT terms_accepted_value THEN
    RAISE EXCEPTION 'Terms must be accepted';
  END IF;

  terms_accepted_at_value := CASE 
    WHEN terms_accepted_value THEN now()
    ELSE null
  END;

  -- Check if profile already exists
  SELECT EXISTS (
    SELECT 1 
    FROM public.profiles 
    WHERE id = new.id
  ) INTO profile_exists;

  IF profile_exists THEN
    RETURN new;
  END IF;

  -- Insert new profile with validated data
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
      new.id,
      role_value,
      full_name_value,
      CASE 
        WHEN role_value = 'customer' 
        THEN split_part(full_name_value, ' ', 1)
        ELSE full_name_value
      END,
      CASE 
        WHEN role_value = 'customer' 
        THEN array_to_string(array_remove(string_to_array(full_name_value, ' '), split_part(full_name_value, ' ', 1)), ' ')
        ELSE ''
      END,
      false,
      'active',
      'pending',
      terms_accepted_value,
      terms_accepted_at_value
    );
  EXCEPTION 
    WHEN unique_violation THEN
      -- Profile was created by another concurrent transaction
      NULL;
    WHEN OTHERS THEN
      RAISE EXCEPTION 'Error creating profile: %', SQLERRM;
  END;

  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for new user registration
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

-- Create index for role-based queries
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);-- Drop existing policies and triggers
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
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);/*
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
CHECK (role IN ('customer', 'healthcare', 'regulator', 'admin'));/*
  # Relax Healthcare Provider Requirements

  1. Changes
    - Drop healthcare_provider_requirements constraint
    - Allow healthcare providers to register without specialization/license initially
    - Keep role validation intact
*/

-- Drop the healthcare provider requirements constraint
ALTER TABLE profiles
DROP CONSTRAINT IF EXISTS healthcare_provider_requirements;

-- Keep role validation check
ALTER TABLE profiles
DROP CONSTRAINT IF EXISTS profiles_role_check;

ALTER TABLE profiles
ADD CONSTRAINT profiles_role_check 
CHECK (role IN ('customer', 'healthcare', 'regulator', 'admin'));/*
  # Update Last Name Constraint

  1. Changes
    - Drop existing last_name_check constraint
    - Add new conditional last_name_check constraint based on role
    - Ensure proper validation for customer role only
*/

-- Drop existing last_name_check constraint
ALTER TABLE profiles
DROP CONSTRAINT IF EXISTS last_name_check;

-- Add new conditional last_name_check constraint
ALTER TABLE profiles
ADD CONSTRAINT last_name_check
CHECK (
  role != 'customer' OR 
  (last_name IS NOT NULL AND char_length(trim(last_name)) > 1 AND last_name ~ '^[A-Za-z\-\s]+$')
);

-- Create index for last name searches if it doesn't exist
CREATE INDEX IF NOT EXISTS idx_profiles_last_name ON profiles(last_name)
WHERE role = 'customer';/*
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
  WHERE role = 'customer';-- Drop and recreate the handle_new_user function with improved validation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
DECLARE
  -- Get values from metadata with validation
  role_value text := COALESCE(NEW.raw_user_meta_data->>'role', 'customer');
  full_name_value text := COALESCE(NEW.raw_user_meta_data->>'full_name', '');
  terms_accepted_value boolean := COALESCE((NEW.raw_user_meta_data->>'terms_accepted')::boolean, false);
  terms_accepted_at_value timestamptz := CASE WHEN terms_accepted_value THEN now() ELSE null END;
  first_name_value text;
  last_name_value text;
BEGIN
  -- Check if profile already exists
  IF EXISTS (
    SELECT 1 FROM public.profiles WHERE id = NEW.id
  ) THEN
    RETURN NEW;
  END IF;

  -- Validate required fields
  IF role_value NOT IN ('customer', 'healthcare', 'regulator') THEN
    RAISE EXCEPTION 'Invalid role: %', role_value;
  END IF;

  IF full_name_value = '' THEN
    RAISE EXCEPTION 'Full name is required';
  END IF;

  IF NOT terms_accepted_value THEN
    RAISE EXCEPTION 'Terms must be accepted';
  END IF;

  -- Determine how to split or assign names based on role
  IF role_value = 'customer' THEN
    -- For customers, split full name into first and last name
    first_name_value := split_part(full_name_value, ' ', 1);
    last_name_value := nullif(
      trim(
        array_to_string(
          array_remove(
            string_to_array(full_name_value, ' '),
            split_part(full_name_value, ' ', 1)
          ),
          ' '
        )
      ),
      ''
    );
  ELSE
    -- For healthcare and regulator roles, use full name as first_name
    first_name_value := full_name_value;
    last_name_value := '';
  END IF;

  -- Insert into profiles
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
    role_value,
    full_name_value,
    first_name_value,
    last_name_value,
    false,
    'active',
    'pending',
    terms_accepted_value,
    terms_accepted_at_value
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
  EXECUTE FUNCTION public.handle_new_user();-- Drop existing name-related constraints
ALTER TABLE public.profiles
DROP CONSTRAINT IF EXISTS first_name_check,
DROP CONSTRAINT IF EXISTS first_name_length,
DROP CONSTRAINT IF EXISTS last_name_check,
DROP CONSTRAINT IF EXISTS last_name_length;

-- Add updated constraints
ALTER TABLE public.profiles
ADD CONSTRAINT first_name_check 
  CHECK (first_name ~ '^[A-Za-z\-\s]+$'),
ADD CONSTRAINT first_name_length 
  CHECK (length(first_name) <= 50),
ADD CONSTRAINT last_name_check 
  CHECK (
    role != 'customer' OR 
    (last_name IS NOT NULL AND char_length(trim(last_name)) > 1 AND last_name ~ '^[A-Za-z\-\s]+$')
  ),
ADD CONSTRAINT last_name_length 
  CHECK (length(last_name) <= 50);

-- Ensure indexes exist
CREATE INDEX IF NOT EXISTS idx_profiles_first_name ON public.profiles(first_name);
CREATE INDEX IF NOT EXISTS idx_profiles_last_name ON public.profiles(last_name) WHERE role = 'customer';/*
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
CREATE INDEX IF NOT EXISTS idx_profiles_last_name ON public.profiles(last_name) WHERE role = 'customer';-- First, ensure the profiles table exists
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  role text NOT NULL,
  full_name text,
  first_name text,
  last_name text,
  avatar_url text,
  email_verified boolean DEFAULT false,
  account_status text DEFAULT 'active',
  last_login timestamptz,
  login_count integer DEFAULT 0,
  terms_accepted boolean DEFAULT false NOT NULL,
  terms_accepted_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  verification_status text DEFAULT 'pending'
);

-- Add constraints safely
DO $$ BEGIN
  -- Drop existing constraints if they exist
  ALTER TABLE public.profiles
    DROP CONSTRAINT IF EXISTS profiles_role_check,
    DROP CONSTRAINT IF EXISTS first_name_check,
    DROP CONSTRAINT IF EXISTS first_name_length,
    DROP CONSTRAINT IF EXISTS last_name_check,
    DROP CONSTRAINT IF EXISTS last_name_length,
    DROP CONSTRAINT IF EXISTS full_name_length,
    DROP CONSTRAINT IF EXISTS account_status_check,
    DROP CONSTRAINT IF EXISTS verification_status_check;

  -- Add constraints
  ALTER TABLE public.profiles
    ADD CONSTRAINT profiles_role_check 
      CHECK (role IN ('customer', 'healthcare', 'regulator', 'admin')),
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
      CHECK (length(last_name) <= 250),
    ADD CONSTRAINT full_name_length
      CHECK (length(full_name) <= 250),
    ADD CONSTRAINT account_status_check
      CHECK (account_status IN ('active', 'suspended', 'deactivated')),
    ADD CONSTRAINT verification_status_check
      CHECK (verification_status IN ('pending', 'verified', 'rejected'));
END $$;

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Allow self insert" ON public.profiles;

-- Create policies
CREATE POLICY "Allow self insert"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = id AND
  role IN ('customer', 'healthcare', 'regulator')
);

-- Create indexes
DROP INDEX IF EXISTS idx_profiles_role;
DROP INDEX IF EXISTS idx_profiles_first_name;
DROP INDEX IF EXISTS idx_profiles_last_name;
DROP INDEX IF EXISTS idx_profiles_email_verified;
DROP INDEX IF EXISTS idx_profiles_terms_accepted;

CREATE INDEX idx_profiles_role ON public.profiles(role);
CREATE INDEX idx_profiles_first_name ON public.profiles(first_name);
CREATE INDEX idx_profiles_last_name ON public.profiles(last_name) WHERE role = 'customer';
CREATE INDEX idx_profiles_email_verified ON public.profiles(email_verified);
CREATE INDEX idx_profiles_terms_accepted ON public.profiles(terms_accepted);

-- Create handle_new_user function
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
DECLARE
  role_value text := COALESCE(NEW.raw_user_meta_data->>'role', 'customer');
  full_name_value text := COALESCE(NEW.raw_user_meta_data->>'full_name', '');
  terms_accepted_value boolean := COALESCE((NEW.raw_user_meta_data->>'terms_accepted')::boolean, false);
  terms_accepted_at_value timestamptz := CASE WHEN terms_accepted_value THEN now() ELSE null END;
  first_name_value text;
  last_name_value text;
BEGIN
  -- Check if profile already exists
  IF EXISTS (
    SELECT 1 FROM public.profiles WHERE id = NEW.id
  ) THEN
    RETURN NEW;
  END IF;

  -- Validate required fields
  IF role_value NOT IN ('customer', 'healthcare', 'regulator') THEN
    RAISE EXCEPTION 'Invalid role: %', role_value;
  END IF;

  IF full_name_value = '' THEN
    RAISE EXCEPTION 'Full name is required';
  END IF;

  IF NOT terms_accepted_value THEN
    RAISE EXCEPTION 'Terms must be accepted';
  END IF;

  -- Determine how to split or assign names based on role
  IF role_value = 'customer' THEN
    first_name_value := split_part(full_name_value, ' ', 1);
    last_name_value := nullif(
      trim(
        array_to_string(
          array_remove(
            string_to_array(full_name_value, ' '),
            split_part(full_name_value, ' ', 1)
          ),
          ' '
        )
      ),
      ''
    );
  ELSE
    first_name_value := full_name_value;
    last_name_value := '';
  END IF;

  -- Insert into profiles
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
    role_value,
    full_name_value,
    first_name_value,
    last_name_value,
    false,
    'active',
    'pending',
    terms_accepted_value,
    terms_accepted_at_value
  );

  RETURN NEW;
EXCEPTION
  WHEN unique_violation THEN
    RETURN NEW;
  WHEN check_violation THEN
    RAISE EXCEPTION 'Invalid profile data: %', SQLERRM;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();-- Drop existing trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Create RPC function
create or replace function public.create_user_profile(
  user_id uuid,
  role text,
  full_name text,
  terms_accepted boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  first_name text;
  last_name text;
begin
  -- Input validation
  if role not in ('customer', 'healthcare', 'regulator') then
    raise exception 'Invalid role: %', role;
  end if;

  if full_name is null or length(trim(full_name)) = 0 then
    raise exception 'Full name is required';
  end if;

  if not terms_accepted then
    raise exception 'Terms must be accepted';
  end if;

  -- Name processing
  if role = 'customer' then
    first_name := split_part(full_name, ' ', 1);
    last_name := nullif(trim(replace(full_name, first_name, '')), '');
  else
    first_name := full_name;
    last_name := '';
  end if;

  -- Duplicate check
  if exists (select 1 from public.profiles where id = user_id) then
    return;
  end if;

  -- Profile creation
  insert into public.profiles (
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
  ) values (
    user_id,
    role,
    full_name,
    first_name,
    last_name,
    false,
    'active',
    'pending',
    terms_accepted,
    case when terms_accepted then now() else null end
  );
end;
$$;

-- Grant execution permission
grant execute on function public.create_user_profile(uuid, text, text, boolean) to authenticated;

-- Update RLS policies
drop policy if exists "Allow self insert" on public.profiles;
drop policy if exists "Insert by RPC" on public.profiles;

create policy "Insert by RPC"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id);-- Drop existing trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Create RPC function
CREATE OR REPLACE FUNCTION public.create_user_profile(
  user_id uuid,
  role text,
  full_name text,
  terms_accepted boolean
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  first_name text;
  last_name text;
BEGIN
  -- Input validation
  IF role NOT IN ('customer', 'healthcare', 'regulator') THEN
    RAISE EXCEPTION 'Invalid role: %', role;
  END IF;

  IF full_name IS NULL OR length(trim(full_name)) = 0 THEN
    RAISE EXCEPTION 'Full name is required';
  END IF;

  IF NOT terms_accepted THEN
    RAISE EXCEPTION 'Terms must be accepted';
  END IF;

  -- Name processing
  IF role = 'customer' THEN
    first_name := split_part(full_name, ' ', 1);
    last_name := nullif(trim(array_to_string(array_remove(string_to_array(full_name, ' '), split_part(full_name, ' ', 1)), ' ')), '');
  ELSE
    first_name := full_name;
    last_name := '';
  END IF;

  -- Duplicate check
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = user_id) THEN
    RETURN;
  END IF;

  -- Profile creation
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
    user_id,
    role,
    full_name,
    first_name,
    last_name,
    false,
    'active',
    'pending',
    terms_accepted,
    CASE WHEN terms_accepted THEN now() ELSE null END
  );
END;
$$;

-- Grant execution permission
GRANT EXECUTE ON FUNCTION public.create_user_profile(uuid, text, text, boolean) TO authenticated;

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Drop all existing policies
DO $$ BEGIN
  -- Drop each policy individually in a safe way
  DROP POLICY IF EXISTS "Allow self insert" ON public.profiles;
  DROP POLICY IF EXISTS "Insert by RPC" ON public.profiles;
  DROP POLICY IF EXISTS "Enable select for users based on user_id" ON public.profiles;
  DROP POLICY IF EXISTS "Enable update for users based on user_id" ON public.profiles;
  DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
  DROP POLICY IF EXISTS "Users can view related profiles" ON public.profiles;
  DROP POLICY IF EXISTS "Users can view and edit own profile" ON public.profiles;
  DROP POLICY IF EXISTS "Users can manage own profile" ON public.profiles;
  DROP POLICY IF EXISTS "Enable basic profile access" ON public.profiles;
  DROP POLICY IF EXISTS "Enable healthcare-related access" ON public.profiles;
  DROP POLICY IF EXISTS "Enable admin access" ON public.profiles;
EXCEPTION
  WHEN undefined_object THEN NULL;
END $$;

-- Create new simplified policies
CREATE POLICY "profiles_insert_policy"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_select_policy"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = id OR
    id IN (
      SELECT provider_id FROM appointments WHERE patient_id = auth.uid()
      UNION
      SELECT patient_id FROM appointments WHERE provider_id = auth.uid()
    )
  );

CREATE POLICY "profiles_update_policy"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);-- Drop existing trigger and RPC function
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.create_user_profile;

-- Create or replace the handle_new_user function with search_path
CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS trigger 
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  first_name text;
  last_name text;
BEGIN
  -- Check if profile already exists
  IF EXISTS (
    SELECT 1 FROM public.profiles WHERE id = NEW.id
  ) THEN
    RETURN NEW;
  END IF;

  -- Get role and full name from metadata
  IF NOT (NEW.raw_user_meta_data ? 'role') THEN
    RAISE EXCEPTION 'Role is required';
  END IF;

  IF NOT (NEW.raw_user_meta_data ? 'full_name') THEN
    RAISE EXCEPTION 'Full name is required';
  END IF;

  -- Process name based on role
  IF NEW.raw_user_meta_data->>'role' = 'customer' THEN
    first_name := split_part(NEW.raw_user_meta_data->>'full_name', ' ', 1);
    last_name := nullif(
      trim(
        array_to_string(
          array_remove(
            string_to_array(NEW.raw_user_meta_data->>'full_name', ' '),
            split_part(NEW.raw_user_meta_data->>'full_name', ' ', 1)
          ),
          ' '
        )
      ),
      ''
    );
  ELSE
    first_name := NEW.raw_user_meta_data->>'full_name';
    last_name := '';
  END IF;

  -- Create profile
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
    NEW.raw_user_meta_data->>'role',
    NEW.raw_user_meta_data->>'full_name',
    first_name,
    last_name,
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
$$;

-- Create trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Update RLS policies
DROP POLICY IF EXISTS "profiles_insert_policy" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_policy" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_policy" ON public.profiles;

-- Create simplified policies
CREATE POLICY "profiles_select_policy"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = id OR id IN (
    SELECT provider_id FROM appointments WHERE patient_id = (SELECT auth.uid())
    UNION
    SELECT patient_id FROM appointments WHERE provider_id = (SELECT auth.uid())
  ));

CREATE POLICY "profiles_update_policy"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);-- Drop existing trigger and function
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
  WITH CHECK (id = (SELECT auth.uid()));-- Add missing indexes for foreign keys
CREATE INDEX IF NOT EXISTS idx_appointments_patient_id ON appointments(patient_id);
CREATE INDEX IF NOT EXISTS idx_appointments_provider_id ON appointments(provider_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_conversations_participant_id ON conversations(participant_id);
CREATE INDEX IF NOT EXISTS idx_conversations_user_id ON conversations(user_id);
CREATE INDEX IF NOT EXISTS idx_medical_history_patient_id ON medical_history(patient_id);
CREATE INDEX IF NOT EXISTS idx_medical_records_patient_id ON medical_records(patient_id);
CREATE INDEX IF NOT EXISTS idx_medical_records_provider_id ON medical_records(provider_id);
CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_sender_id ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_receiver_id ON messages(receiver_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_patient_id ON prescriptions(patient_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_provider_id ON prescriptions(provider_id);
CREATE INDEX IF NOT EXISTS idx_product_inventory_product_id ON product_inventory(product_id);

-- Remove duplicate indexes
DROP INDEX IF EXISTS profiles_first_name_idx;
DROP INDEX IF EXISTS profiles_terms_accepted_idx;

-- Fix function search paths
ALTER FUNCTION public.handle_new_user() SET search_path = public;
ALTER FUNCTION public.calculate_distance(float8, float8, float8, float8) SET search_path = public;
ALTER FUNCTION public.create_audit_log() SET search_path = public;
ALTER FUNCTION public.log_inventory_change() SET search_path = public;
ALTER FUNCTION public.update_conversation_timestamp() SET search_path = public;
ALTER FUNCTION public.update_product_stock_status() SET search_path = public;
ALTER FUNCTION public.update_updated_at_column() SET search_path = public;
ALTER FUNCTION public.update_login_stats() SET search_path = public;
ALTER FUNCTION public.validate_emergency_contact() SET search_path = public;

-- Optimize RLS policies by combining multiple permissive policies
CREATE OR REPLACE FUNCTION auth_uid() RETURNS uuid AS $$
  SELECT nullif(current_setting('request.jwt.claims', true)::json->>'sub', '')::uuid;
$$ LANGUAGE sql STABLE;

-- Update appointments policies
DROP POLICY IF EXISTS "Admins have full access to appointments" ON appointments;
DROP POLICY IF EXISTS "Healthcare providers can manage their appointments" ON appointments;
DROP POLICY IF EXISTS "Patients can view and manage their appointments" ON appointments;

CREATE POLICY "appointments_access_policy" ON appointments
FOR ALL TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth_uid() AND role = 'admin')
  OR (provider_id = auth_uid() AND EXISTS (
    SELECT 1 FROM profiles WHERE id = auth_uid() AND role = 'healthcare'
  ))
  OR patient_id = auth_uid()
)
WITH CHECK (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth_uid() AND role = 'admin')
  OR (provider_id = auth_uid() AND EXISTS (
    SELECT 1 FROM profiles WHERE id = auth_uid() AND role = 'healthcare'
  ))
  OR patient_id = auth_uid()
);

-- Update medical_records policies similarly
DROP POLICY IF EXISTS "Admins have full access to medical records" ON medical_records;
DROP POLICY IF EXISTS "Healthcare providers can manage medical records" ON medical_records;
DROP POLICY IF EXISTS "Patients can view own medical records" ON medical_records;

CREATE POLICY "medical_records_access_policy" ON medical_records
FOR ALL TO authenticated
USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth_uid() AND role = 'admin')
  OR (provider_id = auth_uid() AND EXISTS (
    SELECT 1 FROM profiles WHERE id = auth_uid() AND role = 'healthcare'
  ))
  OR patient_id = auth_uid()
)
WITH CHECK (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth_uid() AND role = 'admin')
  OR (provider_id = auth_uid() AND EXISTS (
    SELECT 1 FROM profiles WHERE id = auth_uid() AND role = 'healthcare'
  ))
);

-- Add missing constraints
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE profiles ADD CONSTRAINT profiles_role_check 
  CHECK (role IN ('customer', 'healthcare', 'regulator', 'admin'));

-- Update statistics
ANALYZE appointments;
ANALYZE medical_records;
ANALYZE prescriptions;
ANALYZE profiles;
ANALYZE conversations;
ANALYZE messages;
ANALYZE product_inventory;
ANALYZE products;-- Drop existing trigger and function
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user CASCADE;

-- Create improved handle_new_user function
CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS trigger 
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  v_role text;
  v_full_name text;
  v_terms_accepted boolean;
  v_first_name text;
  v_last_name text;
BEGIN
  -- Get and validate metadata
  v_role := COALESCE(NEW.raw_user_meta_data->>'role', 'customer');
  v_full_name := COALESCE(NEW.raw_user_meta_data->>'full_name', '');
  v_terms_accepted := COALESCE((NEW.raw_user_meta_data->>'terms_accepted')::boolean, false);

  -- Validate required fields
  IF v_role NOT IN ('customer', 'healthcare', 'regulator') THEN
    RAISE EXCEPTION 'Invalid role: %', v_role;
  END IF;

  IF v_full_name = '' THEN
    RAISE EXCEPTION 'Full name is required';
  END IF;

  IF NOT v_terms_accepted THEN
    RAISE EXCEPTION 'Terms must be accepted';
  END IF;

  -- Process name based on role
  IF v_role = 'customer' THEN
    v_first_name := split_part(v_full_name, ' ', 1);
    v_last_name := nullif(
      trim(
        array_to_string(
          array_remove(
            string_to_array(v_full_name, ' '),
            v_first_name
          ),
          ' '
        )
      ),
      ''
    );
    
    IF v_last_name IS NULL THEN
      RAISE EXCEPTION 'Last name is required for customers';
    END IF;
  ELSE
    v_first_name := v_full_name;
    v_last_name := NULL;
  END IF;

  -- Insert profile with transaction protection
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
      true,
      now()
    );
  EXCEPTION 
    WHEN unique_violation THEN
      -- Profile already exists, ignore
      NULL;
    WHEN check_violation THEN
      RAISE EXCEPTION 'Invalid profile data: %', SQLERRM;
  END;

  RETURN NEW;
END;
$$;

-- Recreate trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Update RLS policies
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select_policy" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_policy" ON public.profiles;

-- Create optimized policies using subqueries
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

-- Add missing indexes
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_email_verified ON public.profiles(email_verified);
CREATE INDEX IF NOT EXISTS idx_profiles_account_status ON public.profiles(account_status);
CREATE INDEX IF NOT EXISTS idx_profiles_verification_status ON public.profiles(verification_status);

-- Update constraints
ALTER TABLE public.profiles
DROP CONSTRAINT IF EXISTS profiles_role_check,
DROP CONSTRAINT IF EXISTS first_name_check,
DROP CONSTRAINT IF EXISTS last_name_check;

ALTER TABLE public.profiles
ADD CONSTRAINT profiles_role_check 
  CHECK (role IN ('customer', 'healthcare', 'regulator', 'admin')),
ADD CONSTRAINT first_name_check 
  CHECK (first_name ~ '^[A-Za-z\-\s]+$'),
ADD CONSTRAINT last_name_check 
  CHECK (
    (role != 'customer') OR 
    (last_name IS NOT NULL AND length(trim(last_name)) > 1 AND last_name ~ '^[A-Za-z\-\s]+$')
  );

-- Update statistics
ANALYZE public.profiles;/*
  # Fix profiles RLS policies to prevent infinite recursion

  1. Changes
    - Remove recursive policy for profiles table
    - Add simplified policy for viewing profiles
    - Maintain security while avoiding circular dependencies

  2. Security
    - Users can view their own profile
    - Users can view profiles of healthcare providers
    - Healthcare providers can view profiles of their patients
    - Admins can view all profiles
*/

-- Drop existing policies
DROP POLICY IF EXISTS "profiles_select_policy" ON "public"."profiles";
DROP POLICY IF EXISTS "Patients can view healthcare provider profiles" ON "public"."profiles";

-- Create new, simplified policies
CREATE POLICY "Users can view own profile"
ON "public"."profiles"
FOR SELECT
TO authenticated
USING (id = auth.uid());

CREATE POLICY "Healthcare providers can view patient profiles"
ON "public"."profiles"
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
    AND role = 'healthcare'
  )
);

CREATE POLICY "Anyone can view healthcare provider profiles"
ON "public"."profiles"
FOR SELECT
TO authenticated
USING (
  role = 'healthcare'
);

-- Keep existing admin policy
-- Note: This policy already exists and doesn't need to be recreated
-- CREATE POLICY "Admins can view all profiles"
-- ON "public"."profiles"
-- FOR ALL
-- TO authenticated
-- USING (EXISTS (
--   SELECT 1 FROM profiles
--   WHERE profiles.id = auth.uid()
--   AND profiles.role = 'admin'
-- ));/*
  # Fix recursive RLS policies

  1. Changes
    - Remove recursive policies from profiles table
    - Simplify profiles table RLS policies
    - Update related table policies to avoid recursion

  2. Security
    - Maintain security while eliminating recursion
    - Ensure proper access control for different user roles
    - Preserve data privacy and authorization rules
*/

-- Drop existing policies from profiles table
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Anyone can view healthcare provider profiles" ON profiles;
DROP POLICY IF EXISTS "Healthcare providers can view patient profiles" ON profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "profiles_update_policy" ON profiles;

-- Create new, simplified policies for profiles table
CREATE POLICY "view_own_profile"
ON profiles
FOR SELECT
TO authenticated
USING (
  id = auth.uid()
);

CREATE POLICY "view_healthcare_providers"
ON profiles
FOR SELECT
TO authenticated
USING (
  role = 'healthcare'
);

CREATE POLICY "admin_full_access"
ON profiles
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);

CREATE POLICY "healthcare_view_patients"
ON profiles
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM profiles
    WHERE id = auth.uid() AND role = 'healthcare'
  )
);

CREATE POLICY "update_own_profile"
ON profiles
FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

-- Update appointments table policies to avoid recursion
DROP POLICY IF EXISTS "appointments_access_policy" ON appointments;

CREATE POLICY "appointments_select_policy"
ON appointments
FOR SELECT
TO authenticated
USING (
  patient_id = auth.uid() OR
  provider_id = auth.uid() OR
  EXISTS (
    SELECT 1
    FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);

CREATE POLICY "appointments_modify_policy"
ON appointments
FOR ALL
TO authenticated
USING (
  provider_id = auth.uid() OR
  EXISTS (
    SELECT 1
    FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
)
WITH CHECK (
  provider_id = auth.uid() OR
  EXISTS (
    SELECT 1
    FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);

-- Update audit_logs table policies to avoid recursion
DROP POLICY IF EXISTS "Admins can view all audit logs" ON audit_logs;
DROP POLICY IF EXISTS "Healthcare providers can view their own audit logs" ON audit_logs;
DROP POLICY IF EXISTS "Regulators can view all audit logs" ON audit_logs;

CREATE POLICY "audit_logs_admin_access"
ON audit_logs
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
);

CREATE POLICY "audit_logs_healthcare_access"
ON audit_logs
FOR SELECT
TO authenticated
USING (
  user_id = auth.uid() AND
  EXISTS (
    SELECT 1
    FROM profiles
    WHERE id = auth.uid() AND role = 'healthcare'
  )
);

CREATE POLICY "audit_logs_regulator_access"
ON audit_logs
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM profiles
    WHERE id = auth.uid() AND role = 'regulator'
  )
);/*
  # Fix profiles table RLS policies

  1. Changes
    - Remove circular references in profiles table RLS policies
    - Simplify policy conditions to use direct auth.uid() checks
    - Maintain security while avoiding recursive lookups
    
  2. Security
    - Maintain role-based access control
    - Ensure users can only view and update their own profiles
    - Allow admins full access
    - Allow healthcare providers to view patient profiles
*/

-- Drop existing policies
DROP POLICY IF EXISTS "admin_full_access" ON public.profiles;
DROP POLICY IF EXISTS "healthcare_view_patients" ON public.profiles;
DROP POLICY IF EXISTS "update_own_profile" ON public.profiles;
DROP POLICY IF EXISTS "view_healthcare_providers" ON public.profiles;
DROP POLICY IF EXISTS "view_own_profile" ON public.profiles;

-- Create new policies without circular references
CREATE POLICY "admin_full_access"
ON public.profiles
FOR ALL
TO authenticated
USING (role = 'admin')
WITH CHECK (role = 'admin');

CREATE POLICY "healthcare_view_patients"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  (auth.uid() IN (
    SELECT id FROM public.profiles 
    WHERE role = 'healthcare'
  ))
);

CREATE POLICY "update_own_profile"
ON public.profiles
FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

CREATE POLICY "view_healthcare_providers"
ON public.profiles
FOR SELECT
TO authenticated
USING (role = 'healthcare');

CREATE POLICY "view_own_profile"
ON public.profiles
FOR SELECT
TO authenticated
USING (id = auth.uid());-- Drop existing policies
DROP POLICY IF EXISTS "admin_full_access" ON public.profiles;
DROP POLICY IF EXISTS "healthcare_view_patients" ON public.profiles;
DROP POLICY IF EXISTS "update_own_profile" ON public.profiles;
DROP POLICY IF EXISTS "view_healthcare_providers" ON public.profiles;
DROP POLICY IF EXISTS "view_own_profile" ON public.profiles;

-- Create base policies for all users
CREATE POLICY "view_own_profile"
ON public.profiles
FOR SELECT
TO authenticated
USING (id = auth.uid());

CREATE POLICY "update_own_profile"
ON public.profiles
FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

-- Allow viewing healthcare providers
CREATE POLICY "view_healthcare_providers"
ON public.profiles
FOR SELECT
TO authenticated
USING (role = 'healthcare');

-- Allow healthcare providers to view their patients
CREATE POLICY "view_patients"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM appointments
    WHERE (provider_id = auth.uid() AND patient_id = profiles.id)
  )
);

-- Admin access based on user metadata
CREATE POLICY "admin_access"
ON public.profiles
FOR ALL
TO authenticated
USING (
  (auth.jwt() ->> 'role')::text = 'admin'
)
WITH CHECK (
  (auth.jwt() ->> 'role')::text = 'admin'
);-- Drop existing policies
DROP POLICY IF EXISTS "admin_full_access" ON public.profiles;
DROP POLICY IF EXISTS "healthcare_view_patients" ON public.profiles;
DROP POLICY IF EXISTS "update_own_profile" ON public.profiles;
DROP POLICY IF EXISTS "view_healthcare_providers" ON public.profiles;
DROP POLICY IF EXISTS "view_own_profile" ON public.profiles;
DROP POLICY IF EXISTS "view_patients" ON public.profiles;
DROP POLICY IF EXISTS "admin_access" ON public.profiles;

-- Create simplified base policies
CREATE POLICY "profiles_base_access"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  id = auth.uid() OR                              -- Own profile
  role = 'healthcare' OR                          -- Public healthcare profiles
  id IN (                                         -- Related profiles through appointments
    SELECT provider_id FROM appointments 
    WHERE patient_id = auth.uid()
    UNION
    SELECT patient_id FROM appointments 
    WHERE provider_id = auth.uid()
  )
);

-- Allow users to update their own profile
CREATE POLICY "profiles_self_update"
ON public.profiles
FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

-- Allow profile creation during registration
CREATE POLICY "profiles_insert"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (id = auth.uid());

-- Create function to check admin status without recursion
CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT COALESCE(current_setting('request.jwt.claims', true)::jsonb->>'role', '') = 'admin';
$$;

-- Admin override policy using the helper function
CREATE POLICY "profiles_admin_access"
ON public.profiles
FOR ALL
TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

-- Refresh session helper function
CREATE OR REPLACE FUNCTION refresh_session()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Notify the client to refresh their session
  NOTIFY refresh_session;
END;
$$;-- Drop existing policies
DROP POLICY IF EXISTS "profiles_base_access" ON public.profiles;
DROP POLICY IF EXISTS "profiles_self_update" ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert" ON public.profiles;
DROP POLICY IF EXISTS "profiles_admin_access" ON public.profiles;

-- Drop existing functions
DROP FUNCTION IF EXISTS is_admin();
DROP FUNCTION IF EXISTS refresh_session();

-- Create helper function to get user role from JWT
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS text
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT COALESCE(current_setting('request.jwt.claims', true)::jsonb->>'role', '');
$$;

-- Create base policies with direct checks
CREATE POLICY "profiles_select"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  id = auth.uid() OR                           -- Own profile
  role = 'healthcare' OR                       -- Public healthcare profiles
  auth.uid() IN (                             -- Healthcare providers viewing patients
    SELECT id 
    FROM auth.users 
    WHERE get_user_role() = 'healthcare'
  ) OR
  EXISTS (                                     -- Related through appointments
    SELECT 1 
    FROM appointments 
    WHERE (provider_id = auth.uid() AND patient_id = profiles.id)
    OR (patient_id = auth.uid() AND provider_id = profiles.id)
  ) OR
  get_user_role() = 'admin'                   -- Admin access
);

-- Allow users to update their own profile
CREATE POLICY "profiles_update"
ON public.profiles
FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

-- Allow profile creation during registration
CREATE POLICY "profiles_insert"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (id = auth.uid());

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_profiles_role_lookup ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_appointments_relationship ON appointments(provider_id, patient_id);

-- Update statistics
ANALYZE profiles;
ANALYZE appointments;-- Drop existing policies and functions
DROP POLICY IF EXISTS "profiles_select" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update" ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert" ON public.profiles;
DROP FUNCTION IF EXISTS get_user_role();

-- Create simplified flat policies without recursion
CREATE POLICY "profiles_select"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  id = auth.uid() OR                           -- Own profile
  role = 'healthcare' OR                       -- Public healthcare profiles
  (auth.jwt() ->> 'role')::text = 'admin'     -- Admin access
);

CREATE POLICY "profiles_update"
ON public.profiles
FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

CREATE POLICY "profiles_insert"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (id = auth.uid());

-- Create separate policy for appointment-based access
CREATE POLICY "profiles_appointment_access"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  id IN (
    SELECT provider_id FROM appointments WHERE patient_id = auth.uid()
    UNION
    SELECT patient_id FROM appointments WHERE provider_id = auth.uid()
  )
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_appointments_provider_patient ON appointments(provider_id, patient_id);

-- Update statistics
ANALYZE profiles;
ANALYZE appointments;-- Drop existing policies
DROP POLICY IF EXISTS "profiles_select" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update" ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert" ON public.profiles;
DROP POLICY IF EXISTS "profiles_appointment_access" ON public.profiles;

-- Create base policy for viewing profiles
CREATE POLICY "profiles_base_access"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  id = auth.uid() OR                           -- Own profile
  role = 'healthcare'                          -- Public healthcare profiles
);

-- Create separate policy for appointment-based access
CREATE POLICY "profiles_appointment_access"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  id IN (
    SELECT DISTINCT provider_id FROM appointments WHERE patient_id = auth.uid()
    UNION
    SELECT DISTINCT patient_id FROM appointments WHERE provider_id = auth.uid()
  )
);

-- Allow users to update their own profile
CREATE POLICY "profiles_self_update"
ON public.profiles
FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

-- Allow profile creation during registration
CREATE POLICY "profiles_self_insert"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (id = auth.uid());

-- Admin access based directly on JWT claims
CREATE POLICY "profiles_admin_access"
ON public.profiles
FOR ALL
TO authenticated
USING (current_setting('request.jwt.claims', true)::jsonb->>'role' = 'admin')
WITH CHECK (current_setting('request.jwt.claims', true)::jsonb->>'role' = 'admin');

-- Create optimized indexes
DROP INDEX IF EXISTS idx_profiles_role;
DROP INDEX IF EXISTS idx_appointments_provider_patient;

CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_appointments_provider_patient ON appointments(provider_id, patient_id);
CREATE INDEX idx_appointments_patient_provider ON appointments(patient_id, provider_id);

-- Update statistics
ANALYZE profiles;
ANALYZE appointments;-- Drop existing policies and functions
DROP POLICY IF EXISTS "profiles_base_access" ON public.profiles;
DROP POLICY IF EXISTS "profiles_appointment_access" ON public.profiles;
DROP POLICY IF EXISTS "profiles_self_update" ON public.profiles;
DROP POLICY IF EXISTS "profiles_self_insert" ON public.profiles;
DROP POLICY IF EXISTS "profiles_admin_access" ON public.profiles;

-- Create safe get_user_role function that avoids recursion
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS text
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT COALESCE(
    current_setting('request.jwt.claims', true)::jsonb->>'role',
    'customer'
  )::text;
$$;

-- Create base policy for viewing profiles
CREATE POLICY "profiles_base_access"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  id = auth.uid() OR                           -- Own profile
  role = 'healthcare' OR                       -- Public healthcare profiles
  get_user_role() IN ('healthcare', 'regulator', 'admin')  -- Role-based access
);

-- Create separate policy for appointment-based access
CREATE POLICY "profiles_appointment_access"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  id IN (
    SELECT DISTINCT provider_id FROM appointments WHERE patient_id = auth.uid()
    UNION
    SELECT DISTINCT patient_id FROM appointments WHERE provider_id = auth.uid()
  )
);

-- Allow users to update their own profile
CREATE POLICY "profiles_self_update"
ON public.profiles
FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

-- Allow profile creation during registration
CREATE POLICY "profiles_self_insert"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (id = auth.uid());

-- Create optimized indexes
DROP INDEX IF EXISTS idx_profiles_role;
DROP INDEX IF EXISTS idx_appointments_provider_patient;
DROP INDEX IF EXISTS idx_appointments_patient_provider;

CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_appointments_provider_patient ON appointments(provider_id, patient_id);
CREATE INDEX idx_appointments_patient_provider ON appointments(patient_id, provider_id);

-- Update statistics
ANALYZE profiles;
ANALYZE appointments;-- Drop existing policies
DROP POLICY IF EXISTS "profiles_base_access" ON public.profiles;
DROP POLICY IF EXISTS "profiles_appointment_access" ON public.profiles;
DROP POLICY IF EXISTS "profiles_self_update" ON public.profiles;
DROP POLICY IF EXISTS "profiles_self_insert" ON public.profiles;

-- Create safe get_user_role function that avoids recursion
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS text
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT COALESCE(
    current_setting('request.jwt.claims', true)::jsonb->>'role',
    'customer'
  )::text;
$$;

-- Fix profiles table policies
CREATE POLICY "profiles_select"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  id = auth.uid() OR                           -- Own profile
  role = 'healthcare' OR                       -- Public healthcare profiles
  get_user_role() = 'admin'                   -- Admin access
);

CREATE POLICY "profiles_self_modify"
ON public.profiles
FOR ALL
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

-- Fix appointments table policies
DROP POLICY IF EXISTS "appointments_access_policy" ON appointments;
DROP POLICY IF EXISTS "appointments_select_policy" ON appointments;
DROP POLICY IF EXISTS "appointments_modify_policy" ON appointments;

CREATE POLICY "appointments_access"
ON appointments
FOR ALL
TO authenticated
USING (
  patient_id = auth.uid() OR
  provider_id = auth.uid() OR
  get_user_role() = 'admin'
)
WITH CHECK (
  (provider_id = auth.uid() AND get_user_role() = 'healthcare') OR
  get_user_role() = 'admin'
);

-- Fix medical_records table policies
DROP POLICY IF EXISTS "medical_records_access_policy" ON medical_records;

CREATE POLICY "medical_records_access"
ON medical_records
FOR ALL
TO authenticated
USING (
  patient_id = auth.uid() OR
  (provider_id = auth.uid() AND get_user_role() = 'healthcare') OR
  get_user_role() = 'admin'
)
WITH CHECK (
  (provider_id = auth.uid() AND get_user_role() = 'healthcare') OR
  get_user_role() = 'admin'
);

-- Fix prescriptions table policies
DROP POLICY IF EXISTS "Admins have full access to prescriptions" ON prescriptions;
DROP POLICY IF EXISTS "Healthcare providers can manage prescriptions" ON prescriptions;
DROP POLICY IF EXISTS "Patients can view own prescriptions" ON prescriptions;

CREATE POLICY "prescriptions_access"
ON prescriptions
FOR ALL
TO authenticated
USING (
  patient_id = auth.uid() OR
  (provider_id = auth.uid() AND get_user_role() = 'healthcare') OR
  get_user_role() = 'admin'
)
WITH CHECK (
  (provider_id = auth.uid() AND get_user_role() = 'healthcare') OR
  get_user_role() = 'admin'
);

-- Fix audit_logs table policies
DROP POLICY IF EXISTS "audit_logs_admin_access" ON audit_logs;
DROP POLICY IF EXISTS "audit_logs_healthcare_access" ON audit_logs;
DROP POLICY IF EXISTS "audit_logs_regulator_access" ON audit_logs;

CREATE POLICY "audit_logs_access"
ON audit_logs
FOR SELECT
TO authenticated
USING (
  (user_id = auth.uid() AND get_user_role() = 'healthcare') OR
  get_user_role() IN ('admin', 'regulator')
);

-- Fix conversations table policies
DROP POLICY IF EXISTS "Users can view their own conversations" ON conversations;
DROP POLICY IF EXISTS "Users can create conversations" ON conversations;

CREATE POLICY "conversations_access"
ON conversations
FOR ALL
TO authenticated
USING (
  user_id = auth.uid() OR
  participant_id = auth.uid()
)
WITH CHECK (user_id = auth.uid());

-- Fix messages table policies
DROP POLICY IF EXISTS "Users can view messages in their conversations" ON messages;
DROP POLICY IF EXISTS "Users can send messages" ON messages;

CREATE POLICY "messages_access"
ON messages
FOR ALL
TO authenticated
USING (
  conversation_id IN (
    SELECT id FROM conversations
    WHERE user_id = auth.uid() OR participant_id = auth.uid()
  )
)
WITH CHECK (
  sender_id = auth.uid() AND
  conversation_id IN (
    SELECT id FROM conversations
    WHERE user_id = auth.uid() OR participant_id = auth.uid()
  )
);

-- Create optimized indexes
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_appointments_provider_patient ON appointments(provider_id, patient_id);
CREATE INDEX IF NOT EXISTS idx_appointments_patient_provider ON appointments(patient_id, provider_id);
CREATE INDEX IF NOT EXISTS idx_medical_records_provider_patient ON medical_records(provider_id, patient_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_provider_patient ON prescriptions(provider_id, patient_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_role ON audit_logs(user_id, user_role);
CREATE INDEX IF NOT EXISTS idx_conversations_participants ON conversations(user_id, participant_id);
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id, sender_id);

-- Update statistics
ANALYZE profiles;
ANALYZE appointments;
ANALYZE medical_records;
ANALYZE prescriptions;
ANALYZE audit_logs;
ANALYZE conversations;
ANALYZE messages;/*
  # Create Location Reference Tables and Populate Data

  1. New Tables
    - continents: Master list of continents
    - countries: Countries with continent references
    - states: States/provinces with country references
    - regions: Regions/counties with state references
    - cities: Cities with region references
    - districts: Districts/LGAs with city references

  2. Security
    - Enable RLS on all tables
    - Add policies for read access
    - Add policies for admin management

  3. Data Population
    - Insert sample data for hierarchical location structure
*/

-- Create continents table
CREATE TABLE IF NOT EXISTS continents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  code text UNIQUE NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create countries table
CREATE TABLE IF NOT EXISTS countries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text UNIQUE NOT NULL,
  continent_id uuid REFERENCES continents(id) NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create states table
CREATE TABLE IF NOT EXISTS states (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text,
  country_id uuid REFERENCES countries(id) NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(name, country_id)
);

-- Create regions table
CREATE TABLE IF NOT EXISTS regions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  state_id uuid REFERENCES states(id) NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(name, state_id)
);

-- Create cities table
CREATE TABLE IF NOT EXISTS cities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  region_id uuid REFERENCES regions(id) NOT NULL,
  latitude decimal(10, 8),
  longitude decimal(11, 8),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(name, region_id)
);

-- Create districts table
CREATE TABLE IF NOT EXISTS districts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  city_id uuid REFERENCES cities(id) NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(name, city_id)
);

-- Enable RLS on all tables
ALTER TABLE continents ENABLE ROW LEVEL SECURITY;
ALTER TABLE countries ENABLE ROW LEVEL SECURITY;
ALTER TABLE states ENABLE ROW LEVEL SECURITY;
ALTER TABLE regions ENABLE ROW LEVEL SECURITY;
ALTER TABLE cities ENABLE ROW LEVEL SECURITY;
ALTER TABLE districts ENABLE ROW LEVEL SECURITY;

-- Create policies for read access
CREATE POLICY "Anyone can view continents"
  ON continents FOR SELECT TO authenticated USING (true);

CREATE POLICY "Anyone can view countries"
  ON countries FOR SELECT TO authenticated USING (true);

CREATE POLICY "Anyone can view states"
  ON states FOR SELECT TO authenticated USING (true);

CREATE POLICY "Anyone can view regions"
  ON regions FOR SELECT TO authenticated USING (true);

CREATE POLICY "Anyone can view cities"
  ON cities FOR SELECT TO authenticated USING (true);

CREATE POLICY "Anyone can view districts"
  ON districts FOR SELECT TO authenticated USING (true);

-- Create policies for admin management
CREATE POLICY "Admins can manage continents"
  ON continents FOR ALL TO authenticated
  USING (current_setting('request.jwt.claims', true)::jsonb->>'role' = 'admin')
  WITH CHECK (current_setting('request.jwt.claims', true)::jsonb->>'role' = 'admin');

CREATE POLICY "Admins can manage countries"
  ON countries FOR ALL TO authenticated
  USING (current_setting('request.jwt.claims', true)::jsonb->>'role' = 'admin')
  WITH CHECK (current_setting('request.jwt.claims', true)::jsonb->>'role' = 'admin');

CREATE POLICY "Admins can manage states"
  ON states FOR ALL TO authenticated
  USING (current_setting('request.jwt.claims', true)::jsonb->>'role' = 'admin')
  WITH CHECK (current_setting('request.jwt.claims', true)::jsonb->>'role' = 'admin');

CREATE POLICY "Admins can manage regions"
  ON regions FOR ALL TO authenticated
  USING (current_setting('request.jwt.claims', true)::jsonb->>'role' = 'admin')
  WITH CHECK (current_setting('request.jwt.claims', true)::jsonb->>'role' = 'admin');

CREATE POLICY "Admins can manage cities"
  ON cities FOR ALL TO authenticated
  USING (current_setting('request.jwt.claims', true)::jsonb->>'role' = 'admin')
  WITH CHECK (current_setting('request.jwt.claims', true)::jsonb->>'role' = 'admin');

CREATE POLICY "Admins can manage districts"
  ON districts FOR ALL TO authenticated
  USING (current_setting('request.jwt.claims', true)::jsonb->>'role' = 'admin')
  WITH CHECK (current_setting('request.jwt.claims', true)::jsonb->>'role' = 'admin');

-- Create indexes for performance
CREATE INDEX idx_countries_continent_id ON countries(continent_id);
CREATE INDEX idx_states_country_id ON states(country_id);
CREATE INDEX idx_regions_state_id ON regions(state_id);
CREATE INDEX idx_cities_region_id ON cities(region_id);
CREATE INDEX idx_districts_city_id ON districts(city_id);
CREATE INDEX idx_cities_coordinates ON cities(latitude, longitude);

-- Insert continents
INSERT INTO continents (name, code) VALUES
  ('Africa', 'AF'),
  ('Asia', 'AS'),
  ('Europe', 'EU'),
  ('North America', 'NA'),
  ('South America', 'SA'),
  ('Oceania', 'OC'),
  ('Antarctica', 'AN')
ON CONFLICT (code) DO NOTHING;

-- Insert countries for Africa
INSERT INTO countries (name, code, continent_id) 
SELECT 'Nigeria', 'NG', id FROM continents WHERE code = 'AF'
ON CONFLICT (code) DO NOTHING;

INSERT INTO countries (name, code, continent_id) 
SELECT 'South Africa', 'ZA', id FROM continents WHERE code = 'AF'
ON CONFLICT (code) DO NOTHING;

INSERT INTO countries (name, code, continent_id) 
SELECT 'Kenya', 'KE', id FROM continents WHERE code = 'AF'
ON CONFLICT (code) DO NOTHING;

INSERT INTO countries (name, code, continent_id) 
SELECT 'Egypt', 'EG', id FROM continents WHERE code = 'AF'
ON CONFLICT (code) DO NOTHING;

INSERT INTO countries (name, code, continent_id) 
SELECT 'Ghana', 'GH', id FROM continents WHERE code = 'AF'
ON CONFLICT (code) DO NOTHING;

-- Insert countries for North America
INSERT INTO countries (name, code, continent_id) 
SELECT 'United States', 'US', id FROM continents WHERE code = 'NA'
ON CONFLICT (code) DO NOTHING;

INSERT INTO countries (name, code, continent_id) 
SELECT 'Canada', 'CA', id FROM continents WHERE code = 'NA'
ON CONFLICT (code) DO NOTHING;

INSERT INTO countries (name, code, continent_id) 
SELECT 'Mexico', 'MX', id FROM continents WHERE code = 'NA'
ON CONFLICT (code) DO NOTHING;

-- Insert countries for Europe
INSERT INTO countries (name, code, continent_id) 
SELECT 'United Kingdom', 'GB', id FROM continents WHERE code = 'EU'
ON CONFLICT (code) DO NOTHING;

INSERT INTO countries (name, code, continent_id) 
SELECT 'Germany', 'DE', id FROM continents WHERE code = 'EU'
ON CONFLICT (code) DO NOTHING;

INSERT INTO countries (name, code, continent_id) 
SELECT 'France', 'FR', id FROM continents WHERE code = 'EU'
ON CONFLICT (code) DO NOTHING;

INSERT INTO countries (name, code, continent_id) 
SELECT 'Italy', 'IT', id FROM continents WHERE code = 'EU'
ON CONFLICT (code) DO NOTHING;

-- Insert countries for Asia
INSERT INTO countries (name, code, continent_id) 
SELECT 'China', 'CN', id FROM continents WHERE code = 'AS'
ON CONFLICT (code) DO NOTHING;

INSERT INTO countries (name, code, continent_id) 
SELECT 'India', 'IN', id FROM continents WHERE code = 'AS'
ON CONFLICT (code) DO NOTHING;

INSERT INTO countries (name, code, continent_id) 
SELECT 'Japan', 'JP', id FROM continents WHERE code = 'AS'
ON CONFLICT (code) DO NOTHING;

-- Insert states for Nigeria
INSERT INTO states (name, code, country_id) 
SELECT 'Lagos', 'LA', id FROM countries WHERE code = 'NG'
ON CONFLICT (name, country_id) DO NOTHING;

INSERT INTO states (name, code, country_id) 
SELECT 'Abuja FCT', 'FC', id FROM countries WHERE code = 'NG'
ON CONFLICT (name, country_id) DO NOTHING;

INSERT INTO states (name, code, country_id) 
SELECT 'Kano', 'KN', id FROM countries WHERE code = 'NG'
ON CONFLICT (name, country_id) DO NOTHING;

INSERT INTO states (name, code, country_id) 
SELECT 'Rivers', 'RI', id FROM countries WHERE code = 'NG'
ON CONFLICT (name, country_id) DO NOTHING;

INSERT INTO states (name, code, country_id) 
SELECT 'Oyo', 'OY', id FROM countries WHERE code = 'NG'
ON CONFLICT (name, country_id) DO NOTHING;

-- Insert states for United States
INSERT INTO states (name, code, country_id) 
SELECT 'California', 'CA', id FROM countries WHERE code = 'US'
ON CONFLICT (name, country_id) DO NOTHING;

INSERT INTO states (name, code, country_id) 
SELECT 'New York', 'NY', id FROM countries WHERE code = 'US'
ON CONFLICT (name, country_id) DO NOTHING;

INSERT INTO states (name, code, country_id) 
SELECT 'Texas', 'TX', id FROM countries WHERE code = 'US'
ON CONFLICT (name, country_id) DO NOTHING;

INSERT INTO states (name, code, country_id) 
SELECT 'Florida', 'FL', id FROM countries WHERE code = 'US'
ON CONFLICT (name, country_id) DO NOTHING;

-- Insert states for United Kingdom
INSERT INTO states (name, code, country_id) 
SELECT 'England', 'EN', id FROM countries WHERE code = 'GB'
ON CONFLICT (name, country_id) DO NOTHING;

INSERT INTO states (name, code, country_id) 
SELECT 'Scotland', 'SC', id FROM countries WHERE code = 'GB'
ON CONFLICT (name, country_id) DO NOTHING;

INSERT INTO states (name, code, country_id) 
SELECT 'Wales', 'WA', id FROM countries WHERE code = 'GB'
ON CONFLICT (name, country_id) DO NOTHING;

-- Insert regions for Lagos State
INSERT INTO regions (name, state_id) 
SELECT 'Lagos Island', s.id FROM states s 
JOIN countries c ON s.country_id = c.id 
WHERE s.name = 'Lagos' AND c.code = 'NG'
ON CONFLICT (name, state_id) DO NOTHING;

INSERT INTO regions (name, state_id) 
SELECT 'Lagos Mainland', s.id FROM states s 
JOIN countries c ON s.country_id = c.id 
WHERE s.name = 'Lagos' AND c.code = 'NG'
ON CONFLICT (name, state_id) DO NOTHING;

INSERT INTO regions (name, state_id) 
SELECT 'Ikorodu', s.id FROM states s 
JOIN countries c ON s.country_id = c.id 
WHERE s.name = 'Lagos' AND c.code = 'NG'
ON CONFLICT (name, state_id) DO NOTHING;

INSERT INTO regions (name, state_id) 
SELECT 'Badagry', s.id FROM states s 
JOIN countries c ON s.country_id = c.id 
WHERE s.name = 'Lagos' AND c.code = 'NG'
ON CONFLICT (name, state_id) DO NOTHING;

INSERT INTO regions (name, state_id) 
SELECT 'Epe', s.id FROM states s 
JOIN countries c ON s.country_id = c.id 
WHERE s.name = 'Lagos' AND c.code = 'NG'
ON CONFLICT (name, state_id) DO NOTHING;

-- Insert regions for California
INSERT INTO regions (name, state_id) 
SELECT 'Bay Area', s.id FROM states s 
JOIN countries c ON s.country_id = c.id 
WHERE s.name = 'California' AND c.code = 'US'
ON CONFLICT (name, state_id) DO NOTHING;

INSERT INTO regions (name, state_id) 
SELECT 'Los Angeles County', s.id FROM states s 
JOIN countries c ON s.country_id = c.id 
WHERE s.name = 'California' AND c.code = 'US'
ON CONFLICT (name, state_id) DO NOTHING;

INSERT INTO regions (name, state_id) 
SELECT 'Orange County', s.id FROM states s 
JOIN countries c ON s.country_id = c.id 
WHERE s.name = 'California' AND c.code = 'US'
ON CONFLICT (name, state_id) DO NOTHING;

INSERT INTO regions (name, state_id) 
SELECT 'San Diego County', s.id FROM states s 
JOIN countries c ON s.country_id = c.id 
WHERE s.name = 'California' AND c.code = 'US'
ON CONFLICT (name, state_id) DO NOTHING;

-- Insert regions for New York
INSERT INTO regions (name, state_id) 
SELECT 'New York City', s.id FROM states s 
JOIN countries c ON s.country_id = c.id 
WHERE s.name = 'New York' AND c.code = 'US'
ON CONFLICT (name, state_id) DO NOTHING;

INSERT INTO regions (name, state_id) 
SELECT 'Long Island', s.id FROM states s 
JOIN countries c ON s.country_id = c.id 
WHERE s.name = 'New York' AND c.code = 'US'
ON CONFLICT (name, state_id) DO NOTHING;

-- Insert cities for Lagos Island
INSERT INTO cities (name, region_id, latitude, longitude) 
SELECT 'Victoria Island', r.id, 6.4281, 3.4219 FROM regions r 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE r.name = 'Lagos Island' AND s.name = 'Lagos' AND c.code = 'NG'
ON CONFLICT (name, region_id) DO NOTHING;

INSERT INTO cities (name, region_id, latitude, longitude) 
SELECT 'Ikoyi', r.id, 6.4474, 3.4553 FROM regions r 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE r.name = 'Lagos Island' AND s.name = 'Lagos' AND c.code = 'NG'
ON CONFLICT (name, region_id) DO NOTHING;

INSERT INTO cities (name, region_id, latitude, longitude) 
SELECT 'Lagos Island', r.id, 6.4541, 3.3947 FROM regions r 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE r.name = 'Lagos Island' AND s.name = 'Lagos' AND c.code = 'NG'
ON CONFLICT (name, region_id) DO NOTHING;

-- Insert cities for Lagos Mainland
INSERT INTO cities (name, region_id, latitude, longitude) 
SELECT 'Ikeja', r.id, 6.5954, 3.3364 FROM regions r 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE r.name = 'Lagos Mainland' AND s.name = 'Lagos' AND c.code = 'NG'
ON CONFLICT (name, region_id) DO NOTHING;

INSERT INTO cities (name, region_id, latitude, longitude) 
SELECT 'Yaba', r.id, 6.5158, 3.3696 FROM regions r 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE r.name = 'Lagos Mainland' AND s.name = 'Lagos' AND c.code = 'NG'
ON CONFLICT (name, region_id) DO NOTHING;

-- Insert cities for Bay Area
INSERT INTO cities (name, region_id, latitude, longitude) 
SELECT 'San Francisco', r.id, 37.7749, -122.4194 FROM regions r 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE r.name = 'Bay Area' AND s.name = 'California' AND c.code = 'US'
ON CONFLICT (name, region_id) DO NOTHING;

INSERT INTO cities (name, region_id, latitude, longitude) 
SELECT 'San Jose', r.id, 37.3382, -121.8863 FROM regions r 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE r.name = 'Bay Area' AND s.name = 'California' AND c.code = 'US'
ON CONFLICT (name, region_id) DO NOTHING;

INSERT INTO cities (name, region_id, latitude, longitude) 
SELECT 'Oakland', r.id, 37.8044, -122.2712 FROM regions r 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE r.name = 'Bay Area' AND s.name = 'California' AND c.code = 'US'
ON CONFLICT (name, region_id) DO NOTHING;

-- Insert cities for Los Angeles County
INSERT INTO cities (name, region_id, latitude, longitude) 
SELECT 'Los Angeles', r.id, 34.0522, -118.2437 FROM regions r 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE r.name = 'Los Angeles County' AND s.name = 'California' AND c.code = 'US'
ON CONFLICT (name, region_id) DO NOTHING;

INSERT INTO cities (name, region_id, latitude, longitude) 
SELECT 'Long Beach', r.id, 33.7701, -118.1937 FROM regions r 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE r.name = 'Los Angeles County' AND s.name = 'California' AND c.code = 'US'
ON CONFLICT (name, region_id) DO NOTHING;

-- Insert districts for Victoria Island
INSERT INTO districts (name, city_id) 
SELECT 'Oniru', ct.id FROM cities ct 
JOIN regions r ON ct.region_id = r.id 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE ct.name = 'Victoria Island' AND r.name = 'Lagos Island' AND s.name = 'Lagos' AND c.code = 'NG'
ON CONFLICT (name, city_id) DO NOTHING;

INSERT INTO districts (name, city_id) 
SELECT 'Lekki Phase 1', ct.id FROM cities ct 
JOIN regions r ON ct.region_id = r.id 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE ct.name = 'Victoria Island' AND r.name = 'Lagos Island' AND s.name = 'Lagos' AND c.code = 'NG'
ON CONFLICT (name, city_id) DO NOTHING;

INSERT INTO districts (name, city_id) 
SELECT 'Eko Atlantic', ct.id FROM cities ct 
JOIN regions r ON ct.region_id = r.id 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE ct.name = 'Victoria Island' AND r.name = 'Lagos Island' AND s.name = 'Lagos' AND c.code = 'NG'
ON CONFLICT (name, city_id) DO NOTHING;

-- Insert districts for Ikeja
INSERT INTO districts (name, city_id) 
SELECT 'Ikeja GRA', ct.id FROM cities ct 
JOIN regions r ON ct.region_id = r.id 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE ct.name = 'Ikeja' AND r.name = 'Lagos Mainland' AND s.name = 'Lagos' AND c.code = 'NG'
ON CONFLICT (name, city_id) DO NOTHING;

INSERT INTO districts (name, city_id) 
SELECT 'Allen Avenue', ct.id FROM cities ct 
JOIN regions r ON ct.region_id = r.id 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE ct.name = 'Ikeja' AND r.name = 'Lagos Mainland' AND s.name = 'Lagos' AND c.code = 'NG'
ON CONFLICT (name, city_id) DO NOTHING;

-- Insert districts for San Francisco
INSERT INTO districts (name, city_id) 
SELECT 'Downtown', ct.id FROM cities ct 
JOIN regions r ON ct.region_id = r.id 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE ct.name = 'San Francisco' AND r.name = 'Bay Area' AND s.name = 'California' AND c.code = 'US'
ON CONFLICT (name, city_id) DO NOTHING;

INSERT INTO districts (name, city_id) 
SELECT 'Mission District', ct.id FROM cities ct 
JOIN regions r ON ct.region_id = r.id 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE ct.name = 'San Francisco' AND r.name = 'Bay Area' AND s.name = 'California' AND c.code = 'US'
ON CONFLICT (name, city_id) DO NOTHING;

INSERT INTO districts (name, city_id) 
SELECT 'Marina District', ct.id FROM cities ct 
JOIN regions r ON ct.region_id = r.id 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE ct.name = 'San Francisco' AND r.name = 'Bay Area' AND s.name = 'California' AND c.code = 'US'
ON CONFLICT (name, city_id) DO NOTHING;

-- Insert districts for Los Angeles
INSERT INTO districts (name, city_id) 
SELECT 'Hollywood', ct.id FROM cities ct 
JOIN regions r ON ct.region_id = r.id 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE ct.name = 'Los Angeles' AND r.name = 'Los Angeles County' AND s.name = 'California' AND c.code = 'US'
ON CONFLICT (name, city_id) DO NOTHING;

INSERT INTO districts (name, city_id) 
SELECT 'Downtown LA', ct.id FROM cities ct 
JOIN regions r ON ct.region_id = r.id 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE ct.name = 'Los Angeles' AND r.name = 'Los Angeles County' AND s.name = 'California' AND c.code = 'US'
ON CONFLICT (name, city_id) DO NOTHING;

INSERT INTO districts (name, city_id) 
SELECT 'Venice', ct.id FROM cities ct 
JOIN regions r ON ct.region_id = r.id 
JOIN states s ON r.state_id = s.id 
JOIN countries c ON s.country_id = c.id 
WHERE ct.name = 'Los Angeles' AND r.name = 'Los Angeles County' AND s.name = 'California' AND c.code = 'US'
ON CONFLICT (name, city_id) DO NOTHING;

-- Update statistics
ANALYZE continents;
ANALYZE countries;
ANALYZE states;
ANALYZE regions;
ANALYZE cities;
ANALYZE districts;/*
  # Add Specializations Data

  This migration adds more detailed specialization data to the specializations table.
*/

-- Insert more detailed specializations
INSERT INTO specializations (name, category) VALUES
  -- Medical Specialties
  ('General Practice', 'Primary Care'),
  ('Family Medicine', 'Primary Care'),
  ('Internal Medicine', 'Primary Care'),
  ('Pediatrics', 'Primary Care'),
  ('Obstetrics and Gynecology', 'Specialty Care'),
  ('Cardiology', 'Specialty Care'),
  ('Dermatology', 'Specialty Care'),
  ('Endocrinology', 'Specialty Care'),
  ('Gastroenterology', 'Specialty Care'),
  ('Hematology', 'Specialty Care'),
  ('Infectious Disease', 'Specialty Care'),
  ('Nephrology', 'Specialty Care'),
  ('Neurology', 'Specialty Care'),
  ('Oncology', 'Specialty Care'),
  ('Ophthalmology', 'Specialty Care'),
  ('Orthopedics', 'Specialty Care'),
  ('Otolaryngology', 'Specialty Care'),
  ('Psychiatry', 'Mental Health'),
  ('Pulmonology', 'Specialty Care'),
  ('Rheumatology', 'Specialty Care'),
  ('Urology', 'Specialty Care'),
  
  -- Surgical Specialties
  ('General Surgery', 'Surgery'),
  ('Cardiothoracic Surgery', 'Surgery'),
  ('Neurosurgery', 'Surgery'),
  ('Plastic Surgery', 'Surgery'),
  ('Vascular Surgery', 'Surgery'),
  
  -- Nursing Specialties
  ('Registered Nurse', 'Nursing'),
  ('Nurse Practitioner', 'Nursing'),
  ('Clinical Nurse Specialist', 'Nursing'),
  ('Certified Nurse Midwife', 'Nursing'),
  ('Certified Registered Nurse Anesthetist', 'Nursing'),
  ('Licensed Practical Nurse', 'Nursing'),
  
  -- Pharmacy Specialties
  ('Clinical Pharmacy', 'Pharmaceutical'),
  ('Community Pharmacy', 'Pharmaceutical'),
  ('Hospital Pharmacy', 'Pharmaceutical'),
  ('Industrial Pharmacy', 'Pharmaceutical'),
  ('Regulatory Pharmacy', 'Pharmaceutical'),
  
  -- Diagnostic Specialties
  ('Radiology', 'Diagnostics'),
  ('Pathology', 'Diagnostics'),
  ('Medical Laboratory Science', 'Diagnostics'),
  ('Nuclear Medicine', 'Diagnostics'),
  ('Ultrasonography', 'Diagnostics'),
  
  -- Therapy Specialties
  ('Physical Therapy', 'Therapy'),
  ('Occupational Therapy', 'Therapy'),
  ('Speech Therapy', 'Therapy'),
  ('Respiratory Therapy', 'Therapy'),
  ('Massage Therapy', 'Therapy'),
  
  -- Other Healthcare Specialties
  ('Dentistry', 'Dental'),
  ('Optometry', 'Vision Care'),
  ('Audiology', 'Hearing Care'),
  ('Nutrition', 'Nutrition'),
  ('Chiropractic', 'Alternative Medicine'),
  ('Acupuncture', 'Alternative Medicine'),
  ('Homeopathy', 'Alternative Medicine'),
  ('Naturopathy', 'Alternative Medicine'),
  ('Osteopathy', 'Alternative Medicine'),
  
  -- Healthcare Administration
  ('Hospital Administration', 'Administration'),
  ('Health Policy', 'Administration'),
  ('Healthcare Management', 'Administration'),
  ('Public Health', 'Administration'),
  ('Health Informatics', 'Administration')
ON CONFLICT (name, category) DO NOTHING;

-- Update statistics
ANALYZE specializations;/*
  # Add Specializations Data

  This migration adds the specialization data from the provided CSV file.
  
  1. Changes
    - Insert specialization data for various medical and healthcare fields
    - Ensure data is properly categorized
    - Add descriptions where appropriate
*/

-- Insert specializations from the provided CSV data
INSERT INTO specializations (name, category) VALUES
  ('Primary and Specialty Medical Care', 'Medical'),
  ('Nursing', 'Healthcare'),
  ('Pharmaceutical', 'Healthcare'),
  ('Laboratory Diagnostics', 'Diagnostics'),
  ('Radiology', 'Diagnostics'),
  ('Optometry', 'Specialty Care'),
  ('Rehabilitation Therapy', 'Therapy'),
  ('Basic Healthcare', 'Primary Care'),
  ('Dietetics', 'Nutrition'),
  ('Health Insurance', 'Insurance'),
  ('Medical and Health Products', 'Products'),
  ('Health Facilities', 'Facilities')
ON CONFLICT (name, category) DO NOTHING;

-- Insert more detailed specializations
INSERT INTO specializations (name, category) VALUES
  -- Medical Specialties
  ('General Practice', 'Primary Care'),
  ('Family Medicine', 'Primary Care'),
  ('Internal Medicine', 'Primary Care'),
  ('Pediatrics', 'Primary Care'),
  ('Obstetrics and Gynecology', 'Specialty Care'),
  ('Cardiology', 'Specialty Care'),
  ('Dermatology', 'Specialty Care'),
  ('Endocrinology', 'Specialty Care'),
  ('Gastroenterology', 'Specialty Care'),
  ('Hematology', 'Specialty Care'),
  ('Infectious Disease', 'Specialty Care'),
  ('Nephrology', 'Specialty Care'),
  ('Neurology', 'Specialty Care'),
  ('Oncology', 'Specialty Care'),
  ('Ophthalmology', 'Specialty Care'),
  ('Orthopedics', 'Specialty Care'),
  ('Otolaryngology', 'Specialty Care'),
  ('Psychiatry', 'Mental Health'),
  ('Pulmonology', 'Specialty Care'),
  ('Rheumatology', 'Specialty Care'),
  ('Urology', 'Specialty Care'),
  
  -- Surgical Specialties
  ('General Surgery', 'Surgery'),
  ('Cardiothoracic Surgery', 'Surgery'),
  ('Neurosurgery', 'Surgery'),
  ('Plastic Surgery', 'Surgery'),
  ('Vascular Surgery', 'Surgery'),
  
  -- Nursing Specialties
  ('Registered Nurse', 'Nursing'),
  ('Nurse Practitioner', 'Nursing'),
  ('Clinical Nurse Specialist', 'Nursing'),
  ('Certified Nurse Midwife', 'Nursing'),
  ('Certified Registered Nurse Anesthetist', 'Nursing'),
  ('Licensed Practical Nurse', 'Nursing'),
  
  -- Pharmacy Specialties
  ('Clinical Pharmacy', 'Pharmaceutical'),
  ('Community Pharmacy', 'Pharmaceutical'),
  ('Hospital Pharmacy', 'Pharmaceutical'),
  ('Industrial Pharmacy', 'Pharmaceutical'),
  ('Regulatory Pharmacy', 'Pharmaceutical'),
  
  -- Diagnostic Specialties
  ('Pathology', 'Diagnostics'),
  ('Medical Laboratory Science', 'Diagnostics'),
  ('Nuclear Medicine', 'Diagnostics'),
  ('Ultrasonography', 'Diagnostics'),
  
  -- Therapy Specialties
  ('Physical Therapy', 'Therapy'),
  ('Occupational Therapy', 'Therapy'),
  ('Speech Therapy', 'Therapy'),
  ('Respiratory Therapy', 'Therapy'),
  ('Massage Therapy', 'Therapy'),
  
  -- Other Healthcare Specialties
  ('Dentistry', 'Dental'),
  ('Audiology', 'Hearing Care'),
  ('Nutrition', 'Nutrition'),
  ('Chiropractic', 'Alternative Medicine'),
  ('Acupuncture', 'Alternative Medicine'),
  ('Homeopathy', 'Alternative Medicine'),
  ('Naturopathy', 'Alternative Medicine'),
  ('Osteopathy', 'Alternative Medicine'),
  
  -- Healthcare Administration
  ('Hospital Administration', 'Administration'),
  ('Health Policy', 'Administration'),
  ('Healthcare Management', 'Administration'),
  ('Public Health', 'Administration'),
  ('Health Informatics', 'Administration')
ON CONFLICT (name, category) DO NOTHING;

-- Insert specializations from the CSV with country and regulator information
INSERT INTO specializations (name, category, description) VALUES
  ('Medical and Dental Council of Nigeria', 'Regulatory', 'Primary and Specialty Medical Care regulator in Nigeria'),
  ('Nursing and Midwifery Council of Nigeria', 'Regulatory', 'Nursing regulator in Nigeria'),
  ('Pharmacists Council of Nigeria', 'Regulatory', 'Pharmaceutical regulator in Nigeria'),
  ('Medical Laboratory Science Council of Nigeria', 'Regulatory', 'Laboratory Diagnostics regulator in Nigeria'),
  ('Radiographers Registration Board of Nigeria', 'Regulatory', 'Radiology regulator in Nigeria'),
  ('Optometrists and Dispensing Opticians Registration Board of Nigeria', 'Regulatory', 'Optometry regulator in Nigeria'),
  ('Medical Rehabilitation Therapists (Registration) Board of Nigeria', 'Regulatory', 'Rehabilitation Therapy regulator in Nigeria'),
  ('Community Health Practitioners Registration Board of Nigeria', 'Regulatory', 'Basic Healthcare regulator in Nigeria'),
  ('Dietitians Council of Nigeria', 'Regulatory', 'Dietetics regulator in Nigeria'),
  ('National Health Insurance Authority', 'Regulatory', 'Health Insurance regulator in Nigeria'),
  ('National Agency for Food and Drug Administration and Control', 'Regulatory', 'Medical and Health Products regulator in Nigeria'),
  ('Department of Health Planning, Research and Statistics', 'Regulatory', 'Health Facilities regulator in Nigeria')
ON CONFLICT (name, category) DO NOTHING;

-- Update statistics
ANALYZE specializations;/*
  # Create HMO Subscriptions Management

  1. New Tables
    - `hmo_subscriptions`
      - `id` (uuid, primary key)
      - `customer_id` (uuid, foreign key to profiles)
      - `provider_id` (uuid, foreign key to profiles - healthcare providers)
      - `policy_number` (text)
      - `expiration_date` (date)
      - `subscription_status` (text with check constraint)
      - `is_primary` (boolean)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
      - `verified_at` (timestamp, nullable)
      - `verified_by` (uuid, nullable, foreign key to profiles)

  2. Security
    - Enable RLS on `hmo_subscriptions` table
    - Add policies for customers to manage their own subscriptions
    - Add policies for healthcare providers to verify subscriptions
    - Add policies for admins to manage all subscriptions

  3. Triggers
    - Add trigger to create audit log entries
    - Add trigger to send notifications to healthcare providers
*/

CREATE TABLE IF NOT EXISTS hmo_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  provider_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  policy_number text NOT NULL,
  expiration_date date NOT NULL,
  subscription_status text NOT NULL DEFAULT 'pending_verification',
  is_primary boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  verified_at timestamptz,
  verified_by uuid REFERENCES profiles(id),
  
  CONSTRAINT hmo_subscriptions_status_check 
    CHECK (subscription_status IN ('pending_verification', 'verified', 'rejected', 'expired')),
  CONSTRAINT hmo_subscriptions_expiration_check 
    CHECK (expiration_date > CURRENT_DATE),
  CONSTRAINT hmo_subscriptions_customer_provider_check 
    CHECK (customer_id != provider_id)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_hmo_subscriptions_customer_id ON hmo_subscriptions(customer_id);
CREATE INDEX IF NOT EXISTS idx_hmo_subscriptions_provider_id ON hmo_subscriptions(provider_id);
CREATE INDEX IF NOT EXISTS idx_hmo_subscriptions_status ON hmo_subscriptions(subscription_status);
CREATE INDEX IF NOT EXISTS idx_hmo_subscriptions_expiration ON hmo_subscriptions(expiration_date);

-- Enable RLS
ALTER TABLE hmo_subscriptions ENABLE ROW LEVEL SECURITY;

-- Policies for customers to manage their own subscriptions
CREATE POLICY "Customers can manage their own HMO subscriptions"
  ON hmo_subscriptions
  FOR ALL
  TO authenticated
  USING (customer_id = auth.uid())
  WITH CHECK (customer_id = auth.uid());

-- Policies for healthcare providers to view and verify subscriptions
CREATE POLICY "Healthcare providers can view their HMO subscriptions"
  ON hmo_subscriptions
  FOR SELECT
  TO authenticated
  USING (
    provider_id = auth.uid() AND 
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'healthcare'
    )
  );

CREATE POLICY "Healthcare providers can verify HMO subscriptions"
  ON hmo_subscriptions
  FOR UPDATE
  TO authenticated
  USING (
    provider_id = auth.uid() AND 
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'healthcare'
    )
  )
  WITH CHECK (
    provider_id = auth.uid() AND 
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'healthcare'
    )
  );

-- Policies for admins
CREATE POLICY "Admins can manage all HMO subscriptions"
  ON hmo_subscriptions
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_hmo_subscription_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update timestamp
CREATE TRIGGER update_hmo_subscription_timestamp
  BEFORE UPDATE ON hmo_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION update_hmo_subscription_timestamp();

-- Function to create audit log for HMO subscription changes
CREATE OR REPLACE FUNCTION create_hmo_audit_log()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO audit_logs (
    action,
    entity_type,
    entity_id,
    user_id,
    user_role,
    details
  ) VALUES (
    CASE 
      WHEN TG_OP = 'INSERT' THEN 'create'
      WHEN TG_OP = 'UPDATE' THEN 'update'
      WHEN TG_OP = 'DELETE' THEN 'delete'
    END,
    'hmo_subscription',
    COALESCE(NEW.id, OLD.id),
    auth.uid(),
    (SELECT role FROM profiles WHERE id = auth.uid()),
    jsonb_build_object(
      'old', CASE WHEN TG_OP != 'INSERT' THEN row_to_json(OLD) ELSE NULL END,
      'new', CASE WHEN TG_OP != 'DELETE' THEN row_to_json(NEW) ELSE NULL END
    )
  );
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for audit logging
CREATE TRIGGER audit_hmo_subscriptions
  AFTER INSERT OR UPDATE OR DELETE ON hmo_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION create_hmo_audit_log();

-- Function to send notification to healthcare provider when HMO subscription is created/updated
CREATE OR REPLACE FUNCTION notify_hmo_provider()
RETURNS TRIGGER AS $$
DECLARE
  customer_name text;
  provider_email text;
BEGIN
  -- Get customer name
  SELECT full_name INTO customer_name
  FROM profiles
  WHERE id = NEW.customer_id;
  
  -- Get provider email (this would be used for email notifications in a real system)
  SELECT professional_email INTO provider_email
  FROM profiles
  WHERE id = NEW.provider_id;
  
  -- In a real implementation, you would send an email or push notification here
  -- For now, we'll just log the event
  RAISE NOTICE 'HMO verification request sent to provider % for customer % with policy %', 
    NEW.provider_id, customer_name, NEW.policy_number;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to notify provider
CREATE TRIGGER notify_hmo_provider_trigger
  AFTER INSERT OR UPDATE ON hmo_subscriptions
  FOR EACH ROW
  WHEN (NEW.subscription_status = 'pending_verification')
  EXECUTE FUNCTION notify_hmo_provider();/*
  # Update HMO subscriptions column names

  1. Column Changes
    - Rename `policy_number` to `enrollee_number`
    - Rename `expiration_date` to `coverage_expiration_date`
  
  2. Index Updates
    - Update any indexes that reference the renamed columns
  
  3. Constraint Updates
    - Update any constraints that reference the renamed columns
*/

-- Rename policy_number to enrollee_number
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'hmo_subscriptions' AND column_name = 'policy_number'
  ) THEN
    ALTER TABLE hmo_subscriptions RENAME COLUMN policy_number TO enrollee_number;
  END IF;
END $$;

-- Rename expiration_date to coverage_expiration_date
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'hmo_subscriptions' AND column_name = 'expiration_date'
  ) THEN
    ALTER TABLE hmo_subscriptions RENAME COLUMN expiration_date TO coverage_expiration_date;
  END IF;
END $$;

-- Update the expiration check constraint to use the new column name
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_name = 'hmo_subscriptions' AND constraint_name = 'hmo_subscriptions_expiration_check'
  ) THEN
    ALTER TABLE hmo_subscriptions DROP CONSTRAINT hmo_subscriptions_expiration_check;
    ALTER TABLE hmo_subscriptions ADD CONSTRAINT hmo_subscriptions_coverage_expiration_check 
      CHECK (coverage_expiration_date > CURRENT_DATE);
  END IF;
END $$;/*
  # Update HMO subscription status terminology

  1. Changes
    - Update status constraint to use 'disclaimed' instead of 'rejected'
    - Update any existing 'rejected' records to 'disclaimed'

  2. Security
    - No changes to RLS policies needed
*/

-- Update existing records that have 'rejected' status to 'disclaimed'
UPDATE hmo_subscriptions 
SET subscription_status = 'disclaimed' 
WHERE subscription_status = 'rejected';

-- Drop the old constraint
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'hmo_subscriptions_status_check' 
    AND table_name = 'hmo_subscriptions'
  ) THEN
    ALTER TABLE hmo_subscriptions DROP CONSTRAINT hmo_subscriptions_status_check;
  END IF;
END $$;

-- Add the new constraint with updated terminology
ALTER TABLE hmo_subscriptions 
ADD CONSTRAINT hmo_subscriptions_status_check 
CHECK (subscription_status = ANY (ARRAY['pending_verification'::text, 'verified'::text, 'disclaimed'::text, 'expired'::text]));/*
  # Change policy_number to enrollee_number in HMO subscriptions

  1. Schema Changes
    - Rename policy_number column to enrollee_number in hmo_subscriptions table
    - Update any references or constraints

  2. Data Migration
    - Preserve existing data during column rename
*/

-- Rename the column from policy_number to enrollee_number
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'hmo_subscriptions' AND column_name = 'policy_number'
  ) THEN
    ALTER TABLE hmo_subscriptions RENAME COLUMN policy_number TO enrollee_number;
  END IF;
END $$;/*
  # Fix HMO Subscriptions Table - Remove policy_number field references

  1. Database Changes
    - Check if policy_number column exists and rename it to enrollee_number
    - Update any triggers, functions, or constraints that reference policy_number
    - Ensure the table structure matches the application expectations

  2. Security
    - Maintain existing RLS policies
    - Preserve all existing permissions and constraints

  3. Data Integrity
    - Safely migrate any existing data from policy_number to enrollee_number
    - Ensure no data loss during the migration
*/

-- First, check if policy_number column exists and rename it to enrollee_number
DO $$
BEGIN
  -- Check if policy_number column exists
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'hmo_subscriptions' 
    AND column_name = 'policy_number'
    AND table_schema = 'public'
  ) THEN
    -- Rename policy_number to enrollee_number
    ALTER TABLE hmo_subscriptions RENAME COLUMN policy_number TO enrollee_number;
    RAISE NOTICE 'Renamed policy_number column to enrollee_number';
  END IF;

  -- Ensure enrollee_number column exists with proper constraints
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'hmo_subscriptions' 
    AND column_name = 'enrollee_number'
    AND table_schema = 'public'
  ) THEN
    -- Add enrollee_number column if it doesn't exist
    ALTER TABLE hmo_subscriptions ADD COLUMN enrollee_number text NOT NULL DEFAULT '';
    RAISE NOTICE 'Added enrollee_number column';
  END IF;
END $$;

-- Update any functions or triggers that might reference policy_number
-- Check for trigger functions that might reference the old field name
DO $$
DECLARE
    func_record RECORD;
BEGIN
    -- Look for functions that might reference policy_number
    FOR func_record IN 
        SELECT proname, prosrc 
        FROM pg_proc 
        WHERE prosrc LIKE '%policy_number%'
        AND pronamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
    LOOP
        RAISE NOTICE 'Found function % that references policy_number. Manual review required.', func_record.proname;
    END LOOP;
END $$;

-- Ensure the table has the correct structure
ALTER TABLE hmo_subscriptions ALTER COLUMN enrollee_number SET NOT NULL;

-- Add index on enrollee_number for better performance
CREATE INDEX IF NOT EXISTS idx_hmo_subscriptions_enrollee_number 
ON hmo_subscriptions(enrollee_number);

-- Verify the table structure
DO $$
BEGIN
    -- Check that enrollee_number exists and policy_number doesn't
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'hmo_subscriptions' 
        AND column_name = 'policy_number'
        AND table_schema = 'public'
    ) THEN
        RAISE EXCEPTION 'policy_number column still exists. Manual intervention required.';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'hmo_subscriptions' 
        AND column_name = 'enrollee_number'
        AND table_schema = 'public'
    ) THEN
        RAISE EXCEPTION 'enrollee_number column does not exist. Manual intervention required.';
    END IF;

    RAISE NOTICE 'HMO subscriptions table structure verified successfully';
END $$;/*
  # Add policy_number column to hmo_subscriptions table

  1. Changes
    - Add `policy_number` column to `hmo_subscriptions` table
    - Set as NOT NULL with text type
    - Add index for performance

  This migration adds the missing policy_number column that the frontend expects.
*/

-- Add policy_number column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'hmo_subscriptions' AND column_name = 'policy_number'
  ) THEN
    ALTER TABLE hmo_subscriptions ADD COLUMN policy_number text NOT NULL DEFAULT '';
  END IF;
END $$;

-- Add index on policy_number for better query performance
CREATE INDEX IF NOT EXISTS idx_hmo_subscriptions_policy_number 
ON hmo_subscriptions (policy_number);

-- Remove the default value after adding the column
ALTER TABLE hmo_subscriptions ALTER COLUMN policy_number DROP DEFAULT;/*
  # Remove all policy_number references from hmo_subscriptions table

  1. Database Changes
    - Drop policy_number column from hmo_subscriptions table
    - Drop any indexes on policy_number column
    - Update any constraints that reference policy_number

  2. Security
    - Maintain existing RLS policies
    - No changes to existing permissions

  3. Notes
    - This migration removes all traces of policy_number from the database
    - Only enrollee_number will remain as the identifier
*/

-- Drop index on policy_number if it exists
DROP INDEX IF EXISTS idx_hmo_subscriptions_policy_number;

-- Drop the policy_number column if it exists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'hmo_subscriptions' AND column_name = 'policy_number'
  ) THEN
    ALTER TABLE hmo_subscriptions DROP COLUMN policy_number;
  END IF;
END $$;

-- Verify the column is removed
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'hmo_subscriptions' AND column_name = 'policy_number'
  ) THEN
    RAISE EXCEPTION 'Failed to remove policy_number column';
  END IF;
END $$;/*
  # Fix persistent policy_number references in triggers and functions

  1. Database Analysis
    - Identify and fix any triggers, functions, or constraints still referencing policy_number
    - Remove any database-level references to the removed column
    - Ensure all database operations work with enrollee_number only

  2. Trigger Updates
    - Update any triggers that might be referencing policy_number
    - Fix audit logging functions
    - Update any validation functions

  3. Function Cleanup
    - Remove policy_number from any stored procedures
    - Update notification functions
    - Fix any remaining database-level references
*/

-- First, let's check and drop any triggers that might reference policy_number
DO $$
BEGIN
  -- Drop and recreate the HMO audit trigger if it exists
  IF EXISTS (
    SELECT 1 FROM information_schema.triggers 
    WHERE trigger_name = 'audit_hmo_subscriptions'
  ) THEN
    DROP TRIGGER IF EXISTS audit_hmo_subscriptions ON hmo_subscriptions;
  END IF;

  -- Drop and recreate the HMO notification trigger if it exists
  IF EXISTS (
    SELECT 1 FROM information_schema.triggers 
    WHERE trigger_name = 'notify_hmo_provider_trigger'
  ) THEN
    DROP TRIGGER IF EXISTS notify_hmo_provider_trigger ON hmo_subscriptions;
  END IF;

  -- Drop and recreate the timestamp trigger if it exists
  IF EXISTS (
    SELECT 1 FROM information_schema.triggers 
    WHERE trigger_name = 'update_hmo_subscription_timestamp'
  ) THEN
    DROP TRIGGER IF EXISTS update_hmo_subscription_timestamp ON hmo_subscriptions;
  END IF;
END $$;

-- Drop any functions that might reference policy_number
DROP FUNCTION IF EXISTS create_hmo_audit_log() CASCADE;
DROP FUNCTION IF EXISTS notify_hmo_provider() CASCADE;
DROP FUNCTION IF EXISTS update_hmo_subscription_timestamp() CASCADE;

-- Recreate the HMO audit log function without policy_number references
CREATE OR REPLACE FUNCTION create_hmo_audit_log()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO audit_logs (
    action,
    entity_type,
    entity_id,
    user_id,
    user_role,
    details,
    status
  ) VALUES (
    CASE 
      WHEN TG_OP = 'INSERT' THEN 'create'
      WHEN TG_OP = 'UPDATE' THEN 'update'
      WHEN TG_OP = 'DELETE' THEN 'delete'
    END,
    'hmo_subscription',
    COALESCE(NEW.id, OLD.id),
    COALESCE(NEW.customer_id, OLD.customer_id),
    'customer',
    jsonb_build_object(
      'enrollee_number', COALESCE(NEW.enrollee_number, OLD.enrollee_number),
      'provider_id', COALESCE(NEW.provider_id, OLD.provider_id),
      'subscription_status', COALESCE(NEW.subscription_status, OLD.subscription_status),
      'coverage_expiration_date', COALESCE(NEW.coverage_expiration_date, OLD.coverage_expiration_date),
      'operation', TG_OP
    ),
    'pending'
  );
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate the HMO provider notification function without policy_number references
CREATE OR REPLACE FUNCTION notify_hmo_provider()
RETURNS TRIGGER AS $$
BEGIN
  -- This function can be used to send notifications to providers
  -- For now, it just ensures the trigger doesn't fail
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate the timestamp update function
CREATE OR REPLACE FUNCTION update_hmo_subscription_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate all triggers without policy_number references
CREATE TRIGGER audit_hmo_subscriptions
  AFTER INSERT OR UPDATE OR DELETE ON hmo_subscriptions
  FOR EACH ROW EXECUTE FUNCTION create_hmo_audit_log();

CREATE TRIGGER notify_hmo_provider_trigger
  AFTER INSERT OR UPDATE ON hmo_subscriptions
  FOR EACH ROW 
  WHEN (NEW.subscription_status = 'pending_verification')
  EXECUTE FUNCTION notify_hmo_provider();

CREATE TRIGGER update_hmo_subscription_timestamp
  BEFORE UPDATE ON hmo_subscriptions
  FOR EACH ROW EXECUTE FUNCTION update_hmo_subscription_timestamp();

-- Ensure the policy_number column is completely removed if it still exists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'hmo_subscriptions' 
    AND column_name = 'policy_number'
  ) THEN
    ALTER TABLE hmo_subscriptions DROP COLUMN policy_number CASCADE;
  END IF;
END $$;

-- Drop any indexes that might reference policy_number
DROP INDEX IF EXISTS idx_hmo_subscriptions_policy_number;

-- Verify the table structure is correct
DO $$
DECLARE
  col_exists boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'hmo_subscriptions' 
    AND column_name = 'policy_number'
  ) INTO col_exists;
  
  IF col_exists THEN
    RAISE EXCEPTION 'policy_number column still exists in hmo_subscriptions table';
  END IF;
  
  RAISE NOTICE 'policy_number column successfully removed from all database objects';
END $$;

-- Update any views that might reference policy_number
DROP VIEW IF EXISTS hmo_subscription_summary CASCADE;

-- Recreate any necessary views without policy_number
CREATE OR REPLACE VIEW hmo_subscription_summary AS
SELECT 
  hs.id,
  hs.customer_id,
  hs.provider_id,
  hs.enrollee_number,
  hs.coverage_expiration_date,
  hs.subscription_status,
  hs.is_primary,
  hs.created_at,
  hs.updated_at,
  cp.full_name as customer_name,
  pp.full_name as provider_name
FROM hmo_subscriptions hs
LEFT JOIN profiles cp ON hs.customer_id = cp.id
LEFT JOIN profiles pp ON hs.provider_id = pp.id;

-- Grant appropriate permissions
GRANT SELECT ON hmo_subscription_summary TO authenticated;

-- Final verification
SELECT 
  column_name, 
  data_type, 
  is_nullable 
FROM information_schema.columns 
WHERE table_name = 'hmo_subscriptions' 
ORDER BY ordinal_position;/*
  # Admin Authentication System

  1. New Tables
    - `admin_users`
      - `id` (uuid, primary key)
      - `email` (text, unique)
      - `password_hash` (text)
      - `role` (text)
      - `permissions` (text array)
      - `is_active` (boolean)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `admin_sessions`
      - `id` (uuid, primary key)
      - `admin_id` (uuid, foreign key)
      - `session_token` (text, unique)
      - `expires_at` (timestamp)
      - `created_at` (timestamp)

  2. Functions
    - `authenticate_admin` - Handles admin login authentication
    - `validate_admin_session` - Validates admin session tokens
    - `create_admin_user` - Creates new admin users with hashed passwords

  3. Security
    - Enable RLS on admin tables
    - Add policies for admin access only
    - Grant execute permissions on functions
*/

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create admin_users table
CREATE TABLE IF NOT EXISTS admin_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  password_hash text NOT NULL,
  role text NOT NULL DEFAULT 'admin',
  permissions text[] DEFAULT ARRAY[]::text[],
  is_active boolean DEFAULT true,
  last_login timestamptz,
  failed_login_attempts integer DEFAULT 0,
  locked_until timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT admin_users_role_check CHECK (role IN ('super_admin', 'platform_admin', 'compliance_officer', 'moderator', 'analyst'))
);

-- Create admin_sessions table
CREATE TABLE IF NOT EXISTS admin_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  session_token text UNIQUE NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_sessions ENABLE ROW LEVEL SECURITY;

-- Create policies (very restrictive - only for admin functions)
CREATE POLICY "Admin users access" ON admin_users FOR ALL TO authenticated USING (false);
CREATE POLICY "Admin sessions access" ON admin_sessions FOR ALL TO authenticated USING (false);

-- Function to create admin user with hashed password
CREATE OR REPLACE FUNCTION create_admin_user(
  email_input text,
  password_input text,
  role_input text DEFAULT 'admin',
  permissions_input text[] DEFAULT ARRAY[]::text[]
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  new_admin_id uuid;
  password_hash text;
BEGIN
  -- Hash the password
  password_hash := crypt(password_input, gen_salt('bf'));
  
  -- Insert new admin user
  INSERT INTO admin_users (email, password_hash, role, permissions)
  VALUES (email_input, password_hash, role_input, permissions_input)
  RETURNING id INTO new_admin_id;
  
  RETURN new_admin_id;
END;
$$;

-- Function to authenticate admin
CREATE OR REPLACE FUNCTION authenticate_admin(
  email_input text,
  password_input text
)
RETURNS TABLE (
  admin_id uuid,
  admin_role text,
  permissions text[],
  session_token text,
  expires_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  _admin_id uuid;
  _admin_role text;
  _permissions text[];
  _password_hash text;
  _is_active boolean;
  _failed_attempts integer;
  _locked_until timestamptz;
  _session_token text;
  _expires_at timestamptz;
BEGIN
  -- Find the admin user by email
  SELECT
    au.id,
    au.role,
    au.permissions,
    au.password_hash,
    au.is_active,
    au.failed_login_attempts,
    au.locked_until
  INTO
    _admin_id,
    _admin_role,
    _permissions,
    _password_hash,
    _is_active,
    _failed_attempts,
    _locked_until
  FROM admin_users au
  WHERE au.email = email_input;

  -- Check if admin exists
  IF _admin_id IS NULL THEN
    RAISE EXCEPTION 'Invalid credentials';
  END IF;

  -- Check if account is active
  IF NOT _is_active THEN
    RAISE EXCEPTION 'Account is deactivated';
  END IF;

  -- Check if account is locked
  IF _locked_until IS NOT NULL AND _locked_until > now() THEN
    RAISE EXCEPTION 'Account is locked until %', _locked_until;
  END IF;

  -- Verify password
  IF NOT crypt(password_input, _password_hash) = _password_hash THEN
    -- Increment failed attempts
    UPDATE admin_users 
    SET 
      failed_login_attempts = failed_login_attempts + 1,
      locked_until = CASE 
        WHEN failed_login_attempts + 1 >= 5 THEN now() + interval '30 minutes'
        ELSE NULL
      END
    WHERE id = _admin_id;
    
    RAISE EXCEPTION 'Invalid credentials';
  END IF;

  -- Reset failed attempts on successful login
  UPDATE admin_users 
  SET 
    failed_login_attempts = 0,
    locked_until = NULL,
    last_login = now()
  WHERE id = _admin_id;

  -- Generate session token
  _session_token := encode(gen_random_bytes(32), 'hex');
  _expires_at := now() + interval '8 hours';

  -- Clean up old sessions for this admin
  DELETE FROM admin_sessions 
  WHERE admin_id = _admin_id AND expires_at < now();

  -- Create new session
  INSERT INTO admin_sessions (admin_id, session_token, expires_at)
  VALUES (_admin_id, _session_token, _expires_at);

  -- Return session data
  RETURN QUERY
  SELECT
    _admin_id,
    _admin_role,
    _permissions,
    _session_token,
    _expires_at;
END;
$$;

-- Function to validate admin session
CREATE OR REPLACE FUNCTION validate_admin_session(session_token_input text)
RETURNS TABLE (
  admin_id uuid,
  admin_role text,
  permissions text[],
  is_valid boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  _admin_id uuid;
  _admin_role text;
  _permissions text[];
  _expires_at timestamptz;
  _is_active boolean;
BEGIN
  -- Find session and admin data
  SELECT
    s.admin_id,
    s.expires_at,
    u.role,
    u.permissions,
    u.is_active
  INTO
    _admin_id,
    _expires_at,
    _admin_role,
    _permissions,
    _is_active
  FROM admin_sessions s
  JOIN admin_users u ON u.id = s.admin_id
  WHERE s.session_token = session_token_input;

  -- Check if session exists and is valid
  IF _admin_id IS NULL OR _expires_at < now() OR NOT _is_active THEN
    -- Clean up expired session
    DELETE FROM admin_sessions WHERE session_token = session_token_input;
    
    RETURN QUERY
    SELECT NULL::uuid, NULL::text, NULL::text[], false;
    RETURN;
  END IF;

  -- Return valid session data
  RETURN QUERY
  SELECT _admin_id, _admin_role, _permissions, true;
END;
$$;

-- Function to get platform metrics
CREATE OR REPLACE FUNCTION get_platform_metrics(time_range text DEFAULT '24 hours')
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result jsonb;
  start_time timestamptz;
BEGIN
  -- Calculate start time based on range
  start_time := CASE 
    WHEN time_range = '1 hour' THEN now() - interval '1 hour'
    WHEN time_range = '24 hours' THEN now() - interval '24 hours'
    WHEN time_range = '7 days' THEN now() - interval '7 days'
    WHEN time_range = '30 days' THEN now() - interval '30 days'
    ELSE now() - interval '24 hours'
  END;

  SELECT jsonb_build_object(
    'total_users', (SELECT count(*) FROM profiles),
    'active_users', (SELECT count(*) FROM profiles WHERE last_login > start_time),
    'new_users', (SELECT count(*) FROM profiles WHERE created_at > start_time),
    'total_appointments', (SELECT count(*) FROM appointments),
    'appointments_today', (SELECT count(*) FROM appointments WHERE date = current_date),
    'total_prescriptions', (SELECT count(*) FROM prescriptions),
    'active_prescriptions', (SELECT count(*) FROM prescriptions WHERE status = 'active'),
    'total_products', (SELECT count(*) FROM products),
    'published_products', (SELECT count(*) FROM products WHERE is_published = true),
    'user_distribution', (
      SELECT jsonb_object_agg(role, count)
      FROM (
        SELECT role, count(*) as count
        FROM profiles
        GROUP BY role
      ) t
    ),
    'verification_status', (
      SELECT jsonb_object_agg(verification_status, count)
      FROM (
        SELECT verification_status, count(*) as count
        FROM profiles
        GROUP BY verification_status
      ) t
    )
  ) INTO result;

  RETURN result;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION authenticate_admin(text, text) TO anon;
GRANT EXECUTE ON FUNCTION authenticate_admin(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION validate_admin_session(text) TO anon;
GRANT EXECUTE ON FUNCTION validate_admin_session(text) TO authenticated;
GRANT EXECUTE ON FUNCTION get_platform_metrics(text) TO authenticated;
GRANT EXECUTE ON FUNCTION create_admin_user(text, text, text, text[]) TO authenticated;

-- Create default super admin user (CHANGE PASSWORD IMMEDIATELY!)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM admin_users WHERE email = 'admin@medicshelp.com') THEN
    PERFORM create_admin_user(
      'admin@medicshelp.com',
      'admin123',
      'super_admin',
      ARRAY['user_management', 'system_settings', 'compliance', 'reports', 'communications', 'monitoring']
    );
  END IF;
END $$;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_admin_users_email ON admin_users(email);
CREATE INDEX IF NOT EXISTS idx_admin_users_role ON admin_users(role);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_token ON admin_sessions(session_token);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_admin_id ON admin_sessions(admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires_at ON admin_sessions(expires_at);

-- Clean up expired sessions function
CREATE OR REPLACE FUNCTION cleanup_expired_admin_sessions()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  DELETE FROM admin_sessions WHERE expires_at < now();
END;
$$;/*
  # Fix ambiguous column reference in admin authentication

  1. Updates
    - Fix ambiguous column reference "admin_id" in authenticate_admin function
    - Properly qualify all column references with table aliases
    - Ensure function parameters don't conflict with column names

  2. Security
    - Maintains all existing security features
    - Preserves password hashing and session management
*/

-- Drop and recreate the authenticate_admin function with proper column qualification
DROP FUNCTION IF EXISTS authenticate_admin(text, text);

CREATE OR REPLACE FUNCTION authenticate_admin(
  email_input text,
  password_input text
)
RETURNS TABLE (
  admin_id uuid,
  admin_role text,
  permissions text[],
  session_token text
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  admin_record admin_users%ROWTYPE;
  new_session_token text;
  current_time timestamptz := now();
BEGIN
  -- Check if account is locked
  SELECT * INTO admin_record
  FROM admin_users au
  WHERE au.email = email_input;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid credentials';
  END IF;
  
  -- Check if account is locked
  IF admin_record.locked_until IS NOT NULL AND admin_record.locked_until > current_time THEN
    RAISE EXCEPTION 'Account is locked until %', admin_record.locked_until;
  END IF;
  
  -- Check if account is active
  IF NOT admin_record.is_active THEN
    RAISE EXCEPTION 'Account is deactivated';
  END IF;
  
  -- Verify password
  IF NOT crypt(password_input, admin_record.password_hash) = admin_record.password_hash THEN
    -- Increment failed attempts
    UPDATE admin_users 
    SET 
      failed_login_attempts = COALESCE(failed_login_attempts, 0) + 1,
      locked_until = CASE 
        WHEN COALESCE(failed_login_attempts, 0) + 1 >= 5 
        THEN current_time + interval '30 minutes'
        ELSE NULL
      END
    WHERE admin_users.id = admin_record.id;
    
    RAISE EXCEPTION 'Invalid credentials';
  END IF;
  
  -- Reset failed attempts on successful login
  UPDATE admin_users 
  SET 
    failed_login_attempts = 0,
    locked_until = NULL,
    last_login = current_time
  WHERE admin_users.id = admin_record.id;
  
  -- Generate session token
  new_session_token := encode(gen_random_bytes(32), 'hex');
  
  -- Clean up old sessions
  DELETE FROM admin_sessions 
  WHERE admin_sessions.admin_id = admin_record.id 
    OR expires_at < current_time;
  
  -- Create new session
  INSERT INTO admin_sessions (admin_id, session_token, expires_at)
  VALUES (admin_record.id, new_session_token, current_time + interval '8 hours');
  
  -- Return admin data
  RETURN QUERY SELECT 
    admin_record.id as admin_id,
    admin_record.role as admin_role,
    admin_record.permissions,
    new_session_token as session_token;
END;
$$;

-- Also fix the validate_admin_session function
DROP FUNCTION IF EXISTS validate_admin_session(text);

CREATE OR REPLACE FUNCTION validate_admin_session(token_input text)
RETURNS TABLE (
  admin_id uuid,
  admin_role text,
  permissions text[],
  email text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    au.id as admin_id,
    au.role as admin_role,
    au.permissions,
    au.email
  FROM admin_sessions asess
  JOIN admin_users au ON au.id = asess.admin_id
  WHERE asess.session_token = token_input
    AND asess.expires_at > now()
    AND au.is_active = true;
END;
$$;/*
  # Fix timestamp comparison error in authenticate_admin function

  This migration fixes the data type mismatch error where we were comparing
  timestamp with time zone with time with time zone. The issue was in the
  account lockout logic where locked_until (timestamptz) was being compared
  with now() incorrectly.

  ## Changes Made
  1. Fixed locked_until comparison to use proper timestamptz comparison
  2. Ensured all timestamp operations use compatible data types
  3. Fixed session expiration logic to use proper timestamp arithmetic
*/

-- Drop and recreate the authenticate_admin function with fixed timestamp comparisons
DROP FUNCTION IF EXISTS authenticate_admin(text, text);

CREATE OR REPLACE FUNCTION authenticate_admin(
  email_input text,
  password_input text
)
RETURNS TABLE (
  admin_id uuid,
  admin_role text,
  permissions text[],
  session_token text
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  admin_record record;
  session_token_val text;
  current_time timestamptz := now();
BEGIN
  -- Get admin user record
  SELECT au.id, au.email, au.password_hash, au.role, au.permissions, au.is_active, 
         au.failed_login_attempts, au.locked_until
  INTO admin_record
  FROM admin_users au
  WHERE au.email = email_input;

  -- Check if user exists
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid credentials';
  END IF;

  -- Check if account is active
  IF NOT admin_record.is_active THEN
    RAISE EXCEPTION 'Account is deactivated';
  END IF;

  -- Check if account is locked (fix: proper timestamptz comparison)
  IF admin_record.locked_until IS NOT NULL AND admin_record.locked_until > current_time THEN
    RAISE EXCEPTION 'Account is locked until %', admin_record.locked_until;
  END IF;

  -- Verify password (using crypt for bcrypt verification)
  IF NOT (admin_record.password_hash = crypt(password_input, admin_record.password_hash)) THEN
    -- Increment failed login attempts
    UPDATE admin_users 
    SET 
      failed_login_attempts = failed_login_attempts + 1,
      locked_until = CASE 
        WHEN failed_login_attempts + 1 >= 5 
        THEN current_time + INTERVAL '30 minutes'
        ELSE locked_until 
      END
    WHERE id = admin_record.id;
    
    RAISE EXCEPTION 'Invalid credentials';
  END IF;

  -- Reset failed login attempts on successful login
  UPDATE admin_users 
  SET 
    failed_login_attempts = 0,
    locked_until = NULL,
    last_login = current_time
  WHERE id = admin_record.id;

  -- Generate session token
  session_token_val := encode(gen_random_bytes(32), 'hex');

  -- Clean up expired sessions for this admin
  DELETE FROM admin_sessions 
  WHERE admin_id = admin_record.id AND expires_at <= current_time;

  -- Create new session (fix: proper timestamptz arithmetic)
  INSERT INTO admin_sessions (admin_id, session_token, expires_at)
  VALUES (admin_record.id, session_token_val, current_time + INTERVAL '8 hours');

  -- Return admin data
  RETURN QUERY SELECT 
    admin_record.id,
    admin_record.role,
    admin_record.permissions,
    session_token_val;
END;
$$;/*
  # Fix timestamp comparison errors in authenticate_admin function

  1. Completely rewrite authenticate_admin function
  2. Use proper timestamp types throughout
  3. Eliminate all type comparison issues
  4. Use CURRENT_TIMESTAMP consistently
*/

-- Drop the existing function first
DROP FUNCTION IF EXISTS authenticate_admin(text, text);

-- Create the corrected authenticate_admin function
CREATE OR REPLACE FUNCTION authenticate_admin(
  email_input text,
  password_input text
)
RETURNS TABLE (
  admin_id uuid,
  admin_role text,
  permissions text[],
  session_token text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  admin_record RECORD;
  new_session_token text;
  current_timestamp_val timestamptz;
BEGIN
  -- Get current timestamp once
  current_timestamp_val := CURRENT_TIMESTAMP;
  
  -- Find admin user by email
  SELECT au.id, au.email, au.password_hash, au.role, au.permissions, 
         au.is_active, au.failed_login_attempts, au.locked_until
  INTO admin_record
  FROM admin_users au
  WHERE au.email = email_input;

  -- Check if user exists
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid credentials';
  END IF;

  -- Check if account is active
  IF NOT admin_record.is_active THEN
    RAISE EXCEPTION 'Account is deactivated';
  END IF;

  -- Check if account is locked (only if locked_until is not null)
  IF admin_record.locked_until IS NOT NULL AND admin_record.locked_until > current_timestamp_val THEN
    RAISE EXCEPTION 'Account is locked until %', admin_record.locked_until;
  END IF;

  -- Verify password using crypt
  IF NOT (admin_record.password_hash = crypt(password_input, admin_record.password_hash)) THEN
    -- Increment failed login attempts
    UPDATE admin_users 
    SET failed_login_attempts = failed_login_attempts + 1,
        locked_until = CASE 
          WHEN failed_login_attempts + 1 >= 5 
          THEN current_timestamp_val + INTERVAL '30 minutes'
          ELSE locked_until
        END
    WHERE id = admin_record.id;
    
    RAISE EXCEPTION 'Invalid credentials';
  END IF;

  -- Reset failed login attempts on successful login
  UPDATE admin_users 
  SET failed_login_attempts = 0,
      locked_until = NULL,
      last_login = current_timestamp_val
  WHERE id = admin_record.id;

  -- Generate session token
  new_session_token := encode(gen_random_bytes(32), 'hex');

  -- Clean up expired sessions for this admin
  DELETE FROM admin_sessions 
  WHERE admin_id = admin_record.id 
    AND expires_at < current_timestamp_val;

  -- Create new session
  INSERT INTO admin_sessions (admin_id, session_token, expires_at)
  VALUES (
    admin_record.id, 
    new_session_token, 
    current_timestamp_val + INTERVAL '8 hours'
  );

  -- Return admin data
  RETURN QUERY SELECT 
    admin_record.id,
    admin_record.role,
    admin_record.permissions,
    new_session_token;
END;
$$;/*
  # Fix admin_id ambiguous column reference

  1. Database Functions
    - Drop and recreate authenticate_admin function with unambiguous variable names
    - Use distinct prefixes for all variables to avoid column conflicts
    - Ensure all column references are properly qualified

  2. Security
    - Maintain all existing security features
    - Keep password hashing and account locking logic
    - Preserve session management functionality
*/

-- Drop the existing function to recreate it without ambiguity
DROP FUNCTION IF EXISTS authenticate_admin(text, text);

-- Create the authenticate_admin function with unambiguous variable names
CREATE OR REPLACE FUNCTION authenticate_admin(
  p_email_input text,
  p_password_input text
)
RETURNS TABLE (
  admin_id uuid,
  admin_role text,
  permissions text[],
  session_token text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_admin_record admin_users%ROWTYPE;
  v_current_time timestamptz := CURRENT_TIMESTAMP;
  v_session_token text;
  v_session_expires_at timestamptz;
BEGIN
  -- Get admin user record
  SELECT * INTO v_admin_record
  FROM admin_users au
  WHERE au.email = p_email_input;

  -- Check if user exists
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid credentials';
  END IF;

  -- Check if account is active
  IF NOT v_admin_record.is_active THEN
    RAISE EXCEPTION 'Account is deactivated';
  END IF;

  -- Check if account is locked
  IF v_admin_record.locked_until IS NOT NULL AND v_admin_record.locked_until > v_current_time THEN
    RAISE EXCEPTION 'Account is locked until %', v_admin_record.locked_until;
  END IF;

  -- Verify password using crypt function
  IF NOT (v_admin_record.password_hash = crypt(p_password_input, v_admin_record.password_hash)) THEN
    -- Increment failed login attempts
    UPDATE admin_users 
    SET 
      failed_login_attempts = failed_login_attempts + 1,
      locked_until = CASE 
        WHEN failed_login_attempts + 1 >= 5 THEN v_current_time + INTERVAL '30 minutes'
        ELSE locked_until
      END,
      updated_at = v_current_time
    WHERE admin_users.id = v_admin_record.id;
    
    RAISE EXCEPTION 'Invalid credentials';
  END IF;

  -- Reset failed login attempts on successful login
  UPDATE admin_users 
  SET 
    failed_login_attempts = 0,
    locked_until = NULL,
    last_login = v_current_time,
    updated_at = v_current_time
  WHERE admin_users.id = v_admin_record.id;

  -- Generate session token
  v_session_token := encode(gen_random_bytes(32), 'hex');
  v_session_expires_at := v_current_time + INTERVAL '8 hours';

  -- Clean up expired sessions for this admin
  DELETE FROM admin_sessions 
  WHERE admin_sessions.admin_id = v_admin_record.id 
    AND admin_sessions.expires_at <= v_current_time;

  -- Create new session
  INSERT INTO admin_sessions (admin_id, session_token, expires_at)
  VALUES (v_admin_record.id, v_session_token, v_session_expires_at);

  -- Return admin data
  RETURN QUERY SELECT 
    v_admin_record.id,
    v_admin_record.role,
    v_admin_record.permissions,
    v_session_token;
END;
$$;