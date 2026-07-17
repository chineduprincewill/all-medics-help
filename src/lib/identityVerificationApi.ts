import { supabase } from './supabase';

export interface IdentityVerificationRequest {
  id: string;
  user_id: string;
  verification_token: string;
  token_type: string;
  status: 'pending' | 'verifying' | 'verified' | 'rejected' | 'failed';
  verification_result?: any;
  verified_by_admin_id?: string;
  submitted_at: string;
  verified_at?: string;
  notes?: string;
  retry_count: number;
  last_error?: string;
  created_at: string;
  updated_at: string;
}

export interface VerificationStatistics {
  total_requests: number;
  pending: number;
  verifying: number;
  verified: number;
  rejected: number;
  failed: number;
  avg_processing_time_hours: number;
  requests_today: number;
}

export const IdentityVerificationAPI = {
  async submitVerificationRequest(
    userId: string,
    verificationToken: string,
    tokenType: string = 'national_id'
  ): Promise<string> {
    const { data, error } = await supabase.rpc('submit_identity_verification', {
      p_user_id: userId,
      p_verification_token: verificationToken,
      p_token_type: tokenType,
    });

    if (error) {
      console.error('Error submitting verification request:', error);
      throw new Error(error.message || 'Failed to submit verification request');
    }

    return data;
  },

  async getUserVerificationRequests(userId: string): Promise<IdentityVerificationRequest[]> {
    const { data, error } = await supabase
      .from('identity_verification_requests')
      .select('*')
      .eq('user_id', userId)
      .order('submitted_at', { ascending: false });

    if (error) {
      console.error('Error fetching verification requests:', error);
      throw new Error(error.message || 'Failed to fetch verification requests');
    }

    return data || [];
  },

  async getLatestVerificationRequest(userId: string): Promise<IdentityVerificationRequest | null> {
    const { data, error } = await supabase
      .from('identity_verification_requests')
      .select('*')
      .eq('user_id', userId)
      .order('submitted_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error('Error fetching latest verification request:', error);
      throw new Error(error.message || 'Failed to fetch verification request');
    }

    return data;
  },

  async getAllVerificationRequests(): Promise<any[]> {
    try {
      // Get admin session to pass admin_id
      const adminSession = localStorage.getItem('admin_session');
      let adminId = null;

      if (adminSession) {
        try {
          const session = JSON.parse(adminSession);
          adminId = session.admin_id;
        } catch (e) {
          console.error('Error parsing admin session:', e);
        }
      }

      const { data, error } = await supabase.rpc('admin_get_verification_requests', {
        p_admin_id: adminId,
        p_status: null,
        p_limit: 1000,
        p_offset: 0
      });

      if (error) {
        console.error('Error fetching all verification requests:', error);
        throw new Error(error.message || 'Failed to fetch verification requests');
      }

      // Transform the flat data structure to match the expected format
      return (data || []).map((row: any) => ({
        id: row.id,
        user_id: row.user_id,
        verification_token: row.verification_token,
        token_type: row.token_type,
        status: row.status,
        verification_result: row.verification_result,
        verified_by_admin_id: row.verified_by_admin_id,
        submitted_at: row.submitted_at,
        verified_at: row.verified_at,
        notes: row.notes,
        retry_count: row.retry_count,
        last_error: row.last_error,
        created_at: row.created_at,
        updated_at: row.updated_at,
        profiles: {
          full_name: row.user_full_name,
          first_name: row.user_first_name,
          last_name: row.user_last_name,
          role: row.user_role,
          professional_email: row.user_email
        }
      }));
    } catch (error) {
      console.error('Error in getAllVerificationRequests:', error);
      throw error;
    }
  },

  async getPendingVerificationRequests(): Promise<any[]> {
    try {
      // Get admin session to pass admin_id
      const adminSession = localStorage.getItem('admin_session');
      let adminId = null;

      if (adminSession) {
        try {
          const session = JSON.parse(adminSession);
          adminId = session.admin_id;
        } catch (e) {
          console.error('Error parsing admin session:', e);
        }
      }

      if (!adminId) {
        throw new Error('Admin session not found');
      }

      const { data, error } = await supabase.rpc('admin_get_pending_verification_requests', {
        p_admin_id: adminId
      });

      if (error) {
        console.error('Error fetching pending verification requests:', error);
        throw new Error(error.message || 'Failed to fetch pending requests');
      }

      // Transform the flat data structure to match the expected format
      return (data || []).map((row: any) => ({
        id: row.id,
        user_id: row.user_id,
        verification_token: row.verification_token,
        token_type: row.token_type,
        status: row.status,
        verification_result: row.verification_result,
        submitted_at: row.submitted_at,
        notes: row.notes,
        retry_count: row.retry_count,
        last_error: row.last_error,
        profiles: {
          full_name: row.user_full_name,
          first_name: row.user_first_name,
          last_name: row.user_last_name,
          role: row.user_role,
          professional_email: row.user_email
        }
      }));
    } catch (error) {
      console.error('Error in getPendingVerificationRequests:', error);
      throw error;
    }
  },

  async triggerVerification(requestId: string): Promise<void> {
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

    const response = await fetch(`${supabaseUrl}/functions/v1/verify-identity-token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${supabaseKey}`,
      },
      body: JSON.stringify({
        requestId,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to trigger verification');
    }

    const result = await response.json();

    if (!result.success) {
      throw new Error(result.error || 'Verification failed');
    }
  },

  async adminUpdateVerificationStatus(
    requestId: string,
    adminId: string,
    status: 'pending' | 'verifying' | 'verified' | 'rejected' | 'failed',
    verificationResult?: any,
    notes?: string
  ): Promise<boolean> {
    const { data, error } = await supabase.rpc('admin_update_verification_status', {
      p_request_id: requestId,
      p_admin_id: adminId,
      p_status: status,
      p_verification_result: verificationResult,
      p_notes: notes,
    });

    if (error) {
      console.error('Error updating verification status:', error);
      throw new Error(error.message || 'Failed to update verification status');
    }

    return data;
  },

  async getVerificationStatistics(): Promise<VerificationStatistics> {
    const { data, error } = await supabase.rpc('get_verification_statistics');

    if (error) {
      console.error('Error fetching verification statistics:', error);
      throw new Error(error.message || 'Failed to fetch statistics');
    }

    return data || {
      total_requests: 0,
      pending: 0,
      verifying: 0,
      verified: 0,
      rejected: 0,
      failed: 0,
      avg_processing_time_hours: 0,
      requests_today: 0,
    };
  },

  async deleteVerificationRequest(requestId: string): Promise<void> {
    const { error } = await supabase
      .from('identity_verification_requests')
      .delete()
      .eq('id', requestId);

    if (error) {
      console.error('Error deleting verification request:', error);
      throw new Error(error.message || 'Failed to delete verification request');
    }
  },
};
