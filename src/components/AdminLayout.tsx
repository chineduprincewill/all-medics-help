import React from 'react';
import { Outlet, useNavigate, useLocation, Navigate, Link } from 'react-router-dom';
import { toast } from 'sonner';
import { supabase } from '../lib/adminSupabase';
import { NotificationCenter } from './NotificationCenter';
import { useNotificationStore } from '../store/notificationStore';
import {
  Shield,
  Users,
  BarChart3,
  Settings,
  MessageSquare,
  FileText,
  LogOut,
  Activity,
  Bell,
  Home,
  Apple,
  MessagesSquare,
  AlertTriangle,
  ChevronDown,
  DollarSign,
  ShoppingBag,
  Scale,
  HeartHandshake,
  Globe,
  MapPin,
} from 'lucide-react';
import { AdminScopeContext, buildScopeLabel, isScopeGlobal, type LocationScope } from '../lib/adminScope';
import { ADMIN_ROLES, ADMIN_ROLE_LABELS, type AdminRole } from '../lib/adminRoles';
interface AdminData {
  userId: string;
  role: AdminRole;
  fullName: string;
  email: string;
  permissions: string[];
  locationScope: LocationScope | null;
}

export const AdminLayout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [adminData, setAdminData] = React.useState<AdminData | null>(null);
  const [loadingAuth, setLoadingAuth] = React.useState(true);
  const [showNotifications, setShowNotifications] = React.useState(false);
  const [showUserMenu, setShowUserMenu] = React.useState(false);
  const [pendingAccessCount, setPendingAccessCount] = React.useState(0);
  const { unreadCount } = useNotificationStore();
  const userMenuRef = React.useRef<HTMLDivElement>(null);

  // Close user menu on outside click
  React.useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Live pending count — realtime subscription + 10s polling fallback
  React.useEffect(() => {
    if (!adminData) return;

    let mounted = true;
    let pollId: ReturnType<typeof setInterval>;

    const fetchCount = async () => {
      const { count, error } = await supabase
        .from('record_access_requests')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'pending');
      if (mounted && !error) setPendingAccessCount(count ?? 0);
    };

    // Immediate fetch on mount
    fetchCount();

    // Polling fallback — guarantees freshness even if realtime drops
    pollId = setInterval(fetchCount, 10_000);

    // Realtime for instant updates
    const channel = supabase
      .channel(`pending_access_count_${adminData.userId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'record_access_requests' },
        () => fetchCount()
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'record_access_requests', filter: 'status=eq.pending' },
        () => fetchCount()
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'record_access_requests' },
        () => fetchCount()
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') fetchCount();
      });

    return () => {
      mounted = false;
      clearInterval(pollId);
      supabase.removeChannel(channel);
    };
  }, [adminData?.userId]);

  React.useEffect(() => {
    let mounted = true;

    const applySession = async (session: { user: { id: string; email?: string; user_metadata?: Record<string, string> } } | null) => {
      if (!session) {
        if (mounted) { setAdminData(null); setLoadingAuth(false); }
        return;
      }

      const { data: adminUser } = await supabase
        .from('admin_users')
        .select('role, is_active, permissions, continent_ids, country_ids, state_ids, region_ids, city_ids')
        .eq('id', session.user.id)
        .maybeSingle();

      if (mounted) {
        if (adminUser?.is_active && ADMIN_ROLES.includes(adminUser.role as never)) {
          const sAdmin = adminUser.role === 'super_admin';
          const scope: LocationScope | null = sAdmin ? null : {
            continent_ids: adminUser.continent_ids ?? null,
            country_ids:   adminUser.country_ids   ?? null,
            state_ids:     adminUser.state_ids      ?? null,
            region_ids:    adminUser.region_ids     ?? null,
            city_ids:      adminUser.city_ids       ?? null,
          };
          const fullName =
            session.user.user_metadata?.full_name ||
            ADMIN_ROLE_LABELS[adminUser.role as AdminRole] ||
            session.user.email ||
            'Admin';
          setAdminData({
            userId: session.user.id,
            role: adminUser.role as AdminRole,
            fullName,
            email: session.user.email || '',
            permissions: adminUser.permissions ?? [],
            locationScope: scope,
          });
        } else {
          setAdminData(null);
        }
        setLoadingAuth(false);
      }
    };

    supabase.auth.getSession().then(({ data: { session } }) => applySession(session));

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === 'SIGNED_OUT') applySession(null);
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') applySession(session);
    });

    return () => { mounted = false; subscription.unsubscribe(); };
  }, []);

  // Show loading spinner while checking authentication
  if (loadingAuth) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Verifying admin access...</p>
        </div>
      </div>
    );
  }

  // Redirect to login if not authenticated
  if (!adminData) {
    return <Navigate to="/admin/login" replace />;
  }

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      toast.success('Logged out successfully');
      navigate('/admin/login');
    } catch (error) {
      console.error('Error logging out:', error);
      toast.error('Failed to log out');
    }
  };

  const hasPermission = (permission: string) => {
    if (!adminData) return false;
    if (adminData.role === 'super_admin') return true;
    return (
      adminData.permissions.includes('*') ||
      adminData.permissions.includes(permission)
    );
  };

  const navigation = [
    { 
      name: 'Dashboard', 
      href: '/admin/dashboard', 
      icon: BarChart3,
      description: 'Overview and metrics'
    },
    { 
      name: 'User Management', 
      href: '/admin/users', 
      icon: Users, 
      permission: 'user_management',
      description: 'Manage platform users'
    },
    { 
      name: 'System Monitoring', 
      href: '/admin/monitoring', 
      icon: Activity, 
      permission: 'system_monitoring',
      description: 'Monitor system health'
    },
    { 
      name: 'Compliance', 
      href: '/admin/compliance', 
      icon: Shield, 
      permission: 'compliance_management',
      description: 'Compliance and security'
    },
    { 
      name: 'Communications', 
      href: '/admin/communications', 
      icon: MessageSquare, 
      permission: 'communication_tools',
      description: 'Platform communications'
    },
    {
      name: 'Reports',
      href: '/admin/reports',
      icon: FileText,
      permission: 'reporting',
      description: 'Generate reports'
    },
    {
      name: 'Food Management',
      href: '/admin/food-management',
      icon: Apple,
      permission: 'content_management',
      description: 'Manage food composition database'
    },
    {
      name: 'Forum Management',
      href: '/admin/forum-management',
      icon: MessagesSquare,
      permission: 'content_management',
      description: 'Manage support group forums'
    },
    {
      name: 'Complaints',
      href: '/admin/complaints',
      icon: AlertTriangle,
      permission: 'compliance_management',
      description: 'Review regulatory complaints'
    },
    {
      name: 'Orders',
      href: '/admin/orders',
      icon: ShoppingBag,
      permission: 'system_configuration',
      description: 'Track all platform orders'
    },
    {
      name: 'Order Disputes',
      href: '/admin/order-disputes',
      icon: Scale,
      permission: 'system_configuration',
      description: 'Resolve customer order disputes'
    },
    {
      name: 'Payouts',
      href: '/admin/payouts',
      icon: DollarSign,
      permission: 'system_configuration',
      description: 'Manage provider payout requests'
    },
    {
      name: 'Indigent Support',
      href: '/admin/indigent-support',
      icon: HeartHandshake,
      permission: 'system_configuration',
      description: 'Review indigent assessments and support requests'
    },
    {
      name: 'Settings',
      href: '/admin/settings',
      icon: Settings,
      permission: 'system_configuration',
      description: 'System configuration'
    },
  ];

  const filteredNavigation = navigation.filter(item => 
    !item.permission || hasPermission(item.permission)
  );

  const currentPage = navigation.find(item => item.href === location.pathname);

  const isSuperAdmin = adminData?.role === 'super_admin';
  const scopeLabel   = buildScopeLabel(adminData?.locationScope ?? null, isSuperAdmin);
  const scopeGlobal  = isSuperAdmin || isScopeGlobal(adminData?.locationScope ?? null);

  return (
    <AdminScopeContext.Provider value={{
      isSuperAdmin,
      isGlobal: scopeGlobal,
      scope: adminData?.locationScope ?? null,
      scopeLabel,
    }}>
    <div className="min-h-screen bg-gray-100">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 z-50 w-64 bg-gray-900 shadow-lg flex flex-col">
        {/* Header */}
        <div className="flex flex-col h-20 bg-gray-800 px-4 py-4 shrink-0">
          <div className="flex items-center justify-center flex-1">
            <Shield className="h-8 w-8 text-red-500" />
            <span className="ml-2 text-white font-bold text-lg">Admin Panel</span>
          </div>
          {adminData && (
            <div className="text-xs text-gray-400 text-center">
              {ADMIN_ROLE_LABELS[adminData.role] || adminData.role?.replace(/_/g, ' ')}
            </div>
          )}
        </div>

        {/* Navigation — scrollable */}
        <nav className="flex-1 overflow-y-auto mt-4 px-4 pb-4">
          <div className="space-y-2">
            {filteredNavigation.map((item) => {
              const isActive = location.pathname === item.href;
              const badge = item.name === 'Compliance' && pendingAccessCount > 0 ? pendingAccessCount : 0;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`group flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
                    isActive
                      ? 'bg-red-600 text-white shadow-lg'
                      : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                  }`}
                  title={item.description}
                >
                  <item.icon className={`mr-3 h-5 w-5 flex-shrink-0 ${isActive ? 'text-white' : 'text-gray-400 group-hover:text-white'}`} />
                  <span className="truncate flex-1">{item.name}</span>
                  {badge > 0 && (
                    <span className={`ml-2 flex-shrink-0 inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1 rounded-full text-[11px] font-bold leading-none ${isActive ? 'bg-white text-red-600' : 'bg-red-500 text-white'}`}>
                      {badge > 99 ? '99+' : badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Main content */}
      <div className="pl-64">
        {/* Top bar */}
        <div className="bg-white shadow-sm border-b border-gray-200 h-16 flex items-center justify-between px-6 sticky top-0 z-40">
          <div className="flex items-center">
            <div>
              <h1 className="text-lg font-semibold text-gray-900">
                {currentPage?.name || 'Admin Panel'}
              </h1>
              {currentPage?.description && (
                <p className="text-sm text-gray-500">{currentPage.description}</p>
              )}
            </div>
          </div>

          {/* Location scope badge */}
          <div className={`hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium transition-colors ${scopeGlobal ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-amber-50 border-amber-200 text-amber-700'}`}>
            {scopeGlobal ? <Globe className="w-3.5 h-3.5" /> : <MapPin className="w-3.5 h-3.5" />}
            <span>{scopeLabel}</span>
          </div>

          <div className="flex items-center space-x-2">
            {/* Main site link */}
            <Link
              to="/"
              className="p-2 text-gray-400 hover:text-gray-600 transition-colors rounded-lg hover:bg-gray-100"
              title="View main site"
            >
              <Home className="h-5 w-5" />
            </Link>

            {/* Notifications */}
            <button
              onClick={() => setShowNotifications(true)}
              className="relative p-2 text-gray-400 hover:text-gray-600 transition-colors rounded-lg hover:bg-gray-100"
              title="Notifications"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            <NotificationCenter
              isOpen={showNotifications}
              onClose={() => setShowNotifications(false)}
            />

            {/* User menu */}
            <div className="relative" ref={userMenuRef}>
              <button
                onClick={() => setShowUserMenu(v => !v)}
                className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors text-sm"
              >
                <div className="w-7 h-7 bg-red-600 rounded-full flex items-center justify-center text-white font-bold text-xs">
                  {adminData.fullName.charAt(0).toUpperCase()}
                </div>
                <div className="text-left hidden sm:block">
                  <p className="font-medium text-gray-900 max-w-[120px] truncate text-xs">{adminData.fullName}</p>
                  <p className="text-gray-400 text-[10px] capitalize">{ADMIN_ROLE_LABELS[adminData.role] || adminData.role?.replace(/_/g, ' ')}</p>
                </div>
                <ChevronDown className={`w-3.5 h-3.5 text-gray-400 transition-transform ${showUserMenu ? 'rotate-180' : ''}`} />
              </button>

              {showUserMenu && (
                <div className="absolute right-0 top-full mt-1 w-52 bg-white rounded-xl shadow-lg border border-gray-100 py-1 z-50">
                  <div className="px-4 py-3 border-b border-gray-100">
                    <p className="text-xs text-gray-400">Logged in as</p>
                    <p className="text-sm font-semibold text-gray-900 truncate">{adminData.fullName}</p>
                    <p className="text-xs text-gray-400 capitalize mt-0.5">{ADMIN_ROLE_LABELS[adminData.role] || adminData.role?.replace(/_/g, ' ')}</p>
                  </div>
                  <Link
                    to="/admin/settings"
                    onClick={() => setShowUserMenu(false)}
                    className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    <Settings className="w-4 h-4 text-gray-400" /> Settings
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <LogOut className="w-4 h-4" /> Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Page Content */}
          <div className="min-h-[calc(100vh-4rem)]">
            <Outlet />
          </div>
        </div>
      </div>
    </AdminScopeContext.Provider>
  );
};

export default AdminLayout;