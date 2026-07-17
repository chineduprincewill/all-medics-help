import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Lock, Unlock, Search, Filter, Activity, Pill, Thermometer, Heart,
  ShieldCheck, AlertTriangle, User, Phone, Shield, ChevronDown,
  ChevronUp, Send, CheckCircle, XCircle, FileText, Calendar, X, Eye, EyeOff, Image,
  Mic, MicOff,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import { toast } from 'sonner';

// ─── Speech-to-Text Hook ─────────────────────────────────────────────────────

function useSpeechToText(onResult: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  const toggle = useCallback(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) { toast.error('Speech recognition not supported in this browser'); return; }

    if (listening) {
      recognitionRef.current?.stop();
      return;
    }

    const rec = new SpeechRecognition();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = 'en-US';
    rec.onresult = (e: any) => {
      const transcript = Array.from(e.results).map((r: any) => r[0].transcript).join(' ');
      onResult(transcript);
    };
    rec.onerror = () => { setListening(false); };
    rec.onend = () => { setListening(false); };
    rec.start();
    recognitionRef.current = rec;
    setListening(true);
  }, [listening, onResult]);

  return { listening, toggle };
}

// ─── Mic Button ──────────────────────────────────────────────────────────────

function MicButton({ onResult }: { onResult: (t: string) => void }) {
  const { listening, toggle } = useSpeechToText(onResult);
  return (
    <button
      type="button"
      onClick={toggle}
      title={listening ? 'Stop recording' : 'Dictate text'}
      className={`p-1.5 rounded-lg transition-colors ${listening ? 'bg-red-100 text-red-600 animate-pulse' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
    >
      {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
    </button>
  );
}



interface PatientProfile {
  id: string;
  full_name: string;
  date_of_birth: string | null;
  gender: string | null;
  first_name: string;
  last_name: string;
}

interface EmergencyContact {
  id: string;
  name: string;
  relationship: string;
  phone_number: string;
  email: string;
  is_primary: boolean;
}

interface HMOSubscription {
  id: string;
  provider_name: string;
  enrollee_number: string;
  coverage_expiration_date: string;
  subscription_status: string;
  is_primary: boolean;
}

interface VitalSign {
  id: string;
  recorded_at: string;
  systolic_bp: number | null;
  diastolic_bp: number | null;
  heart_rate: number | null;
  temperature: number | null;
  weight: number | null;
  blood_glucose: number | null;
  oxygen_saturation: number | null;
  respiratory_rate: number | null;
  notes: string | null;
  measured_by: string | null;
}

interface Medication {
  id: string;
  name: string;
  dosage: string;
  unit: string;
  frequency: string;
  route: string;
  start_date: string | null;
  end_date: string | null;
  prescribed_by: string | null;
  is_active: boolean;
}

interface Symptom {
  id: string;
  symptom_name: string;
  severity: number;
  body_part: string | null;
  onset_date: string | null;
  description: string | null;
  is_resolved: boolean;
  created_at: string;
}

interface Immunization {
  id: string;
  vaccine_name: string;
  date_administered: string;
  administered_by: string | null;
  dose_number: number | null;
  next_dose_date: string | null;
  notes: string | null;
}

interface Allergy {
  id: string;
  allergen: string;
  category: string | null;
  severity: string | null;
  reaction: string | null;
  diagnosed_by: string | null;
  diagnosed_date: string | null;
  is_active: boolean;
}

interface ClinicalWorkflow {
  id: string;
  provider_id: string;
  visit_type: string;
  status: string;
  priority: string;
  chief_complaint: string | null;
  symptoms: string | null;
  diagnosis: string | null;
  treatment_plan: string | null;
  medications_prescribed: string | null;
  lab_tests_ordered: string | null;
  vital_signs: any | null;
  services: any[];
  notes: string | null;
  follow_up_date: string | null;
  created_at: string;
  provider_profile?: { full_name: string; role?: string };
}

type HealthTab = 'overview' | 'vitals' | 'medications' | 'symptoms' | 'immunizations' | 'allergies' | 'visits';

// ─── Helpers ────────────────────────────────────────────────────────────────

function getAge(dob: string | null): string {
  if (!dob) return '—';
  const diff = Date.now() - new Date(dob).getTime();
  return `${Math.floor(diff / (365.25 * 24 * 60 * 60 * 1000))} years`;
}

function fmtDate(d: string | null) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function highlight(text: string, query: string) {
  if (!query) return <span>{text}</span>;
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return <span>{text}</span>;
  return (
    <span>
      {text.slice(0, idx)}
      <mark className="bg-yellow-200 rounded px-0.5">{text.slice(idx, idx + query.length)}</mark>
      {text.slice(idx + query.length)}
    </span>
  );
}

// ─── PIN Dialog ──────────────────────────────────────────────────────────────

function PinDialog({ patientId, providerId, adminApproved, onSuccess, onClose, onRequestAdmin }: {
  patientId: string;
  providerId: string;
  adminApproved: boolean;
  onSuccess: () => void;
  onClose: () => void;
  onRequestAdmin: () => void;
}) {
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [show, setShow] = useState(false);

  const verify = async () => {
    if (pin.length !== 4) { setError('Enter 4-digit PIN'); return; }
    setLoading(true);
    setError('');
    try {
      const { data, error: fnErr } = await supabase.rpc('verify_health_record_pin', {
        p_patient_id: patientId,
        p_pin: pin,
      });
      if (fnErr) throw fnErr;
      if (data === true) {
        onSuccess();
      } else {
        setError('Incorrect PIN. Ask the patient for their 4-digit health record PIN (default: 0000).');
        setPin('');
      }
    } catch {
      setError('Verification failed. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center">
            <Lock className="w-5 h-5 text-amber-600" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">Unlock Health Records</h3>
            <p className="text-xs text-gray-500">Enter patient PIN or use admin approval</p>
          </div>
          <button onClick={onClose} className="ml-auto text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>

        {/* Admin-approved fast path */}
        {adminApproved && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-xl">
            <p className="text-xs text-green-700 font-medium mb-2 flex items-center gap-1.5">
              <CheckCircle className="w-3.5 h-3.5 flex-shrink-0" />
              Admin has approved your access request for this patient
            </p>
            <button
              onClick={() => { onSuccess(); toast.success('Records unlocked via admin approval'); }}
              className="w-full py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-semibold rounded-lg transition-colors"
            >
              Unlock with Admin Approval
            </button>
          </div>
        )}

        <p className="text-xs text-gray-500 mb-1.5">{adminApproved ? 'Or enter patient PIN' : 'Enter patient PIN'}</p>
        <div className="relative mb-3">
          <input
            type={show ? 'text' : 'password'}
            maxLength={4}
            value={pin}
            onChange={e => { setPin(e.target.value.replace(/\D/g, '')); setError(''); }}
            onKeyDown={e => e.key === 'Enter' && verify()}
            placeholder="0000"
            className="w-full border border-gray-200 rounded-xl px-4 py-3 text-center text-2xl font-mono tracking-[0.5em] focus:outline-none focus:ring-2 focus:ring-amber-400 bg-gray-50"
            autoFocus={!adminApproved}
          />
          <button type="button" onClick={() => setShow(s => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
            {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>

        {error && <p className="text-xs text-red-600 mb-3 text-center">{error}</p>}

        <button onClick={verify} disabled={loading || pin.length !== 4}
          className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-semibold rounded-xl transition-colors disabled:opacity-50 mb-3">
          {loading ? 'Verifying…' : 'Unlock with PIN'}
        </button>

        {!adminApproved && (
          <button onClick={onRequestAdmin}
            className="w-full py-2 text-sm text-gray-500 hover:text-gray-700 transition-colors underline">
            Patient can't provide PIN? Request admin access
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Admin Access Request Dialog ─────────────────────────────────────────────

function AdminRequestDialog({ patientId, patientName, providerId, onClose }: {
  patientId: string;
  patientName: string;
  providerId: string;
  onClose: () => void;
}) {
  const [reason, setReason] = useState('');
  const [urgency, setUrgency] = useState<'routine' | 'urgent' | 'emergency'>('routine');
  const [loading, setLoading] = useState(false);
  const [consent, setConsent] = useState<'accepted' | 'declined' | null>(null);
  const [providerName, setProviderName] = useState('');

  useEffect(() => {
    supabase
      .rpc('get_patient_admin_access_consent', { p_patient_id: patientId })
      .then(({ data }) => setConsent((data as 'accepted' | 'declined') || 'accepted'));

    supabase
      .from('profiles')
      .select('full_name, first_name, last_name')
      .eq('id', providerId)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setProviderName(data.full_name || `${data.first_name || ''} ${data.last_name || ''}`.trim() || '');
        }
      });
  }, [patientId, providerId]);

  const submit = async () => {
    if (!reason.trim()) { toast.error('Please provide a reason'); return; }
    setLoading(true);
    const { error } = await supabase.from('record_access_requests').insert({
      provider_id: providerId,
      patient_id: patientId,
      patient_name: patientName || null,
      provider_name: providerName || null,
      reason: reason.trim(),
      urgency,
    });
    if (error) { toast.error('Failed to submit request'); setLoading(false); return; }
    toast.success('Access request submitted to admin');
    onClose();
  };

  const urgencyColors = { routine: 'bg-gray-100 text-gray-700', urgent: 'bg-amber-100 text-amber-700', emergency: 'bg-red-100 text-red-700' };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${consent === 'declined' ? 'bg-red-100' : 'bg-blue-100'}`}>
            <Shield className={`w-5 h-5 ${consent === 'declined' ? 'text-red-600' : 'text-blue-600'}`} />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">Request Admin Access</h3>
            <p className="text-xs text-gray-500">Admin will review and approve access to locked records</p>
          </div>
          <button onClick={onClose} className="ml-auto text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>

        {consent === null && (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-blue-500" />
          </div>
        )}

        {consent === 'declined' && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-center">
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <Lock className="w-6 h-6 text-red-500" />
            </div>
            <p className="text-sm font-semibold text-red-800 mb-1.5">Access Requests Blocked</p>
            <p className="text-xs text-red-600 leading-relaxed">
              Only the patient can grant access to these health records. The patient has not consented to admin-granted access.
            </p>
            <p className="text-xs text-red-500 mt-2.5">
              Ask the patient to update their consent under Account Settings &rarr; Security.
            </p>
            <button onClick={onClose}
              className="mt-4 w-full py-2.5 border border-red-200 text-red-600 font-medium rounded-xl hover:bg-red-100 transition-colors text-sm">
              Close
            </button>
          </div>
        )}

        {consent === 'accepted' && (
          <>
            <div className="mb-4">
              <label className="block text-xs font-medium text-gray-700 mb-1.5">Urgency Level</label>
              <div className="flex gap-2">
                {(['routine', 'urgent', 'emergency'] as const).map(u => (
                  <button key={u} onClick={() => setUrgency(u)}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-lg border transition-colors capitalize ${urgency === u ? urgencyColors[u] + ' border-transparent' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}>
                    {u}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-5">
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-medium text-gray-700">Reason for Access Request</label>
                <MicButton onResult={t => setReason(prev => prev ? prev + ' ' + t : t)} />
              </div>
              <textarea rows={4} value={reason} onChange={e => setReason(e.target.value)}
                placeholder="Explain why you need access to this patient's locked health records..."
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none bg-gray-50" />
            </div>

            <div className="flex gap-3">
              <button onClick={onClose} className="flex-1 py-2.5 border border-gray-200 text-gray-600 font-medium rounded-xl hover:bg-gray-50 transition-colors text-sm">Cancel</button>
              <button onClick={submit} disabled={loading || !reason.trim()}
                className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transition-colors disabled:opacity-50 flex items-center justify-center gap-2 text-sm">
                <Send className="w-4 h-4" />
                {loading ? 'Submitting…' : 'Submit Request'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Lock Banner ─────────────────────────────────────────────────────────────

function LockBanner({ locked, total, onUnlock }: { locked: number; total: number; onUnlock: () => void }) {
  if (locked === 0) return (
    <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-xl px-4 py-2.5 text-sm text-green-700 font-medium">
      <Unlock className="w-4 h-4" />
      All {total} records unlocked
    </div>
  );
  return (
    <div className="flex items-center justify-between bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5">
      <div className="flex items-center gap-2 text-sm text-amber-700">
        <Lock className="w-4 h-4" />
        <span><strong>{locked}</strong> locked record source{locked !== 1 ? 's' : ''} — ask patient for PIN to unlock</span>
      </div>
      <button onClick={onUnlock}
        className="ml-3 px-3 py-1 bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5">
        <Unlock className="w-3.5 h-3.5" />
        Enter PIN
      </button>
    </div>
  );
}

// ─── Locked Record Placeholder ────────────────────────────────────────────────

function LockedRow({ label, onUnlock }: { label: string; onUnlock: () => void }) {
  return (
    <div className="flex items-center justify-between px-4 py-3 rounded-xl border border-amber-100 bg-amber-50/50 text-sm">
      <div className="flex items-center gap-2 text-amber-700">
        <Lock className="w-4 h-4 flex-shrink-0" />
        <span className="font-medium">{label}</span>
        <span className="text-amber-500 text-xs">— content locked</span>
      </div>
      <button onClick={onUnlock} className="text-xs text-amber-600 font-medium hover:text-amber-800 underline">Unlock</button>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

const PatientRecords = () => {
  const { patientId } = useParams<{ patientId: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  // Data states
  const [patient, setPatient] = useState<PatientProfile | null>(null);
  const [emergencyContacts, setEmergencyContacts] = useState<EmergencyContact[]>([]);
  const [hmoSubscriptions, setHmoSubscriptions] = useState<HMOSubscription[]>([]);
  const [vitals, setVitals] = useState<VitalSign[]>([]);
  const [medications, setMedications] = useState<Medication[]>([]);
  const [symptoms, setSymptoms] = useState<Symptom[]>([]);
  const [immunizations, setImmunizations] = useState<Immunization[]>([]);
  const [allergies, setAllergies] = useState<Allergy[]>([]);
  const [workflows, setWorkflows] = useState<ClinicalWorkflow[]>([]);

  // UI states
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<HealthTab>('overview');
  const [unlocked, setUnlocked] = useState(false);
  const [adminApproved, setAdminApproved] = useState(false);
  const [showPinDialog, setShowPinDialog] = useState(false);
  const [showAdminRequest, setShowAdminRequest] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterProvider, setFilterProvider] = useState('');
  const [filterServiceType, setFilterServiceType] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [sidebarSection, setSidebarSection] = useState<'contacts' | 'hmo' | null>('contacts');

  const currentProviderId = user?.id ?? '';

  // Own workflows (unlocked)
  const ownWorkflows = workflows.filter(w => w.provider_id === currentProviderId);
  // Other providers' workflows (locked)
  const otherWorkflows = workflows.filter(w => w.provider_id !== currentProviderId);

  // Lock status: selfcare data is patient-contributed, locked unless PIN entered
  // Other providers' workflows: locked unless PIN entered
  const hasLockedSources = !unlocked && (vitals.length > 0 || medications.length > 0 || symptoms.length > 0 || immunizations.length > 0 || allergies.length > 0 || otherWorkflows.length > 0);

  const fetchAll = useCallback(async () => {
    if (!patientId) return;
    setLoading(true);
    try {
      const [
        profileRes, ecRes, hmoRes, vitalsRes, medsRes, symptomsRes,
        immunRes, allergyRes, workflowRes,
      ] = await Promise.all([
        supabase.from('profiles').select('id, full_name, first_name, last_name, date_of_birth, gender').eq('id', patientId).single(),
        supabase.from('emergency_contacts').select('*').eq('profile_id', patientId).order('is_primary', { ascending: false }),
        supabase.from('hmo_subscriptions').select('id, provider_name:providers!hmo_subscriptions_provider_id_fkey(full_name), enrollee_number, coverage_expiration_date, subscription_status, is_primary').eq('profile_id', patientId).eq('subscription_status', 'verified'),
        supabase.from('vital_signs').select('*').eq('user_id', patientId).order('recorded_at', { ascending: false }).limit(30),
        supabase.from('medications').select('*').eq('user_id', patientId).order('created_at', { ascending: false }),
        supabase.from('symptoms').select('*').eq('user_id', patientId).order('onset_date', { ascending: false }),
        supabase.from('immunizations').select('*').eq('user_id', patientId).order('date_administered', { ascending: false }),
        supabase.from('allergies').select('*').eq('user_id', patientId).order('created_at', { ascending: false }),
        supabase.from('clinical_workflows').select('id, provider_id, visit_type, status, priority, chief_complaint, symptoms, diagnosis, treatment_plan, medications_prescribed, lab_tests_ordered, services, notes, follow_up_date, created_at, vital_signs, provider_profile:provider_id(full_name)').eq('patient_id', patientId).order('created_at', { ascending: false }),
      ]);

      if (profileRes.data) setPatient(profileRes.data);
      setEmergencyContacts(ecRes.data || []);
      setHmoSubscriptions((hmoRes.data || []).map((h: any) => ({ ...h, provider_name: h.provider_name?.full_name ?? h.provider_name ?? '—' })));
      if (vitalsRes.error) console.error('vital_signs query error:', vitalsRes.error);
      if (medsRes.error) console.error('medications query error:', medsRes.error);
      if (symptomsRes.error) console.error('symptoms query error:', symptomsRes.error);
      if (immunRes.error) console.error('immunizations query error:', immunRes.error);
      if (allergyRes.error) console.error('allergies query error:', allergyRes.error);
      setVitals(vitalsRes.data || []);
      setMedications(medsRes.data || []);
      setSymptoms(symptomsRes.data || []);
      setImmunizations(immunRes.data || []);
      setAllergies(allergyRes.data || []);
      setWorkflows((workflowRes.data || []).map((w: any) => ({ ...w, provider_profile: w.provider_profile })));
    } catch (e) {
      console.error('Error loading PHR:', e);
    } finally {
      setLoading(false);
    }
  }, [patientId]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Subscribe to real-time approval/denial events for this provider+patient
  useEffect(() => {
    if (!patientId || !currentProviderId) return;

    const channel = supabase
      .channel(`access_req_${currentProviderId}_${patientId}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'record_access_requests',
        filter: `provider_id=eq.${currentProviderId}`,
      }, (payload) => {
        if (payload.new.patient_id !== patientId) return;
        if (payload.new.status === 'approved') {
          setAdminApproved(true);
          toast.success('Admin has approved your access request — you can now unlock the records.');
        } else if (payload.new.status === 'denied') {
          setAdminApproved(false);
          toast.error('Admin has denied your access request.');
        }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [patientId, currentProviderId]);

  const onPinSuccess = () => {
    setUnlocked(true);
    setShowPinDialog(false);
    toast.success('Records unlocked successfully');
  };

  // Unique providers for filter
  const providerOptions = Array.from(new Set(workflows.map(w => w.provider_profile?.full_name).filter(Boolean)));
  const serviceTypeOptions = Array.from(new Set(workflows.flatMap(w => (w.services || []).map((s: any) => s.name)).filter(Boolean)));

  // Apply filters on own workflows
  const filteredOwnWorkflows = ownWorkflows.filter(w => {
    const q = searchQuery.toLowerCase();
    const providerMatch = !filterProvider || w.provider_profile?.full_name === filterProvider;
    const typeMatch = !filterServiceType || (w.services || []).some((s: any) => s.name === filterServiceType);
    if (!q && providerMatch && typeMatch) return true;
    const textMatch = !q || [w.chief_complaint, w.diagnosis, w.visit_type, w.notes, ...(w.services || []).map((s: any) => s.name + ' ' + (s.goal || ''))].some(t => t?.toLowerCase().includes(q));
    return textMatch && providerMatch && typeMatch;
  });

  const filteredOtherWorkflows = otherWorkflows.filter(w => {
    if (!unlocked) return true;
    const providerMatch = !filterProvider || w.provider_profile?.full_name === filterProvider;
    const typeMatch = !filterServiceType || (w.services || []).some((s: any) => s.name === filterServiceType);
    return providerMatch && typeMatch;
  });

  // Self-care record text filter (only applies when unlocked)
  function matchesSelfCare(record: any, fields: string[]) {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return fields.some(f => record[f]?.toString().toLowerCase().includes(q));
  }

  const filteredVitals = unlocked ? vitals.filter(v => matchesSelfCare(v, ['notes', 'measured_by'])) : vitals;
  const filteredMeds = unlocked ? medications.filter(m => matchesSelfCare(m, ['name', 'prescribed_by', 'dosage', 'route'])) : medications;
  const filteredSymptoms = unlocked ? symptoms.filter(s => matchesSelfCare(s, ['symptom_name', 'description', 'body_part'])) : symptoms;
  const filteredImmunizations = unlocked ? immunizations.filter(i => matchesSelfCare(i, ['vaccine_name', 'administered_by', 'notes'])) : immunizations;
  const filteredAllergies = unlocked ? allergies.filter(a => matchesSelfCare(a, ['allergen', 'category', 'reaction', 'diagnosed_by'])) : allergies;

  const TABS: { key: HealthTab; label: string; icon: React.ReactNode; count: number }[] = [
    { key: 'overview', label: 'Overview', icon: <Activity className="w-4 h-4" />, count: 0 },
    { key: 'vitals', label: 'Vital Signs', icon: <Heart className="w-4 h-4" />, count: vitals.length },
    { key: 'medications', label: 'Medications', icon: <Pill className="w-4 h-4" />, count: medications.length },
    { key: 'symptoms', label: 'Symptoms', icon: <Thermometer className="w-4 h-4" />, count: symptoms.length },
    { key: 'immunizations', label: 'Immunizations', icon: <ShieldCheck className="w-4 h-4" />, count: immunizations.length },
    { key: 'allergies', label: 'Allergies', icon: <AlertTriangle className="w-4 h-4" />, count: allergies.length },
    { key: 'visits', label: 'Clinical Visits', icon: <FileText className="w-4 h-4" />, count: workflows.length },
  ];

  if (loading) return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <div className="animate-spin rounded-full h-10 w-10 border-2 border-teal-500 border-t-transparent" />
    </div>
  );

  if (!patient) return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50 flex-col gap-3">
      <User className="w-12 h-12 text-gray-300" />
      <p className="text-gray-500">Patient not found</p>
      <button onClick={() => navigate('/patients')} className="text-teal-600 underline text-sm">Back to patients</button>
    </div>
  );

  const renderSelfCareSection = (items: any[], renderFn: (items: any[]) => React.ReactNode, sectionName: string) => {
    if (items.length === 0) return <p className="text-sm text-gray-400 italic py-4">No records</p>;
    if (!unlocked) return <LockedRow label={`${items.length} patient self-reported record${items.length !== 1 ? 's' : ''}`} onUnlock={() => setShowPinDialog(true)} />;
    return renderFn(items);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center gap-4">
          <button onClick={() => navigate('/patients')} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Patient List
          </button>
          <span className="text-gray-300">|</span>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-teal-100 text-teal-700 font-bold text-sm flex items-center justify-center">
              {patient.full_name?.charAt(0) || '?'}
            </div>
            <div>
              <h1 className="font-bold text-gray-900 text-lg leading-tight">{patient.full_name}</h1>
              <p className="text-xs text-gray-500">Patient Health Record</p>
            </div>
          </div>
          {unlocked && (
            <span className="ml-auto flex items-center gap-1.5 text-xs text-green-600 font-medium bg-green-50 px-3 py-1.5 rounded-full border border-green-100">
              <Unlock className="w-3.5 h-3.5" /> Records Unlocked
            </span>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6 flex gap-6">
        {/* ─── Left Sidebar ─────────────────────────────────────────────────── */}
        <div className="w-72 flex-shrink-0 space-y-4">
          {/* Patient card */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <div className="flex flex-col items-center text-center mb-4">
              <div className="w-16 h-16 rounded-full bg-teal-100 text-teal-700 font-bold text-2xl flex items-center justify-center mb-3">
                {patient.full_name?.charAt(0) || '?'}
              </div>
              <h2 className="font-bold text-gray-900 text-base">{patient.full_name}</h2>
              {patient.date_of_birth && (
                <p className="text-xs text-gray-500 mt-0.5">{getAge(patient.date_of_birth)}</p>
              )}
              {patient.gender && (
                <span className="mt-1.5 text-xs font-medium bg-teal-50 text-teal-700 px-3 py-0.5 rounded-full capitalize">{patient.gender}</span>
              )}
            </div>
            <div className="border-t border-gray-100 pt-3 space-y-1.5 text-xs text-gray-600">
              {patient.date_of_birth && (
                <div className="flex justify-between">
                  <span className="font-medium text-gray-500">Date of Birth</span>
                  <span>{fmtDate(patient.date_of_birth)}</span>
                </div>
              )}
              {patient.gender && (
                <div className="flex justify-between">
                  <span className="font-medium text-gray-500">Sex</span>
                  <span className="capitalize">{patient.gender}</span>
                </div>
              )}
            </div>
          </div>

          {/* Emergency Contacts */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <button onClick={() => setSidebarSection(s => s === 'contacts' ? null : 'contacts')}
              className="w-full flex items-center justify-between px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors">
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-teal-600" />
                Emergency Contacts
                <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{emergencyContacts.length}</span>
              </div>
              {sidebarSection === 'contacts' ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
            </button>
            {sidebarSection === 'contacts' && (
              <div className="px-4 pb-4 space-y-3">
                {emergencyContacts.length === 0 ? (
                  <p className="text-xs text-gray-400 italic py-1">No emergency contacts on record</p>
                ) : emergencyContacts.map(ec => (
                  <div key={ec.id} className={`rounded-xl p-3 text-xs ${ec.is_primary ? 'bg-teal-50 border border-teal-100' : 'bg-gray-50'}`}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-gray-800">{ec.name}</span>
                      {ec.is_primary && <span className="text-teal-600 font-medium">Primary</span>}
                    </div>
                    <p className="text-gray-500 capitalize">{ec.relationship}</p>
                    {ec.phone_number && <p className="text-gray-700 mt-0.5 font-mono">{ec.phone_number}</p>}
                    {ec.email && <p className="text-gray-500 truncate">{ec.email}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* HMO / Insurance */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <button onClick={() => setSidebarSection(s => s === 'hmo' ? null : 'hmo')}
              className="w-full flex items-center justify-between px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-600" />
                Insurance / HMO
                <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{hmoSubscriptions.length}</span>
              </div>
              {sidebarSection === 'hmo' ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
            </button>
            {sidebarSection === 'hmo' && (
              <div className="px-4 pb-4 space-y-3">
                {hmoSubscriptions.length === 0 ? (
                  <p className="text-xs text-gray-400 italic py-1">No insurance information on record</p>
                ) : hmoSubscriptions.map(hmo => (
                  <div key={hmo.id} className={`rounded-xl p-3 text-xs ${hmo.is_primary ? 'bg-blue-50 border border-blue-100' : 'bg-gray-50'}`}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-gray-800">{hmo.provider_name}</span>
                      {hmo.is_primary && <span className="text-blue-600 font-medium">Primary</span>}
                    </div>
                    <p className="text-gray-500 font-mono">#{hmo.enrollee_number}</p>
                    {hmo.coverage_expiration_date && (
                      <p className="text-gray-500 mt-0.5">Expires: {fmtDate(hmo.coverage_expiration_date)}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Lock status */}
          <div className={`rounded-xl p-3.5 text-xs font-medium flex items-center gap-2 ${unlocked ? 'bg-green-50 text-green-700 border border-green-100' : 'bg-amber-50 text-amber-700 border border-amber-100'}`}>
            {unlocked ? <><Unlock className="w-4 h-4" /> All records unlocked</> : <><Lock className="w-4 h-4" /> Some records locked</>}
          </div>
        </div>

        {/* ─── Main Content ──────────────────────────────────────────────────── */}
        <div className="flex-1 min-w-0 space-y-4">
          {/* Search + Filters + Unlock bar */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 space-y-3">
            <div className="flex items-center gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input type="text" placeholder="Search within unlocked records..."
                  value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-400 bg-gray-50" />
              </div>
              <button onClick={() => setShowFilters(f => !f)}
                className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-xl border transition-colors ${showFilters ? 'bg-teal-50 border-teal-200 text-teal-700' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
                <Filter className="w-4 h-4" />
                Filters
                {(filterProvider || filterServiceType) && <span className="w-2 h-2 rounded-full bg-teal-500" />}
              </button>
            </div>

            {showFilters && (
              <div className="grid grid-cols-2 gap-3 pt-1 border-t border-gray-100">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Healthcare Provider</label>
                  <select value={filterProvider} onChange={e => setFilterProvider(e.target.value)}
                    className="w-full text-sm border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-teal-400 bg-gray-50">
                    <option value="">All Providers</option>
                    {providerOptions.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Service Type</label>
                  <select value={filterServiceType} onChange={e => setFilterServiceType(e.target.value)}
                    className="w-full text-sm border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-teal-400 bg-gray-50">
                    <option value="">All Service Types</option>
                    {serviceTypeOptions.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                {(filterProvider || filterServiceType) && (
                  <button onClick={() => { setFilterProvider(''); setFilterServiceType(''); }}
                    className="col-span-2 text-xs text-gray-500 hover:text-gray-700 text-left underline">Clear filters</button>
                )}
              </div>
            )}

            <LockBanner
              locked={unlocked ? 0 : (vitals.length + medications.length + symptoms.length + immunizations.length + allergies.length > 0 ? 1 : 0) + otherWorkflows.length}
              total={workflows.length + 5}
              onUnlock={() => setShowPinDialog(true)}
            />
            {!unlocked && adminApproved && (
              <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-xl px-4 py-2.5">
                <div className="flex items-center gap-2 text-sm text-green-700">
                  <CheckCircle className="w-4 h-4 flex-shrink-0" />
                  <span>Admin has approved your access — unlock without a PIN</span>
                </div>
                <button onClick={() => setShowPinDialog(true)}
                  className="ml-3 px-3 py-1 bg-green-600 hover:bg-green-700 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5">
                  <Unlock className="w-3.5 h-3.5" />
                  Unlock Now
                </button>
              </div>
            )}
          </div>

          {/* Tabs */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="flex overflow-x-auto border-b border-gray-100 scrollbar-hide">
              {TABS.map(tab => (
                <button key={tab.key} onClick={() => setActiveTab(tab.key)}
                  className={`flex items-center gap-2 px-4 py-3.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors flex-shrink-0 ${activeTab === tab.key ? 'border-teal-500 text-teal-700 bg-teal-50/50' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}>
                  {tab.icon}
                  {tab.label}
                  {tab.count > 0 && (
                    <span className={`text-xs px-1.5 py-0.5 rounded-full font-semibold ${activeTab === tab.key ? 'bg-teal-100 text-teal-700' : 'bg-gray-100 text-gray-500'}`}>{tab.count}</span>
                  )}
                </button>
              ))}
            </div>

            <div className="p-5">
              {/* ── Overview ── */}
              {activeTab === 'overview' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {[
                    { label: 'Vital Signs', value: vitals.length, icon: <Heart className="w-5 h-5 text-red-500" />, tab: 'vitals' as HealthTab },
                    { label: 'Medications', value: medications.length, icon: <Pill className="w-5 h-5 text-blue-500" />, tab: 'medications' as HealthTab },
                    { label: 'Symptoms', value: symptoms.length, icon: <Thermometer className="w-5 h-5 text-orange-500" />, tab: 'symptoms' as HealthTab },
                    { label: 'Immunizations', value: immunizations.length, icon: <ShieldCheck className="w-5 h-5 text-green-500" />, tab: 'immunizations' as HealthTab },
                    { label: 'Allergies', value: allergies.length, icon: <AlertTriangle className="w-5 h-5 text-amber-500" />, tab: 'allergies' as HealthTab },
                    { label: 'Clinical Visits', value: workflows.length, icon: <FileText className="w-5 h-5 text-gray-500" />, tab: 'visits' as HealthTab },
                  ].map(card => (
                    <button key={card.tab} onClick={() => setActiveTab(card.tab)}
                      className="bg-gray-50 hover:bg-teal-50 border border-gray-100 hover:border-teal-200 rounded-xl p-4 text-left transition-colors group">
                      <div className="flex items-center justify-between mb-2">
                        {card.icon}
                        {!unlocked && card.tab !== 'visits' && card.value > 0 && <Lock className="w-3.5 h-3.5 text-amber-400" />}
                      </div>
                      <p className="text-2xl font-bold text-gray-900">{card.value}</p>
                      <p className="text-xs text-gray-500 mt-0.5 group-hover:text-teal-600 transition-colors">{card.label}</p>
                    </button>
                  ))}
                </div>
              )}

              {/* ── Vital Signs ── */}
              {activeTab === 'vitals' && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 mb-1">
                    <Lock className="w-3.5 h-3.5 text-amber-400" />
                    <span className="text-xs text-gray-400">Self-reported by patient</span>
                  </div>
                  {renderSelfCareSection(filteredVitals, items => (
                    <div className="space-y-3">
                      {items.map(v => (
                        <div key={v.id} className="border border-gray-100 rounded-xl p-4 bg-gray-50/50">
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-xs text-gray-500 flex items-center gap-1"><Calendar className="w-3.5 h-3.5" />{fmtDate(v.recorded_at)}</span>
                            {v.measured_by && <span className="text-xs text-gray-400">Measured by: {highlight(v.measured_by, searchQuery)}</span>}
                          </div>
                          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                            {v.systolic_bp && v.diastolic_bp && <div className="text-xs"><p className="text-gray-500">Blood Pressure</p><p className="font-semibold text-gray-900">{v.systolic_bp}/{v.diastolic_bp} mmHg</p></div>}
                            {v.heart_rate && <div className="text-xs"><p className="text-gray-500">Heart Rate</p><p className="font-semibold text-gray-900">{v.heart_rate} bpm</p></div>}
                            {v.temperature && <div className="text-xs"><p className="text-gray-500">Temperature</p><p className="font-semibold text-gray-900">{v.temperature}°C</p></div>}
                            {v.weight && <div className="text-xs"><p className="text-gray-500">Weight</p><p className="font-semibold text-gray-900">{v.weight} kg</p></div>}
                            {v.oxygen_saturation && <div className="text-xs"><p className="text-gray-500">SpO₂</p><p className="font-semibold text-gray-900">{v.oxygen_saturation}%</p></div>}
                            {v.blood_glucose && <div className="text-xs"><p className="text-gray-500">Blood Glucose</p><p className="font-semibold text-gray-900">{v.blood_glucose} mg/dL</p></div>}
                            {v.respiratory_rate && <div className="text-xs"><p className="text-gray-500">Resp. Rate</p><p className="font-semibold text-gray-900">{v.respiratory_rate}/min</p></div>}
                          </div>
                          {v.notes && <p className="text-xs text-gray-600 mt-2 italic">{highlight(v.notes, searchQuery)}</p>}
                        </div>
                      ))}
                    </div>
                  ), 'Vital Signs')}
                </div>
              )}

              {/* ── Medications ── */}
              {activeTab === 'medications' && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 mb-1">
                    <Lock className="w-3.5 h-3.5 text-amber-400" />
                    <span className="text-xs text-gray-400">Self-reported by patient</span>
                  </div>
                  {renderSelfCareSection(filteredMeds, items => (
                    <div className="space-y-3">
                      {items.map(m => (
                        <div key={m.id} className={`border rounded-xl p-4 ${m.is_active ? 'border-green-100 bg-green-50/30' : 'border-gray-100 bg-gray-50/50'}`}>
                          <div className="flex items-start justify-between">
                            <div>
                              <p className="font-semibold text-gray-900 text-sm">{highlight(m.name, searchQuery)}</p>
                              <p className="text-xs text-gray-500 mt-0.5">{m.dosage} {m.unit} · {m.frequency.replace(/_/g, ' ')} · {m.route}</p>
                            </div>
                            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${m.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                              {m.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </div>
                          {m.prescribed_by && <p className="text-xs text-gray-400 mt-1.5">Prescribed by: {highlight(m.prescribed_by, searchQuery)}</p>}
                          {(m.start_date || m.end_date) && (
                            <p className="text-xs text-gray-400 mt-0.5">
                              {m.start_date && `Started: ${fmtDate(m.start_date)}`}
                              {m.start_date && m.end_date ? '  ·  ' : ''}
                              {m.end_date && `Ends: ${fmtDate(m.end_date)}`}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  ), 'Medications')}
                </div>
              )}

              {/* ── Symptoms ── */}
              {activeTab === 'symptoms' && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 mb-1">
                    <Lock className="w-3.5 h-3.5 text-amber-400" />
                    <span className="text-xs text-gray-400">Self-reported by patient</span>
                  </div>
                  {renderSelfCareSection(filteredSymptoms, items => (
                    <div className="space-y-3">
                      {items.map(s => (
                        <div key={s.id} className={`border rounded-xl p-4 ${s.is_resolved ? 'border-green-100 bg-green-50/20' : 'border-orange-100 bg-orange-50/20'}`}>
                          <div className="flex items-start justify-between">
                            <div>
                              <p className="font-semibold text-gray-900 text-sm">{highlight(s.symptom_name, searchQuery)}</p>
                              {s.body_part && <p className="text-xs text-gray-500">Location: {highlight(s.body_part, searchQuery)}</p>}
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-gray-500">Severity</span>
                              <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${s.severity >= 8 ? 'bg-red-100 text-red-700' : s.severity >= 5 ? 'bg-orange-100 text-orange-700' : 'bg-yellow-100 text-yellow-700'}`}>{s.severity}/10</span>
                              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${s.is_resolved ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                                {s.is_resolved ? 'Resolved' : 'Ongoing'}
                              </span>
                            </div>
                          </div>
                          {s.onset_date && <p className="text-xs text-gray-400 mt-1">Onset: {fmtDate(s.onset_date)}</p>}
                          {s.description && <p className="text-xs text-gray-600 mt-1.5">{highlight(s.description, searchQuery)}</p>}
                        </div>
                      ))}
                    </div>
                  ), 'Symptoms')}
                </div>
              )}

              {/* ── Immunizations ── */}
              {activeTab === 'immunizations' && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 mb-1">
                    <Lock className="w-3.5 h-3.5 text-amber-400" />
                    <span className="text-xs text-gray-400">Self-reported by patient</span>
                  </div>
                  {renderSelfCareSection(filteredImmunizations, items => (
                    <div className="space-y-3">
                      {items.map(i => (
                        <div key={i.id} className="border border-green-100 rounded-xl p-4 bg-green-50/20">
                          <div className="flex items-start justify-between">
                            <div>
                              <p className="font-semibold text-gray-900 text-sm">{highlight(i.vaccine_name, searchQuery)}</p>
                              {i.dose_number && <p className="text-xs text-gray-500">Dose {i.dose_number}</p>}
                            </div>
                            <span className="text-xs text-gray-500">{fmtDate(i.date_administered)}</span>
                          </div>
                          {i.administered_by && <p className="text-xs text-gray-400 mt-1.5">Administered by: {highlight(i.administered_by, searchQuery)}</p>}
                          {i.next_dose_date && <p className="text-xs text-teal-600 mt-0.5">Next dose: {fmtDate(i.next_dose_date)}</p>}
                          {i.notes && <p className="text-xs text-gray-500 mt-1 italic">{highlight(i.notes, searchQuery)}</p>}
                        </div>
                      ))}
                    </div>
                  ), 'Immunizations')}
                </div>
              )}

              {/* ── Allergies ── */}
              {activeTab === 'allergies' && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 mb-1">
                    <Lock className="w-3.5 h-3.5 text-amber-400" />
                    <span className="text-xs text-gray-400">Self-reported by patient</span>
                  </div>
                  {renderSelfCareSection(filteredAllergies, items => (
                    <div className="space-y-3">
                      {items.map(a => (
                        <div key={a.id} className={`border rounded-xl p-4 ${a.is_active ? 'border-red-100 bg-red-50/20' : 'border-gray-100 bg-gray-50/50'}`}>
                          <div className="flex items-start justify-between">
                            <div>
                              <p className="font-semibold text-gray-900 text-sm">{highlight(a.allergen, searchQuery)}</p>
                              {a.category && <p className="text-xs text-gray-500 capitalize">{a.category}</p>}
                            </div>
                            <div className="flex items-center gap-2">
                              {a.severity && (
                                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${a.severity === 'severe' ? 'bg-red-100 text-red-700' : a.severity === 'moderate' ? 'bg-orange-100 text-orange-700' : 'bg-yellow-100 text-yellow-700'}`}>
                                  {a.severity}
                                </span>
                              )}
                              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${a.is_active ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-500'}`}>
                                {a.is_active ? 'Active' : 'Inactive'}
                              </span>
                            </div>
                          </div>
                          {a.reaction && <p className="text-xs text-gray-600 mt-1.5">Reaction: {highlight(a.reaction, searchQuery)}</p>}
                          {a.diagnosed_by && <p className="text-xs text-gray-400 mt-0.5">Diagnosed by: {highlight(a.diagnosed_by, searchQuery)}</p>}
                        </div>
                      ))}
                    </div>
                  ), 'Allergies')}
                </div>
              )}

              {/* ── Clinical Visits ── */}
              {activeTab === 'visits' && (
                <div className="space-y-4">
                  {/* Own visits */}
                  {filteredOwnWorkflows.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 mb-3">
                        <CheckCircle className="w-4 h-4 text-teal-500" />
                        <h3 className="text-sm font-semibold text-gray-700">Your Clinical Records ({filteredOwnWorkflows.length})</h3>
                      </div>
                      <div className="space-y-3">
                        {filteredOwnWorkflows.map(w => (
                          <VisitCard key={w.id} workflow={w} searchQuery={searchQuery} />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Other providers' visits */}
                  {otherWorkflows.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 mb-3">
                        {unlocked ? <Unlock className="w-4 h-4 text-green-500" /> : <Lock className="w-4 h-4 text-amber-400" />}
                        <h3 className="text-sm font-semibold text-gray-700">Other Providers' Records ({filteredOtherWorkflows.length})</h3>
                        {!unlocked && <span className="text-xs text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-100">Locked</span>}
                      </div>
                      <div className="space-y-3">
                        {filteredOtherWorkflows.map(w =>
                          unlocked
                            ? <VisitCard key={w.id} workflow={w} searchQuery={searchQuery} />
                            : <LockedRow key={w.id}
                                label={`${w.visit_type} visit · ${w.provider_profile?.full_name || 'Unknown Provider'} · ${fmtDate(w.created_at)}`}
                                onUnlock={() => setShowPinDialog(true)} />
                        )}
                      </div>
                    </div>
                  )}

                  {workflows.length === 0 && (
                    <div className="text-center py-10">
                      <FileText className="w-10 h-10 text-gray-200 mx-auto mb-3" />
                      <p className="text-gray-400 text-sm">No clinical visits recorded</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Dialogs */}
      {showPinDialog && (
        <PinDialog
          patientId={patientId!}
          providerId={currentProviderId}
          adminApproved={adminApproved}
          onSuccess={onPinSuccess}
          onClose={() => setShowPinDialog(false)}
          onRequestAdmin={() => { setShowPinDialog(false); setShowAdminRequest(true); }}
        />
      )}
      {showAdminRequest && (
        <AdminRequestDialog
          patientId={patientId!}
          patientName={patient?.full_name || ''}
          providerId={currentProviderId}
          onClose={() => setShowAdminRequest(false)}
        />
      )}
    </div>
  );
};

// ─── Visit Card ───────────────────────────────────────────────────────────────

function ServiceDetail({ s, searchQuery }: { s: any; searchQuery: string }) {
  const d = s.data || {};
  const name: string = s.name || '';

  const row = (label: string, value: any) => {
    if (!value && value !== 0) return null;
    const strVal = String(value);
    return (
      <div key={label} className="flex gap-2 text-xs">
        <span className="text-gray-500 font-medium min-w-[120px] flex-shrink-0">{label}:</span>
        <span className="text-gray-800">{searchQuery ? highlight(strVal, searchQuery) : strVal}</span>
      </div>
    );
  };

  const statusColor = (st: string) =>
    st === 'resulted' || st === 'collected' ? 'bg-green-100 text-green-700'
    : st === 'pending' ? 'bg-amber-100 text-amber-700'
    : st === 'cancelled' ? 'bg-gray-100 text-gray-400 line-through'
    : 'bg-gray-100 text-gray-500';

  const renderVitals = () => (
    <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 mt-1.5">
      {d.bp && row('Blood Pressure', `${d.bp} mmHg`)}
      {d.pulse && row('Pulse / Heart Rate', `${d.pulse} bpm`)}
      {d.temp && row('Temperature', `${d.temp}°C`)}
      {d.weight && row('Weight', `${d.weight} kg`)}
      {d.height && row('Height', `${d.height} cm`)}
      {d.spo2 && row('SpO₂', `${d.spo2}%`)}
      {d.rr && row('Resp. Rate', `${d.rr}/min`)}
      {d.blood_glucose && row('Blood Glucose', `${d.blood_glucose} mg/dL`)}
      {d.notes && <div className="col-span-2">{row('Notes', d.notes)}</div>}
    </div>
  );

  const renderMedication = () => {
    const items: any[] = Array.isArray(d.prescription_items) ? d.prescription_items : [];
    if (items.length === 0) return <p className="text-xs text-gray-400 italic mt-1">No prescription items recorded</p>;
    return (
      <div className="mt-1.5 space-y-2">
        {items.map((med: any, i: number) => (
          <div key={med.id || i} className={`pl-3 border-l-2 ${med.status === 'cancelled' ? 'border-gray-200 opacity-60' : 'border-blue-200'} space-y-0.5`}>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-gray-800">{med.name}</span>
              {med.status && <span className={`text-xs px-1.5 py-0.5 rounded-full capitalize ${statusColor(med.status)}`}>{med.status}</span>}
            </div>
            {row('Dosage', med.dosage)}
            {row('Frequency', med.frequency?.replace(/_/g, ' '))}
            {row('Route', med.route)}
            {row('Prescribed by', med.prescribed_by)}
            {row('Start Date', med.start_date ? fmtDate(med.start_date) : null)}
            {row('End Date', med.end_date ? fmtDate(med.end_date) : null)}
            {med.notes && <p className="text-gray-500 italic text-xs">{med.notes}</p>}
          </div>
        ))}
      </div>
    );
  };

  const renderLabTests = () => {
    const requests: any[] = Array.isArray(d.lab_requests) ? d.lab_requests : [];
    return (
      <div className="mt-1.5 space-y-1.5">
        {d.lab_tests && row('Test Summary', d.lab_tests)}
        {d.notes && row('Notes', d.notes)}
        {requests.length > 0 && (
          <div className="space-y-1.5 mt-1">
            {requests.map((t: any, i: number) => (
              <div key={t.id || i} className={`pl-3 border-l-2 ${t.status === 'cancelled' ? 'border-gray-200 opacity-60' : 'border-purple-200'} space-y-0.5`}>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-gray-800">{t.name}</span>
                  {t.status && <span className={`text-xs px-1.5 py-0.5 rounded-full capitalize ${statusColor(t.status)}`}>{t.status}</span>}
                </div>
                {t.category && <span className="text-gray-400 text-xs">{t.category}</span>}
                {t.result_value && <p className="text-gray-700 font-medium">Result: {t.result_value}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderProcedure = () => (
    <div className="mt-1.5 space-y-1">
      {row('Procedure', d.procedure_name)}
      {row('Notes', d.notes)}
      {Array.isArray(d.procedure_files) && d.procedure_files.length > 0 && (
        <div className="mt-2">
          <p className="text-xs text-gray-500 font-medium mb-1">Files ({d.procedure_files.length})</p>
          <div className="grid grid-cols-3 gap-2">
            {d.procedure_files.map((f: any, i: number) => {
              const url = typeof f === 'string' ? f : f.url;
              const isPdf = url?.toLowerCase().endsWith('.pdf');
              return (
                <a key={i} href={url} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-xs text-teal-600 hover:text-teal-800 bg-teal-50 rounded-lg p-2 truncate">
                  {isPdf ? <FileText className="w-4 h-4 flex-shrink-0" /> : <Image className="w-4 h-4 flex-shrink-0" />}
                  <span className="truncate">{typeof f === 'object' && f.name ? f.name : `File ${i + 1}`}</span>
                </a>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );

  const renderHospital = () => (
    <div className="mt-1.5 space-y-1">
      {row('Hospital', d.hospital_name)}
      {row('Admission Date', d.admission_date ? fmtDate(d.admission_date) : null)}
      {row('Discharge Date', d.discharge_date ? fmtDate(d.discharge_date) : null)}
      {row('Admission Status', d.admission_status)}
      {row('Ward/Unit', d.ward)}
      {d.admission_notes && row('Admission Notes', d.admission_notes)}
      {d.discharge_notes && row('Discharge Notes', d.discharge_notes)}
    </div>
  );

  const renderTransport = () => (
    <div className="mt-1.5 space-y-1">
      {row('Transport Type', d.transport_type)}
      {row('Origin', d.origin)}
      {row('Destination', d.destination)}
      {row('Date', d.transport_date ? fmtDate(d.transport_date) : null)}
      {row('Notes', d.notes)}
    </div>
  );

  const renderGeneric = () => {
    const skip = new Set(['id', 'status', 'name', 'goal', 'due_date', 'follow_up_date', 'additional_notes']);
    const entries = Object.entries(d).filter(([k, v]) => !skip.has(k) && v !== null && v !== undefined && v !== '' && !Array.isArray(v));
    if (entries.length === 0) return null;
    return (
      <div className="mt-1.5 space-y-1">
        {entries.map(([k, v]) => row(k.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()), String(v)))}
      </div>
    );
  };

  const hasVitalsContent = name === 'Check Vital Signs' || name === 'Vital Signs';
  const hasMedContent = name === 'Prescribe Medications' || name === 'Medication';
  const hasLabContent = name === 'Order Laboratory Tests' || name === 'Laboratory Tests';
  const hasProcContent = name === 'Procedure';
  const hasHospContent = name === 'Hospital Admission and Discharge' || name === 'Hospital Admission';
  const hasTransContent = name === 'Medical Transport';

  const details = hasVitalsContent ? renderVitals()
    : hasMedContent ? renderMedication()
    : hasLabContent ? renderLabTests()
    : hasProcContent ? renderProcedure()
    : hasHospContent ? renderHospital()
    : hasTransContent ? renderTransport()
    : renderGeneric();

  return (
    <div className={`rounded-xl p-3 text-xs border ${s.status === 'done' ? 'bg-green-50/60 border-green-100' : 'bg-white border-gray-100'}`}>
      <div className="flex items-center gap-2 mb-1">
        {s.status === 'done'
          ? <CheckCircle className="w-3.5 h-3.5 text-green-500 flex-shrink-0" />
          : <XCircle className="w-3.5 h-3.5 text-gray-300 flex-shrink-0" />}
        <span className="font-semibold text-gray-800">{name}</span>
        <div className="ml-auto flex items-center gap-2 flex-shrink-0">
          {s.status === 'done' && (s.completed_at || s.due_date) && (
            <span className="flex items-center gap-1 text-green-600 font-medium">
              <Calendar className="w-3 h-3" />
              Completed {fmtDate((s.completed_at || s.due_date)!)}
            </span>
          )}
          <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${s.status === 'done' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{s.status}</span>
        </div>
      </div>
      {s.goal && <p className="text-gray-500 mb-1 ml-5">Purpose: {searchQuery ? highlight(s.goal, searchQuery) : s.goal}</p>}
      {details && <div className="ml-5 mt-1 border-t border-gray-100 pt-2">{details}</div>}
      <div className="ml-5 mt-1 space-y-0.5">
        {s.additional_notes && <p className="text-gray-500 italic">{searchQuery ? highlight(s.additional_notes, searchQuery) : s.additional_notes}</p>}
        {s.status !== 'done' && s.due_date && <p className="text-gray-400 flex items-center gap-1"><Calendar className="w-3 h-3" />Due: {fmtDate(s.due_date)}</p>}
        {s.follow_up_date && <p className="text-teal-600 flex items-center gap-1"><Calendar className="w-3 h-3" />Follow-up: {fmtDate(s.follow_up_date)}</p>}
      </div>
    </div>
  );
}

function VisitCard({ workflow, searchQuery }: { workflow: ClinicalWorkflow; searchQuery: string }) {
  const [expanded, setExpanded] = useState(false);
  const services = workflow.services || [];
  const doneCount = services.filter((s: any) => s.status === 'done').length;

  return (
    <div className="border border-gray-100 rounded-xl overflow-hidden">
      <button onClick={() => setExpanded(e => !e)}
        className="w-full flex items-center gap-4 px-4 py-3.5 hover:bg-gray-50 transition-colors text-left">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-gray-900">{workflow.visit_type}</span>
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${workflow.status === 'completed' ? 'bg-green-100 text-green-700' : workflow.status === 'active' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-500'}`}>{workflow.status}</span>
            {workflow.priority && workflow.priority !== 'routine' && (
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${workflow.priority === 'urgent' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>{workflow.priority}</span>
            )}
          </div>
          <div className="flex items-center gap-3 mt-0.5 text-xs text-gray-500">
            <span>{workflow.provider_profile?.full_name || 'Provider'}</span>
            <span>·</span>
            <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{fmtDate(workflow.created_at)}</span>
            {services.length > 0 && <span>· {doneCount}/{services.length} services done</span>}
          </div>
        </div>
        {expanded ? <ChevronUp className="w-4 h-4 text-gray-400 flex-shrink-0" /> : <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0" />}
      </button>

      {expanded && (
        <div className="border-t border-gray-100 px-4 py-4 bg-gray-50/30 space-y-4">
          {/* Clinical summary fields */}
          {(workflow.chief_complaint || workflow.symptoms || workflow.diagnosis || workflow.treatment_plan || workflow.medications_prescribed || workflow.lab_tests_ordered) && (
            <div className="bg-white rounded-xl border border-gray-100 p-3 space-y-2.5">
              {workflow.chief_complaint && (
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-0.5">Chief Complaint</p>
                  <p className="text-sm text-gray-800">{searchQuery ? highlight(workflow.chief_complaint, searchQuery) : workflow.chief_complaint}</p>
                </div>
              )}
              {workflow.symptoms && (
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-0.5">Presenting Symptoms</p>
                  <p className="text-sm text-gray-800 whitespace-pre-line">{searchQuery ? highlight(workflow.symptoms, searchQuery) : workflow.symptoms}</p>
                </div>
              )}
              {workflow.diagnosis && (
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-0.5">Diagnosis</p>
                  <p className="text-sm text-gray-800">{searchQuery ? highlight(workflow.diagnosis, searchQuery) : workflow.diagnosis}</p>
                </div>
              )}
              {workflow.treatment_plan && (
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-0.5">Treatment Plan</p>
                  <p className="text-sm text-gray-800 whitespace-pre-line">{searchQuery ? highlight(workflow.treatment_plan, searchQuery) : workflow.treatment_plan}</p>
                </div>
              )}
              {workflow.medications_prescribed && (
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-0.5">Medications Prescribed</p>
                  <p className="text-sm text-gray-800 whitespace-pre-line">{searchQuery ? highlight(workflow.medications_prescribed, searchQuery) : workflow.medications_prescribed}</p>
                </div>
              )}
              {workflow.lab_tests_ordered && (
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-0.5">Lab Tests Ordered</p>
                  <p className="text-sm text-gray-800 whitespace-pre-line">{searchQuery ? highlight(workflow.lab_tests_ordered, searchQuery) : workflow.lab_tests_ordered}</p>
                </div>
              )}
            </div>
          )}

          {/* Service reports */}
          {services.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Service Reports ({services.length})</p>
              <div className="space-y-2">
                {services.map((s: any) => (
                  <ServiceDetail key={s.id || s.name} s={s} searchQuery={searchQuery} />
                ))}
              </div>
            </div>
          )}

          {/* Notes and follow-up */}
          {workflow.notes && (
            <div className="bg-white rounded-xl border border-gray-100 p-3">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-0.5">Visit Notes</p>
              <p className="text-sm text-gray-600 italic whitespace-pre-line">{searchQuery ? highlight(workflow.notes, searchQuery) : workflow.notes}</p>
            </div>
          )}
          {workflow.follow_up_date && (
            <p className="text-xs text-teal-600 flex items-center gap-1.5 font-medium"><Calendar className="w-3.5 h-3.5" />Follow-up scheduled: {fmtDate(workflow.follow_up_date)}</p>
          )}
        </div>
      )}
    </div>
  );
}

export default PatientRecords;
