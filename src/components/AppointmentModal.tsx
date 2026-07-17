import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X, Search, User, Building2, ChevronDown, MapPin, Video, Home,
  AlertTriangle, Clock, Bell, Mic, MicOff, CheckCircle, AlertCircle,
  Phone, Mail, MessageSquare, Users,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { toast } from 'sonner';

// ─── Speech-to-text ──────────────────────────────────────────────────────────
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

// ─── Types ────────────────────────────────────────────────────────────────────
interface Person {
  id: string;
  full_name: string;
  role: string;
  specialization: string | null;
  entity_type: string | null;
  provider_categories: string[] | null;
}

interface ConflictAppointment {
  id: string;
  date: string;
  time: string;
  status: string;
}

export interface AppointmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode?: 'patient' | 'provider';
  providerId?: string;
  patientId?: string;
  onAppointmentCreated: () => void;
}

const APPOINTMENT_TYPES = [
  'Consultation', 'General Checkup', 'Follow-up', 'Emergency',
  'Specialist', 'Lab Test', 'Procedure',
];

const REMINDER_OPTIONS = [
  { label: '15 minutes before', value: 15 },
  { label: '30 minutes before', value: 30 },
  { label: '1 hour before', value: 60 },
  { label: '2 hours before', value: 120 },
  { label: '24 hours before', value: 1440 },
];

// ─── Main Component ───────────────────────────────────────────────────────────
export const AppointmentModal: React.FC<AppointmentModalProps> = ({
  isOpen,
  onClose,
  mode = 'patient',
  providerId: initialProviderId,
  patientId: initialPatientId,
  onAppointmentCreated,
}) => {
  // Form fields
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [type, setType] = useState('Consultation');
  const [notes, setNotes] = useState('');
  const [venue, setVenue] = useState<'onsite_clinic' | 'onsite_housecall' | 'remote_telemedicine'>('onsite_clinic');
  const [urgency, setUrgency] = useState<'routine' | 'urgent' | 'emergency'>('routine');
  const [reminderMinutes, setReminderMinutes] = useState(60);
  const [channels, setChannels] = useState<string[]>(['in_app']);

  // Party search
  const [people, setPeople] = useState<Person[]>([]);
  const [filteredPeople, setFilteredPeople] = useState<Person[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPerson, setSelectedPerson] = useState<Person | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [loadingPeople, setLoadingPeople] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Availability
  const [conflicts, setConflicts] = useState<ConflictAppointment[]>([]);
  const [checkingAvailability, setCheckingAvailability] = useState(false);
  const [showWaitlistOffer, setShowWaitlistOffer] = useState(false);
  const [addToWaitlist, setAddToWaitlist] = useState(false);

  const [loading, setLoading] = useState(false);

  const { listening, toggle: toggleMic } = useSpeechToText(
    (t) => setNotes(prev => prev ? prev + ' ' + t : t)
  );

  // ─── Load people ────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isOpen) return;
    fetchPeople();
  }, [isOpen, mode]);

  const fetchPeople = async () => {
    setLoadingPeople(true);
    try {
      let query = supabase
        .from('profiles')
        .select('id, full_name, role, specialization, entity_type, provider_categories')
        .eq('account_status', 'active')
        .order('full_name');

      if (mode === 'patient') {
        query = query.in('role', ['healthcare', 'institution']);
      } else {
        query = query.eq('role', 'customer');
      }

      const { data, error } = await query;
      if (error) throw error;
      setPeople(data || []);
    } catch {
      toast.error(`Failed to load ${mode === 'patient' ? 'providers' : 'patients'}`);
    } finally {
      setLoadingPeople(false);
    }
  };

  // Pre-select from props
  useEffect(() => {
    if (mode === 'patient' && initialProviderId && people.length) {
      const found = people.find(p => p.id === initialProviderId);
      if (found) setSelectedPerson(found);
    }
    if (mode === 'provider' && initialPatientId && people.length) {
      const found = people.find(p => p.id === initialPatientId);
      if (found) setSelectedPerson(found);
    }
  }, [initialProviderId, initialPatientId, people, mode]);

  // Filter search
  useEffect(() => {
    const q = searchQuery.toLowerCase();
    setFilteredPeople(q ? people.filter(p =>
      p.full_name.toLowerCase().includes(q) ||
      (p.specialization || '').toLowerCase().includes(q) ||
      (p.provider_categories || []).some(c => c.toLowerCase().includes(q))
    ) : people);
  }, [searchQuery, people]);

  // Outside click closes dropdown
  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node))
        setDropdownOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  // ─── Availability check ─────────────────────────────────────────────────────
  useEffect(() => {
    if (!selectedPerson || !date || !time) { setConflicts([]); setShowWaitlistOffer(false); return; }
    checkAvailability();
  }, [selectedPerson, date, time]);

  const checkAvailability = async () => {
    if (!selectedPerson || !date || !time) return;
    setCheckingAvailability(true);
    try {
      const providerId = mode === 'patient' ? selectedPerson.id : (await supabase.auth.getUser()).data.user?.id;
      if (!providerId) return;

      const { data } = await supabase
        .from('appointments')
        .select('id, date, time, status')
        .eq('provider_id', providerId)
        .eq('date', date)
        .not('status', 'in', '("cancelled")')
        .not('provider_response', 'eq', 'declined');

      const apptTime = timeToMinutes(time);
      const found = (data || []).filter(a => Math.abs(timeToMinutes(a.time) - apptTime) < 60);
      setConflicts(found);
      setShowWaitlistOffer(found.length > 0);
      if (found.length > 0) setAddToWaitlist(false);
    } finally {
      setCheckingAvailability(false);
    }
  };

  const timeToMinutes = (t: string) => {
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
  };

  // ─── Channel toggle ──────────────────────────────────────────────────────────
  const toggleChannel = (ch: string) => {
    setChannels(prev =>
      ch === 'in_app' ? prev : // in_app always on
      prev.includes(ch) ? prev.filter(c => c !== ch) : [...prev, ch]
    );
  };

  // ─── Submit ──────────────────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPerson) { toast.error(`Please select a ${mode === 'patient' ? 'provider' : 'patient'}`); return; }
    if (conflicts.length > 0 && !addToWaitlist) {
      toast.error('Please resolve the scheduling conflict or join the waitlist');
      return;
    }

    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const providerId = mode === 'patient' ? selectedPerson.id : user.id;
      const patientId = mode === 'patient' ? user.id : selectedPerson.id;

      if (addToWaitlist) {
        const { error } = await supabase.from('appointment_waitlist').insert([{
          provider_id: providerId,
          patient_id: patientId,
          requested_date: date,
          requested_time: time,
          appointment_type: type,
          venue,
          urgency,
          notes,
          notification_channels: channels,
          status: 'waiting',
        }]);
        if (error) throw error;
        toast.success('Added to waitlist — you will be notified when a slot opens');
      } else {
        const { error } = await supabase.from('appointments').insert([{
          patient_id: patientId,
          provider_id: providerId,
          date,
          time,
          type,
          notes,
          status: 'scheduled',
          provider_response: mode === 'provider' ? 'accepted' : 'pending',
          venue,
          urgency,
          reminder_minutes: reminderMinutes,
          notification_channels: channels,
        }]);
        if (error) throw error;
        toast.success(mode === 'provider' ? 'Appointment scheduled' : 'Appointment request sent');
      }

      onAppointmentCreated();
      onClose();
      resetForm();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to schedule appointment');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setDate(''); setTime(''); setType('Consultation'); setNotes('');
    setVenue('onsite_clinic'); setUrgency('routine'); setReminderMinutes(60);
    setChannels(['in_app']); setSelectedPerson(null); setSearchQuery('');
    setConflicts([]); setShowWaitlistOffer(false); setAddToWaitlist(false);
  };

  if (!isOpen) return null;

  const isInstitution = (p: Person) => p.entity_type === 'institution' || p.role === 'institution';
  const label = mode === 'patient' ? 'Healthcare Provider' : 'Patient';

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 py-8">
        <div className="fixed inset-0 bg-gray-900/60" onClick={onClose} />

        <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl z-10">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <div>
              <h3 className="text-xl font-semibold text-gray-900">Schedule Appointment</h3>
              <p className="text-xs text-gray-500 mt-0.5">{mode === 'patient' ? 'Book with a healthcare provider' : 'Schedule for a patient'}</p>
            </div>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="h-5 w-5" /></button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">

            {/* ── Party selector ── */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">{label} <span className="text-red-500">*</span></label>
              {selectedPerson ? (
                <div className="flex items-center justify-between p-3 border border-green-400 bg-green-50 rounded-xl">
                  <div className="flex items-center gap-3">
                    {isInstitution(selectedPerson) ? <Building2 className="w-5 h-5 text-green-600 flex-shrink-0" /> : <User className="w-5 h-5 text-green-600 flex-shrink-0" />}
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{selectedPerson.full_name}</p>
                      {mode === 'patient' && (
                        <p className="text-xs text-gray-500">
                          {isInstitution(selectedPerson) ? (selectedPerson.provider_categories?.join(', ') || 'Institution') : (selectedPerson.specialization || 'General Practice')}
                        </p>
                      )}
                    </div>
                  </div>
                  <button type="button" onClick={() => setSelectedPerson(null)} className="text-gray-400 hover:text-red-500"><X className="w-4 h-4" /></button>
                </div>
              ) : (
                <div className="relative" ref={dropdownRef}>
                  <div className="flex items-center border border-gray-300 rounded-xl focus-within:border-green-500 focus-within:ring-2 focus-within:ring-green-100" onClick={() => setDropdownOpen(true)}>
                    <Search className="w-4 h-4 text-gray-400 ml-3" />
                    <input
                      type="text"
                      placeholder={`Search ${mode === 'patient' ? 'by name or specialization' : 'patient by name'}…`}
                      className="flex-1 px-3 py-2.5 text-sm outline-none bg-transparent"
                      value={searchQuery}
                      onChange={e => { setSearchQuery(e.target.value); setDropdownOpen(true); }}
                      onFocus={() => setDropdownOpen(true)}
                    />
                    <ChevronDown className="w-4 h-4 text-gray-400 mr-3" />
                  </div>
                  {dropdownOpen && (
                    <div className="absolute z-20 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-xl max-h-60 overflow-y-auto">
                      {loadingPeople ? (
                        <p className="text-center text-sm text-gray-400 py-6">Loading…</p>
                      ) : filteredPeople.length === 0 ? (
                        <p className="text-center text-sm text-gray-400 py-6">No results found</p>
                      ) : filteredPeople.map(p => (
                        <button key={p.id} type="button"
                          className="w-full flex items-center gap-3 px-4 py-3 hover:bg-green-50 text-left"
                          onClick={() => { setSelectedPerson(p); setSearchQuery(''); setDropdownOpen(false); }}
                        >
                          {isInstitution(p) ? <Building2 className="w-4 h-4 text-gray-400 flex-shrink-0" /> : <User className="w-4 h-4 text-gray-400 flex-shrink-0" />}
                          <div>
                            <p className="text-sm font-medium text-gray-900">{p.full_name}</p>
                            {mode === 'patient' && <p className="text-xs text-gray-500">{p.specialization || (p.provider_categories?.join(', ')) || 'General Practice'}</p>}
                            {mode === 'provider' && <p className="text-xs text-gray-400 font-mono">USR-{btoa(p.id).slice(0, 8).toUpperCase()}</p>}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* ── Date & Time ── */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Date <span className="text-red-500">*</span></label>
                <input type="date" required
                  className="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none"
                  value={date} onChange={e => setDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Time <span className="text-red-500">*</span></label>
                <input type="time" required
                  className="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none"
                  value={time} onChange={e => setTime(e.target.value)}
                />
              </div>
            </div>

            {/* ── Availability indicator ── */}
            {selectedPerson && date && time && (
              <div>
                {checkingAvailability ? (
                  <div className="flex items-center gap-2 text-sm text-gray-500 bg-gray-50 rounded-xl px-4 py-3">
                    <div className="animate-spin h-4 w-4 border-2 border-green-500 border-t-transparent rounded-full" />
                    Checking availability…
                  </div>
                ) : conflicts.length === 0 ? (
                  <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 border border-green-200 rounded-xl px-4 py-3">
                    <CheckCircle className="h-4 w-4 flex-shrink-0" />
                    {mode === 'patient' ? 'Provider is available at this time' : 'No conflicts detected for this time'}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-start gap-2 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
                      <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium">Scheduling conflict detected</p>
                        <p className="text-xs mt-0.5">There {conflicts.length === 1 ? 'is' : 'are'} {conflicts.length} existing appointment{conflicts.length > 1 ? 's' : ''} within 1 hour of this time.</p>
                      </div>
                    </div>
                    {showWaitlistOffer && mode === 'patient' && (
                      <label className="flex items-center gap-3 p-3 border border-gray-200 rounded-xl cursor-pointer hover:bg-gray-50">
                        <input type="checkbox" checked={addToWaitlist} onChange={e => setAddToWaitlist(e.target.checked)}
                          className="h-4 w-4 text-green-600 rounded" />
                        <div>
                          <p className="text-sm font-medium text-gray-800">Add me to the waitlist</p>
                          <p className="text-xs text-gray-500">You'll be notified if this slot becomes available</p>
                        </div>
                      </label>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ── Venue ── */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Venue</label>
              <div className="grid grid-cols-3 gap-2">
                {([
                  { value: 'onsite_clinic', label: 'In-Clinic', icon: MapPin },
                  { value: 'onsite_housecall', label: 'House Call', icon: Home },
                  { value: 'remote_telemedicine', label: 'Telemedicine', icon: Video },
                ] as const).map(({ value, label: vLabel, icon: Icon }) => (
                  <button key={value} type="button"
                    onClick={() => setVenue(value)}
                    className={`flex flex-col items-center gap-1.5 py-3 rounded-xl border-2 text-xs font-medium transition-all ${
                      venue === value ? 'border-green-500 bg-green-50 text-green-700' : 'border-gray-200 text-gray-600 hover:border-gray-300'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {vLabel}
                  </button>
                ))}
              </div>
              {venue === 'remote_telemedicine' && (
                <p className="mt-2 text-xs text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
                  A telemedicine session link will be available on the appointment day. <a href="/telemedicine" className="underline font-medium" target="_blank" rel="noopener noreferrer">Go to Telemedicine</a>
                </p>
              )}
            </div>

            {/* ── Urgency ── */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Urgency</label>
              <div className="flex gap-2">
                {([
                  { value: 'routine', label: 'Routine', color: 'border-gray-200 text-gray-600' },
                  { value: 'urgent', label: 'Urgent', color: 'border-orange-400 text-orange-700' },
                  { value: 'emergency', label: 'Emergency', color: 'border-red-500 text-red-700' },
                ] as const).map(({ value, label: uLabel, color }) => (
                  <button key={value} type="button"
                    onClick={() => setUrgency(value)}
                    className={`flex-1 py-2 rounded-xl border-2 text-xs font-medium transition-all ${
                      urgency === value
                        ? `${color} bg-opacity-10 ${value === 'emergency' ? 'bg-red-50' : value === 'urgent' ? 'bg-orange-50' : 'bg-gray-50'}`
                        : 'border-gray-200 text-gray-500 hover:border-gray-300'
                    }`}
                  >
                    {uLabel}
                  </button>
                ))}
              </div>
            </div>

            {/* ── Type ── */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Appointment Type</label>
              <select
                className="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none bg-white"
                value={type} onChange={e => setType(e.target.value)}
              >
                {APPOINTMENT_TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>

            {/* ── Notes with mic ── */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Notes</label>
              <div className="flex gap-2">
                <textarea rows={3}
                  className="flex-1 rounded-xl border border-gray-300 px-3 py-2.5 text-sm focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none resize-none"
                  placeholder="Describe symptoms, reason for visit, or special instructions…"
                  value={notes} onChange={e => setNotes(e.target.value)}
                />
                <button type="button" onClick={toggleMic} title={listening ? 'Stop' : 'Dictate'}
                  className={`self-start p-2.5 rounded-xl border transition-colors ${
                    listening ? 'bg-red-100 border-red-300 text-red-600 animate-pulse' : 'bg-gray-100 border-gray-200 text-gray-500 hover:bg-gray-200'
                  }`}
                >
                  {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* ── Reminder ── */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                <Bell className="w-4 h-4 inline mr-1 -mt-0.5" />Reminder
              </label>
              <select
                className="w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none bg-white"
                value={reminderMinutes} onChange={e => setReminderMinutes(Number(e.target.value))}
              >
                {REMINDER_OPTIONS.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </div>

            {/* ── Notification channels ── */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Notifications via</label>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'in_app', label: 'In-App', icon: MessageSquare },
                  { id: 'email', label: 'Email', icon: Mail },
                  { id: 'sms', label: 'SMS', icon: Phone },
                ].map(({ id, label: chLabel, icon: Icon }) => (
                  <button key={id} type="button"
                    onClick={() => toggleChannel(id)}
                    disabled={id === 'in_app'}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition-all ${
                      channels.includes(id)
                        ? 'bg-green-600 text-white border-green-600'
                        : 'bg-white text-gray-600 border-gray-300 hover:border-gray-400'
                    } disabled:opacity-70 disabled:cursor-default`}
                  >
                    <Icon className="w-3 h-3" />{chLabel}
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-400 mt-1">In-App is always enabled. SMS/Email require provider setup.</p>
            </div>

            {/* ── Actions ── */}
            <div className="flex gap-3 pt-2 border-t border-gray-100">
              <button type="button" onClick={onClose}
                className="flex-1 py-2.5 rounded-xl border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50">
                Cancel
              </button>
              <button type="submit"
                disabled={loading || !selectedPerson || (conflicts.length > 0 && !addToWaitlist)}
                className="flex-1 py-2.5 rounded-xl bg-green-600 text-white text-sm font-semibold hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? 'Saving…' : addToWaitlist ? 'Join Waitlist' : mode === 'provider' ? 'Schedule' : 'Send Request'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
