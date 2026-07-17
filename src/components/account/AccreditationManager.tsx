import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { Award, Plus, Edit2, Trash2, X, Save, Calendar, FileText, Building2 } from 'lucide-react';

interface Accreditation {
  id: string;
  accreditation_name: string;
  accrediting_body: string;
  certificate_number: string;
  issue_date: string;
  expiry_date: string | null;
  status: 'active' | 'expired' | 'revoked';
  certificate_url: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

interface AccreditationManagerProps {
  profileId: string;
}

export const AccreditationManager: React.FC<AccreditationManagerProps> = ({ profileId }) => {
  const [accreditations, setAccreditations] = useState<Accreditation[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    accreditation_name: '',
    accrediting_body: '',
    certificate_number: '',
    issue_date: '',
    expiry_date: '',
    status: 'active' as const,
    certificate_url: '',
    notes: ''
  });

  useEffect(() => {
    fetchAccreditations();
  }, [profileId]);

  const fetchAccreditations = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('healthcare_accreditations')
        .select('*')
        .eq('healthcare_provider_id', profileId)
        .order('issue_date', { ascending: false });

      if (error) throw error;
      setAccreditations(data || []);
    } catch (error) {
      console.error('Error fetching accreditations:', error);
      toast.error('Failed to load accreditations');
    } finally {
      setLoading(false);
    }
  };

  const resetFormData = () => {
    setFormData({
      accreditation_name: '',
      accrediting_body: '',
      certificate_number: '',
      issue_date: '',
      expiry_date: '',
      status: 'active',
      certificate_url: '',
      notes: ''
    });
  };

  const resetForm = () => {
    resetFormData();
    setIsAddingNew(false);
    setEditingId(null);
  };

  const handleAdd = () => {
    resetFormData();
    setIsAddingNew(true);
    setEditingId(null);
  };

  const handleEdit = (accreditation: Accreditation) => {
    setFormData({
      accreditation_name: accreditation.accreditation_name,
      accrediting_body: accreditation.accrediting_body,
      certificate_number: accreditation.certificate_number || '',
      issue_date: accreditation.issue_date,
      expiry_date: accreditation.expiry_date || '',
      status: accreditation.status,
      certificate_url: accreditation.certificate_url || '',
      notes: accreditation.notes || ''
    });
    setEditingId(accreditation.id);
    setIsAddingNew(false);
  };

  const handleSave = async () => {
    try {
      if (!formData.accreditation_name || !formData.accrediting_body || !formData.issue_date) {
        toast.error('Please fill in all required fields');
        return;
      }

      const dataToSave = {
        healthcare_provider_id: profileId,
        accreditation_name: formData.accreditation_name,
        accrediting_body: formData.accrediting_body,
        certificate_number: formData.certificate_number || null,
        issue_date: formData.issue_date,
        expiry_date: formData.expiry_date || null,
        status: formData.status,
        certificate_url: formData.certificate_url || null,
        notes: formData.notes || null
      };

      if (editingId) {
        const { error } = await supabase
          .from('healthcare_accreditations')
          .update(dataToSave)
          .eq('id', editingId);

        if (error) throw error;
        toast.success('Accreditation updated successfully');
      } else {
        const { error } = await supabase
          .from('healthcare_accreditations')
          .insert([dataToSave]);

        if (error) throw error;
        toast.success('Accreditation added successfully');
      }

      resetForm();
      fetchAccreditations();
    } catch (error) {
      console.error('Error saving accreditation:', error);
      toast.error('Failed to save accreditation');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this accreditation?')) return;

    try {
      const { error } = await supabase
        .from('healthcare_accreditations')
        .delete()
        .eq('id', id);

      if (error) throw error;
      toast.success('Accreditation deleted successfully');
      fetchAccreditations();
    } catch (error) {
      console.error('Error deleting accreditation:', error);
      toast.error('Failed to delete accreditation');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'expired':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'revoked':
        return 'bg-gray-100 text-gray-800 border-gray-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-32">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-green-500"></div>
      </div>
    );
  }

  return (
    <div className="border border-gray-200 rounded-lg p-6 bg-gray-50">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold flex items-center">
          <Award className="h-5 w-5 mr-2 text-green-600" />
          Accreditations & Certifications
        </h3>
        {!isAddingNew && !editingId && (
          <button
            onClick={handleAdd}
            className="flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Accreditation
          </button>
        )}
      </div>

      {(isAddingNew || editingId) && (
        <div className="mb-6 p-4 border border-gray-300 rounded-lg bg-white">
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-medium text-gray-900">
              {editingId ? 'Edit Accreditation' : 'Add New Accreditation'}
            </h4>
            <button onClick={resetForm} className="text-gray-400 hover:text-gray-600">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Accreditation Name *
              </label>
              <input
                type="text"
                value={formData.accreditation_name}
                onChange={(e) => setFormData({ ...formData, accreditation_name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500"
                placeholder="e.g., ISO 9001:2015"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Accrediting Body *
              </label>
              <input
                type="text"
                value={formData.accrediting_body}
                onChange={(e) => setFormData({ ...formData, accrediting_body: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500"
                placeholder="e.g., International Organization for Standardization"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Certificate Number
              </label>
              <input
                type="text"
                value={formData.certificate_number}
                onChange={(e) => setFormData({ ...formData, certificate_number: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500"
                placeholder="Certificate or reference number"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500"
              >
                <option value="active">Active</option>
                <option value="expired">Expired</option>
                <option value="revoked">Revoked</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Issue Date *
              </label>
              <input
                type="date"
                value={formData.issue_date}
                onChange={(e) => setFormData({ ...formData, issue_date: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Expiry Date
              </label>
              <input
                type="date"
                value={formData.expiry_date}
                onChange={(e) => setFormData({ ...formData, expiry_date: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Certificate URL
              </label>
              <input
                type="url"
                value={formData.certificate_url}
                onChange={(e) => setFormData({ ...formData, certificate_url: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500"
                placeholder="https://..."
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Notes
              </label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500"
                rows={3}
                placeholder="Additional information about this accreditation..."
              />
            </div>
          </div>

          <div className="flex gap-2 mt-4">
            <button
              onClick={handleSave}
              className="flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
            >
              <Save className="h-4 w-4 mr-2" />
              Save
            </button>
            <button
              onClick={resetForm}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {accreditations.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <Award className="h-12 w-12 mx-auto mb-3 text-gray-400" />
          <p>No accreditations added yet</p>
          <p className="text-sm mt-1">Add your institution's accreditations and certifications</p>
        </div>
      ) : (
        <div className="space-y-4">
          {accreditations.map((accreditation) => (
            <div
              key={accreditation.id}
              className="p-4 border border-gray-200 rounded-lg bg-white hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h4 className="font-semibold text-gray-900">
                      {accreditation.accreditation_name}
                    </h4>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(accreditation.status)}`}>
                      {accreditation.status.charAt(0).toUpperCase() + accreditation.status.slice(1)}
                    </span>
                  </div>

                  <div className="space-y-1 text-sm text-gray-600">
                    <div className="flex items-center">
                      <Building2 className="h-4 w-4 mr-2" />
                      <span>{accreditation.accrediting_body}</span>
                    </div>

                    {accreditation.certificate_number && (
                      <div className="flex items-center">
                        <FileText className="h-4 w-4 mr-2" />
                        <span>Certificate: {accreditation.certificate_number}</span>
                      </div>
                    )}

                    <div className="flex items-center">
                      <Calendar className="h-4 w-4 mr-2" />
                      <span>
                        Issued: {new Date(accreditation.issue_date).toLocaleDateString()}
                        {accreditation.expiry_date && (
                          <> | Expires: {new Date(accreditation.expiry_date).toLocaleDateString()}</>
                        )}
                      </span>
                    </div>

                    {accreditation.notes && (
                      <p className="mt-2 text-gray-700">{accreditation.notes}</p>
                    )}

                    {accreditation.certificate_url && (
                      <a
                        href={accreditation.certificate_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center text-green-600 hover:text-green-700 mt-2"
                      >
                        <FileText className="h-4 w-4 mr-1" />
                        View Certificate
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleEdit(accreditation)}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                    title="Edit"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(accreditation.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-md transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
