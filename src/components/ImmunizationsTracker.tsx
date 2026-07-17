import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Syringe, Plus, X, Calendar } from 'lucide-react';
import { toast } from 'sonner';
import { format, parseISO } from 'date-fns';

interface Immunization {
  id: string;
  vaccine_name: string;
  date_administered: string;
  dose_number?: number;
  administered_by?: string;
  lot_number?: string;
  next_dose_date?: string;
  notes?: string;
}

export default function ImmunizationsTracker() {
  const [immunizations, setImmunizations] = useState<Immunization[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(true);

  const [newImmunization, setNewImmunization] = useState({
    vaccine_name: '',
    date_administered: format(new Date(), 'yyyy-MM-dd'),
    dose_number: 1,
    administered_by: '',
    lot_number: '',
    next_dose_date: '',
    notes: '',
  });

  useEffect(() => {
    loadImmunizations();
  }, []);

  const loadImmunizations = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('immunizations')
        .select('*')
        .eq('user_id', user.id)
        .order('date_administered', { ascending: false });

      if (error) throw error;
      setImmunizations(data || []);
    } catch (error: any) {
      toast.error('Failed to load immunization records');
    } finally {
      setLoading(false);
    }
  };

  const handleAddImmunization = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      if (!newImmunization.vaccine_name) {
        toast.error('Please enter a vaccine name');
        return;
      }

      const immunizationData: any = {
        user_id: user.id,
        vaccine_name: newImmunization.vaccine_name,
        date_administered: newImmunization.date_administered,
        dose_number: newImmunization.dose_number,
      };

      if (newImmunization.administered_by) immunizationData.administered_by = newImmunization.administered_by;
      if (newImmunization.lot_number) immunizationData.lot_number = newImmunization.lot_number;
      if (newImmunization.next_dose_date) immunizationData.next_dose_date = newImmunization.next_dose_date;
      if (newImmunization.notes) immunizationData.notes = newImmunization.notes;

      const { error } = await supabase
        .from('immunizations')
        .insert([immunizationData]);

      if (error) throw error;

      toast.success('Immunization record added successfully');
      setShowAddModal(false);
      setNewImmunization({
        vaccine_name: '',
        date_administered: format(new Date(), 'yyyy-MM-dd'),
        dose_number: 1,
        administered_by: '',
        lot_number: '',
        next_dose_date: '',
        notes: '',
      });
      await loadImmunizations();
    } catch (error: any) {
      toast.error('Failed to add immunization record');
    }
  };

  const handleDeleteImmunization = async (immunizationId: string) => {
    if (!confirm('Are you sure you want to delete this immunization record?')) return;

    try {
      const { error } = await supabase
        .from('immunizations')
        .delete()
        .eq('id', immunizationId);

      if (error) throw error;
      toast.success('Immunization record deleted');
      await loadImmunizations();
    } catch (error: any) {
      toast.error('Failed to delete immunization record');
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
          <div className="p-3 bg-teal-100 rounded-lg">
            <Syringe className="w-8 h-8 text-teal-600" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Immunization Records</h2>
            <p className="text-gray-600">Track vaccination history and upcoming shots</p>
          </div>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="w-5 h-5" />
          Add Immunization
        </button>
      </div>

      <div className="space-y-4">
        {immunizations.length === 0 && (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <Syringe className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No Immunization Records</h3>
            <p className="text-gray-600 mb-6">
              Keep track of your vaccinations for better health management
            </p>
            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Plus className="w-5 h-5" />
              Add Your First Immunization
            </button>
          </div>
        )}

        {immunizations.map((immunization) => (
          <div key={immunization.id} className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="text-xl font-semibold text-gray-900">{immunization.vaccine_name}</h3>
                  {immunization.dose_number && (
                    <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                      Dose {immunization.dose_number}
                    </span>
                  )}
                </div>
                <div className="text-sm text-gray-600 space-y-1">
                  <p className="flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    Administered: {format(parseISO(immunization.date_administered), 'MMMM d, yyyy')}
                  </p>
                  {immunization.administered_by && (
                    <p>Administered by: {immunization.administered_by}</p>
                  )}
                  {immunization.lot_number && (
                    <p>Lot Number: {immunization.lot_number}</p>
                  )}
                  {immunization.next_dose_date && (
                    <p className="text-orange-600 font-medium">
                      Next Dose: {format(parseISO(immunization.next_dose_date), 'MMMM d, yyyy')}
                    </p>
                  )}
                </div>
                {immunization.notes && (
                  <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs font-medium text-gray-600 mb-1">Notes</p>
                    <p className="text-sm text-gray-700">{immunization.notes}</p>
                  </div>
                )}
              </div>
              <button
                onClick={() => handleDeleteImmunization(immunization.id)}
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
              <h2 className="text-2xl font-bold">Add Immunization Record</h2>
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
                  Vaccine Name *
                </label>
                <input
                  type="text"
                  value={newImmunization.vaccine_name}
                  onChange={e => setNewImmunization({ ...newImmunization, vaccine_name: e.target.value })}
                  placeholder="e.g., COVID-19, Influenza, Hepatitis B"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Date Administered *
                  </label>
                  <input
                    type="date"
                    value={newImmunization.date_administered}
                    onChange={e => setNewImmunization({ ...newImmunization, date_administered: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Dose Number
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={newImmunization.dose_number}
                    onChange={e => setNewImmunization({ ...newImmunization, dose_number: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Administered By (optional)
                  </label>
                  <input
                    type="text"
                    value={newImmunization.administered_by}
                    onChange={e => setNewImmunization({ ...newImmunization, administered_by: e.target.value })}
                    placeholder="e.g., Dr. Smith"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Lot Number (optional)
                  </label>
                  <input
                    type="text"
                    value={newImmunization.lot_number}
                    onChange={e => setNewImmunization({ ...newImmunization, lot_number: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Next Dose Date (optional)
                </label>
                <input
                  type="date"
                  value={newImmunization.next_dose_date}
                  onChange={e => setNewImmunization({ ...newImmunization, next_dose_date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Additional Notes (optional)
                </label>
                <textarea
                  value={newImmunization.notes}
                  onChange={e => setNewImmunization({ ...newImmunization, notes: e.target.value })}
                  rows={3}
                  placeholder="Any additional information..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={handleAddImmunization}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Add Immunization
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
