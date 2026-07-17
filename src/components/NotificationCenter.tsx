import React from 'react';
import { Bell, Check, Trash2, MessageSquare, Calendar, Info, Users, Stethoscope } from 'lucide-react';
import { Shield } from 'lucide-react';
import { useNotificationStore } from '../store/notificationStore';
import { formatDistanceToNow } from 'date-fns';

interface NotificationCenterProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  isOpen,
  onClose,
}) => {
  const {
    notifications,
    markAsRead,
    markAllAsRead,
    clearNotifications,
    unreadCount,
  } = useNotificationStore();

  if (!isOpen) return null;

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'appointment':
        return <Calendar className="h-5 w-5 text-blue-500" />;
      case 'message':
        return <MessageSquare className="h-5 w-5 text-green-500" />;
      case 'hmo_verification':
        return <Shield className="h-5 w-5 text-purple-500" />;
      case 'forum':
        return <Users className="h-5 w-5 text-teal-500" />;
      case 'clinical_workflow':
        return <Stethoscope className="h-5 w-5 text-orange-500" />;
      default:
        return <Info className="h-5 w-5 text-gray-500" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div className="absolute inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={onClose} />
      
      <div className="fixed inset-y-0 right-0 flex max-w-full">
        <div className="w-screen max-w-md">
          <div className="flex h-full flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between px-4 py-6 sm:px-6">
              <div className="flex items-center">
                <Bell className="h-6 w-6 text-gray-900" />
                <h2 className="ml-3 text-lg font-medium text-gray-900">Notifications</h2>
                {unreadCount > 0 && (
                  <span className="ml-2 rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800">
                    {unreadCount} new
                  </span>
                )}
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={markAllAsRead}
                  className="p-2 text-gray-400 hover:text-gray-500"
                >
                  <Check className="h-5 w-5" />
                </button>
                <button
                  onClick={clearNotifications}
                  className="p-2 text-gray-400 hover:text-gray-500"
                >
                  <Trash2 className="h-5 w-5" />
                </button>
                <button
                  onClick={onClose}
                  className="p-2 text-gray-400 hover:text-gray-500"
                >
                  <span className="sr-only">Close panel</span>
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
              {notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-gray-500">
                  <Bell className="h-12 w-12 mb-4" />
                  <p>No notifications</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {notifications.map((notification) => (
                    <div
                      key={notification.id}
                      className={`relative rounded-lg border p-4 ${
                        notification.read ? 'bg-white' : 'bg-green-50'
                      }`}
                    >
                      <div className="flex items-start">
                        <div className="flex-shrink-0">
                          {getNotificationIcon(notification.type)}
                        </div>
                        <div className="ml-3 flex-1">
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-gray-900">
                              {notification.title}
                            </p>
                            <button
                              onClick={() => markAsRead(notification.id)}
                              className={`ml-2 ${
                                notification.read
                                  ? 'invisible'
                                  : 'text-green-600 hover:text-green-700'
                              }`}
                            >
                              <Check className="h-4 w-4" />
                            </button>
                          </div>
                          <p className="mt-1 text-sm text-gray-500">
                            {notification.message}
                          </p>
                          <p className="mt-2 text-xs text-gray-400">
                            {formatDistanceToNow(new Date(notification.createdAt), {
                              addSuffix: true,
                            })}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};