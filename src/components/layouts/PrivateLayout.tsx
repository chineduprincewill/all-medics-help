import React from 'react';
import { Outlet, Navigate, useLocation } from 'react-router-dom';
import { PrivateNavbar } from './PrivateNavbar';
import { PrivateFooter } from './PrivateFooter';
import { useAuthStore } from '../../store/authStore';
import { Toaster } from 'sonner';

export const PrivateLayout: React.FC = () => {
  const { user } = useAuthStore();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" state={{ returnTo: location.pathname }} replace />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <PrivateNavbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <PrivateFooter />
      <Toaster position="top-right" />
    </div>
  );
};