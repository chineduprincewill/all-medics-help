import React, { useState } from 'react';
import { X } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface PatientRecordModalProps {
  isOpen: boolean;
  onClose: () => void;
  patientId: string;
  onRecordCreated: () => void;
}

export const PatientRecordModal: React.FC<PatientRecordModalProps> = ({
  isOpen,
  onClose,
  patientId,
  onRecordCreated
}) => {
  const [diagnosis, setDiagnosis] = useState('');
  const [treatment, setTreatment] = useState('');
  const [prescription, setPrescription] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { error: recordError } = await supabase
        .from('medical_records')
        .insert([
          {
            patient_id: patientId,
            provider_id: user.id,
            diagnosis,
            treatment,
            prescription,
            notes,
            date: new Date().toISOString().split('T')[0]
          }
        ]);

      if (recordError) throw recordError;

      onRecordCreated();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create medical record');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4">
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={onClose}></div>

        <div className="relative bg-white rounded-lg max-w-md w-full">
          <div className="absolute right-0 top-0 pr-4 pt-4">
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-500"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          <div className="p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Create Medical Record</h3>

            {error && (
              <div className="mb-4 p-4 bg-red-50 text-red-700 rounded-md">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="diagnosis" className="block text-sm font-medium text-gray-700">
                  Diagnosis
                </label>
                <input
                  type="text"
                  id="diagnosis"
                  required
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring-green-500"
                  value={diagnosis}
                  onChange={(e) => setDiagnosis(e.target.value)}
                />
              </div>

              <div>
                <label htmlFor="treatment" className="block text-sm font-medium text-gray-700">
                  Treatment Plan
                </label>
                <textarea
                  id="treatment"
                  rows={3}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring-green-500"
                  value={treatment}
                  onChange={(e) => setTreatment(e.target.value)}
                ></textarea>
              </div>

              <div>
                <label htmlFor="prescription" className="block text-sm font-medium text-gray-700">
                  Prescription
                </label>
                <textarea
                  id="prescription"
                  rows={2}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring-green-500"
                  value={prescription}
                  onChange={(e) => setPrescription(e.target.value)}
                ></textarea>
              </div>

              <div>
                <label htmlFor="notes" className="block text-sm font-medium text-gray-700">
                  Additional Notes
                </label>
                <textarea
                  id="notes"
                  rows={3}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring-green-500"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                ></textarea>
              </div>

              <div className="mt-6">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
                >
                  {loading ? 'Creating Record...' : 'Create Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};