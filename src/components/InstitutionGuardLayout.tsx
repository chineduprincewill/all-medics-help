import React, { useEffect, useState } from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';

export const InstitutionGuardLayout: React.FC = () => {
  const { user } = useAuthStore();
  const [status, setStatus] = useState<'loading' | 'allowed' | 'blocked'>('loading');

  useEffect(() => {
    if (!user) { setStatus('allowed'); return; }
    const role = user.user_metadata?.role;
    if (role !== 'healthcare') { setStatus('allowed'); return; }

    supabase
      .from('profiles')
      .select('entity_type')
      .eq('id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.entity_type === 'institution') {
          setStatus('blocked');
        } else {
          setStatus('allowed');
        }
      });
  }, [user]);

  if (status === 'loading') {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-green-500" />
      </div>
    );
  }

  if (status === 'blocked') {
    return <Navigate to="/healthcare-portal" replace />;
  }

  return <Outlet />;
};
