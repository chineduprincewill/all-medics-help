import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/adminSupabase';
import { toast } from 'sonner';
import { Shield, Eye, EyeOff, Lock } from 'lucide-react';
import { ADMIN_ROLES, ADMIN_ROLE_LABELS } from '../lib/adminRoles';

const AdminLogin = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setLoading(true);

      const { data, error } = await supabase.auth.signInWithPassword({ email, password });

      if (error) throw error;
      if (!data.user) throw new Error('No user data returned');

      // Check admin_users first (platform admins — full_name not stored there)
      const { data: adminUser } = await supabase
        .from('admin_users')
        .select('role, is_active')
        .eq('id', data.user.id)
        .maybeSingle();

      if (adminUser?.is_active && ADMIN_ROLES.includes(adminUser.role as never)) {
        const displayName =
          data.user.user_metadata?.full_name ||
          data.user.email ||
          ADMIN_ROLE_LABELS[adminUser.role as keyof typeof ADMIN_ROLE_LABELS] ||
          'Admin';
        toast.success(`Welcome, ${displayName}`);
        navigate('/admin/dashboard');
        return;
      }

      await supabase.auth.signOut();
      throw new Error('Access denied. Admin privileges required.');
    } catch (error: any) {
      const msg = error?.message || 'Failed to sign in';
      toast.error(
        msg.includes('Invalid login credentials') ? 'Invalid email or password' : msg
      );
      setPassword('');
    } finally {
      setLoading(false);
    }
  };

  // If already logged in, redirect to appropriate page
  React.useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) return;
      const { data: adminUser } = await supabase
        .from('admin_users')
        .select('role, is_active')
        .eq('id', session.user.id)
        .maybeSingle();
      if (adminUser?.is_active && ADMIN_ROLES.includes(adminUser.role as never)) {
        navigate('/admin/dashboard');
      }
    });
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      <div className="max-w-md w-full space-y-8 p-8">
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <div className="text-center mb-8">
            <div className="mx-auto h-16 w-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
              <Shield className="h-8 w-8 text-red-600" />
            </div>
            <h2 className="text-3xl font-bold text-gray-900">Admin Portal</h2>
            <p className="mt-2 text-sm text-gray-600">
              Secure access for platform administrators
            </p>
          </div>

          <form className="space-y-6" onSubmit={handleLogin}>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                className="appearance-none relative block w-full px-4 py-3 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 focus:z-10"
                placeholder="admin@medicshelp.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  className="appearance-none relative block w-full px-4 py-3 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 focus:z-10"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword
                    ? <EyeOff className="h-5 w-5 text-gray-400" />
                    : <Eye className="h-5 w-5 text-gray-400" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <span className="absolute left-0 inset-y-0 flex items-center pl-3">
                <Lock className="h-5 w-5 text-red-500 group-hover:text-red-400" />
              </span>
              {loading ? 'Authenticating...' : 'Sign In to Admin Panel'}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-gray-500">
            This is a secure admin portal. All activities are logged and monitored.
          </p>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
