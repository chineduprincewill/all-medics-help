import { supabase } from './adminSupabase';

// Retry mechanism with exponential backoff
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  baseDelay: number = 1000
): Promise<T> {
  let lastError: Error;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      
      if (attempt === maxRetries) {
        throw lastError;
      }
      
      // Exponential backoff: 1s, 2s, 4s
      const delay = baseDelay * Math.pow(2, attempt);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  throw lastError!;
}

// Mock data for fallback when database is unavailable
const mockUsers = [
  {
    id: '550e8400-e29b-41d4-a716-446655440001',
    role: 'customer',
    full_name: 'John Smith',
    first_name: 'John',
    last_name: 'Smith',
    account_status: 'active',
    verification_status: 'verified',
    email_verified: true,
    created_at: '2024-01-15T10:30:00Z',
    updated_at: '2024-01-16T10:30:00Z',
    last_login: '2024-12-30T14:20:00Z',
    login_count: 45,
    profile_completion_percentage: 95,
    phone_number: '+1-555-0123',
    date_of_birth: '1985-03-15',
    gender: 'male',
    street_address: '123 Main St',
    continent_id: 'cont-1',
    country_id: 'country-1',
    state_id: 'state-1',
    region_id: 'region-1',
    city_id: 'city-1',
    district_id: 'district-1',
    latitude: 37.7749,
    longitude: -122.4194,
    terms_accepted: true,
    terms_accepted_at: '2024-01-15T10:30:00Z',
    verified_at: '2024-01-16T09:15:00Z',
    continent_name: 'North America',
    country_name: 'United States',
    state_name: 'California',
    region_name: 'Bay Area',
    city_name: 'San Francisco',
    district_name: 'Downtown',
    billing_information: {}
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440002',
    role: 'healthcare',
    full_name: 'Dr. Sarah Johnson',
    first_name: null,
    last_name: null,
    account_status: 'active',
    verification_status: 'verified',
    email_verified: true,
    created_at: '2024-02-01T08:45:00Z',
    updated_at: '2024-02-02T08:45:00Z',
    last_login: '2024-12-30T16:30:00Z',
    login_count: 128,
    profile_completion_percentage: 100,
    phone_number: '+1-555-0456',
    date_of_birth: '1978-07-22',
    gender: 'female',
    street_address: '456 Medical Center Dr',
    continent_id: 'cont-1',
    country_id: 'country-1',
    state_id: 'state-2',
    region_id: 'region-2',
    city_id: 'city-2',
    district_id: 'district-2',
    latitude: 40.7128,
    longitude: -74.0060,
    terms_accepted: true,
    terms_accepted_at: '2024-02-01T08:45:00Z',
    verified_at: '2024-02-02T11:20:00Z',
    specialization_id: 'spec-1',
    sub_specialty: 'Interventional Cardiology',
    name_tags: ['Dr.', 'MD', 'FACC'],
    licensing_authority_id: 'auth-1',
    registration_date: '2024-01-15',
    registration_number: 'REG-789',
    license_number: 'MD-12345',
    license_expiration_date: '2025-12-31',
    license_image_url: null,
    entity_type: 'individual',
    professional_email: 'sarah.johnson@hospital.com',
    official_email: null,
    website: 'https://drjohnson.com',
    acronym: null,
    establishment_act_title: null,
    establishment_act_pdf_url: null,
    provider_categories: null,
    hmo_information: {},
    billing_information: {},
    continent_name: 'North America',
    country_name: 'United States',
    state_name: 'New York',
    region_name: 'Metro Area',
    city_name: 'New York City',
    district_name: 'Manhattan',
    specialization_name: 'Cardiology',
    licensing_authority_name: 'New York Medical Board',
    licensing_authority_country: 'United States'
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440003',
    role: 'regulator',
    full_name: 'Texas Department of Health',
    first_name: null,
    last_name: null,
    account_status: 'active',
    verification_status: 'pending',
    email_verified: true,
    created_at: '2024-12-20T12:00:00Z',
    updated_at: '2024-12-21T12:00:00Z',
    last_login: '2024-12-29T09:45:00Z',
    login_count: 12,
    profile_completion_percentage: 75,
    phone_number: '+1-555-0789',
    date_of_birth: null,
    gender: null,
    street_address: '789 Government Plaza',
    continent_id: 'cont-1',
    country_id: 'country-1',
    state_id: 'state-3',
    region_id: 'region-3',
    city_id: 'city-3',
    district_id: 'district-3',
    latitude: 30.2672,
    longitude: -97.7431,
    terms_accepted: true,
    terms_accepted_at: '2024-12-20T12:00:00Z',
    verified_at: null,
    specialization_id: 'spec-2',
    sub_specialty: null,
    name_tags: null,
    licensing_authority_id: null,
    registration_date: null,
    registration_number: null,
    license_number: null,
    license_expiration_date: null,
    license_image_url: null,
    entity_type: 'institution',
    professional_email: null,
    official_email: 'contact@texashealth.gov',
    website: 'https://texashealth.gov',
    acronym: 'TDH',
    establishment_act_title: 'Texas Health and Safety Code',
    establishment_act_pdf_url: 'https://texashealth.gov/act.pdf',
    provider_categories: ['Hospitals', 'Clinics', 'Pharmacies'],
    hmo_information: {},
    billing_information: {},
    continent_name: 'North America',
    country_name: 'United States',
    state_name: 'Texas',
    region_name: 'Central Texas',
    city_name: 'Austin',
    district_name: 'Downtown',
    specialization_name: 'Healthcare Regulation',
    licensing_authority_name: null,
    licensing_authority_country: null
  }
];

export interface AdminLoginCredentials {
  email: string;
  password: string;
}

export interface AdminSession {
  admin_id: string;
  admin_role: string;
  full_name: string;
  permissions: string[];
  session_token: string;
}

export class AdminAPI {
  static async login(credentials: AdminLoginCredentials): Promise<AdminSession> {
    const { data, error } = await supabase.rpc('authenticate_admin', {
      email_input: credentials.email,
      password_input: credentials.password
    });

    if (error) throw error;
    if (!data || data.length === 0) throw new Error('Invalid credentials');

    return Array.isArray(data) ? data[0] : data;
  }

  static async logout(sessionToken: string): Promise<void> {
    const { error } = await supabase
      .from('admin_sessions')
      .delete()
      .eq('session_token', sessionToken);

    if (error) throw error;
  }

  static async validateSession(sessionToken: string): Promise<boolean> {
    const { data, error } = await supabase
      .from('admin_sessions')
      .select('expires_at')
      .eq('session_token', sessionToken)
      .single();

    if (error || !data) return false;
    
    return new Date(data.expires_at) > new Date();
  }

  static async logAction(
    adminId: string,
    action: string,
    resourceType: string,
    resourceId?: string,
    oldValues?: any,
    newValues?: any
  ): Promise<void> {
    const { error } = await supabase.rpc('log_admin_action', {
      p_admin_id: adminId,
      p_action: action,
      p_resource_type: resourceType,
      p_resource_id: resourceId,
      p_old_values: oldValues,
      p_new_values: newValues
    });

    if (error) throw error;
  }

  static async getPlatformMetrics(timeRange: string = '24 hours') {
    try {
      return await retryWithBackoff(async () => {
        // Call the existing get_platform_metrics function
        const { data, error } = await supabase.rpc('get_platform_metrics', {
          time_range: timeRange
        });

        if (error) {
          console.warn('Error calling get_platform_metrics, calculating manually:', error);
          // Fall back to manual calculation using admin function
          const { data: usersData, error: usersError } = await supabase.rpc('admin_get_all_users', {
            p_role: null,
            p_status: null,
            p_verification: null,
            p_search: null,
            p_limit: 10000,
            p_offset: 0,
            p_scope_continent_ids: null,
            p_scope_country_ids: null,
            p_scope_state_ids: null,
            p_scope_region_ids: null,
            p_scope_city_ids: null,
          });

          if (usersError) throw usersError;

          const allUsers = usersData || [];
          const yesterday = new Date(new Date().getTime() - 24 * 60 * 60 * 1000);

          // Calculate metrics
          const usersByRole = allUsers.reduce((acc: Record<string, number>, user: any) => {
            acc[user.role] = (acc[user.role] || 0) + 1;
            return acc;
          }, {});

          const usersByStatus = allUsers.reduce((acc: Record<string, number>, user: any) => {
            acc[user.account_status] = (acc[user.account_status] || 0) + 1;
            return acc;
          }, {});

          const usersByVerification = allUsers.reduce((acc: Record<string, number>, user: any) => {
            acc[user.verification_status] = (acc[user.verification_status] || 0) + 1;
            return acc;
          }, {});

          const newToday = allUsers.filter((user: any) =>
            new Date(user.created_at) >= yesterday
          ).length;

          const activeSessions = allUsers.filter((user: any) =>
            user.last_login && new Date(user.last_login) >= yesterday
          ).length;

          return {
            users: {
              total: allUsers.length,
              new_today: newToday,
              active_sessions: activeSessions,
              by_role: usersByRole,
              by_status: usersByStatus,
              by_verification: usersByVerification,
              growth_rate: 0
            },
            appointments: {
              total_today: 0,
              pending: 0,
              completed_today: 0
            },
            marketplace: {
              total_products: 0,
              new_products_today: 0,
              active_products: 0
            },
            security: {
              open_alerts: 0,
              failed_logins_today: 0,
              suspended_users: usersByStatus['suspended'] || 0
            }
          };
        }

        return data;
      });
    } catch (error) {
      console.error('Failed to get platform metrics:', error);
      return {
        users: {
          total: 0,
          new_today: 0,
          active_sessions: 0,
          by_role: {},
          by_status: {},
          by_verification: {},
          growth_rate: 0
        },
        appointments: {
          total_today: 0,
          pending: 0,
          completed_today: 0
        },
        marketplace: {
          total_products: 0,
          new_products_today: 0,
          active_products: 0
        },
        security: {
          open_alerts: 0,
          failed_logins_today: 0,
          suspended_users: 0
        }
      };
    }
  }

  static async generateComplianceReport(startDate: string, endDate: string) {
    const { data, error } = await supabase.rpc('generate_compliance_report', {
      p_start_date: startDate,
      p_end_date: endDate
    });

    if (error) throw error;
    return data;
  }

  static async getUsers(filters: {
    role?: string;
    status?: string;
    verification?: string;
    search?: string;
    page?: number;
    limit?: number;
    scope?: {
      continent_ids?: string[] | null;
      country_ids?:   string[] | null;
      state_ids?:     string[] | null;
      region_ids?:    string[] | null;
      city_ids?:      string[] | null;
    };
  } = {}) {
    try {
      return await retryWithBackoff(async () => {
        const page = filters.page || 1;
        const limit = filters.limit || 50;
        const offset = (page - 1) * limit;
        const sc = filters.scope;

        const { data, error } = await supabase.rpc('admin_get_all_users', {
          p_role:           filters.role && filters.role !== 'all' ? filters.role : null,
          p_status:         filters.status && filters.status !== 'all' ? filters.status : null,
          p_verification:   filters.verification && filters.verification !== 'all' ? filters.verification : null,
          p_search:         filters.search || null,
          p_limit:          limit,
          p_offset:         offset,
          p_scope_continent_ids: sc?.continent_ids?.length ? sc.continent_ids : null,
          p_scope_country_ids:   sc?.country_ids?.length   ? sc.country_ids   : null,
          p_scope_state_ids:     sc?.state_ids?.length     ? sc.state_ids     : null,
          p_scope_region_ids:    sc?.region_ids?.length    ? sc.region_ids    : null,
          p_scope_city_ids:      sc?.city_ids?.length      ? sc.city_ids      : null,
        });

        if (error) throw error;

        const { data: countData, error: countError } = await supabase.rpc('admin_get_users_count', {
          p_role:           filters.role && filters.role !== 'all' ? filters.role : null,
          p_status:         filters.status && filters.status !== 'all' ? filters.status : null,
          p_verification:   filters.verification && filters.verification !== 'all' ? filters.verification : null,
          p_search:         filters.search || null,
          p_scope_continent_ids: sc?.continent_ids?.length ? sc.continent_ids : null,
          p_scope_country_ids:   sc?.country_ids?.length   ? sc.country_ids   : null,
          p_scope_state_ids:     sc?.state_ids?.length     ? sc.state_ids     : null,
          p_scope_region_ids:    sc?.region_ids?.length    ? sc.region_ids    : null,
          p_scope_city_ids:      sc?.city_ids?.length      ? sc.city_ids      : null,
        });

        if (countError) throw countError;

        return {
          users: data || [],
          total: countData || 0
        };
      });
    } catch (error) {
      console.error('Error fetching users from database:', error);
      if (error instanceof Error) {
        console.error('Error details:', {
          message: error.message,
          name: error.name,
          stack: error.stack
        });
      }

      return { users: [], total: 0 };
    }
  }

  static async updateUserStatus(userId: string, status: string) {
    try {
      return await retryWithBackoff(async () => {
        const { error } = await supabase
          .from('profiles')
          .update({ 
            account_status: status,
            updated_at: new Date().toISOString()
          })
          .eq('id', userId);

        if (error) throw error;
      });
    } catch (error) {
      console.warn('Failed to update user status, database unavailable:', error);
      // In a real app, you might queue this operation for later
      throw new Error('Unable to update user status at this time. Please try again later.');
    }
  }

  static async updateUserVerification(userId: string, status: string) {
    try {
      // Get current admin's session to pass to the SECURITY DEFINER RPC
      // (direct profile UPDATE is blocked by RLS for cross-user updates)
      const { data: { session } } = await supabase.auth.getSession();
      const adminId = session?.user?.id;
      if (!adminId) throw new Error('No active session');

      return await retryWithBackoff(async () => {
        const { error } = await supabase.rpc('admin_update_user_verification_status', {
          p_user_id: userId,
          p_status: status,
          p_admin_id: adminId,
        });

        if (error) throw error;
      });
    } catch (error) {
      console.warn('Failed to update user verification:', error);
      throw new Error('Unable to update user verification at this time. Please try again later.');
    }
  }

  static async getAuditLogs(filters: {
    startDate?: string;
    endDate?: string;
    action?: string;
    entityType?: string;
    userId?: string;
    page?: number;
    limit?: number;
  } = {}) {
    let query = supabase
      .from('audit_logs')
      .select('*');

    if (filters.startDate) {
      query = query.gte('timestamp', filters.startDate);
    }

    if (filters.endDate) {
      query = query.lte('timestamp', filters.endDate);
    }

    if (filters.action) {
      query = query.eq('action', filters.action);
    }

    if (filters.entityType) {
      query = query.eq('entity_type', filters.entityType);
    }

    if (filters.userId) {
      query = query.eq('user_id', filters.userId);
    }

    const { data, error, count } = await query
      .order('timestamp', { ascending: false })
      .range(
        ((filters.page || 1) - 1) * (filters.limit || 100),
        (filters.page || 1) * (filters.limit || 100) - 1
      );

    if (error) throw error;

    return {
      logs: data || [],
      total: count || 0
    };
  }

  static async cleanupExpiredSessions(): Promise<number> {
    const { data, error } = await supabase.rpc('cleanup_expired_sessions');

    if (error) throw error;
    return data || 0;
  }

  /** Set geographic scope for an admin (super_admin only, calls SECURITY DEFINER RPC) */
  static async setAdminLocationScope(adminId: string, scope: {
    continent_ids: string[] | null;
    country_ids:   string[] | null;
    state_ids:     string[] | null;
    region_ids:    string[] | null;
    city_ids:      string[] | null;
  }) {
    const { error } = await supabase.rpc('admin_set_location_scope', {
      p_target_admin_id: adminId,
      p_continent_ids:   scope.continent_ids,
      p_country_ids:     scope.country_ids,
      p_state_ids:       scope.state_ids,
      p_region_ids:      scope.region_ids,
      p_city_ids:        scope.city_ids,
    });
    if (error) throw error;
  }

  /** Load all items at a geographic level, with optional parent filtering */
  static async getContinents(): Promise<{ id: string; name: string; code: string }[]> {
    const { data, error } = await supabase
      .from('continents').select('id, name, code').order('name');
    if (error) throw error;
    return data || [];
  }

  static async getCountries(continentIds?: string[]): Promise<{ id: string; name: string; code: string; continent_id: string }[]> {
    let q = supabase.from('countries').select('id, name, code, continent_id').order('name');
    if (continentIds?.length) q = q.in('continent_id', continentIds);
    const { data, error } = await q;
    if (error) throw error;
    return data || [];
  }

  static async getStates(countryIds?: string[]): Promise<{ id: string; name: string; country_id: string }[]> {
    let q = supabase.from('states').select('id, name, country_id').order('name');
    if (countryIds?.length) q = q.in('country_id', countryIds);
    const { data, error } = await q;
    if (error) throw error;
    return data || [];
  }

  static async getRegions(stateIds?: string[]): Promise<{ id: string; name: string; state_id: string }[]> {
    let q = supabase.from('regions').select('id, name, state_id').order('name');
    if (stateIds?.length) q = q.in('state_id', stateIds);
    const { data, error } = await q;
    if (error) throw error;
    return data || [];
  }

  static async getCities(stateIds?: string[]): Promise<{ id: string; name: string; state_id: string }[]> {
    let q = supabase.from('cities').select('id, name, state_id').order('name');
    if (stateIds?.length) q = q.in('state_id', stateIds);
    const { data, error } = await q;
    if (error) throw error;
    return data || [];
  }

  static async getAdminUsers() {
    try {
      return await retryWithBackoff(async () => {
        const { data, error } = await supabase.rpc('admin_get_admin_users_in_scope');
        if (error) throw error;
        return (data as any[]) || [];
      });
    } catch (error) {
      console.warn('Failed to fetch admin users:', error);
      return [];
    }
  }

  static async toggleAdminActive(adminId: string, isActive: boolean) {
    const { error } = await supabase.rpc('admin_toggle_admin_active', {
      p_target_id: adminId,
      p_is_active: isActive,
    });
    if (error) throw new Error(error.message);
  }

  static async createAdminUser(adminData: {
    email: string;
    password: string;
    role: string;
    permissions: string[];
    firstName?: string;
    lastName?: string;
    scope?: {
      continent_ids?: string[] | null;
      country_ids?:   string[] | null;
      state_ids?:     string[] | null;
      region_ids?:    string[] | null;
      city_ids?:      string[] | null;
    } | null;
  }) {
    // ── Step 1: Edge function creates the Supabase Auth user ────────────────
    // (requires service-role key, which only the edge function can hold securely)
    const { data: fnData, error: fnError } = await supabase.functions.invoke(
      'create-admin-user',
      { body: { email: adminData.email, password: adminData.password, role: adminData.role } }
    );

    if (fnError) {
      const msg = await AdminAPI._extractFnError(fnError, 'Auth user creation failed');
      throw new Error(msg);
    }

    const newUserId: string | undefined = fnData?.userId;
    if (!newUserId) {
      throw new Error('Auth user was created but no user ID was returned. Please refresh and check.');
    }

    // ── Step 2: SECURITY DEFINER Postgres RPC finalises the rest ────────────
    // (updates profile, inserts admin_users row — all within a single transaction,
    //  no edge function overhead, proper Postgres error messages)
    const scope = adminData.scope ?? null;
    const { error: rpcError } = await supabase.rpc('finalize_admin_creation', {
      p_new_user_id:   newUserId,
      p_email:         adminData.email,
      p_role:          adminData.role,
      p_permissions:   adminData.permissions,
      p_first_name:    adminData.firstName?.trim() || null,
      p_last_name:     adminData.lastName?.trim()  || null,
      p_continent_ids: scope?.continent_ids ?? null,
      p_country_ids:   scope?.country_ids   ?? null,
      p_state_ids:     scope?.state_ids     ?? null,
      p_region_ids:    scope?.region_ids    ?? null,
      p_city_ids:      scope?.city_ids      ?? null,
    });

    if (rpcError) {
      // Auth user was created but finalisation failed — attempt cleanup
      console.error('[createAdminUser] RPC finalize failed, auth user may be orphaned:', rpcError);
      throw new Error(rpcError.message || 'Failed to finalize admin user creation');
    }

    return newUserId;
  }

  // Extracts a human-readable error string from a FunctionsError of any subtype.
  private static async _extractFnError(error: unknown, fallback: string): Promise<string> {
    const e = error as any;
    // FunctionsHttpError: .context is the raw Response (body not yet read)
    if (e?.context instanceof Response) {
      try {
        const text = await (e.context as Response).clone().text();
        if (text) {
          try {
            const body = JSON.parse(text) as Record<string, unknown>;
            const raw = body?.error ?? body?.message ?? body?.msg;
            const extracted = typeof raw === 'string' ? raw.trim() : '';
            if (extracted && extracted !== '{}' && extracted !== 'null') return extracted;
          } catch { /* not JSON */ }
          if (text !== '{}' && text !== 'null') return text.slice(0, 300);
        }
      } catch { /* ignore read errors */ }
    }
    // FunctionsFetchError / FunctionsRelayError: .message is the SDK message
    if (typeof e?.message === 'string' && e.message) return e.message;
    return fallback;
  }

  static async updateAdminUser(adminId: string, updates: {
    role?: string;
    permissions?: string[];
    is_active?: boolean;
    continent_ids?: string[] | null;
    country_ids?:   string[] | null;
    state_ids?:     string[] | null;
    region_ids?:    string[] | null;
    city_ids?:      string[] | null;
  }) {
    try {
      return await retryWithBackoff(async () => {
        const { error } = await supabase
          .from('admin_users')
          .update({
            ...updates,
            updated_at: new Date().toISOString()
          })
          .eq('id', adminId);

        if (error) throw error;
      });
    } catch (error) {
      console.error('Failed to update admin user:', error);
      throw new Error('Unable to update admin user at this time. Please try again later.');
    }
  }

  static async deleteAdminUser(adminId: string) {
    try {
      return await retryWithBackoff(async () => {
        const { error } = await supabase
          .from('admin_users')
          .delete()
          .eq('id', adminId);

        if (error) throw error;
      });
    } catch (error) {
      console.error('Failed to delete admin user:', error);
      throw new Error('Unable to delete admin user at this time. Please try again later.');
    }
  }

  static async getLicensingAuthorities(adminId: string, verificationStatus: 'all' | 'pending' | 'verified' = 'all') {
    try {
      return await retryWithBackoff(async () => {
        const { data, error } = await supabase.rpc('get_licensing_authorities_for_admin', {
          p_admin_id: adminId,
          p_verification_status: verificationStatus
        });

        if (error) throw error;
        return data;
      });
    } catch (error) {
      console.error('Failed to fetch licensing authorities:', error);
      throw new Error('Unable to fetch licensing authorities at this time. Please try again later.');
    }
  }

  static async verifyLicensingAuthority(adminId: string, authorityId: string, notes?: string) {
    try {
      return await retryWithBackoff(async () => {
        const { data, error } = await supabase.rpc('verify_licensing_authority', {
          p_admin_id: adminId,
          p_authority_id: authorityId,
          p_notes: notes || null
        });

        if (error) throw error;
        return data;
      });
    } catch (error) {
      console.error('Failed to verify licensing authority:', error);
      throw new Error('Unable to verify licensing authority at this time. Please try again later.');
    }
  }

  static async unverifyLicensingAuthority(adminId: string, authorityId: string, reason?: string) {
    try {
      return await retryWithBackoff(async () => {
        const { data, error } = await supabase.rpc('unverify_licensing_authority', {
          p_admin_id: adminId,
          p_authority_id: authorityId,
          p_reason: reason || null
        });

        if (error) throw error;
        return data;
      });
    } catch (error) {
      console.error('Failed to unverify licensing authority:', error);
      throw new Error('Unable to unverify licensing authority at this time. Please try again later.');
    }
  }

  // Entity Verification Methods (Regulators & Healthcare Institutions)
  static async getPendingEntityVerifications() {
    try {
      return await retryWithBackoff(async () => {
        const { data, error } = await supabase.rpc('get_pending_entity_verifications');

        if (error) throw error;
        return data || [];
      });
    } catch (error) {
      console.error('Failed to fetch pending entity verifications:', error);
      throw new Error('Unable to fetch pending entity verifications at this time. Please try again later.');
    }
  }

  static async approveEntityVerification(entityId: string, notes?: string) {
    try {
      return await retryWithBackoff(async () => {
        const { data, error } = await supabase.rpc('admin_update_entity_verification', {
          p_entity_id: entityId,
          p_verification_status: 'verified',
          p_admin_notes: notes || null
        });

        if (error) throw error;
        return data;
      });
    } catch (error) {
      console.error('Failed to approve entity verification:', error);
      throw new Error('Unable to approve entity verification at this time. Please try again later.');
    }
  }

  static async rejectEntityVerification(entityId: string, notes?: string) {
    try {
      return await retryWithBackoff(async () => {
        const { data, error } = await supabase.rpc('admin_update_entity_verification', {
          p_entity_id: entityId,
          p_verification_status: 'rejected',
          p_admin_notes: notes || null
        });

        if (error) throw error;
        return data;
      });
    } catch (error) {
      console.error('Failed to reject entity verification:', error);
      throw new Error('Unable to reject entity verification at this time. Please try again later.');
    }
  }

  // Backward compatibility - Regulator Verification Methods
  static async getPendingRegulatorVerifications() {
    try {
      return await retryWithBackoff(async () => {
        const { data, error } = await supabase.rpc('get_pending_regulator_verifications');

        if (error) throw error;
        return data || [];
      });
    } catch (error) {
      console.error('Failed to fetch pending regulator verifications:', error);
      throw new Error('Unable to fetch pending regulator verifications at this time. Please try again later.');
    }
  }

  static async approveRegulatorVerification(regulatorId: string, notes?: string) {
    return this.approveEntityVerification(regulatorId, notes);
  }

  static async rejectRegulatorVerification(regulatorId: string, notes?: string) {
    return this.rejectEntityVerification(regulatorId, notes);
  }

  // Healthcare Institution Verification Methods
  static async getPendingInstitutionVerifications() {
    try {
      return await retryWithBackoff(async () => {
        const { data, error } = await supabase.rpc('get_pending_entity_verifications');

        if (error) throw error;

        // Filter for institutions only
        const institutions = (data || []).filter((entity: any) =>
          entity.entity_role === 'healthcare' && entity.entity_type === 'institution'
        );

        return institutions;
      });
    } catch (error) {
      console.error('Failed to fetch pending institution verifications:', error);
      throw new Error('Unable to fetch pending institution verifications at this time. Please try again later.');
    }
  }

  static async approveInstitutionVerification(institutionId: string, notes?: string) {
    return this.approveEntityVerification(institutionId, notes);
  }

  static async rejectInstitutionVerification(institutionId: string, notes?: string) {
    return this.rejectEntityVerification(institutionId, notes);
  }

  static async getAdminNotifications(status?: string) {
    try {
      return await retryWithBackoff(async () => {
        let query = supabase
          .from('admin_notifications')
          .select('*')
          .order('created_at', { ascending: false });

        if (status) {
          query = query.eq('status', status);
        }

        const { data, error } = await query;

        if (error) throw error;
        return data || [];
      });
    } catch (error) {
      console.error('Failed to fetch admin notifications:', error);
      throw new Error('Unable to fetch admin notifications at this time. Please try again later.');
    }
  }

  static async giveFinalApproval(providerId: string, adminId: string, adminNotes?: string) {
    try {
      return await retryWithBackoff(async () => {
        const { data, error } = await supabase.rpc('admin_final_approve_healthcare_provider', {
          p_admin_id: adminId,
          p_provider_id: providerId,
          p_admin_notes: adminNotes || null
        });

        if (error) throw error;

        // Check if the function returned an error
        if (data && !data.success) {
          throw new Error(data.error || 'Failed to give final approval');
        }

        return data;
      });
    } catch (error) {
      console.error('Failed to give final approval:', error);
      throw new Error('Unable to give final approval at this time. Please try again later.');
    }
  }
}