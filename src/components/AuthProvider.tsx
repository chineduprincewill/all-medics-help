import React, { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const setUser = useAuthStore((state) => state.setUser);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Check active sessions and sets the user
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        // Verify user role exists in metadata
        const userRole = session.user.user_metadata.role;
        if (!userRole) {
          // If no role found, sign out the user
          supabase.auth.signOut();
          return;
        }
        
        setUser(session.user);
        
        // Only redirect if user is logged in and trying to access login/register pages
        if (location.pathname === '/login' || location.pathname === '/register') {
          switch (userRole) {
            case 'customer':
              navigate('/personal-account');
              break;
            case 'healthcare':
              navigate('/healthcare-portal');
              break;
            case 'regulator':
              navigate('/regulatory-portal');
              break;
            default:
              navigate('/marketplace');
          }
        }
      } else {
        setUser(null);
      }
    });

    // Listen for changes on auth state (sign in, sign out, etc.)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        // Verify user role exists in metadata
        const userRole = session.user.user_metadata.role;
        if (!userRole) {
          // If no role found, sign out the user
          await supabase.auth.signOut();
          return;
        }
        
        setUser(session.user);
      } else {
        setUser(null);
        // Don't automatically redirect to login on signout if on public pages
        if (location.pathname !== '/' &&  
            location.pathname !== '/login' && 
            location.pathname !== '/register' &&
            location.pathname !== '/forgot-password' &&
            location.pathname !== '/reset-password' &&
            location.pathname !== '/terms' &&
            location.pathname !== '/privacy' &&
            location.pathname !== '/about' &&
            location.pathname !== '/contact' &&
            location.pathname !== '/faq') {
          navigate('/login', { state: { returnTo: location.pathname } });
        }
      }
    });

    return () => subscription.unsubscribe();
  }, [setUser, navigate, location.pathname]);

  return <>{children}</>;
};