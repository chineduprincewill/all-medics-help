import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { supabase } from '../lib/supabase';
import { CustomerAccountForm } from '../components/account/CustomerAccountForm';
import { HealthcareAccountForm } from '../components/account/HealthcareAccountForm';
import { RegulatorAccountForm } from '../components/account/RegulatorAccountForm';
import { ProfileCompletionNotification } from '../components/ProfileCompletionNotification';
import { ArrowLeft, AlertTriangle } from 'lucide-react';

const Account = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuthStore();
  const [userRole, setUserRole] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [showCompletionNotification, setShowCompletionNotification] = useState(false);
  const [profileData, setProfileData] = useState<any>(null);

  // Set when the user was redirected here by MinorGuardLayout
  const minorRestricted = (location.state as any)?.minorRestricted === true;

  useEffect(() => {
    if (user) {
      fetchUserProfile();
    }
  }, [user]);

  const fetchUserProfile = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('role, profile_completion_percentage, profile_completion_dont_show, profile_completion_reminder_dismissed_at')
        .eq('id', user?.id)
        .single();

      if (error) throw error;

      setUserRole(data.role);
      setProfileData(data);

      // Check if we should show completion notification
      const completionPercentage = data.profile_completion_percentage || 0;
      const shouldShow = completionPercentage < 80 &&
                        !data.profile_completion_dont_show &&
                        (!data.profile_completion_reminder_dismissed_at ||
                         new Date(data.profile_completion_reminder_dismissed_at) < new Date(Date.now() - 24 * 60 * 60 * 1000));

      setShowCompletionNotification(shouldShow);
    } catch (error) {
      console.error('Error fetching user profile:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-green-500"></div>
        </div>
      </div>
    );
  }

  const renderAccountForm = () => {
    switch (userRole) {
      case 'customer':
        return <CustomerAccountForm />;
      case 'healthcare':
        return <HealthcareAccountForm />;
      case 'regulator':
        return <RegulatorAccountForm />;
      default:
        return (
          <div className="text-center py-12">
            <p className="text-gray-500">Unknown user role</p>
          </div>
        );
    }
  };

  const getDashboardPath = () => {
    switch (userRole) {
      case 'customer':
        return '/personal-account';
      case 'healthcare':
        return '/healthcare-portal';
      case 'regulator':
        return '/regulatory-portal';
      default:
        return '/';
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <button
          onClick={() => navigate(getDashboardPath())}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-4 transition-colors"
        >
          <ArrowLeft className="h-5 w-5 mr-2" />
          Back to Dashboard
        </button>
        <h1 className="text-3xl font-bold text-gray-900">Account Settings</h1>
        <p className="text-gray-600 mt-2">Manage your profile and account preferences</p>
      </div>

      {/* Minor restriction notice — shown when redirected by MinorGuardLayout */}
      {minorRestricted && (
        <div className="mb-6 bg-amber-50 border border-amber-300 rounded-xl p-5 flex items-start gap-4">
          <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center flex-shrink-0">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
          </div>
          <div>
            <h3 className="font-semibold text-amber-900">Platform Access Restricted</h3>
            <p className="text-sm text-amber-800 mt-1">
              Your profile indicates you are under 18 years old. Access to most platform
              features is restricted until your minor status is declared.
            </p>
            <p className="text-sm text-amber-700 mt-2">
              Please go to the <strong>Profile</strong> tab and either:
            </p>
            <ul className="text-sm text-amber-700 mt-1 list-disc list-inside space-y-0.5">
              <li>Confirm you are an <strong>emancipated minor</strong> or a <strong>mature minor</strong>, or</li>
              <li>Provide your <strong>caregiver's / legal guardian's details</strong> and accept the declaration.</li>
            </ul>
          </div>
        </div>
      )}

      {renderAccountForm()}

      <ProfileCompletionNotification
        isVisible={showCompletionNotification}
        onClose={() => setShowCompletionNotification(false)}
      />
    </div>
  );
};

export default Account;