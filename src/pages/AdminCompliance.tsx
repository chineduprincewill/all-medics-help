import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/adminSupabase';
import { toast } from 'sonner';
import { useNotificationStore } from '../store/notificationStore';
import {
  Shield,
  Lock,
  Eye,
  Download,
  AlertTriangle,
  CheckCircle,
  Clock,
  FileText,
  Database,
  Key,
  Settings,
  Users,
  Activity,
  Search,
  Filter,
  FolderOpen,
  X as XIcon,
  Check,
  Mic,
  MicOff,
  Phone,
  Mail,
  User,
  Calendar,
  BadgeCheck,
  AlertCircle,
} from 'lucide-react';

// ─── Speech-to-text ──────────────────────────────────────────────────────────

function useSpeechToText(onResult: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const recRef = useRef<any>(null);

  const toggle = useCallback(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { toast.error('Speech recognition not supported'); return; }
    if (listening) { recRef.current?.stop(); return; }
    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = 'en-US';
    rec.onresult = (e: any) => {
      const t = Array.from(e.results).map((r: any) => r[0].transcript).join(' ');
      onResult(t);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
    recRef.current = rec;
    setListening(true);
  }, [listening, onResult]);

  return { listening, toggle };
}

function MicBtn({ onResult }: { onResult: (t: string) => void }) {
  const { listening, toggle } = useSpeechToText(onResult);
  return (
    <button type="button" onClick={toggle} title={listening ? 'Stop' : 'Dictate'}
      className={`p-1.5 rounded-lg transition-colors flex-shrink-0 ${listening ? 'bg-red-100 text-red-600 animate-pulse' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>
      {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
    </button>
  );
}


interface ComplianceSetting {
  id: string;
  setting_key: string;
  setting_value: any;
  description: string;
  compliance_framework: string;
  is_active: boolean;
  updated_at: string;
}

interface AuditLog {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  user_id: string;
  user_role: string;
  timestamp: string;
  details: any;
  status: string;
}

interface DataRetentionPolicy {
  id: string;
  table_name: string;
  retention_period: string;
  deletion_criteria: any;
  is_active: boolean;
  last_cleanup: string;
}

interface RecordAccessRequest {
  id: string;
  provider_id: string;
  patient_id: string;
  reason: string;
  urgency: string;
  status: string;
  admin_notes: string | null;
  reviewed_at: string | null;
  created_at: string;
  provider_name?: string;
  patient_name?: string;
}

// ─── User Detail Modal ────────────────────────────────────────────────────────

interface UserContact {
  id: string;
  full_name: string;
  first_name: string | null;
  last_name: string | null;
  role: string;
  email: string | null;
  phone_number: string | null;
  professional_email: string | null;
  official_email: string | null;
  date_of_birth: string | null;
  gender: string | null;
  verification_status: string | null;
  account_status: string | null;
  specialization: string | null;
  registration_number: string | null;
  street_address: string | null;
  phone_numbers: { phone_number: string; type: string; is_primary: boolean; is_verified: boolean }[] | null;
}

function UserDetailModal({ userId, displayName, onClose }: { userId: string; displayName: string; onClose: () => void }) {
  const [contact, setContact] = useState<UserContact | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.rpc('admin_get_user_contact', { p_user_id: userId })
      .then(({ data, error }) => {
        if (!error && data) setContact(data as UserContact);
        else console.error('admin_get_user_contact error:', error);
        setLoading(false);
      });
  }, [userId]);

  const verificationBadge = (status: string | null) => {
    if (status === 'verified') return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800"><BadgeCheck className="w-3 h-3" />Verified</span>;
    if (status === 'pending') return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800"><Clock className="w-3 h-3" />Pending</span>;
    if (status === 'rejected') return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800"><AlertCircle className="w-3 h-3" />Rejected</span>;
    return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">Unverified</span>;
  };

  const roleBadge = (role: string) => {
    const map: Record<string, string> = { healthcare: 'bg-blue-100 text-blue-800', customer: 'bg-teal-100 text-teal-800', regulator: 'bg-purple-100 text-purple-800' };
    return <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${map[role] ?? 'bg-gray-100 text-gray-700'}`}>{role}</span>;
  };

  const age = (dob: string | null) => {
    if (!dob) return null;
    const diff = Date.now() - new Date(dob).getTime();
    return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-full bg-red-100 text-red-700 flex items-center justify-center font-semibold text-sm flex-shrink-0">
              {displayName.charAt(0).toUpperCase()}
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gray-900">{displayName}</h3>
              {contact && <div className="flex items-center gap-2 mt-0.5">{roleBadge(contact.role)}{verificationBadge(contact.verification_status)}</div>}
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors">
            <XIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5">
          {loading ? (
            <div className="flex items-center justify-center py-10">
              <div className="animate-spin rounded-full h-7 w-7 border-2 border-red-500 border-t-transparent" />
            </div>
          ) : !contact ? (
            <p className="text-sm text-gray-500 text-center py-8">Unable to load contact details.</p>
          ) : (
            <div className="space-y-4">
              {/* Email section */}
              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Contact</p>
                <div className="space-y-2">
                  {contact.email && (
                    <div className="flex items-center gap-3">
                      <Mail className="w-4 h-4 text-gray-400 flex-shrink-0" />
                      <a href={`mailto:${contact.email}`} className="text-sm text-red-600 hover:underline">{contact.email}</a>
                      <span className="text-xs text-gray-400">(account)</span>
                    </div>
                  )}
                  {contact.professional_email && (
                    <div className="flex items-center gap-3">
                      <Mail className="w-4 h-4 text-gray-400 flex-shrink-0" />
                      <a href={`mailto:${contact.professional_email}`} className="text-sm text-red-600 hover:underline">{contact.professional_email}</a>
                      <span className="text-xs text-gray-400">(professional)</span>
                    </div>
                  )}
                  {contact.official_email && contact.official_email !== contact.professional_email && (
                    <div className="flex items-center gap-3">
                      <Mail className="w-4 h-4 text-gray-400 flex-shrink-0" />
                      <a href={`mailto:${contact.official_email}`} className="text-sm text-red-600 hover:underline">{contact.official_email}</a>
                      <span className="text-xs text-gray-400">(official)</span>
                    </div>
                  )}

                  {/* Phone numbers from phone_numbers table */}
                  {contact.phone_numbers && contact.phone_numbers.length > 0 ? (
                    contact.phone_numbers.map((ph, i) => (
                      <div key={i} className="flex items-center gap-3">
                        <Phone className="w-4 h-4 text-gray-400 flex-shrink-0" />
                        <a href={`tel:${ph.phone_number}`} className="text-sm text-red-600 hover:underline">{ph.phone_number}</a>
                        <span className="text-xs text-gray-400 capitalize">{ph.type}{ph.is_primary ? ' · primary' : ''}{ph.is_verified ? ' · verified' : ''}</span>
                      </div>
                    ))
                  ) : contact.phone_number ? (
                    <div className="flex items-center gap-3">
                      <Phone className="w-4 h-4 text-gray-400 flex-shrink-0" />
                      <a href={`tel:${contact.phone_number}`} className="text-sm text-red-600 hover:underline">{contact.phone_number}</a>
                    </div>
                  ) : null}

                  {!contact.email && !contact.professional_email && !contact.official_email && !contact.phone_number && (!contact.phone_numbers || contact.phone_numbers.length === 0) && (
                    <p className="text-sm text-gray-400 italic">No contact details on file</p>
                  )}
                </div>
              </div>

              {/* Personal info */}
              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Personal</p>
                <div className="space-y-2">
                  {(contact.date_of_birth || contact.gender) && (
                    <div className="flex items-center gap-3">
                      <User className="w-4 h-4 text-gray-400 flex-shrink-0" />
                      <span className="text-sm text-gray-700">
                        {contact.gender && <span className="capitalize">{contact.gender}</span>}
                        {contact.date_of_birth && contact.gender && ' · '}
                        {contact.date_of_birth && `${age(contact.date_of_birth)} yrs (${new Date(contact.date_of_birth).toLocaleDateString()})`}
                      </span>
                    </div>
                  )}
                  {contact.street_address && (
                    <div className="flex items-start gap-3">
                      <div className="w-4 h-4 flex-shrink-0 mt-0.5 text-gray-400">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/><circle cx="12" cy="9" r="2.5"/></svg>
                      </div>
                      <span className="text-sm text-gray-700">{contact.street_address}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Professional info (providers) */}
              {(contact.specialization || contact.registration_number) && (
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Professional</p>
                  <div className="space-y-2">
                    {contact.specialization && (
                      <div className="flex items-center gap-3">
                        <FileText className="w-4 h-4 text-gray-400 flex-shrink-0" />
                        <span className="text-sm text-gray-700">{contact.specialization}</span>
                      </div>
                    )}
                    {contact.registration_number && (
                      <div className="flex items-center gap-3">
                        <Key className="w-4 h-4 text-gray-400 flex-shrink-0" />
                        <span className="text-sm text-gray-700">Reg: {contact.registration_number}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-6 pb-4">
          <button onClick={onClose} className="w-full py-2 text-sm font-medium text-gray-500 hover:text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Request Card (standalone component to avoid stale closures) ─────────────

interface RequestCardProps {
  req: RecordAccessRequest;
  note: string;
  onNoteChange: (note: string) => void;
  onAppend: (text: string) => void;
  onApprove: () => void;
  onDeny: () => void;
  onViewProvider: () => void;
  onViewPatient: () => void;
}

function RequestCard({ req, note, onNoteChange, onAppend, onApprove, onDeny, onViewProvider, onViewPatient }: RequestCardProps) {
  const urgencyColor = (u: string) => {
    if (u === 'emergency') return 'bg-red-100 text-red-800';
    if (u === 'high') return 'bg-orange-100 text-orange-800';
    if (u === 'medium') return 'bg-yellow-100 text-yellow-800';
    return 'bg-gray-100 text-gray-800';
  };

  const statusColor = (s: string) => {
    if (s === 'approved') return 'bg-green-100 text-green-800';
    if (s === 'denied') return 'bg-red-100 text-red-800';
    return 'bg-yellow-100 text-yellow-800';
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-5 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-gray-900">
            Provider:{' '}
            <button
              onClick={onViewProvider}
              className="font-normal text-red-600 hover:text-red-800 hover:underline transition-colors"
            >
              {req.provider_name}
            </button>
          </p>
          <p className="text-sm font-medium text-gray-900">
            Patient:{' '}
            <button
              onClick={onViewPatient}
              className="font-normal text-red-600 hover:text-red-800 hover:underline transition-colors"
            >
              {req.patient_name}
            </button>
          </p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${urgencyColor(req.urgency)}`}>
            {req.urgency}
          </span>
          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColor(req.status)}`}>
            {req.status}
          </span>
        </div>
      </div>

      <p className="text-sm text-gray-600">
        <span className="font-medium">Reason: </span>{req.reason}
      </p>

      <p className="text-xs text-gray-400">
        Requested {new Date(req.created_at).toLocaleString()}
        {req.reviewed_at && ` - Reviewed ${new Date(req.reviewed_at).toLocaleString()}`}
      </p>

      {req.status === 'pending' && (
        <div className="space-y-2 pt-1 border-t border-gray-100">
          <label className="block text-xs font-medium text-gray-600 mt-2">Admin notes (optional)</label>
          <div className="flex items-start gap-2">
            <textarea
              placeholder="Add notes before approving or denying..."
              rows={2}
              value={note}
              onChange={(e) => onNoteChange(e.target.value)}
              className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 resize-none"
            />
            <MicBtn onResult={onAppend} />
          </div>
          <div className="flex gap-2">
            <button
              onClick={onApprove}
              className="flex items-center px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors"
            >
              <Check className="h-4 w-4 mr-1.5" /> Approve
            </button>
            <button
              onClick={onDeny}
              className="flex items-center px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 transition-colors"
            >
              <XIcon className="h-4 w-4 mr-1.5" /> Deny
            </button>
          </div>
        </div>
      )}

      {req.status !== 'pending' && req.admin_notes && (
        <p className="text-sm text-gray-500 italic border-t border-gray-100 pt-2">Notes: {req.admin_notes}</p>
      )}
    </div>
  );
}

const AdminCompliance = () => {
  const navigate = useNavigate();
  const { addNotification } = useNotificationStore();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [complianceSettings, setComplianceSettings] = useState<ComplianceSetting[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [retentionPolicies, setRetentionPolicies] = useState<DataRetentionPolicy[]>([]);
  const [recordAccessRequests, setRecordAccessRequests] = useState<RecordAccessRequest[]>([]);
  const [accessReviewNotes, setAccessReviewNotes] = useState<Record<string, string>>({});
  const seenRequestIds = useRef<Set<string>>(new Set());
  const [searchTerm, setSearchTerm] = useState('');
  const [viewingUser, setViewingUser] = useState<{ id: string; name: string } | null>(null);
  const [dateRange, setDateRange] = useState({
    start: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    fetchComplianceData();
  }, []);

  // Realtime subscription for new access requests + polling fallback
  useEffect(() => {
    const enrichAndNotify = async (id: string) => {
      if (seenRequestIds.current.has(id)) return;
      seenRequestIds.current.add(id);
      const { data } = await supabase
        .from('record_access_requests')
        .select(`*, provider:profiles!provider_id(first_name, last_name, full_name), patient:profiles!patient_id(first_name, last_name, full_name)`)
        .eq('id', id)
        .single();
      if (!data) return;
      const resolvedPatientName =
        data.patient_name ||
        (data.patient ? (data.patient.full_name || `${data.patient.first_name || ''} ${data.patient.last_name || ''}`.trim()) : '') ||
        'Unknown Patient';
      const resolvedProviderName =
        data.provider_name ||
        (data.provider ? (data.provider.full_name || `${data.provider.first_name || ''} ${data.provider.last_name || ''}`.trim()) : '') ||
        'Unknown Provider';
      const enriched = {
        ...data,
        provider_name: resolvedProviderName,
        patient_name: resolvedPatientName,
      };
      setRecordAccessRequests(prev => {
        if (prev.some(r => r.id === id)) return prev;
        return [enriched, ...prev];
      });
      addNotification({
        title: 'New Record Access Request',
        message: `${enriched.provider_name} requested access to ${enriched.patient_name}'s records (${data.urgency})`,
        type: 'system',
      });
    };

    const channel = supabase
      .channel('admin_record_access_inserts')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'record_access_requests' },
        (payload) => { enrichAndNotify(payload.new.id); }
      )
      .subscribe((status, err) => {
        if (err) console.error('[realtime] record_access_requests subscription error:', err);
        if (status === 'SUBSCRIBED') console.log('[realtime] record_access_requests subscribed');
      });

    // Polling fallback: catch any requests missed by realtime
    const poll = setInterval(async () => {
      const { data } = await supabase
        .from('record_access_requests')
        .select('id')
        .eq('status', 'pending')
        .order('created_at', { ascending: false })
        .limit(50);
      if (data) {
        data.forEach((row: { id: string }) => enrichAndNotify(row.id));
      }
    }, 30_000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(poll);
    };
  }, [addNotification]);

  const fetchComplianceData = async () => {
    try {
      setLoading(true);
      
      // Use mock compliance settings since table doesn't exist
      setComplianceSettings([
        {
          id: '1',
          setting_key: 'data_encryption',
          setting_value: true,
          description: 'Enable data encryption at rest',
          compliance_framework: 'HIPAA',
          is_active: true,
          updated_at: new Date().toISOString()
        },
        {
          id: '2',
          setting_key: 'audit_logging',
          setting_value: true,
          description: 'Enable comprehensive audit logging',
          compliance_framework: 'GDPR',
          is_active: true,
          updated_at: new Date().toISOString()
        },
        {
          id: '3',
          setting_key: 'data_retention',
          setting_value: '7_years',
          description: 'Data retention period',
          compliance_framework: 'CCPA',
          is_active: true,
          updated_at: new Date().toISOString()
        }
      ]);

      // Fetch recent audit logs
      const { data: logs, error: logsError } = await supabase
        .from('audit_logs')
        .select('*')
        .gte('timestamp', dateRange.start)
        .lte('timestamp', dateRange.end)
        .order('timestamp', { ascending: false })
        .limit(100);

      if (logsError) throw logsError;
      setAuditLogs(logs || []);

      // Fetch record access requests
      const { data: accessReqs, error: accessError } = await supabase
        .from('record_access_requests')
        .select(`
          *,
          provider:profiles!provider_id(first_name, last_name, full_name),
          patient:profiles!patient_id(first_name, last_name, full_name)
        `)
        .order('created_at', { ascending: false })
        .limit(200);

      if (!accessError && accessReqs) {
        const enriched = accessReqs.map((r: any) => ({
          ...r,
          provider_name: r.provider_name ||
            (r.provider ? (r.provider.full_name || `${r.provider.first_name || ''} ${r.provider.last_name || ''}`.trim()) : '') ||
            'Unknown Provider',
          patient_name: r.patient_name ||
            (r.patient ? (r.patient.full_name || `${r.patient.first_name || ''} ${r.patient.last_name || ''}`.trim()) : '') ||
            'Unknown Patient',
        }));
        setRecordAccessRequests(enriched);
        // Mark all initially-loaded IDs as seen so polling/realtime won't re-notify on them
        enriched.forEach((r: any) => seenRequestIds.current.add(r.id));

        // Seed notification for pre-existing pending requests once per session
        const seeded = sessionStorage.getItem('admin_access_req_notif_seeded');
        if (!seeded) {
          sessionStorage.setItem('admin_access_req_notif_seeded', '1');
          const pending = enriched.filter((r: any) => r.status === 'pending');
          if (pending.length > 0) {
            addNotification({
              title: `${pending.length} Pending Record Access Request${pending.length > 1 ? 's' : ''}`,
              message: `${pending.length} provider request${pending.length > 1 ? 's' : ''} await${pending.length === 1 ? 's' : ''} your review in the Compliance panel.`,
              type: 'system',
            });
          }
        }
      }

      // Use mock retention policies since table doesn't exist
      setRetentionPolicies([
        {
          id: '1',
          table_name: 'audit_logs',
          retention_period: '7 years',
          deletion_criteria: { older_than: '7_years' },
          is_active: true,
          last_cleanup: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
        },
        {
          id: '2',
          table_name: 'medical_records',
          retention_period: '10 years',
          deletion_criteria: { older_than: '10_years' },
          is_active: true,
          last_cleanup: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
        },
        {
          id: '3',
          table_name: 'appointments',
          retention_period: '5 years',
          deletion_criteria: { older_than: '5_years' },
          is_active: false,
          last_cleanup: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString()
        }
      ]);

    } catch (error) {
      console.error('Error fetching compliance data:', error);
      toast.error('Failed to load compliance data');
    } finally {
      setLoading(false);
    }
  };

  const generateComplianceReport = async () => {
    try {
      const { data, error } = await supabase.rpc('generate_compliance_report', {
        p_start_date: dateRange.start,
        p_end_date: dateRange.end
      });

      if (error) throw error;

      // Export as JSON for now
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `compliance_report_${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      window.URL.revokeObjectURL(url);

      toast.success('Compliance report generated successfully');
    } catch (error) {
      console.error('Error generating compliance report:', error);
      toast.error('Failed to generate compliance report');
    }
  };

  const updateComplianceSetting = async (settingId: string, newValue: any) => {
    try {
      // Update local state since table doesn't exist
      setComplianceSettings(prev => 
        prev.map(setting => 
          setting.id === settingId 
            ? { ...setting, is_active: newValue, updated_at: new Date().toISOString() }
            : setting
        )
      );
      
      toast.success('Compliance setting updated successfully');
    } catch (error) {
      console.error('Error updating compliance setting:', error);
      toast.error('Failed to update compliance setting');
    }
  };

  const filteredAuditLogs = auditLogs.filter(log =>
    log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.entity_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.user_role.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const reviewAccessRequest = async (requestId: string, newStatus: 'approved' | 'denied') => {
    try {
      const notes = accessReviewNotes[requestId] || null;
      const { error } = await supabase
        .from('record_access_requests')
        .update({
          status: newStatus,
          admin_notes: notes,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', requestId);

      if (error) throw error;

      setRecordAccessRequests(prev =>
        prev.map(r =>
          r.id === requestId
            ? { ...r, status: newStatus, admin_notes: notes, reviewed_at: new Date().toISOString() }
            : r
        )
      );
      toast.success(`Request ${newStatus}`);
    } catch (error) {
      console.error('Error reviewing access request:', error);
      toast.error('Failed to update request');
    }
  };

  const complianceScore = () => {
    const activeSettings = complianceSettings.filter(s => s.is_active);
    const totalSettings = complianceSettings.length;
    return totalSettings > 0 ? Math.round((activeSettings.length / totalSettings) * 100) : 0;
  };

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Compliance Score */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900">Compliance Score</h3>
          <div className="flex items-center">
            <div className={`w-3 h-3 rounded-full mr-2 ${
              complianceScore() >= 90 ? 'bg-green-500' :
              complianceScore() >= 70 ? 'bg-yellow-500' : 'bg-red-500'
            }`}></div>
            <span className="text-2xl font-bold text-gray-900">{complianceScore()}%</span>
          </div>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className={`h-2 rounded-full ${
              complianceScore() >= 90 ? 'bg-green-500' :
              complianceScore() >= 70 ? 'bg-yellow-500' : 'bg-red-500'
            }`}
            style={{ width: `${complianceScore()}%` }}
          ></div>
        </div>
      </div>

      {/* Framework Status */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {['HIPAA', 'GDPR', 'CCPA'].map(framework => {
          const frameworkSettings = complianceSettings.filter(s => s.compliance_framework === framework);
          const activeCount = frameworkSettings.filter(s => s.is_active).length;
          const totalCount = frameworkSettings.length;
          const percentage = totalCount > 0 ? Math.round((activeCount / totalCount) * 100) : 0;

          return (
            <div key={framework} className="bg-white shadow rounded-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-lg font-medium text-gray-900">{framework}</h4>
                <div className={`px-2 py-1 rounded-full text-xs font-medium ${
                  percentage >= 90 ? 'bg-green-100 text-green-800' :
                  percentage >= 70 ? 'bg-yellow-100 text-yellow-800' :
                  'bg-red-100 text-red-800'
                }`}>
                  {percentage}%
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Active Controls</span>
                  <span className="font-medium">{activeCount}/{totalCount}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-1">
                  <div
                    className={`h-1 rounded-full ${
                      percentage >= 90 ? 'bg-green-500' :
                      percentage >= 70 ? 'bg-yellow-500' : 'bg-red-500'
                    }`}
                    style={{ width: `${percentage}%` }}
                  ></div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            onClick={generateComplianceReport}
            className="flex flex-col items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
          >
            <Download className="h-6 w-6 text-blue-600 mb-2" />
            <span className="text-sm font-medium">Export Report</span>
          </button>
          
          <button
            onClick={() => setActiveTab('audit')}
            className="flex flex-col items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
          >
            <Eye className="h-6 w-6 text-green-600 mb-2" />
            <span className="text-sm font-medium">View Audit Trail</span>
          </button>
          
          <button
            onClick={() => setActiveTab('settings')}
            className="flex flex-col items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
          >
            <Settings className="h-6 w-6 text-purple-600 mb-2" />
            <span className="text-sm font-medium">Manage Settings</span>
          </button>
          
          <button
            onClick={() => setActiveTab('retention')}
            className="flex flex-col items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
          >
            <Database className="h-6 w-6 text-red-600 mb-2" />
            <span className="text-sm font-medium">Data Retention</span>
          </button>
        </div>
      </div>
    </div>
  );

  const renderAuditTrail = () => (
    <div className="space-y-6">
      {/* Filters */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-2">
            <div className="relative">
              <input
                type="text"
                placeholder="Search audit logs..."
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-red-500"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <Search className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
            </div>
          </div>
          <input
            type="date"
            value={dateRange.start}
            onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
            className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
          />
          <input
            type="date"
            value={dateRange.end}
            onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
            className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
          />
        </div>
      </div>

      {/* Audit Logs Table */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Timestamp
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Action
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Entity
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  User
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Details
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredAuditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      log.action === 'create' ? 'bg-green-100 text-green-800' :
                      log.action === 'update' ? 'bg-blue-100 text-blue-800' :
                      log.action === 'delete' ? 'bg-red-100 text-red-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {log.action}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {log.entity_type}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {log.user_role}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      log.status === 'approved' ? 'bg-green-100 text-green-800' :
                      log.status === 'flagged' ? 'bg-red-100 text-red-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {log.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button className="text-red-600 hover:text-red-900">
                      <Eye className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderSettings = () => (
    <div className="space-y-6">
      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Compliance Settings</h3>
        <div className="space-y-4">
          {complianceSettings.map((setting) => (
            <div key={setting.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
              <div className="flex-1">
                <h4 className="text-sm font-medium text-gray-900">{setting.setting_key}</h4>
                <p className="text-sm text-gray-500">{setting.description}</p>
                <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium mt-2 ${
                  setting.compliance_framework === 'HIPAA' ? 'bg-blue-100 text-blue-800' :
                  setting.compliance_framework === 'GDPR' ? 'bg-green-100 text-green-800' :
                  'bg-purple-100 text-purple-800'
                }`}>
                  {setting.compliance_framework}
                </span>
              </div>
              <div className="flex items-center space-x-4">
                <div className="text-sm text-gray-500">
                  {typeof setting.setting_value === 'boolean' 
                    ? (setting.setting_value ? 'Enabled' : 'Disabled')
                    : JSON.stringify(setting.setting_value)
                  }
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={setting.is_active}
                    onChange={(e) => updateComplianceSetting(setting.id, e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-red-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600"></div>
                </label>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderRetentionPolicies = () => (
    <div className="space-y-6">
      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Data Retention Policies</h3>
        <div className="space-y-4">
          {retentionPolicies.map((policy) => (
            <div key={policy.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
              <div className="flex-1">
                <h4 className="text-sm font-medium text-gray-900">{policy.table_name}</h4>
                <p className="text-sm text-gray-500">Retention: {policy.retention_period}</p>
                {policy.last_cleanup && (
                  <p className="text-xs text-gray-400">
                    Last cleanup: {new Date(policy.last_cleanup).toLocaleDateString()}
                  </p>
                )}
              </div>
              <div className="flex items-center space-x-4">
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  policy.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                }`}>
                  {policy.is_active ? 'Active' : 'Inactive'}
                </span>
                <button className="text-red-600 hover:text-red-900">
                  <Settings className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderRecordAccess = () => {
    const pending = recordAccessRequests.filter(r => r.status === 'pending');
    const reviewed = recordAccessRequests.filter(r => r.status !== 'pending');

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Pending', count: pending.length, color: 'text-yellow-600' },
            { label: 'Approved', count: recordAccessRequests.filter(r => r.status === 'approved').length, color: 'text-green-600' },
            { label: 'Denied', count: recordAccessRequests.filter(r => r.status === 'denied').length, color: 'text-red-600' },
          ].map(s => (
            <div key={s.label} className="bg-white rounded-lg shadow p-5 text-center">
              <p className={`text-3xl font-bold ${s.color}`}>{s.count}</p>
              <p className="text-sm text-gray-500 mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        <div className="bg-white shadow rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
            <Clock className="h-5 w-5 mr-2 text-yellow-500" />
            Pending Requests ({pending.length})
          </h3>
          {pending.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-6">No pending requests</p>
          ) : (
            <div className="space-y-4">
              {pending.map(req => (
                <RequestCard
                  key={req.id}
                  req={req}
                  note={accessReviewNotes[req.id] || ''}
                  onNoteChange={val => setAccessReviewNotes(prev => ({ ...prev, [req.id]: val }))}
                  onAppend={t => setAccessReviewNotes(prev => ({ ...prev, [req.id]: (prev[req.id] ? prev[req.id] + ' ' : '') + t }))}
                  onApprove={() => reviewAccessRequest(req.id, 'approved')}
                  onDeny={() => reviewAccessRequest(req.id, 'denied')}
                  onViewProvider={() => setViewingUser({ id: req.provider_id, name: req.provider_name || 'Provider' })}
                  onViewPatient={() => setViewingUser({ id: req.patient_id, name: req.patient_name || 'Patient' })}
                />
              ))}
            </div>
          )}
        </div>

        {reviewed.length > 0 && (
          <div className="bg-white shadow rounded-lg p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
              <CheckCircle className="h-5 w-5 mr-2 text-gray-400" />
              Reviewed Requests ({reviewed.length})
            </h3>
            <div className="space-y-4">
              {reviewed.map(req => (
                <RequestCard
                  key={req.id}
                  req={req}
                  note={accessReviewNotes[req.id] || ''}
                  onNoteChange={val => setAccessReviewNotes(prev => ({ ...prev, [req.id]: val }))}
                  onAppend={t => setAccessReviewNotes(prev => ({ ...prev, [req.id]: (prev[req.id] ? prev[req.id] + ' ' : '') + t }))}
                  onApprove={() => reviewAccessRequest(req.id, 'approved')}
                  onDeny={() => reviewAccessRequest(req.id, 'denied')}
                  onViewProvider={() => setViewingUser({ id: req.provider_id, name: req.provider_name || 'Provider' })}
                  onViewPatient={() => setViewingUser({ id: req.patient_id, name: req.patient_name || 'Patient' })}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="bg-gray-100 min-h-screen">
      {viewingUser && (
        <UserDetailModal
          userId={viewingUser.id}
          displayName={viewingUser.name}
          onClose={() => setViewingUser(null)}
        />
      )}
      <main className="p-6">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Compliance & Security</h2>
            <p className="text-gray-600">Monitor compliance status and security metrics</p>
          </div>
          <button
            onClick={generateComplianceReport}
            className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            <Download className="h-4 w-4 mr-2" />
            Export Report
          </button>
        </div>

      {/* Navigation Tabs */}
      <div className="bg-white rounded-lg shadow mb-6">
        <div className="flex space-x-8 px-6">
          {[
            { id: 'overview', name: 'Overview', icon: Shield },
            { id: 'audit', name: 'Audit Trail', icon: Eye },
            { id: 'settings', name: 'Settings', icon: Settings },
            { id: 'retention', name: 'Data Retention', icon: Database },
            { id: 'record-access', name: 'Record Access', icon: FolderOpen },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center py-4 px-1 text-sm font-medium ${
                activeTab === tab.id
                  ? 'border-b-2 border-red-500 text-red-600'
                  : 'border-b-2 border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <tab.icon className="h-4 w-4 mr-2" />
              {tab.name}
            </button>
          ))}
        </div>
      </div>

        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-500"></div>
          </div>
        ) : (
          <>
            {activeTab === 'overview' && renderOverview()}
            {activeTab === 'audit' && renderAuditTrail()}
            {activeTab === 'settings' && renderSettings()}
            {activeTab === 'retention' && renderRetentionPolicies()}
            {activeTab === 'record-access' && renderRecordAccess()}
          </>
        )}
      </main>
    </div>
  );
};

export default AdminCompliance;