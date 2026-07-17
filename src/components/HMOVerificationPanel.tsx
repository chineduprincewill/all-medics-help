import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { toast } from 'sonner';
import { Shield, Check, X, Clock, Search, Filter, User, Calendar, FileText } from 'lucide-react';
import { format } from 'date-fns';

interface HMOVerificationRequest {
  id: string;
  customer_id: string;
  customer_name: string;
  enrollee_number: string;
  coverage_expiration_date: string;
  subscription_status: string;
  created_at: string;
  updated_at: string;
}

interface HMOVerificationPanelProps {
  providerId: string;
}

export const HMOVerificationPanel: React.FC<HMOVerificationPanelProps> = ({ providerId }) => {
  const [requests, setRequests] = useState<HMOVerificationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  useEffect(() => {
    fetchVerificationRequests();
  }, [providerId]);

  const fetchVerificationRequests = async () => {
    try {
      setLoading(true);
      
      // Check if providerId is valid before making the query
      if (!providerId || providerId.trim() === '') {
        setLoading(false);
        return;
      }
      
      const { data, error } = await supabase
        .from('hmo_subscriptions')
        .select(`
          id,
          customer_id,
          enrollee_number,
          coverage_expiration_date,
          subscription_status,
          created_at,
          updated_at,
          profiles!hmo_subscriptions_customer_id_fkey (
            id,
            first_name,
            last_name,
            full_name
          )
        `)
        .eq('provider_id', providerId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const formattedRequests = data.map(request => ({
        ...request,
        customer_name: (() => {
          const profile = request.profiles;
          if (!profile) return 'Unknown Customer';
          
          // Try to construct name from first_name and last_name
          if (profile.first_name || profile.last_name) {
            return `${profile.first_name || ''} ${profile.last_name || ''}`.trim();
          }
          
          // Fall back to full_name
          if (profile.full_name) {
            return profile.full_name;
          }
          
          // Last resort - use customer ID
          return `Customer ${profile.id.slice(0, 8)}`;
        })()
      }));
      setRequests(formattedRequests);
    } catch (error) {
      console.error('Error fetching verification requests:', error);
      toast.error('Failed to load verification requests');
    } finally {
      setLoading(false);
    }
  };

  const handleVerification = async (subscriptionId: string, status: 'verified' | 'rejected') => {
    try {
      const { error } = await supabase
        .from('hmo_subscriptions')
        .update({
          subscription_status: status === 'rejected' ? 'disclaimed' : 'verified',
          verified_at: new Date().toISOString(),
          verified_by: providerId
        })
        .eq('id', subscriptionId);

      if (error) throw error;

      await fetchVerificationRequests();
      toast.success(`Subscription ${status === 'rejected' ? 'disclaimed' : 'confirmed'} successfully`);
    } catch (error) {
      console.error('Error updating verification status:', error);
      toast.error('Failed to update verification status');
    }
  };

  const filteredRequests = requests.filter(request => {
    const matchesSearch = 
      request.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.enrollee_number.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || request.subscription_status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'verified':
        return <Check className="h-4 w-4 text-green-600" />;
      case 'pending_verification':
        return <Clock className="h-4 w-4 text-yellow-600" />;
      case 'disclaimed':
        return <X className="h-4 w-4 text-red-600" />;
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
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-green-500"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-gray-900 flex items-center">
            <Shield className="h-6 w-6 mr-2 text-green-600" />
            HMO Verification Requests
          </h2>
          <div className="text-sm text-gray-500">
            {requests.filter(r => r.subscription_status === 'pending_verification').length} pending
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="Search by customer name or enrollee number..."
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-green-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <Search className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
          </div>

          <select
            className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Status</option>
            <option value="pending_verification">Pending</option>
            <option value="verified">Verified</option>
            <option value="disclaimed">Disclaimed</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        {filteredRequests.length === 0 ? (
          <div className="text-center py-12">
            <Shield className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">No verification requests found</p>
          </div>
        ) : (
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Customer
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Enrollee Number
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Coverage Expiration
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Submitted
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredRequests.map((request) => (
                <tr key={request.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <User className="h-5 w-5 text-gray-400 mr-2" />
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {request.customer_name}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <FileText className="h-4 w-4 text-gray-400 mr-2" />
                      <span className="text-sm text-gray-900">{request.enrollee_number}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <Calendar className="h-4 w-4 text-gray-400 mr-2" />
                      <span className="text-sm text-gray-900">
                        {format(new Date(request.coverage_expiration_date), 'MMM d, yyyy')}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(request.subscription_status)}`}>
                      {getStatusIcon(request.subscription_status)}
                      <span className="ml-1 capitalize">
                        {request.subscription_status.replace('_', ' ')}
                      </span>
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {format(new Date(request.created_at), 'MMM d, yyyy')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    {request.subscription_status === 'pending_verification' && (
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => handleVerification(request.id, 'verified')}
                          className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded text-white bg-green-600 hover:bg-green-700"
                        >
                          <Check className="h-3 w-3 mr-1" />
                          Confirm
                        </button>
                        <button
                          onClick={() => handleVerification(request.id, 'rejected')}
                          className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded text-white bg-red-600 hover:bg-red-700"
                        >
                          <X className="h-3 w-3 mr-1" />
                          Disclaim
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};