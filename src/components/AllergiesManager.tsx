import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { AlertCircle, Plus, X } from 'lucide-react';
import { toast } from 'sonner';

interface Allergy {
  id: string;
  allergen: string;
  category: string;
  severity: string;
  reaction: string;
  diagnosed_date?: string;
  notes?: string;
}

export default function AllergiesManager() {
  const [allergies, setAllergies] = useState<Allergy[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(true);

  const [newAllergy, setNewAllergy] = useState({
    allergen: '',
    category: 'food',
    severity: 'moderate',
    reaction: '',
    diagnosed_date: '',
    notes: '',
  });

  useEffect(() => {
    loadAllergies();
  }, []);

  const loadAllergies = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('allergies')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setAllergies(data || []);
    } catch (error: any) {
      toast.error('Failed to load allergies');
    } finally {
      setLoading(false);
    }
  };

  const handleAddAllergy = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      if (!newAllergy.allergen || !newAllergy.reaction) {
        toast.error('Please enter allergen and reaction');
        return;
      }

      const allergyData: any = {
        user_id: user.id,
        allergen: newAllergy.allergen,
        category: newAllergy.category,
        severity: newAllergy.severity,
        reaction: newAllergy.reaction,
      };

      if (newAllergy.diagnosed_date) allergyData.diagnosed_date = newAllergy.diagnosed_date;
      if (newAllergy.notes) allergyData.notes = newAllergy.notes;

      const { error } = await supabase
        .from('allergies')
        .insert([allergyData]);

      if (error) throw error;

      toast.success('Allergy added successfully');
      setShowAddModal(false);
      setNewAllergy({
        allergen: '',
        category: 'food',
        severity: 'moderate',
        reaction: '',
        diagnosed_date: '',
        notes: '',
      });
      await loadAllergies();
    } catch (error: any) {
      toast.error('Failed to add allergy');
    }
  };

  const handleDeleteAllergy = async (allergyId: string) => {
    if (!confirm('Are you sure you want to delete this allergy?')) return;

    try {
      const { error } = await supabase
        .from('allergies')
        .delete()
        .eq('id', allergyId);

      if (error) throw error;
      toast.success('Allergy deleted');
      await loadAllergies();
    } catch (error: any) {
      toast.error('Failed to delete allergy');
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'mild':
        return 'bg-yellow-100 text-yellow-700 border-yellow-300';
      case 'moderate':
        return 'bg-orange-100 text-orange-700 border-orange-300';
      case 'severe':
      case 'life-threatening':
        return 'bg-red-100 text-red-700 border-red-300';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-300';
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
            <AlertCircle className="w-8 h-8 text-red-600" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Allergy Management</h2>
            <p className="text-gray-600">Track and manage your allergies and sensitivities</p>
          </div>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="w-5 h-5" />
          Add Allergy
        </button>
      </div>

      <div className="space-y-4">
        {allergies.length === 0 && (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <AlertCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No Allergies Recorded</h3>
            <p className="text-gray-600 mb-6">
              Keep track of your allergies to ensure safe medical care
            </p>
            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Plus className="w-5 h-5" />
              Add Your First Allergy
            </button>
          </div>
        )}

        {allergies.map((allergy) => (
          <div key={allergy.id} className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow border-l-4 border-red-500">
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <AlertCircle className="w-6 h-6 text-red-600" />
                  <h3 className="text-xl font-semibold text-gray-900">{allergy.allergen}</h3>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getSeverityColor(allergy.severity)}`}>
                    {allergy.severity}
                  </span>
                </div>
                <div className="ml-9 space-y-2">
                  <p className="text-sm">
                    <span className="font-medium text-gray-700">Type:</span>{' '}
                    <span className="text-gray-600 capitalize">{allergy.category}</span>
                  </p>
                  <p className="text-sm">
                    <span className="font-medium text-gray-700">Reaction:</span>{' '}
                    <span className="text-gray-600">{allergy.reaction}</span>
                  </p>
                  {allergy.diagnosed_date && (
                    <p className="text-sm text-gray-600">
                      Diagnosed: {new Date(allergy.diagnosed_date).toLocaleDateString()}
                    </p>
                  )}
                  {allergy.notes && (
                    <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                      <p className="text-xs font-medium text-gray-600 mb-1">Additional Notes</p>
                      <p className="text-sm text-gray-700">{allergy.notes}</p>
                    </div>
                  )}
                </div>
              </div>
              <button
                onClick={() => handleDeleteAllergy(allergy.id)}
                className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                title="Delete"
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
              <h2 className="text-2xl font-bold">Add Allergy</h2>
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
                  Allergen *
                </label>
                <input
                  type="text"
                  value={newAllergy.allergen}
                  onChange={e => setNewAllergy({ ...newAllergy, allergen: e.target.value })}
                  placeholder="e.g., Peanuts, Penicillin, Pollen"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Allergy Type
                  </label>
                  <select
                    value={newAllergy.category}
                    onChange={e => setNewAllergy({ ...newAllergy, category: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="food">Food</option>
                    <option value="medication">Medication</option>
                    <option value="environmental">Environmental</option>
                    <option value="insect">Insect</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Severity
                  </label>
                  <select
                    value={newAllergy.severity}
                    onChange={e => setNewAllergy({ ...newAllergy, severity: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="mild">Mild</option>
                    <option value="moderate">Moderate</option>
                    <option value="severe">Severe</option>
                    <option value="life-threatening">Life-Threatening</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Reaction *
                </label>
                <input
                  type="text"
                  value={newAllergy.reaction}
                  onChange={e => setNewAllergy({ ...newAllergy, reaction: e.target.value })}
                  placeholder="e.g., Hives, Difficulty breathing, Swelling"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Diagnosed Date (optional)
                </label>
                <input
                  type="date"
                  value={newAllergy.diagnosed_date}
                  onChange={e => setNewAllergy({ ...newAllergy, diagnosed_date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Additional Notes (optional)
                </label>
                <textarea
                  value={newAllergy.notes}
                  onChange={e => setNewAllergy({ ...newAllergy, notes: e.target.value })}
                  rows={3}
                  placeholder="Any additional information..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={handleAddAllergy}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Add Allergy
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
