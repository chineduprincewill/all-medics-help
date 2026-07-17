import { createContext, useContext } from 'react';

export interface LocationScope {
  continent_ids: string[] | null;
  country_ids:   string[] | null;
  state_ids:     string[] | null;
  region_ids:    string[] | null;
  city_ids:      string[] | null;
}

export interface AdminScopeValue {
  isSuperAdmin:  boolean;
  isGlobal:      boolean;
  scope:         LocationScope | null;
  /** Summarised label, e.g. "3 countries · 5 cities" or "Global Access" */
  scopeLabel:    string;
}

export const AdminScopeContext = createContext<AdminScopeValue>({
  isSuperAdmin: false,
  isGlobal: true,
  scope: null,
  scopeLabel: 'Global Access',
});

export function useAdminScope(): AdminScopeValue {
  return useContext(AdminScopeContext);
}

export function buildScopeLabel(scope: LocationScope | null, isSuperAdmin: boolean): string {
  if (isSuperAdmin || !scope) return 'Global Access';
  const parts: string[] = [];
  if (scope.continent_ids?.length) parts.push(`${scope.continent_ids.length} continent${scope.continent_ids.length > 1 ? 's' : ''}`);
  if (scope.country_ids?.length)   parts.push(`${scope.country_ids.length} countr${scope.country_ids.length > 1 ? 'ies' : 'y'}`);
  if (scope.state_ids?.length)     parts.push(`${scope.state_ids.length} state${scope.state_ids.length > 1 ? 's' : ''}`);
  if (scope.region_ids?.length)    parts.push(`${scope.region_ids.length} region${scope.region_ids.length > 1 ? 's' : ''}`);
  if (scope.city_ids?.length)      parts.push(`${scope.city_ids.length} cit${scope.city_ids.length > 1 ? 'ies' : 'y'}`);
  return parts.length ? parts.join(' · ') : 'No locations assigned';
}

export function isScopeGlobal(scope: LocationScope | null): boolean {
  if (!scope) return true;
  return !scope.continent_ids?.length && !scope.country_ids?.length &&
         !scope.state_ids?.length     && !scope.region_ids?.length  &&
         !scope.city_ids?.length;
}

/** Returns the scope arrays formatted for RPC params (null → undefined, empty array → undefined) */
export function scopeToRpcParams(scope: LocationScope | null): {
  p_scope_continent_ids?: string[];
  p_scope_country_ids?:   string[];
  p_scope_state_ids?:     string[];
  p_scope_region_ids?:    string[];
  p_scope_city_ids?:      string[];
} {
  if (!scope) return {};
  return {
    ...(scope.continent_ids?.length ? { p_scope_continent_ids: scope.continent_ids } : {}),
    ...(scope.country_ids?.length   ? { p_scope_country_ids:   scope.country_ids   } : {}),
    ...(scope.state_ids?.length     ? { p_scope_state_ids:     scope.state_ids     } : {}),
    ...(scope.region_ids?.length    ? { p_scope_region_ids:    scope.region_ids    } : {}),
    ...(scope.city_ids?.length      ? { p_scope_city_ids:      scope.city_ids      } : {}),
  };
}
