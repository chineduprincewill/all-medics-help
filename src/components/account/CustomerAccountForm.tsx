import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { toast } from 'sonner';
import { Calendar, MapPin, Phone, Save, User, Shield, CreditCard, Heart, Lock, ShieldCheck, ShieldOff, Clock, AlertTriangle, CheckCircle } from 'lucide-react';
import { LocationSelector } from './LocationSelector';
import { PhoneNumberManager } from './PhoneNumberManager';
import { EmergencyContactManager } from './EmergencyContactManager';
import { HMOSubscriptionManager } from './HMOSubscriptionManager';
import { PasswordChangeSection } from './PasswordChangeSection';
import { BillingInformationSection } from './BillingInformationSection';
import IdentityVerificationSection from './IdentityVerificationSection';
import { AvatarUpload } from './AvatarUpload';
import { MinorStatusModal } from './MinorStatusModal';

type TabType = 'profile' | 'contact' | 'security' | 'medical' | 'billing';

interface CustomerProfile {
  id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: string;
  street_address: string;
  continent_id: string;
  country_id: string;
  state_id: string;
  region_id: string;
  city_id: string;
  district_id: string;
  latitude: number;
  longitude: number;
  account_status: string;
  verification_status: string;
  last_login: string;
  billing_information: any;
  profile_completion_percentage: number;
  avatar_url: string | null;
  minor_status: string | null;
  caregiver_name: string | null;
  caregiver_relationship: string | null;
  caregiver_phone: string | null;
  caregiver_email: string | null;
  caregiver_declaration_accepted: boolean;
  caregiver_declaration_date: string | null;
}

function calculateAge(dob: string): number {
  const today = new Date();
  const birth = new Date(dob);
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
}

const MINOR_STATUS_LABELS: Record<string, string> = {
  emancipated: 'Emancipated Minor',
  mature: 'Mature Minor',
  caregiver_declaration: 'Caregiver / Guardian Declaration',
};

export const CustomerAccountForm: React.FC = () => {
  const { user } = useAuthStore();
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('profile');
  const [showMinorModal, setShowMinorModal] = useState(false);

  useEffect(() => {
    if (user) {
      fetchProfile();
    }
  }, [user]);

  const fetchProfile = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select(`
          id,
          first_name,
          last_name,
          date_of_birth,
          gender,
          street_address,
          continent_id,
          country_id,
          state_id,
          region_id,
          city_id,
          district_id,
          latitude,
          longitude,
          account_status,
          verification_status,
          last_login,
          billing_information,
          profile_completion_percentage,
          avatar_url,
          minor_status,
          caregiver_name,
          caregiver_relationship,
          caregiver_phone,
          caregiver_email,
          caregiver_declaration_accepted,
          caregiver_declaration_date
        `)
        .eq('id', user?.id)
        .single();

      if (error) throw error;
      setProfile(data);
    } catch (error) {
      console.error('Error fetching profile:', error);
      toast.error('Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!profile) return;

    try {
      setSaving(true);
      const { error } = await supabase
        .from('profiles')
        .update({
          first_name: profile.first_name,
          last_name: profile.last_name,
          date_of_birth: profile.date_of_birth,
          gender: profile.gender,
          street_address: profile.street_address,
          continent_id: profile.continent_id,
          country_id: profile.country_id,
          state_id: profile.state_id,
          region_id: profile.region_id,
          city_id: profile.city_id,
          district_id: profile.district_id,
          latitude: profile.latitude,
          longitude: profile.longitude,
          billing_information: profile.billing_information,
          updated_at: new Date().toISOString()
        })
        .eq('id', user?.id);

      if (error) throw error;
      toast.success('Profile updated successfully');
      fetchProfile(); // Refresh to get updated completion percentage
    } catch (error) {
      console.error('Error updating profile:', error);
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const formatUserId = (id: string) => {
    return `USR-${btoa(id).slice(0, 8).toUpperCase()}`;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-green-500"></div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Profile not found</p>
      </div>
    );
  }

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'contact', label: 'Contact', icon: Phone },
    { id: 'security', label: 'Security', icon: Lock },
    { id: 'medical', label: 'Medical', icon: Heart },
    { id: 'billing', label: 'Billing', icon: CreditCard },
  ];

  return (
    <div className="max-w-6xl mx-auto">
      {/* Profile Completion Progress */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Profile Completion</h3>
          <span className="text-sm text-gray-500">
            {profile.profile_completion_percentage || 0}% Complete
          </span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-green-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${profile.profile_completion_percentage || 0}%` }}
          ></div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow">
        <div className="border-b border-gray-200">
          <nav className="flex -mb-px overflow-x-auto">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as TabType)}
                  className={`
                    flex items-center px-6 py-4 text-sm font-medium border-b-2 transition-colors whitespace-nowrap
                    ${isActive
                      ? 'border-green-600 text-green-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }
                  `}
                >
                  <Icon className="h-5 w-5 mr-2" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="p-6">{renderTabContent()}</div>
      </div>

      {/* Minor Status Modal */}
      {profile && (
        <MinorStatusModal
          isOpen={showMinorModal}
          onClose={() => setShowMinorModal(false)}
          onStatusSet={(status) => {
            setProfile({ ...profile, minor_status: status });
            setShowMinorModal(false);
          }}
          age={profile.date_of_birth ? calculateAge(profile.date_of_birth) : 0}
          userName={profile.first_name ? `${profile.first_name} ${profile.last_name || ''}`.trim() : undefined}
        />
      )}
    </div>
  );

  function renderTabContent() {
    switch (activeTab) {
      case 'profile':
        return renderProfileTab();
      case 'contact':
        return renderContactTab();
      case 'security':
        return renderSecurityTab();
      case 'medical':
        return renderMedicalTab();
      case 'billing':
        return renderBillingTab();
      default:
        return null;
    }
  }

  function renderProfileTab() {
    if (!profile) return null;

    const age = profile.date_of_birth ? calculateAge(profile.date_of_birth) : null;
    const isMinor = age !== null && age < 18;
    const hasMinorStatus = !!profile.minor_status;

    const handleDobChange = (value: string) => {
      setProfile({ ...profile, date_of_birth: value });
      if (!value) return;
      const newAge = calculateAge(value);
      if (newAge < 18 && !profile.minor_status) {
        setShowMinorModal(true);
      }
    };

    return (
      <div className="space-y-6">
        {/* Avatar */}
        <div className="border border-gray-200 rounded-lg p-6 bg-gray-50 flex flex-col sm:flex-row items-center gap-6">
          <AvatarUpload
            avatarUrl={profile.avatar_url ?? null}
            onUpload={(url) => setProfile({ ...profile, avatar_url: url })}
          />
          <div>
            <h3 className="text-base font-semibold text-gray-800">
              {[profile.first_name, profile.last_name].filter(Boolean).join(' ') || user?.user_metadata?.full_name || user?.email || '—'}
            </h3>
            <p className="text-xs text-gray-400 mt-1">
              Click the photo to upload your passport photograph
            </p>
          </div>
        </div>

        {/* Minor status banner (shown when under 18) */}
        {isMinor && (
          <div className={`border rounded-xl px-5 py-4 flex items-start gap-3 ${
            hasMinorStatus
              ? 'border-green-200 bg-green-50'
              : 'border-amber-300 bg-amber-50'
          }`}>
            {hasMinorStatus ? (
              <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            )}
            <div className="flex-1">
              {hasMinorStatus ? (
                <>
                  <p className="text-sm font-semibold text-green-800">
                    Minor Status: {MINOR_STATUS_LABELS[profile.minor_status!] ?? profile.minor_status}
                  </p>
                  {profile.minor_status === 'caregiver_declaration' && profile.caregiver_name && (
                    <p className="text-xs text-green-700 mt-0.5">
                      Caregiver: {profile.caregiver_name}
                      {profile.caregiver_relationship ? ` (${profile.caregiver_relationship})` : ''}
                      {profile.caregiver_declaration_date
                        ? ` · Declared ${new Date(profile.caregiver_declaration_date).toLocaleDateString()}`
                        : ''}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowMinorModal(true)}
                    className="mt-2 text-xs text-green-700 underline hover:text-green-900"
                  >
                    Update minor status
                  </button>
                </>
              ) : (
                <>
                  <p className="text-sm font-semibold text-amber-800">
                    Minor Authorization Required
                  </p>
                  <p className="text-xs text-amber-700 mt-0.5">
                    Your profile indicates you are {age} years old. You must set your minor
                    status to access other parts of the platform.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowMinorModal(true)}
                    className="mt-2 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-lg transition-colors"
                  >
                    Set Minor Status
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* Account Information */}
        <div className="border border-gray-200 rounded-lg p-6 bg-gray-50">
          <h3 className="text-lg font-semibold mb-4 flex items-center">
            <Shield className="h-5 w-5 mr-2 text-green-600" />
            Account Information
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">User ID</label>
              <input
                type="text"
                value={formatUserId(profile.id)}
                readOnly
                className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
              <input
                type="text"
                value="Customer"
                readOnly
                className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                value={user?.email || ''}
                readOnly
                className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Account Status</label>
              <div className="flex items-center">
                <div className={`w-3 h-3 rounded-full mr-2 ${
                  profile.account_status === 'active' ? 'bg-green-500' : 'bg-red-500'
                }`} />
                <span className="capitalize">{profile.account_status}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Personal Information */}
        <div className="border border-gray-200 rounded-lg p-6 bg-gray-50">
          <h3 className="text-lg font-semibold mb-4 flex items-center">
            <User className="h-5 w-5 mr-2 text-green-600" />
            Personal Information
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">First Name *</label>
              <input
                type="text"
                value={profile.first_name || ''}
                onChange={(e) => setProfile({ ...profile, first_name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Last Name *</label>
              <input
                type="text"
                value={profile.last_name || ''}
                onChange={(e) => setProfile({ ...profile, last_name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                <Calendar className="h-4 w-4 inline mr-1" />
                Date of Birth *
              </label>
              <input
                type="date"
                value={profile.date_of_birth || ''}
                onChange={(e) => handleDobChange(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
                required
              />
              {age !== null && (
                <p className="text-xs text-gray-400 mt-1">Age: {age}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Sex *</label>
              <select
                value={profile.gender || ''}
                onChange={(e) => setProfile({ ...profile, gender: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
                required
              >
                <option value="">Select Sex</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end pt-4">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
          >
            <Save className="h-5 w-5 mr-2" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    );
  }

  function renderContactTab() {
    if (!profile) return null;

    return (
      <div className="space-y-6">
        {/* Address Information */}
        <div className="border border-gray-200 rounded-lg p-6 bg-gray-50">
          <h3 className="text-lg font-semibold mb-4 flex items-center">
            <MapPin className="h-5 w-5 mr-2 text-green-600" />
            Address Information
          </h3>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Street Address
          </label>
          <input
            type="text"
            value={profile.street_address || ''}
            onChange={(e) => setProfile({ ...profile, street_address: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
            placeholder="Enter street address"
          />
        </div>

        <LocationSelector
          selectedLocation={{
            continent_id: profile.continent_id,
            country_id: profile.country_id,
            state_id: profile.state_id,
            region_id: profile.region_id,
            city_id: profile.city_id,
            district_id: profile.district_id
          }}
          onLocationChange={(location) => setProfile({ ...profile, ...location })}
        />

        {/* Geolocation */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Latitude
            </label>
            <input
              type="number"
              step="0.000001"
              value={profile.latitude || ''}
              onChange={(e) => setProfile({ ...profile, latitude: parseFloat(e.target.value) })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
              placeholder="e.g., 6.5244"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Longitude
            </label>
            <input
              type="number"
              step="0.000001"
              value={profile.longitude || ''}
              onChange={(e) => setProfile({ ...profile, longitude: parseFloat(e.target.value) })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
              placeholder="e.g., 3.3792"
            />
          </div>
        </div>
        </div>

        {/* Phone Numbers */}
        <PhoneNumberManager profileId={profile.id} />

        {/* Save Button */}
        <div className="flex justify-end pt-4">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
          >
            <Save className="h-5 w-5 mr-2" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    );
  }

  function renderSecurityTab() {
    if (!profile) return null;

    return (
      <div className="space-y-6">
        {/* Identity Verification */}
        <IdentityVerificationSection
          userId={profile.id}
          currentVerificationStatus={profile.verification_status || 'pending'}
        />

        {/* Password Change Section */}
        <PasswordChangeSection />

        {/* Health Record PIN */}
        <HealthRecordPinSection />

        {/* Admin Access Consent */}
        <AdminAccessConsentSection />
      </div>
    );
  }

  function renderMedicalTab() {
    if (!profile) return null;

    return (
      <div className="space-y-6">
        {/* Emergency Contacts */}
        <EmergencyContactManager profileId={profile.id} />

        {/* HMO Subscriptions */}
        <HMOSubscriptionManager profileId={profile.id} />
      </div>
    );
  }

  function renderBillingTab() {
    if (!profile) return null;

    return (
      <div className="space-y-6">
        {/* Billing Information */}
        <BillingInformationSection
          profileId={profile.id}
          billingInfo={profile.billing_information}
          onUpdate={(billingInfo) => setProfile({ ...profile, billing_information: billingInfo })}
        />

        {/* Save Button */}
        <div className="flex justify-end pt-4">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
          >
            <Save className="h-5 w-5 mr-2" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    );
  }
};

// ─── Health Record PIN Section ────────────────────────────────────────────────

function HealthRecordPinSection() {
  const { user } = useAuthStore();
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [saving, setSaving] = useState(false);
  const [show, setShow] = useState(false);

  const save = async () => {
    if (pin.length !== 4 || !/^\d{4}$/.test(pin)) {
      toast.error('PIN must be exactly 4 digits');
      return;
    }
    if (pin !== confirmPin) {
      toast.error('PINs do not match');
      return;
    }
    setSaving(true);
    try {
      const { error } = await supabase.rpc('update_health_record_pin', { new_pin: pin });
      if (error) throw error;
      toast.success('Health record PIN updated');
      setPin('');
      setConfirmPin('');
    } catch {
      toast.error('Failed to update PIN');
    } finally {
      setSaving(false);
    }
  };

  if (!user) return null;

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center">
          <Lock className="w-5 h-5 text-amber-600" />
        </div>
        <div>
          <h3 className="font-semibold text-gray-900">Health Record PIN</h3>
          <p className="text-sm text-gray-500">Your healthcare provider will ask for this PIN to access your locked health records</p>
        </div>
      </div>
      <div className="bg-amber-50 border border-amber-100 rounded-lg px-4 py-3 mb-5 text-sm text-amber-700">
        The default PIN is <strong className="font-mono">0000</strong>. Set a custom 4-digit PIN for added privacy. Share it with your provider only when needed.
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-sm">
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1.5">New PIN</label>
          <div className="relative">
            <input type={show ? 'text' : 'password'} maxLength={4} value={pin}
              onChange={e => setPin(e.target.value.replace(/\D/g, ''))}
              placeholder="0000"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-center text-xl font-mono tracking-[0.5em] focus:outline-none focus:ring-2 focus:ring-amber-400 bg-gray-50" />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1.5">Confirm PIN</label>
          <input type={show ? 'text' : 'password'} maxLength={4} value={confirmPin}
            onChange={e => setConfirmPin(e.target.value.replace(/\D/g, ''))}
            placeholder="0000"
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-center text-xl font-mono tracking-[0.5em] focus:outline-none focus:ring-2 focus:ring-amber-400 bg-gray-50" />
        </div>
      </div>
      <div className="flex items-center gap-4 mt-4">
        <button onClick={() => setShow(s => !s)} className="text-xs text-gray-500 hover:text-gray-700 underline">
          {show ? 'Hide' : 'Show'} digits
        </button>
        <button onClick={save} disabled={saving || pin.length !== 4 || confirmPin.length !== 4}
          className="px-5 py-2 bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2">
          <Lock className="w-4 h-4" />
          {saving ? 'Saving…' : 'Update PIN'}
        </button>
      </div>
    </div>
  );
}

// ─── Admin Access Consent Section ────────────────────────────────────────────

interface ConsentHistoryEntry {
  id: string;
  previous_status: string;
  new_status: string;
  changed_at: string;
}

function AdminAccessConsentSection() {
  const { user } = useAuthStore();
  const [consent, setConsent] = useState<'accepted' | 'declined' | null>(null);
  const [history, setHistory] = useState<ConsentHistoryEntry[]>([]);
  const [saving, setSaving] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);

  useEffect(() => {
    if (!user) return;
    // Load current consent
    supabase
      .from('profiles')
      .select('admin_access_consent')
      .eq('id', user.id)
      .single()
      .then(({ data }) => {
        if (data) setConsent((data.admin_access_consent as 'accepted' | 'declined') || 'accepted');
      });

    // Load history
    supabase
      .from('admin_access_consent_history')
      .select('*')
      .eq('user_id', user.id)
      .order('changed_at', { ascending: false })
      .then(({ data }) => {
        setHistory(data || []);
        setLoadingHistory(false);
      });
  }, [user]);

  const updateConsent = async (newStatus: 'accepted' | 'declined') => {
    if (newStatus === consent) return;
    setSaving(true);
    try {
      const { error } = await supabase.rpc('update_admin_access_consent', { p_new_status: newStatus });
      if (error) throw error;
      // Refresh history
      const { data: histData } = await supabase
        .from('admin_access_consent_history')
        .select('*')
        .eq('user_id', user!.id)
        .order('changed_at', { ascending: false });
      setHistory(histData || []);
      setConsent(newStatus);
      toast.success(newStatus === 'declined'
        ? 'Admin access consent declined — providers must use your PIN to access records'
        : 'Admin access consent accepted — admin can grant provider access to your records');
    } catch {
      toast.error('Failed to update consent');
    } finally {
      setSaving(false);
    }
  };

  if (consent === null) return null;

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${consent === 'accepted' ? 'bg-blue-100' : 'bg-red-100'}`}>
          {consent === 'accepted'
            ? <ShieldCheck className="w-5 h-5 text-blue-600" />
            : <ShieldOff className="w-5 h-5 text-red-600" />}
        </div>
        <div>
          <h3 className="font-semibold text-gray-900">Admin Access Consent</h3>
          <p className="text-sm text-gray-500">Control whether admin can grant healthcare providers access to your records</p>
        </div>
      </div>

      {/* Current status */}
      <div className={`rounded-lg px-4 py-3 mb-5 text-sm ${consent === 'accepted' ? 'bg-blue-50 border border-blue-100 text-blue-700' : 'bg-red-50 border border-red-100 text-red-700'}`}>
        {consent === 'accepted' ? (
          <span><strong>Accepted:</strong> Admin may grant a verified healthcare provider temporary access to your records when a valid clinical reason is submitted.</span>
        ) : (
          <span><strong>Declined:</strong> Admin cannot grant any provider access to your records. Only you can unlock them with your PIN.</span>
        )}
      </div>

      {/* Toggle buttons */}
      <div className="flex gap-3 mb-6">
        <button
          onClick={() => updateConsent('accepted')}
          disabled={saving || consent === 'accepted'}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${consent === 'accepted' ? 'bg-blue-600 text-white cursor-default' : 'border border-blue-300 text-blue-700 hover:bg-blue-50'} disabled:opacity-60`}
        >
          <ShieldCheck className="w-4 h-4" />
          {consent === 'accepted' ? 'Currently Accepted' : 'Reset to Accepted'}
        </button>
        <button
          onClick={() => updateConsent('declined')}
          disabled={saving || consent === 'declined'}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${consent === 'declined' ? 'bg-red-600 text-white cursor-default' : 'border border-red-300 text-red-700 hover:bg-red-50'} disabled:opacity-60`}
        >
          <ShieldOff className="w-4 h-4" />
          {consent === 'declined' ? 'Currently Declined' : 'Decline'}
        </button>
      </div>

      {/* History */}
      <div>
        <h4 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
          <Clock className="w-4 h-4 text-gray-400" />
          Consent History
        </h4>
        {loadingHistory ? (
          <p className="text-xs text-gray-400">Loading history…</p>
        ) : history.length === 0 ? (
          <p className="text-xs text-gray-400 italic">No changes recorded yet. Default consent is Accepted.</p>
        ) : (
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {history.map(entry => (
              <div key={entry.id} className="flex items-center justify-between text-xs border border-gray-100 rounded-lg px-3 py-2 bg-gray-50">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded-full font-medium ${entry.previous_status === 'accepted' ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700'}`}>
                    {entry.previous_status}
                  </span>
                  <span className="text-gray-400">→</span>
                  <span className={`px-2 py-0.5 rounded-full font-medium ${entry.new_status === 'accepted' ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700'}`}>
                    {entry.new_status}
                  </span>
                </div>
                <span className="text-gray-400 ml-4 flex-shrink-0">
                  {new Date(entry.changed_at).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}