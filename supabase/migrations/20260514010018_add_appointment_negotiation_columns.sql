/*
  # Add Appointment Negotiation Columns

  ## Summary
  Extends the appointments table to support a full negotiation workflow between
  customers and healthcare providers:

  1. **New Columns on `appointments`**
     - `provider_response` — current provider action: pending | accepted | declined | modified
     - `provider_reason` — reason text for decline or modification
     - `modification_options` — JSONB array of alternative date/time/type options the provider offers
     - `customer_response` — customer's reply to a modification: accepted | accepted_option | cancelled
     - `customer_cancel_reason` — reason if customer cancels after a modification offer
     - `selected_option_index` — which modification option index the customer chose (null = accepted original)

  2. **RLS Policies**
     - Providers can update provider_response, provider_reason, modification_options on their own appointments
     - Customers can update customer_response, customer_cancel_reason, selected_option_index on their own appointments

  ## Notes
  - Existing status column ('scheduled','completed','cancelled') is preserved and updated by application logic
  - modification_options format: [{ date, time, type, notes }]
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'appointments' AND column_name = 'provider_response'
  ) THEN
    ALTER TABLE public.appointments
      ADD COLUMN provider_response text DEFAULT 'pending'
        CHECK (provider_response IN ('pending','accepted','declined','modified')),
      ADD COLUMN provider_reason text,
      ADD COLUMN modification_options jsonb,
      ADD COLUMN customer_response text
        CHECK (customer_response IN ('accepted','accepted_option','cancelled') OR customer_response IS NULL),
      ADD COLUMN customer_cancel_reason text,
      ADD COLUMN selected_option_index integer;
  END IF;
END $$;

-- Allow providers to respond to appointments assigned to them
DROP POLICY IF EXISTS "Providers can update their appointment responses" ON public.appointments;
CREATE POLICY "Providers can update their appointment responses"
  ON public.appointments
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = provider_id)
  WITH CHECK (auth.uid() = provider_id);

-- Allow customers to respond to modifications
DROP POLICY IF EXISTS "Patients can update their customer response" ON public.appointments;
CREATE POLICY "Patients can update their customer response"
  ON public.appointments
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = patient_id)
  WITH CHECK (auth.uid() = patient_id);
