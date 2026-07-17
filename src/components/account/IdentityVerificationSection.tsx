import React, { useState, useEffect } from 'react';
import { Shield, CheckCircle, XCircle, Clock, AlertTriangle, Info, Lock, RefreshCw } from 'lucide-react';
import { IdentityVerificationAPI, IdentityVerificationRequest } from '../../lib/identityVerificationApi';
import { toast } from 'sonner';

interface IdentityVerificationSectionProps {
  userId: string;
  currentVerificationStatus: string;
}

const IdentityVerificationSection: React.FC<IdentityVerificationSectionProps> = ({
  userId,
  currentVerificationStatus,
}) => {
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [verificationToken, setVerificationToken] = useState('');
  const [tokenType, setTokenType] = useState('national_id');
  const [latestRequest, setLatestRequest] = useState<IdentityVerificationRequest | null>(null);
  const [showTokenInput, setShowTokenInput] = useState(false);

  useEffect(() => {
    fetchLatestRequest();
  }, [userId]);

  const fetchLatestRequest = async () => {
    setLoading(true);
    try {
      const request = await IdentityVerificationAPI.getLatestVerificationRequest(userId);
      setLatestRequest(request);

      if (request && ['pending', 'verifying'].includes(request.status)) {
        setShowTokenInput(false);
      } else if (!request || ['rejected', 'failed'].includes(request.status)) {
        setShowTokenInput(true);
      }
    } catch (error) {
      console.error('Error fetching verification request:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitToken = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!verificationToken.trim()) {
      toast.error('Please enter a verification token');
      return;
    }

    if (verificationToken.length < 20) {
      toast.error('Verification token must be at least 20 characters long');
      return;
    }

    setSubmitting(true);
    try {
      const requestId = await IdentityVerificationAPI.submitVerificationRequest(
        userId,
        verificationToken,
        tokenType
      );

      toast.success('Verification token submitted successfully. Please wait for admin review.');
      setVerificationToken('');
      setShowTokenInput(false);

      await fetchLatestRequest();
    } catch (error) {
      console.error('Error submitting verification token:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to submit verification token');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'verified':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'rejected':
        return <XCircle className="h-5 w-5 text-red-500" />;
      case 'failed':
        return <AlertTriangle className="h-5 w-5 text-orange-500" />;
      case 'verifying':
        return <RefreshCw className="h-5 w-5 text-blue-500 animate-spin" />;
      case 'pending':
        return <Clock className="h-5 w-5 text-yellow-500" />;
      default:
        return <Shield className="h-5 w-5 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'verified':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'rejected':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'failed':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'verifying':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusMessage = (status: string) => {
    switch (status) {
      case 'verified':
        return 'Your identity has been successfully verified.';
      case 'rejected':
        return 'Your verification request was rejected. Please submit a new token or contact support.';
      case 'failed':
        return 'Verification failed due to a technical issue. Please try submitting again.';
      case 'verifying':
        return 'Your identity is being verified. This may take a few moments.';
      case 'pending':
        return 'Your verification request is pending admin review.';
      default:
        return 'No verification request found.';
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="h-4 bg-gray-200 rounded w-2/3"></div>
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
              <h3 className="text-lg font-semibold text-gray-900">Identity Verification</h3>
              <p className="text-sm text-gray-600">Verify your identity using a secure token</p>
            </div>
          </div>
          {latestRequest && (
            <button
              onClick={fetchLatestRequest}
              className="p-2 text-gray-600 hover:text-gray-800 rounded-lg hover:bg-gray-100"
              title="Refresh status"
            >
              <RefreshCw className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>

      <div className="p-6 space-y-6">
        <div className={`p-4 rounded-lg border ${getStatusColor(currentVerificationStatus)}`}>
          <div className="flex items-center">
            {getStatusIcon(currentVerificationStatus)}
            <div className="ml-3">
              <p className="text-sm font-medium">Current Status: {currentVerificationStatus}</p>
            </div>
          </div>
        </div>

        {latestRequest && (
          <div className="border border-gray-200 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-medium text-gray-900">Latest Verification Request</h4>
              <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(latestRequest.status)}`}>
                {latestRequest.status}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-600">Token Type:</span>
                <p className="font-medium capitalize">{latestRequest.token_type.replace('_', ' ')}</p>
              </div>
              <div>
                <span className="text-gray-600">Submitted:</span>
                <p className="font-medium">{new Date(latestRequest.submitted_at).toLocaleDateString()}</p>
              </div>
              {latestRequest.verified_at && (
                <div>
                  <span className="text-gray-600">Verified:</span>
                  <p className="font-medium">{new Date(latestRequest.verified_at).toLocaleDateString()}</p>
                </div>
              )}
              {latestRequest.retry_count > 0 && (
                <div>
                  <span className="text-gray-600">Retry Count:</span>
                  <p className="font-medium">{latestRequest.retry_count}</p>
                </div>
              )}
            </div>

            <div className="flex items-start space-x-2 text-sm text-gray-700 bg-blue-50 border border-blue-200 rounded-lg p-3">
              <Info className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <p>{getStatusMessage(latestRequest.status)}</p>
            </div>

            {latestRequest.notes && (
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                <p className="text-sm text-gray-600 font-medium mb-1">Admin Notes:</p>
                <p className="text-sm text-gray-700">{latestRequest.notes}</p>
              </div>
            )}

            {latestRequest.last_error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <p className="text-sm text-red-600 font-medium mb-1">Error:</p>
                <p className="text-sm text-red-700">{latestRequest.last_error}</p>
              </div>
            )}

            {latestRequest.verification_result && (
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                <p className="text-sm text-gray-600 font-medium mb-2">Verification Result:</p>
                <div className="space-y-1 text-sm">
                  {latestRequest.verification_result.data && (
                    <>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Validation Score:</span>
                        <span className="font-medium">{latestRequest.verification_result.data.validationScore}%</span>
                      </div>
                      {latestRequest.verification_result.data.securityChecks && (
                        <div className="mt-2">
                          <p className="text-gray-600 mb-1">Security Checks:</p>
                          <div className="grid grid-cols-3 gap-2">
                            {Object.entries(latestRequest.verification_result.data.securityChecks).map(([key, value]) => (
                              <div key={key} className="flex items-center space-x-1">
                                {value ? (
                                  <CheckCircle className="h-4 w-4 text-green-500" />
                                ) : (
                                  <XCircle className="h-4 w-4 text-red-500" />
                                )}
                                <span className="text-xs capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {showTokenInput && (
          <form onSubmit={handleSubmitToken} className="space-y-4">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start space-x-3">
                <Lock className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-blue-900">
                  <p className="font-medium mb-2">How to get your verification token:</p>
                  <ol className="list-decimal list-inside space-y-1 ml-2">
                    <li>Visit your national identification service portal</li>
                    <li>Log in with your credentials</li>
                    <li>Request a verification token for identity confirmation</li>
                    <li>Copy the encrypted token provided</li>
                    <li>Paste it in the field below</li>
                  </ol>
                  <p className="mt-3 text-xs">
                    <strong>Security Note:</strong> The token is encrypted and only contains verification data.
                    Admins can only see the token and verification results, not your personal information.
                  </p>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Document Type
              </label>
              <select
                value={tokenType}
                onChange={(e) => setTokenType(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={submitting}
              >
                <option value="national_id">National ID</option>
                <option value="passport">Passport</option>
                <option value="drivers_license">Driver's License</option>
                <option value="residence_permit">Residence Permit</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Verification Token
              </label>
              <textarea
                value={verificationToken}
                onChange={(e) => setVerificationToken(e.target.value)}
                placeholder="Paste your encrypted verification token here..."
                rows={4}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
                disabled={submitting}
                required
              />
              <p className="text-xs text-gray-500 mt-1">
                Token must be at least 20 characters long
              </p>
            </div>

            <div className="flex items-center justify-end space-x-3">
              {!latestRequest && (
                <button
                  type="button"
                  onClick={() => setShowTokenInput(false)}
                  className="px-4 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300"
                  disabled={submitting}
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={submitting || !verificationToken.trim()}
                className="flex items-center px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Shield className="h-4 w-4 mr-2" />
                    Submit for Verification
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {!showTokenInput && !latestRequest && (
          <button
            onClick={() => setShowTokenInput(true)}
            className="w-full py-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-blue-500 hover:text-blue-600 transition-colors"
          >
            <Shield className="h-6 w-6 mx-auto mb-2" />
            <span className="font-medium">Submit Verification Token</span>
          </button>
        )}

        {!showTokenInput && latestRequest && !['pending', 'verifying'].includes(latestRequest.status) && (
          <button
            onClick={() => setShowTokenInput(true)}
            className="w-full py-3 bg-blue-50 border border-blue-200 rounded-lg text-blue-700 hover:bg-blue-100 transition-colors font-medium"
          >
            Submit New Verification Token
          </button>
        )}
      </div>
    </div>
  );
};

export default IdentityVerificationSection;
