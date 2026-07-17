CREATE POLICY "providers_delete_waitlist" ON appointment_waitlist FOR DELETE TO authenticated
  USING (auth.uid() = provider_id);