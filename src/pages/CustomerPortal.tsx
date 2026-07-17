import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { supabase } from '../lib/supabase';
import { PrescriptionList } from '../components/PrescriptionList';
import { Calendar, FileText, User, Clock, Heart, Video, ClipboardCheck, Users, Plus, ShieldAlert, AlertCircle, CheckCircle, XCircle, CreditCard as Edit3, Download, X, Filter, ChevronDown, ChevronUp, LogIn, ExternalLink, DollarSign, Play, Square, Timer, Mic, MicOff, Pencil, Trash2, ListOrdered } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { AppointmentModal } from '../components/AppointmentModal';
import { AppointmentModificationResponseModal } from '../components/AppointmentModificationResponseModal';
import MyOrders from '../components/MyOrders';

// ─── Speech-to-text ────────────────────────────────────────────────────────────
function useSpeechToText(onResult: (t: string) => void) {
  const [listening, setListening] = useState(false);
  const ref = useRef<any>(null);
  const toggle = useCallback(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { toast.error('Speech recognition not supported'); return; }
    if (listening) { ref.current?.stop(); return; }
    const rec = new SR();
    rec.continuous = true; rec.interimResults = false; rec.lang = 'en-US';
    rec.onresult = (e: any) => onResult(Array.from(e.results).map((r: any) => r[0].transcript).join(' '));
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start(); ref.current = rec; setListening(true);
  }, [listening, onResult]);
  return { listening, toggle };
}

interface ModificationOption {
  date: string;
  time: string;
  type: string;
  notes: string;
}

interface PaymentLink {
  url: string;
  title: string;
  required: boolean;
  paid: boolean;
}

interface Appointment {
  id: string;
  date: string;
  time: string;
  type: string;
  status: string;
  notes: string | null;
  provider_response: string;
  provider_reason: string | null;
  modification_options: ModificationOption[] | null;
  customer_response: string | null;
  venue: string | null;
  urgency: string | null;
  patient_checked_in_at: string | null;
  provider_checked_in_at: string | null;
  started_at: string | null;
  ended_at: string | null;
  duration_minutes: number | null;
  payment_links: PaymentLink[] | null;
  confirmation_notes: string | null;
  provider: {
    full_name: string;
    specialization: string | null;
  };
  id: string;
  medication_name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
  status: string;
  start_date: string;
  end_date: string | null;
  refills: number;
  refills_remaining: number;
}

interface MedicalRecord {
  id: string;
  diagnosis: string;
  treatment: string;
  prescription: string;
  notes: string;
  date: string;
  provider: {
    full_name: string;
  };
}

interface ClinicalWorkflow {
  id: string;
  visit_type: string;
  status: string;
  chief_complaint: string | null;
  diagnosis: string | null;
  treatment_plan: string | null;
  medications_prescribed: string | null;
  services: any[];
  notes: string | null;
  follow_up_date: string | null;
  created_at: string;
  provider_profile: { id: string; full_name: string; specialization: string | null } | null;
}

interface WaitlistEntry {
  id: string;
  requested_date: string;
  requested_time: string;
  appointment_type: string;
  venue: string | null;
  urgency: string | null;
  notes: string | null;
  status: string;
  created_at: string;
  offered_date: string | null;
  offered_time: string | null;
  offer_notes: string | null;
  provider: { id: string; full_name: string; specialization: string | null } | null;
}

// ─── Cancel / Reschedule Modal ─────────────────────────────────────────────────
interface CancelRescheduleModalProps {
  mode: 'cancel' | 'reschedule';
  appointment: { id: string; type: string; date: string; time: string; provider: { full_name: string } };
  note: string;
  onNoteChange: (v: string) => void;
  rescheduleDate: string;
  rescheduleTime: string;
  onDateChange: (v: string) => void;
  onTimeChange: (v: string) => void;
  saving: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

function CancelRescheduleModal({
  mode, appointment, note, onNoteChange, rescheduleDate, rescheduleTime,
  onDateChange, onTimeChange, saving, onCancel, onConfirm,
}: CancelRescheduleModalProps) {
  const noteSpeech = useSpeechToText((t) => onNoteChange((note + ' ' + t).trim()));
  const isReschedule = mode === 'reschedule';
  const today = new Date().toISOString().split('T')[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/50" onClick={onCancel} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md z-10">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h3 className={`text-lg font-semibold ${isReschedule ? 'text-blue-700' : 'text-red-700'}`}>
            {isReschedule ? 'Reschedule Appointment' : 'Cancel Appointment'}
          </h3>
          <button onClick={onCancel} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="bg-gray-50 rounded-lg px-4 py-3 text-sm text-gray-700">
            <p className="font-semibold">{appointment.type}</p>
            <p className="text-gray-500 mt-0.5">with {appointment.provider.full_name}</p>
            <p className="text-gray-400 text-xs mt-0.5">
              {format(new Date(appointment.date), 'MMM d, yyyy')} at {appointment.time.slice(0, 5)}
            </p>
          </div>

          {isReschedule && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">New Date</label>
                <input
                  type="date"
                  min={today}
                  value={rescheduleDate}
                  onChange={(e) => onDateChange(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">New Time</label>
                <input
                  type="time"
                  value={rescheduleTime}
                  onChange={(e) => onTimeChange(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              {isReschedule ? 'Reason for rescheduling (optional)' : 'Reason for cancellation (optional)'}
            </label>
            <div className="relative">
              <textarea
                rows={3}
                value={note}
                onChange={(e) => onNoteChange(e.target.value)}
                placeholder={isReschedule ? 'Let your provider know why you need to reschedule...' : 'Let your provider know why you\'re cancelling...'}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 pr-10 text-sm resize-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none"
              />
              <button
                type="button"
                onClick={noteSpeech.toggle}
                className={`absolute right-2 top-2 p-1.5 rounded-full transition-colors ${
                  noteSpeech.listening ? 'bg-red-100 text-red-600 animate-pulse' : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
                }`}
                title={noteSpeech.listening ? 'Stop recording' : 'Dictate note'}
              >
                {noteSpeech.listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {!isReschedule && (
            <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">
              This action cannot be undone. The provider will be notified.
            </p>
          )}
          {isReschedule && (
            <p className="text-xs text-blue-600 bg-blue-50 rounded-lg px-3 py-2">
              The appointment will be moved back to pending and the provider will need to re-confirm.
            </p>
          )}
        </div>

        <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-100">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
          >
            Go Back
          </button>
          <button
            onClick={onConfirm}
            disabled={saving || (isReschedule && (!rescheduleDate || !rescheduleTime))}
            className={`flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
              isReschedule ? 'bg-blue-600 hover:bg-blue-700' : 'bg-red-600 hover:bg-red-700'
            }`}
          >
            {saving && <span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />}
            {isReschedule ? 'Confirm Reschedule' : 'Cancel Appointment'}
          </button>
        </div>
      </div>
    </div>
  );
}

const CustomerPortal = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [clinicalWorkflows, setClinicalWorkflows] = useState<ClinicalWorkflow[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAppointmentModalOpen, setIsAppointmentModalOpen] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [modificationAppt, setModificationAppt] = useState<Appointment | null>(null);
  const [isDownloadDialogOpen, setIsDownloadDialogOpen] = useState(false);
  const [downloadFilters, setDownloadFilters] = useState({
    period: 'all' as 'all' | '3m' | '6m' | '1y' | 'custom',
    dateFrom: '',
    dateTo: '',
    provider: 'all',
  });
  const [providerSearch, setProviderSearch] = useState('');
  const [showProviderDropdown, setShowProviderDropdown] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const providerInputRef = useRef<HTMLInputElement>(null);
  const [appointmentsOpen, setAppointmentsOpen] = useState(true);
  const [prescriptionsOpen, setPrescriptionsOpen] = useState(true);
  const [waitlistOpen, setWaitlistOpen] = useState(true);
  const [waitlist, setWaitlist] = useState<WaitlistEntry[]>([]);

  // Cancel / reschedule modal state
  const [actionAppt, setActionAppt] = useState<Appointment | null>(null);
  const [actionMode, setActionMode] = useState<'cancel' | 'reschedule' | null>(null);
  const [actionNote, setActionNote] = useState('');
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('');
  const [actionSaving, setActionSaving] = useState(false);

  useEffect(() => {
    if (user) {
      fetchUserData();
      checkVerificationStatus();
    }
  }, [user]);

  useEffect(() => {
    if (!user?.id) return;
    const channel = supabase
      .channel('waitlist-changes')
      .on('postgres_changes', {
        event: 'DELETE',
        schema: 'public',
        table: 'appointment_waitlist',
        filter: `patient_id=eq.${user.id}`,
      }, payload => {
        setWaitlist(prev => prev.filter(w => w.id !== payload.old.id));
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user?.id]);

  const checkVerificationStatus = async () => {
    if (!user?.id) return;

    const { data } = await supabase
      .from('profiles')
      .select('verification_status')
      .eq('id', user.id)
      .single();

    setIsVerified(data?.verification_status === 'verified');
  };

  const fetchUserData = async () => {
    try {
      setLoading(true);

      // Fetch appointments
      const { data: appointmentsData, error: appointmentsError } = await supabase
        .from('appointments')
        .select(`
          id, date, time, type, status, notes,
          provider_response, provider_reason, modification_options, customer_response,
          venue, urgency, patient_checked_in_at, provider_checked_in_at,
          started_at, ended_at, duration_minutes, payment_links, confirmation_notes,
          profiles!appointments_provider_id_fkey (full_name, specialization)
        `)
        .eq('patient_id', user?.id)
        .order('date', { ascending: true })
        .order('time', { ascending: true });

      if (appointmentsError) throw appointmentsError;
      const mappedAppointments = (appointmentsData || []).map((a: Record<string, unknown>) => ({
        ...a,
        provider: (a.profiles as { full_name: string; specialization: string | null } | null) ?? { full_name: 'Unknown Provider', specialization: null },
      }));
      setAppointments(mappedAppointments as Appointment[]);

      // Fetch prescriptions from the medications table (populated by providers via clinical workflows)
      const { data: prescriptionsData, error: prescriptionsError } = await supabase
        .from('medications')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });

      if (prescriptionsError) throw prescriptionsError;
      const mappedPrescriptions = (prescriptionsData || []).map((m: Record<string, unknown>) => ({
        id: m.id as string,
        medication_name: m.name as string,
        dosage: m.dosage as string,
        frequency: (m.frequency as string).replace(/_/g, ' '),
        duration: m.end_date ? `Until ${new Date(m.end_date as string).toLocaleDateString()}` : 'Ongoing',
        instructions: (m.instructions as string) || '',
        status: m.is_active ? 'active' : 'inactive',
        start_date: m.start_date as string,
        end_date: (m.end_date as string) || null,
        refills: (m.refills_remaining as number) ?? 0,
        refills_remaining: (m.refills_remaining as number) ?? 0,
      }));
      setPrescriptions(mappedPrescriptions);

      // Fetch medical records
      const { data: recordsData, error: recordsError } = await supabase
        .from('medical_records')
        .select(`
          id,
          diagnosis,
          treatment,
          prescription,
          notes,
          date,
          profiles!medical_records_provider_id_fkey (
            full_name
          )
        `)
        .eq('patient_id', user?.id)
        .order('date', { ascending: false });

      if (recordsError) throw recordsError;
      const mappedRecords = (recordsData || []).map((r: Record<string, unknown>) => ({
        ...r,
        provider: (r.profiles as { full_name: string } | null) ?? { full_name: 'Unknown Provider' },
      }));
      setRecords(mappedRecords as MedicalRecord[]);

      // Fetch clinical workflows (same source as Patient Health Record)
      const { data: workflowData } = await supabase
        .from('clinical_workflows')
        .select('id, visit_type, status, chief_complaint, diagnosis, treatment_plan, medications_prescribed, services, notes, follow_up_date, created_at, provider_profile:provider_id(id, full_name, specialization)')
        .eq('patient_id', user?.id)
        .order('created_at', { ascending: false });

      setClinicalWorkflows((workflowData || []).map((w: any) => ({
        ...w,
        provider_profile: w.provider_profile ?? null,
      })));

      // Fetch waitlist entries
      const { data: waitlistData } = await supabase
        .from('appointment_waitlist')
        .select('id, requested_date, requested_time, appointment_type, venue, urgency, notes, status, created_at, offered_date, offered_time, offer_notes, provider:provider_id(id, full_name, specialization)')
        .eq('patient_id', user?.id)
        .order('created_at', { ascending: false });

      setWaitlist((waitlistData || []).map((w: any) => ({ ...w, provider: w.provider ?? null })));

    } catch (error) {
      console.error('Error fetching user data:', error);
      toast.error('Failed to fetch user data');
    } finally {
      setLoading(false);
    }
  };

  const handlePatientCheckIn = async (appointmentId: string) => {
    try {
      const { error } = await supabase
        .from('appointments')
        .update({ patient_checked_in_at: new Date().toISOString() })
        .eq('id', appointmentId);
      if (error) throw error;
      toast.success('Checked in successfully');
      await fetchUserData();
    } catch (error) {
      toast.error('Failed to check in');
    }
  };

  const openAction = (appt: Appointment, mode: 'cancel' | 'reschedule') => {
    setActionAppt(appt);
    setActionMode(mode);
    setActionNote('');
    setRescheduleDate(appt.date);
    setRescheduleTime(appt.time.slice(0, 5));
  };

  const closeAction = () => {
    setActionAppt(null);
    setActionMode(null);
    setActionNote('');
    setRescheduleDate('');
    setRescheduleTime('');
  };

  const handleCancelAppointment = async () => {
    if (!actionAppt) return;
    try {
      setActionSaving(true);
      const { error } = await supabase
        .from('appointments')
        .update({
          status: 'cancelled',
          customer_response: 'cancelled',
          ...(actionNote ? { provider_reason: actionNote } : {}),
        })
        .eq('id', actionAppt.id);
      if (error) throw error;
      toast.success('Appointment cancelled');
      closeAction();
      await fetchUserData();
    } catch (error) {
      toast.error('Failed to cancel appointment');
    } finally {
      setActionSaving(false);
    }
  };

  const handleRescheduleAppointment = async () => {
    if (!actionAppt || !rescheduleDate || !rescheduleTime) return;
    try {
      setActionSaving(true);
      const { error } = await supabase
        .from('appointments')
        .update({
          date: rescheduleDate,
          time: rescheduleTime,
          notes: actionNote || actionAppt.notes,
          provider_response: 'pending',
          customer_response: null,
        })
        .eq('id', actionAppt.id);
      if (error) throw error;
      toast.success('Reschedule request sent to provider');
      closeAction();
      await fetchUserData();
    } catch (error) {
      toast.error('Failed to reschedule appointment');
    } finally {
      setActionSaving(false);
    }
  };

  const handlePrescriptionRefill = async (prescriptionId: string) => {
    try {
      const prescription = prescriptions.find(p => p.id === prescriptionId);
      if (!prescription || prescription.refills_remaining <= 0) return;

      const { error } = await supabase
        .from('prescriptions')
        .update({
          refills_remaining: prescription.refills_remaining - 1
        })
        .eq('id', prescriptionId);

      if (error) throw error;
      await fetchUserData();
      toast.success('Prescription refill requested');
    } catch (error) {
      console.error('Error refilling prescription:', error);
      toast.error('Failed to request refill');
    }
  };

  // Unique providers from clinical workflows (same source as PHR)
  const uniqueProviders: { id: string; full_name: string; specialization: string | null }[] = Array.from(
    new Map(
      clinicalWorkflows
        .filter(w => w.provider_profile)
        .map(w => [w.provider_profile!.id, w.provider_profile!])
    ).values()
  );

  // Filtered providers for the combobox
  const filteredProviders = uniqueProviders.filter(p =>
    !providerSearch || p.full_name.toLowerCase().includes(providerSearch.toLowerCase())
  );

  const selectedProviderName = downloadFilters.provider === 'all'
    ? ''
    : uniqueProviders.find(p => p.id === downloadFilters.provider)?.full_name ?? '';

  const handleDownloadRecords = async () => {
    try {
      setIsDownloading(true);

      const today = new Date();
      let workflows = [...clinicalWorkflows];

      // Date filter
      let fromDate = '';
      let toDate = downloadFilters.dateTo;
      if (downloadFilters.period === '3m') {
        fromDate = new Date(today.getFullYear(), today.getMonth() - 3, today.getDate()).toISOString();
      } else if (downloadFilters.period === '6m') {
        fromDate = new Date(today.getFullYear(), today.getMonth() - 6, today.getDate()).toISOString();
      } else if (downloadFilters.period === '1y') {
        fromDate = new Date(today.getFullYear() - 1, today.getMonth(), today.getDate()).toISOString();
      } else if (downloadFilters.period === 'custom') {
        fromDate = downloadFilters.dateFrom ? new Date(downloadFilters.dateFrom).toISOString() : '';
      }
      if (fromDate) workflows = workflows.filter(w => w.created_at >= fromDate);
      if (toDate) workflows = workflows.filter(w => w.created_at.split('T')[0] <= toDate);

      // Provider filter
      if (downloadFilters.provider !== 'all') {
        workflows = workflows.filter(w => w.provider_profile?.id === downloadFilters.provider);
      }

      if (workflows.length === 0) {
        toast.error('No records found for the selected filters');
        return;
      }

      const fmtDate = (d: string) =>
        new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

      const lines: string[] = [
        'PATIENT HEALTH RECORD — CLINICAL VISITS REPORT',
        `Generated: ${format(new Date(), 'MMMM d, yyyy')}`,
        `Patient Account: ${user?.email}`,
        '='.repeat(60),
        '',
      ];

      workflows.forEach((w, i) => {
        lines.push(`Visit ${i + 1}: ${w.visit_type}`);
        lines.push(`Date: ${fmtDate(w.created_at)}`);
        lines.push(`Provider: ${w.provider_profile?.full_name ?? 'Unknown'}`);
        lines.push(`Status: ${w.status}`);
        if (w.chief_complaint) lines.push(`Chief Complaint: ${w.chief_complaint}`);
        if (w.diagnosis) lines.push(`Diagnosis: ${w.diagnosis}`);
        if (w.treatment_plan) lines.push(`Treatment Plan: ${w.treatment_plan}`);
        if (w.medications_prescribed) lines.push(`Medications Prescribed: ${w.medications_prescribed}`);

        const services = w.services || [];
        if (services.length > 0) {
          lines.push('');
          lines.push('Services:');
          services.forEach((s: any) => {
            const completionDate = s.status === 'done' ? (s.completed_at || s.due_date) : null;
            lines.push(`  • ${s.name} [${s.status}]${completionDate ? ` — Completed ${fmtDate(completionDate)}` : ''}`);
            if (s.goal) lines.push(`    Purpose: ${s.goal}`);
            const d = s.data || {};
            if (s.name === 'Check Vital Signs') {
              if (d.bp) lines.push(`    BP: ${d.bp} mmHg`);
              if (d.pulse) lines.push(`    Pulse: ${d.pulse} bpm`);
              if (d.temp) lines.push(`    Temp: ${d.temp}°C`);
              if (d.weight) lines.push(`    Weight: ${d.weight} kg`);
              if (d.spo2) lines.push(`    SpO₂: ${d.spo2}%`);
              if (d.height) lines.push(`    Height: ${d.height} cm`);
            } else if (s.name === 'Prescribe Medications') {
              (d.prescription_items || []).forEach((m: any) => {
                if (m.status === 'cancelled') return;
                lines.push(`    - ${m.name} ${m.dosage} ${m.frequency?.replace(/_/g, ' ')} (${m.route}) by ${m.prescribed_by}`);
                if (m.notes) lines.push(`      Note: ${m.notes}`);
              });
            } else if (s.name === 'Order Laboratory Tests') {
              (d.lab_requests || []).forEach((t: any) => {
                const res = t.result_value ? ` → ${t.result_value}` : '';
                lines.push(`    - ${t.name} [${t.status}]${res}`);
              });
            } else if (s.name === 'Procedure') {
              if (d.procedure_name) lines.push(`    Procedure: ${d.procedure_name}`);
              if (d.notes) lines.push(`    Notes: ${d.notes}`);
            }
            if (s.additional_notes) lines.push(`    Notes: ${s.additional_notes}`);
          });
        }

        if (w.notes) lines.push(`Notes: ${w.notes}`);
        if (w.follow_up_date) lines.push(`Follow-up: ${fmtDate(w.follow_up_date)}`);
        lines.push('-'.repeat(40));
        lines.push('');
      });

      const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `patient-health-record-${format(new Date(), 'yyyy-MM-dd')}.txt`;
      a.click();
      URL.revokeObjectURL(url);

      toast.success(`Downloaded ${workflows.length} visit record${workflows.length !== 1 ? 's' : ''}`);
      setIsDownloadDialogOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Download failed');
    } finally {
      setIsDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-green-500"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">My Healthcare Dashboard</h1>
        <p className="text-gray-600 mt-2">Welcome back, {user?.user_metadata?.full_name || user?.email}</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <Calendar className="h-10 w-10 text-blue-600" />
            <div className="ml-4">
              <h3 className="text-gray-500 text-sm">Upcoming Appointments</h3>
              <p className="text-2xl font-semibold text-gray-900">
                {appointments.filter(a => a.status === 'scheduled').length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <FileText className="h-10 w-10 text-green-600" />
            <div className="ml-4">
              <h3 className="text-gray-500 text-sm">Active Prescriptions</h3>
              <p className="text-2xl font-semibold text-gray-900">
                {prescriptions.filter(p => p.status === 'active').length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <User className="h-10 w-10 text-purple-600" />
            <div className="ml-4">
              <h3 className="text-gray-500 text-sm">Healthcare Providers</h3>
              <p className="text-2xl font-semibold text-gray-900">
                {new Set(appointments.map(a => a.provider.full_name)).size}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <Clock className="h-10 w-10 text-orange-600" />
            <div className="ml-4">
              <h3 className="text-gray-500 text-sm">Next Appointment</h3>
              <p className="text-sm font-semibold text-gray-900">
                {appointments.find(a => a.status === 'scheduled')
                  ? format(
                      new Date(appointments.find(a => a.status === 'scheduled')!.date),
                      'MMM d, yyyy'
                    )
                  : 'No upcoming appointments'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content Area */}
        <div className="lg:col-span-2 space-y-8">
          {/* Appointments Section */}
          <div className="bg-white rounded-lg shadow">
            <div
              role="button"
              tabIndex={0}
              onClick={() => setAppointmentsOpen(o => !o)}
              onKeyDown={e => e.key === 'Enter' && setAppointmentsOpen(o => !o)}
              className="w-full flex justify-between items-center p-6 border-b border-gray-200 hover:bg-gray-50 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <h2 className="text-xl font-semibold text-gray-900">Appointments</h2>
                <span className="text-xs font-medium bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                  {appointments.filter(a => a.status !== 'cancelled').length}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={e => { e.stopPropagation(); setIsAppointmentModalOpen(true); }}
                  className="text-green-600 hover:text-green-700 flex items-center text-sm font-medium"
                >
                  <Plus className="h-5 w-5 mr-1" />
                  Schedule
                </button>
                {appointmentsOpen ? <ChevronUp className="h-5 w-5 text-gray-400" /> : <ChevronDown className="h-5 w-5 text-gray-400" />}
              </div>
            </div>
            {appointmentsOpen && (
              <div className="p-6">
                <div className="space-y-4 max-h-96 overflow-y-auto pr-1">
                  {appointments
                    .filter(a => a.status !== 'cancelled')
                    .map((appointment) => {
                      const isModified = appointment.provider_response === 'modified' && !appointment.customer_response;
                      const isPending = appointment.provider_response === 'pending';
                      const isAccepted = appointment.provider_response === 'accepted';
                      const isDeclined = appointment.provider_response === 'declined';
                      const isInProgress = appointment.status === 'in_progress';
                      const isCompleted = appointment.status === 'completed';
                      const isTelemedicine = appointment.venue === 'telemedicine' || appointment.venue === 'remote_telemedicine';

                      const venueLabel = appointment.venue === 'in_clinic' || appointment.venue === 'onsite_clinic' ? 'In-Clinic'
                        : appointment.venue === 'house_call' || appointment.venue === 'onsite_housecall' ? 'House Call'
                        : (appointment.venue === 'telemedicine' || appointment.venue === 'remote_telemedicine') ? 'Telemedicine'
                        : appointment.venue ?? null;

                      return (
                        <div key={appointment.id} className={`rounded-xl border p-4 transition-all ${
                          isModified ? 'border-amber-300 bg-amber-50' :
                          isInProgress ? 'border-blue-300 bg-blue-50' :
                          isPending ? 'border-gray-200 bg-gray-50' :
                          isAccepted ? 'border-green-200 bg-green-50' :
                          isDeclined ? 'border-red-200 bg-red-50' :
                          isCompleted ? 'border-gray-200 bg-white' :
                          'border-gray-200 bg-white'
                        }`}>
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap mb-1">
                                <h4 className="text-sm font-semibold text-gray-900">{appointment.type}</h4>
                                {isPending && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                                    <AlertCircle className="w-3 h-3" /> Awaiting response
                                  </span>
                                )}
                                {isAccepted && !isInProgress && !isCompleted && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                    <CheckCircle className="w-3 h-3" /> Confirmed
                                  </span>
                                )}
                                {isInProgress && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                    <Play className="w-3 h-3" /> In Progress
                                  </span>
                                )}
                                {isCompleted && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                                    <CheckCircle className="w-3 h-3" /> Completed
                                  </span>
                                )}
                                {isDeclined && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                    <XCircle className="w-3 h-3" /> Declined
                                  </span>
                                )}
                                {isModified && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                                    <Edit3 className="w-3 h-3" /> Modified — action needed
                                  </span>
                                )}
                              </div>

                              <p className="text-sm text-gray-500">
                                with {appointment.provider.full_name}
                                {appointment.provider.specialization && (
                                  <span className="text-gray-400"> · {appointment.provider.specialization}</span>
                                )}
                                {venueLabel && (
                                  <>
                                    {' · '}
                                    {isTelemedicine ? (
                                      <button
                                        onClick={() => navigate('/telemedicine')}
                                        className="text-blue-600 hover:text-blue-800 hover:underline font-medium inline-flex items-center gap-0.5"
                                      >
                                        <Video className="w-3 h-3" /> Telemedicine
                                      </button>
                                    ) : venueLabel}
                                  </>
                                )}
                              </p>

                              <p className="text-xs text-gray-500 mt-0.5">
                                {format(new Date(appointment.date), 'MMM d, yyyy')} at {appointment.time.slice(0, 5)}
                              </p>

                              {appointment.urgency && appointment.urgency !== 'routine' && (
                                <span className={`inline-block mt-1 px-2 py-0.5 rounded text-xs font-medium capitalize ${
                                  appointment.urgency === 'emergency' ? 'bg-red-100 text-red-800' : 'bg-orange-100 text-orange-800'
                                }`}>
                                  {appointment.urgency}
                                </span>
                              )}

                              {(isDeclined || isModified) && appointment.provider_reason && (
                                <p className="text-xs text-gray-600 mt-1 italic">"{appointment.provider_reason}"</p>
                              )}

                              {/* Provider check-in info */}
                              {appointment.provider_checked_in_at && (
                                <p className="text-xs text-teal-700 mt-1.5 flex items-center gap-1">
                                  <LogIn className="w-3 h-3" />
                                  Provider checked in at {format(new Date(appointment.provider_checked_in_at), 'h:mm a')}
                                </p>
                              )}

                              {/* Start / End / Duration */}
                              {appointment.started_at && (
                                <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-gray-600">
                                  <span className="flex items-center gap-1">
                                    <Play className="w-3 h-3 text-blue-500" />
                                    Started {format(new Date(appointment.started_at), 'h:mm a')}
                                  </span>
                                  {appointment.ended_at && (
                                    <span className="flex items-center gap-1">
                                      <Square className="w-3 h-3 text-red-500" />
                                      Ended {format(new Date(appointment.ended_at), 'h:mm a')}
                                    </span>
                                  )}
                                  {appointment.duration_minutes != null && (
                                    <span className="flex items-center gap-1">
                                      <Timer className="w-3 h-3 text-gray-400" />
                                      {appointment.duration_minutes} min
                                    </span>
                                  )}
                                </div>
                              )}

                              {/* Confirmation notes */}
                              {appointment.confirmation_notes && isAccepted && (
                                <p className="text-xs text-gray-600 mt-1.5 bg-white border border-gray-200 rounded p-2">
                                  <span className="font-medium">Provider note:</span> {appointment.confirmation_notes}
                                </p>
                              )}

                              {/* Payment links */}
                              {isAccepted && appointment.payment_links && appointment.payment_links.length > 0 && (
                                <div className="mt-2 space-y-1.5">
                                  <p className="text-xs font-medium text-gray-700 flex items-center gap-1">
                                    <DollarSign className="w-3 h-3" /> Payment Links
                                  </p>
                                  {appointment.payment_links.map((link: PaymentLink, i: number) => (
                                    <div key={i} className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg border text-xs ${
                                      link.paid ? 'bg-green-50 border-green-200' : 'bg-white border-gray-200'
                                    }`}>
                                      <div className="flex items-center gap-1.5 min-w-0">
                                        {link.paid
                                          ? <CheckCircle className="w-3 h-3 text-green-600 flex-shrink-0" />
                                          : <DollarSign className="w-3 h-3 text-gray-400 flex-shrink-0" />}
                                        <span className="truncate font-medium text-gray-800">{link.title}</span>
                                        {link.required && !link.paid && (
                                          <span className="text-red-600 font-semibold flex-shrink-0">*</span>
                                        )}
                                      </div>
                                      {link.paid ? (
                                        <span className="text-green-700 font-semibold flex-shrink-0">Paid</span>
                                      ) : (
                                        <a
                                          href={link.url}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="flex items-center gap-1 text-blue-600 hover:text-blue-800 font-medium flex-shrink-0"
                                        >
                                          Pay <ExternalLink className="w-3 h-3" />
                                        </a>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>

                            <div className="flex flex-col items-end gap-2 flex-shrink-0">
                              {!isDeclined && !isPending && !appointment.patient_checked_in_at && !isCompleted && (
                                <button
                                  onClick={() => handlePatientCheckIn(appointment.id)}
                                  className="px-3 py-1.5 bg-teal-600 text-white text-xs font-semibold rounded-lg hover:bg-teal-700 transition-colors flex items-center gap-1"
                                >
                                  <LogIn className="w-3 h-3" /> Check In
                                </button>
                              )}
                              {!isDeclined && !isPending && appointment.patient_checked_in_at && !isCompleted && (
                                <span className="text-xs text-teal-700 font-medium flex items-center gap-1">
                                  <CheckCircle className="w-3 h-3" /> Checked in
                                </span>
                              )}
                              {!isCompleted && !isInProgress && (isPending || isAccepted || appointment.provider_response === 'modified') && (
                                <>
                                  <button
                                    onClick={() => openAction(appointment, 'reschedule')}
                                    className="px-3 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-1"
                                  >
                                    <Pencil className="w-3 h-3" /> Reschedule
                                  </button>
                                  <button
                                    onClick={() => openAction(appointment, 'cancel')}
                                    className="px-3 py-1.5 bg-red-600 text-white text-xs font-semibold rounded-lg hover:bg-red-700 transition-colors flex items-center gap-1"
                                  >
                                    <Trash2 className="w-3 h-3" /> Cancel
                                  </button>
                                </>
                              )}
                              {isModified && (
                                <button
                                  onClick={() => setModificationAppt(appointment)}
                                  className="flex-shrink-0 px-3 py-1.5 bg-amber-600 text-white text-xs font-semibold rounded-lg hover:bg-amber-700 transition-colors"
                                >
                                  View & Respond
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  {appointments.filter(a => a.status !== 'cancelled').length === 0 && (
                    <p className="text-sm text-gray-400 text-center py-4">No appointments yet.</p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Recent Medical Records */}
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-semibold text-gray-900">Medical Records</h2>
                <button
                  onClick={() => setIsDownloadDialogOpen(true)}
                  className="text-green-600 hover:text-green-700 flex items-center gap-1 text-sm font-medium transition-colors"
                >
                  <Download className="h-4 w-4" />
                  Download
                </button>
              </div>
            </div>
            <div className="p-6">
              <div className="space-y-6">
                {records.slice(0, 3).map((record) => (
                  <div key={record.id} className="border-b border-gray-200 pb-6 last:border-0 last:pb-0">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center">
                        <FileText className="h-5 w-5 text-green-600 mr-2" />
                        <h3 className="text-lg font-medium text-gray-900">{record.diagnosis}</h3>
                      </div>
                      <div className="text-sm text-gray-500">
                        {format(new Date(record.date), 'MMM d, yyyy')}
                      </div>
                    </div>
                    
                    {record.treatment && (
                      <div className="mb-3">
                        <h4 className="text-sm font-medium text-gray-700 mb-1">Treatment Plan</h4>
                        <p className="text-sm text-gray-600">{record.treatment}</p>
                      </div>
                    )}
                    
                    <div className="text-sm text-gray-500 mt-2">
                      Provider: {record.provider.full_name}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Waitlist */}
          {waitlist.length > 0 && (
          <div className="bg-white rounded-lg shadow">
            <button
              type="button"
              onClick={() => setWaitlistOpen(o => !o)}
              className="w-full flex justify-between items-center p-6 border-b border-gray-200 hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <ListOrdered className="h-5 w-5 text-amber-500" />
                <h2 className="text-xl font-semibold text-gray-900">Appointment Waitlist</h2>
                <span className="text-xs font-medium bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
                  {waitlist.filter(w => w.status === 'waiting' || w.status === 'offered').length} active
                </span>
              </div>
              {waitlistOpen ? <ChevronUp className="h-5 w-5 text-gray-400" /> : <ChevronDown className="h-5 w-5 text-gray-400" />}
            </button>
            {waitlistOpen && (
              <div className="p-6">
                <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                  {waitlist.map(entry => {
                    const statusColors: Record<string, string> = {
                      waiting: 'bg-amber-100 text-amber-800',
                      offered: 'bg-blue-100 text-blue-800',
                      accepted: 'bg-green-100 text-green-800',
                      declined: 'bg-red-100 text-red-800',
                      expired: 'bg-gray-100 text-gray-500',
                    };
                    return (
                      <div key={entry.id} className="rounded-xl border border-gray-200 p-4 bg-gray-50">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <span className="text-sm font-semibold text-gray-900">
                                {entry.provider?.full_name || 'Unknown Provider'}
                              </span>
                              {entry.provider?.specialization && (
                                <span className="text-xs text-gray-500">{entry.provider.specialization}</span>
                              )}
                              <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${statusColors[entry.status] || 'bg-gray-100 text-gray-600'}`}>
                                {entry.status}
                              </span>
                            </div>
                            <p className="text-xs text-gray-600">
                              {entry.appointment_type} · {format(new Date(entry.requested_date), 'MMM d, yyyy')} at {entry.requested_time.slice(0, 5)}
                              {entry.venue ? ` · ${entry.venue === 'in_clinic' || entry.venue === 'onsite_clinic' ? 'In-Clinic' : entry.venue === 'house_call' || entry.venue === 'onsite_housecall' ? 'House Call' : entry.venue === 'telemedicine' || entry.venue === 'remote_telemedicine' ? 'Telemedicine' : entry.venue}` : ''}
                            </p>
                            {entry.notes && (
                              <p className="text-xs text-gray-400 mt-0.5 italic">"{entry.notes}"</p>
                            )}
                            {entry.status === 'offered' && (
                              <div className="mt-1.5 p-2 bg-blue-50 rounded-lg border border-blue-100">
                                {(entry.offered_date || entry.offered_time) ? (
                                  <>
                                    <p className="text-xs font-semibold text-blue-700">Offered slot (modified)</p>
                                    <p className="text-xs text-blue-600 mt-0.5">
                                      {entry.offered_date ? format(new Date(entry.offered_date), 'MMM d, yyyy') : format(new Date(entry.requested_date), 'MMM d, yyyy')} at {(entry.offered_time || entry.requested_time).slice(0, 5)}
                                    </p>
                                    {entry.offer_notes && (
                                      <p className="text-xs text-blue-500 mt-0.5 italic">"{entry.offer_notes}"</p>
                                    )}
                                  </>
                                ) : (
                                  <p className="text-xs text-blue-600 font-medium">A slot has been offered — accept to confirm your appointment.</p>
                                )}
                              </div>
                            )}
                          </div>
                          <div className="flex gap-2 flex-shrink-0">
                            {entry.status === 'offered' && (
                              <button
                                onClick={async () => {
                                  const finalDate = entry.offered_date || entry.requested_date;
                                  const finalTime = entry.offered_time || entry.requested_time;
                                  const { error: apptError } = await supabase.from('appointments').insert([{
                                    patient_id: user?.id,
                                    provider_id: entry.provider?.id,
                                    date: finalDate,
                                    time: finalTime,
                                    type: entry.appointment_type,
                                    notes: entry.notes,
                                    status: 'scheduled',
                                    provider_response: 'accepted',
                                    venue: entry.venue,
                                    urgency: entry.urgency,
                                  }]);
                                  if (apptError) { toast.error('Failed to accept slot'); return; }
                                  await supabase.from('appointment_waitlist').delete().eq('id', entry.id);
                                  toast.success('Appointment confirmed!');
                                  fetchUserData();
                                }}
                                className="text-xs bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded-lg font-medium transition-colors"
                              >
                                Accept
                              </button>
                            )}
                            {(entry.status === 'waiting' || entry.status === 'offered') && (
                              <button
                                onClick={async () => {
                                  await supabase.from('appointment_waitlist').delete().eq('id', entry.id);
                                  setWaitlist(prev => prev.filter(w => w.id !== entry.id));
                                  toast.success('Removed from waitlist');
                                }}
                                className="text-xs text-red-500 hover:text-red-700 font-medium"
                              >
                                Decline
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
          )}

          {/* Active Prescriptions */}
          <div className="bg-white rounded-lg shadow">
            <button
              type="button"
              onClick={() => setPrescriptionsOpen(o => !o)}
              className="w-full flex justify-between items-center p-6 border-b border-gray-200 hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <h2 className="text-xl font-semibold text-gray-900">Active Prescriptions</h2>
                <span className="text-xs font-medium bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                  {prescriptions.filter(p => p.status === 'active').length}
                </span>
              </div>
              {prescriptionsOpen ? <ChevronUp className="h-5 w-5 text-gray-400" /> : <ChevronDown className="h-5 w-5 text-gray-400" />}
            </button>
            {prescriptionsOpen && (
              <div className="p-6">
                <div className="max-h-[480px] overflow-y-auto pr-1">
                  <PrescriptionList
                    prescriptions={prescriptions.filter(p => p.status === 'active')}
                    onRefill={handlePrescriptionRefill}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions Sidebar */}
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">Quick Actions</h2>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                {/* Self-Care */}
                <button
                  onClick={() => navigate('/self-care')}
                  className="w-full flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <div className="flex items-center">
                    <Heart className="h-5 w-5 text-pink-600" />
                    <span className="ml-3 text-sm font-medium text-gray-900">Self-Care Resources</span>
                  </div>
                  <Plus className="h-5 w-5 text-gray-400" />
                </button>

                {/* Telemedicine */}
                <button
                  onClick={() => isVerified ? navigate('/telemedicine') : toast.error('Verification required for telemedicine access')}
                  className={`w-full flex items-center justify-between p-4 rounded-lg transition-all border ${
                    isVerified
                      ? 'bg-gradient-to-br from-blue-50 to-purple-50 hover:shadow-md border-blue-100'
                      : 'bg-gray-50 border-gray-200 cursor-not-allowed opacity-60'
                  }`}
                >
                  <div className="flex items-center">
                    <Video className={`h-5 w-5 ${isVerified ? 'text-blue-600' : 'text-gray-400'}`} />
                    <span className={`ml-3 text-sm font-medium ${isVerified ? 'text-gray-900' : 'text-gray-500'}`}>
                      Telemedicine
                    </span>
                    {!isVerified && <ShieldAlert className="h-4 w-4 text-orange-500 ml-2" />}
                  </div>
                  <Plus className={`h-5 w-5 ${isVerified ? 'text-blue-400' : 'text-gray-400'}`} />
                </button>

                {/* Clinical Workflow Tracker */}
                <button
                  onClick={() => navigate('/clinical-workflow')}
                  className="w-full flex items-center justify-between p-4 bg-gradient-to-br from-green-50 to-teal-50 rounded-lg hover:shadow-md transition-all border border-green-100"
                >
                  <div className="flex items-center">
                    <ClipboardCheck className="h-5 w-5 text-green-600" />
                    <span className="ml-3 text-sm font-medium text-gray-900">Clinical Workflows</span>
                  </div>
                  <Plus className="h-5 w-5 text-green-400" />
                </button>

                {/* Support Group Forum */}
                <button
                  onClick={() => isVerified ? navigate('/support-forum') : toast.error('Verification required for support groups')}
                  className={`w-full flex items-center justify-between p-4 rounded-lg transition-all border ${
                    isVerified
                      ? 'bg-gradient-to-br from-purple-50 to-pink-50 hover:shadow-md border-purple-100'
                      : 'bg-gray-50 border-gray-200 cursor-not-allowed opacity-60'
                  }`}
                >
                  <div className="flex items-center">
                    <Users className={`h-5 w-5 ${isVerified ? 'text-purple-600' : 'text-gray-400'}`} />
                    <span className={`ml-3 text-sm font-medium ${isVerified ? 'text-gray-900' : 'text-gray-500'}`}>
                      Support Groups and Forums
                    </span>
                    {!isVerified && <ShieldAlert className="h-4 w-4 text-orange-500 ml-2" />}
                  </div>
                  <Plus className={`h-5 w-5 ${isVerified ? 'text-purple-400' : 'text-gray-400'}`} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* My Orders Section */}
      <div className="mt-8">
        <MyOrders />
      </div>

      <AppointmentModal
        isOpen={isAppointmentModalOpen}
        onClose={() => setIsAppointmentModalOpen(false)}
        onAppointmentCreated={fetchUserData}
      />

      {/* Cancel / Reschedule modal */}
      {actionAppt && actionMode && (
        <CancelRescheduleModal
          mode={actionMode}
          appointment={actionAppt}
          note={actionNote}
          onNoteChange={setActionNote}
          rescheduleDate={rescheduleDate}
          rescheduleTime={rescheduleTime}
          onDateChange={setRescheduleDate}
          onTimeChange={setRescheduleTime}
          saving={actionSaving}
          onCancel={closeAction}
          onConfirm={actionMode === 'cancel' ? handleCancelAppointment : handleRescheduleAppointment}
        />
      )}

      {/* Download Medical Records Dialog */}
      {isDownloadDialogOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 py-8">
            <div className="fixed inset-0 bg-gray-900 bg-opacity-60" onClick={() => setIsDownloadDialogOpen(false)} />
            <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md z-10">
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  <Filter className="h-5 w-5 text-green-600" />
                  <h3 className="text-lg font-semibold text-gray-900">Download Medical Records</h3>
                </div>
                <button onClick={() => setIsDownloadDialogOpen(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="p-6 space-y-5">
                {/* Period */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Time Period</label>
                  <div className="grid grid-cols-2 gap-2">
                    {([
                      { value: 'all', label: 'All records' },
                      { value: '3m', label: 'Last 3 months' },
                      { value: '6m', label: 'Last 6 months' },
                      { value: '1y', label: 'Last year' },
                      { value: 'custom', label: 'Custom range' },
                    ] as const).map(opt => (
                      <button
                        key={opt.value}
                        onClick={() => setDownloadFilters(f => ({ ...f, period: opt.value }))}
                        className={`px-3 py-2 rounded-lg text-sm font-medium border transition-all ${
                          downloadFilters.period === opt.value
                            ? 'bg-green-600 text-white border-green-600'
                            : 'bg-white text-gray-700 border-gray-300 hover:border-green-400'
                        } ${opt.value === 'all' ? 'col-span-2' : ''}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom date range */}
                {downloadFilters.period === 'custom' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">From</label>
                      <input
                        type="date"
                        value={downloadFilters.dateFrom}
                        onChange={e => setDownloadFilters(f => ({ ...f, dateFrom: e.target.value }))}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">To</label>
                      <input
                        type="date"
                        value={downloadFilters.dateTo}
                        onChange={e => setDownloadFilters(f => ({ ...f, dateTo: e.target.value }))}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none"
                      />
                    </div>
                  </div>
                )}

                {/* Provider filter — type-to-search combobox */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Provider</label>
                  <div className="relative">
                    <input
                      ref={providerInputRef}
                      type="text"
                      placeholder={downloadFilters.provider === 'all' ? 'All providers' : selectedProviderName}
                      value={showProviderDropdown ? providerSearch : (downloadFilters.provider === 'all' ? '' : selectedProviderName)}
                      onFocus={() => { setShowProviderDropdown(true); setProviderSearch(''); }}
                      onChange={e => { setProviderSearch(e.target.value); setShowProviderDropdown(true); }}
                      onBlur={() => setTimeout(() => setShowProviderDropdown(false), 150)}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none bg-white"
                    />
                    {showProviderDropdown && (
                      <div className="absolute z-20 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                        <button
                          onMouseDown={e => e.preventDefault()}
                          onClick={() => {
                            setDownloadFilters(f => ({ ...f, provider: 'all' }));
                            setProviderSearch('');
                            setShowProviderDropdown(false);
                          }}
                          className={`w-full text-left px-3 py-2 text-sm hover:bg-green-50 transition-colors ${downloadFilters.provider === 'all' ? 'text-green-700 font-medium bg-green-50' : 'text-gray-600'}`}
                        >
                          All providers
                        </button>
                        {filteredProviders.length === 0 ? (
                          <p className="px-3 py-2 text-sm text-gray-400 italic">No providers found</p>
                        ) : filteredProviders.map(p => (
                          <button
                            key={p.id}
                            onMouseDown={e => e.preventDefault()}
                            onClick={() => {
                              setDownloadFilters(f => ({ ...f, provider: p.id }));
                              setProviderSearch('');
                              setShowProviderDropdown(false);
                            }}
                            className={`w-full text-left px-3 py-2.5 text-sm hover:bg-green-50 transition-colors ${downloadFilters.provider === p.id ? 'text-green-700 font-medium bg-green-50' : 'text-gray-700'}`}
                          >
                            <span className="block font-medium">{p.full_name}</span>
                            {p.specialization && <span className="block text-xs text-gray-400 mt-0.5">{p.specialization}</span>}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  {downloadFilters.provider !== 'all' && (
                    <button
                      onClick={() => setDownloadFilters(f => ({ ...f, provider: 'all' }))}
                      className="mt-1 text-xs text-gray-400 hover:text-gray-600 underline"
                    >
                      Clear selection
                    </button>
                  )}
                </div>

                {/* Info note */}
                <div className="flex items-start gap-2 bg-gray-50 rounded-lg p-3">
                  <FileText className="h-4 w-4 text-gray-400 mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-gray-500">
                    Records will be downloaded as a plain text file including diagnosis, treatment, prescriptions, and notes.
                  </p>
                </div>
              </div>

              {/* Footer */}
              <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-100">
                <button
                  onClick={() => setIsDownloadDialogOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDownloadRecords}
                  disabled={isDownloading || (downloadFilters.period === 'custom' && !downloadFilters.dateFrom)}
                  className="flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-green-600 hover:bg-green-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isDownloading ? (
                    <span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                  {isDownloading ? 'Preparing...' : 'Download'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {modificationAppt && (
        <AppointmentModificationResponseModal
          isOpen={!!modificationAppt}
          onClose={() => setModificationAppt(null)}
          appointment={{
            ...modificationAppt,
            provider_name: modificationAppt.provider.full_name,
          }}
          onUpdated={() => { setModificationAppt(null); fetchUserData(); }}
        />
      )}
    </div>
  );
};

export default CustomerPortal;