import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Activity, Plus, TrendingUp, X } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface VitalSign {
  id: string;
  recorded_at: string;
  systolic_bp?: number;
  diastolic_bp?: number;
  heart_rate?: number;
  temperature?: number;
  weight?: number;
  blood_glucose?: number;
  oxygen_saturation?: number;
  notes?: string;
}

export default function VitalSignsTracker() {
  const [vitals, setVitals] = useState<VitalSign[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(true);

  const [newVital, setNewVital] = useState({
    systolic_bp: '',
    diastolic_bp: '',
    heart_rate: '',
    temperature: '',
    weight: '',
    blood_glucose: '',
    oxygen_saturation: '',
    notes: '',
    recorded_at: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
  });

  useEffect(() => {
    loadVitals();
  }, []);

  const loadVitals = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('vital_signs')
        .select('*')
        .eq('user_id', user.id)
        .order('recorded_at', { ascending: false })
        .limit(20);

      if (error) throw error;
      setVitals(data || []);
    } catch (error: any) {
      toast.error('Failed to load vital signs');
    } finally {
      setLoading(false);
    }
  };

  const handleAddVital = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const vitalData: any = {
        user_id: user.id,
        recorded_at: newVital.recorded_at,
        measured_by: 'self',
      };

      if (newVital.systolic_bp) vitalData.systolic_bp = parseInt(newVital.systolic_bp);
      if (newVital.diastolic_bp) vitalData.diastolic_bp = parseInt(newVital.diastolic_bp);
      if (newVital.heart_rate) vitalData.heart_rate = parseInt(newVital.heart_rate);
      if (newVital.temperature) vitalData.temperature = parseFloat(newVital.temperature);
      if (newVital.weight) vitalData.weight = parseFloat(newVital.weight);
      if (newVital.blood_glucose) vitalData.blood_glucose = parseFloat(newVital.blood_glucose);
      if (newVital.oxygen_saturation) vitalData.oxygen_saturation = parseInt(newVital.oxygen_saturation);
      if (newVital.notes) vitalData.notes = newVital.notes;

      const { error } = await supabase
        .from('vital_signs')
        .insert([vitalData]);

      if (error) throw error;

      toast.success('Vital signs recorded successfully');
      setShowAddModal(false);
      setNewVital({
        systolic_bp: '',
        diastolic_bp: '',
        heart_rate: '',
        temperature: '',
        weight: '',
        blood_glucose: '',
        oxygen_saturation: '',
        notes: '',
        recorded_at: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
      });
      await loadVitals();
    } catch (error: any) {
      toast.error('Failed to record vital signs');
    }
  };

  const handleDeleteVital = async (vitalId: string) => {
    if (!confirm('Are you sure you want to delete this vital sign record?')) return;

    try {
      const { error } = await supabase
        .from('vital_signs')
        .delete()
        .eq('id', vitalId);

      if (error) throw error;
      toast.success('Vital sign deleted');
      await loadVitals();
    } catch (error: any) {
      toast.error('Failed to delete vital sign');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-red-100 rounded-lg">
            <Activity className="w-8 h-8 text-red-600" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Vital Signs</h2>
            <p className="text-gray-600">Track your key health measurements</p>
          </div>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="w-5 h-5" />
          Record Vitals
        </button>
      </div>

      {vitals.length === 0 ? (
        <div className="bg-white rounded-lg shadow-md p-12 text-center">
          <Activity className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No Vital Signs Recorded</h3>
          <p className="text-gray-600 mb-6">
            Start tracking your health by recording your vital signs
          </p>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-5 h-5" />
            Record Your First Vitals
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {vitals.map((vital) => (
            <div key={vital.id} className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <div className="text-sm text-gray-500 mb-1">
                    {format(new Date(vital.recorded_at), 'EEEE, MMMM d, yyyy h:mm a')}
                  </div>
                </div>
                <button
                  onClick={() => handleDeleteVital(vital.id)}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {vital.systolic_bp && vital.diastolic_bp && (
                  <div className="bg-red-50 rounded-lg p-3">
                    <div className="text-xs text-red-600 font-medium mb-1">Blood Pressure</div>
                    <div className="text-2xl font-bold text-red-700">
                      {vital.systolic_bp}/{vital.diastolic_bp}
                    </div>
                    <div className="text-xs text-red-600">mmHg</div>
                  </div>
                )}

                {vital.heart_rate && (
                  <div className="bg-pink-50 rounded-lg p-3">
                    <div className="text-xs text-pink-600 font-medium mb-1">Heart Rate</div>
                    <div className="text-2xl font-bold text-pink-700">{vital.heart_rate}</div>
                    <div className="text-xs text-pink-600">bpm</div>
                  </div>
                )}

                {vital.temperature && (
                  <div className="bg-orange-50 rounded-lg p-3">
                    <div className="text-xs text-orange-600 font-medium mb-1">Temperature</div>
                    <div className="text-2xl font-bold text-orange-700">{vital.temperature}</div>
                    <div className="text-xs text-orange-600">°C</div>
                  </div>
                )}

                {vital.weight && (
                  <div className="bg-blue-50 rounded-lg p-3">
                    <div className="text-xs text-blue-600 font-medium mb-1">Weight</div>
                    <div className="text-2xl font-bold text-blue-700">{vital.weight}</div>
                    <div className="text-xs text-blue-600">kg</div>
                  </div>
                )}

                {vital.blood_glucose && (
                  <div className="bg-purple-50 rounded-lg p-3">
                    <div className="text-xs text-purple-600 font-medium mb-1">Blood Glucose</div>
                    <div className="text-2xl font-bold text-purple-700">{vital.blood_glucose}</div>
                    <div className="text-xs text-purple-600">mg/dL</div>
                  </div>
                )}

                {vital.oxygen_saturation && (
                  <div className="bg-teal-50 rounded-lg p-3">
                    <div className="text-xs text-teal-600 font-medium mb-1">Oxygen Saturation</div>
                    <div className="text-2xl font-bold text-teal-700">{vital.oxygen_saturation}</div>
                    <div className="text-xs text-teal-600">%</div>
                  </div>
                )}
              </div>

              {vital.notes && (
                <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                  <div className="text-xs text-gray-600 font-medium mb-1">Notes</div>
                  <div className="text-sm text-gray-700">{vital.notes}</div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">Record Vital Signs</h2>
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
                  Date & Time
                </label>
                <input
                  type="datetime-local"
                  value={newVital.recorded_at}
                  onChange={e => setNewVital({ ...newVital, recorded_at: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Systolic BP (mmHg)
                  </label>
                  <input
                    type="number"
                    value={newVital.systolic_bp}
                    onChange={e => setNewVital({ ...newVital, systolic_bp: e.target.value })}
                    placeholder="120"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Diastolic BP (mmHg)
                  </label>
                  <input
                    type="number"
                    value={newVital.diastolic_bp}
                    onChange={e => setNewVital({ ...newVital, diastolic_bp: e.target.value })}
                    placeholder="80"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Heart Rate (bpm)
                  </label>
                  <input
                    type="number"
                    value={newVital.heart_rate}
                    onChange={e => setNewVital({ ...newVital, heart_rate: e.target.value })}
                    placeholder="70"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Temperature (°C)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={newVital.temperature}
                    onChange={e => setNewVital({ ...newVital, temperature: e.target.value })}
                    placeholder="36.5"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Weight (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={newVital.weight}
                    onChange={e => setNewVital({ ...newVital, weight: e.target.value })}
                    placeholder="70.0"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Blood Glucose (mg/dL)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={newVital.blood_glucose}
                    onChange={e => setNewVital({ ...newVital, blood_glucose: e.target.value })}
                    placeholder="100"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Oxygen Saturation (%)
                </label>
                <input
                  type="number"
                  value={newVital.oxygen_saturation}
                  onChange={e => setNewVital({ ...newVital, oxygen_saturation: e.target.value })}
                  placeholder="98"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Notes (optional)
                </label>
                <textarea
                  value={newVital.notes}
                  onChange={e => setNewVital({ ...newVital, notes: e.target.value })}
                  rows={3}
                  placeholder="Any relevant notes about these measurements..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={handleAddVital}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Save Vital Signs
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
