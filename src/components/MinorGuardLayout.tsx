import React, { useEffect, useState } from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';

function calculateAge(dob: string): number {
  const today = new Date();
  const birth = new Date(dob);
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
}

export const MinorGuardLayout: React.FC = () => {
  const { user } = useAuthStore();
  const [status, setStatus] = useState<'loading' | 'allowed' | 'restricted'>('loading');

  useEffect(() => {
    // Only customer role users are subject to the minor check
    if (!user) { setStatus('allowed'); return; }
    const role = user.user_metadata?.role;
    if (role !== 'customer') { setStatus('allowed'); return; }

    supabase
      .from('profiles')
      .select('date_of_birth, minor_status')
      .eq('id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!data?.date_of_birth) { setStatus('allowed'); return; }
        const age = calculateAge(data.date_of_birth);
        if (age < 18 && !data.minor_status) {
          setStatus('restricted');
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

  if (status === 'restricted') {
    return <Navigate to="/account" state={{ minorRestricted: true }} replace />;
  }

  return <Outlet />;
};
