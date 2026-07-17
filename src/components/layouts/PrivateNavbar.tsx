import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { Heart, ShoppingBag, Headset as HeadsetIcon, CircleUser as UserCircle, LogOut, Bell, MessageSquare, LayoutDashboard, Apple, Activity, Users } from 'lucide-react';
import { NotificationCenter } from '../NotificationCenter';
import { MessageCenter } from '../MessageCenter';
import { useNotificationStore } from '../../store/notificationStore';
import { useMessageStore } from '../../store/messageStore';

export const PrivateNavbar: React.FC = () => {
  const { user, clearUser } = useAuthStore();
  const navigate = useNavigate();
  const [isNotificationCenterOpen, setIsNotificationCenterOpen] = useState(false);
  const [isMessageCenterOpen, setIsMessageCenterOpen] = useState(false);
  const { unreadCount: unreadNotifications, addNotification } = useNotificationStore();
  const { conversations } = useMessageStore();
  const unreadMessages = conversations.reduce((sum, conv) => sum + conv.unread_count, 0);

  // Subscribe to user_notifications table — database triggers handle all routing
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const seenIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!user) return;

    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }

    const channel = supabase
      .channel(`user_notifs_${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'user_notifications',
          filter: `user_id=eq.${user.id}`,
        },
        (payload: any) => {
          const row = payload.new;
          if (!row || seenIdsRef.current.has(row.id)) return;
          seenIdsRef.current.add(row.id);
          addNotification({
            title: row.title,
            message: row.message,
            type: row.type as any,
          });
        }
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [user?.id]);

  const handleLogout = async () => {
    try {
      clearUser();
      const { error } = await supabase.auth.signOut();
      if (error) throw error;

      toast.success('Successfully signed out');
      navigate('/');
    } catch (error) {
      console.error('Logout error:', error);
      toast.error('Failed to sign out');
    }
  };

  const isHealthcareProvider = user?.user_metadata?.role === 'healthcare';
  const isCustomer = user?.user_metadata?.role === 'customer';

  return (
    <nav className="bg-white shadow-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex justify-between h-16">
          <div className="flex">
            <Link to="/" className="flex items-center">
              <Heart className="h-8 w-8 text-green-600" />
              <span className="ml-2 text-xl font-bold text-gray-900">MedicsHelp</span>
            </Link>
            
            <div className="hidden sm:ml-6 sm:flex sm:space-x-8">
              {isCustomer && (
                <Link
                  to="/personal-account"
                  className="inline-flex items-center px-1 pt-1 text-gray-900"
                >
                  <LayoutDashboard className="h-5 w-5 mr-1" />
                  Dashboard
                </Link>
              )}
              {isHealthcareProvider && (
                <Link
                  to="/healthcare-portal"
                  className="inline-flex items-center px-1 pt-1 text-gray-900"
                >
                  <LayoutDashboard className="h-5 w-5 mr-1" />
                  Dashboard
                </Link>
              )}
              <Link
                to="/marketplace"
                className="inline-flex items-center px-1 pt-1 text-gray-900"
              >
                <ShoppingBag className="h-5 w-5 mr-1" />
                Marketplace
              </Link>
              {isCustomer && (
                <Link
                  to="/food-monitoring"
                  className="inline-flex items-center px-1 pt-1 text-gray-900"
                >
                  <Apple className="h-5 w-5 mr-1" />
                  Nutrition
                </Link>
              )}
              {isCustomer && (
                <Link
                  to="/self-care"
                  className="inline-flex items-center px-1 pt-1 text-gray-900"
                >
                  <Activity className="h-5 w-5 mr-1" />
                  Self-Care
                </Link>
              )}
              <Link
                to="/support-forum"
                className="inline-flex items-center px-1 pt-1 text-gray-900"
              >
                <Users className="h-5 w-5 mr-1" />
                Forums
              </Link>
              <Link
                to="/support"
                className="inline-flex items-center px-1 pt-1 text-gray-900"
              >
                <HeadsetIcon className="h-5 w-5 mr-1" />
                Support
              </Link>
            </div>
          </div>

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
        </div>
      </div>

      <NotificationCenter
        isOpen={isNotificationCenterOpen}
        onClose={() => setIsNotificationCenterOpen(false)}
      />
      <MessageCenter
        isOpen={isMessageCenterOpen}
        onClose={() => setIsMessageCenterOpen(false)}
      />
    </nav>
  );
};