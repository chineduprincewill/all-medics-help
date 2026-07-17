import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/adminSupabase';
import { useAdminAuth } from '../hooks/useAdminAuth';
import { toast } from 'sonner';
import { format } from 'date-fns';
import {
  AlertTriangle, Search, Filter, Eye, X, MessageSquare,
  Clock, CheckCircle, XCircle, AlertCircle, ChevronDown,
  FileText, RefreshCw, Tag, Send, UserCheck, Users
} from 'lucide-react';

interface Complaint {
  id: string;
  ticket_id: string | null;
  reference_id: string | null;
  customer_id: string;
  complaint_type: string;
  subject_type: string;
  subject_name: string;
  title: string;
  description: string;
  incident_date: string;
  severity: string;
  status: string;
  verification_status: string;
  admin_notes: string | null;
  regulator_id: string | null;
  workflow_id: string | null;
  service_id: string | null;
  created_at: string;
  updated_at: string;
  customer_name?: string;
  regulator_name?: string;
}

interface Regulator {
  id: string;
  full_name: string;
}

const COMPLAINT_TYPES: Record<string, string> = {
  malpractice: 'Medical Malpractice',
  negligence: 'Professional Negligence',
  unsafe_product: 'Unsafe Product',
  fraudulent_practice: 'Fraudulent Practice',
  unethical_conduct: 'Unethical Conduct',
  facility_safety: 'Facility Safety Issue',
  medication_error: 'Medication Error',
  billing_fraud: 'Billing Fraud',
  other: 'Other',
};

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  submitted:    { label: 'Submitted',    color: 'bg-blue-100 text-blue-800',   icon: <Clock className="w-3.5 h-3.5" /> },
  under_review: { label: 'Under Review', color: 'bg-yellow-100 text-yellow-800', icon: <Eye className="w-3.5 h-3.5" /> },
  investigating:{ label: 'Investigating',color: 'bg-orange-100 text-orange-800', icon: <AlertCircle className="w-3.5 h-3.5" /> },
  resolved:     { label: 'Resolved',     color: 'bg-green-100 text-green-800',  icon: <CheckCircle className="w-3.5 h-3.5" /> },
  dismissed:    { label: 'Dismissed',    color: 'bg-gray-100 text-gray-700',    icon: <XCircle className="w-3.5 h-3.5" /> },
  escalated:    { label: 'Escalated',    color: 'bg-red-100 text-red-800',      icon: <AlertTriangle className="w-3.5 h-3.5" /> },
};

const SEVERITY_CONFIG: Record<string, { label: string; color: string }> = {
  low:      { label: 'Low',      color: 'text-yellow-700 bg-yellow-50 border-yellow-200' },
  medium:   { label: 'Medium',   color: 'text-orange-700 bg-orange-50 border-orange-200' },
  high:     { label: 'High',     color: 'text-red-700 bg-red-50 border-red-200' },
  critical: { label: 'Critical', color: 'text-red-900 bg-red-100 border-red-300 font-semibold' },
};

export default function AdminComplaintsManagement() {
  const { loading: authLoading, isAdmin } = useAdminAuth();

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [regulators, setRegulators] = useState<Regulator[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Complaint | null>(null);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterSeverity, setFilterSeverity] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [newStatus, setNewStatus] = useState('');
  const [selectedRegulator, setSelectedRegulator] = useState('');
  const [saving, setSaving] = useState(false);
  const [escalating, setEscalating] = useState(false);

  useEffect(() => {
    if (!authLoading && isAdmin) {
      fetchComplaints();
      fetchRegulators();
    }
  }, [authLoading, isAdmin]);

  const fetchRegulators = async () => {
    const { data } = await supabase
      .from('profiles')
      .select('id, full_name')
      .eq('role', 'regulator')
      .order('full_name');
    setRegulators(data || []);
  };

  const fetchComplaints = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('regulatory_complaints')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const rows = data || [];

      // Gather all unique profile IDs (customers + regulators)
      const customerIds = [...new Set(rows.map((c: any) => c.customer_id).filter(Boolean))];
      const regulatorIds = [...new Set(rows.map((c: any) => c.regulator_id).filter(Boolean))];
      const allIds = [...new Set([...customerIds, ...regulatorIds])];

      const { data: profiles } = allIds.length
        ? await supabase.from('profiles').select('id, full_name').in('id', allIds)
        : { data: [] };

      const nameMap: Record<string, string> = {};
      (profiles || []).forEach((p: any) => { nameMap[p.id] = p.full_name; });

      setComplaints(rows.map((c: any) => ({
        ...c,
        customer_name: nameMap[c.customer_id] || 'Unknown',
        regulator_name: c.regulator_id ? (nameMap[c.regulator_id] || 'Unknown Regulator') : null,
      })));
    } catch (err: any) {
      toast.error('Failed to load complaints: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const openDetail = (c: Complaint) => {
    setSelected(c);
    setAdminNotes(c.admin_notes || '');
    setNewStatus(c.status);
    setSelectedRegulator(c.regulator_id || '');
  };

  const saveReview = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from('regulatory_complaints')
        .update({
          status: newStatus,
          admin_notes: adminNotes,
          updated_at: new Date().toISOString(),
        })
        .eq('id', selected.id);

      if (error) throw error;
      toast.success('Complaint updated');
      setSelected(null);
      fetchComplaints();
    } catch (err: any) {
      toast.error('Failed to update: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const escalateToRegulator = async () => {
    if (!selected || !selectedRegulator) {
      toast.error('Please select a regulator to escalate to');
      return;
    }
    setEscalating(true);
    try {
      const { error } = await supabase
        .from('regulatory_complaints')
        .update({
          status: 'escalated',
          regulator_id: selectedRegulator,
          admin_notes: adminNotes || `Escalated to regulator on ${format(new Date(), 'PPP')}`,
          updated_at: new Date().toISOString(),
        })
        .eq('id', selected.id);

      if (error) throw error;
      const regName = regulators.find(r => r.id === selectedRegulator)?.full_name || 'regulator';
      toast.success(`Complaint escalated to ${regName}`);
      setSelected(null);
      fetchComplaints();
    } catch (err: any) {
      toast.error('Failed to escalate: ' + err.message);
    } finally {
      setEscalating(false);
    }
  };

  const filtered = complaints.filter(c => {
    const matchesSearch =
      !search ||
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      (c.ticket_id || '').toLowerCase().includes(search.toLowerCase()) ||
      (c.reference_id || '').toLowerCase().includes(search.toLowerCase()) ||
      c.subject_name.toLowerCase().includes(search.toLowerCase()) ||
      (c.customer_name || '').toLowerCase().includes(search.toLowerCase());
    const matchesStatus = !filterStatus || c.status === filterStatus;
    const matchesSeverity = !filterSeverity || c.severity === filterSeverity;
    return matchesSearch && matchesStatus && matchesSeverity;
  });

  const counts = Object.keys(STATUS_CONFIG).reduce((acc, s) => {
    acc[s] = complaints.filter(c => c.status === s).length;
    return acc;
  }, {} as Record<string, number>);

  if (authLoading) return (
    <div className="flex items-center justify-center min-h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-red-500" />
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Complaints Management</h1>
          <p className="text-sm text-gray-500 mt-0.5">Review and manage all regulatory complaints filed by users</p>
        </div>
        <button onClick={fetchComplaints} className="flex items-center gap-2 px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {/* Status summary cards */}
      <div className="grid grid-cols-3 lg:grid-cols-6 gap-3">
        {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
          <button key={key}
            onClick={() => setFilterStatus(filterStatus === key ? '' : key)}
            className={`rounded-xl border p-3 text-left transition-all ${filterStatus === key ? 'ring-2 ring-blue-500 border-blue-200 bg-blue-50' : 'bg-white border-gray-200 hover:border-gray-300'}`}
          >
            <div className="flex items-center gap-1.5 mb-1">
              <span className={`p-1 rounded-full ${cfg.color}`}>{cfg.icon}</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{counts[key] ?? 0}</p>
            <p className="text-xs text-gray-500 leading-tight">{cfg.label}</p>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-48">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by title, ticket ID, reference, patient..."
            className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        <div className="relative">
          <Filter className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
            className="pl-9 pr-8 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 appearance-none bg-white">
            <option value="">All Statuses</option>
            {Object.entries(STATUS_CONFIG).map(([v, c]) => <option key={v} value={v}>{c.label}</option>)}
          </select>
          <ChevronDown className="w-4 h-4 absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        </div>
        <div className="relative">
          <select value={filterSeverity} onChange={e => setFilterSeverity(e.target.value)}
            className="pl-3 pr-8 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 appearance-none bg-white">
            <option value="">All Severities</option>
            {Object.entries(SEVERITY_CONFIG).map(([v, c]) => <option key={v} value={v}>{c.label}</option>)}
          </select>
          <ChevronDown className="w-4 h-4 absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        </div>
        <span className="text-sm text-gray-500">{filtered.length} complaint{filtered.length !== 1 ? 's' : ''}</span>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-red-500" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <AlertTriangle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No complaints found</p>
          </div>
        ) : (
          <table className="min-w-full divide-y divide-gray-100">
            <thead className="bg-gray-50">
              <tr>
                {['Ticket / Ref', 'Patient', 'Title & Type', 'Subject', 'Severity', 'Status', 'Assigned To', 'Filed', ''].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map(c => {
                const status = STATUS_CONFIG[c.status] ?? STATUS_CONFIG.submitted;
                const severity = SEVERITY_CONFIG[c.severity] ?? SEVERITY_CONFIG.medium;
                return (
                  <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-medium text-gray-900">{c.ticket_id || c.id.slice(0, 8).toUpperCase()}</p>
                      {c.reference_id && <p className="font-mono text-xs text-blue-600 mt-0.5">Ref: {c.reference_id}</p>}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">{c.customer_name}</td>
                    <td className="px-4 py-3">
                      <p className="text-sm font-medium text-gray-900 line-clamp-1">{c.title}</p>
                      <p className="text-xs text-gray-500">{COMPLAINT_TYPES[c.complaint_type] || c.complaint_type}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-sm text-gray-700 line-clamp-1">{c.subject_name}</p>
                      <p className="text-xs text-gray-400 capitalize">{c.subject_type.replace('_', ' ')}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${severity.color}`}>{severity.label}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${status.color}`}>
                        {status.icon}{status.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {c.regulator_name ? (
                        <span className="inline-flex items-center gap-1 text-xs text-teal-700 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded-full">
                          <UserCheck className="w-3 h-3" />{c.regulator_name}
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">
                      {format(new Date(c.created_at), 'dd MMM yyyy')}
                    </td>
                    <td className="px-4 py-3">
                      <button onClick={() => openDetail(c)}
                        className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-blue-600 border border-blue-200 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors">
                        <Eye className="w-3.5 h-3.5" />
                        Review
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Detail / Review Modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-start justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl my-8">
            {/* Modal header */}
            <div className="flex items-start justify-between p-6 border-b border-gray-100">
              <div>
                <h2 className="text-lg font-bold text-gray-900">{selected.title}</h2>
                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-xs text-gray-500">
                  {selected.ticket_id && <span><span className="font-medium">Ticket:</span> <span className="font-mono">{selected.ticket_id}</span></span>}
                  {selected.reference_id && <span><span className="font-medium text-blue-600">Ref ID:</span> <span className="font-mono text-blue-700">{selected.reference_id}</span></span>}
                  {selected.regulator_name && (
                    <span className="inline-flex items-center gap-1 text-teal-700">
                      <UserCheck className="w-3 h-3" />Assigned to: <strong>{selected.regulator_name}</strong>
                    </span>
                  )}
                </div>
              </div>
              <button onClick={() => setSelected(null)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Meta row */}
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><span className="font-medium text-gray-500 block mb-0.5">Filed by</span><span className="text-gray-900">{selected.customer_name}</span></div>
                <div><span className="font-medium text-gray-500 block mb-0.5">Incident Date</span><span className="text-gray-900">{format(new Date(selected.incident_date), 'PPP')}</span></div>
                <div><span className="font-medium text-gray-500 block mb-0.5">Type</span><span className="text-gray-900">{COMPLAINT_TYPES[selected.complaint_type] || selected.complaint_type}</span></div>
                <div><span className="font-medium text-gray-500 block mb-0.5">Severity</span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${SEVERITY_CONFIG[selected.severity]?.color}`}>
                    {SEVERITY_CONFIG[selected.severity]?.label}
                  </span>
                </div>
                <div><span className="font-medium text-gray-500 block mb-0.5">Subject</span><span className="text-gray-900">{selected.subject_name}</span></div>
                <div><span className="font-medium text-gray-500 block mb-0.5">Subject Type</span><span className="text-gray-900 capitalize">{selected.subject_type.replace('_', ' ')}</span></div>
              </div>

              {/* Description */}
              <div>
                <p className="text-sm font-medium text-gray-500 mb-1.5 flex items-center gap-1.5"><FileText className="w-4 h-4" />Description</p>
                <p className="text-sm text-gray-900 bg-gray-50 rounded-lg p-3 whitespace-pre-wrap leading-relaxed">{selected.description}</p>
              </div>

              {/* Status update */}
              <div>
                <label className="text-sm font-medium text-gray-700 block mb-1.5 flex items-center gap-1.5">
                  <Tag className="w-4 h-4" />Update Status
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {Object.entries(STATUS_CONFIG).map(([v, cfg]) => (
                    <button key={v} type="button" onClick={() => setNewStatus(v)}
                      className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium transition-all ${newStatus === v ? `${cfg.color} border-current ring-1 ring-current` : 'border-gray-200 text-gray-600 hover:border-gray-300'}`}>
                      {cfg.icon}{cfg.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Escalate to Regulator */}
              <div className="rounded-xl border border-orange-200 bg-orange-50 p-4">
                <p className="text-sm font-semibold text-orange-800 mb-2 flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  Escalate to Regulator
                </p>
                <p className="text-xs text-orange-700 mb-3">
                  Assign this complaint to a regulatory body for formal investigation. Status will be set to <strong>Escalated</strong> automatically.
                </p>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <select
                      value={selectedRegulator}
                      onChange={e => setSelectedRegulator(e.target.value)}
                      className="w-full pl-3 pr-8 py-2 border border-orange-200 rounded-lg text-sm bg-white focus:ring-2 focus:ring-orange-400 focus:border-orange-400 appearance-none"
                    >
                      <option value="">— Select a regulatory body —</option>
                      {regulators.map(r => (
                        <option key={r.id} value={r.id}>{r.full_name}</option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                  </div>
                  <button
                    onClick={escalateToRegulator}
                    disabled={escalating || !selectedRegulator}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-orange-600 hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap"
                  >
                    {escalating
                      ? <><RefreshCw className="w-4 h-4 animate-spin" />Escalating...</>
                      : <><Send className="w-4 h-4" />Escalate</>}
                  </button>
                </div>
              </div>

              {/* Admin notes */}
              <div>
                <label className="text-sm font-medium text-gray-700 block mb-1.5 flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4" />Admin Notes
                </label>
                <textarea
                  value={adminNotes}
                  onChange={e => setAdminNotes(e.target.value)}
                  rows={4}
                  placeholder="Add review notes, findings, or action taken..."
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                />
                <p className="text-xs text-gray-400 mt-1">
                  Resolving or dismissing this complaint will automatically mark any linked medical transport service as completed.
                </p>
              </div>
            </div>

            {/* Footer */}
            <div className="flex gap-3 p-6 pt-0">
              <button onClick={saveReview} disabled={saving}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-xl transition-colors">
                {saving ? <><RefreshCw className="w-4 h-4 animate-spin" />Saving...</> : <><CheckCircle className="w-4 h-4" />Save Review</>}
              </button>
              <button onClick={() => setSelected(null)} className="px-4 py-2.5 text-sm text-gray-600 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
