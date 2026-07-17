import React, { useState } from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { ShoppingBag, Heart, HeadsetIcon, UserCircle, LogOut, Bell, MessageSquare, LayoutDashboard } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { NotificationCenter } from './NotificationCenter';
import { MessageCenter } from './MessageCenter';
import { useNotificationStore } from '../store/notificationStore';
import { useMessageStore } from '../store/messageStore';
import { LanguageSelector } from './LanguageSelector';
import { toast } from 'sonner';

export const Layout: React.FC = () => {
  const { user, clearUser } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [isNotificationCenterOpen, setIsNotificationCenterOpen] = useState(false);
  const [isMessageCenterOpen, setIsMessageCenterOpen] = useState(false);
  const { unreadCount: unreadNotifications } = useNotificationStore();
  const { conversations } = useMessageStore();
  const unreadMessages = conversations.reduce((sum, conv) => sum + conv.unread_count, 0);

  const handleLogout = async () => {
    try {
      clearUser();
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      
      toast.success('Successfully signed out');
      navigate('/');
    } catch (error) {
      console.error('Logout error:', error);
      toast.success('Successfully signed out');
      navigate('/');
    }
  };

  const handleProtectedLink = (path: string) => {
    if (!user) {
      toast.error('Please sign in to access this feature');
      navigate('/login', { state: { returnTo: path } });
      return;
    }
    navigate(path);
  };

  const isHealthcareProvider = user?.user_metadata?.role === 'healthcare';
  const isCustomer = user?.user_metadata?.role === 'customer';

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex justify-between h-16">
            <div className="flex">
              <Link to="/" className="flex items-center">
                <img src="https://odqfxpjdzhfuilnrydzi.supabase.co/storage/v1/object/public/logo-images//logo-allmedicshelp.png" alt="logo image" className="h-9" />
              </Link>
              
              <div className="hidden sm:ml-6 sm:flex sm:space-x-8">
                {isCustomer && (
                  <button
                    onClick={() => handleProtectedLink('/personal-account')}
                    className="inline-flex items-center px-1 pt-1 text-gray-900"
                  >
                    <LayoutDashboard className="h-5 w-5 mr-1" />
                    Dashboard
                  </button>
                )}
                {isHealthcareProvider && (
                  <button
                    onClick={() => handleProtectedLink('/healthcare-portal')}
                    className="inline-flex items-center px-1 pt-1 text-gray-900"
                  >
                    <LayoutDashboard className="h-5 w-5 mr-1" />
                    Dashboard
                  </button>
                )}
                <button
                  onClick={() => handleProtectedLink('/marketplace')}
                  className="inline-flex items-center px-1 pt-1 text-gray-900"
                >
                  <ShoppingBag className="h-5 w-5 mr-1" />
                  Marketplace
                </button>
                <button
                  onClick={() => handleProtectedLink('/support')}
                  className="inline-flex items-center px-1 pt-1 text-gray-900"
                >
                  <HeadsetIcon className="h-5 w-5 mr-1" />
                  Support
                </button>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <LanguageSelector />
              
              {user ? (
                <div className="flex items-center space-x-4">
                  <button
                    onClick={() => setIsMessageCenterOpen(true)}
                    className="text-gray-900 hover:text-gray-700 relative"
                  >
                    <MessageSquare className="h-6 w-6" />
                    {unreadMessages > 0 && (
                      <span className="absolute -top-1 -right-1 bg-green-600 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                        {unreadMessages}
                      </span>
                    )}
                  </button>
                  <button
                    onClick={() => setIsNotificationCenterOpen(true)}
                    className="text-gray-900 hover:text-gray-700 relative"
                  >
                    <Bell className="h-6 w-6" />
                    {unreadNotifications > 0 && (
                      <span className="absolute -top-1 -right-1 bg-green-600 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                        {unreadNotifications}
                      </span>
                    )}
                  </button>
                  <Link to="/account" className="text-gray-900 hover:text-gray-700">
                    <UserCircle className="h-6 w-6" />
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="text-gray-900 hover:text-gray-700"
                  >
                    <LogOut className="h-6 w-6" />
                  </button>
                </div>
              ) : (
                <div className="flex space-x-4">
                  <Link
                    to="/login"
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/register"
                    className="inline-flex items-center px-4 py-2 border border-green-600 text-sm font-medium rounded-md text-green-600 hover:bg-green-50"
                  >
                    Register
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-white mt-12">
        <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div>
              <h3 className="text-sm font-semibold text-gray-900 tracking-wider uppercase">Company</h3>
              <ul className="mt-4 space-y-4">
                <li><Link to="/about" className="text-base text-gray-500 hover:text-gray-900">About</Link></li>
                <li><Link to="/contact" className="text-base text-gray-500 hover:text-gray-900">Contact</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gray-900 tracking-wider uppercase">Support</h3>
              <ul className="mt-4 space-y-4">
                <li><Link to="/faq" className="text-base text-gray-500 hover:text-gray-900">FAQ</Link></li>
                <li><Link to="/help" className="text-base text-gray-500 hover:text-gray-900">Help Center</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gray-900 tracking-wider uppercase">Legal</h3>
              <ul className="mt-4 space-y-4">
                <li><Link to="/terms#privacy" className="text-base text-gray-500 hover:text-gray-900">Privacy</Link></li>
                <li><Link to="/terms#terms" className="text-base text-gray-500 hover:text-gray-900">Terms</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gray-900 tracking-wider uppercase">Connect</h3>
              <ul className="mt-4 space-y-4">
                <li><a href="#" className="text-base text-gray-500 hover:text-gray-900">Twitter</a></li>
                <li><a href="#" className="text-base text-gray-500 hover:text-gray-900">Facebook</a></li>
              </ul>
            </div>
          </div>
          <div className="mt-8 border-t border-gray-200 pt-8">
            <p className="text-base text-gray-400 text-center">&copy; 2025 MedicsHelp Technologies. All rights reserved.</p>
          </div>
        </div>
      </footer>

      <NotificationCenter
        isOpen={isNotificationCenterOpen}
        onClose={() => setIsNotificationCenterOpen(false)}
      />
      <MessageCenter
        isOpen={isMessageCenterOpen}
        onClose={() => setIsMessageCenterOpen(false)}
      />
    </div>
  );
};