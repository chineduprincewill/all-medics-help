/**
 * Canonical set of admin roles that map to admin_users.role CHECK constraint:
 *   CHECK (role IN ('super_admin','platform_admin','compliance_officer','moderator','analyst'))
 *
 * 'admin' is intentionally excluded — it is not a valid DB role.
 */
export const ADMIN_ROLES = [
  'super_admin',
  'platform_admin',
  'compliance_officer',
  'moderator',
  'analyst',
] as const;

export type AdminRole = (typeof ADMIN_ROLES)[number];

export function isValidAdminRole(role: string): role is AdminRole {
  return (ADMIN_ROLES as readonly string[]).includes(role);
}

export const ADMIN_ROLE_LABELS: Record<AdminRole, string> = {
  super_admin:        'Super Admin',
  platform_admin:     'Platform Admin',
  compliance_officer: 'Compliance Officer',
  moderator:          'Moderator',
  analyst:            'Analyst',
};
