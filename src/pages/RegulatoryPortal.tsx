import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { FileText, CheckCircle, Clock, X, Search, Eye, AlertTriangle, MessageSquare, ChevronDown, Users } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';

interface VerificationRequest {
  request_id: string;
  provider_id: string;
  provider_name: string;
  provider_email: string;
  specialization: string;
  sub_specialty: string[] | null;
  license_number: string;
  registration_number: string;
  submitted_at: string;
  status: string;
  provider_data: any;
}

interface Complaint {
  id: string;
  ticket_id: string | null;
  title: string;
  description: string;
  complaint_type: string;
  subject_name: string;
  severity: string;
  status: string;
  incident_date: string;
  created_at: string;
  updated_at: string;
  admin_notes: string | null;
  customer_id: string;
}

const COMPLAINT_STATUS_LABELS: Record<string, { label: string; color: string }> = {
  submitted:     { label: 'Submitted',     color: 'bg-blue-100 text-blue-800' },
  under_review:  { label: 'Under Review',  color: 'bg-yellow-100 text-yellow-800' },
  investigating: { label: 'Investigating', color: 'bg-orange-100 text-orange-800' },
  escalated:     { label: 'Escalated',     color: 'bg-red-100 text-red-800' },
  resolved:      { label: 'Resolved',      color: 'bg-green-100 text-green-800' },
  dismissed:     { label: 'Dismissed',     color: 'bg-gray-100 text-gray-800' },
};

const SEVERITY_COLORS: Record<string, string> = {
  low:      'bg-yellow-100 text-yellow-700',
  medium:   'bg-orange-100 text-orange-700',
  high:     'bg-red-100 text-red-700',
  critical: 'bg-red-200 text-red-900',
};

const RegulatoryPortal = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'verification' | 'complaints'>('verification');

  // — Verification state —
  const [verificationRequests, setVerificationRequests] = useState<VerificationRequest[]>([]);
  const [loadingVerification, setLoadingVerification] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRequest, setSelectedRequest] = useState<VerificationRequest | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewAction, setReviewAction] = useState<'approve' | 'reject' | null>(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [processing, setProcessing] = useState(false);

  // — Complaints state —
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loadingComplaints, setLoadingComplaints] = useState(true);
  const [complaintSearch, setComplaintSearch] = useState('');
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [complaintNotes, setComplaintNotes] = useState('');
  const [complaintStatus, setComplaintStatus] = useState('');
  const [updatingComplaint, setUpdatingComplaint] = useState(false);
  const [showComplaintModal, setShowComplaintModal] = useState(false);

  useEffect(() => {
    fetchVerificationRequests();
    fetchComplaints();
  }, []);

  const fetchVerificationRequests = async () => {
    try {
      setLoadingVerification(true);
      const { data, error } = await supabase.rpc('get_pending_verification_requests');
      if (error) {
        // Silently show empty list if the user isn't a verified licensing regulator
        setVerificationRequests([]);
        return;
      }
      setVerificationRequests(data || []);
    } catch {
      setVerificationRequests([]);
    } finally {
      setLoadingVerification(false);
    }
  };

  const fetchComplaints = async () => {
    try {
      setLoadingComplaints(true);
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const { data, error } = await supabase
        .from('regulatory_complaints')
        .select('id, ticket_id, title, description, complaint_type, subject_name, severity, status, incident_date, created_at, updated_at, admin_notes, customer_id')
        .eq('regulator_id', session.user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setComplaints(data || []);
    } catch (error: any) {
      console.error('Error fetching complaints:', error);
      toast.error(error?.message || 'Failed to load assigned complaints');
    } finally {
      setLoadingComplaints(false);
    }
  };

  const handleReview = async () => {
    if (!selectedRequest || !reviewAction) return;
    try {
      setProcessing(true);
      if (reviewAction === 'approve') {
        const { error } = await supabase.rpc('approve_healthcare_provider', {
          p_request_id: selectedRequest.request_id,
          p_review_notes: reviewNotes || null,
        });
        if (error) throw error;
        toast.success('Healthcare provider approved successfully');
      } else {
        if (!reviewNotes.trim()) { toast.error('Review notes are required for rejection'); return; }
        const { error } = await supabase.rpc('reject_healthcare_provider', {
          p_request_id: selectedRequest.request_id,
          p_review_notes: reviewNotes,
        });
        if (error) throw error;
        toast.success('Healthcare provider verification rejected');
      }
      setShowReviewModal(false);
      setSelectedRequest(null);
      setReviewNotes('');
      setReviewAction(null);
      fetchVerificationRequests();
    } catch (error: any) {
      toast.error(error.message || 'Failed to process review');
    } finally {
      setProcessing(false);
    }
  };

  const openComplaintModal = (complaint: Complaint) => {
    setSelectedComplaint(complaint);
    setComplaintNotes(complaint.admin_notes || '');
    setComplaintStatus(complaint.status);
    setShowComplaintModal(true);
  };

  const handleUpdateComplaint = async () => {
    if (!selectedComplaint) return;
    try {
      setUpdatingComplaint(true);
      const { error } = await supabase
        .from('regulatory_complaints')
        .update({ status: complaintStatus, admin_notes: complaintNotes || null, updated_at: new Date().toISOString() })
        .eq('id', selectedComplaint.id);
      if (error) throw error;
      toast.success('Complaint updated successfully');
      setShowComplaintModal(false);
      fetchComplaints();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update complaint');
    } finally {
      setUpdatingComplaint(false);
    }
  };

  const filteredRequests = verificationRequests.filter(r => {
    const q = searchTerm.toLowerCase();
    return r.provider_name.toLowerCase().includes(q) || r.license_number.toLowerCase().includes(q) || r.specialization.toLowerCase().includes(q);
  });

  const filteredComplaints = complaints.filter(c => {
    const q = complaintSearch.toLowerCase();
    return c.title.toLowerCase().includes(q) || c.subject_name.toLowerCase().includes(q) || (c.ticket_id || '').toLowerCase().includes(q);
  });

  const verStats = {
    total: verificationRequests.length,
    pending: verificationRequests.filter(r => r.status === 'pending').length,
    underReview: verificationRequests.filter(r => r.status === 'under_review').length,
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Regulatory Portal</h1>
        <p className="text-gray-600 mt-1">Review credentials and manage escalated complaints</p>
      </div>

      {/* Quick Links */}
      <div className="mb-6">
        <button
          onClick={() => navigate('/support-forum')}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-100 rounded-lg hover:shadow-md transition-all text-sm font-medium text-gray-900"
        >
          <Users className="h-4 w-4 text-purple-600" />
          Support Groups &amp; Forums
        </button>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="flex gap-6">
          <button
            onClick={() => setActiveTab('verification')}
            className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'verification'
                ? 'border-green-600 text-green-700'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Verification Requests
            {verStats.pending > 0 && (
              <span className="ml-2 px-1.5 py-0.5 text-xs bg-yellow-100 text-yellow-800 rounded-full">{verStats.pending}</span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('complaints')}
            className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'complaints'
                ? 'border-green-600 text-green-700'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Assigned Complaints
            {complaints.filter(c => c.status === 'escalated').length > 0 && (
              <span className="ml-2 px-1.5 py-0.5 text-xs bg-red-100 text-red-800 rounded-full">
                {complaints.filter(c => c.status === 'escalated').length}
              </span>
            )}
          </button>
        </nav>
      </div>

      {/* ── Verification Tab ── */}
      {activeTab === 'verification' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div className="bg-white rounded-lg shadow p-6 flex items-center gap-4">
              <FileText className="h-10 w-10 text-blue-600 shrink-0" />
              <div><p className="text-gray-500 text-sm">Total Requests</p><p className="text-2xl font-semibold">{verStats.total}</p></div>
            </div>
            <div className="bg-white rounded-lg shadow p-6 flex items-center gap-4">
              <Clock className="h-10 w-10 text-yellow-600 shrink-0" />
              <div><p className="text-gray-500 text-sm">Pending Review</p><p className="text-2xl font-semibold">{verStats.pending}</p></div>
            </div>
            <div className="bg-white rounded-lg shadow p-6 flex items-center gap-4">
              <AlertTriangle className="h-10 w-10 text-orange-600 shrink-0" />
              <div><p className="text-gray-500 text-sm">Under Review</p><p className="text-2xl font-semibold">{verStats.underReview}</p></div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <h2 className="text-xl font-semibold text-gray-900">Verification Requests</h2>
              <div className="relative">
                <input
                  type="text" placeholder="Search providers..."
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                />
                <Search className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
              </div>
            </div>

            {loadingVerification ? (
              <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-green-500" /></div>
            ) : filteredRequests.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <FileText className="h-12 w-12 mx-auto mb-3 text-gray-400" />
                <p>No verification requests found</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      {['Provider','Specialization','License Number','Submitted','Status','Actions'].map(h => (
                        <th key={h} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredRequests.map(request => (
                      <tr key={request.request_id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <div className="text-sm font-medium text-gray-900">{request.provider_name}</div>
                          <div className="text-sm text-gray-500">{request.provider_email}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm text-gray-900">{request.specialization}</div>
                          {request.sub_specialty?.length ? <div className="text-xs text-gray-500 mt-0.5">{request.sub_specialty.join(', ')}</div> : null}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900 whitespace-nowrap">{request.license_number}</td>
                        <td className="px-6 py-4 text-sm text-gray-500 whitespace-nowrap">{format(new Date(request.submitted_at), 'MMM d, yyyy')}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${request.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : 'bg-orange-100 text-orange-800'}`}>
                            {request.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex gap-2">
                            <button onClick={() => { setSelectedRequest(request); setShowDetailsModal(true); }} className="text-blue-600 hover:text-blue-900" title="View Details"><Eye className="h-5 w-5" /></button>
                            <button onClick={() => { setSelectedRequest(request); setReviewAction('approve'); setShowReviewModal(true); }} className="text-green-600 hover:text-green-900" title="Approve"><CheckCircle className="h-5 w-5" /></button>
                            <button onClick={() => { setSelectedRequest(request); setReviewAction('reject'); setShowReviewModal(true); }} className="text-red-600 hover:text-red-900" title="Reject"><X className="h-5 w-5" /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* ── Complaints Tab ── */}
      {activeTab === 'complaints' && (
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b border-gray-200 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-gray-900">Assigned Complaints</h2>
              <p className="text-sm text-gray-500 mt-0.5">Complaints escalated to you for investigation</p>
            </div>
            <div className="relative">
              <input
                type="text" placeholder="Search complaints..."
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                value={complaintSearch} onChange={e => setComplaintSearch(e.target.value)}
              />
              <Search className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
            </div>
          </div>

          {loadingComplaints ? (
            <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-green-500" /></div>
          ) : filteredComplaints.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <MessageSquare className="h-12 w-12 mx-auto mb-3 text-gray-400" />
              <p className="font-medium">No complaints assigned to you</p>
              <p className="text-sm mt-1">Complaints escalated by the admin will appear here</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    {['Ticket','Title','Subject','Severity','Status','Date','Actions'].map(h => (
                      <th key={h} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredComplaints.map(complaint => {
                    const statusMeta = COMPLAINT_STATUS_LABELS[complaint.status] || { label: complaint.status, color: 'bg-gray-100 text-gray-800' };
                    return (
                      <tr key={complaint.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-xs font-mono text-gray-500">{complaint.ticket_id || '—'}</td>
                        <td className="px-6 py-4">
                          <div className="text-sm font-medium text-gray-900 max-w-xs truncate">{complaint.title}</div>
                          <div className="text-xs text-gray-500 capitalize">{complaint.complaint_type.replace(/_/g, ' ')}</div>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-700 whitespace-nowrap">{complaint.subject_name}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-0.5 text-xs font-semibold rounded-full capitalize ${SEVERITY_COLORS[complaint.severity] || 'bg-gray-100 text-gray-700'}`}>
                            {complaint.severity}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${statusMeta.color}`}>{statusMeta.label}</span>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500 whitespace-nowrap">{format(new Date(complaint.created_at), 'MMM d, yyyy')}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <button onClick={() => openComplaintModal(complaint)} className="text-blue-600 hover:text-blue-900" title="Review Complaint">
                            <Eye className="h-5 w-5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── Complaint Review Modal ── */}
      {showComplaintModal && selectedComplaint && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">{selectedComplaint.title}</h3>
                <p className="text-xs text-gray-500 mt-0.5">{selectedComplaint.ticket_id}</p>
              </div>
              <button onClick={() => setShowComplaintModal(false)} className="text-gray-400 hover:text-gray-600"><X className="h-6 w-6" /></button>
            </div>

            <div className="p-6 space-y-5">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><p className="text-xs font-medium text-gray-500 uppercase">Subject</p><p className="mt-1 text-gray-900">{selectedComplaint.subject_name}</p></div>
                <div><p className="text-xs font-medium text-gray-500 uppercase">Severity</p>
                  <span className={`inline-block mt-1 px-2 py-0.5 text-xs font-semibold rounded-full capitalize ${SEVERITY_COLORS[selectedComplaint.severity] || ''}`}>{selectedComplaint.severity}</span>
                </div>
                <div><p className="text-xs font-medium text-gray-500 uppercase">Incident Date</p><p className="mt-1 text-gray-900">{format(new Date(selectedComplaint.incident_date), 'MMM d, yyyy')}</p></div>
                <div><p className="text-xs font-medium text-gray-500 uppercase">Type</p><p className="mt-1 text-gray-900 capitalize">{selectedComplaint.complaint_type.replace(/_/g, ' ')}</p></div>
              </div>

              <div>
                <p className="text-xs font-medium text-gray-500 uppercase mb-1">Description</p>
                <p className="text-sm text-gray-700 bg-gray-50 rounded-lg p-3 whitespace-pre-wrap">{selectedComplaint.description}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Update Status</label>
                <div className="relative">
                  <select
                    value={complaintStatus}
                    onChange={e => setComplaintStatus(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 pr-8 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 appearance-none"
                  >
                    <option value="escalated">Escalated</option>
                    <option value="investigating">Investigating</option>
                    <option value="resolved">Resolved</option>
                    <option value="dismissed">Dismissed</option>
                  </select>
                  <ChevronDown className="absolute right-2 top-2.5 h-4 w-4 text-gray-400 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Investigation Notes</label>
                <textarea
                  rows={4}
                  value={complaintNotes}
                  onChange={e => setComplaintNotes(e.target.value)}
                  placeholder="Add your investigation findings and notes..."
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 p-6 border-t bg-gray-50 rounded-b-xl">
              <button onClick={() => setShowComplaintModal(false)} className="px-4 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-100" disabled={updatingComplaint}>Cancel</button>
              <button
                onClick={handleUpdateComplaint}
                disabled={updatingComplaint}
                className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50"
              >
                {updatingComplaint ? 'Saving...' : 'Save Update'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Verification Review Modal ── */}
      {showReviewModal && selectedRequest && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold mb-4">
              {reviewAction === 'approve' ? 'Approve' : 'Reject'} Verification Request
            </h3>
            <div className="mb-4">
              <p className="text-sm text-gray-600 mb-1">Provider: <strong>{selectedRequest.provider_name}</strong></p>
              <p className="text-sm text-gray-600 mb-4">License: <strong>{selectedRequest.license_number}</strong></p>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Review Notes {reviewAction === 'reject' && <span className="text-red-500">*</span>}
              </label>
              <textarea
                className="w-full border border-gray-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-green-500"
                rows={4} value={reviewNotes} onChange={e => setReviewNotes(e.target.value)}
                placeholder={reviewAction === 'approve' ? 'Optional notes...' : 'Required: Reason for rejection...'}
              />
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => { setShowReviewModal(false); setReviewNotes(''); setReviewAction(null); }} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50" disabled={processing}>Cancel</button>
              <button onClick={handleReview} disabled={processing}
                className={`px-4 py-2 rounded-lg text-white disabled:opacity-50 ${reviewAction === 'approve' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}>
                {processing ? 'Processing...' : reviewAction === 'approve' ? 'Approve' : 'Reject'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Provider Details Modal ── */}
      {showDetailsModal && selectedRequest && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-3xl w-full mx-4 max-h-[80vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-semibold text-gray-900">Provider Verification Details</h3>
              <button onClick={() => setShowDetailsModal(false)}><X className="h-6 w-6 text-gray-400 hover:text-gray-600" /></button>
            </div>
            <div className="space-y-6">
              <div>
                <h4 className="text-sm font-semibold text-gray-900 mb-3 pb-2 border-b">Basic Information</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="block text-xs font-medium text-gray-500 uppercase">Name</label><p className="mt-1 text-sm text-gray-900">{selectedRequest.provider_name}</p></div>
                  <div><label className="block text-xs font-medium text-gray-500 uppercase">Entity Type</label><p className="mt-1 text-sm text-gray-900 capitalize">{selectedRequest.provider_data?.entity_type || 'N/A'}</p></div>
                  <div><label className="block text-xs font-medium text-gray-500 uppercase">Email</label><p className="mt-1 text-sm text-gray-900">{selectedRequest.provider_email}</p></div>
                </div>
              </div>
              <div>
                <h4 className="text-sm font-semibold text-gray-900 mb-3 pb-2 border-b">Licensing Information</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="block text-xs font-medium text-gray-500 uppercase">License Number</label><p className="mt-1 text-sm font-mono text-gray-900">{selectedRequest.license_number}</p></div>
                  <div><label className="block text-xs font-medium text-gray-500 uppercase">Registration Number</label><p className="mt-1 text-sm font-mono text-gray-900">{selectedRequest.registration_number}</p></div>
                  <div><label className="block text-xs font-medium text-gray-500 uppercase">Specialization</label><p className="mt-1 text-sm text-gray-900">{selectedRequest.specialization}</p></div>
                  <div><label className="block text-xs font-medium text-gray-500 uppercase">Submitted</label><p className="mt-1 text-sm text-gray-900">{format(new Date(selectedRequest.submitted_at), 'MMM d, yyyy')}</p></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RegulatoryPortal;
