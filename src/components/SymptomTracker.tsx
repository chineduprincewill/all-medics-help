import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { AlertCircle, Plus, X, TrendingUp, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import { format, parseISO } from 'date-fns';

interface Symptom {
  id: string;
  symptom_name: string;
  severity: number;
  body_part?: string;
  onset_date: string;
  triggers?: string;
  notes?: string;
  is_resolved: boolean;
  resolved_date?: string;
}

export default function SymptomTracker() {
  const [symptoms, setSymptoms] = useState<Symptom[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'active' | 'resolved'>('active');

  const [newSymptom, setNewSymptom] = useState({
    symptom_name: '',
    severity: 5,
    body_part: '',
    onset_date: format(new Date(), 'yyyy-MM-dd'),
    triggers: '',
    notes: '',
  });

  useEffect(() => {
    loadSymptoms();
  }, []);

  const loadSymptoms = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('symptoms')
        .select('*')
        .eq('user_id', user.id)
        .order('onset_date', { ascending: false });

      if (error) throw error;
      setSymptoms(data || []);
    } catch (error: any) {
      toast.error('Failed to load symptoms');
    } finally {
      setLoading(false);
    }
  };

  const handleAddSymptom = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      if (!newSymptom.symptom_name) {
        toast.error('Please enter a symptom name');
        return;
      }

      const symptomData: any = {
        user_id: user.id,
        symptom_name: newSymptom.symptom_name,
        severity: newSymptom.severity,
        onset_date: newSymptom.onset_date,
        is_resolved: false,
      };

      if (newSymptom.body_part) symptomData.body_part = newSymptom.body_part;
      if (newSymptom.triggers) symptomData.triggers = newSymptom.triggers;
      if (newSymptom.notes) symptomData.notes = newSymptom.notes;

      const { error } = await supabase
        .from('symptoms')
        .insert([symptomData]);

      if (error) throw error;

      toast.success('Symptom recorded successfully');
      setShowAddModal(false);
      setNewSymptom({
        symptom_name: '',
        severity: 5,
        body_part: '',
        onset_date: format(new Date(), 'yyyy-MM-dd'),
        triggers: '',
        notes: '',
      });
      await loadSymptoms();
    } catch (error: any) {
      toast.error('Failed to record symptom');
    }
  };

  const handleResolveSymptom = async (symptomId: string) => {
    try {
      const { error } = await supabase
        .from('symptoms')
        .update({
          is_resolved: true,
          resolved_date: new Date().toISOString().split('T')[0],
        })
        .eq('id', symptomId);

      if (error) throw error;

      toast.success('Symptom marked as resolved');
      await loadSymptoms();
    } catch (error: any) {
      toast.error('Failed to update symptom');
    }
  };

  const handleDeleteSymptom = async (symptomId: string) => {
    if (!confirm('Are you sure you want to delete this symptom?')) return;

    try {
      const { error } = await supabase
        .from('symptoms')
        .delete()
        .eq('id', symptomId);

      if (error) throw error;
      toast.success('Symptom deleted');
      await loadSymptoms();
    } catch (error: any) {
      toast.error('Failed to delete symptom');
    }
  };

  const getSeverityColor = (severity: number) => {
    if (severity <= 3) return 'bg-yellow-100 text-yellow-700 border-yellow-300';
    if (severity <= 6) return 'bg-orange-100 text-orange-700 border-orange-300';
    return 'bg-red-100 text-red-700 border-red-300';
  };

  const getSeverityLabel = (severity: number) => {
    if (severity <= 3) return 'Mild';
    if (severity <= 6) return 'Moderate';
    return 'Severe';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const activeSymptoms = symptoms.filter(s => !s.is_resolved);
  const resolvedSymptoms = symptoms.filter(s => s.is_resolved);

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-orange-100 rounded-lg">
            <AlertCircle className="w-8 h-8 text-orange-600" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Symptom Tracker</h2>
            <p className="text-gray-600">Monitor and track your symptoms over time</p>
          </div>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="w-5 h-5" />
          Log Symptom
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
          Active Symptoms ({activeSymptoms.length})
        </button>
        <button
          onClick={() => setActiveTab('resolved')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            activeTab === 'resolved'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Resolved ({resolvedSymptoms.length})
        </button>
      </div>

      <div className="space-y-4">
        {activeTab === 'active' && activeSymptoms.length === 0 && (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <AlertCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No Active Symptoms</h3>
            <p className="text-gray-600 mb-6">
              Track symptoms to help identify patterns and communicate with your healthcare provider
            </p>
            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Plus className="w-5 h-5" />
              Log Your First Symptom
            </button>
          </div>
        )}

        {activeTab === 'active' && activeSymptoms.map((symptom) => (
          <div key={symptom.id} className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
            <div className="flex justify-between items-start mb-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="text-xl font-semibold text-gray-900">{symptom.symptom_name}</h3>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getSeverityColor(symptom.severity)}`}>
                    {getSeverityLabel(symptom.severity)} ({symptom.severity}/10)
                  </span>
                </div>
                {symptom.body_part && (
                  <p className="text-sm text-gray-600 mb-2">Affected area: {symptom.body_part}</p>
                )}
                <p className="text-sm text-gray-600">
                  Onset: {format(parseISO(symptom.onset_date), 'EEEE, MMMM d, yyyy')}
                </p>
                {symptom.triggers && (
                  <div className="mt-3 p-3 bg-yellow-50 rounded-lg">
                    <p className="text-xs font-medium text-yellow-800 mb-1">Triggers</p>
                    <p className="text-sm text-yellow-900">{symptom.triggers}</p>
                  </div>
                )}
                {symptom.notes && (
                  <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs font-medium text-gray-600 mb-1">Notes</p>
                    <p className="text-sm text-gray-700">{symptom.notes}</p>
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleResolveSymptom(symptom.id)}
                  className="p-2 text-green-600 hover:bg-green-50 rounded-lg"
                  title="Mark as resolved"
                >
                  <CheckCircle className="w-5 h-5" />
                </button>
                <button
                  onClick={() => handleDeleteSymptom(symptom.id)}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                  title="Delete"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        ))}

        {activeTab === 'resolved' && resolvedSymptoms.length === 0 && (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <CheckCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No Resolved Symptoms</h3>
            <p className="text-gray-600">
              Resolved symptoms will appear here
            </p>
          </div>
        )}

        {activeTab === 'resolved' && resolvedSymptoms.map((symptom) => (
          <div key={symptom.id} className="bg-white rounded-lg shadow-md p-6 opacity-75">
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="text-xl font-semibold text-gray-900">{symptom.symptom_name}</h3>
                  <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">
                    Resolved
                  </span>
                </div>
                <div className="text-sm text-gray-600 space-y-1">
                  <p>Onset: {format(parseISO(symptom.onset_date), 'MMM d, yyyy')}</p>
                  {symptom.resolved_date && (
                    <p>Resolved: {format(parseISO(symptom.resolved_date), 'MMM d, yyyy')}</p>
                  )}
                  {symptom.body_part && <p>Location: {symptom.body_part}</p>}
                </div>
              </div>
              <button
                onClick={() => handleDeleteSymptom(symptom.id)}
                className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">Log Symptom</h2>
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
                  Symptom *
                </label>
                <input
                  type="text"
                  value={newSymptom.symptom_name}
                  onChange={e => setNewSymptom({ ...newSymptom, symptom_name: e.target.value })}
                  placeholder="e.g., Headache, Nausea, Fatigue"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Severity (1-10)
                </label>
                <div className="flex items-center gap-4">
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={newSymptom.severity}
                    onChange={e => setNewSymptom({ ...newSymptom, severity: parseInt(e.target.value) })}
                    className="flex-1"
                  />
                  <span className={`px-4 py-2 rounded-lg font-semibold min-w-[100px] text-center ${getSeverityColor(newSymptom.severity)}`}>
                    {newSymptom.severity}/10
                  </span>
                </div>
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>Mild (1-3)</span>
                  <span>Moderate (4-6)</span>
                  <span>Severe (7-10)</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Body Part (optional)
                  </label>
                  <input
                    type="text"
                    value={newSymptom.body_part}
                    onChange={e => setNewSymptom({ ...newSymptom, body_part: e.target.value })}
                    placeholder="e.g., Head, Stomach, Chest"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Onset Date
                  </label>
                  <input
                    type="date"
                    value={newSymptom.onset_date}
                    onChange={e => setNewSymptom({ ...newSymptom, onset_date: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Triggers (optional)
                </label>
                <input
                  type="text"
                  value={newSymptom.triggers}
                  onChange={e => setNewSymptom({ ...newSymptom, triggers: e.target.value })}
                  placeholder="e.g., Certain foods, stress, lack of sleep"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Additional Notes (optional)
                </label>
                <textarea
                  value={newSymptom.notes}
                  onChange={e => setNewSymptom({ ...newSymptom, notes: e.target.value })}
                  rows={3}
                  placeholder="Any additional information about this symptom..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={handleAddSymptom}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Log Symptom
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
