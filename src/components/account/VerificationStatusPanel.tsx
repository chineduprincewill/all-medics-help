import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Shield, CheckCircle, XCircle, Clock, AlertCircle, RefreshCw } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';

interface VerificationStatusPanelProps {
  profileCompletionPercentage: number;
  currentVerificationStatus: string;
}

interface VerificationData {
  request_id: string;
  status: string;
  submitted_at: string;
  reviewed_at: string;
  review_notes: string;
  regulator: {
    name: string;
    email: string;
  };
  licensing_authority: {
    name: string;
    country: string;
  };
  provider_verification_status: string;
}

export const VerificationStatusPanel: React.FC<VerificationStatusPanelProps> = ({
  profileCompletionPercentage,
  currentVerificationStatus
}) => {
  const [verificationData, setVerificationData] = useState<VerificationData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchVerificationStatus();
  }, []);

  const fetchVerificationStatus = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase.rpc('get_provider_verification_status');

      if (error) throw error;
      setVerificationData(data);
    } catch (error) {
      console.error('Error fetching verification status:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusInfo = () => {
    if (!verificationData) {
      return {
        icon: Clock,
        color: 'blue',
        title: 'Not Submitted',
        message: 'Complete your profile to submit for verification'
      };
    }

    const status = verificationData.status;

    switch (status) {
      case 'pending':
        return {
          icon: Clock,
          color: 'yellow',
          title: 'Pending Review',
          message: 'Your verification request is awaiting regulator review'
        };
      case 'under_review':
        return {
          icon: RefreshCw,
          color: 'blue',
          title: 'Under Review',
          message: 'Your verification request is currently being reviewed by the regulator'
        };
      case 'approved':
        return {
          icon: CheckCircle,
          color: 'green',
          title: 'Approved by Regulator',
          message: 'Your credentials have been verified by the regulator. Awaiting final admin approval.'
        };
      case 'rejected':
        return {
          icon: XCircle,
          color: 'red',
          title: 'Verification Rejected',
          message: 'Your verification request was rejected. Please review the notes below and update your information.'
        };
      case 'superseded':
        return {
          icon: RefreshCw,
          color: 'gray',
          title: 'Superseded',
          message: 'This request has been replaced with a new verification request'
        };
      default:
        return {
          icon: AlertCircle,
          color: 'gray',
          title: 'Not Submitted',
          message: 'Complete your profile to submit for verification'
        };
    }
  };

  const statusInfo = getStatusInfo();
  const StatusIcon = statusInfo.icon;

  if (loading) {
    return (
      <div className="border border-gray-200 rounded-lg bg-gray-50 p-6">
        <div className="flex justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-green-500"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="border border-gray-200 rounded-lg bg-gray-50">
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <Shield className="h-6 w-6 text-blue-600 mr-3" />
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Verification Status</h3>
              <p className="text-sm text-gray-600">Track your credential verification progress</p>
            </div>
          </div>
          <button
            onClick={fetchVerificationStatus}
            className="text-sm text-blue-600 hover:text-blue-700 flex items-center"
          >
            <RefreshCw className="h-4 w-4 mr-1" />
            Refresh
          </button>
        </div>
      </div>

      <div className="p-6 space-y-4">
        {/* Current Status */}
        <div className={`p-4 rounded-lg border ${
          statusInfo.color === 'green' ? 'bg-green-50 text-green-800 border-green-200' :
          statusInfo.color === 'red' ? 'bg-red-50 text-red-800 border-red-200' :
          statusInfo.color === 'yellow' ? 'bg-yellow-50 text-yellow-800 border-yellow-200' :
          statusInfo.color === 'blue' ? 'bg-blue-50 text-blue-800 border-blue-200' :
          'bg-gray-50 text-gray-800 border-gray-200'
        }`}>
          <div className="flex items-start">
            <StatusIcon className="h-5 w-5 mr-3 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-semibold mb-1">{statusInfo.title}</p>
              <p className="text-sm">{statusInfo.message}</p>
            </div>
          </div>
        </div>

        {/* Profile Status */}
        <div className={`p-4 rounded-lg border ${
          currentVerificationStatus === 'verified' ? 'bg-green-50 text-green-800 border-green-200' :
          currentVerificationStatus === 'regulator_verified' ? 'bg-blue-50 text-blue-800 border-blue-200' :
          'bg-gray-50 text-gray-800 border-gray-200'
        }`}>
          <div className="flex items-start">
            <Shield className="h-5 w-5 mr-3 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold mb-1">
                Profile Status: <span className="capitalize">{currentVerificationStatus.replace('_', ' ')}</span>
              </p>
              <p className="text-sm">
                Profile completion: {profileCompletionPercentage}%
              </p>
            </div>
          </div>
        </div>

        {/* Verification Details */}
        {verificationData && verificationData.status !== 'not_submitted' && (
          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <h4 className="text-sm font-semibold text-gray-900 mb-3">Verification Request Details</h4>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">Submitted:</span>
                  <p className="text-gray-900 font-medium">
                    {format(new Date(verificationData.submitted_at), 'MMM d, yyyy HH:mm')}
                  </p>
                </div>
                {verificationData.reviewed_at && (
                  <div>
                    <span className="text-gray-500">Reviewed:</span>
                    <p className="text-gray-900 font-medium">
                      {format(new Date(verificationData.reviewed_at), 'MMM d, yyyy HH:mm')}
                    </p>
                  </div>
                )}
              </div>

              <div className="text-sm">
                <span className="text-gray-500">Licensing Authority:</span>
                <p className="text-gray-900 font-medium">
                  {verificationData.licensing_authority.name} ({verificationData.licensing_authority.country})
                </p>
              </div>

              {verificationData.regulator?.name !== 'N/A' && (
                <div className="text-sm">
                  <span className="text-gray-500">Reviewed By:</span>
                  <p className="text-gray-900 font-medium">{verificationData.regulator.name}</p>
                </div>
              )}

              {/* Review Notes */}
              {verificationData.review_notes && (
                <div className={`mt-4 p-3 rounded-lg border ${
                  verificationData.status === 'rejected'
                    ? 'bg-red-50 border-red-200'
                    : 'bg-blue-50 border-blue-200'
                }`}>
                  <p className={`text-xs font-semibold mb-2 uppercase ${
                    verificationData.status === 'rejected' ? 'text-red-800' : 'text-blue-800'
                  }`}>
                    Review Notes:
                  </p>
                  <div className={`text-sm whitespace-pre-line ${
                    verificationData.status === 'rejected' ? 'text-red-900' : 'text-blue-900'
                  }`}>
                    {verificationData.review_notes.split('\n').map((line, idx) => {
                      // Style section headers (lines with --- or all caps)
                      if (line.trim().startsWith('---') || line.trim() === line.trim().toUpperCase()) {
                        return (
                          <p key={idx} className="font-semibold mt-3 mb-1 first:mt-0">
                            {line.replace(/---/g, '').trim()}
                          </p>
                        );
                      }
                      // Regular lines
                      return line.trim() ? (
                        <p key={idx} className="mb-1">{line}</p>
                      ) : null;
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Action Required */}
        {verificationData?.status === 'rejected' && (
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
            <div className="flex items-start space-x-3">
              <AlertCircle className="h-5 w-5 text-orange-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-orange-900">
                <p className="font-semibold mb-2">Action Required</p>
                <p className="mb-2">
                  Please review the regulator's notes above and update your profile information accordingly.
                </p>
                <p>
                  Once you update your license information, a new verification request will be automatically submitted.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Help Text */}
        {profileCompletionPercentage < 100 && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start space-x-3">
              <AlertCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-blue-900">
                <p className="font-medium mb-1">Complete Your Profile</p>
                <p>
                  Your profile is {profileCompletionPercentage}% complete.
                  Complete all required fields to automatically submit for regulator verification.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
