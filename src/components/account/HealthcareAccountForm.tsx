import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { toast } from 'sonner';
import { User, Shield, Award, MapPin, Phone, Lock, Save, FileText, Zap } from 'lucide-react';
import { LocationSelector } from './LocationSelector';
import { LocationPicker } from './LocationPicker';
import { PhoneNumberManager } from './PhoneNumberManager';
import { PasswordChangeSection } from './PasswordChangeSection';
import IdentityVerificationSection from './IdentityVerificationSection';
import { AccreditationManager } from './AccreditationManager';
import { VerificationStatusPanel } from './VerificationStatusPanel';
import { AvatarUpload } from './AvatarUpload';

type TabType = 'profile' | 'professional' | 'contact' | 'security';

interface HealthcareProfile {
  id: string;
  full_name: string;
  gender: string;
  specialization_id: string;
  sub_specialty: string[];
  name_tags: string[];
  licensing_authority_id: string;
  registration_date: string;
  registration_number: string;
  license_number: string;
  license_expiration_date: string;
  license_image_url: string;
  entity_type: string;
  street_address: string;
  continent_id: string;
  country_id: string;
  state_id: string;
  region_id: string;
  city_id: string;
  district_id: string;
  latitude: number;
  longitude: number;
  website: string;
  professional_email: string;
  account_status: string;
  verification_status: string;
  last_login: string;
  profile_completion_percentage: number;
  is_sos_available: boolean;
  avatar_url: string | null;
}

interface Specialization {
  id: string;
  name: string;
  category: string;
}

interface LicensingAuthority {
  id: string;
  name: string;
  country: string;
}

export const HealthcareAccountForm: React.FC = () => {
  const { user } = useAuthStore();
  const [profile, setProfile] = useState<HealthcareProfile | null>(null);
  const [specializations, setSpecializations] = useState<Specialization[]>([]);
  const [licensingAuthorities, setLicensingAuthorities] = useState<LicensingAuthority[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('profile');
  const [newTag, setNewTag] = useState('');
  const [newSubSpecialty, setNewSubSpecialty] = useState('');

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  useEffect(() => {
    if (profile && profile.country_id && profile.specialization_id) {
      fetchFilteredLicensingAuthorities(profile.country_id, profile.specialization_id);
    }
  }, [profile?.country_id, profile?.specialization_id]);

  const fetchData = async () => {
    try {
      const [profileRes, specializationsRes] = await Promise.all([
        supabase.from('profiles').select(`
          id, full_name, gender, specialization_id, sub_specialty, name_tags,
          licensing_authority_id, registration_date, registration_number,
          license_number, license_expiration_date, license_image_url, entity_type,
          street_address, continent_id, country_id, state_id, region_id, city_id, district_id,
          latitude, longitude, website, professional_email, account_status, verification_status,
          last_login, profile_completion_percentage, is_sos_available, avatar_url
        `).eq('id', user?.id).single(),
        supabase.from('specializations').select('*').order('name')
      ]);

      if (profileRes.error) throw profileRes.error;
      if (specializationsRes.error) throw specializationsRes.error;

      setProfile(profileRes.data);
      setSpecializations(specializationsRes.data || []);

      // Fetch licensing authorities filtered by country and specialization
      if (profileRes.data.country_id && profileRes.data.specialization_id) {
        await fetchFilteredLicensingAuthorities(profileRes.data.country_id, profileRes.data.specialization_id);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load profile data');
    } finally {
      setLoading(false);
    }
  };

  const fetchFilteredLicensingAuthorities = async (countryId: string, specializationId: string) => {
    try {
      const { data, error } = await supabase
        .from('licensing_authorities')
        .select('*')
        .eq('is_verified', true)
        .eq('country_id', countryId)
        .eq('specialization_id', specializationId)
        .order('name');

      if (error) throw error;
      setLicensingAuthorities(data || []);
    } catch (error) {
      console.error('Error fetching licensing authorities:', error);
      setLicensingAuthorities([]);
    }
  };

  const handleSave = async () => {
    if (!profile) return;

    try {
      setSaving(true);

      const selectedSpecialization = specializations.find(s => s.id === profile.specialization_id);

      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: profile.full_name,
          gender: profile.gender,
          specialization_id: profile.specialization_id,
          specialization: selectedSpecialization?.name ?? null,
          sub_specialty: profile.sub_specialty,
          name_tags: profile.name_tags,
          licensing_authority_id: profile.licensing_authority_id,
          registration_date: profile.registration_date,
          registration_number: profile.registration_number,
          license_number: profile.license_number,
          license_expiration_date: profile.license_expiration_date,
          license_image_url: profile.license_image_url,
          entity_type: profile.entity_type,
          street_address: profile.street_address,
          continent_id: profile.continent_id,
          country_id: profile.country_id,
          state_id: profile.state_id,
          region_id: profile.region_id,
          city_id: profile.city_id,
          district_id: profile.district_id,
          latitude: profile.latitude,
          longitude: profile.longitude,
          website: profile.website,
          professional_email: profile.professional_email,
          is_sos_available: profile.is_sos_available,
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

  const addNameTag = () => {
    if (newTag.trim() && profile) {
      const updatedTags = [...(profile.name_tags || []), newTag.trim()];
      setProfile({ ...profile, name_tags: updatedTags });
      setNewTag('');
    }
  };

  const removeNameTag = (index: number) => {
    if (profile) {
      const updatedTags = profile.name_tags.filter((_, i) => i !== index);
      setProfile({ ...profile, name_tags: updatedTags });
    }
  };

  const addSubSpecialty = () => {
    if (newSubSpecialty.trim() && profile) {
      const updatedSubSpecialties = [...(profile.sub_specialty || []), newSubSpecialty.trim()];
      setProfile({ ...profile, sub_specialty: updatedSubSpecialties });
      setNewSubSpecialty('');
    }
  };

  const removeSubSpecialty = (index: number) => {
    if (profile) {
      const updatedSubSpecialties = (profile.sub_specialty || []).filter((_, i) => i !== index);
      setProfile({ ...profile, sub_specialty: updatedSubSpecialties });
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
    { id: 'professional', label: 'Professional', icon: Award },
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
      case 'professional':
        return renderProfessionalTab();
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
              {profile.full_name || user?.email || '—'}
            </h3>
            <p className="text-xs text-gray-400 mt-1">Click the photo to upload your passport photograph or institution logo</p>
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
                value="Healthcare Provider"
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
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
              <input
                type="text"
                value={profile.full_name || ''}
                onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Entity Type *</label>
              <div className="flex space-x-4">
                <label className="flex items-center">
                  <input
                    type="radio"
                    value="individual"
                    checked={profile.entity_type === 'individual'}
                    onChange={(e) => setProfile({ ...profile, entity_type: e.target.value })}
                    className="mr-2"
                  />
                  Individual
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    value="institution"
                    checked={profile.entity_type === 'institution'}
                    onChange={(e) => setProfile({ ...profile, entity_type: e.target.value })}
                    className="mr-2"
                  />
                  Institution
                </label>
              </div>
            </div>
            {profile.entity_type === 'individual' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Sex</label>
                <select
                  value={profile.gender || ''}
                  onChange={(e) => setProfile({ ...profile, gender: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500"
                >
                  <option value="">Select Sex</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>
            )}
          </div>
        </div>

        {/* SOS Availability */}
        <div className="border border-red-200 rounded-lg p-6 bg-red-50">
          <h3 className="text-lg font-semibold mb-2 flex items-center text-red-700">
            <Zap className="h-5 w-5 mr-2" />
            SOS Emergency Availability
          </h3>
          <p className="text-sm text-red-600 mb-4">
            When enabled, you will appear in SOS emergency provider searches for patients needing urgent care.
          </p>
          <label className="flex items-center gap-3 cursor-pointer">
            <div className="relative">
              <input
                type="checkbox"
                className="sr-only"
                checked={profile.is_sos_available ?? false}
                onChange={(e) => setProfile({ ...profile, is_sos_available: e.target.checked })}
              />
              <div className={`w-12 h-6 rounded-full transition-colors ${profile.is_sos_available ? 'bg-red-600' : 'bg-gray-300'}`} />
              <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${profile.is_sos_available ? 'translate-x-6' : ''}`} />
            </div>
            <span className="text-sm font-medium text-gray-800">
              {profile.is_sos_available ? 'Available for SOS emergencies' : 'Not available for SOS'}
            </span>
          </label>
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

  function renderProfessionalTab() {
    if (!profile) return null;

    return (
      <div className="space-y-6">
        {/* Specialization */}
        <div className="border border-gray-200 rounded-lg p-6 bg-gray-50">
          <h3 className="text-lg font-semibold mb-4 flex items-center">
            <Award className="h-5 w-5 mr-2 text-green-600" />
            Specialization
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Specialization *</label>
              <select
                value={profile.specialization_id || ''}
                onChange={(e) => setProfile({ ...profile, specialization_id: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500"
                required
              >
                <option value="">Select Specialization</option>
                {specializations.map((spec) => (
                  <option key={spec.id} value={spec.id}>
                    {spec.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">Sub-Specialty Tags</label>
              <div className="space-y-3">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Add sub-specialty tag..."
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500"
                    value={newSubSpecialty}
                    onChange={(e) => setNewSubSpecialty(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addSubSpecialty();
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={addSubSpecialty}
                    className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                  >
                    Add Tag
                  </button>
                </div>

                {profile.sub_specialty && profile.sub_specialty.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {profile.sub_specialty.map((tag, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-green-100 text-green-800 border border-green-200"
                      >
                        {tag}
                        <button
                          type="button"
                          onClick={() => removeSubSpecialty(index)}
                          className="ml-2 text-green-600 hover:text-green-700 font-bold"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Licensing Information */}
        <div className="border border-gray-200 rounded-lg p-6 bg-gray-50">
          <h3 className="text-lg font-semibold mb-4 flex items-center">
            <FileText className="h-5 w-5 mr-2 text-green-600" />
            Licensing Information
          </h3>

          {profile.country_id && profile.specialization_id && licensingAuthorities.length === 0 && (
            <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-sm text-yellow-800">
                No licensing authorities found for your selected country and specialization.
                Licensing authorities are added when regulatory bodies are verified by our admin team.
              </p>
            </div>
          )}

          {(!profile.country_id || !profile.specialization_id) && (
            <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-800">
                Please select your country (in Contact tab) and specialization first to see available licensing authorities.
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Licensing Authority *</label>
              <select
                value={profile.licensing_authority_id || ''}
                onChange={(e) => setProfile({ ...profile, licensing_authority_id: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500"
                required
                disabled={!profile.country_id || !profile.specialization_id || licensingAuthorities.length === 0}
              >
                <option value="">
                  {!profile.country_id || !profile.specialization_id
                    ? 'Select country and specialization first'
                    : licensingAuthorities.length === 0
                    ? 'No authorities available'
                    : 'Select Authority'}
                </option>
                {licensingAuthorities.map((auth) => (
                  <option key={auth.id} value={auth.id}>
                    {auth.name} ({auth.country})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">License Number *</label>
              <input
                type="text"
                value={profile.license_number || ''}
                onChange={(e) => setProfile({ ...profile, license_number: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Registration Number</label>
              <input
                type="text"
                value={profile.registration_number || ''}
                onChange={(e) => setProfile({ ...profile, registration_number: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">License Expiration Date *</label>
              <input
                type="date"
                value={profile.license_expiration_date || ''}
                onChange={(e) => setProfile({ ...profile, license_expiration_date: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500"
                required
              />
            </div>
          </div>
        </div>

        {/* Accreditations - Only for institutions */}
        {profile.entity_type === 'institution' && (
          <AccreditationManager profileId={profile.id} />
        )}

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
              <label className="block text-sm font-medium text-gray-700 mb-1">Professional Email</label>
              <input
                type="email"
                value={profile.professional_email || ''}
                onChange={(e) => setProfile({ ...profile, professional_email: e.target.value })}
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

        {/* Location Picker - Required for institutions */}
        <LocationPicker
          latitude={profile.latitude}
          longitude={profile.longitude}
          onLocationChange={handleLocationChange}
          required={profile.entity_type === 'institution'}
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

    return (
      <div className="space-y-6">
        {/* Verification Status Panel */}
        <VerificationStatusPanel
          profileCompletionPercentage={profile.profile_completion_percentage}
          currentVerificationStatus={profile.verification_status}
        />

        {/* Identity Verification - Only for individuals */}
        {profile.entity_type !== 'institution' && (
          <IdentityVerificationSection
            userId={profile.id}
            currentVerificationStatus={profile.verification_status || 'pending'}
          />
        )}

        {/* Password Change */}
        <PasswordChangeSection />
      </div>
    );
  }
};
