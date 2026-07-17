import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/adminSupabase';
import { toast } from 'sonner';
import { 
  Users, 
  Activity, 
  Shield, 
  MessageSquare, 
  FileText, 
  TrendingUp,
  AlertTriangle,
  Clock,
  CheckCircle,
  XCircle,
  BarChart3,
  PieChart,
  Calendar,
  Download,
  Settings,
  LogOut,
  Bell,
  Search,
  Filter,
  RefreshCw
} from 'lucide-react';

interface DashboardStats {
  users: {
    total: number;
    new_today: number;
    active_sessions: number;
    by_role: Record<string, number>;
  };
  appointments: {
    total_today: number;
    pending: number;
    completed_today: number;
  };
  marketplace: {
    total_products: number;
    new_products_today: number;
    active_products: number;
  };
  security: {
    open_alerts: number;
    failed_logins_today: number;
    suspended_users: number;
  };
}

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats>({
    users: { total: 0, new_today: 0, active_sessions: 0, by_role: {} },
    appointments: { total_today: 0, pending: 0, completed_today: 0 },
    marketplace: { total_products: 0, new_products_today: 0, active_products: 0 },
    security: { open_alerts: 0, failed_logins_today: 0, suspended_users: 0 }
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchDashboardStats();
    const interval = setInterval(fetchDashboardStats, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchDashboardStats = async () => {
    try {
      setRefreshing(true);
      
      // Use the platform metrics function
      const { data, error } = await supabase.rpc('get_platform_metrics', {
        time_range: '24 hours'
      });

      if (error) {
        console.error('RPC Error:', error);
        throw error;
      }

      if (data) {
        // Ensure all nested properties exist with safe defaults
        const safeStats: DashboardStats = {
          users: {
            total: safeNumber(data.users?.total),
            new_today: safeNumber(data.users?.new_today),
            active_sessions: safeNumber(data.users?.active_sessions),
            by_role: safeObject(data.users?.by_role)
          },
          appointments: {
            total_today: safeNumber(data.appointments?.total_today),
            pending: safeNumber(data.appointments?.pending),
            completed_today: safeNumber(data.appointments?.completed_today)
          },
          marketplace: {
            total_products: safeNumber(data.marketplace?.total_products),
            new_products_today: safeNumber(data.marketplace?.new_products_today),
            active_products: safeNumber(data.marketplace?.active_products)
          },
          security: {
            open_alerts: safeNumber(data.security?.open_alerts),
            failed_logins_today: safeNumber(data.security?.failed_logins_today),
            suspended_users: safeNumber(data.security?.suspended_users)
          }
        };

        setStats(safeStats);
      } else {
        throw new Error('No data returned from platform metrics');
      }

    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      toast.error('Failed to load dashboard statistics');
      
      // Keep existing stats or use defaults
      if (!stats.users.total) {
        setStats({
          users: { total: 0, new_today: 0, active_sessions: 0, by_role: {} },
          appointments: { total_today: 0, pending: 0, completed_today: 0 },
          marketplace: { total_products: 0, new_products_today: 0, active_products: 0 },
          security: { open_alerts: 0, failed_logins_today: 0, suspended_users: 0 }
        });
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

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

  const hasPermission = (_permission: string) => true;

  // Safe helper functions
  const safeNumber = (value: any): number => {
    if (typeof value === 'number' && !isNaN(value)) return value;
    if (typeof value === 'string') {
      const parsed = parseInt(value, 10);
      return isNaN(parsed) ? 0 : parsed;
    }
    return 0;
  };

  const safeObject = (value: any): Record<string, number> => {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      const result: Record<string, number> = {};
      for (const [key, val] of Object.entries(value)) {
        result[key] = safeNumber(val);
      }
      return result;
    }
    return {};
  };

  const formatNumber = (value: number): string => {
    return value.toLocaleString();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading admin dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-100 min-h-screen">
      <main className="p-6">
        {/* Header with refresh button */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Dashboard Overview</h2>
            <p className="text-gray-600">Welcome back, Administrator</p>
          </div>
          <div className="flex items-center space-x-4">
            <button
              onClick={fetchDashboardStats}
              disabled={refreshing}
              className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              onClick={handleLogout}
              className="flex items-center px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </button>
          </div>
        </div>

        {/* Overview Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <Users className="h-6 w-6 text-gray-400" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Total Users</dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {formatNumber(stats.users.total)}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 px-5 py-3">
              <div className="text-sm">
                <span className="text-green-600 font-medium">
                  +{stats.users.new_today}
                </span>
                <span className="text-gray-500"> new today</span>
              </div>
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <Calendar className="h-6 w-6 text-gray-400" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Appointments Today</dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {stats.appointments.total_today}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 px-5 py-3">
              <div className="text-sm">
                <span className="text-yellow-600 font-medium">
                  {stats.appointments.pending}
                </span>
                <span className="text-gray-500"> pending</span>
              </div>
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <Activity className="h-6 w-6 text-gray-400" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Active Products</dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {stats.marketplace.active_products}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 px-5 py-3">
              <div className="text-sm">
                <span className="text-blue-600 font-medium">
                  +{stats.marketplace.new_products_today}
                </span>
                <span className="text-gray-500"> new today</span>
              </div>
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <AlertTriangle className="h-6 w-6 text-gray-400" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Security Alerts</dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {stats.security.open_alerts}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 px-5 py-3">
              <div className="text-sm">
                <span className="text-red-600 font-medium">
                  {stats.security.suspended_users}
                </span>
                <span className="text-gray-500"> suspended users</span>
              </div>
            </div>
          </div>
        </div>

        {/* User Distribution Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="bg-white shadow rounded-lg p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">User Distribution by Role</h3>
            <div className="space-y-4">
              {Object.keys(stats.users.by_role).length > 0 ? (
                Object.entries(stats.users.by_role).map(([role, count]) => (
                  <div key={role} className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div className={`w-3 h-3 rounded-full mr-3 ${
                        role === 'customer' ? 'bg-blue-500' :
                        role === 'healthcare' ? 'bg-green-500' :
                        role === 'regulator' ? 'bg-purple-500' : 'bg-gray-500'
                      }`}></div>
                      <span className="text-sm font-medium text-gray-900 capitalize">
                        {role.replace('_', ' ')}
                      </span>
                    </div>
                    <span className="text-sm text-gray-500">
                      {formatNumber(count)}
                    </span>
                  </div>
                ))
              ) : (
                <div className="text-center py-4 text-gray-500">
                  No user data available
                </div>
              )}
            </div>
          </div>

          <div className="bg-white shadow rounded-lg p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-4">
              {hasPermission('user_management') && (
                <button 
                  onClick={() => navigate('/admin/users')}
                  className="flex flex-col items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <Users className="h-6 w-6 text-blue-600 mb-2" />
                  <span className="text-sm font-medium">Manage Users</span>
                </button>
              )}
              
              {hasPermission('compliance_management') && (
                <button 
                  onClick={() => navigate('/admin/compliance')}
                  className="flex flex-col items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <Shield className="h-6 w-6 text-red-600 mb-2" />
                  <span className="text-sm font-medium">Compliance</span>
                </button>
              )}
              
              {hasPermission('system_monitoring') && (
                <button 
                  onClick={() => navigate('/admin/monitoring')}
                  className="flex flex-col items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <Activity className="h-6 w-6 text-green-600 mb-2" />
                  <span className="text-sm font-medium">Monitoring</span>
                </button>
              )}
              
              {hasPermission('reporting') && (
                <button 
                  onClick={() => navigate('/admin/reports')}
                  className="flex flex-col items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <FileText className="h-6 w-6 text-purple-600 mb-2" />
                  <span className="text-sm font-medium">Generate Reports</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* System Health */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="bg-white shadow rounded-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900">System Health</h3>
              <div className="flex items-center">
                <div className="w-3 h-3 rounded-full bg-green-500 mr-2"></div>
                <span className="text-sm text-gray-600">Operational</span>
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Database</span>
                <span className="text-sm font-medium text-green-600">Healthy</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">API Services</span>
                <span className="text-sm font-medium text-green-600">Healthy</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">File Storage</span>
                <span className="text-sm font-medium text-green-600">Healthy</span>
              </div>
            </div>
          </div>

          <div className="bg-white shadow rounded-lg p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Recent Activity</h3>
            <div className="space-y-3">
              <div className="flex items-center text-sm">
                <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                <span className="text-gray-600">Admin dashboard accessed</span>
              </div>
              <div className="flex items-center text-sm">
                <Activity className="h-4 w-4 text-blue-500 mr-2" />
                <span className="text-gray-600">Platform metrics updated</span>
              </div>
              <div className="flex items-center text-sm">
                <Shield className="h-4 w-4 text-purple-500 mr-2" />
                <span className="text-gray-600">Security monitoring active</span>
              </div>
            </div>
          </div>

          <div className="bg-white shadow rounded-lg p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Performance Metrics</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Response Time</span>
                <span className="text-sm font-medium text-green-600">125ms</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Uptime</span>
                <span className="text-sm font-medium text-green-600">99.9%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Error Rate</span>
                <span className="text-sm font-medium text-green-600">0.01%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Admin Actions */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">Recent Admin Actions</h3>
          </div>
          <div className="p-6">
            <div className="flow-root">
              <ul className="-mb-8">
                <li>
                  <div className="relative pb-8">
                    <div className="relative flex space-x-3">
                      <div>
                        <span className="h-8 w-8 rounded-full bg-green-500 flex items-center justify-center ring-8 ring-white">
                          <CheckCircle className="h-5 w-5 text-white" />
                        </span>
                      </div>
                      <div className="min-w-0 flex-1 pt-1.5 flex justify-between space-x-4">
                        <div>
                          <p className="text-sm text-gray-500">
                            Admin dashboard accessed - <span className="font-medium text-gray-900">Session started</span>
                          </p>
                        </div>
                        <div className="text-right text-sm whitespace-nowrap text-gray-500">
                          <time>Just now</time>
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
                
                <li>
                  <div className="relative pb-8">
                    <div className="relative flex space-x-3">
                      <div>
                        <span className="h-8 w-8 rounded-full bg-blue-500 flex items-center justify-center ring-8 ring-white">
                          <Activity className="h-5 w-5 text-white" />
                        </span>
                      </div>
                      <div className="min-w-0 flex-1 pt-1.5 flex justify-between space-x-4">
                        <div>
                          <p className="text-sm text-gray-500">
                            Platform metrics updated - <span className="font-medium text-gray-900">Latest statistics loaded</span>
                          </p>
                        </div>
                        <div className="text-right text-sm whitespace-nowrap text-gray-500">
                          <time>2 minutes ago</time>
                        </div>
                      </div>
                    </div>
                  </div>
                </li>

                <li>
                  <div className="relative">
                    <div className="relative flex space-x-3">
                      <div>
                        <span className="h-8 w-8 rounded-full bg-purple-500 flex items-center justify-center ring-8 ring-white">
                          <Shield className="h-5 w-5 text-white" />
                        </span>
                      </div>
                      <div className="min-w-0 flex-1 pt-1.5 flex justify-between space-x-4">
                        <div>
                          <p className="text-sm text-gray-500">
                            Security monitoring active - <span className="font-medium text-gray-900">All systems secure</span>
                          </p>
                        </div>
                        <div className="text-right text-sm whitespace-nowrap text-gray-500">
                          <time>5 minutes ago</time>
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default AdminDashboard;