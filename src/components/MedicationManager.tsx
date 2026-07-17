import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Pill, Plus, X, Clock, CheckCircle, AlertCircle, Calendar } from 'lucide-react';
import { toast } from 'sonner';
import { format, parseISO } from 'date-fns';

interface Medication {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  route: string;
  start_date: string;
  end_date?: string;
  prescribed_by?: string;
  is_active: boolean;
  refills_remaining?: number;
  instructions?: string;
}

interface MedicationLog {
  id: string;
  medication_id: string;
  scheduled_time: string;
  taken_at?: string;
  status: 'scheduled' | 'taken' | 'missed' | 'skipped';
  notes?: string;
  medication?: Medication;
}

export default function MedicationManager() {
  const [medications, setMedications] = useState<Medication[]>([]);
  const [logs, setLogs] = useState<MedicationLog[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'active' | 'history'>('active');

  const [newMedication, setNewMedication] = useState({
    name: '',
    dosage: '',
    frequency: 'once_daily',
    route: 'oral',
    start_date: format(new Date(), 'yyyy-MM-dd'),
    end_date: '',
    prescribed_by: '',
    refills_remaining: 0,
    notes: '',
  });

  useEffect(() => {
    loadMedications();
    loadTodayLogs();
  }, []);

  const loadMedications = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('medications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setMedications(data || []);
    } catch (error: any) {
      toast.error('Failed to load medications');
    } finally {
      setLoading(false);
    }
  };

  const loadTodayLogs = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const today = format(new Date(), 'yyyy-MM-dd');

      const { data, error } = await supabase
        .from('medication_logs')
        .select(`
          *,
          medications (*)
        `)
        .eq('user_id', user.id)
        .gte('scheduled_time', `${today}T00:00:00`)
        .lte('scheduled_time', `${today}T23:59:59`)
        .order('scheduled_time', { ascending: true });

      if (error) throw error;

      const formatted = (data || []).map(log => ({
        ...log,
        medication: log.medications,
      }));

      setLogs(formatted);
    } catch (error: any) {
      toast.error('Failed to load medication logs');
    }
  };

  const handleAddMedication = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      if (!newMedication.name || !newMedication.dosage) {
        toast.error('Please fill in required fields');
        return;
      }

      const medicationData: any = {
        user_id: user.id,
        name: newMedication.name,
        dosage: newMedication.dosage,
        frequency: newMedication.frequency,
        route: newMedication.route,
        start_date: newMedication.start_date,
        is_active: true,
      };

      if (newMedication.end_date) medicationData.end_date = newMedication.end_date;
      if (newMedication.prescribed_by) medicationData.prescribed_by = newMedication.prescribed_by;
      if (newMedication.refills_remaining) medicationData.refills_remaining = newMedication.refills_remaining;
      if (newMedication.notes) medicationData.notes = newMedication.notes;

      const { error } = await supabase
        .from('medications')
        .insert([medicationData]);

      if (error) throw error;

      toast.success('Medication added successfully');
      setShowAddModal(false);
      setNewMedication({
        name: '',
        dosage: '',
        frequency: 'once_daily',
        route: 'oral',
        start_date: format(new Date(), 'yyyy-MM-dd'),
        end_date: '',
        prescribed_by: '',
        refills_remaining: 0,
        notes: '',
      });
      await loadMedications();
    } catch (error: any) {
      toast.error('Failed to add medication');
    }
  };

  const handleLogDose = async (medicationId: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from('medication_logs')
        .insert([{
          user_id:        user.id,
          medication_id:  medicationId,
          scheduled_time: new Date().toISOString(),
          taken_at:       new Date().toISOString(),
          status:         'taken',
        }]);

      if (error) throw error;

      toast.success('Dose logged successfully');
      await loadTodayLogs();
    } catch (error: any) {
      toast.error('Failed to log dose');
    }
  };

  const handleToggleActive = async (medicationId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('medications')
        .update({ is_active: !currentStatus })
        .eq('id', medicationId);

      if (error) throw error;

      toast.success(currentStatus ? 'Medication deactivated' : 'Medication activated');
      await loadMedications();
    } catch (error: any) {
      toast.error('Failed to update medication');
    }
  };

  const handleDeleteMedication = async (medicationId: string) => {
    if (!confirm('Are you sure you want to delete this medication?')) return;

    try {
      const { error } = await supabase
        .from('medications')
        .delete()
        .eq('id', medicationId);

      if (error) throw error;
      toast.success('Medication deleted');
      await loadMedications();
    } catch (error: any) {
      toast.error('Failed to delete medication');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const activeMedications = medications.filter(m => m.is_active);
  const inactiveMedications = medications.filter(m => !m.is_active);

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-blue-100 rounded-lg">
            <Pill className="w-8 h-8 text-blue-600" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Medications</h2>
            <p className="text-gray-600">Manage and track your medications</p>
          </div>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="w-5 h-5" />
          Add Medication
        </button>
      </div>

      <div className="flex gap-4 mb-6">
        <button
          onClick={() => setActiveTab('active')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            activeTab === 'active'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Active Medications ({activeMedications.length})
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            activeTab === 'history'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Today's Log ({logs.length})
        </button>
      </div>

      {activeTab === 'active' && (
        <div className="space-y-4">
          {activeMedications.length === 0 ? (
            <div className="bg-white rounded-lg shadow-md p-12 text-center">
              <Pill className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No Active Medications</h3>
              <p className="text-gray-600 mb-6">
                Start tracking your medications for better adherence
              </p>
              <button
                onClick={() => setShowAddModal(true)}
                className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <Plus className="w-5 h-5" />
                Add Your First Medication
              </button>
            </div>
          ) : (
            <>
              {activeMedications.map((medication) => (
                <div key={medication.id} className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold text-gray-900 mb-1">{medication.name}</h3>
                      <div className="flex flex-wrap gap-2 mb-2">
                        <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                          {medication.dosage}
                        </span>
                        <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">
                          {medication.frequency.replace(/_/g, ' ')}
                        </span>
                        <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm font-medium">
                          {medication.route}
                        </span>
                      </div>
                      <div className="text-sm text-gray-600 space-y-1">
                        <p>Started: {format(parseISO(medication.start_date), 'MMM d, yyyy')}</p>
                        {medication.end_date && (
                          <p>Ends: {format(parseISO(medication.end_date), 'MMM d, yyyy')}</p>
                        )}
                        {medication.prescribed_by && (
                          <p>Prescribed by: {medication.prescribed_by}</p>
                        )}
                        {medication.refills_remaining !== undefined && (
                          <p>Refills remaining: {medication.refills_remaining}</p>
                        )}
                      </div>
                      {medication.instructions && (
                        <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                          <p className="text-sm text-gray-700">{medication.instructions}</p>
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleLogDose(medication.id)}
                        className="p-2 text-green-600 hover:bg-green-50 rounded-lg"
                        title="Log dose taken"
                      >
                        <CheckCircle className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => handleToggleActive(medication.id, medication.is_active)}
                        className="p-2 text-orange-600 hover:bg-orange-50 rounded-lg"
                        title="Deactivate"
                      >
                        <AlertCircle className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => handleDeleteMedication(medication.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                        title="Delete"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {inactiveMedications.length > 0 && (
                <div className="mt-8">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Inactive Medications</h3>
                  <div className="space-y-3">
                    {inactiveMedications.map((medication) => (
                      <div key={medication.id} className="bg-gray-50 rounded-lg p-4 opacity-60">
                        <div className="flex justify-between items-center">
                          <div>
                            <h4 className="font-medium text-gray-900">{medication.name}</h4>
                            <p className="text-sm text-gray-600">{medication.dosage} - {medication.frequency.replace(/_/g, ' ')}</p>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleToggleActive(medication.id, medication.is_active)}
                              className="px-3 py-1 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700"
                            >
                              Reactivate
                            </button>
                            <button
                              onClick={() => handleDeleteMedication(medication.id)}
                              className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {activeTab === 'history' && (
        <div className="space-y-4">
          {logs.length === 0 ? (
            <div className="bg-white rounded-lg shadow-md p-12 text-center">
              <Clock className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No Doses Logged Today</h3>
              <p className="text-gray-600">
                Log your medication doses to track adherence
              </p>
            </div>
          ) : (
            <>
              {logs.map((log) => (
                <div key={log.id} className="bg-white rounded-lg shadow-md p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900 mb-1">
                        {log.medication?.name || 'Unknown Medication'}
                      </h3>
                      <div className="flex flex-wrap gap-2 mb-2">
                        <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">{log.medication?.dosage}</span>
                        <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full text-xs">{log.medication?.route}</span>
                      </div>
                      <div className="text-sm text-gray-600 space-y-0.5 mb-2">
                        {log.medication?.end_date && (
                          <p>Ends: {format(parseISO(log.medication.end_date), 'MMM d, yyyy')}</p>
                        )}
                        {log.medication?.prescribed_by && (
                          <p>Prescribed by: {log.medication.prescribed_by}</p>
                        )}
                        {log.medication?.instructions && (
                          <p className="italic text-gray-500">{log.medication.instructions}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-4 text-sm">
                        <div className="flex items-center gap-1 text-gray-600">
                          <Clock className="w-4 h-4" />
                          Scheduled: {format(parseISO(log.scheduled_time), 'h:mm a')}
                        </div>
                        {log.taken_at && (
                          <div className="flex items-center gap-1 text-green-600">
                            <CheckCircle className="w-4 h-4" />
                            Taken: {format(parseISO(log.taken_at), 'h:mm a')}
                          </div>
                        )}
                      </div>
                      {log.notes && (
                        <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                          <p className="text-sm text-gray-700">{log.notes}</p>
                        </div>
                      )}
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                      log.status === 'taken' ? 'bg-green-100 text-green-700' :
                      log.status === 'missed' ? 'bg-red-100 text-red-700' :
                      log.status === 'skipped' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>
                      {log.status}
                    </span>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      )}

      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">Add Medication</h2>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Medication Name *
                </label>
                <input
                  type="text"
                  value={newMedication.name}
                  onChange={e => setNewMedication({ ...newMedication, name: e.target.value })}
                  placeholder="e.g., Metformin"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Dosage *
                  </label>
                  <input
                    type="text"
                    value={newMedication.dosage}
                    onChange={e => setNewMedication({ ...newMedication, dosage: e.target.value })}
                    placeholder="e.g., 500mg"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Frequency
                  </label>
                  <select
                    value={newMedication.frequency}
                    onChange={e => setNewMedication({ ...newMedication, frequency: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="once_daily">Once Daily</option>
                    <option value="twice_daily">Twice Daily</option>
                    <option value="three_times_daily">Three Times Daily</option>
                    <option value="four_times_daily">Four Times Daily</option>
                    <option value="every_other_day">Every Other Day</option>
                    <option value="weekly">Weekly</option>
                    <option value="as_needed">As Needed</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Route
                  </label>
                  <select
                    value={newMedication.route}
                    onChange={e => setNewMedication({ ...newMedication, route: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="oral">Oral</option>
                    <option value="sublingual">Sublingual</option>
                    <option value="topical">Topical</option>
                    <option value="injection">Injection</option>
                    <option value="inhalation">Inhalation</option>
                    <option value="rectal">Rectal</option>
                    <option value="ophthalmic">Ophthalmic</option>
                    <option value="otic">Otic</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Refills Remaining
                  </label>
                  <input
                    type="number"
                    value={newMedication.refills_remaining}
                    onChange={e => setNewMedication({ ...newMedication, refills_remaining: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={newMedication.start_date}
                    onChange={e => setNewMedication({ ...newMedication, start_date: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    End Date (optional)
                  </label>
                  <input
                    type="date"
                    value={newMedication.end_date}
                    onChange={e => setNewMedication({ ...newMedication, end_date: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Prescribed By (optional)
                </label>
                <input
                  type="text"
                  value={newMedication.prescribed_by}
                  onChange={e => setNewMedication({ ...newMedication, prescribed_by: e.target.value })}
                  placeholder="Dr. Smith"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Notes (optional)
                </label>
                <textarea
                  value={newMedication.notes}
                  onChange={e => setNewMedication({ ...newMedication, notes: e.target.value })}
                  rows={3}
                  placeholder="Any special instructions or notes..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={handleAddMedication}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Add Medication
              </button>
              <button
                onClick={() => setShowAddModal(false)}
                className="flex-1 px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
