import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { toast } from 'sonner';
import { User, Shield, Building, MapPin, Phone, Lock, Save, CheckCircle, Info } from 'lucide-react';
import { LocationSelector } from './LocationSelector';
import { LocationPicker } from './LocationPicker';
import { PhoneNumberManager } from './PhoneNumberManager';
import { PasswordChangeSection } from './PasswordChangeSection';
import { AvatarUpload } from './AvatarUpload';

type TabType = 'profile' | 'organization' | 'contact' | 'security';

interface RegulatorProfile {
  id: string;
  first_name: string;
  acronym: string;
  establishment_act_title: string;
  establishment_act_pdf_url: string;
  specialization_id: string;
  provider_categories: string[];
  street_address: string;
  continent_id: string;
  country_id: string;
  state_id: string;
  region_id: string;
  city_id: string;
  district_id: string;
  latitude: number | null;
  longitude: number | null;
  website: string;
  official_email: string;
  account_status: string;
  verification_status: string;
  last_login: string;
  profile_completion_percentage: number;
  avatar_url: string | null;
}

interface Specialization {
  id: string;
  name: string;
  category: string;
}

export const RegulatorAccountForm: React.FC = () => {
  const { user } = useAuthStore();
  const [profile, setProfile] = useState<RegulatorProfile | null>(null);
  const [specializations, setSpecializations] = useState<Specialization[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('profile');

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  const fetchData = async () => {
    try {
      const [profileRes, specializationsRes] = await Promise.all([
        supabase.from('profiles').select(`
          id, first_name, acronym, establishment_act_title, establishment_act_pdf_url,
          specialization_id, provider_categories, street_address,
          continent_id, country_id, state_id, region_id, city_id, district_id,
          latitude, longitude, website, official_email, account_status, verification_status,
          last_login, profile_completion_percentage, avatar_url
        `).eq('id', user?.id).single(),
        supabase.from('specializations').select('*').order('name')
      ]);

      if (profileRes.error) throw profileRes.error;
      if (specializationsRes.error) throw specializationsRes.error;

      setProfile(profileRes.data);
      setSpecializations(specializationsRes.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load profile data');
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
          acronym: profile.acronym,
          establishment_act_title: profile.establishment_act_title,
          establishment_act_pdf_url: profile.establishment_act_pdf_url,
          specialization_id: profile.specialization_id,
          provider_categories: profile.provider_categories,
          street_address: profile.street_address,
          continent_id: profile.continent_id || null,
          country_id: profile.country_id || null,
          state_id: profile.state_id || null,
          region_id: profile.region_id || null,
          city_id: profile.city_id || null,
          district_id: profile.district_id || null,
          latitude: profile.latitude || null,
          longitude: profile.longitude || null,
          website: profile.website,
          official_email: profile.official_email,
          updated_at: new Date().toISOString()
        })
        .eq('id', user?.id);

      if (error) throw error;
      toast.success('Profile updated successfully');
      fetchData();
    } catch (error) {
      console.error('Error updating profile:', error);
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleLocationChange = async (lat: number, lng: number) => {
    if (!profile) return;

    setProfile({ ...profile, latitude: lat, longitude: lng });

    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          latitude: lat,
          longitude: lng,
          updated_at: new Date().toISOString()
        })
        .eq('id', user?.id);

      if (error) throw error;
      fetchData();
    } catch (error) {
      console.error('Error saving location:', error);
      toast.error('Failed to save location');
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
    { id: 'organization', label: 'Organization', icon: Building },
    { id: 'contact', label: 'Contact', icon: Phone },
    { id: 'security', label: 'Security', icon: Lock },
  ];

  return (
    <div className="max-w-6xl mx-auto">
      {/* Profile Completion */}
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
    </div>
  );

  function renderTabContent() {
    switch (activeTab) {
      case 'profile':
        return renderProfileTab();
      case 'organization':
        return renderOrganizationTab();
      case 'contact':
        return renderContactTab();
      case 'security':
        return renderSecurityTab();
      default:
        return null;
    }
  }

  function renderProfileTab() {
    if (!profile) return null;

    return (
      <div className="space-y-6">
        {/* Avatar */}
        <div className="flex items-center gap-6 p-5 bg-gray-50 border border-gray-200 rounded-lg">
          <AvatarUpload
            avatarUrl={profile.avatar_url ?? null}
            onUpload={(url) => setProfile({ ...profile, avatar_url: url })}
          />
          <div>
            <h3 className="text-base font-semibold text-gray-800">
              {profile.first_name || user?.email || '—'}
            </h3>
            <p className="text-xs text-gray-400 mt-1">Click the photo to upload your institution logo</p>
          </div>
        </div>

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
                value="Regulator"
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
                }`}></div>
                <span className="capitalize">{profile.account_status}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Basic Information */}
        <div className="border border-gray-200 rounded-lg p-6 bg-gray-50">
          <h3 className="text-lg font-semibold mb-4 flex items-center">
            <User className="h-5 w-5 mr-2 text-green-600" />
            Basic Information
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Organization Name *</label>
              <input
                type="text"
                value={profile.first_name || ''}
                onChange={(e) => setProfile({ ...profile, first_name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Acronym</label>
              <input
                type="text"
                value={profile.acronym || ''}
                onChange={(e) => setProfile({ ...profile, acronym: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500"
                placeholder="e.g., FDA, WHO"
              />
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

  function renderOrganizationTab() {
    if (!profile) return null;

    return (
      <div className="space-y-6">
        {/* Establishment Information */}
        <div className="border border-gray-200 rounded-lg p-6 bg-gray-50">
          <h3 className="text-lg font-semibold mb-4 flex items-center">
            <Building className="h-5 w-5 mr-2 text-green-600" />
            Establishment Information
          </h3>
          <div className="grid grid-cols-1 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Establishment Act Title</label>
              <input
                type="text"
                value={profile.establishment_act_title || ''}
                onChange={(e) => setProfile({ ...profile, establishment_act_title: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500"
                placeholder="e.g., Healthcare Regulation Act 2020"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Establishment Act PDF URL</label>
              <input
                type="url"
                value={profile.establishment_act_pdf_url || ''}
                onChange={(e) => setProfile({ ...profile, establishment_act_pdf_url: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500"
                placeholder="https://example.com/act.pdf"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Regulatory Specialization</label>
              <select
                value={profile.specialization_id || ''}
                onChange={(e) => setProfile({ ...profile, specialization_id: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500"
              >
                <option value="">Select Specialization</option>
                {specializations.map((spec) => (
                  <option key={spec.id} value={spec.id}>
                    {spec.name}
                  </option>
                ))}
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
        {/* Contact Information */}
        <div className="border border-gray-200 rounded-lg p-6 bg-gray-50">
          <h3 className="text-lg font-semibold mb-4 flex items-center">
            <MapPin className="h-5 w-5 mr-2 text-green-600" />
            Contact Information
          </h3>
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-1">Street Address</label>
            <input
              type="text"
              value={profile.street_address || ''}
              onChange={(e) => setProfile({ ...profile, street_address: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500"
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Official Email</label>
              <input
                type="email"
                value={profile.official_email || ''}
                onChange={(e) => setProfile({ ...profile, official_email: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Website</label>
              <input
                type="url"
                value={profile.website || ''}
                onChange={(e) => setProfile({ ...profile, website: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500"
              />
            </div>
          </div>
        </div>

        {/* Location Picker */}
        <LocationPicker
          latitude={profile.latitude}
          longitude={profile.longitude}
          onLocationChange={handleLocationChange}
          required={true}
        />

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

    const isVerified = profile.verification_status === 'verified';
    const completionPercentage = profile.profile_completion_percentage || 0;

    return (
      <div className="space-y-6">
        {/* Verification Status */}
        <div className="border border-gray-200 rounded-lg bg-gray-50">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center">
              <Shield className="h-6 w-6 text-blue-600 mr-3" />
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Account Verification</h3>
                <p className="text-sm text-gray-600">Your account requires admin review for verification</p>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-4">
            {/* Current Status */}
            <div className={`p-4 rounded-lg border ${
              isVerified
                ? 'bg-green-100 border-green-200'
                : 'bg-yellow-100 border-yellow-200'
            }`}>
              <div className="flex items-center">
                {isVerified ? (
                  <CheckCircle className="h-5 w-5 text-green-500 mr-3" />
                ) : (
                  <Info className="h-5 w-5 text-yellow-600 mr-3" />
                )}
                <div>
                  <p className="text-sm font-medium">
                    {isVerified ? 'Verified' : 'Pending Verification'}
                  </p>
                  <p className="text-xs mt-1">
                    {isVerified
                      ? 'Your account has been verified and is fully active.'
                      : completionPercentage >= 100
                      ? 'Your profile is complete. Waiting for admin review and approval.'
                      : `Complete your profile to 100% for admin review. Currently at ${completionPercentage}%.`
                    }
                  </p>
                </div>
              </div>
            </div>

            {/* Information Box */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start space-x-3">
                <Info className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-blue-900">
                  <p className="font-medium mb-2">How Regulator Verification Works:</p>
                  <ul className="list-disc list-inside space-y-1 ml-2">
                    <li>Complete all required fields in Profile, Organization, and Contact tabs</li>
                    <li>Ensure at least one verified phone number is added</li>
                    <li>When your profile reaches 100% completion, admins will be notified</li>
                    <li>An administrator will review your profile for accuracy and completeness</li>
                    <li>Once approved, your account gains full access</li>
                    <li>No token or manual document upload required</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Progress Indicator */}
            {!isVerified && (
              <div className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">Profile Completion</span>
                  <span className="text-sm font-semibold text-gray-900">{completionPercentage}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-green-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${completionPercentage}%` }}
                  ></div>
                </div>
                <p className="text-xs text-gray-600 mt-2">
                  {completionPercentage < 100
                    ? `${100 - completionPercentage}% remaining until admin review`
                    : 'Profile complete! Admins have been notified to review your profile.'
                  }
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Password Change */}
        <PasswordChangeSection />
      </div>
    );
  }
};
