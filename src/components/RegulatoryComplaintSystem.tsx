import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import {
  AlertTriangle, Send, Clock, FileText, Building2, User,
  Calendar, MessageSquare, Eye, X, Upload, Trash2
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface Complaint {
  id: string;
  ticket_id: string | null;
  reference_id: string | null;
  customer_id: string;
  complaint_type: string;
  subject_type: string;
  subject_id: string | null;
  subject_name: string;
  title: string;
  description: string;
  incident_date: string;
  severity: string;
  status: string;
  verification_status: string;
  evidence_files: any[] | null;
  admin_notes: string | null;
  regulator_id: string | null;
  workflow_id: string | null;
  service_id: string | null;
  created_at: string;
  updated_at: string;
}

interface RegulatoryComplaintSystemProps {
  /** Pre-fill the form and open it immediately (used from Medical Transport dispute) */
  prefillReferenceId?: string;
  prefillTitle?: string;
  prefillDescription?: string;
  prefillTransporterName?: string;
  workflowId?: string;
  serviceId?: string;
  onDisputeSubmitted?: () => void;
}

interface Target {
  id: string;
  name: string;
  type: string;
}

const COMPLAINT_TYPES = [
  { value: 'malpractice', label: 'Medical Malpractice' },
  { value: 'negligence', label: 'Professional Negligence' },
  { value: 'unsafe_product', label: 'Unsafe Product' },
  { value: 'fraudulent_practice', label: 'Fraudulent Practice' },
  { value: 'unethical_conduct', label: 'Unethical Conduct' },
  { value: 'facility_safety', label: 'Facility Safety Issue' },
  { value: 'medication_error', label: 'Medication Error' },
  { value: 'billing_fraud', label: 'Billing Fraud' },
  { value: 'other', label: 'Other' }
];

const SEVERITY_LEVELS = [
  { value: 'low', label: 'Low - Minor issue', color: 'text-yellow-600 bg-yellow-50 border-yellow-200' },
  { value: 'medium', label: 'Medium - Significant concern', color: 'text-orange-600 bg-orange-50 border-orange-200' },
  { value: 'high', label: 'High - Serious incident', color: 'text-red-600 bg-red-50 border-red-200' },
  { value: 'critical', label: 'Critical - Life-threatening', color: 'text-red-800 bg-red-100 border-red-300' }
];

export default function RegulatoryComplaintSystem({
  prefillReferenceId,
  prefillTitle,
  prefillDescription,
  prefillTransporterName,
  workflowId,
  serviceId,
  onDisputeSubmitted,
}: RegulatoryComplaintSystemProps = {}) {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(!!prefillReferenceId);
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [searchTargets, setSearchTargets] = useState<Target[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [uploading, setUploading] = useState(false);

  const [formData, setFormData] = useState({
    title: prefillTitle || '',
    complaint_type: '',
    subject_type: 'healthcare_provider',
    subject_id: '',
    subject_name: prefillTransporterName || '',
    description: prefillDescription || '',
    incident_date: new Date().toISOString().split('T')[0],
    severity: 'medium',
    reference_id: prefillReferenceId || '',
    evidence_files: [] as File[]
  });

  useEffect(() => {
    fetchComplaints();
  }, []);

  const fetchComplaints = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('regulatory_complaints')
        .select('*')
        .eq('customer_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setComplaints(data || []);
    } catch (error: any) {
      console.error('Error fetching complaints:', error);
    } finally {
      setLoading(false);
    }
  };

  const searchTargetEntities = async (query: string, subjectType: string) => {
    try {
      let data: any[] = [];

      if (subjectType === 'provider' || subjectType === 'healthcare_provider') {
        const { data: providers, error } = await supabase
          .from('profiles')
          .select('id, full_name, specialization, specialization_id, sub_specialty')
          .eq('role', 'healthcare')
          .eq('entity_type', 'individual')
          .ilike('full_name', `%${query}%`)
          .limit(10);

        if (error) console.error('Provider search error:', error);

        // Resolve specialization names from the specializations lookup table
        const specIds = [...new Set((providers || []).map((p: any) => p.specialization_id).filter(Boolean))];
        const { data: specRows } = specIds.length > 0
          ? await supabase.from('specializations').select('id, name').in('id', specIds)
          : { data: [] };
        const specMap: Record<string, string> = {};
        (specRows || []).forEach((s: any) => { specMap[s.id] = s.name; });

        data = (providers || []).map((p: any) => {
          const spec = p.specialization
            || (p.specialization_id ? specMap[p.specialization_id] : null)
            || (Array.isArray(p.sub_specialty) && p.sub_specialty.length > 0 ? p.sub_specialty[0] : null);
          return {
            id: p.id,
            name: spec ? `${p.full_name} - ${spec}` : p.full_name,
            type: 'provider'
          };
        });
      } else if (subjectType === 'institution') {
        const { data: institutions, error } = await supabase
          .from('profiles')
          .select('id, full_name, provider_categories, entity_type, specialization_id, sub_specialty')
          .eq('role', 'healthcare')
          .eq('entity_type', 'institution')
          .not('full_name', 'is', null)
          .ilike('full_name', `%${query}%`)
          .limit(10);

        if (error) console.error('Institution search error:', error);

        // Resolve specialization names for institutions too
        const specIds = [...new Set((institutions || []).map((i: any) => i.specialization_id).filter(Boolean))];
        const { data: specRows } = specIds.length > 0
          ? await supabase.from('specializations').select('id, name').in('id', specIds)
          : { data: [] };
        const specMap: Record<string, string> = {};
        (specRows || []).forEach((s: any) => { specMap[s.id] = s.name; });

        data = (institutions || []).map((i: any) => {
          // Best available descriptor: provider_categories array → specialization lookup → sub_specialty → entity_type
          let descriptor: string | null = null;
          if (Array.isArray(i.provider_categories) && i.provider_categories.length > 0) {
            descriptor = i.provider_categories[0];
          } else if (i.specialization_id && specMap[i.specialization_id]) {
            descriptor = specMap[i.specialization_id];
          } else if (Array.isArray(i.sub_specialty) && i.sub_specialty.length > 0) {
            descriptor = i.sub_specialty[0];
          } else if (i.entity_type && i.entity_type !== 'institution') {
            descriptor = i.entity_type;
          }
          return {
            id: i.id,
            name: descriptor ? `${i.full_name} - ${descriptor}` : i.full_name,
            type: 'institution'
          };
        });
      } else if (subjectType === 'product') {
        const { data: products, error } = await supabase
          .from('products')
          .select('id, name, category, provider_id')
          .eq('is_published', true)
          .ilike('name', `%${query}%`)
          .limit(10);

        if (error) console.error('Product search error:', error);

        if (products && products.length > 0) {
          // Try to resolve provider name; fall back to category
          const providerIds = [...new Set(products.map((p: any) => p.provider_id).filter(Boolean))];
          const { data: providerRows } = providerIds.length > 0
            ? await supabase.from('profiles').select('id, full_name').in('id', providerIds)
            : { data: [] };
          const providerMap: Record<string, string> = {};
          (providerRows || []).forEach((prov: any) => { providerMap[prov.id] = prov.full_name; });

          data = products.map((p: any) => {
            const appendage = (p.provider_id && providerMap[p.provider_id])
              ? providerMap[p.provider_id]
              : p.category || null;
            return {
              id: p.id,
              name: appendage ? `${p.name} - ${appendage}` : p.name,
              type: 'product'
            };
          });
        }
      }

      setSearchTargets(data);
    } catch (error) {
      console.error('Search error:', error);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const fileArray = Array.from(files);
    if (fileArray.length + formData.evidence_files.length > 5) {
      toast.error('Maximum 5 files allowed');
      return;
    }

    const validFiles = fileArray.filter(file => {
      const isValid = file.size <= 10 * 1024 * 1024;
      if (!isValid) toast.error(`${file.name} exceeds 10MB limit`);
      return isValid;
    });

    setFormData(prev => ({
      ...prev,
      evidence_files: [...prev.evidence_files, ...validFiles]
    }));
  };

  const removeFile = (index: number) => {
    setFormData(prev => ({
      ...prev,
      evidence_files: prev.evidence_files.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.complaint_type || !formData.description || !formData.subject_name || !formData.incident_date) {
      toast.error('Please fill in all required fields');
      return;
    }

    setUploading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('regulatory_complaints')
        .insert({
          customer_id: user.id,
          title: formData.title,
          complaint_type: formData.complaint_type,
          subject_type: formData.subject_type,
          subject_id: formData.subject_id || null,
          subject_name: formData.subject_name,
          description: formData.description,
          incident_date: formData.incident_date,
          severity: formData.severity,
          reference_id: formData.reference_id || null,
          workflow_id: workflowId || null,
          service_id: serviceId || null,
          status: 'submitted',
          verification_status: 'pending'
        });

      if (error) throw error;

      toast.success('Complaint submitted successfully');
      setShowForm(false);
      setFormData({
        title: '',
        complaint_type: '',
        subject_type: 'healthcare_provider',
        subject_id: '',
        subject_name: '',
        description: '',
        incident_date: '',
        severity: 'medium',
        reference_id: '',
        evidence_files: []
      });
      setSearchQuery('');
      fetchComplaints();
      onDisputeSubmitted?.();
    } catch (error: any) {
      toast.error(error.message || 'Failed to submit complaint');
    } finally {
      setUploading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      submitted: 'bg-blue-100 text-blue-800',
      under_review: 'bg-yellow-100 text-yellow-800',
      investigating: 'bg-orange-100 text-orange-800',
      resolved: 'bg-green-100 text-green-800',
      dismissed: 'bg-gray-100 text-gray-800',
      escalated: 'bg-red-100 text-red-800'
    };

    return (
      <span className={`px-3 py-1 rounded-full text-sm font-medium ${styles[status as keyof typeof styles] || styles.submitted}`}>
        {status.replace('_', ' ').toUpperCase()}
      </span>
    );
  };

  if (selectedComplaint) {
    return (
      <div className="max-w-4xl mx-auto">
        <button
          onClick={() => setSelectedComplaint(null)}
          className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-6"
        >
          <AlertTriangle className="w-5 h-5" />
          Back to Complaints
        </button>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-start justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">{selectedComplaint.title}</h2>
              <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-gray-600">
                {selectedComplaint.ticket_id && (
                  <span><span className="font-medium text-gray-700">Ticket ID:</span> {selectedComplaint.ticket_id}</span>
                )}
                {selectedComplaint.reference_id && (
                  <span><span className="font-medium text-gray-700">Reference ID:</span> {selectedComplaint.reference_id}</span>
                )}
                <span><span className="font-medium text-gray-700">Complaint Ref:</span> {selectedComplaint.id.slice(0, 8).toUpperCase()}</span>
              </div>
            </div>
            {getStatusBadge(selectedComplaint.status)}
          </div>

          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Complaint Type</label>
                <p className="text-gray-900">{COMPLAINT_TYPES.find(t => t.value === selectedComplaint.complaint_type)?.label}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Severity</label>
                <p className={`font-medium ${SEVERITY_LEVELS.find(s => s.value === selectedComplaint.severity)?.color}`}>
                  {SEVERITY_LEVELS.find(s => s.value === selectedComplaint.severity)?.label}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Target</label>
                <p className="text-gray-900">{selectedComplaint.subject_name} ({selectedComplaint.subject_type})</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Incident Date</label>
                <p className="text-gray-900">{format(new Date(selectedComplaint.incident_date), 'PPP')}</p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <p className="text-gray-900 whitespace-pre-wrap">{selectedComplaint.description}</p>
            </div>

            {selectedComplaint.evidence_files && selectedComplaint.evidence_files.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Evidence Files</label>
                <div className="space-y-2">
                  {selectedComplaint.evidence_files.map((file: any, index: number) => (
                    <div key={index} className="flex items-center gap-3 p-3 bg-gray-50 border rounded-lg">
                      <FileText className="w-5 h-5 text-gray-600" />
                      <span className="text-sm text-gray-900">{file.name || `File ${index + 1}`}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedComplaint.admin_notes && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <MessageSquare className="w-5 h-5 text-blue-600 mt-0.5" />
                  <div>
                    <h3 className="font-medium text-blue-900 mb-1">Admin Notes</h3>
                    <p className="text-blue-800">{selectedComplaint.admin_notes}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4 pt-4 border-t">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Verification Status</label>
                <p className="text-gray-900 capitalize">{selectedComplaint.verification_status}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Submitted</label>
                <p className="text-gray-900">{format(new Date(selectedComplaint.created_at), 'PPP p')}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (showForm) {
    return (
      <div className="max-w-4xl mx-auto">
        <button
          onClick={() => setShowForm(false)}
          className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-6"
        >
          <AlertTriangle className="w-5 h-5" />
          Back to Complaints
        </button>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">File a Regulatory Complaint</h2>
          {/* IDs shown once form is opened (ticket_id generated on DB insert, so we show pending) */}
          {formData.reference_id && (
            <div className="mb-6 flex flex-wrap gap-4">
              <div className="px-4 py-2 bg-blue-50 border border-blue-200 rounded-lg text-sm">
                <span className="text-blue-600 font-medium">Reference ID: </span>
                <span className="font-mono text-blue-800">{formData.reference_id}</span>
                <p className="text-xs text-blue-500 mt-0.5">Linked to medical transport tracking</p>
              </div>
              <div className="px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm">
                <span className="text-gray-600 font-medium">Ticket ID: </span>
                <span className="font-mono text-gray-500 italic">Auto-generated on submit</span>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Complaint Title *
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Brief summary of the complaint"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Reference ID
              </label>
              <input
                type="text"
                value={formData.reference_id}
                onChange={(e) => setFormData({ ...formData, reference_id: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 bg-gray-50"
                placeholder="e.g. transport tracking ID or case number"
              />
              <p className="text-xs text-gray-500 mt-1">Optional. Auto-populated from medical transport disputes.</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Complaint Type *
              </label>
              <select
                value={formData.complaint_type}
                onChange={(e) => setFormData({ ...formData, complaint_type: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="">Select complaint type</option>
                {COMPLAINT_TYPES.map(type => (
                  <option key={type.value} value={type.value}>{type.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Severity Level *
              </label>
              <div className="grid grid-cols-2 gap-3">
                {SEVERITY_LEVELS.map(level => (
                  <button
                    key={level.value}
                    type="button"
                    onClick={() => setFormData({ ...formData, severity: level.value })}
                    className={`p-3 border-2 rounded-lg text-left transition-all ${
                      formData.severity === level.value
                        ? `${level.color} border-current`
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="font-medium">{level.label}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Incident Date *
              </label>
              <input
                type="date"
                value={formData.incident_date}
                onChange={(e) => setFormData({ ...formData, incident_date: e.target.value })}
                max={new Date().toISOString().split('T')[0]}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Subject Type *
              </label>
              <div className="flex gap-4">
                {['healthcare_provider', 'institution', 'product'].map(type => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      setFormData({ ...formData, subject_type: type, subject_id: '', subject_name: '' });
                      setSearchQuery('');
                    }}
                    className={`px-4 py-2 rounded-lg border-2 ${
                      formData.subject_type === type
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    {type === 'healthcare_provider' && <User className="w-4 h-4 inline mr-2" />}
                    {type === 'institution' && <Building2 className="w-4 h-4 inline mr-2" />}
                    {type === 'product' && <FileText className="w-4 h-4 inline mr-2" />}
                    {type === 'healthcare_provider' ? 'Provider' : type.charAt(0).toUpperCase() + type.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Search {formData.subject_type} *
              </label>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  const query = e.target.value;
                  setSearchQuery(query);
                  if (query.length >= 2) {
                    searchTargetEntities(query, formData.subject_type);
                  } else {
                    setSearchTargets([]);
                  }
                }}
                placeholder={`Search for ${formData.subject_type}...`}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              />
              {searchTargets.length > 0 && (
                <div className="mt-2 border rounded-lg divide-y max-h-48 overflow-y-auto">
                  {searchTargets.map(target => (
                    <button
                      key={target.id}
                      type="button"
                      onClick={() => {
                        setFormData({ ...formData, subject_id: target.id, subject_name: target.name });
                        setSearchQuery('');
                        setSearchTargets([]);
                      }}
                      className="w-full px-4 py-3 text-left hover:bg-gray-50"
                    >
                      {target.name}
                    </button>
                  ))}
                </div>
              )}
              {formData.subject_name && (
                <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                  <p className="text-sm text-green-800">Selected: {formData.subject_name}</p>
                </div>
              )}
              <p className="text-sm text-gray-600 mt-1">
                Or enter manually if not found in search
              </p>
              <input
                type="text"
                value={formData.subject_name}
                onChange={(e) => setFormData({ ...formData, subject_name: e.target.value, subject_id: '' })}
                placeholder="Enter name manually"
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 mt-2"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Detailed Description *
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={6}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Provide detailed information about the incident, including what happened, when, where, and any witnesses..."
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Evidence Files (Optional)
              </label>
              <p className="text-sm text-gray-600 mb-3">
                Upload supporting documents, photos, or other evidence. Maximum 5 files, 10MB each.
              </p>

              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors">
                <input
                  type="file"
                  id="evidence-upload"
                  multiple
                  accept="image/*,.pdf,.doc,.docx"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <label
                  htmlFor="evidence-upload"
                  className="cursor-pointer flex flex-col items-center"
                >
                  <Upload className="w-12 h-12 text-gray-400 mb-2" />
                  <span className="text-gray-700 font-medium">Click to upload files</span>
                  <span className="text-sm text-gray-500 mt-1">
                    Images, PDFs, or documents
                  </span>
                </label>
              </div>

              {formData.evidence_files.length > 0 && (
                <div className="mt-4 space-y-2">
                  <p className="text-sm font-medium text-gray-700">
                    Uploaded Files ({formData.evidence_files.length}/5)
                  </p>
                  {formData.evidence_files.map((file, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3 bg-gray-50 border rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <FileText className="w-5 h-5 text-gray-600" />
                        <div>
                          <p className="text-sm font-medium text-gray-900">{file.name}</p>
                          <p className="text-xs text-gray-500">
                            {(file.size / 1024 / 1024).toFixed(2)} MB
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFile(index)}
                        className="text-red-600 hover:text-red-700 p-1"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex gap-4">
              <button
                type="submit"
                disabled={uploading}
                className="flex-1 bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {uploading ? (
                  <>
                    <Clock className="w-5 h-5 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5" />
                    Submit Complaint
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-6 py-3 border rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Regulatory Complaints</h1>
          <p className="text-gray-600">Report malpractice or unsafe product</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700 flex items-center gap-2"
        >
          <AlertTriangle className="w-5 h-5" />
          File Complaint
        </button>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <Clock className="w-12 h-12 text-gray-400 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading complaints...</p>
        </div>
      ) : complaints.length === 0 ? (
        <div className="bg-white rounded-lg shadow-md p-12 text-center">
          <AlertTriangle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No Complaints Filed</h3>
          <p className="text-gray-600 mb-6">
            You haven't filed any regulatory complaints yet.
          </p>
          <button
            onClick={() => setShowForm(true)}
            className="bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700 inline-flex items-center gap-2"
          >
            <AlertTriangle className="w-5 h-5" />
            File Your First Complaint
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {complaints.map(complaint => (
            <div
              key={complaint.id}
              className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow cursor-pointer"
              onClick={() => setSelectedComplaint(complaint)}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-lg font-semibold text-gray-900">{complaint.title}</h3>
                    {getStatusBadge(complaint.status)}
                  </div>
                  <p className="text-gray-600 text-sm">
                    {COMPLAINT_TYPES.find(t => t.value === complaint.complaint_type)?.label} - {complaint.subject_name}
                  </p>
                  <div className="flex flex-wrap gap-x-4 text-xs text-gray-500 mt-1">
                    {complaint.ticket_id && <span>Ticket: <span className="font-mono">{complaint.ticket_id}</span></span>}
                    {complaint.reference_id && <span>Ref: <span className="font-mono">{complaint.reference_id}</span></span>}
                    {!complaint.ticket_id && <span>Complaint: {complaint.id.slice(0, 8).toUpperCase()}</span>}
                  </div>
                </div>
                <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                  SEVERITY_LEVELS.find(s => s.value === complaint.severity)?.color
                }`}>
                  {SEVERITY_LEVELS.find(s => s.value === complaint.severity)?.label.split(' - ')[0]}
                </div>
              </div>

              <p className="text-gray-700 mb-4 line-clamp-2">{complaint.description}</p>

              <div className="flex items-center justify-between text-sm text-gray-600">
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    {format(new Date(complaint.incident_date), 'PPP')}
                  </span>
                </div>
                <button className="text-blue-600 hover:text-blue-700 flex items-center gap-1">
                  <Eye className="w-4 h-4" />
                  View Details
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
