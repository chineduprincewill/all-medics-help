import React, { useState } from 'react';
import { X, CheckCircle, XCircle, Calendar, Clock, Stethoscope } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { toast } from 'sonner';

interface ModificationOption {
  date: string;
  time: string;
  type: string;
  notes: string;
}

interface Appointment {
  id: string;
  date: string;
  time: string;
  type: string;
  provider_reason: string | null;
  modification_options: ModificationOption[] | null;
  provider_name?: string;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  appointment: Appointment;
  onUpdated: () => void;
}

export const AppointmentModificationResponseModal: React.FC<Props> = ({
  isOpen,
  onClose,
  appointment,
  onUpdated,
}) => {
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [showCancel, setShowCancel] = useState(false);
  const [loading, setLoading] = useState(false);

  const options = appointment.modification_options || [];

  const handleAccept = async () => {
    if (selectedOption === null && options.length > 0) {
      toast.error('Please select one of the offered options');
      return;
    }
    try {
      setLoading(true);

      const chosenOption = selectedOption !== null ? options[selectedOption] : null;

      const update: Record<string, unknown> = {
        customer_response: selectedOption !== null ? 'accepted_option' : 'accepted',
        selected_option_index: selectedOption,
        status: 'scheduled',
      };

      if (chosenOption) {
        update.date = chosenOption.date;
        update.time = chosenOption.time;
        update.type = chosenOption.type;
        if (chosenOption.notes) update.notes = chosenOption.notes;
      }

      const { error } = await supabase.from('appointments').update(update).eq('id', appointment.id);
      if (error) throw error;

      toast.success('Appointment confirmed with the selected option');
      onUpdated();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!cancelReason.trim()) {
      toast.error('Please provide a reason for cancelling');
      return;
    }
    try {
      setLoading(true);
      const { error } = await supabase
        .from('appointments')
        .update({
          customer_response: 'cancelled',
          customer_cancel_reason: cancelReason,
          status: 'cancelled',
        })
        .eq('id', appointment.id);

      if (error) throw error;

      toast.success('Appointment cancelled');
      onUpdated();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to cancel');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 py-8">
        <div className="fixed inset-0 bg-gray-900 bg-opacity-60" onClick={onClose} />
        <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg z-10">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <h3 className="text-xl font-semibold text-gray-900">Appointment Modified</h3>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="p-6 space-y-5">
            {/* Provider notice */}
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
              <p className="text-sm font-semibold text-amber-900 mb-1">
                {appointment.provider_name || 'Your provider'} has proposed changes
              </p>
              {appointment.provider_reason && (
                <p className="text-sm text-amber-800">{appointment.provider_reason}</p>
              )}
            </div>

            {/* Original request */}
            <div className="bg-gray-50 rounded-xl p-4 text-sm">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Your original request</p>
              <div className="flex items-center gap-4 text-gray-600">
                <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> {appointment.date}</span>
                <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> {appointment.time}</span>
                <span className="flex items-center gap-1.5"><Stethoscope className="w-3.5 h-3.5" /> {appointment.type}</span>
              </div>
            </div>

            {/* Modification options */}
            {options.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium text-gray-700">Select an option:</p>
                {options.map((opt, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSelectedOption(i)}
                    className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                      selectedOption === i
                        ? 'border-green-500 bg-green-50'
                        : 'border-gray-200 hover:border-gray-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                        selectedOption === i ? 'border-green-600' : 'border-gray-400'
                      }`}>
                        {selectedOption === i && <div className="w-2 h-2 rounded-full bg-green-600" />}
                      </div>
                      <span className="text-xs font-semibold text-gray-500 uppercase">Option {i + 1}</span>
                    </div>
                    <div className="ml-6 flex flex-wrap gap-3 text-sm text-gray-700">
                      <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-gray-400" />{opt.date}</span>
                      <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-gray-400" />{opt.time}</span>
                      <span className="flex items-center gap-1"><Stethoscope className="w-3.5 h-3.5 text-gray-400" />{opt.type}</span>
                    </div>
                    {opt.notes && (
                      <p className="ml-6 mt-1 text-xs text-gray-500">{opt.notes}</p>
                    )}
                  </button>
                ))}
              </div>
            )}

            {/* Cancel section */}
            {showCancel ? (
              <div className="space-y-3 border border-red-200 rounded-xl p-4 bg-red-50">
                <p className="text-sm font-semibold text-red-800">Cancel this appointment</p>
                <textarea
                  rows={3}
                  className="w-full rounded-xl border border-red-300 px-3 py-2 text-sm outline-none focus:border-red-500 resize-none bg-white"
                  placeholder="Please provide a reason for cancelling..."
                  value={cancelReason}
                  onChange={e => setCancelReason(e.target.value)}
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCancel(false)}
                    className="flex-1 py-2 rounded-xl border border-gray-300 text-sm font-medium text-gray-700 hover:bg-white transition-colors"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={handleCancel}
                    disabled={loading}
                    className="flex-1 py-2 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 transition-colors disabled:opacity-50"
                  >
                    {loading ? 'Cancelling...' : 'Confirm Cancel'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowCancel(true)}
                  className="flex items-center justify-center gap-2 flex-1 py-2.5 rounded-xl border border-red-300 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
                >
                  <XCircle className="w-4 h-4" />
                  Cancel Appointment
                </button>
                <button
                  type="button"
                  onClick={handleAccept}
                  disabled={loading || (options.length > 0 && selectedOption === null)}
                  className="flex items-center justify-center gap-2 flex-1 py-2.5 rounded-xl bg-green-600 text-white text-sm font-semibold hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <CheckCircle className="w-4 h-4" />
                  {loading ? 'Saving...' : 'Confirm Selection'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
