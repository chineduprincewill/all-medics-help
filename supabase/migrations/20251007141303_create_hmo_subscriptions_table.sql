/*
  # Create HMO Subscriptions Table and View

  1. New Tables
    - `hmo_subscriptions` - HMO subscription management
      - `id` (uuid, primary key)
      - `customer_id` (uuid, foreign key to profiles)
      - `provider_id` (uuid, foreign key to profiles)
      - `enrollee_number` (text, not null) - HMO enrollee number
      - `coverage_expiration_date` (date, not null) - When coverage expires
      - `subscription_status` (text, not null) - Status of subscription
      - `is_primary` (boolean) - Whether this is primary HMO
      - `verified_at` (timestamptz) - When subscription was verified
      - `verified_by` (uuid, foreign key to profiles) - Who verified it
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Views
    - `hmo_subscription_summary` - View with joined customer and provider names

  3. Security
    - Enable RLS on hmo_subscriptions table
    - Add policies for customers to view their subscriptions
    - Add policies for providers to view and verify subscriptions
    
  4. Indexes
    - Add indexes for customer_id, provider_id, status lookups
    - Add index for enrollee_number
    - Add index for expiration date
    
  5. Constraints
    - Check that customer and provider are different
    - Check that expiration date is in the future
    - Check subscription_status values
*/

-- Create hmo_subscriptions table
CREATE TABLE IF NOT EXISTS hmo_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  provider_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  enrollee_number text NOT NULL,
  coverage_expiration_date date NOT NULL,
  subscription_status text NOT NULL DEFAULT 'pending_verification',
  is_primary boolean DEFAULT false,
  verified_at timestamptz,
  verified_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT hmo_subscriptions_customer_provider_check 
    CHECK (customer_id <> provider_id),
  CONSTRAINT hmo_subscriptions_coverage_expiration_check 
    CHECK (coverage_expiration_date > CURRENT_DATE),
  CONSTRAINT hmo_subscriptions_status_check CHECK (
    subscription_status IN (
      'pending_verification',
      'verified',
      'disclaimed',
      'expired'
    )
  )
);

ALTER TABLE hmo_subscriptions ENABLE ROW LEVEL SECURITY;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_hmo_subscriptions_customer_id 
  ON hmo_subscriptions(customer_id);

CREATE INDEX IF NOT EXISTS idx_hmo_subscriptions_provider_id 
  ON hmo_subscriptions(provider_id);

CREATE INDEX IF NOT EXISTS idx_hmo_subscriptions_status 
  ON hmo_subscriptions(subscription_status);

CREATE INDEX IF NOT EXISTS idx_hmo_subscriptions_expiration 
  ON hmo_subscriptions(coverage_expiration_date);

CREATE INDEX IF NOT EXISTS idx_hmo_subscriptions_enrollee_number 
  ON hmo_subscriptions(enrollee_number);

-- RLS Policies
CREATE POLICY "Customers can view their own HMO subscriptions"
  ON hmo_subscriptions FOR SELECT
  TO authenticated
  USING (customer_id = auth.uid());

CREATE POLICY "Customers can insert their own HMO subscriptions"
  ON hmo_subscriptions FOR INSERT
  TO authenticated
  WITH CHECK (customer_id = auth.uid());

CREATE POLICY "Customers can update their own HMO subscriptions"
  ON hmo_subscriptions FOR UPDATE
  TO authenticated
  USING (customer_id = auth.uid())
  WITH CHECK (customer_id = auth.uid());

CREATE POLICY "Providers can view their HMO subscriptions"
  ON hmo_subscriptions FOR SELECT
  TO authenticated
  USING (
    provider_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role = 'healthcare'
    )
  );

CREATE POLICY "Providers can verify HMO subscriptions"
  ON hmo_subscriptions FOR UPDATE
  TO authenticated
  USING (
    provider_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role = 'healthcare'
    )
  )
  WITH CHECK (
    provider_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role = 'healthcare'
    )
  );

-- Create hmo_subscription_summary view
CREATE OR REPLACE VIEW hmo_subscription_summary AS
SELECT
  hs.id,
  hs.customer_id,
  hs.provider_id,
  hs.enrollee_number,
  hs.coverage_expiration_date,
  hs.subscription_status,
  hs.is_primary,
  hs.verified_at,
  hs.verified_by,
  hs.created_at,
  hs.updated_at,
  cp.full_name as customer_name,
  pp.full_name as provider_name
FROM hmo_subscriptions hs
LEFT JOIN profiles cp ON hs.customer_id = cp.id
LEFT JOIN profiles pp ON hs.provider_id = pp.id;