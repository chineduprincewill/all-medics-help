/*
# Fix ambiguous "id" column in indigent RLS policies

## Problem
The admin SELECT RLS policies on indigent_status_assessments and
indigent_support_requests used `WHERE id = auth.uid()` inside an EXISTS
subquery against admin_users. Since both the policy's target table and
admin_users have an `id` column, PostgreSQL raised "column reference 'id'
is ambiguous".

## Fix
Qualify the column reference as `admin_users.id = auth.uid()` in both
policies so PostgreSQL knows exactly which table's id column to use.

## Security
No security changes — same access control, just disambiguated syntax.
*/

DROP POLICY IF EXISTS "admin_select_indigent_assessments" ON indigent_status_assessments;
CREATE POLICY "admin_select_indigent_assessments"
ON indigent_status_assessments FOR SELECT
TO authenticated
USING (
  EXISTS (SELECT 1 FROM admin_users WHERE admin_users.id = auth.uid() AND admin_users.is_active = true)
);

DROP POLICY IF EXISTS "admin_select_indigent_support_requests" ON indigent_support_requests;
CREATE POLICY "admin_select_indigent_support_requests"
ON indigent_support_requests FOR SELECT
TO authenticated
USING (
  EXISTS (SELECT 1 FROM admin_users WHERE admin_users.id = auth.uid() AND admin_users.is_active = true)
);
