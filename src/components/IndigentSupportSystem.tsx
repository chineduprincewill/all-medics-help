import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import {
  DollarSign, Users, Home, Briefcase, Heart, FileText,
  Plus, CheckCircle, AlertCircle, Clock, Info, Shield, Lock
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

const currencySymbols: Record<string, string> = {
  NGN: '₦', USD: '$', GBP: '£', EUR: '€', GHS: 'GH₵', KES: 'KSh', ZAR: 'R',
};

const currencyOptions = ['NGN', 'USD', 'GBP', 'EUR', 'GHS', 'KES', 'ZAR'];

const formatCurrency = (amount: number, currency: string) => {
  const sym = currencySymbols[currency] || currency || '₦';
  return `${sym}${amount.toLocaleString()}`;
};

interface Assessment {
  id: string;
  monthly_income: number;
  currency?: string;
  household_size: number;
  employment_status: string;
  has_health_insurance: boolean;
  housing_status: string;
  dependents_count: number;
  assessment_date: string;
  status: string;
  admin_notes: string | null;
  created_at: string;
  is_eligible?: boolean;
  is_situational?: boolean;
  situation_type?: string | null;
  situation_description?: string | null;
  situation_duration_months?: number | null;
}

interface SupportRequest {
  id: string;
  assessment_id: string;
  request_type: string;
  amount_requested: number;
  currency?: string;
  justification: string;
  status: string;
  approved_amount: number | null;
  admin_review_notes: string | null;
  created_at: string;
}

interface ActiveThreshold {
  id: string;
  currency: string;
  base_amount: number;
  per_additional_person_amount: number;
  effective_from: string;
  notes: string | null;
}

export default function IndigentSupportSystem() {
  const [view, setView] = useState<'overview' | 'assessment' | 'request'>('overview');
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [requests, setRequests] = useState<SupportRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentAssessment, setCurrentAssessment] = useState<Assessment | null>(null);
  const [requestSubmittedForCurrent, setRequestSubmittedForCurrent] = useState(false);
  const [activeThresholds, setActiveThresholds] = useState<ActiveThreshold[]>([]);

  const [assessmentForm, setAssessmentForm] = useState({
    monthly_income: '',
    currency: 'NGN',
    household_size: '1',
    employment_status: 'employed',
    has_health_insurance: false,
    housing_status: 'rented',
    dependents_count: '0',
    is_situational: false,
    situation_type: '',
    situation_description: '',
    situation_duration_months: ''
  });

  const [requestForm, setRequestForm] = useState({
    assessment_id: '',
    request_type: 'medication_assistance',
    amount_requested: '',
    currency: 'NGN',
    justification: ''
  });

  useEffect(() => {
    loadData();
    loadActiveThresholds();
  }, []);

  const loadActiveThresholds = async () => {
    try {
      const { data } = await supabase
        .from('poverty_threshold_configs')
        .select('id, currency, base_amount, per_additional_person_amount, effective_from, notes')
        .eq('is_active', true)
        .order('effective_from', { ascending: false });
      if (data) setActiveThresholds(data as ActiveThreshold[]);
    } catch {
      // non-critical — eligibility is still computed server-side
    }
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const [assessmentsData, requestsData] = await Promise.all([
        supabase
          .from('indigent_status_assessments')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('indigent_support_requests')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
      ]);

      if (assessmentsData.data) {
        const enrichedAssessments = await Promise.all(
          assessmentsData.data.map(async (assessment) => {
            const { data: eligibilityData } = await supabase
              .rpc('is_eligible_for_indigent_support', {
                p_monthly_income: assessment.monthly_income,
                p_household_size: assessment.household_size,
                p_is_situational: assessment.is_situational || false,
                p_currency: assessment.currency || 'NGN'
              });

            return {
              ...assessment,
              is_eligible: eligibilityData
            };
          })
        );
        setAssessments(enrichedAssessments);

        const approved = enrichedAssessments.find(a => a.status === 'approved');
        if (approved) {
          setCurrentAssessment(approved);
          setRequestForm(prev => ({ ...prev, assessment_id: approved.id, currency: approved.currency || 'NGN' }));

          const { data: reqsForApproved } = await supabase
            .from('indigent_support_requests')
            .select('id')
            .eq('assessment_id', approved.id)
            .eq('user_id', user.id);
          setRequestSubmittedForCurrent((reqsForApproved || []).length > 0);
        } else {
          setCurrentAssessment(null);
          setRequestSubmittedForCurrent(false);
        }
      }

      if (requestsData.data) {
        setRequests(requestsData.data);
      }
    } catch (error: any) {
      toast.error('Failed to load data');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitAssessment = async (e: React.FormEvent) => {
    e.preventDefault();

    const monthlyIncome = parseFloat(assessmentForm.monthly_income);
    if (isNaN(monthlyIncome) || monthlyIncome < 0) {
      toast.error('Please enter a valid monthly income');
      return;
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error('Please log in to submit an assessment');
        return;
      }

      const insertData: any = {
        user_id: user.id,
        monthly_income: monthlyIncome,
        currency: assessmentForm.currency,
        household_size: parseInt(assessmentForm.household_size),
        employment_status: assessmentForm.employment_status,
        has_health_insurance: assessmentForm.has_health_insurance,
        housing_status: assessmentForm.housing_status,
        dependents_count: parseInt(assessmentForm.dependents_count),
        is_situational: assessmentForm.is_situational,
        situation_description: assessmentForm.situation_description.trim() || null,
      };

      if (assessmentForm.is_situational) {
        if (assessmentForm.situation_type) insertData.situation_type = assessmentForm.situation_type;
        if (assessmentForm.situation_duration_months) {
          insertData.situation_duration_months = parseInt(assessmentForm.situation_duration_months);
        }
      }

      const { error } = await supabase
        .from('indigent_status_assessments')
        .insert(insertData);

      if (error) throw error;

      toast.success('Assessment submitted successfully. It will be reviewed by an administrator.');
      setAssessmentForm({
        monthly_income: '',
        currency: 'NGN',
        household_size: '1',
        employment_status: 'employed',
        has_health_insurance: false,
        housing_status: 'rented',
        dependents_count: '0',
        is_situational: false,
        situation_type: '',
        situation_description: '',
        situation_duration_months: ''
      });
      setView('overview');
      loadData();
    } catch (error: any) {
      toast.error(error.message || 'Failed to submit assessment');
      console.error(error);
    }
  };

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!requestForm.assessment_id) {
      toast.error('No approved assessment found. Please submit an assessment first.');
      return;
    }

    const amountRequested = parseFloat(requestForm.amount_requested);
    if (isNaN(amountRequested) || amountRequested <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    if (!requestForm.justification.trim()) {
      toast.error('Please provide a justification for your request');
      return;
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error('Please log in to submit a request');
        return;
      }

      const { error } = await supabase
        .from('indigent_support_requests')
        .insert({
          assessment_id: requestForm.assessment_id,
          user_id: user.id,
          request_type: requestForm.request_type,
          amount_requested: amountRequested,
          currency: requestForm.currency,
          justification: requestForm.justification
        });

      if (error) throw error;

      toast.success('Support request submitted successfully');
      setRequestForm(prev => ({
        ...prev,
        amount_requested: '',
        justification: ''
      }));
      setView('overview');
      loadData();
    } catch (error: any) {
      toast.error(error.message || 'Failed to submit request');
      console.error(error);
    }
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-800',
      approved: 'bg-green-100 text-green-800',
      denied: 'bg-red-100 text-red-800',
      under_review: 'bg-blue-100 text-blue-800',
      fulfilled: 'bg-purple-100 text-purple-800'
    };

    return (
      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${styles[status] || 'bg-gray-100 text-gray-800'}`}>
        {status.replace('_', ' ').toUpperCase()}
      </span>
    );
  };

  const getRequestTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      medication_assistance: 'Medication Assistance',
      consultation_subsidy: 'Consultation Subsidy',
      lab_work_subsidy: 'Lab Work Subsidy',
      emergency_care: 'Emergency Care',
      medical_supplies: 'Medical Supplies'
    };
    return labels[type] || type;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (view === 'assessment') {
    return (
      <div>
        <button
          onClick={() => setView('overview')}
          className="text-blue-600 hover:text-blue-700 mb-6"
        >
          ← Back to Overview
        </button>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Indigent Status Assessment</h2>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <div className="flex items-start gap-3">
              <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-blue-900 mb-1">About This Assessment</h3>
                <p className="text-sm text-blue-800">
                  This assessment helps determine your eligibility for healthcare financial assistance.
                  All information is confidential and will be reviewed by our support team.
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmitAssessment} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Monthly Income *
                </label>
                <div className="flex gap-2">
                  <select
                    value={assessmentForm.currency}
                    onChange={(e) => setAssessmentForm({ ...assessmentForm, currency: e.target.value })}
                    className="px-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-gray-50 font-medium text-gray-700"
                  >
                    {currencyOptions.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <div className="relative flex-1">
                    <input
                      type="number"
                      value={assessmentForm.monthly_income}
                      onChange={(e) => setAssessmentForm({ ...assessmentForm, monthly_income: e.target.value })}
                      placeholder="0.00"
                      step="0.01"
                      min="0"
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Household Size *
                </label>
                <div className="relative">
                  <Users className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="number"
                    value={assessmentForm.household_size}
                    onChange={(e) => setAssessmentForm({ ...assessmentForm, household_size: e.target.value })}
                    min="1"
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Employment Status *
                </label>
                <div className="relative">
                  <Briefcase className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <select
                    value={assessmentForm.employment_status}
                    onChange={(e) => setAssessmentForm({ ...assessmentForm, employment_status: e.target.value })}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 appearance-none"
                    required
                  >
                    <option value="employed">Employed</option>
                    <option value="unemployed">Unemployed</option>
                    <option value="self_employed">Self-Employed</option>
                    <option value="student">Student</option>
                    <option value="retired">Retired</option>
                    <option value="disabled">Disabled</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Housing Status *
                </label>
                <div className="relative">
                  <Home className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <select
                    value={assessmentForm.housing_status}
                    onChange={(e) => setAssessmentForm({ ...assessmentForm, housing_status: e.target.value })}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 appearance-none"
                    required
                  >
                    <option value="owned">Owned</option>
                    <option value="rented">Rented</option>
                    <option value="family">Living with Family</option>
                    <option value="homeless">Homeless</option>
                    <option value="subsidized">Subsidized Housing</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Number of Dependents *
                </label>
                <input
                  type="number"
                  value={assessmentForm.dependents_count}
                  onChange={(e) => setAssessmentForm({ ...assessmentForm, dependents_count: e.target.value })}
                  min="0"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="has_health_insurance"
                  checked={assessmentForm.has_health_insurance}
                  onChange={(e) => setAssessmentForm({ ...assessmentForm, has_health_insurance: e.target.checked })}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <label htmlFor="has_health_insurance" className="ml-3 text-sm text-gray-700">
                  I have health insurance
                </label>
              </div>
            </div>

            <div className="border-t border-gray-200 pt-6 space-y-4">
              {/* Description — required for all types */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {assessmentForm.is_situational
                    ? 'Describe Your Situation *'
                    : 'Describe Your Situation *'}
                </label>
                <textarea
                  value={assessmentForm.situation_description}
                  onChange={(e) => setAssessmentForm({ ...assessmentForm, situation_description: e.target.value })}
                  rows={4}
                  required
                  placeholder={
                    assessmentForm.is_situational
                      ? 'Describe the temporary hardship you are experiencing and why you need assistance...'
                      : 'Describe the hardship you are experiencing and why you need assistance ...'
                  }
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="is_situational"
                  checked={assessmentForm.is_situational}
                  onChange={(e) => setAssessmentForm({ ...assessmentForm, is_situational: e.target.checked })}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <label htmlFor="is_situational" className="ml-3 text-sm font-medium text-gray-900">
                  This is a situational/temporary financial hardship
                </label>
              </div>

              {assessmentForm.is_situational && (
                <div className="space-y-4 pl-7">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <p className="text-sm text-blue-800">
                      Situational indigence refers to temporary financial hardship caused by unforeseen circumstances
                      such as medical emergencies, job loss, natural disasters, or family crises. This has more flexible
                      eligibility requirements than chronic indigence.
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Type of Situation</label>
                    <select
                      value={assessmentForm.situation_type}
                      onChange={(e) => setAssessmentForm({ ...assessmentForm, situation_type: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 appearance-none"
                    >
                      <option value="">Select situation type...</option>
                      <option value="medical_emergency">Medical Emergency</option>
                      <option value="job_loss">Job Loss / Unemployment</option>
                      <option value="natural_disaster">Natural Disaster</option>
                      <option value="family_crisis">Family Crisis</option>
                      <option value="other">Other Temporary Hardship</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Expected Duration (months)</label>
                    <input
                      type="number"
                      value={assessmentForm.situation_duration_months}
                      onChange={(e) => setAssessmentForm({ ...assessmentForm, situation_duration_months: e.target.value })}
                      min="1"
                      max="24"
                      placeholder="e.g., 6"
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                    <p className="text-xs text-gray-500 mt-1">How long do you expect this hardship to last?</p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-4">
              <button
                type="submit"
                className="flex-1 bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 font-semibold"
              >
                Submit Assessment
              </button>
              <button
                type="button"
                onClick={() => setView('overview')}
                className="px-6 py-3 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (view === 'request') {
    if (!currentAssessment || currentAssessment.status !== 'approved') {
      return (
        <div>
          <button
            onClick={() => setView('overview')}
            className="text-blue-600 hover:text-blue-700 mb-6"
          >
            ← Back to Overview
          </button>

          <div className="bg-white rounded-lg shadow-md p-8 text-center">
            <AlertCircle className="w-16 h-16 text-yellow-600 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No Approved Assessment</h3>
            <p className="text-gray-600 mb-6">
              You need an approved indigent status assessment before you can request financial support.
            </p>
            <button
              onClick={() => setView('assessment')}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Submit Assessment
            </button>
          </div>
        </div>
      );
    }

    if (requestSubmittedForCurrent) {
      return (
        <div>
          <button
            onClick={() => setView('overview')}
            className="text-blue-600 hover:text-blue-700 mb-6"
          >
            ← Back to Overview
          </button>

          <div className="bg-white rounded-lg shadow-md p-8 text-center">
            <CheckCircle className="w-16 h-16 text-green-600 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Support Request Already Submitted</h3>
            <p className="text-gray-600 mb-2">
              You have already submitted a support request for your current approved assessment.
            </p>
            <p className="text-sm text-gray-500 mb-6">
              Once your request has been reviewed, you may submit a new assessment to request support again.
            </p>
            <button
              onClick={() => setView('overview')}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Back to Overview
            </button>
          </div>
        </div>
      );
    }

    return (
      <div>
        <button
          onClick={() => setView('overview')}
          className="text-blue-600 hover:text-blue-700 mb-6"
        >
          ← Back to Overview
        </button>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Request Financial Support</h2>

          <form onSubmit={handleSubmitRequest} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Type of Support *
              </label>
              <select
                value={requestForm.request_type}
                onChange={(e) => setRequestForm({ ...requestForm, request_type: e.target.value })}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="medication_assistance">Medication Assistance</option>
                <option value="consultation_subsidy">Consultation Subsidy</option>
                <option value="lab_work_subsidy">Lab Work Subsidy</option>
                <option value="emergency_care">Emergency Care</option>
                <option value="medical_supplies">Medical Supplies</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Amount Requested *
              </label>
              <div className="flex gap-2">
                <select
                  value={requestForm.currency}
                  onChange={(e) => setRequestForm({ ...requestForm, currency: e.target.value })}
                  className="px-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-gray-50 font-medium text-gray-700"
                >
                  {currencyOptions.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <input
                  type="number"
                  value={requestForm.amount_requested}
                  onChange={(e) => setRequestForm({ ...requestForm, amount_requested: e.target.value })}
                  placeholder="0.00"
                  step="0.01"
                  min="0.01"
                  className="flex-1 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Justification *
              </label>
              <textarea
                value={requestForm.justification}
                onChange={(e) => setRequestForm({ ...requestForm, justification: e.target.value })}
                rows={6}
                placeholder="Please explain why you need this financial support..."
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div className="flex gap-4">
              <button
                type="submit"
                className="flex-1 bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 font-semibold"
              >
                Submit Request
              </button>
              <button
                type="button"
                onClick={() => setView('overview')}
                className="px-6 py-3 border border-gray-300 rounded-lg hover:bg-gray-50"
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
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Indigent Support System</h1>
        <p className="text-gray-600">
          Apply for financial assistance for healthcare services based on your economic status
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <button
          onClick={() => setView('assessment')}
          className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow text-left group"
        >
          <div className="flex items-start justify-between mb-4">
            <div className="p-3 bg-blue-100 rounded-lg">
              <FileText className="w-8 h-8 text-blue-600" />
            </div>
            <Plus className="w-6 h-6 text-gray-400 group-hover:text-blue-600" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Submit Assessment</h3>
          <p className="text-gray-600">Complete an indigent status assessment to determine eligibility</p>
        </button>

        <button
          onClick={() => setView('request')}
          disabled={!currentAssessment || currentAssessment.status !== 'approved' || requestSubmittedForCurrent}
          className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow text-left group disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <div className="flex items-start justify-between mb-4">
            <div className="p-3 bg-green-100 rounded-lg">
              <Heart className="w-8 h-8 text-green-600" />
            </div>
            {(!currentAssessment || currentAssessment.status !== 'approved' || requestSubmittedForCurrent)
              ? <Lock className="w-6 h-6 text-gray-300" />
              : <Plus className="w-6 h-6 text-gray-400 group-hover:text-green-600" />}
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Request Support</h3>
          <p className="text-gray-600">
            {!currentAssessment || currentAssessment.status !== 'approved'
              ? 'Requires an approved assessment first'
              : requestSubmittedForCurrent
                ? 'Request already submitted — awaiting review. Submit a new assessment after this review to request again.'
                : 'Request financial assistance for healthcare services'}
          </p>
        </button>
      </div>

      <div className="bg-white rounded-lg shadow-md p-6 mb-8">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Your Assessments</h2>
        {assessments.length === 0 ? (
          <p className="text-gray-600">No assessments submitted yet</p>
        ) : (
          <div className="space-y-4">
            {assessments.map((assessment) => (
              <div key={assessment.id} className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="font-semibold text-gray-900">
                      Assessment #{assessment.id.slice(0, 8)}
                    </p>
                    <p className="text-sm text-gray-600">
                      Submitted {format(new Date(assessment.created_at), 'MMM d, yyyy')}
                    </p>
                  </div>
                  {getStatusBadge(assessment.status)}
                </div>

                {assessment.is_situational && (
                  <div className="mb-3 bg-orange-50 border border-orange-200 rounded-lg p-3">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-orange-600 flex-shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-orange-900">Situational Hardship</p>
                        {assessment.situation_type && (
                          <p className="text-xs text-orange-800 capitalize">
                            Type: {assessment.situation_type.replace('_', ' ')}
                          </p>
                        )}
                        {assessment.situation_duration_months && (
                          <p className="text-xs text-orange-800">
                            Duration: {assessment.situation_duration_months} month{assessment.situation_duration_months > 1 ? 's' : ''}
                          </p>
                        )}
                        {assessment.situation_description && (
                          <p className="text-xs text-orange-800 mt-1">{assessment.situation_description}</p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-3">
                  <div>
                    <p className="text-xs text-gray-500">Monthly Income</p>
                    <p className="font-semibold text-gray-900">{formatCurrency(assessment.monthly_income, assessment.currency || 'NGN')}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Household Size</p>
                    <p className="font-semibold text-gray-900">{assessment.household_size}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Employment</p>
                    <p className="font-semibold text-gray-900 capitalize">{assessment.employment_status.replace('_', ' ')}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Eligibility</p>
                    <p className={`font-semibold ${assessment.is_eligible ? 'text-green-600' : 'text-red-600'}`}>
                      {assessment.is_eligible ? 'Eligible' : 'Not Eligible'}
                    </p>
                  </div>
                </div>

                {assessment.admin_notes && (
                  <div className="bg-gray-50 rounded p-3">
                    <p className="text-xs text-gray-500 mb-1">Admin Notes:</p>
                    <p className="text-sm text-gray-700">{assessment.admin_notes}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Your Support Requests</h2>
        {requests.length === 0 ? (
          <p className="text-gray-600">No support requests submitted yet</p>
        ) : (
          <div className="space-y-4">
            {requests.map((request) => (
              <div key={request.id} className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="font-semibold text-gray-900">{getRequestTypeLabel(request.request_type)}</p>
                    <p className="text-sm text-gray-600">
                      Submitted {format(new Date(request.created_at), 'MMM d, yyyy')}
                    </p>
                  </div>
                  {getStatusBadge(request.status)}
                </div>

                <div className="grid grid-cols-2 gap-4 mb-3">
                  <div>
                    <p className="text-xs text-gray-500">Amount Requested</p>
                    <p className="font-semibold text-gray-900">{formatCurrency(request.amount_requested, request.currency || 'NGN')}</p>
                  </div>
                  {request.approved_amount && (
                    <div>
                      <p className="text-xs text-gray-500">Approved Amount</p>
                      <p className="font-semibold text-green-600">{formatCurrency(request.approved_amount, request.currency || 'NGN')}</p>
                    </div>
                  )}
                </div>

                <div className="bg-gray-50 rounded p-3 mb-3">
                  <p className="text-xs text-gray-500 mb-1">Justification:</p>
                  <p className="text-sm text-gray-700">{request.justification}</p>
                </div>

                {request.admin_review_notes && (
                  <div className="bg-blue-50 rounded p-3">
                    <p className="text-xs text-blue-700 mb-1">Review Notes:</p>
                    <p className="text-sm text-blue-900">{request.admin_review_notes}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
