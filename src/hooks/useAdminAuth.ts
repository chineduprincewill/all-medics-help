import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/adminSupabase';
import type { LocationScope } from '../lib/adminScope';
import { ADMIN_ROLES } from '../lib/adminRoles';

export function useAdminAuth() {
  const navigate = useNavigate();
  const [loading, setLoading]           = useState(true);
  const [isAdmin, setIsAdmin]           = useState(false);
  const [userRole, setUserRole]         = useState<string | null>(null);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [locationScope, setLocationScope] = useState<LocationScope | null>(null);

  useEffect(() => {
    let mounted = true;

    const check = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) { navigate('/admin/login'); return; }

        const { data: admin } = await supabase
          .from('admin_users')
          .select('role, is_active, continent_ids, country_ids, state_ids, region_ids, city_ids')
          .eq('id', session.user.id)
          .maybeSingle();

        if (!mounted) return;

        if (admin?.is_active && ADMIN_ROLES.includes(admin.role as never)) {
          const sAdmin = admin.role === 'super_admin';
          setIsAdmin(true);
          setUserRole(admin.role);
          setIsSuperAdmin(sAdmin);
          if (!sAdmin) {
            setLocationScope({
              continent_ids: admin.continent_ids ?? null,
              country_ids:   admin.country_ids   ?? null,
              state_ids:     admin.state_ids      ?? null,
              region_ids:    admin.region_ids     ?? null,
              city_ids:      admin.city_ids       ?? null,
            });
          }
        } else {
          navigate('/admin/login');
        }
      } catch {
        if (mounted) navigate('/admin/login');
      } finally {
        if (mounted) setLoading(false);
      }
    };

    check();
    return () => { mounted = false; };
  }, [navigate]);

  return { loading, isAdmin, userRole, isSuperAdmin, locationScope };
}
