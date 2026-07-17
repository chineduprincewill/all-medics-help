import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { Shield, Plus, Trash2, Edit, Check, X, Clock, AlertCircle } from 'lucide-react';

interface HMOSubscription {
  id: string;
  provider_id: string;
  provider_name: string;
  enrollee_number: string;
  coverage_expiration_date: string;
  subscription_status: 'pending_verification' | 'verified' | 'disclaimed' | 'expired';
  is_primary: boolean;
  verified_at: string | null;
  verified_by: string | null;
}

interface HMOProvider {
  id: string;
  full_name: string;
  professional_email: string;
  license_number: string;
}

interface HMOSubscriptionManagerProps {
  profileId: string;
}

export const HMOSubscriptionManager: React.FC<HMOSubscriptionManagerProps> = ({ profileId }) => {
  const [subscriptions, setSubscriptions] = useState<HMOSubscription[]>([]);
  const [providers, setProviders] = useState<HMOProvider[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState<string | null>(null);
  const [newSubscription, setNewSubscription] = useState({
    provider_id: '',
    enrollee_number: '',
    coverage_expiration_date: ''
  });

  useEffect(() => {
    fetchData();
  }, [profileId]);

  const fetchData = async () => {
    try {
      // Fetch existing subscriptions
      const { data: subscriptionsData, error: subscriptionsError } = await supabase
        .from('hmo_subscriptions')
        .select(`
          id,
          provider_id,
          enrollee_number,
          coverage_expiration_date,
          subscription_status,
          is_primary,
          verified_at,
          verified_by,
          profiles!hmo_subscriptions_provider_id_fkey (
            full_name
          )
        `)
        .eq('customer_id', profileId)
        .order('is_primary', { ascending: false });

      if (subscriptionsError) throw subscriptionsError;

      const formattedSubscriptions = subscriptionsData.map(sub => ({
        ...sub,
        provider_name: sub.profiles.full_name
      }));

      setSubscriptions(formattedSubscriptions);

      // First, get specialization IDs for health insurance
      const { data: specializationsData, error: specializationsError } = await supabase
        .from('specializations')
        .select('id')
        .ilike('name', '%insurance%');

      if (specializationsError) throw specializationsError;

      const specializationIds = specializationsData?.map(s => s.id) || [];

      // Then fetch healthcare providers with those specializations
      const { data: providersData, error: providersError } = await supabase
        .from('profiles')
        .select('id, full_name, professional_email, license_number')
        .eq('role', 'healthcare')
        .in('specialization_id', specializationIds)
        .eq('account_status', 'active') 
        .order('full_name');

      if (providersError) throw providersError;
      setProviders(providersData || []);
    } catch (error) {
      console.error('Error fetching HMO data:', error);
      toast.error('Failed to load HMO information');
    } finally {
      setLoading(false);
    }
  };

  const addSubscription = async () => {
    if (!newSubscription.provider_id || !newSubscription.enrollee_number.trim() || !newSubscription.coverage_expiration_date) {
      toast.error('All fields are required');
      return;
    }

    // Check if expiration date is in the future
    if (new Date(newSubscription.coverage_expiration_date) <= new Date()) {
      toast.error('Expiration date must be in the future');
      return;
    }

    try {
      const { error } = await supabase
        .from('hmo_subscriptions')
        .insert([{
          customer_id: profileId,
          provider_id: newSubscription.provider_id,
          enrollee_number: newSubscription.enrollee_number,
          coverage_expiration_date: newSubscription.coverage_expiration_date,
          is_primary: subscriptions.length === 0
        }]);

      if (error) throw error;
      
      setNewSubscription({
        provider_id: '',
        enrollee_number: '',
        coverage_expiration_date: ''
      });
      await fetchData();
      toast.success('HMO subscription added and verification request sent to provider');
    } catch (error) {
      console.error('Error adding HMO subscription:', error);
      toast.error('Failed to add HMO subscription');
    }
  };

  const removeSubscription = async (id: string) => {
    if (!window.confirm('Are you sure you want to remove this HMO subscription?')) return;

    try {
      const { error } = await supabase
        .from('hmo_subscriptions')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      await fetchData();
      toast.success('HMO subscription removed');
    } catch (error) {
      console.error('Error removing HMO subscription:', error);
      toast.error('Failed to remove HMO subscription');
    }
  };

  const setPrimary = async (id: string) => {
    try {
      // First, set all to non-primary
      await supabase
        .from('hmo_subscriptions')
        .update({ is_primary: false })
        .eq('customer_id', profileId);

      // Then set the selected one as primary
      const { error } = await supabase
        .from('hmo_subscriptions')
        .update({ is_primary: true })
        .eq('id', id);

      if (error) throw error;
      
      await fetchData();
      toast.success('Primary HMO subscription updated');
    } catch (error) {
      console.error('Error setting primary subscription:', error);
      toast.error('Failed to update primary subscription');
    }
  };

  const updateSubscription = async (id: string, updates: Partial<HMOSubscription>) => {
    try {
      const { error } = await supabase
        .from('hmo_subscriptions')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
      
      await fetchData();
      setIsEditing(null);
      toast.success('HMO subscription updated');
    } catch (error) {
      console.error('Error updating HMO subscription:', error);
      toast.error('Failed to update HMO subscription');
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'verified':
        return <Check className="h-4 w-4 text-green-600" />;
      case 'pending_verification':
        return <Clock className="h-4 w-4 text-yellow-600" />;
      case 'disclaimed':
        return <X className="h-4 w-4 text-red-600" />;
      case 'expired':
        return <AlertCircle className="h-4 w-4 text-gray-600" />;
      default:
        return <Clock className="h-4 w-4 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'verified':
        return 'bg-green-100 text-green-800';
      case 'pending_verification':
        return 'bg-yellow-100 text-yellow-800';
      case 'disclaimed':
        return 'bg-red-100 text-red-800';
      case 'expired':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="border border-gray-200 rounded-lg p-6 bg-gray-50">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-2">
            <div className="h-20 bg-gray-200 rounded"></div>
            <div className="h-20 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="border border-gray-200 rounded-lg p-6 bg-gray-50">
      <h3 className="text-lg font-semibold mb-6 flex items-center">
        <Shield className="h-5 w-5 mr-2 text-green-600" />
        HMO Subscriptions
      </h3>

      {/* Existing Subscriptions */}
      <div className="space-y-4 mb-6">
        {subscriptions.map((subscription) => (
          <div key={subscription.id} className="border rounded-lg p-4">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center space-x-2 mb-2">
                  <h4 className="font-medium">{subscription.provider_name}</h4>
                  {subscription.is_primary && (
                    <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                      Primary
                    </span>
                  )}
                  <span className={`text-xs px-2 py-1 rounded-full flex items-center ${getStatusColor(subscription.subscription_status)}`}>
                    {getStatusIcon(subscription.subscription_status)}
                    <span className="ml-1 capitalize">
                      {subscription.subscription_status.replace('_', ' ')}
                    </span>
                  </span>
                </div>
                
                {isEditing === subscription.id ? (
                  <EditSubscriptionForm
                    subscription={subscription}
                    providers={providers}
                    onSave={(updates) => updateSubscription(subscription.id, updates)}
                    onCancel={() => setIsEditing(null)}
                  />
                ) : (
                  <div className="text-sm text-gray-600 space-y-1">
                    <p><strong>Enrollee Number:</strong> {subscription.enrollee_number}</p>
                    <p><strong>Coverage Expiration:</strong> {new Date(subscription.coverage_expiration_date).toLocaleDateString()}</p>
                    {subscription.verified_at && (
                      <p><strong>Verified:</strong> {new Date(subscription.verified_at).toLocaleDateString()}</p>
                    )}
                  </div>
                )}
              </div>
              
              {isEditing !== subscription.id && (
                <div className="flex items-center space-x-2">
                  {!subscription.is_primary && subscription.subscription_status === 'verified' && (
                    <button
                      onClick={() => setPrimary(subscription.id)}
                      className="text-sm text-blue-600 hover:text-blue-700"
                    >
                      Set Primary
                    </button>
                  )}
                  <button
                    onClick={() => setIsEditing(subscription.id)}
                    className="text-blue-600 hover:text-blue-700"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => removeSubscription(subscription.id)}
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Add New Subscription */}
      <div className="border-t pt-4">
        <h4 className="text-sm font-medium text-gray-700 mb-3">Add HMO Subscription</h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              HMO Provider *
            </label>
            <select
              value={newSubscription.provider_id}
              onChange={(e) => setNewSubscription({ ...newSubscription, provider_id: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
            >
              <option value="">Select HMO Provider</option>
              {providers.map((provider) => (
                <option key={provider.id} value={provider.id}>
                  {provider.full_name} ({provider.license_number})
                </option>
              ))}
            </select>
            {providers.length === 0 && (
              <p className="text-xs text-gray-500 mt-1">
                No HMO providers available. Please contact support.
              </p>
            )}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Enrollee Number *
            </label>
            <input
              type="text"
              value={newSubscription.enrollee_number}
              onChange={(e) => setNewSubscription({ ...newSubscription, enrollee_number: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
              placeholder="Enter enrollee number"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Coverage Expiration Date *
            </label>
            <input
              type="date"
              value={newSubscription.coverage_expiration_date}
              onChange={(e) => setNewSubscription({ ...newSubscription, coverage_expiration_date: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
              min={new Date().toISOString().split('T')[0]}
            />
          </div>
        </div>
        
        <div className="mt-4">
          <button
            onClick={addSubscription}
            disabled={providers.length === 0}
            className="flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add HMO Subscription
          </button>
        </div>
      </div>

      {/* Information Note */}
      <div className="mt-6 p-4 bg-blue-50 rounded-lg">
        <div className="flex items-start">
          <Shield className="h-5 w-5 text-blue-600 mt-0.5 mr-2" />
          <div className="text-sm text-blue-800">
            <p className="font-medium mb-1">Verification Process</p>
            <p>
              When you add an HMO subscription, a verification request is automatically sent to the selected provider. 
              They will review and verify your subscription information. You'll be notified once the verification is complete.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

// Edit Subscription Form Component
interface EditSubscriptionFormProps {
  subscription: HMOSubscription;
  providers: HMOProvider[];
  onSave: (updates: Partial<HMOSubscription>) => void;
  onCancel: () => void;
}

const EditSubscriptionForm: React.FC<EditSubscriptionFormProps> = ({
  subscription,
  providers,
  onSave,
  onCancel
}) => {
  const [formData, setFormData] = useState({
    provider_id: subscription.provider_id,
    enrollee_number: subscription.enrollee_number,
    coverage_expiration_date: subscription.coverage_expiration_date
  });

  const handleSave = () => {
    if (!formData.provider_id || !formData.enrollee_number.trim() || !formData.coverage_expiration_date) {
      toast.error('All fields are required');
      return;
    }

    if (new Date(formData.coverage_expiration_date) <= new Date()) {
      toast.error('Expiration date must be in the future');
      return;
    }

    onSave({
      provider_id: formData.provider_id,
      enrollee_number: formData.enrollee_number,
      coverage_expiration_date: formData.coverage_expiration_date,
      subscription_status: 'pending_verification' // Reset to pending when edited
    });
  };

  return (
    <div className="space-y-3">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          HMO Provider
        </label>
        <select
          value={formData.provider_id}
          onChange={(e) => setFormData({ ...formData, provider_id: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
        >
          <option value="">Select HMO Provider</option>
          {providers.map((provider) => (
            <option key={provider.id} value={provider.id}>
              {provider.full_name} ({provider.license_number})
            </option>
          ))}
        </select>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Enrollee Number
          </label>
          <input
            type="text"
            value={formData.enrollee_number}
            onChange={(e) => setFormData({ ...formData, enrollee_number: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Coverage Expiration Date
          </label>
          <input
            type="date"
            value={formData.coverage_expiration_date}
            onChange={(e) => setFormData({ ...formData, coverage_expiration_date: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
            min={new Date().toISOString().split('T')[0]}
          />
        </div>
      </div>
      
      <div className="flex space-x-2">
        <button
          onClick={handleSave}
          className="flex items-center px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700"
        >
          <Check className="h-4 w-4 mr-1" />
          Save
        </button>
        <button
          onClick={onCancel}
          className="flex items-center px-3 py-1 bg-gray-600 text-white rounded text-sm hover:bg-gray-700"
        >
          <X className="h-4 w-4 mr-1" />
          Cancel
        </button>
      </div>
    </div>
  );
};