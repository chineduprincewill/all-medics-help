import React, { useState, useRef, useCallback } from 'react';
import { X, CheckCircle, XCircle, CreditCard as Edit3, Plus, Trash2, Link, Mic, MicOff, ExternalLink, BadgeCheck } from 'lucide-react';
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
  notes: string | null;
  patient_name?: string;
  provider_response: string;
  provider_reason: string | null;
  modification_options: ModificationOption[] | null;
  customer_response: string | null;
  payment_links?: PaymentLink[] | null;
  confirmation_notes?: string | null;
  venue?: string;
  urgency?: string;
}

interface AppointmentResponseModalProps {
  isOpen: boolean;
  onClose: () => void;
  appointment: Appointment;
  onUpdated: () => void;
}

type Action = 'accept' | 'decline' | 'modify' | null;

const APPOINTMENT_TYPES = [
  'Consultation', 'General Checkup', 'Follow-up',
  'Emergency', 'Specialist', 'Lab Test', 'Procedure',
];

const venueLabel = (v?: string) => {
  if (v === 'onsite_housecall') return 'House Call';
  if (v === 'remote_telemedicine') return 'Telemedicine';
  return 'In-Clinic';
};

const urgencyColor = (u?: string) =>
  u === 'emergency' ? 'text-red-700 bg-red-50' :
  u === 'urgent' ? 'text-orange-700 bg-orange-50' :
  'text-gray-600 bg-gray-50';

// ─── Component ────────────────────────────────────────────────────────────────
export const AppointmentResponseModal: React.FC<AppointmentResponseModalProps> = ({
  isOpen,
  onClose,
  appointment,
  onUpdated,
}) => {
  const [action, setAction] = useState<Action>(null);
  const [reason, setReason] = useState('');
  const [confirmationNotes, setConfirmationNotes] = useState(appointment.confirmation_notes || '');
  const [paymentLinks, setPaymentLinks] = useState<PaymentLink[]>(appointment.payment_links || []);
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [newLinkTitle, setNewLinkTitle] = useState('');
  const [newLinkRequired, setNewLinkRequired] = useState(false);
  const [options, setOptions] = useState<ModificationOption[]>([
    { date: '', time: '', type: 'Consultation', notes: '' },
  ]);
  const [loading, setLoading] = useState(false);

  const { listening: listenReason, toggle: toggleReasonMic } = useSpeechToText(
    t => setReason(p => p ? p + ' ' + t : t)
  );
  const { listening: listenNotes, toggle: toggleNotesMic } = useSpeechToText(
    t => setConfirmationNotes(p => p ? p + ' ' + t : t)
  );

  const addPaymentLink = () => {
    if (!newLinkUrl.trim() || !newLinkTitle.trim()) {
      toast.error('Enter both a title and URL for the link');
      return;
    }
    setPaymentLinks(prev => [...prev, { url: newLinkUrl.trim(), title: newLinkTitle.trim(), required: newLinkRequired, paid: false }]);
    setNewLinkUrl(''); setNewLinkTitle(''); setNewLinkRequired(false);
  };

  const removePaymentLink = (i: number) => setPaymentLinks(prev => prev.filter((_, idx) => idx !== i));

  const togglePaid = (i: number) =>
    setPaymentLinks(prev => prev.map((l, idx) => idx === i ? { ...l, paid: !l.paid } : l));

  const handleAddOption = () => setOptions(prev => [...prev, { date: '', time: '', type: 'Consultation', notes: '' }]);
  const handleRemoveOption = (i: number) => setOptions(prev => prev.filter((_, idx) => idx !== i));
  const updateOption = (i: number, field: keyof ModificationOption, value: string) =>
    setOptions(prev => prev.map((opt, idx) => idx === i ? { ...opt, [field]: value } : opt));

  const handleSubmit = async () => {
    if (!action) return;
    if ((action === 'decline' || action === 'modify') && !reason.trim()) {
      toast.error('Please provide a reason');
      return;
    }
    if (action === 'modify' && options.some(o => !o.date || !o.time)) {
      toast.error('All modification options need a date and time');
      return;
    }

    try {
      setLoading(true);
      const update: Record<string, unknown> = {
        provider_response: action === 'accept' ? 'accepted' : action === 'decline' ? 'declined' : 'modified',
        provider_reason: reason || null,
      };

      if (action === 'accept') {
        update.status = 'scheduled';
        update.provider_reason = reason || null;
        update.confirmation_notes = confirmationNotes || null;
        update.payment_links = paymentLinks.length ? paymentLinks : null;
      } else if (action === 'decline') {
        update.status = 'cancelled';
        update.modification_options = null;
      } else {
        update.modification_options = options;
      }

      const { error } = await supabase.from('appointments').update(update).eq('id', appointment.id);
      if (error) throw error;

      toast.success(
        action === 'accept' ? 'Appointment accepted' :
        action === 'decline' ? 'Appointment declined' :
        'Modification options sent to patient'
      );
      onUpdated();
      onClose();
      setAction(null); setReason(''); setOptions([{ date: '', time: '', type: 'Consultation', notes: '' }]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update appointment');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;
  const today = new Date().toISOString().split('T')[0];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 py-8">
        <div className="fixed inset-0 bg-gray-900/60" onClick={onClose} />
        <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg z-10">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <h3 className="text-xl font-semibold text-gray-900">Respond to Appointment</h3>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="h-5 w-5" /></button>
          </div>

          <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
            {/* Summary */}
            <div className="bg-gray-50 rounded-xl p-4 text-sm space-y-1.5">
              {appointment.patient_name && (
                <p className="font-semibold text-gray-900">{appointment.patient_name}</p>
              )}
              <p className="text-gray-600"><span className="font-medium">Date:</span> {appointment.date} at {appointment.time?.slice(0, 5)}</p>
              <p className="text-gray-600"><span className="font-medium">Type:</span> {appointment.type}</p>
              {appointment.venue && (
                <p className="text-gray-600"><span className="font-medium">Venue:</span> {venueLabel(appointment.venue)}</p>
              )}
              {appointment.urgency && appointment.urgency !== 'routine' && (
                <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium capitalize ${urgencyColor(appointment.urgency)}`}>
                  {appointment.urgency}
                </span>
              )}
              {appointment.notes && (
                <p className="text-gray-600 italic">"{appointment.notes}"</p>
              )}
            </div>

            {/* Action selector */}
            {!action && (
              <div className="grid grid-cols-3 gap-3">
                <button onClick={() => setAction('accept')}
                  className="flex flex-col items-center gap-2 p-4 rounded-xl border-2 border-green-200 bg-green-50 hover:border-green-500 hover:bg-green-100 transition-all">
                  <CheckCircle className="w-7 h-7 text-green-600" />
                  <span className="text-sm font-semibold text-green-700">Accept</span>
                </button>
                <button onClick={() => setAction('decline')}
                  className="flex flex-col items-center gap-2 p-4 rounded-xl border-2 border-red-200 bg-red-50 hover:border-red-500 hover:bg-red-100 transition-all">
                  <XCircle className="w-7 h-7 text-red-600" />
                  <span className="text-sm font-semibold text-red-700">Decline</span>
                </button>
                <button onClick={() => setAction('modify')}
                  className="flex flex-col items-center gap-2 p-4 rounded-xl border-2 border-blue-200 bg-blue-50 hover:border-blue-500 hover:bg-blue-100 transition-all">
                  <Edit3 className="w-7 h-7 text-blue-600" />
                  <span className="text-sm font-semibold text-blue-700">Modify</span>
                </button>
              </div>
            )}

            {/* ── Accept ── */}
            {action === 'accept' && (
              <div className="space-y-4">
                <div className="flex items-center gap-3 p-3 bg-green-50 rounded-xl">
                  <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                  <p className="text-sm text-green-800 font-medium">Accepting this appointment request</p>
                </div>

                {/* Confirmation notes with mic */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Confirmation notes (optional)</label>
                  <div className="flex gap-2">
                    <textarea rows={3}
                      className="flex-1 rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none resize-none"
                      placeholder="Preparation instructions, what to bring, follow-up info…"
                      value={confirmationNotes} onChange={e => setConfirmationNotes(e.target.value)}
                    />
                    <button type="button" onClick={toggleNotesMic}
                      className={`self-start p-2 rounded-xl border transition-colors ${listenNotes ? 'bg-red-100 border-red-300 text-red-600 animate-pulse' : 'bg-gray-100 border-gray-200 text-gray-500 hover:bg-gray-200'}`}>
                      {listenNotes ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Payment links */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-1.5">
                    <Link className="w-4 h-4" />
                    Products / Services to purchase before appointment
                  </label>

                  {paymentLinks.length > 0 && (
                    <div className="space-y-2 mb-3">
                      {paymentLinks.map((pl, i) => (
                        <div key={i} className="flex items-center gap-2 p-2.5 border border-gray-200 rounded-xl bg-gray-50 text-sm">
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-gray-800 truncate">{pl.title}</p>
                            <a href={pl.url} target="_blank" rel="noopener noreferrer"
                              className="text-xs text-green-600 hover:underline truncate flex items-center gap-1">
                              <ExternalLink className="w-3 h-3" /> View in Marketplace
                            </a>
                            {pl.required && <span className="text-xs text-orange-600 font-medium">Required before appointment</span>}
                          </div>
                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            {pl.paid ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
                                <BadgeCheck className="w-3 h-3" /> Paid
                              </span>
                            ) : (
                              <button type="button" onClick={() => togglePaid(i)}
                                className="text-xs px-2 py-0.5 border border-gray-300 rounded-full text-gray-500 hover:border-green-400 hover:text-green-600">
                                Mark Paid
                              </button>
                            )}
                            <button type="button" onClick={() => removePaymentLink(i)} className="text-gray-400 hover:text-red-500">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="border border-dashed border-gray-300 rounded-xl p-3 space-y-2">
                    <p className="text-xs text-gray-500 font-medium">Add a marketplace link</p>
                    <input type="text" placeholder="Link title (e.g. Blood Test Package)"
                      className="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-xs focus:border-green-500 outline-none"
                      value={newLinkTitle} onChange={e => setNewLinkTitle(e.target.value)} />
                    <input type="url" placeholder="Marketplace URL (https://…)"
                      className="w-full rounded-lg border border-gray-300 px-3 py-1.5 text-xs focus:border-green-500 outline-none"
                      value={newLinkUrl} onChange={e => setNewLinkUrl(e.target.value)} />
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer">
                        <input type="checkbox" checked={newLinkRequired} onChange={e => setNewLinkRequired(e.target.checked)} className="h-3.5 w-3.5 rounded" />
                        Required before appointment
                      </label>
                      <button type="button" onClick={addPaymentLink}
                        className="flex items-center gap-1 px-3 py-1 bg-green-600 text-white text-xs rounded-lg hover:bg-green-700">
                        <Plus className="w-3 h-3" /> Add
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── Decline ── */}
            {action === 'decline' && (
              <div className="space-y-3">
                <div className="flex items-center gap-3 p-3 bg-red-50 rounded-xl">
                  <XCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
                  <p className="text-sm text-red-800 font-medium">Please provide a reason for declining.</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Reason <span className="text-red-500">*</span></label>
                  <div className="flex gap-2">
                    <textarea rows={3}
                      className="flex-1 rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-red-400 focus:ring-2 focus:ring-red-100 outline-none resize-none"
                      placeholder="e.g. Not available on this date, outside scope of practice…"
                      value={reason} onChange={e => setReason(e.target.value)} required
                    />
                    <button type="button" onClick={toggleReasonMic}
                      className={`self-start p-2 rounded-xl border transition-colors ${listenReason ? 'bg-red-100 border-red-300 text-red-600 animate-pulse' : 'bg-gray-100 border-gray-200 text-gray-500 hover:bg-gray-200'}`}>
                      {listenReason ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ── Modify ── */}
            {action === 'modify' && (
              <div className="space-y-4">
                <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-xl">
                  <Edit3 className="w-5 h-5 text-blue-600 flex-shrink-0" />
                  <p className="text-sm text-blue-800 font-medium">Offer alternative options for the patient to choose.</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Reason for modification <span className="text-red-500">*</span></label>
                  <div className="flex gap-2">
                    <textarea rows={2}
                      className="flex-1 rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-blue-400 focus:ring-2 focus:ring-blue-100 outline-none resize-none"
                      placeholder="e.g. I'm not available at that time but can see you at…"
                      value={reason} onChange={e => setReason(e.target.value)} required
                    />
                    <button type="button" onClick={toggleReasonMic}
                      className={`self-start p-2 rounded-xl border transition-colors ${listenReason ? 'bg-red-100 border-red-300 text-red-600 animate-pulse' : 'bg-gray-100 border-gray-200 text-gray-500 hover:bg-gray-200'}`}>
                      {listenReason ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700">Alternative Options</span>
                    <button type="button" onClick={handleAddOption}
                      className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 font-medium">
                      <Plus className="w-3.5 h-3.5" />Add option
                    </button>
                  </div>
                  {options.map((opt, i) => (
                    <div key={i} className="p-3 border border-gray-200 rounded-xl space-y-2 bg-gray-50">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-gray-500">Option {i + 1}</span>
                        {options.length > 1 && (
                          <button type="button" onClick={() => handleRemoveOption(i)} className="text-gray-400 hover:text-red-500">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-xs text-gray-500 mb-0.5 block">Date</label>
                          <input type="date" min={today} required
                            className="w-full rounded-lg border border-gray-300 px-2 py-1.5 text-xs outline-none focus:border-blue-400"
                            value={opt.date} onChange={e => updateOption(i, 'date', e.target.value)} />
                        </div>
                        <div>
                          <label className="text-xs text-gray-500 mb-0.5 block">Time</label>
                          <input type="time" required
                            className="w-full rounded-lg border border-gray-300 px-2 py-1.5 text-xs outline-none focus:border-blue-400"
                            value={opt.time} onChange={e => updateOption(i, 'time', e.target.value)} />
                        </div>
                      </div>
                      <select className="w-full rounded-lg border border-gray-300 px-2 py-1.5 text-xs outline-none focus:border-blue-400 bg-white"
                        value={opt.type} onChange={e => updateOption(i, 'type', e.target.value)}>
                        {APPOINTMENT_TYPES.map(t => <option key={t}>{t}</option>)}
                      </select>
                      <input type="text"
                        className="w-full rounded-lg border border-gray-300 px-2 py-1.5 text-xs outline-none focus:border-blue-400"
                        placeholder="Optional notes for this option…"
                        value={opt.notes} onChange={e => updateOption(i, 'notes', e.target.value)} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Action buttons */}
            {action && (
              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => { setAction(null); setReason(''); }}
                  className="flex-1 py-2.5 rounded-xl border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50">
                  Back
                </button>
                <button type="button" onClick={handleSubmit} disabled={loading}
                  className={`flex-1 py-2.5 rounded-xl text-white text-sm font-semibold disabled:opacity-50 transition-colors ${
                    action === 'accept' ? 'bg-green-600 hover:bg-green-700' :
                    action === 'decline' ? 'bg-red-600 hover:bg-red-700' :
                    'bg-blue-600 hover:bg-blue-700'
                  }`}
                >
                  {loading ? 'Saving…' :
                    action === 'accept' ? 'Confirm Accept' :
                    action === 'decline' ? 'Confirm Decline' : 'Send Options'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
