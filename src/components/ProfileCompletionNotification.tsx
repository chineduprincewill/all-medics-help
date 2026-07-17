import React, { useState, useEffect } from 'react';
import { X, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import { useNavigate } from 'react-router-dom';

interface ProfileCompletionNotificationProps {
  isVisible: boolean;
  onClose: () => void;
}

export const ProfileCompletionNotification: React.FC<ProfileCompletionNotificationProps> = ({
  isVisible,
  onClose
}) => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [completionPercentage, setCompletionPercentage] = useState(0);

  useEffect(() => {
    if (user && isVisible) {
      fetchCompletionPercentage();
    }
  }, [user, isVisible]);

  const fetchCompletionPercentage = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('profile_completion_percentage')
        .eq('id', user?.id)
        .single();

      if (error) throw error;
      
      setCompletionPercentage(data.profile_completion_percentage || 0);
    } catch (error) {
      console.error('Error fetching completion percentage:', error);
    }
  };

  const handleCompleteNow = () => {
    navigate('/account');
    onClose();
  };

  const handleRemindLater = async () => {
    try {
      await supabase
        .from('profiles')
        .update({
          profile_completion_reminder_dismissed_at: new Date().toISOString()
        })
        .eq('id', user?.id);
      
      onClose();
    } catch (error) {
      console.error('Error updating reminder:', error);
      onClose();
    }
  };

  const handleDontShowAgain = async () => {
    try {
      await supabase
        .from('profiles')
        .update({
          profile_completion_dont_show: true
        })
        .eq('id', user?.id);
      
      onClose();
    } catch (error) {
      console.error('Error updating preference:', error);
      onClose();
    }
  };

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center">
              <AlertCircle className="h-6 w-6 text-orange-500 mr-2" />
              <h3 className="text-lg font-semibold text-gray-900">
                Complete Your Profile
              </h3>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-500"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mb-6">
            <p className="text-gray-600 mb-4">
              Your profile is {completionPercentage}% complete. Completing your profile helps us provide better services and improves your experience.
            </p>
            
            <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
              <div
                className="bg-green-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${completionPercentage}%` }}
              ></div>
            </div>
            <p className="text-sm text-gray-500">
              {completionPercentage < 50 ? 'Just getting started' : 
               completionPercentage < 80 ? 'Making good progress' : 
               'Almost there!'}
            </p>
          </div>

          <div className="space-y-3">
            <button
              onClick={handleCompleteNow}
              className="w-full flex items-center justify-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Complete Now
            </button>
            
            <button
              onClick={handleRemindLater}
              className="w-full flex items-center justify-center px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <Clock className="h-4 w-4 mr-2" />
              Remind Me Later
            </button>
            
            <button
              onClick={handleDontShowAgain}
              className="w-full text-center text-sm text-gray-500 hover:text-gray-700 transition-colors"
            >
              Don't Show Again
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};