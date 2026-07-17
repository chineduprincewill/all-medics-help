import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AdminAPI } from '../lib/adminApi';
import { IdentityVerificationAPI, IdentityVerificationRequest } from '../lib/identityVerificationApi';
import { supabase } from '../lib/adminSupabase';
import { toast } from 'sonner';
import { useAdminScope, type LocationScope } from '../lib/adminScope';
import { Users, Plus, CreditCard as Edit, Trash2, Search, Filter, Download, Eye, EyeOff, Shield, CheckCircle, XCircle, Clock, AlertTriangle, Mail, Phone, MapPin, Calendar, Activity, BarChart3, TrendingUp, TrendingDown, RefreshCw, Copy, ExternalLink, Settings, Lock, Unlock, UserCheck, UserX, Crown, Key, Globe, ChevronRight, Loader2 } from 'lucide-react';

interface User {
  id: string;
  role: string;
  full_name: string;
  first_name: string;
  last_name: string;
  account_status: string;
  verification_status: string;
  email_verified: boolean;
  created_at: string;
  last_login: string;
  login_count: number;
  profile_completion_percentage: number;
  phone_number: string;
  license_number: string;
  specialization: string;
  professional_email: string;
  official_email: string;
  website: string;
  street_address: string;
  continent_id: string;
  country_id: string;
  state_id: string;
  region_id: string;
  city_id: string;
  district_id: string;
  latitude: number;
  longitude: number;
  date_of_birth: string;
  gender: string;
  licensing_authority_id: string;
  registration_number: string;
  license_expiration_date: string;
  entity_type: string;
  acronym: string;
  establishment_act_title: string;
  establishment_act_pdf_url: string;
  provider_categories: string[];
  terms_accepted: boolean;
  terms_accepted_at: string;
  verified_at: string;
  updated_at: string;
  // Related data
  continent_name?: string;
  country_name?: string;
  state_name?: string;
  region_name?: string;
  city_name?: string;
  district_name?: string;
  licensing_authority_name?: string;
  specialization_name?: string;
  regulator_verification_status?: string;
  regulator_review_notes?: string;
  regulator_reviewed_at?: string;
}

interface AdminUser {
  id: string;
  email: string;
  role: string;
  permissions: string[];
  is_active: boolean;
  last_login: string;
  failed_login_attempts: number;
  locked_until: string;
  created_at: string;
  updated_at: string;
  continent_ids:    string[] | null;
  country_ids:      string[] | null;
  state_ids:        string[] | null;
  region_ids:       string[] | null;
  city_ids:         string[] | null;
  created_by?:      string | null;
  created_by_name?: string | null;
}

interface UserStats {
  total: number;
  new_today: number;
  active_sessions: number;
  by_role: Record<string, number>;
  by_status: Record<string, number>;
  by_verification: Record<string, number>;
  growth_rate: number;
}

// ── Geographic scope helpers ─────────────────────────────────────────────────

const SCOPE_TABS = ['continents', 'countries', 'states', 'regions', 'cities'] as const;
type ScopeTabKey = typeof SCOPE_TABS[number];

function getCreatorScopeLevel(scope: LocationScope | null): number {
  if (!scope) return -1;
  if ((scope.continent_ids || []).length) return 0;
  if ((scope.country_ids   || []).length) return 1;
  if ((scope.state_ids     || []).length) return 2;
  if ((scope.region_ids    || []).length) return 3;
  if ((scope.city_ids      || []).length) return 4;
  return -1;
}

function getVisibleScopeTabs(creatorLevel: number): ScopeTabKey[] {
  return SCOPE_TABS.filter((_, i) => i > creatorLevel);
}

type GeoData = {
  continents: { id: string; name: string; code: string }[];
  countries:  { id: string; name: string; code: string; continent_id: string }[];
  states:     { id: string; name: string; country_id: string }[];
  regions:    { id: string; name: string; state_id: string }[];
  cities:     { id: string; name: string; state_id: string }[];
};

function filterGeoDataForCreator(data: GeoData, creatorScope: LocationScope | null): GeoData {
  if (!creatorScope) return data;
  const cCont  = new Set(creatorScope.continent_ids || []);
  const cCount = new Set(creatorScope.country_ids   || []);
  const cState = new Set(creatorScope.state_ids     || []);
  const cReg   = new Set(creatorScope.region_ids    || []);
  const cCity  = new Set(creatorScope.city_ids      || []);

  if (cCont.size) {
    const conts    = data.continents.filter(c => cCont.has(c.id));
    const contIds  = new Set(conts.map(c => c.id));
    const countries = data.countries.filter(c => contIds.has(c.continent_id));
    const countIds = new Set(countries.map(c => c.id));
    const states   = data.states.filter(s => countIds.has(s.country_id));
    const stateIds = new Set(states.map(s => s.id));
    return { continents: conts, countries, states, regions: data.regions.filter(r => stateIds.has(r.state_id)), cities: data.cities.filter(c => stateIds.has(c.state_id)) };
  }
  if (cCount.size) {
    const countries = data.countries.filter(c => cCount.has(c.id));
    const countIds  = new Set(countries.map(c => c.id));
    const states    = data.states.filter(s => countIds.has(s.country_id));
    const stateIds  = new Set(states.map(s => s.id));
    return { ...data, countries, states, regions: data.regions.filter(r => stateIds.has(r.state_id)), cities: data.cities.filter(c => stateIds.has(c.state_id)) };
  }
  if (cState.size) {
    const states   = data.states.filter(s => cState.has(s.id));
    const stateIds = new Set(states.map(s => s.id));
    return { ...data, states, regions: data.regions.filter(r => stateIds.has(r.state_id)), cities: data.cities.filter(c => stateIds.has(c.state_id)) };
  }
  if (cReg.size) {
    const regions  = data.regions.filter(r => cReg.has(r.id));
    const stateIds = new Set(regions.map(r => r.state_id));
    return { ...data, regions, cities: data.cities.filter(c => stateIds.has(c.state_id)) };
  }
  if (cCity.size) {
    return { ...data, cities: data.cities.filter(c => cCity.has(c.id)) };
  }
  return data;
}

const SCOPE_TAB_LABELS: Record<ScopeTabKey, string> = {
  continents: 'Continents',
  countries:  'Countries',
  states:     'States/Provinces',
  regions:    'Regions/Counties',
  cities:     'Cities',
};

const SCOPE_KEY_MAP: Record<ScopeTabKey, 'continent_ids'|'country_ids'|'state_ids'|'region_ids'|'city_ids'> = {
  continents: 'continent_ids',
  countries:  'country_ids',
  states:     'state_ids',
  regions:    'region_ids',
  cities:     'city_ids',
};

const AdminUserManagement = () => {
  const navigate = useNavigate();
  const { userId } = useParams();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('platform-users');

  // User data
  const [users, setUsers] = useState<User[]>([]);
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [verificationRequests, setVerificationRequests] = useState<IdentityVerificationRequest[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [userStats, setUserStats] = useState<UserStats>({
    total: 0,
    new_today: 0,
    active_sessions: 0,
    by_role: {},
    by_status: {},
    by_verification: {},
    growth_rate: 0
  });

  // Filters and search
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    role: 'all',
    status: 'all',
    verification: 'all',
    location: 'all',
    dateRange: 'all'
  });
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(25);

  // Modal states
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState<AdminUser | null>(null);

  // Scope management
  const { isSuperAdmin, scope: myScope } = useAdminScope();
  const [scopeModalAdmin, setScopeModalAdmin] = useState<AdminUser | null>(null);
  const [scopeData, setScopeData] = useState<{
    continents: {id:string;name:string;code:string}[];
    countries:  {id:string;name:string;code:string;continent_id:string}[];
    states:     {id:string;name:string;country_id:string}[];
    regions:    {id:string;name:string;state_id:string}[];
    cities:     {id:string;name:string;state_id:string}[];
  }>({ continents:[], countries:[], states:[], regions:[], cities:[] });
  const [scopeLoading, setScopeLoading] = useState(false);
  const [scopeSaving, setScopeSaving] = useState(false);
  const [scopeSearch, setScopeSearch]  = useState('');
  const [scopeTab, setScopeTab]        = useState<'continents'|'countries'|'states'|'regions'|'cities'>('countries');
  const [pendingScope, setPendingScope] = useState<{
    continent_ids: string[];
    country_ids:   string[];
    state_ids:     string[];
    region_ids:    string[];
    city_ids:      string[];
    is_global:     boolean;
  }>({ continent_ids:[], country_ids:[], state_ids:[], region_ids:[], city_ids:[], is_global:true });

  // Admin form
  const [adminForm, setAdminForm] = useState({
    email: '',
    password: '',
    role: 'moderator',
    permissions: [] as string[],
    firstName: '',
    lastName: '',
  });

  // Two-step admin creation state
  const [createStep, setCreateStep] = useState<1 | 2>(1);
  const [creatingAdmin, setCreatingAdmin] = useState(false);
  const [newAdminScope, setNewAdminScope] = useState({
    continent_ids: [] as string[],
    country_ids:   [] as string[],
    state_ids:     [] as string[],
    region_ids:    [] as string[],
    city_ids:      [] as string[],
    is_global: false,
  });
  const [createScopeTab, setCreateScopeTab] = useState<ScopeTabKey>('countries');
  const [createScopeSearch, setCreateScopeSearch] = useState('');
  const [currentAdminId, setCurrentAdminId] = useState<string | null>(null);

  // Load current admin's own ID for self-deactivation guard
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setCurrentAdminId(session?.user?.id ?? null);
    });
  }, []);

  const adminRoles = {
    super_admin: {
      name: 'Super Admin',
      description: 'Full global access — all features, all locations, all settings',
      permissions: ['*']
    },
    platform_admin: {
      name: 'Platform Admin',
      description: 'Full system access for assigned locations — user management, compliance, monitoring, reports',
      permissions: ['user_management', 'system_monitoring', 'compliance_management', 'communication_tools', 'content_management', 'reporting', 'system_configuration']
    },
    compliance_officer: {
      name: 'Compliance Officer',
      description: 'Compliance, identity verification, regulatory complaints and audit logs',
      permissions: ['compliance_management', 'identity_verification', 'reporting', 'communication_tools']
    },
    moderator: {
      name: 'Moderator',
      description: 'Forum and content moderation, user communications',
      permissions: ['content_management', 'communication_tools', 'user_management']
    },
    analyst: {
      name: 'Analyst',
      description: 'Read-only access to reports, metrics and analytics',
      permissions: ['reporting']
    }
  };

  useEffect(() => {
    fetchData();

    // Auto-refresh every 30 seconds
    const interval = setInterval(() => {
      if (!refreshing) {
        fetchData(true);
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [filters, sortBy, sortOrder, currentPage, itemsPerPage]);

  useEffect(() => {
    if (userId) {
      const user = users.find(u => u.id === userId);
      if (user) {
        setSelectedUser(user);
        setIsUserModalOpen(true);
      }
    }
  }, [userId, users]);

  // Load geographic data when the Create Admin modal opens
  useEffect(() => {
    if (!isAdminModalOpen) return;
    if (scopeData.continents.length > 0) return; // already loaded
    setScopeLoading(true);
    Promise.all([
      AdminAPI.getContinents(),
      AdminAPI.getCountries(),
      AdminAPI.getStates(),
      AdminAPI.getRegions(),
      AdminAPI.getCities(),
    ]).then(([continents, countries, states, regions, cities]) => {
      setScopeData({ continents, countries, states, regions, cities });
    }).catch(() => {
      toast.error('Failed to load geographic data');
    }).finally(() => {
      setScopeLoading(false);
    });
  }, [isAdminModalOpen]);

  const checkAdminAuth = () => {};

  const fetchData = async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      await Promise.all([
        fetchPlatformUsers(),
        fetchAdminUsers(),
        fetchVerificationRequests(),
        fetchStatistics()
      ]);
    } catch (error) {
      console.error('Error fetching data:', error);
      // Don't show error toast here as individual functions handle their own errors
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const { isSuperAdmin: scopeIsSuperAdmin, scope: adminScope } = useAdminScope();

  const fetchPlatformUsers = async () => {
    try {
      const result = await AdminAPI.getUsers({
        role: filters.role !== 'all' ? filters.role : undefined,
        status: filters.status !== 'all' ? filters.status : undefined,
        verification: filters.verification !== 'all' ? filters.verification : undefined,
        search: searchTerm || undefined,
        page: currentPage,
        limit: itemsPerPage,
        scope: (!scopeIsSuperAdmin && adminScope) ? adminScope : undefined,
      });
      
      const processedUsers = result.users || [];
      setUsers(processedUsers);

      // Calculate statistics
      const stats: UserStats = {
        total: result.total || 0,
        new_today: processedUsers.filter(u => 
          new Date(u.created_at).toDateString() === new Date().toDateString()
        ).length,
        active_sessions: processedUsers.filter(u => 
          u.last_login && new Date(u.last_login) > new Date(Date.now() - 24 * 60 * 60 * 1000)
        ).length,
        by_role: processedUsers.reduce((acc, user) => {
          acc[user.role] = (acc[user.role] || 0) + 1;
          return acc;
        }, {} as Record<string, number>),
        by_status: processedUsers.reduce((acc, user) => {
          acc[user.account_status] = (acc[user.account_status] || 0) + 1;
          return acc;
        }, {} as Record<string, number>),
        by_verification: processedUsers.reduce((acc, user) => {
          acc[user.verification_status] = (acc[user.verification_status] || 0) + 1;
          return acc;
        }, {} as Record<string, number>),
        growth_rate: 0 // Would calculate based on historical data
      };

      setUserStats(stats);
    } catch (error) {
      console.error('Error fetching platform users:', error);
      toast.error('Failed to load platform users. Using sample data.');
      
      // Set empty state on error
      setUsers([]);
      setUserStats({
        total: 0,
        new_today: 0,
        active_sessions: 0,
        by_role: {},
        by_status: {},
        by_verification: {},
        growth_rate: 0
      });
    }
  };

  const fetchAdminUsers = async () => {
    try {
      const data = await AdminAPI.getAdminUsers();
      setAdminUsers(data || []);
    } catch (error) {
      console.error('Error fetching admin users:', error);
      toast.error('Failed to load admin users');
      setAdminUsers([]);
    }
  };

  const fetchVerificationRequests = async () => {
    try {
      const data = await IdentityVerificationAPI.getAllVerificationRequests();
      setVerificationRequests(data || []);
    } catch (error) {
      console.error('Error fetching verification requests:', error);
      setVerificationRequests([]);
    }
  };

  const fetchStatistics = async () => {
    try {
      // Use AdminAPI to get platform metrics
      const metrics = await AdminAPI.getPlatformMetrics('24 hours');
      
      if (metrics && metrics.users) {
        setUserStats({
          total: metrics.users.total || 0,
          new_today: metrics.users.new_today || 0,
          active_sessions: metrics.users.active_sessions || 0,
          by_role: metrics.users.by_role || {},
          by_status: metrics.users.by_status || {},
          by_verification: metrics.users.by_verification || {},
          growth_rate: metrics.users.growth_rate || 0
        });
      } else {
        // Fallback to basic statistics
        setUserStats({
          total: users.length,
          new_today: 0,
          active_sessions: Math.floor(users.length * 0.7),
          by_role: users.reduce((acc, user) => {
            acc[user.role] = (acc[user.role] || 0) + 1;
            return acc;
          }, {} as Record<string, number>),
          by_status: {
            active: users.filter(u => u.account_status === 'active').length,
            suspended: users.filter(u => u.account_status === 'suspended').length,
            deactivated: users.filter(u => u.account_status === 'deactivated').length
          },
          by_verification: {
            verified: users.filter(u => u.verification_status === 'verified').length,
            pending: users.filter(u => u.verification_status === 'pending').length,
            rejected: users.filter(u => u.verification_status === 'rejected').length
          },
          growth_rate: 0
        });
      }
    } catch (error) {
      // Don't show error toast for statistics, just use fallback
      setUserStats({
        total: 0,
        new_today: 0,
        active_sessions: 0,
        by_role: {},
        by_status: {},
        by_verification: {},
        growth_rate: 0
      });
    }
  };

  const handleUserAction = async (userId: string, action: string) => {
    try {
      let updateData: any = { updated_at: new Date().toISOString() };

      switch (action) {
        case 'activate':
          updateData.account_status = 'active';
          await AdminAPI.updateUserStatus(userId, 'active');
          break;
        case 'suspend':
          updateData.account_status = 'suspended';
          await AdminAPI.updateUserStatus(userId, 'suspended');
          break;
        case 'deactivate':
          updateData.account_status = 'deactivated';
          await AdminAPI.updateUserStatus(userId, 'deactivated');
          break;
        case 'verify':
          updateData.verification_status = 'verified';
          updateData.verified_at = new Date().toISOString();
          await AdminAPI.updateUserVerification(userId, 'verified');
          break;
        case 'final_approve':
          updateData.verification_status = 'verified';
          updateData.verified_at = new Date().toISOString();
          // Get admin session
          {
            const { data: { session } } = await supabase.auth.getSession();
            const adminId = session?.user?.id;
            if (!adminId) {
              throw new Error('Admin session not found');
            }
            // Use the dedicated final approval function that maintains data consistency
            await AdminAPI.giveFinalApproval(userId, adminId);
          }
          break;
        case 'reject':
          updateData.verification_status = 'rejected';
          await AdminAPI.updateUserVerification(userId, 'rejected');
          break;
        default:
          return;
      }

      // Update local state
      setUsers(prev => prev.map(user =>
        user.id === userId ? { ...user, ...updateData } : user
      ));

      await fetchStatistics();

      // Custom success messages
      const successMessage = action === 'final_approve'
        ? 'Final approval granted successfully'
        : `User ${action}d successfully`;
      toast.success(successMessage);

      // Log action — non-fatal: FK requires admin_users entry which may not exist
      try {
        const { data: { session: logSession } } = await supabase.auth.getSession();
        const logAdminId = logSession?.user?.id;
        if (logAdminId) {
          await AdminAPI.logAction(logAdminId, action, 'user', userId);
        }
      } catch (logErr) {
        console.warn('Admin action log failed (non-fatal):', logErr);
      }
    } catch (error) {
      console.error(`Error ${action}ing user:`, error);
      toast.error(`Failed to ${action} user`);
    }
  };

  const handleBulkAction = async (action: string) => {
    if (!window.confirm(`Are you sure you want to ${action} ${selectedUsers.length} users?`)) {
      return;
    }

    try {
      for (const userId of selectedUsers) {
        await handleUserAction(userId, action);
      }
      setSelectedUsers([]);
      toast.success(`Bulk ${action} completed`);

      try {
        const { data: { session: logSession } } = await supabase.auth.getSession();
        const logAdminId = logSession?.user?.id;
        if (logAdminId) {
          await AdminAPI.logAction(logAdminId, `bulk_${action}`, 'user', selectedUsers.join(','));
        }
      } catch (logErr) {
        console.warn('Admin bulk action log failed (non-fatal):', logErr);
      }
    } catch (error) {
      console.error(`Error in bulk ${action}:`, error);
      toast.error(`Failed to complete bulk ${action}`);
    }
  };

  const handleCreateAdmin = async () => {
    // Client-side guard: non-super-admin cannot create a super_admin
    if (adminForm.role === 'super_admin' && !isSuperAdmin) {
      toast.error('Only super admins can create another super admin.');
      return;
    }

    // Scope validation for non-super-admin roles
    if (adminForm.role !== 'super_admin') {
      if (newAdminScope.is_global && !isSuperAdmin) {
        toast.error('Only super admins can grant global access.');
        return;
      }
      const hasLocations =
        newAdminScope.continent_ids.length > 0 || newAdminScope.country_ids.length > 0 ||
        newAdminScope.state_ids.length > 0     || newAdminScope.region_ids.length > 0 ||
        newAdminScope.city_ids.length > 0;
      if (!newAdminScope.is_global && !hasLocations) {
        toast.error('Please assign at least one location to this admin.');
        return;
      }
    }

    setCreatingAdmin(true);
    try {
      const permissions = adminRoles[adminForm.role as keyof typeof adminRoles]?.permissions || [];
      const isSuperAdminRole = adminForm.role === 'super_admin';

      const scope = isSuperAdminRole || newAdminScope.is_global ? null : {
        continent_ids: newAdminScope.continent_ids.length ? newAdminScope.continent_ids : null,
        country_ids:   newAdminScope.country_ids.length   ? newAdminScope.country_ids   : null,
        state_ids:     newAdminScope.state_ids.length     ? newAdminScope.state_ids     : null,
        region_ids:    newAdminScope.region_ids.length    ? newAdminScope.region_ids    : null,
        city_ids:      newAdminScope.city_ids.length      ? newAdminScope.city_ids      : null,
      };

      const newAdminId = await AdminAPI.createAdminUser({
        email: adminForm.email,
        password: adminForm.password,
        role: adminForm.role,
        permissions,
        firstName: adminForm.firstName.trim() || undefined,
        lastName:  adminForm.lastName.trim()  || undefined,
        scope,
      });

      await fetchAdminUsers();

      setAdminForm({ email: '', password: '', role: 'moderator', permissions: [], firstName: '', lastName: '' });
      setNewAdminScope({ continent_ids: [], country_ids: [], state_ids: [], region_ids: [], city_ids: [], is_global: false });
      setCreateStep(1);
      setIsAdminModalOpen(false);

      toast.success('Admin user created successfully');
      await logAdminAction('create_admin', 'admin_user', newAdminId);
    } catch (error: any) {
      console.error('Error creating admin:', error);
      const msg =
        (typeof error?.message === 'string' && error.message)
        || (typeof error === 'string' && error)
        || 'Failed to create admin user';
      toast.error(msg);
    } finally {
      setCreatingAdmin(false);
    }
  };

  const handleToggleAdminStatus = async (adminId: string, currentIsActive: boolean) => {
    if (adminId === currentAdminId) {
      toast.error('You cannot deactivate your own account.');
      return;
    }
    const nextState = !currentIsActive;
    try {
      await AdminAPI.toggleAdminActive(adminId, nextState);
      await fetchAdminUsers();
      toast.success(`Admin ${nextState ? 'activated' : 'deactivated'} successfully`);
      await logAdminAction('toggle_admin_status', 'admin_user', adminId);
    } catch (error: any) {
      console.error('Error toggling admin status:', error);
      toast.error(error.message || 'Failed to update admin status');
    }
  };

  // ─── Scope modal ─────────────────────────────────────────────────────────

  const openScopeModal = async (admin: AdminUser) => {
    setScopeModalAdmin(admin);
    setScopeSearch('');
    setScopeTab('countries');
    const isGlobal = !admin.continent_ids?.length && !admin.country_ids?.length &&
                     !admin.state_ids?.length && !admin.region_ids?.length && !admin.city_ids?.length;
    setPendingScope({
      continent_ids: admin.continent_ids ?? [],
      country_ids:   admin.country_ids   ?? [],
      state_ids:     admin.state_ids     ?? [],
      region_ids:    admin.region_ids    ?? [],
      city_ids:      admin.city_ids      ?? [],
      is_global:     isGlobal,
    });
    setScopeLoading(true);
    try {
      const [continents, countries, states, regions, cities] = await Promise.all([
        AdminAPI.getContinents(),
        AdminAPI.getCountries(),
        AdminAPI.getStates(),
        AdminAPI.getRegions(),
        AdminAPI.getCities(),   // uses state_id; no initial filter (load all)
      ]);
      setScopeData({ continents, countries, states, regions, cities });
    } catch (e) {
      toast.error('Failed to load geographic data');
    } finally {
      setScopeLoading(false);
    }
  };

  const handleSaveScope = async () => {
    if (!scopeModalAdmin) return;
    setScopeSaving(true);
    try {
      await AdminAPI.setAdminLocationScope(scopeModalAdmin.id, {
        continent_ids: pendingScope.is_global ? null : (pendingScope.continent_ids.length ? pendingScope.continent_ids : null),
        country_ids:   pendingScope.is_global ? null : (pendingScope.country_ids.length   ? pendingScope.country_ids   : null),
        state_ids:     pendingScope.is_global ? null : (pendingScope.state_ids.length     ? pendingScope.state_ids     : null),
        region_ids:    pendingScope.is_global ? null : (pendingScope.region_ids.length    ? pendingScope.region_ids    : null),
        city_ids:      pendingScope.is_global ? null : (pendingScope.city_ids.length      ? pendingScope.city_ids      : null),
      });
      toast.success('Location scope updated');
      setScopeModalAdmin(null);
      await fetchAdminUsers();
    } catch (e: any) {
      toast.error(e.message || 'Failed to update scope');
    } finally {
      setScopeSaving(false);
    }
  };

  const toggleScopeItem = (level: 'continent_ids'|'country_ids'|'state_ids'|'region_ids'|'city_ids', id: string) => {
    setPendingScope(prev => {
      const arr = prev[level] as string[];
      return { ...prev, [level]: arr.includes(id) ? arr.filter(x => x !== id) : [...arr, id] };
    });
  };

  const toggleNewAdminScopeItem = (level: 'continent_ids'|'country_ids'|'state_ids'|'region_ids'|'city_ids', id: string) => {
    setNewAdminScope(prev => {
      const arr = prev[level] as string[];
      return { ...prev, [level]: arr.includes(id) ? arr.filter(x => x !== id) : [...arr, id] };
    });
  };

  const handleDeleteAdmin = async (adminId: string) => {
    if (!window.confirm('Are you sure you want to delete this admin user?')) {
      return;
    }

    try {
      await AdminAPI.deleteAdminUser(adminId);

      // Refresh admin users list
      await fetchAdminUsers();

      toast.success('Admin user deleted successfully');
      await logAdminAction('delete_admin', 'admin_user', adminId);
    } catch (error) {
      console.error('Error deleting admin:', error);
      toast.error('Failed to delete admin user');
    }
  };

  const handleVerifyIdentity = async (requestId: string) => {
    const { data: { session } } = await supabase.auth.getSession();
    const adminId = session?.user?.id;

    if (!adminId) {
      toast.error('Admin session not found');
      return;
    }

    try {
      await IdentityVerificationAPI.triggerVerification(requestId);
      toast.success('Verification process initiated');
      await fetchVerificationRequests();
      await logAdminAction('trigger_identity_verification', 'verification_request', requestId);
    } catch (error) {
      console.error('Error triggering verification:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to trigger verification');
    }
  };

  const handleApproveVerification = async (requestId: string, notes?: string) => {
    const { data: { session } } = await supabase.auth.getSession();
    const adminId = session?.user?.id;

    if (!adminId) {
      toast.error('Admin session not found');
      return;
    }

    const request = verificationRequests.find(r => r.id === requestId);

    if (!request?.verification_result) {
      const confirm = window.confirm(
        'This identity has not been verified yet. Click "Verify Now" first to perform automated verification.\n\n' +
        'Do you want to manually approve without verification data?'
      );

      if (!confirm) return;
    }

    try {
      await IdentityVerificationAPI.adminUpdateVerificationStatus(
        requestId,
        adminId,
        'verified',
        request?.verification_result || { manually_approved: true, approved_at: new Date().toISOString() },
        notes
      );
      toast.success('User identity verified successfully');
      await fetchVerificationRequests();
      await fetchPlatformUsers();
      await logAdminAction('approve_identity_verification', 'verification_request', requestId);
    } catch (error) {
      console.error('Error approving verification:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to approve verification');
    }
  };

  const handleRejectVerification = async (requestId: string, notes?: string) => {
    const { data: { session } } = await supabase.auth.getSession();
    const adminId = session?.user?.id;

    if (!adminId) {
      toast.error('Admin session not found');
      return;
    }

    const reason = notes || prompt('Please provide a reason for rejection:');
    if (!reason) {
      toast.error('Rejection reason is required');
      return;
    }

    try {
      await IdentityVerificationAPI.adminUpdateVerificationStatus(
        requestId,
        adminId,
        'rejected',
        null,
        reason
      );
      toast.success('Verification request rejected');
      await fetchVerificationRequests();
      await logAdminAction('reject_identity_verification', 'verification_request', requestId);
    } catch (error) {
      console.error('Error rejecting verification:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to reject verification');
    }
  };

  const exportUsers = async () => {
    try {
      const csvContent = generateCSV(users);
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `users_export_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      
      toast.success('Users exported successfully');
      await logAdminAction('export_users', 'user_data', 'bulk');
    } catch (error) {
      console.error('Error exporting users:', error);
      toast.error('Failed to export users');
    }
  };

  const generateCSV = (users: User[]) => {
    const headers = [
      'ID', 'Role', 'Full Name', 'Email', 'Status', 'Verification', 
      'Created', 'Last Login', 'Profile Completion', 'License Number',
      'Location', 'Specialization'
    ];
    
    const rows = users.map(user => [
      user.id,
      user.role,
      user.full_name || `${user.first_name} ${user.last_name}`,
      user.professional_email || 'N/A',
      user.account_status,
      user.verification_status,
      new Date(user.created_at).toLocaleDateString(),
      user.last_login ? new Date(user.last_login).toLocaleDateString() : 'Never',
      `${user.profile_completion_percentage || 0}%`,
      user.license_number || 'N/A',
      `${user.city_name || ''}, ${user.country_name || ''}`,
      user.specialization_name || 'N/A'
    ]);
    
    return [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard`);
  };

  const logAdminAction = async (action: string, resourceType: string, resourceId: string) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const adminId = session?.user?.id;

      if (adminId) {
        await AdminAPI.logAction(
          adminId,
          action,
          resourceType,
          resourceId
        );
      }
    } catch (error) {
      console.error('Error logging admin action:', error);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'suspended':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'deactivated':
        return <XCircle className="h-4 w-4 text-gray-500" />;
      default:
        return <Clock className="h-4 w-4 text-yellow-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'suspended':
        return 'bg-red-100 text-red-800';
      case 'deactivated':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-yellow-100 text-yellow-800';
    }
  };

  const getVerificationColor = (status: string) => {
    switch (status) {
      case 'verified':
        return 'bg-green-100 text-green-800';
      case 'regulator_verified':
        return 'bg-emerald-100 text-emerald-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'customer':
        return <Users className="h-4 w-4 text-blue-500" />;
      case 'healthcare':
        return <Shield className="h-4 w-4 text-green-500" />;
      case 'regulator':
        return <Crown className="h-4 w-4 text-purple-500" />;
      default:
        return <Users className="h-4 w-4 text-gray-500" />;
    }
  };

  const formatUserId = (id: string) => {
    return `USR-${btoa(id).slice(0, 8).toUpperCase()}`;
  };

  if (loading) {
    return (
      <div className="bg-gray-100 min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading user management...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-100 min-h-screen">
      <main className="p-6">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">User Management</h2>
            <p className="text-gray-600">Manage platform users and administrators</p>
          </div>
          <div className="flex items-center space-x-4">
            <button
              onClick={() => fetchData(true)}
              disabled={refreshing}
              className="flex items-center px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            {activeTab === 'platform-users' && (
              <button
                onClick={exportUsers}
                className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <Download className="h-4 w-4 mr-2" />
                Export
              </button>
            )}
            {activeTab === 'admin-users' && (
              <button
                onClick={() => setIsAdminModalOpen(true)}
                className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Admin
              </button>
            )}
          </div>
        </div>

        {/* Stats Overview */}
        {activeTab === 'platform-users' && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <Users className="h-10 w-10 text-blue-600" />
                <div className="ml-4">
                  <h3 className="text-gray-500 text-sm">Total Users</h3>
                  <p className="text-2xl font-semibold text-gray-900">{userStats.total.toLocaleString()}</p>
                </div>
              </div>
              <div className="mt-2 flex items-center text-sm">
                <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
                <span className="text-green-600">+{userStats.new_today} today</span>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <Activity className="h-10 w-10 text-green-600" />
                <div className="ml-4">
                  <h3 className="text-gray-500 text-sm">Active Sessions</h3>
                  <p className="text-2xl font-semibold text-gray-900">{userStats.active_sessions}</p>
                </div>
              </div>
              <div className="mt-2 flex items-center text-sm">
                <span className="text-gray-500">Last 24 hours</span>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <UserCheck className="h-10 w-10 text-purple-600" />
                <div className="ml-4">
                  <h3 className="text-gray-500 text-sm">Verified Users</h3>
                  <p className="text-2xl font-semibold text-gray-900">
                    {userStats.by_verification.verified || 0}
                  </p>
                </div>
              </div>
              <div className="mt-2 flex items-center text-sm">
                <span className="text-yellow-600">
                  {userStats.by_verification.pending || 0} pending
                </span>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <AlertTriangle className="h-10 w-10 text-orange-600" />
                <div className="ml-4">
                  <h3 className="text-gray-500 text-sm">Suspended</h3>
                  <p className="text-2xl font-semibold text-gray-900">
                    {userStats.by_status.suspended || 0}
                  </p>
                </div>
              </div>
              <div className="mt-2 flex items-center text-sm">
                <span className="text-gray-500">Require attention</span>
              </div>
            </div>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="bg-white rounded-lg shadow mb-6">
          <div className="flex space-x-8 px-6">
            {[
              { id: 'platform-users', name: 'Platform Users', icon: Users, count: userStats.total },
              { id: 'verification-requests', name: 'Identity Verification', icon: Shield, count: verificationRequests.filter(r => r.status === 'pending').length },
              { id: 'admin-users', name: 'Admin Users', icon: Crown, count: adminUsers.length }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center py-4 px-1 text-sm font-medium ${
                  activeTab === tab.id
                    ? 'border-b-2 border-red-500 text-red-600'
                    : 'border-b-2 border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <tab.icon className="h-4 w-4 mr-2" />
                {tab.name}
                <span className="ml-2 bg-gray-100 text-gray-600 px-2 py-1 rounded-full text-xs">
                  {tab.count}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Filters and Search */}
        <div className="bg-white shadow rounded-lg mb-6">
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
              <div className="md:col-span-2">
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search users..."
                    className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-red-500"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                  <Search className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
                </div>
              </div>

              {activeTab === 'platform-users' && (
                <>
                  <select
                    className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                    value={filters.role}
                    onChange={(e) => setFilters({ ...filters, role: e.target.value })}
                  >
                    <option value="all">All Roles</option>
                    <option value="customer">Customers</option>
                    <option value="healthcare">Healthcare Providers</option>
                    <option value="regulator">Regulators</option>
                  </select>

                  <select
                    className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                    value={filters.status}
                    onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                  >
                    <option value="all">All Status</option>
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                    <option value="deactivated">Deactivated</option>
                  </select>

                  <select
                    className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                    value={filters.verification}
                    onChange={(e) => setFilters({ ...filters, verification: e.target.value })}
                  >
                    <option value="all">All Verification</option>
                    <option value="verified">Verified</option>
                    <option value="pending">Pending</option>
                    <option value="rejected">Rejected</option>
                  </select>

                  <select
                    className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                  >
                    <option value="created_at">Created Date</option>
                    <option value="last_login">Last Login</option>
                    <option value="full_name">Name</option>
                    <option value="profile_completion_percentage">Profile Completion</option>
                  </select>
                </>
              )}
            </div>

            {/* Bulk Actions */}
            {activeTab === 'platform-users' && selectedUsers.length > 0 && (
              <div className="mt-4 flex items-center space-x-4">
                <span className="text-sm text-gray-600">
                  {selectedUsers.length} users selected
                </span>
                <button
                  onClick={() => handleBulkAction('activate')}
                  className="px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700"
                >
                  Activate
                </button>
                <button
                  onClick={() => handleBulkAction('suspend')}
                  className="px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700"
                >
                  Suspend
                </button>
                <button
                  onClick={() => handleBulkAction('deactivate')}
                  className="px-3 py-1 bg-gray-800 text-white rounded text-sm hover:bg-gray-900"
                >
                  Deactivate
                </button>
                <button
                  onClick={() => handleBulkAction('verify')}
                  className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
                >
                  Verify
                </button>
                <button
                  onClick={() => setSelectedUsers([])}
                  className="px-3 py-1 bg-gray-600 text-white rounded text-sm hover:bg-gray-700"
                >
                  Clear Selection
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Content based on active tab */}
        {activeTab === 'verification-requests' ? (
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-medium text-gray-900">Identity Verification Requests</h3>
                  <p className="text-sm text-gray-500 mt-1">Review and process customer identity verification tokens</p>
                </div>
                <span className="text-sm text-gray-500">
                  {verificationRequests.length} total requests
                </span>
              </div>
            </div>

            {verificationRequests.length === 0 ? (
              <div className="p-12 text-center text-gray-500">
                <Shield className="h-16 w-16 mx-auto mb-4 text-gray-300" />
                <p className="text-lg font-medium">No verification requests</p>
                <p className="text-sm mt-1">Identity verification requests will appear here</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-200">
                {verificationRequests.map((request: any) => (
                  <div key={request.id} className="p-6 hover:bg-gray-50">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-3">
                          <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                            <Shield className="h-5 w-5 text-blue-600" />
                          </div>
                          <div>
                            <h4 className="text-sm font-medium text-gray-900">
                              {request.profiles?.full_name || `${request.profiles?.first_name} ${request.profiles?.last_name}`}
                            </h4>
                            <p className="text-xs text-gray-500">{request.profiles?.professional_email || 'No email'}</p>
                          </div>
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(request.status)}`}>
                            {request.status}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-4">
                          <div>
                            <span className="text-gray-500">Token Type:</span>
                            <p className="font-medium capitalize">{request.token_type.replace('_', ' ')}</p>
                          </div>
                          <div>
                            <span className="text-gray-500">Submitted:</span>
                            <p className="font-medium">{new Date(request.submitted_at).toLocaleString()}</p>
                          </div>
                          <div>
                            <span className="text-gray-500">User Role:</span>
                            <p className="font-medium capitalize">{request.profiles?.role || 'N/A'}</p>
                          </div>
                          {request.verified_at && (
                            <div>
                              <span className="text-gray-500">Verified:</span>
                              <p className="font-medium">{new Date(request.verified_at).toLocaleString()}</p>
                            </div>
                          )}
                        </div>

                        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 mb-3">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-medium text-gray-700">Verification Token:</span>
                            <button
                              onClick={() => copyToClipboard(request.verification_token, 'Token')}
                              className="text-gray-400 hover:text-gray-600"
                            >
                              <Copy className="h-3 w-3" />
                            </button>
                          </div>
                          <p className="text-xs font-mono text-gray-600 break-all bg-white p-2 rounded border border-gray-200">
                            {request.verification_token.substring(0, 100)}...
                          </p>
                        </div>

                        {request.verification_result && (
                          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-3">
                            <p className="text-sm font-semibold text-blue-900 mb-3 flex items-center">
                              <CheckCircle className="h-4 w-4 mr-2" />
                              Verification Result
                            </p>

                            {request.verification_result.manually_approved ? (
                              <div className="bg-yellow-50 border border-yellow-200 rounded px-3 py-2 mb-2">
                                <p className="text-xs text-yellow-800">Manually approved by admin</p>
                              </div>
                            ) : (
                              <>
                                <div className="grid grid-cols-2 gap-3 mb-3">
                                  <div className="bg-white rounded px-3 py-2">
                                    <p className="text-xs text-gray-600 mb-1">Status</p>
                                    <p className="text-sm font-semibold text-gray-900 flex items-center">
                                      {request.verification_result.verified ? (
                                        <>
                                          <CheckCircle className="h-4 w-4 text-green-600 mr-1" />
                                          Verified
                                        </>
                                      ) : (
                                        <>
                                          <XCircle className="h-4 w-4 text-red-600 mr-1" />
                                          Not Verified
                                        </>
                                      )}
                                    </p>
                                  </div>

                                  {request.verification_result.data?.validationScore && (
                                    <div className="bg-white rounded px-3 py-2">
                                      <p className="text-xs text-gray-600 mb-1">Validation Score</p>
                                      <p className="text-sm font-semibold text-gray-900">
                                        {request.verification_result.data.validationScore}%
                                      </p>
                                    </div>
                                  )}
                                </div>

                                {request.verification_result.data && (
                                  <div className="space-y-2">
                                    {request.verification_result.data.documentType && (
                                      <div className="flex justify-between text-xs">
                                        <span className="text-gray-600">Document Type:</span>
                                        <span className="font-medium text-gray-900">{request.verification_result.data.documentType}</span>
                                      </div>
                                    )}
                                    {request.verification_result.data.issuingCountry && (
                                      <div className="flex justify-between text-xs">
                                        <span className="text-gray-600">Issuing Country:</span>
                                        <span className="font-medium text-gray-900">{request.verification_result.data.issuingCountry}</span>
                                      </div>
                                    )}
                                    {request.verification_result.data.expiryDate && (
                                      <div className="flex justify-between text-xs">
                                        <span className="text-gray-600">Expiry Date:</span>
                                        <span className="font-medium text-gray-900">
                                          {new Date(request.verification_result.data.expiryDate).toLocaleDateString()}
                                        </span>
                                      </div>
                                    )}

                                    {request.verification_result.data.securityChecks && (
                                      <div className="mt-3 pt-3 border-t border-blue-200">
                                        <p className="text-xs font-medium text-gray-700 mb-2">Security Checks:</p>
                                        <div className="grid grid-cols-2 gap-2">
                                          <div className="flex items-center text-xs">
                                            {request.verification_result.data.securityChecks.tokenIntegrity ? (
                                              <CheckCircle className="h-3 w-3 text-green-600 mr-1" />
                                            ) : (
                                              <XCircle className="h-3 w-3 text-red-600 mr-1" />
                                            )}
                                            <span>Token Integrity</span>
                                          </div>
                                          <div className="flex items-center text-xs">
                                            {request.verification_result.data.securityChecks.timestampValid ? (
                                              <CheckCircle className="h-3 w-3 text-green-600 mr-1" />
                                            ) : (
                                              <XCircle className="h-3 w-3 text-red-600 mr-1" />
                                            )}
                                            <span>Timestamp Valid</span>
                                          </div>
                                          <div className="flex items-center text-xs">
                                            {request.verification_result.data.securityChecks.cryptographicSignature ? (
                                              <CheckCircle className="h-3 w-3 text-green-600 mr-1" />
                                            ) : (
                                              <XCircle className="h-3 w-3 text-red-600 mr-1" />
                                            )}
                                            <span>Crypto Signature</span>
                                          </div>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        )}

                        {request.notes && (
                          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-3">
                            <p className="text-xs font-medium text-yellow-900 mb-1">Admin Notes:</p>
                            <p className="text-xs text-yellow-800">{request.notes}</p>
                          </div>
                        )}

                        {request.last_error && (
                          <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-3">
                            <p className="text-xs font-medium text-red-900 mb-1">Error:</p>
                            <p className="text-xs text-red-800">{request.last_error}</p>
                          </div>
                        )}
                      </div>

                      <div className="ml-4 flex flex-col space-y-2">
                        {request.status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleVerifyIdentity(request.id)}
                              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm whitespace-nowrap"
                            >
                              <Shield className="h-4 w-4 inline mr-1" />
                              Verify Now
                            </button>
                            <button
                              onClick={() => handleApproveVerification(request.id)}
                              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm whitespace-nowrap"
                            >
                              <CheckCircle className="h-4 w-4 inline mr-1" />
                              Approve
                            </button>
                            <button
                              onClick={() => handleRejectVerification(request.id)}
                              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm whitespace-nowrap"
                            >
                              <XCircle className="h-4 w-4 inline mr-1" />
                              Reject
                            </button>
                          </>
                        )}
                        {request.status === 'verifying' && (
                          <div className="flex items-center space-x-2 text-sm text-blue-600">
                            <RefreshCw className="h-4 w-4 animate-spin" />
                            <span>Verifying...</span>
                          </div>
                        )}
                        {request.status === 'verified' && (
                          <div className="flex items-center space-x-2 text-sm text-green-600">
                            <CheckCircle className="h-5 w-5" />
                            <span>Verified</span>
                          </div>
                        )}
                        {request.status === 'rejected' && (
                          <div className="flex items-center space-x-2 text-sm text-red-600">
                            <XCircle className="h-5 w-5" />
                            <span>Rejected</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : activeTab === 'platform-users' ? (
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium text-gray-900">Platform Users</h3>
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-500">
                    Showing {users.length} of {userStats.total} users
                  </span>
                </div>
              </div>
            </div>

            {users.length === 0 ? (
              <div className="p-6 text-center text-gray-500">
                <Users className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p>No users found matching your criteria.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left">
                        <input
                          type="checkbox"
                          checked={selectedUsers.length === users.length}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedUsers(users.map(u => u.id));
                            } else {
                              setSelectedUsers([]);
                            }
                          }}
                          className="rounded border-gray-300"
                        />
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        User
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Role
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Verification
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Regulator Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Last Login
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Profile
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {users.map((user) => (
                      <tr key={user.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <input
                            type="checkbox"
                            checked={selectedUsers.includes(user.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedUsers([...selectedUsers, user.id]);
                              } else {
                                setSelectedUsers(selectedUsers.filter(id => id !== user.id));
                              }
                            }}
                            className="rounded border-gray-300"
                          />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="flex-shrink-0 h-10 w-10">
                              <div className="h-10 w-10 rounded-full bg-gray-300 flex items-center justify-center">
                                <span className="text-sm font-medium text-gray-700">
                                  {(user.full_name || user.first_name || 'U')[0].toUpperCase()}
                                </span>
                              </div>
                            </div>
                            <div className="ml-4">
                              <div className="text-sm font-medium text-gray-900">
                                {user.full_name || `${user.first_name} ${user.last_name}`}
                              </div>
                              <div className="text-sm text-gray-500 flex items-center">
                                <span className="mr-2">{formatUserId(user.id)}</span>
                                <button
                                  onClick={() => copyToClipboard(user.id, 'User ID')}
                                  className="text-gray-400 hover:text-gray-600"
                                >
                                  <Copy className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            {getRoleIcon(user.role)}
                            <span className="ml-2 text-sm text-gray-900 capitalize">{user.role}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            {getStatusIcon(user.account_status)}
                            <span className={`ml-2 px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(user.account_status)}`}>
                              {user.account_status}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 text-xs font-medium rounded-full ${getVerificationColor(user.verification_status)}`}>
                            {user.verification_status}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {user.role === 'healthcare' ? (
                            <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                              user.regulator_verification_status === 'approved' ? 'bg-green-100 text-green-800' :
                              user.regulator_verification_status === 'rejected' ? 'bg-red-100 text-red-800' :
                              user.regulator_verification_status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                              user.regulator_verification_status === 'under_review' ? 'bg-blue-100 text-blue-800' :
                              'bg-gray-100 text-gray-600'
                            }`}>
                              {user.regulator_verification_status || 'not_submitted'}
                            </span>
                          ) : (
                            <span className="text-gray-400 text-xs">N/A</span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {user.last_login ? new Date(user.last_login).toLocaleDateString() : 'Never'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="w-16 bg-gray-200 rounded-full h-2 mr-2">
                              <div
                                className="bg-green-600 h-2 rounded-full"
                                style={{ width: `${user.profile_completion_percentage || 0}%` }}
                              ></div>
                            </div>
                            <span className="text-sm text-gray-600">
                              {user.profile_completion_percentage || 0}%
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <div className="flex items-center justify-end space-x-2">
                            <button
                              onClick={() => {
                                setSelectedUser(user);
                                setIsUserModalOpen(true);
                              }}
                              className="text-blue-600 hover:text-blue-900"
                              title="View Details"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            {user.account_status === 'active' ? (
                              <button
                                onClick={() => handleUserAction(user.id, 'suspend')}
                                className="text-red-600 hover:text-red-900"
                                title="Suspend"
                              >
                                <Lock className="h-4 w-4" />
                              </button>
                            ) : (
                              <button
                                onClick={() => handleUserAction(user.id, 'activate')}
                                className="text-green-600 hover:text-green-900"
                                title="Activate"
                              >
                                <Unlock className="h-4 w-4" />
                              </button>
                            )}
                            {user.account_status !== 'deactivated' && (
                              <button
                                onClick={() => handleUserAction(user.id, 'deactivate')}
                                className="text-gray-600 hover:text-gray-900"
                                title="Deactivate"
                              >
                                <UserX className="h-4 w-4" />
                              </button>
                            )}
                            {user.verification_status === 'pending' && (
                              <button
                                onClick={() => handleUserAction(user.id, 'verify')}
                                className="text-green-600 hover:text-green-900"
                                title="Verify"
                              >
                                <UserCheck className="h-4 w-4" />
                              </button>
                            )}
                            {user.verification_status === 'regulator_verified' && (
                              <button
                                onClick={() => handleUserAction(user.id, 'final_approve')}
                                className="text-emerald-600 hover:text-emerald-900"
                                title="Give Final Approval"
                              >
                                <CheckCircle className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination */}
            <div className="px-6 py-4 border-t border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-700">Show</span>
                  <select
                    value={itemsPerPage}
                    onChange={(e) => setItemsPerPage(Number(e.target.value))}
                    className="border border-gray-300 rounded px-2 py-1 text-sm"
                  >
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                  <span className="text-sm text-gray-700">per page</span>
                </div>
                
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                    className="px-3 py-1 border border-gray-300 rounded text-sm disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <span className="text-sm text-gray-700">
                    Page {currentPage} of {Math.ceil(userStats.total / itemsPerPage)}
                  </span>
                  <button
                    onClick={() => setCurrentPage(currentPage + 1)}
                    disabled={currentPage >= Math.ceil(userStats.total / itemsPerPage)}
                    className="px-3 py-1 border border-gray-300 rounded text-sm disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Admin Users Tab */
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Administrator Accounts</h3>
              <p className="text-sm text-gray-500 mt-1">Manage admin users and their permissions</p>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {adminUsers.map((admin) => (
                  <div key={admin.id} className="border border-gray-200 rounded-xl p-5 flex flex-col gap-3 hover:shadow-sm transition-shadow">
                    {/* Header */}
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                          <Crown className="h-5 w-5 text-red-600" />
                        </div>
                        <div>
                          <h4 className="text-sm font-semibold text-gray-900 leading-tight">{admin.email}</h4>
                          <p className="text-xs text-gray-500 mt-0.5">{adminRoles[admin.role as keyof typeof adminRoles]?.name || admin.role}</p>
                        </div>                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleToggleAdminStatus(admin.id, admin.is_active)}
                          disabled={admin.id === currentAdminId}
                          className={`p-1.5 rounded-lg transition-colors ${
                            admin.id === currentAdminId
                              ? 'opacity-40 cursor-not-allowed text-gray-400'
                              : admin.is_active
                                ? 'text-green-600 hover:bg-green-50'
                                : 'text-gray-400 hover:bg-gray-50'
                          }`}
                          title={admin.id === currentAdminId ? 'You cannot deactivate your own account' : admin.is_active ? 'Deactivate' : 'Activate'}>
                          {admin.is_active ? <Unlock className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                        </button>
                        <button onClick={() => handleDeleteAdmin(admin.id)}
                          className="p-1.5 rounded-lg text-red-400 hover:bg-red-50" title="Delete">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {/* Status + dates */}
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-gray-50 rounded-lg p-2">
                        <p className="text-gray-400 mb-0.5">Status</p>
                        <span className={`font-medium ${admin.is_active ? 'text-green-700' : 'text-gray-500'}`}>{admin.is_active ? 'Active' : 'Inactive'}</span>
                      </div>
                      <div className="bg-gray-50 rounded-lg p-2">
                        <p className="text-gray-400 mb-0.5">Last Login</p>
                        <span className="font-medium text-gray-800">{admin.last_login ? new Date(admin.last_login).toLocaleDateString() : 'Never'}</span>
                      </div>
                      <div className="bg-gray-50 rounded-lg p-2 col-span-2">
                        <p className="text-gray-400 mb-0.5">Created</p>
                        <span className="font-medium text-gray-800">
                          {new Date(admin.created_at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
                        </span>
                        {admin.created_by_name && (
                          <span className="text-gray-400 ml-1.5">by {admin.created_by_name}</span>
                        )}
                      </div>
                    </div>

                    {/* Location scope */}
                    {(() => {
                      const hasScope = admin.continent_ids?.length || admin.country_ids?.length ||
                                       admin.state_ids?.length || admin.region_ids?.length || admin.city_ids?.length;
                      const isGlobal = admin.role === 'super_admin' || !hasScope;
                      const isSuperAdminRow = admin.role === 'super_admin';
                      const parts: string[] = [];
                      if (admin.continent_ids?.length) parts.push(`${admin.continent_ids.length} continent${admin.continent_ids.length>1?'s':''}`);
                      if (admin.country_ids?.length)   parts.push(`${admin.country_ids.length} countr${admin.country_ids.length>1?'ies':'y'}`);
                      if (admin.state_ids?.length)     parts.push(`${admin.state_ids.length} state${admin.state_ids.length>1?'s':''}`);
                      if (admin.region_ids?.length)    parts.push(`${admin.region_ids.length} region${admin.region_ids.length>1?'s':''}`);
                      if (admin.city_ids?.length)      parts.push(`${admin.city_ids.length} cit${admin.city_ids.length>1?'ies':'y'}`);
                      return (
                        <div className={`flex items-center justify-between rounded-lg px-3 py-2 ${isGlobal ? 'bg-emerald-50' : 'bg-amber-50'}`}>
                          <div className="flex items-center gap-2">
                            {isGlobal ? <Globe className="w-3.5 h-3.5 text-emerald-600" /> : <MapPin className="w-3.5 h-3.5 text-amber-600" />}
                            <span className={`text-xs font-medium ${isGlobal ? 'text-emerald-700' : 'text-amber-700'}`}>
                              {isGlobal ? 'Global Access' : parts.join(' · ') || 'No locations assigned'}
                            </span>
                          </div>
                          {/* Scope manage/view — visible to all admins for accounts within their scope */}
                          {(isSuperAdmin || admin.id !== currentAdminId) && (
                            <button
                              onClick={() => openScopeModal(admin)}
                              className={`text-xs font-medium flex items-center gap-0.5 ${
                                isSuperAdminRow ? 'text-gray-400 hover:text-gray-600' : 'text-blue-600 hover:text-blue-800'
                              }`}
                              title={isSuperAdminRow ? 'Super admin always has global access (view only)' : 'Manage location scope'}
                            >
                              {isSuperAdminRow ? 'View' : 'Manage'} <ChevronRight className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      );
                    })()}

                    {/* Permissions */}
                    <div>
                      <p className="text-xs text-gray-400 mb-1">Permissions</p>
                      <div className="flex flex-wrap gap-1">
                        {admin.permissions?.includes('*') ? (
                          <span className="px-2 py-0.5 bg-red-100 text-red-700 rounded text-xs">All Permissions</span>
                        ) : (
                          (admin.permissions || []).slice(0, 4).map((p, i) => (
                            <span key={i} className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded text-xs">{p.replace(/_/g,' ')}</span>
                          ))
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-gray-400">{adminRoles[admin.role as keyof typeof adminRoles]?.description}</p>
                  </div>
                ))}
              </div>

              {adminUsers.length === 0 && (
                <div className="text-center py-12 text-gray-500">
                  <Crown className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>No admin users found.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* User Detail Modal */}
        {isUserModalOpen && selectedUser && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-medium text-gray-900">User Details</h3>
                  <button
                    onClick={() => setIsUserModalOpen(false)}
                    className="text-gray-400 hover:text-gray-500"
                  >
                    <XCircle className="h-6 w-6" />
                  </button>
                </div>
              </div>
              
              <div className="p-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Basic Information */}
                  <div className="space-y-4">
                    <h4 className="text-md font-semibold text-gray-900">Basic Information</h4>
                    <div className="space-y-3">
                      <div className="flex justify-between items-start">
                        <span className="text-sm text-gray-500">User ID:</span>
                        <div className="flex items-center">
                          <span className="text-sm font-medium">{formatUserId(selectedUser.id)}</span>
                          <button
                            onClick={() => copyToClipboard(selectedUser.id, 'User ID')}
                            className="ml-2 text-gray-400 hover:text-gray-600"
                          >
                            <Copy className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                      <div className="flex justify-between items-start">
                        <span className="text-sm text-gray-500">Full Name:</span>
                        <span className="text-sm font-medium text-right">
                          {selectedUser.full_name || `${selectedUser.first_name || ''} ${selectedUser.last_name || ''}`.trim() || 'N/A'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-500">Role:</span>
                        <div className="flex items-center">
                          {getRoleIcon(selectedUser.role)}
                          <span className="ml-1 text-sm font-medium capitalize">{selectedUser.role}</span>
                        </div>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-500">Status:</span>
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(selectedUser.account_status)}`}>
                          {selectedUser.account_status}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-500">Verification:</span>
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getVerificationColor(selectedUser.verification_status)}`}>
                          {selectedUser.verification_status}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-500">Profile Completion:</span>
                        <div className="flex items-center">
                          <div className="w-20 bg-gray-200 rounded-full h-2 mr-2">
                            <div
                              className="bg-green-600 h-2 rounded-full"
                              style={{ width: `${selectedUser.profile_completion_percentage || 0}%` }}
                            ></div>
                          </div>
                          <span className="text-sm font-medium">{selectedUser.profile_completion_percentage || 0}%</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Activity Information */}
                  <div className="space-y-4">
                    <h4 className="text-md font-semibold text-gray-900">Activity Information</h4>
                    <div className="space-y-3">
                      <div className="flex justify-between items-start">
                        <span className="text-sm text-gray-500">Created:</span>
                        <span className="text-sm font-medium text-right">
                          {new Date(selectedUser.created_at).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between items-start">
                        <span className="text-sm text-gray-500">Last Login:</span>
                        <span className="text-sm font-medium text-right">
                          {selectedUser.last_login ? new Date(selectedUser.last_login).toLocaleString() : 'Never'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-500">Login Count:</span>
                        <span className="text-sm font-medium">{selectedUser.login_count || 0}</span>
                      </div>
                      <div className="flex justify-between items-start">
                        <span className="text-sm text-gray-500">Last Updated:</span>
                        <span className="text-sm font-medium text-right">
                          {selectedUser.updated_at ? new Date(selectedUser.updated_at).toLocaleString() : 'N/A'}
                        </span>
                      </div>
                      <div className="flex justify-between items-start">
                        <span className="text-sm text-gray-500">Verified At:</span>
                        <span className="text-sm font-medium text-right">
                          {selectedUser.verified_at ? new Date(selectedUser.verified_at).toLocaleString() : 'Not verified'}
                        </span>
                      </div>
                      {selectedUser.terms_accepted && (
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-gray-500">Terms Accepted:</span>
                          <span className="text-sm font-medium text-green-600 flex items-center">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            {selectedUser.terms_accepted_at ? new Date(selectedUser.terms_accepted_at).toLocaleDateString() : 'Yes'}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Location Information */}
                  <div className="space-y-4">
                    <h4 className="text-md font-semibold text-gray-900">Location Information</h4>
                    <div className="space-y-3">
                      <div>
                        <span className="text-sm font-medium text-gray-500">Address:</span>
                        <p className="text-sm text-gray-900 mt-1">{selectedUser.street_address || 'Not specified'}</p>
                      </div>
                      <div>
                        <span className="text-sm font-medium text-gray-500">Continent:</span>
                        <p className="text-sm text-gray-900 mt-1">{selectedUser.continent_name || 'Not specified'}</p>
                      </div>
                      <div>
                        <span className="text-sm font-medium text-gray-500">Country:</span>
                        <p className="text-sm text-gray-900 mt-1">{selectedUser.country_name || 'Not specified'}</p>
                      </div>
                      <div>
                        <span className="text-sm font-medium text-gray-500">State:</span>
                        <p className="text-sm text-gray-900 mt-1">{selectedUser.state_name || 'Not specified'}</p>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <span className="text-sm font-medium text-gray-500">City:</span>
                          <p className="text-sm text-gray-900 mt-1">{selectedUser.city_name || 'Not specified'}</p>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-gray-500">District:</span>
                          <p className="text-sm text-gray-900 mt-1">{selectedUser.district_name || 'Not specified'}</p>
                        </div>
                      </div>
                      {selectedUser.latitude && selectedUser.longitude && (
                        <div>
                          <span className="text-sm font-medium text-gray-500">Coordinates:</span>
                          <div className="flex items-center justify-between mt-1">
                            <span className="text-sm text-gray-900 font-mono">
                              {selectedUser.latitude.toFixed(6)}, {selectedUser.longitude.toFixed(6)}
                            </span>
                            <a
                              href={`https://www.google.com/maps/dir/?api=1&destination=${selectedUser.latitude},${selectedUser.longitude}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700"
                            >
                              <MapPin className="h-3 w-3" />
                              Get Directions
                            </a>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Contact Information - Shared by all roles */}
                  <div className="space-y-4">
                    <h4 className="text-md font-semibold text-gray-900">Contact Information</h4>
                    <div className="space-y-3">
                      {selectedUser.professional_email && (
                        <div>
                          <span className="text-sm font-medium text-gray-500">Professional Email:</span>
                          <p className="text-sm text-gray-900 mt-1">{selectedUser.professional_email}</p>
                        </div>
                      )}
                      {selectedUser.official_email && (
                        <div>
                          <span className="text-sm font-medium text-gray-500">Official Email:</span>
                          <p className="text-sm text-gray-900 mt-1">{selectedUser.official_email}</p>
                        </div>
                      )}
                      {selectedUser.phone_number && (
                        <div>
                          <span className="text-sm font-medium text-gray-500">Phone Number:</span>
                          <p className="text-sm text-gray-900 mt-1">{selectedUser.phone_number}</p>
                        </div>
                      )}
                      {selectedUser.website && (
                        <div>
                          <span className="text-sm font-medium text-gray-500">Website:</span>
                          <a
                            href={selectedUser.website.startsWith('http') ? selectedUser.website : `https://${selectedUser.website}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm text-blue-600 hover:underline flex items-center mt-1"
                          >
                            {selectedUser.website}
                            <ExternalLink className="h-3 w-3 ml-1" />
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Regulatory Information for Regulators */}
                {selectedUser.role === 'regulator' && (
                  <div className="border-t pt-6 mt-6">
                    <h4 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                      <Crown className="h-5 w-5 mr-2 text-purple-600" />
                      Regulatory Body Information
                    </h4>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* Organization Details */}
                      <div>
                        <h5 className="text-sm font-semibold text-gray-700 mb-3">Organization Details</h5>
                        <div className="space-y-3">
                          <div>
                            <span className="text-sm font-medium text-gray-500">Organization Name:</span>
                            <p className="text-sm text-gray-900 mt-1">{selectedUser.first_name || selectedUser.full_name || 'Not provided'}</p>
                          </div>
                          <div>
                            <span className="text-sm font-medium text-gray-500">Acronym:</span>
                            <p className="text-sm text-gray-900 mt-1 font-semibold">{selectedUser.acronym || 'Not provided'}</p>
                          </div>
                          <div>
                            <span className="text-sm font-medium text-gray-500">Specialization:</span>
                            <p className="text-sm text-gray-900 mt-1">{selectedUser.specialization_name || 'Not specified'}</p>
                          </div>
                        </div>
                      </div>

                      {/* Legal Framework */}
                      <div>
                        <h5 className="text-sm font-semibold text-gray-700 mb-3">Legal Framework</h5>
                        <div className="space-y-3">
                          <div>
                            <span className="text-sm font-medium text-gray-500">Establishment Act:</span>
                            <p className="text-sm text-gray-900 mt-1">{selectedUser.establishment_act_title || 'Not provided'}</p>
                          </div>
                          {selectedUser.establishment_act_pdf_url && (
                            <div>
                              <span className="text-sm font-medium text-gray-500">Act Document:</span>
                              <a
                                href={selectedUser.establishment_act_pdf_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-sm text-blue-600 hover:underline flex items-center mt-1"
                              >
                                View Establishment Act PDF
                                <ExternalLink className="h-3 w-3 ml-1" />
                              </a>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Provider Categories */}
                      {selectedUser.provider_categories && selectedUser.provider_categories.length > 0 && (
                        <div className="col-span-1 lg:col-span-2">
                          <h5 className="text-sm font-semibold text-gray-700 mb-3">Regulated Provider Categories</h5>
                          <div className="flex flex-wrap gap-2">
                            {selectedUser.provider_categories.map((category, index) => (
                              <span
                                key={index}
                                className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-xs font-medium"
                              >
                                {category}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Professional Information for Healthcare */}
                {selectedUser.role === 'healthcare' && (
                  <div className="border-t pt-6 mt-6">
                    <h4 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                      <Shield className="h-5 w-5 mr-2 text-green-600" />
                      Professional Details
                    </h4>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div>
                        <h5 className="text-sm font-semibold text-gray-700 mb-3">License Information</h5>
                        <div className="space-y-3">
                          <div>
                            <span className="text-sm font-medium text-gray-500">License Number:</span>
                            <p className="text-sm text-gray-900 mt-1">{selectedUser.license_number || 'Not provided'}</p>
                          </div>
                          <div>
                            <span className="text-sm font-medium text-gray-500">Registration Number:</span>
                            <p className="text-sm text-gray-900 mt-1">{selectedUser.registration_number || 'Not provided'}</p>
                          </div>
                          <div>
                            <span className="text-sm font-medium text-gray-500">License Expiration:</span>
                            <p className="text-sm text-gray-900 mt-1">
                              {selectedUser.license_expiration_date
                                ? new Date(selectedUser.license_expiration_date).toLocaleDateString()
                                : 'Not provided'}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div>
                        <h5 className="text-sm font-semibold text-gray-700 mb-3">Professional Background</h5>
                        <div className="space-y-3">
                          <div>
                            <span className="text-sm font-medium text-gray-500">Specialization:</span>
                            <p className="text-sm text-gray-900 mt-1">{selectedUser.specialization_name || 'Not specified'}</p>
                          </div>
                          <div>
                            <span className="text-sm font-medium text-gray-500">Entity Type:</span>
                            <p className="text-sm text-gray-900 mt-1 capitalize">{selectedUser.entity_type || 'Not specified'}</p>
                          </div>
                          <div>
                            <span className="text-sm font-medium text-gray-500">Licensing Authority:</span>
                            <p className="text-sm text-gray-900 mt-1">{selectedUser.licensing_authority_name || 'Not specified'}</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Regulator Verification Status */}
                    {selectedUser.regulator_verification_status && selectedUser.regulator_verification_status !== 'not_submitted' && (
                      <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                        <h5 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                          <Shield className="h-4 w-4 mr-2" />
                          Regulator Verification Status
                        </h5>
                        <div className="space-y-3">
                          <div>
                            <span className="text-sm font-medium text-gray-500">Status:</span>
                            <div className="mt-1">
                              <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                                selectedUser.regulator_verification_status === 'approved' ? 'bg-green-100 text-green-800' :
                                selectedUser.regulator_verification_status === 'rejected' ? 'bg-red-100 text-red-800' :
                                selectedUser.regulator_verification_status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                                selectedUser.regulator_verification_status === 'under_review' ? 'bg-blue-100 text-blue-800' :
                                'bg-gray-100 text-gray-600'
                              }`}>
                                {selectedUser.regulator_verification_status}
                              </span>
                            </div>
                          </div>
                          {selectedUser.regulator_reviewed_at && (
                            <div>
                              <span className="text-sm font-medium text-gray-500">Reviewed At:</span>
                              <p className="text-sm text-gray-900 mt-1">
                                {new Date(selectedUser.regulator_reviewed_at).toLocaleString()}
                              </p>
                            </div>
                          )}
                          {selectedUser.regulator_review_notes && (
                            <div>
                              <span className="text-sm font-medium text-gray-500">Review Notes:</span>
                              <div className={`mt-1 p-3 rounded-md ${
                                selectedUser.regulator_verification_status === 'rejected'
                                  ? 'bg-red-50 border border-red-200'
                                  : 'bg-blue-50 border border-blue-200'
                              }`}>
                                <p className={`text-sm ${
                                  selectedUser.regulator_verification_status === 'rejected'
                                    ? 'text-red-900'
                                    : 'text-blue-900'
                                }`}>
                                  {selectedUser.regulator_review_notes}
                                </p>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Action Buttons */}
                <div className="mt-6 flex justify-end space-x-3">
                  {selectedUser.account_status === 'active' ? (
                    <button
                      onClick={() => {
                        handleUserAction(selectedUser.id, 'suspend');
                        setIsUserModalOpen(false);
                      }}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                    >
                      Suspend User
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        handleUserAction(selectedUser.id, 'activate');
                        setIsUserModalOpen(false);
                      }}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                    >
                      Activate User
                    </button>
                  )}

                  {selectedUser.account_status !== 'deactivated' && (
                    <button
                      onClick={() => {
                        handleUserAction(selectedUser.id, 'deactivate');
                        setIsUserModalOpen(false);
                      }}
                      className="px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-900"
                    >
                      Deactivate User
                    </button>
                  )}

                  {selectedUser.verification_status === 'pending' && (
                    <button
                      onClick={() => {
                        handleUserAction(selectedUser.id, 'verify');
                        setIsUserModalOpen(false);
                      }}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                    >
                      Verify User
                    </button>
                  )}

                  {selectedUser.verification_status === 'regulator_verified' && (
                    <button
                      onClick={() => {
                        handleUserAction(selectedUser.id, 'final_approve');
                        setIsUserModalOpen(false);
                      }}
                      className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 flex items-center gap-2"
                    >
                      <CheckCircle className="h-4 w-4" />
                      Give Final Approval
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ─── Create Admin Modal (two-step) ───────────────────────────── */}
        {isAdminModalOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg flex flex-col max-h-[90vh] overflow-hidden">

              {/* Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 flex-shrink-0">
                <div>
                  <h3 className="text-base font-semibold text-gray-900">Create Admin User</h3>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${createStep === 1 ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                      {createStep === 1 ? '1 · Account Details' : '✓ Account Details'}
                    </span>
                    <ChevronRight className="w-3 h-3 text-gray-300" />
                    <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${createStep === 2 ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-500'}`}>
                      2 · Location Scope
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => { setIsAdminModalOpen(false); setCreateStep(1); setNewAdminScope({ continent_ids: [], country_ids: [], state_ids: [], region_ids: [], city_ids: [], is_global: false }); }}
                  className="p-2 rounded-lg hover:bg-gray-100 text-gray-400"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              </div>

              {/* ── STEP 1: Account Details ── */}
              {createStep === 1 && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const level = getCreatorScopeLevel(myScope);
                    const tabs  = getVisibleScopeTabs(level);
                    setCreateScopeTab(tabs[0] || 'countries');
                    setCreateScopeSearch('');
                    setCreateStep(2);
                  }}
                  className="flex-1 overflow-y-auto px-6 py-5 space-y-4"
                >
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">First Name</label>
                      <input type="text" value={adminForm.firstName}
                        onChange={(e) => setAdminForm({ ...adminForm, firstName: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                        placeholder="First name" required />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Surname</label>
                      <input type="text" value={adminForm.lastName}
                        onChange={(e) => setAdminForm({ ...adminForm, lastName: e.target.value })}
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                        placeholder="Surname" required />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Email Address</label>
                    <input type="email" value={adminForm.email}
                      onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                      required />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Password</label>
                    <input type="password" value={adminForm.password}
                      onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                      required minLength={8} />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Admin Role</label>
                    <select value={adminForm.role}
                      onChange={(e) => setAdminForm({ ...adminForm, role: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500">
                      {Object.entries(adminRoles)
                        .filter(([key]) => isSuperAdmin || key !== 'super_admin')
                        .map(([key, role]) => (
                          <option key={key} value={key}>{role.name}</option>
                        ))}
                    </select>
                    {adminRoles[adminForm.role as keyof typeof adminRoles]?.description && (
                      <p className="text-xs text-gray-400 mt-1">{adminRoles[adminForm.role as keyof typeof adminRoles].description}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1.5">Permissions</label>
                    <div className="space-y-1">
                      {adminRoles[adminForm.role as keyof typeof adminRoles]?.permissions.map((perm, i) => (
                        <div key={i} className="flex items-center gap-1.5">
                          <Key className="w-3 h-3 text-gray-400" />
                          <span className="text-xs text-gray-600">{perm === '*' ? 'All Permissions' : perm.replace(/_/g, ' ')}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="flex justify-end gap-3 pt-2">
                    <button type="button" onClick={() => setIsAdminModalOpen(false)}
                      className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200">
                      Cancel
                    </button>
                    <button type="submit"
                      className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 flex items-center gap-2">
                      Next: Set Location <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </form>
              )}

              {/* ── STEP 2: Location Scope ── */}
              {createStep === 2 && (
                <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
                  <div className="flex-1 overflow-y-auto px-6 py-4">
                    {adminForm.role === 'super_admin' ? (
                      /* Super admins are always global */
                      <div className="flex flex-col items-center text-center py-10 gap-3">
                        <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center">
                          <Globe className="w-7 h-7 text-emerald-600" />
                        </div>
                        <h4 className="text-sm font-semibold text-gray-900">Global Access</h4>
                        <p className="text-sm text-gray-500 max-w-xs leading-relaxed">
                          Super Admin accounts have unrestricted access to all locations and platform data.
                          No scope assignment is needed.
                        </p>
                      </div>
                    ) : scopeLoading ? (
                      <div className="flex items-center justify-center py-16">
                        <Loader2 className="w-8 h-8 text-red-400 animate-spin" />
                      </div>
                    ) : (() => {
                      const creatorLevel  = getCreatorScopeLevel(myScope);
                      const visibleTabs   = getVisibleScopeTabs(creatorLevel);
                      const filtered      = filterGeoDataForCreator(scopeData, myScope);
                      const dataMap: Record<ScopeTabKey, { id: string; name: string }[]> = {
                        continents: filtered.continents,
                        countries:  filtered.countries,
                        states:     filtered.states,
                        regions:    filtered.regions,
                        cities:     filtered.cities,
                      };
                      const activeKey   = SCOPE_KEY_MAP[createScopeTab];
                      const activeItems = (dataMap[createScopeTab] || []).filter(item =>
                        !createScopeSearch || item.name.toLowerCase().includes(createScopeSearch.toLowerCase())
                      );
                      const selectedIds = (newAdminScope[activeKey] || []) as string[];
                      const totalSelected = newAdminScope.continent_ids.length + newAdminScope.country_ids.length +
                        newAdminScope.state_ids.length + newAdminScope.region_ids.length + newAdminScope.city_ids.length;

                      return (
                        <div className="space-y-4">
                          {/* Global Access toggle */}
                          <div
                            className={`flex items-center justify-between p-3.5 rounded-xl border-2 transition-colors ${
                              isSuperAdmin
                                ? newAdminScope.is_global
                                  ? 'border-emerald-300 bg-emerald-50 cursor-pointer'
                                  : 'border-gray-200 hover:border-emerald-200 bg-white cursor-pointer'
                                : 'border-gray-200 bg-gray-50 opacity-50 cursor-not-allowed'
                            }`}
                            onClick={() => isSuperAdmin && setNewAdminScope(prev => ({ ...prev, is_global: !prev.is_global }))}
                          >
                            <div className="flex items-center gap-3">
                              <Globe className={`w-5 h-5 ${newAdminScope.is_global ? 'text-emerald-600' : 'text-gray-400'}`} />
                              <div>
                                <p className="text-sm font-medium text-gray-900">Global Access</p>
                                <p className="text-xs text-gray-500">Unrestricted access to all locations</p>
                              </div>
                            </div>
                            <div style={{ width: 40, height: 22 }}
                              className={`relative rounded-full transition-colors flex-shrink-0 ${newAdminScope.is_global ? 'bg-emerald-500' : 'bg-gray-300'}`}>
                              <span className={`absolute top-[3px] w-4 h-4 bg-white rounded-full shadow transition-all ${newAdminScope.is_global ? 'left-[20px]' : 'left-[3px]'}`} />
                            </div>
                          </div>

                          {!isSuperAdmin && (
                            <p className="text-xs text-amber-700 flex items-center gap-1.5 bg-amber-50 px-3 py-2 rounded-lg border border-amber-200">
                              <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                              Only super admins can grant global access. Select specific locations below.
                            </p>
                          )}

                          {!newAdminScope.is_global && (
                            <>
                              {visibleTabs.length === 0 ? (
                                <div className="text-center py-6 text-sm text-gray-500 bg-gray-50 rounded-xl border border-gray-200">
                                  Your scope is at city level. The new admin will inherit your assigned cities.
                                </div>
                              ) : (
                                <div className="space-y-3">
                                  {totalSelected > 0 && (
                                    <p className="text-xs text-emerald-700 bg-emerald-50 px-3 py-2 rounded-lg">
                                      {totalSelected} location{totalSelected !== 1 ? 's' : ''} selected
                                    </p>
                                  )}

                                  {/* Tabs */}
                                  <div className="flex gap-1 bg-gray-100 rounded-xl p-1 overflow-x-auto">
                                    {visibleTabs.map(tab => (
                                      <button key={tab} type="button"
                                        onClick={() => { setCreateScopeTab(tab); setCreateScopeSearch(''); }}
                                        className={`flex-1 min-w-max text-[11px] font-medium py-1.5 px-2 rounded-lg transition-colors whitespace-nowrap ${
                                          createScopeTab === tab ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'
                                        }`}>
                                        {SCOPE_TAB_LABELS[tab]}
                                        {(newAdminScope[SCOPE_KEY_MAP[tab]] as string[]).length > 0 && (
                                          <span className="ml-1 text-red-600">({(newAdminScope[SCOPE_KEY_MAP[tab]] as string[]).length})</span>
                                        )}
                                      </button>
                                    ))}
                                  </div>

                                  {/* Search */}
                                  <div className="relative">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                                    <input type="text" value={createScopeSearch}
                                      onChange={(e) => setCreateScopeSearch(e.target.value)}
                                      placeholder={`Search ${SCOPE_TAB_LABELS[createScopeTab]?.toLowerCase()}...`}
                                      className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-400" />
                                  </div>

                                  {/* Items */}
                                  <div className="max-h-56 overflow-y-auto space-y-1 pr-0.5">
                                    {activeItems.length === 0 ? (
                                      <p className="text-xs text-gray-400 text-center py-6">No {SCOPE_TAB_LABELS[createScopeTab]?.toLowerCase()} found</p>
                                    ) : (
                                      activeItems.map(item => {
                                        const checked = selectedIds.includes(item.id);
                                        return (
                                          <label key={item.id}
                                            className={`flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer transition-colors ${
                                              checked ? 'bg-red-50 border border-red-200' : 'hover:bg-gray-50 border border-transparent'
                                            }`}>
                                            <input type="checkbox" checked={checked}
                                              onChange={() => toggleNewAdminScopeItem(activeKey, item.id)}
                                              className="rounded text-red-600 border-gray-300 focus:ring-red-500 flex-shrink-0" />
                                            <span className="text-xs font-medium text-gray-900">{item.name}</span>
                                          </label>
                                        );
                                      })
                                    )}
                                  </div>
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  {/* Footer */}
                  <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 bg-gray-50 flex-shrink-0">
                    <button type="button" onClick={() => setCreateStep(1)}
                      className="flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900 px-3 py-2 rounded-lg hover:bg-gray-200 transition-colors">
                      ← Back
                    </button>
                    <button type="button" onClick={handleCreateAdmin} disabled={creatingAdmin}
                      className="px-5 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2">
                      {creatingAdmin ? <><Loader2 className="w-4 h-4 animate-spin" /> Creating...</> : 'Create Admin'}
                    </button>
                  </div>
                </div>
              )}

            </div>
          </div>
        )}
      </main>

      {/* ─── Location Scope Modal ──────────────────────────────────────── */}
      {scopeModalAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Location Scope</h2>
                <p className="text-sm text-gray-500 mt-0.5">{scopeModalAdmin.email}</p>
              </div>
              <div className="flex items-center gap-2">
                {scopeModalAdmin.role === 'super_admin' && (
                  <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 flex items-center gap-1">
                    <Globe className="w-3.5 h-3.5" /> Super Admin — Always Global
                  </span>
                )}
                <button onClick={() => setScopeModalAdmin(null)} className="p-2 rounded-lg hover:bg-gray-100 text-gray-500">
                  <XCircle className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
              {scopeLoading ? (
                <div className="flex items-center justify-center py-16">
                  <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                </div>
              ) : scopeModalAdmin.role === 'super_admin' ? (
                /* Super admin: read-only explanation */
                <div className="flex flex-col items-center text-center py-8 gap-4">
                  <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center">
                    <Globe className="w-8 h-8 text-emerald-600" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-gray-900">Global Access</h3>
                    <p className="text-sm text-gray-500 mt-1 max-w-xs">
                      Super admins always have unrestricted access to all locations, all features, and all data across the entire platform. Their scope cannot be restricted.
                    </p>
                  </div>
                  <div className="w-full bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-left space-y-2">
                    {[
                      ['All Continents', 'Unrestricted'],
                      ['All Countries', 'Unrestricted'],
                      ['All States / Provinces', 'Unrestricted'],
                      ['All Regions / Counties', 'Unrestricted'],
                      ['All Cities', 'Unrestricted'],
                    ].map(([label, val]) => (
                      <div key={label} className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">{label}</span>
                        <span className="font-medium text-emerald-700">{val}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  {/* Global toggle */}
                  <div className="flex items-center gap-4">
                    <label className={`flex-1 flex items-center gap-3 border-2 rounded-xl p-4 cursor-pointer transition-all ${pendingScope.is_global ? 'border-emerald-500 bg-emerald-50' : 'border-gray-200 hover:border-gray-300'}`}>
                      <input type="radio" checked={pendingScope.is_global} onChange={() => setPendingScope(p => ({ ...p, is_global: true }))} className="sr-only" />
                      <Globe className={`w-5 h-5 flex-shrink-0 ${pendingScope.is_global ? 'text-emerald-600' : 'text-gray-400'}`} />
                      <div>
                        <p className={`text-sm font-semibold ${pendingScope.is_global ? 'text-emerald-800' : 'text-gray-700'}`}>Global Access</p>
                        <p className="text-xs text-gray-500">Full access to all locations</p>
                      </div>
                    </label>
                    <label className={`flex-1 flex items-center gap-3 border-2 rounded-xl p-4 cursor-pointer transition-all ${!pendingScope.is_global ? 'border-amber-500 bg-amber-50' : 'border-gray-200 hover:border-gray-300'}`}>
                      <input type="radio" checked={!pendingScope.is_global} onChange={() => setPendingScope(p => ({ ...p, is_global: false }))} className="sr-only" />
                      <MapPin className={`w-5 h-5 flex-shrink-0 ${!pendingScope.is_global ? 'text-amber-600' : 'text-gray-400'}`} />
                      <div>
                        <p className={`text-sm font-semibold ${!pendingScope.is_global ? 'text-amber-800' : 'text-gray-700'}`}>Restricted Access</p>
                        <p className="text-xs text-gray-500">Assign specific locations</p>
                      </div>
                    </label>
                  </div>

                  {!pendingScope.is_global && (
                    <>
                      {/* Level tabs */}
                      <div className="flex border-b border-gray-200 gap-0 -mx-6 px-6">
                        {([
                          { key: 'continents',  label: 'Continents',       count: pendingScope.continent_ids.length },
                          { key: 'countries',   label: 'Countries',        count: pendingScope.country_ids.length },
                          { key: 'states',      label: 'States/Provinces', count: pendingScope.state_ids.length },
                          { key: 'regions',     label: 'Regions/Counties', count: pendingScope.region_ids.length },
                          { key: 'cities',      label: 'Cities',           count: pendingScope.city_ids.length },
                        ] as const).map(t => (
                          <button key={t.key} onClick={() => { setScopeTab(t.key); setScopeSearch(''); }}
                            className={`relative px-3 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
                              scopeTab === t.key ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'
                            }`}>
                            {t.label}
                            {t.count > 0 && (
                              <span className="ml-1.5 px-1.5 py-0.5 bg-blue-100 text-blue-700 text-[10px] font-bold rounded-full">{t.count}</span>
                            )}
                          </button>
                        ))}
                      </div>

                      {/* Search */}
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                          type="text"
                          placeholder={`Search ${scopeTab}…`}
                          value={scopeSearch}
                          onChange={e => setScopeSearch(e.target.value)}
                          className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>

                      {/* Items list */}
                      {(() => {
                        type Level = 'continents'|'countries'|'states'|'regions'|'cities';
                        const levelKey: Record<Level, keyof typeof pendingScope> = {
                          continents: 'continent_ids', countries: 'country_ids',
                          states: 'state_ids', regions: 'region_ids', cities: 'city_ids',
                        };
                        const key = levelKey[scopeTab];
                        const selected = pendingScope[key] as string[];
                        const allItems = scopeData[scopeTab] as {id:string;name:string}[];
                        const filtered = allItems.filter(i => i.name.toLowerCase().includes(scopeSearch.toLowerCase()));
                        const selectAll = () => setPendingScope(p => ({ ...p, [key]: filtered.map(i=>i.id) }));
                        const clearAll  = () => setPendingScope(p => ({ ...p, [key]: [] }));
                        return (
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-xs text-gray-500">{filtered.length} item{filtered.length!==1?'s':''}{filtered.length !== allItems.length ? ` (filtered from ${allItems.length})` : ''}</span>
                              <div className="flex gap-2">
                                <button onClick={selectAll} className="text-xs text-blue-600 hover:underline">Select all</button>
                                <span className="text-gray-300">·</span>
                                <button onClick={clearAll} className="text-xs text-red-500 hover:underline">Clear</button>
                              </div>
                            </div>
                            {filtered.length === 0 ? (
                              <p className="text-sm text-gray-400 text-center py-8">
                                {scopeData[scopeTab].length === 0
                                  ? `No ${scopeTab} seeded yet — add geographic data in the database to use location scoping`
                                  : `No ${scopeTab} match your search`}
                              </p>
                            ) : (
                              <div className="max-h-52 overflow-y-auto border border-gray-200 rounded-lg divide-y divide-gray-100">
                                {filtered.map(item => (
                                  <label key={item.id} className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 cursor-pointer">
                                    <input type="checkbox" checked={selected.includes(item.id)}
                                      onChange={() => toggleScopeItem(key as 'continent_ids'|'country_ids'|'state_ids'|'region_ids'|'city_ids', item.id)}
                                      className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                    />
                                    <span className="text-sm text-gray-800">{item.name}</span>
                                  </label>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })()}

                      {/* Summary */}
                      {(pendingScope.continent_ids.length + pendingScope.country_ids.length + pendingScope.state_ids.length + pendingScope.region_ids.length + pendingScope.city_ids.length) > 0 && (
                        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-800 space-y-1">
                          <p className="font-semibold">Assigned scope (union across all levels):</p>
                          {pendingScope.continent_ids.length > 0 && <p>• {pendingScope.continent_ids.length} continent{pendingScope.continent_ids.length>1?'s':''}</p>}
                          {pendingScope.country_ids.length   > 0 && <p>• {pendingScope.country_ids.length} countr{pendingScope.country_ids.length>1?'ies':'y'}</p>}
                          {pendingScope.state_ids.length     > 0 && <p>• {pendingScope.state_ids.length} state{pendingScope.state_ids.length>1?'s':''}/province{pendingScope.state_ids.length>1?'s':''}</p>}
                          {pendingScope.region_ids.length    > 0 && <p>• {pendingScope.region_ids.length} region{pendingScope.region_ids.length>1?'s':''}/count{pendingScope.region_ids.length>1?'ies':'y'}</p>}
                          {pendingScope.city_ids.length      > 0 && <p>• {pendingScope.city_ids.length} cit{pendingScope.city_ids.length>1?'ies':'y'}</p>}
                        </div>
                      )}
                    </>
                  )}
                </>
              )}
            </div>

            {/* Footer */}
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-200">
              <button onClick={() => setScopeModalAdmin(null)} className="px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50">
                {scopeModalAdmin.role === 'super_admin' ? 'Close' : 'Cancel'}
              </button>
              {scopeModalAdmin.role !== 'super_admin' && (
                <button onClick={handleSaveScope} disabled={scopeSaving || scopeLoading}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50">
                  {scopeSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                  Save Scope
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUserManagement;