import React, { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/adminSupabase';
import { toast } from 'sonner';
import {
  HeartHandshake, Clock, CheckCircle, XCircle, Search, RefreshCw,
  Users, DollarSign, FileText, AlertCircle, ChevronDown, ChevronUp,
  FileHeart, X, Activity, Pill, Thermometer, Shield, Calendar,
  Stethoscope, Settings, Plus, TrendingUp, Info,
  Paperclip, Download, Eye, FileImage, FileVideo, File,
  Loader2,
} from 'lucide-react';
import { format } from 'date-fns';

// ─── Constants ────────────────────────────────────────────────────────────────

const currencySymbols: Record<string, string> = {
  NGN: '₦', USD: '$', GBP: '£', EUR: '€', GHS: 'GH₵', KES: 'KSh', ZAR: 'R',
};

const CURRENCIES = ['NGN', 'USD', 'GBP', 'EUR', 'GHS', 'KES', 'ZAR'];

const formatCurrency = (amount: number, currency: string) => {
  const sym = currencySymbols[currency] || currency || '₦';
  return `${sym}${Number(amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const formatNumber = (n: number) =>
  Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const REQUEST_TYPE_LABELS: Record<string, string> = {
  medication_assistance: 'Medication Assistance',
  consultation_subsidy: 'Consultation Subsidy',
  lab_work_subsidy: 'Lab Work Subsidy',
  emergency_care: 'Emergency Care',
  medical_supplies: 'Medical Supplies',
};

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  approved: 'bg-green-100 text-green-800',
  denied: 'bg-red-100 text-red-800',
  fulfilled: 'bg-blue-100 text-blue-800',
};

const STATUS_ICONS: Record<string, React.ReactNode> = {
  pending: <Clock className="h-3.5 w-3.5" />,
  approved: <CheckCircle className="h-3.5 w-3.5" />,
  denied: <XCircle className="h-3.5 w-3.5" />,
  fulfilled: <CheckCircle className="h-3.5 w-3.5" />,
};

// ─── Types ────────────────────────────────────────────────────────────────────

interface AssessmentRow {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  monthly_income: number;
  currency: string;
  household_size: number;
  employment_status: string;
  has_health_insurance: boolean;
  housing_status: string;
  dependents_count: number;
  assessment_date: string;
  status: string;
  admin_notes: string | null;
  is_situational: boolean;
  situation_type: string | null;
  situation_description: string | null;
  situation_duration_months: number | null;
  is_eligible: boolean;
  poverty_threshold_config_id: string | null;
  poverty_threshold_used: number | null;
  annual_income_used: number | null;
  eligibility_pct_threshold: number | null;
  created_at: string;
}

interface SupportRequestRow {
  id: string;
  assessment_id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  request_type: string;
  amount_requested: number;
  approved_amount: number | null;
  currency: string;
  justification: string;
  status: string;
  admin_review_notes: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  fulfilled_at: string | null;
  fulfilled_by: string | null;
  created_at: string;
  assessment_status: string;
  is_situational: boolean;
}

interface ThresholdConfig {
  id: string;
  currency: string;
  base_amount: number;
  per_additional_person_amount: number;
  effective_from: string;
  notes: string | null;
  is_active: boolean;
  created_at: string;
  created_by_name: string;
}

interface EvalResult {
  eligible: boolean;
  annual_income: number;
  poverty_threshold: number;
  eligibility_ceiling: number;
  multiplier_pct: number;
  is_situational: boolean;
  config_currency: string;
  config_base_amount: number;
  config_per_person: number;
  config_effective_from: string;
  config_notes: string | null;
}

// ─── Main Component ───────────────────────────────────────────────────────────

const AdminIndigentSupport: React.FC = () => {
  const [tab, setTab] = useState<'assessments' | 'requests' | 'thresholds'>('assessments');
  const [assessments, setAssessments] = useState<AssessmentRow[]>([]);
  const [supportRequests, setSupportRequests] = useState<SupportRequestRow[]>([]);
  const [thresholdConfigs, setThresholdConfigs] = useState<ThresholdConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [thresholdsLoading, setThresholdsLoading] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});
  const [approvedAmountMap, setApprovedAmountMap] = useState<Record<string, string>>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [healthModal, setHealthModal] = useState<{ userId: string; userName: string } | null>(null);
  const [healthData, setHealthData] = useState<any>(null);
  const [healthLoading, setHealthLoading] = useState(false);

  // Threshold creation form
  const [newConfig, setNewConfig] = useState({
    currency: 'NGN',
    base_amount: '',
    per_additional_person_amount: '',
    effective_from: format(new Date(), 'yyyy-MM-dd'),
    notes: '',
    deactivate_previous: true,
  });
  const [configSaving, setConfigSaving] = useState(false);

  // Per-assessment re-evaluate state
  const [evalMap, setEvalMap] = useState<Record<string, { configId: string; result: EvalResult | null; loading: boolean }>>({});

  // ─── Data fetching ───────────────────────────────────────────────────────

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [assessmentsRes, requestsRes] = await Promise.all([
        supabase.rpc('admin_get_indigent_assessments', { p_status: null }),
        supabase.rpc('admin_get_indigent_support_requests', { p_status: null }),
      ]);
      if (assessmentsRes.error) throw assessmentsRes.error;
      if (requestsRes.error) throw requestsRes.error;
      setAssessments((assessmentsRes.data || []) as AssessmentRow[]);
      setSupportRequests((requestsRes.data || []) as SupportRequestRow[]);
    } catch (e: any) {
      toast.error(e.message || 'Failed to load indigent support data');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchThresholds = useCallback(async () => {
    setThresholdsLoading(true);
    try {
      const { data, error } = await supabase.rpc('admin_get_poverty_threshold_configs');
      if (error) throw error;
      setThresholdConfigs((data || []) as ThresholdConfig[]);
    } catch (e: any) {
      toast.error(e.message || 'Failed to load poverty threshold configs');
    } finally {
      setThresholdsLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => {
    if (tab === 'thresholds' && thresholdConfigs.length === 0) fetchThresholds();
  }, [tab, fetchThresholds, thresholdConfigs.length]);

  // ─── Assessment actions ──────────────────────────────────────────────────

  const handleReviewAssessment = async (id: string, action: 'approved' | 'denied') => {
    setActionLoadingId(id);
    try {
      const { error } = await supabase.rpc('admin_review_indigent_assessment', {
        p_assessment_id: id,
        p_action: action,
        p_notes: notesMap[id] || null,
      });
      if (error) throw error;
      toast.success(`Assessment ${action === 'approved' ? 'approved' : 'denied'} successfully`);
      setNotesMap(prev => { const n = { ...prev }; delete n[id]; return n; });
      fetchData();
    } catch (e: any) {
      toast.error(e.message || 'Action failed');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleReviewRequest = async (id: string, action: 'approved' | 'denied') => {
    setActionLoadingId(id);
    try {
      const approvedAmt = approvedAmountMap[id] ? parseFloat(approvedAmountMap[id]) : null;
      const { error } = await supabase.rpc('admin_review_indigent_support_request', {
        p_request_id: id,
        p_action: action,
        p_approved_amount: approvedAmt,
        p_notes: notesMap[id] || null,
      });
      if (error) throw error;
      toast.success(`Support request ${action === 'approved' ? 'approved' : 'denied'} successfully`);
      setNotesMap(prev => { const n = { ...prev }; delete n[id]; return n; });
      setApprovedAmountMap(prev => { const n = { ...prev }; delete n[id]; return n; });
      fetchData();
    } catch (e: any) {
      toast.error(e.message || 'Action failed');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleFulfillRequest = async (id: string) => {
    setActionLoadingId(id);
    try {
      const { error } = await supabase.rpc('admin_fulfill_indigent_support_request', {
        p_request_id: id,
        p_notes: notesMap[id] || null,
      });
      if (error) throw error;
      toast.success('Support request marked as fulfilled');
      setNotesMap(prev => { const n = { ...prev }; delete n[id]; return n; });
      fetchData();
    } catch (e: any) {
      toast.error(e.message || 'Action failed');
    } finally {
      setActionLoadingId(null);
    }
  };

  // ─── Eligibility evaluation ──────────────────────────────────────────────

  const handleEvaluate = async (assessmentId: string) => {
    const state = evalMap[assessmentId];
    if (!state?.configId) {
      toast.error('Select a poverty threshold configuration first');
      return;
    }
    setEvalMap(prev => ({ ...prev, [assessmentId]: { ...prev[assessmentId], loading: true, result: null } }));
    try {
      const { data, error } = await supabase.rpc('admin_evaluate_assessment_eligibility', {
        p_assessment_id: assessmentId,
        p_config_id: state.configId,
      });
      if (error) throw error;
      setEvalMap(prev => ({ ...prev, [assessmentId]: { ...prev[assessmentId], loading: false, result: data as EvalResult } }));
      // Refresh assessments so the stored snapshot reflects immediately
      fetchData();
    } catch (e: any) {
      toast.error(e.message || 'Evaluation failed');
      setEvalMap(prev => ({ ...prev, [assessmentId]: { ...prev[assessmentId], loading: false } }));
    }
  };

  // ─── Threshold config creation ───────────────────────────────────────────

  const handleCreateConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    const base = parseFloat(newConfig.base_amount);
    const perPerson = parseFloat(newConfig.per_additional_person_amount);
    if (isNaN(base) || base <= 0) { toast.error('Base amount must be greater than zero'); return; }
    if (isNaN(perPerson) || perPerson < 0) { toast.error('Per-person amount cannot be negative'); return; }
    setConfigSaving(true);
    try {
      const { error } = await supabase.rpc('admin_create_poverty_threshold_config', {
        p_currency: newConfig.currency,
        p_base_amount: base,
        p_per_additional_person_amount: perPerson,
        p_effective_from: newConfig.effective_from,
        p_notes: newConfig.notes || null,
        p_deactivate_previous: newConfig.deactivate_previous,
      });
      if (error) throw error;
      toast.success(`Poverty threshold updated for ${newConfig.currency}`);
      setNewConfig(prev => ({ ...prev, base_amount: '', per_additional_person_amount: '', notes: '' }));
      fetchThresholds();
    } catch (e: any) {
      toast.error(e.message || 'Failed to save configuration');
    } finally {
      setConfigSaving(false);
    }
  };

  // ─── Health records modal ─────────────────────────────────────────────────

  const openHealthModal = async (userId: string, userName: string) => {
    setHealthModal({ userId, userName });
    setHealthData(null);
    setHealthLoading(true);
    try {
      const { data, error } = await supabase.rpc('admin_get_patient_health_summary', { p_patient_id: userId });
      if (error) throw error;
      setHealthData(data);
    } catch (e: any) {
      toast.error(e.message || 'Failed to load patient health records');
    } finally {
      setHealthLoading(false);
    }
  };

  // ─── Filtered lists ───────────────────────────────────────────────────────

  const filteredAssessments = assessments.filter(a => {
    if (filterStatus !== 'all' && a.status !== filterStatus) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      return a.user_name?.toLowerCase().includes(q) || a.user_email?.toLowerCase().includes(q);
    }
    return true;
  });

  const filteredRequests = supportRequests.filter(r => {
    if (filterStatus !== 'all' && r.status !== filterStatus) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      return (
        r.user_name?.toLowerCase().includes(q) ||
        r.user_email?.toLowerCase().includes(q) ||
        (REQUEST_TYPE_LABELS[r.request_type] || r.request_type)?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // ─── Summary stats ────────────────────────────────────────────────────────

  const pendingAssessments = assessments.filter(a => a.status === 'pending').length;
  const pendingRequests = supportRequests.filter(r => r.status === 'pending').length;
  const approvedRequests = supportRequests.filter(r => r.status === 'approved').length;
  const fulfilledRequests = supportRequests.filter(r => r.status === 'fulfilled').length;
  const totalApprovedAmount = supportRequests
    .filter(r => (r.status === 'approved' || r.status === 'fulfilled') && r.approved_amount)
    .reduce((sum, r) => sum + Number(r.approved_amount), 0);

  const ViewHealthButton = ({ userId, userName }: { userId: string; userName: string }) => (
    <button
      onClick={(e) => { e.stopPropagation(); openHealthModal(userId, userName); }}
      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
    >
      <FileHeart className="h-3.5 w-3.5" />
      View Health Records
    </button>
  );

  // ─── Eligibility snapshot badge ───────────────────────────────────────────

  const EligibilityBanner = ({ a }: { a: AssessmentRow }) => {
    const hasSnapshot = a.poverty_threshold_used != null && a.annual_income_used != null && a.eligibility_pct_threshold != null;
    const cur = a.currency || 'NGN';
    return (
      <div className={`rounded-lg p-4 ${a.is_eligible ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
        <div className="flex items-start gap-3">
          {a.is_eligible
            ? <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
            : <XCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />}
          <div className="flex-1 min-w-0">
            <p className={`font-semibold ${a.is_eligible ? 'text-green-900' : 'text-red-900'}`}>
              {a.is_eligible ? 'Meets Eligibility Criteria' : 'Does Not Meet Eligibility Criteria'}
            </p>
            <p className={`text-sm mt-0.5 ${a.is_eligible ? 'text-green-800' : 'text-red-800'}`}>
              {a.is_situational
                ? 'Situational indigence — eligible if annual income < 200% of poverty threshold'
                : 'Chronic indigence — eligible if annual income < 150% of poverty threshold'}
            </p>
            {hasSnapshot && (
              <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-white/60 rounded-lg p-2.5">
                  <p className="text-xs font-medium text-gray-500 mb-0.5">Annual Income</p>
                  <p className="text-sm font-bold text-gray-900">{formatCurrency(a.annual_income_used!, cur)}</p>
                </div>
                <div className="bg-white/60 rounded-lg p-2.5">
                  <p className="text-xs font-medium text-gray-500 mb-0.5">Poverty Threshold</p>
                  <p className="text-sm font-bold text-gray-900">{formatCurrency(a.poverty_threshold_used!, cur)}</p>
                </div>
                <div className="bg-white/60 rounded-lg p-2.5">
                  <p className="text-xs font-medium text-gray-500 mb-0.5">Eligibility Ceiling ({a.is_situational ? '200%' : '150%'})</p>
                  <p className="text-sm font-bold text-gray-900">{formatCurrency(a.eligibility_pct_threshold!, cur)}</p>
                </div>
                <div className="bg-white/60 rounded-lg p-2.5">
                  <p className="text-xs font-medium text-gray-500 mb-0.5">Shortfall / Surplus</p>
                  <p className={`text-sm font-bold ${a.is_eligible ? 'text-green-700' : 'text-red-700'}`}>
                    {a.is_eligible
                      ? `${formatCurrency(a.eligibility_pct_threshold! - a.annual_income_used!, cur)} under limit`
                      : `${formatCurrency(a.annual_income_used! - a.eligibility_pct_threshold!, cur)} over limit`}
                  </p>
                </div>
              </div>
            )}
            {!hasSnapshot && (
              <p className="text-xs mt-2 opacity-75 flex items-center gap-1">
                <Info className="h-3.5 w-3.5" />
                Using live calculation. Run evaluation below to lock in a specific threshold config.
              </p>
            )}
          </div>
        </div>
      </div>
    );
  };

  // ─── Per-assessment evaluate panel ───────────────────────────────────────

  const EvaluatePanel = ({ a }: { a: AssessmentRow }) => {
    const state = evalMap[a.id] || { configId: '', result: null, loading: false };
    const activeConfigs = thresholdConfigs.filter(c => c.is_active);
    const cur = a.currency || 'NGN';

    // Lazy-load configs when panel opens
    useEffect(() => {
      if (thresholdConfigs.length === 0) fetchThresholds();
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    return (
      <div className="border border-blue-200 rounded-xl bg-blue-50/30 p-4 space-y-3">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-blue-600" />
          <p className="text-sm font-semibold text-blue-900">Evaluate Eligibility Against Threshold Config</p>
        </div>
        <p className="text-xs text-blue-700">
          Select a poverty threshold configuration to run (or re-run) the eligibility calculation.
          The result is saved on this assessment record.
        </p>

        <div className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-medium text-gray-700 mb-1">Threshold Configuration</label>
            {thresholdsLoading ? (
              <div className="h-9 bg-white border border-gray-200 rounded-lg animate-pulse" />
            ) : (
              <select
                value={state.configId}
                onChange={(e) => setEvalMap(prev => ({ ...prev, [a.id]: { ...(prev[a.id] || {}), configId: e.target.value, result: null, loading: false } }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="">Select a config...</option>
                {thresholdConfigs.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.currency} — base {formatCurrency(c.base_amount, c.currency)} + {formatCurrency(c.per_additional_person_amount, c.currency)}/person
                    {' '}(eff. {format(new Date(c.effective_from), 'MMM d, yyyy')})
                    {c.is_active ? ' ✓ Active' : ' (inactive)'}
                    {a.poverty_threshold_config_id === c.id ? ' · Currently applied' : ''}
                  </option>
                ))}
              </select>
            )}
          </div>
          <button
            onClick={() => handleEvaluate(a.id)}
            disabled={!state.configId || state.loading}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 text-sm font-medium transition-colors"
          >
            {state.loading
              ? <><div className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" /> Evaluating...</>
              : <><TrendingUp className="h-4 w-4" /> Run Evaluation</>}
          </button>
        </div>

        {/* Result breakdown */}
        {state.result && (
          <div className={`rounded-xl p-4 border ${state.result.eligible ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
            <div className="flex items-center gap-2 mb-3">
              {state.result.eligible
                ? <CheckCircle className="h-5 w-5 text-green-600" />
                : <XCircle className="h-5 w-5 text-red-600" />}
              <p className={`font-semibold text-sm ${state.result.eligible ? 'text-green-900' : 'text-red-900'}`}>
                {state.result.eligible ? 'ELIGIBLE' : 'NOT ELIGIBLE'}
                {' '}&mdash; {state.result.is_situational ? 'Situational (200% threshold)' : 'Chronic (150% threshold)'}
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="bg-white/70 rounded-lg p-2.5">
                <p className="text-gray-500 mb-0.5">Annual Income</p>
                <p className="font-bold text-gray-900">{formatCurrency(state.result.annual_income, cur)}</p>
              </div>
              <div className="bg-white/70 rounded-lg p-2.5">
                <p className="text-gray-500 mb-0.5">Poverty Threshold</p>
                <p className="font-bold text-gray-900">{formatCurrency(state.result.poverty_threshold, cur)}</p>
                <p className="text-gray-400 mt-0.5">
                  Base {formatCurrency(state.result.config_base_amount, state.result.config_currency)}
                  {' '}+ {formatCurrency(state.result.config_per_person, state.result.config_currency)}/person × {a.household_size - 1}
                </p>
              </div>
              <div className="bg-white/70 rounded-lg p-2.5">
                <p className="text-gray-500 mb-0.5">Eligibility Ceiling ({state.result.multiplier_pct}%)</p>
                <p className="font-bold text-gray-900">{formatCurrency(state.result.eligibility_ceiling, cur)}</p>
              </div>
            </div>
            {activeConfigs.find(c => c.currency === a.currency) && state.result.config_notes && (
              <p className="text-xs text-gray-500 mt-2 italic">Config note: {state.result.config_notes}</p>
            )}
            <p className="text-xs text-green-700 mt-2 font-medium">
              Result saved to assessment record.
            </p>
          </div>
        )}
      </div>
    );
  };

  // ─── Thresholds tab ───────────────────────────────────────────────────────

  const activeByCurrency: Record<string, ThresholdConfig | undefined> = {};
  thresholdConfigs.filter(c => c.is_active).forEach(c => { activeByCurrency[c.currency] = c; });

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Indigent Support Management</h1>
          <p className="text-sm text-gray-500 mt-0.5">Review indigent status assessments, support requests, and poverty threshold configurations</p>
        </div>
        <button onClick={fetchData} className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 transition-colors">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-5">
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-yellow-100 rounded-lg"><Clock className="h-4 w-4 text-yellow-600" /></div>
            <span className="text-xs text-gray-500 uppercase tracking-wide">Pending Reviews</span>
          </div>
          <p className="text-xl font-bold text-gray-900">{pendingAssessments + pendingRequests}</p>
          <p className="text-xs text-gray-400 mt-0.5">{pendingAssessments} assessments, {pendingRequests} requests</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-green-100 rounded-lg"><CheckCircle className="h-4 w-4 text-green-600" /></div>
            <span className="text-xs text-gray-500 uppercase tracking-wide">Approved</span>
          </div>
          <p className="text-xl font-bold text-gray-900">{approvedRequests}</p>
          <p className="text-xs text-gray-400 mt-0.5">Awaiting fulfillment</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-blue-100 rounded-lg"><HeartHandshake className="h-4 w-4 text-blue-600" /></div>
            <span className="text-xs text-gray-500 uppercase tracking-wide">Fulfilled</span>
          </div>
          <p className="text-xl font-bold text-gray-900">{fulfilledRequests}</p>
          <p className="text-xs text-gray-400 mt-0.5">Support provided</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-teal-100 rounded-lg"><DollarSign className="h-4 w-4 text-teal-600" /></div>
            <span className="text-xs text-gray-500 uppercase tracking-wide">Total Approved</span>
          </div>
          <p className="text-xl font-bold text-gray-900">
            {supportRequests.filter(r => (r.status === 'approved' || r.status === 'fulfilled') && r.approved_amount).length > 0
              ? formatCurrency(totalApprovedAmount, supportRequests.find(r => (r.status === 'approved' || r.status === 'fulfilled') && r.approved_amount)?.currency || 'NGN')
              : '—'}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-gray-200">
        <button
          onClick={() => { setTab('assessments'); setFilterStatus('all'); setExpandedId(null); }}
          className={`px-5 py-3 text-sm font-medium border-b-2 transition-colors ${tab === 'assessments' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
        >
          Assessments ({assessments.length})
        </button>
        <button
          onClick={() => { setTab('requests'); setFilterStatus('all'); setExpandedId(null); }}
          className={`px-5 py-3 text-sm font-medium border-b-2 transition-colors ${tab === 'requests' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
        >
          Support Requests ({supportRequests.length})
        </button>
        <button
          onClick={() => setTab('thresholds')}
          className={`px-5 py-3 text-sm font-medium border-b-2 transition-colors flex items-center gap-1.5 ${tab === 'thresholds' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
        >
          <Settings className="h-3.5 w-3.5" /> Poverty Thresholds
        </button>
      </div>

      {/* ── Thresholds Tab ─────────────────────────────────────────────────── */}
      {tab === 'thresholds' && (
        <div className="space-y-8">

          {/* Active thresholds summary */}
          <div>
            <h2 className="text-base font-semibold text-gray-900 mb-4">Active Threshold Configurations</h2>
            {thresholdsLoading ? (
              <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>
            ) : thresholdConfigs.filter(c => c.is_active).length === 0 ? (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 text-center">
                <AlertCircle className="h-8 w-8 text-amber-500 mx-auto mb-2" />
                <p className="text-amber-900 font-medium">No active threshold configurations</p>
                <p className="text-sm text-amber-700 mt-1">Create one below. Without a config the system uses legacy hardcoded values (base 15,000 + 5,000/person).</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {thresholdConfigs.filter(c => c.is_active).map(c => (
                  <ActiveConfigCard key={c.id} config={c} />
                ))}
              </div>
            )}
          </div>

          {/* Create new config form */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="p-2 bg-blue-100 rounded-lg"><Plus className="h-4 w-4 text-blue-600" /></div>
              <div>
                <h2 className="text-base font-semibold text-gray-900">Set New Poverty Threshold</h2>
                <p className="text-xs text-gray-500 mt-0.5">Creating a new config will replace the active one for the selected currency</p>
              </div>
            </div>

            <form onSubmit={handleCreateConfig} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">Currency *</label>
                  <select
                    value={newConfig.currency}
                    onChange={e => setNewConfig(p => ({ ...p, currency: e.target.value }))}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                  >
                    {CURRENCIES.map(c => <option key={c} value={c}>{c} ({currencySymbols[c] || c})</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Base Annual Poverty Line (1-person household) *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm font-medium">
                      {currencySymbols[newConfig.currency] || newConfig.currency}
                    </span>
                    <input
                      type="number"
                      required
                      min="1"
                      step="any"
                      value={newConfig.base_amount}
                      onChange={e => setNewConfig(p => ({ ...p, base_amount: e.target.value }))}
                      placeholder="e.g. 15000"
                      className="w-full pl-8 pr-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Per Additional Household Member *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm font-medium">
                      {currencySymbols[newConfig.currency] || newConfig.currency}
                    </span>
                    <input
                      type="number"
                      required
                      min="0"
                      step="any"
                      value={newConfig.per_additional_person_amount}
                      onChange={e => setNewConfig(p => ({ ...p, per_additional_person_amount: e.target.value }))}
                      placeholder="e.g. 5000"
                      className="w-full pl-8 pr-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">Effective From *</label>
                  <input
                    type="date"
                    required
                    value={newConfig.effective_from}
                    onChange={e => setNewConfig(p => ({ ...p, effective_from: e.target.value }))}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">Reason / Notes</label>
                  <input
                    type="text"
                    value={newConfig.notes}
                    onChange={e => setNewConfig(p => ({ ...p, notes: e.target.value }))}
                    placeholder="e.g. Updated for Q3 2025 inflation review"
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Preview calculation */}
              {newConfig.base_amount && newConfig.per_additional_person_amount && (
                <ThresholdPreview
                  currency={newConfig.currency}
                  baseAmount={parseFloat(newConfig.base_amount) || 0}
                  perPerson={parseFloat(newConfig.per_additional_person_amount) || 0}
                />
              )}

              <div className="flex items-start gap-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <input
                  type="checkbox"
                  id="deactivate_previous"
                  checked={newConfig.deactivate_previous}
                  onChange={e => setNewConfig(p => ({ ...p, deactivate_previous: e.target.checked }))}
                  className="mt-0.5 h-4 w-4 rounded border-gray-300 text-blue-600"
                />
                <label htmlFor="deactivate_previous" className="text-sm text-amber-900">
                  <span className="font-medium">Deactivate previous {newConfig.currency} configuration</span>
                  <span className="text-amber-700 block text-xs mt-0.5">
                    When checked, all existing active configs for {newConfig.currency} will be archived. New evaluations will use this config.
                  </span>
                </label>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={configSaving}
                  className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 text-sm font-semibold transition-colors"
                >
                  {configSaving
                    ? <><div className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" /> Saving...</>
                    : <><Plus className="h-4 w-4" /> Save Threshold Configuration</>}
                </button>
              </div>
            </form>
          </div>

          {/* History */}
          {thresholdConfigs.filter(c => !c.is_active).length > 0 && (
            <div>
              <h2 className="text-base font-semibold text-gray-900 mb-4">Archived Configurations</h2>
              <div className="space-y-2">
                {thresholdConfigs.filter(c => !c.is_active).map(c => (
                  <div key={c.id} className="bg-gray-50 border border-gray-200 rounded-xl p-4 opacity-70">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="text-xs font-bold text-gray-400 uppercase tracking-wide">{c.currency}</span>
                      <span className="text-sm text-gray-600">Base {formatCurrency(c.base_amount, c.currency)} + {formatCurrency(c.per_additional_person_amount, c.currency)}/person</span>
                      <span className="text-xs text-gray-400">eff. {format(new Date(c.effective_from), 'MMM d, yyyy')}</span>
                      <span className="ml-auto text-xs text-gray-400">by {c.created_by_name}</span>
                    </div>
                    {c.notes && <p className="text-xs text-gray-400 mt-1 italic">{c.notes}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Assessments & Requests tabs: shared filter bar ─────────────────── */}
      {tab !== 'thresholds' && (
        <>
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={tab === 'assessments' ? 'Search by name or email...' : 'Search by name, email, or type...'}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="denied">Denied</option>
              {tab === 'requests' && <option value="fulfilled">Fulfilled</option>}
            </select>
          </div>

          {loading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
            </div>
          ) : tab === 'assessments' ? (
            <div className="space-y-4">
              {filteredAssessments.length === 0 ? (
                <div className="bg-white rounded-xl border border-gray-200 p-12 text-center text-gray-500">No assessments found</div>
              ) : (
                filteredAssessments.map((a) => {
                  const expanded = expandedId === a.id;
                  return (
                    <div key={a.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                      <div
                        className="flex items-center justify-between p-5 cursor-pointer hover:bg-gray-50 transition-colors"
                        onClick={() => setExpandedId(expanded ? null : a.id)}
                      >
                        <div className="flex items-center gap-4">
                          <div className="p-2 bg-gray-100 rounded-lg"><Users className="h-5 w-5 text-gray-600" /></div>
                          <div>
                            <p className="font-semibold text-gray-900">{a.user_name}</p>
                            <p className="text-xs text-gray-500">{a.user_email}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          {a.is_situational && (
                            <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">Situational</span>
                          )}
                          <div className="text-right">
                            <p className="text-sm font-semibold text-gray-900">{formatCurrency(a.monthly_income, a.currency)}</p>
                            <p className="text-xs text-gray-400">Income / month</p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-semibold text-gray-900">{a.household_size}</p>
                            <p className="text-xs text-gray-400">Household</p>
                          </div>
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${STATUS_COLORS[a.status] || 'bg-gray-100 text-gray-800'}`}>
                            {STATUS_ICONS[a.status]}{a.status}
                          </span>
                          {expanded ? <ChevronUp className="h-5 w-5 text-gray-400" /> : <ChevronDown className="h-5 w-5 text-gray-400" />}
                        </div>
                      </div>

                      {expanded && (
                        <div className="border-t border-gray-200 p-5 space-y-5">
                          <div className="flex items-center gap-3">
                            <ViewHealthButton userId={a.user_id} userName={a.user_name} />
                          </div>

                          <EligibilityBanner a={a} />

                          {/* Core financial information */}
                          <div>
                            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Financial Information</p>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                              <div className="bg-gray-50 rounded-lg p-3">
                                <p className="text-xs text-gray-500 mb-0.5">Monthly Income</p>
                                <p className="text-sm font-semibold text-gray-900">{formatCurrency(a.monthly_income, a.currency)}</p>
                                <p className="text-xs text-gray-400">{formatCurrency(a.monthly_income * 12, a.currency)}/yr</p>
                              </div>
                              <div className="bg-gray-50 rounded-lg p-3">
                                <p className="text-xs text-gray-500 mb-0.5">Currency</p>
                                <p className="text-sm font-semibold text-gray-900">{a.currency || 'NGN'}</p>
                              </div>
                              <div className="bg-gray-50 rounded-lg p-3">
                                <p className="text-xs text-gray-500 mb-0.5">Household Size</p>
                                <p className="text-sm font-semibold text-gray-900">{a.household_size} person{a.household_size !== 1 ? 's' : ''}</p>
                              </div>
                              <div className="bg-gray-50 rounded-lg p-3">
                                <p className="text-xs text-gray-500 mb-0.5">Dependents</p>
                                <p className="text-sm font-semibold text-gray-900">{a.dependents_count}</p>
                              </div>
                            </div>
                          </div>

                          {/* Social circumstances */}
                          <div>
                            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Social Circumstances</p>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                              <div className="bg-gray-50 rounded-lg p-3">
                                <p className="text-xs text-gray-500 mb-0.5">Employment Status</p>
                                <p className="text-sm font-semibold text-gray-900 capitalize">{a.employment_status?.replace(/_/g, ' ') || '—'}</p>
                              </div>
                              <div className="bg-gray-50 rounded-lg p-3">
                                <p className="text-xs text-gray-500 mb-0.5">Housing Status</p>
                                <p className="text-sm font-semibold text-gray-900 capitalize">{a.housing_status?.replace(/_/g, ' ') || '—'}</p>
                              </div>
                              <div className="bg-gray-50 rounded-lg p-3">
                                <p className="text-xs text-gray-500 mb-0.5">Health Insurance</p>
                                <p className={`text-sm font-semibold ${a.has_health_insurance ? 'text-green-700' : 'text-red-700'}`}>{a.has_health_insurance ? 'Yes' : 'No'}</p>
                              </div>
                              <div className="bg-gray-50 rounded-lg p-3">
                                <p className="text-xs text-gray-500 mb-0.5">Assessment Date</p>
                                <p className="text-sm font-semibold text-gray-900">{a.assessment_date ? format(new Date(a.assessment_date), 'MMM d, yyyy') : format(new Date(a.created_at), 'MMM d, yyyy')}</p>
                              </div>
                            </div>
                          </div>

                          {/* Description — shown for all types */}
                          {a.situation_description && (
                            <div className={`rounded-lg p-4 border ${a.is_situational ? 'bg-orange-50 border-orange-200' : 'bg-blue-50 border-blue-200'}`}>
                              <p className={`text-xs font-semibold uppercase tracking-wide mb-1.5 ${a.is_situational ? 'text-orange-600' : 'text-blue-600'}`}>
                                {a.is_situational ? 'Situation Description' : 'Financial Circumstances Description'}
                              </p>
                              <p className={`text-sm leading-relaxed ${a.is_situational ? 'text-orange-900' : 'text-blue-900'}`}>{a.situation_description}</p>
                            </div>
                          )}

                          {/* Situational extras */}
                          {a.is_situational && (a.situation_type || a.situation_duration_months != null) && (
                            <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                              <p className="text-xs font-semibold text-orange-600 uppercase tracking-wide mb-2">Situational Hardship Details</p>
                              <div className="grid grid-cols-2 gap-3">
                                {a.situation_type && (
                                  <div>
                                    <p className="text-xs text-orange-600 mb-0.5">Type</p>
                                    <p className="text-sm font-semibold text-orange-900 capitalize">{a.situation_type.replace(/_/g, ' ')}</p>
                                  </div>
                                )}
                                {a.situation_duration_months != null && (
                                  <div>
                                    <p className="text-xs text-orange-600 mb-0.5">Expected Duration</p>
                                    <p className="text-sm font-semibold text-orange-900">{a.situation_duration_months} month{a.situation_duration_months !== 1 ? 's' : ''}</p>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Evaluate against threshold config */}
                          <EvaluatePanel a={a} />

                          {a.admin_notes && a.status !== 'pending' && (
                            <div className="bg-gray-50 rounded-lg p-3">
                              <p className="text-xs text-gray-500 mb-1">Admin Notes</p>
                              <p className="text-sm text-gray-700">{a.admin_notes}</p>
                            </div>
                          )}

                          {a.status === 'pending' && (
                            <div className="space-y-3 border-t border-gray-200 pt-4">
                              <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1.5">Admin Notes (optional)</label>
                                <textarea
                                  value={notesMap[a.id] || ''}
                                  onChange={(e) => setNotesMap(prev => ({ ...prev, [a.id]: e.target.value }))}
                                  rows={2}
                                  placeholder="Add review notes..."
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                                />
                              </div>
                              <div className="flex gap-3">
                                <button onClick={() => handleReviewAssessment(a.id, 'approved')} disabled={actionLoadingId === a.id} className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 text-sm font-medium">
                                  <CheckCircle className="h-4 w-4" />{actionLoadingId === a.id ? 'Processing...' : 'Approve'}
                                </button>
                                <button onClick={() => handleReviewAssessment(a.id, 'denied')} disabled={actionLoadingId === a.id} className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 text-sm font-medium">
                                  <XCircle className="h-4 w-4" />{actionLoadingId === a.id ? 'Processing...' : 'Deny'}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredRequests.length === 0 ? (
                <div className="bg-white rounded-xl border border-gray-200 p-12 text-center text-gray-500">No support requests found</div>
              ) : (
                filteredRequests.map((r) => {
                  const expanded = expandedId === r.id;
                  return (
                    <div key={r.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                      <div
                        className="flex items-center justify-between p-5 cursor-pointer hover:bg-gray-50 transition-colors"
                        onClick={() => setExpandedId(expanded ? null : r.id)}
                      >
                        <div className="flex items-center gap-4">
                          <div className="p-2 bg-gray-100 rounded-lg"><FileText className="h-5 w-5 text-gray-600" /></div>
                          <div>
                            <p className="font-semibold text-gray-900">{REQUEST_TYPE_LABELS[r.request_type] || r.request_type}</p>
                            <p className="text-xs text-gray-500">{r.user_name} · {r.user_email}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          {r.is_situational && <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">Situational</span>}
                          <div className="text-right">
                            <p className="text-sm font-semibold text-gray-900">{formatCurrency(r.amount_requested, r.currency)}</p>
                            <p className="text-xs text-gray-400">Requested</p>
                          </div>
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${STATUS_COLORS[r.status] || 'bg-gray-100 text-gray-800'}`}>
                            {STATUS_ICONS[r.status]}{r.status}
                          </span>
                          {expanded ? <ChevronUp className="h-5 w-5 text-gray-400" /> : <ChevronDown className="h-5 w-5 text-gray-400" />}
                        </div>
                      </div>

                      {expanded && (
                        <div className="border-t border-gray-200 p-5 space-y-5">
                          <div className="flex items-center gap-3">
                            <ViewHealthButton userId={r.user_id} userName={r.user_name} />
                          </div>
                          <div className="bg-gray-50 rounded-lg p-4">
                            <p className="text-xs text-gray-500 mb-1">Justification</p>
                            <p className="text-sm text-gray-700">{r.justification}</p>
                          </div>
                          <div className="flex items-center gap-3">
                            <AlertCircle className="h-4 w-4 text-gray-400" />
                            <p className="text-sm text-gray-600">Linked assessment status: <span className={`font-semibold ${r.assessment_status === 'approved' ? 'text-green-600' : 'text-yellow-600'}`}>{r.assessment_status}</span></p>
                          </div>
                          {r.approved_amount != null && (r.status === 'approved' || r.status === 'fulfilled') && (
                            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                              <p className="text-xs text-green-700 mb-0.5">Approved Amount</p>
                              <p className="text-lg font-bold text-green-900">{formatCurrency(r.approved_amount, r.currency)}</p>
                            </div>
                          )}
                          {r.fulfilled_at && (
                            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                              <div className="flex items-center gap-2">
                                <HeartHandshake className="h-4 w-4 text-blue-600" />
                                <div>
                                  <p className="text-sm font-semibold text-blue-900">Support Provided</p>
                                  <p className="text-xs text-blue-700">Fulfilled on {format(new Date(r.fulfilled_at), 'MMM d, yyyy h:mm a')}</p>
                                </div>
                              </div>
                            </div>
                          )}
                          {r.admin_review_notes && r.status !== 'pending' && (
                            <div className="bg-gray-50 rounded-lg p-3">
                              <p className="text-xs text-gray-500 mb-1">Review Notes</p>
                              <p className="text-sm text-gray-700">{r.admin_review_notes}</p>
                            </div>
                          )}
                          {r.status === 'pending' && (
                            <div className="space-y-3 border-t border-gray-200 pt-4">
                              <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1.5">Approved Amount ({currencySymbols[r.currency] || r.currency}) — leave blank for full amount</label>
                                <input
                                  type="number"
                                  value={approvedAmountMap[r.id] || ''}
                                  onChange={(e) => setApprovedAmountMap(prev => ({ ...prev, [r.id]: e.target.value }))}
                                  placeholder={`${r.amount_requested}`}
                                  step="0.01"
                                  min="0"
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1.5">Review Notes (optional)</label>
                                <textarea
                                  value={notesMap[r.id] || ''}
                                  onChange={(e) => setNotesMap(prev => ({ ...prev, [r.id]: e.target.value }))}
                                  rows={2}
                                  placeholder="Add review notes..."
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                                />
                              </div>
                              <div className="flex gap-3">
                                <button onClick={() => handleReviewRequest(r.id, 'approved')} disabled={actionLoadingId === r.id} className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 text-sm font-medium">
                                  <CheckCircle className="h-4 w-4" />{actionLoadingId === r.id ? 'Processing...' : 'Approve'}
                                </button>
                                <button onClick={() => handleReviewRequest(r.id, 'denied')} disabled={actionLoadingId === r.id} className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 text-sm font-medium">
                                  <XCircle className="h-4 w-4" />{actionLoadingId === r.id ? 'Processing...' : 'Deny'}
                                </button>
                              </div>
                            </div>
                          )}
                          {r.status === 'approved' && (
                            <div className="space-y-3 border-t border-gray-200 pt-4">
                              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                                <p className="text-sm text-blue-800">This request has been approved but support has not yet been provided to the patient.</p>
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1.5">Fulfillment Notes (optional)</label>
                                <textarea
                                  value={notesMap[r.id] || ''}
                                  onChange={(e) => setNotesMap(prev => ({ ...prev, [r.id]: e.target.value }))}
                                  rows={2}
                                  placeholder="Add notes about how support was provided..."
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                                />
                              </div>
                              <button onClick={() => handleFulfillRequest(r.id)} disabled={actionLoadingId === r.id} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 text-sm font-medium">
                                <HeartHandshake className="h-4 w-4" />{actionLoadingId === r.id ? 'Processing...' : 'Mark as Fulfilled'}
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </>
      )}

      {/* ── Patient Health Records Modal ───────────────────────────────────── */}
      {healthModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setHealthModal(null)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between rounded-t-2xl">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg"><FileHeart className="h-5 w-5 text-blue-600" /></div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900">Patient Health Records</h2>
                  <p className="text-sm text-gray-500">{healthModal.userName}</p>
                </div>
              </div>
              <button onClick={() => setHealthModal(null)} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                <X className="h-5 w-5 text-gray-500" />
              </button>
            </div>
            <div className="p-6">
              {healthLoading ? (
                <div className="flex justify-center py-12">
                  <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
                </div>
              ) : !healthData ? (
                <div className="text-center py-12 text-gray-500">
                  <AlertCircle className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p>No health records found for this patient</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {healthData.profile && (
                    <div className="bg-gray-50 rounded-xl p-5">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div><p className="text-xs text-gray-500">Date of Birth</p><p className="text-sm font-medium text-gray-900">{healthData.profile.date_of_birth ? format(new Date(healthData.profile.date_of_birth), 'MMM d, yyyy') : '—'}</p></div>
                        <div><p className="text-xs text-gray-500">Gender</p><p className="text-sm font-medium text-gray-900 capitalize">{healthData.profile.gender || '—'}</p></div>
                        <div><p className="text-xs text-gray-500">Phone</p><p className="text-sm font-medium text-gray-900">{healthData.profile.phone_number || '—'}</p></div>
                        <div><p className="text-xs text-gray-500">Verification</p><p className="text-sm font-medium text-gray-900 capitalize">{healthData.profile.verification_status || '—'}</p></div>
                      </div>
                    </div>
                  )}
                  {healthData.vital_signs?.length > 0 && (
                    <div>
                      <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-900 mb-3"><Activity className="h-4 w-4 text-blue-600" /> Vital Signs (Latest {healthData.vital_signs.length})</h3>
                      <div className="space-y-2">
                        {healthData.vital_signs.map((v: any) => (
                          <div key={v.id} className="flex flex-wrap items-center gap-3 bg-white border border-gray-200 rounded-lg p-3 text-sm">
                            <span className="text-gray-500">{v.recorded_at ? format(new Date(v.recorded_at), 'MMM d, yyyy') : '—'}</span>
                            {v.systolic_bp && v.diastolic_bp && <span className="font-medium">BP: {v.systolic_bp}/{v.diastolic_bp}</span>}
                            {v.heart_rate && <span className="font-medium">HR: {v.heart_rate} bpm</span>}
                            {v.temperature && <span className="font-medium">Temp: {v.temperature}°C</span>}
                            {v.blood_glucose && <span className="font-medium">Glucose: {v.blood_glucose}</span>}
                            {v.oxygen_saturation && <span className="font-medium">SpO2: {v.oxygen_saturation}%</span>}
                            {v.notes && <span className="text-gray-500 italic">{v.notes}</span>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {healthData.medications?.length > 0 && (
                    <div>
                      <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-900 mb-3"><Pill className="h-4 w-4 text-green-600" /> Active Medications ({healthData.medications.length})</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {healthData.medications.map((m: any) => (
                          <div key={m.id} className="bg-white border border-gray-200 rounded-lg p-3 text-sm">
                            <p className="font-medium text-gray-900">{m.name}</p>
                            <p className="text-gray-600">{m.dosage} · {m.frequency}</p>
                            {m.start_date && <p className="text-xs text-gray-400">Since {format(new Date(m.start_date), 'MMM d, yyyy')}</p>}
                            {m.instructions && <p className="text-xs text-gray-500 italic mt-1">{m.instructions}</p>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {healthData.symptoms?.length > 0 && (
                    <div>
                      <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-900 mb-3"><Thermometer className="h-4 w-4 text-orange-600" /> Active Symptoms ({healthData.symptoms.length})</h3>
                      <div className="space-y-2">
                        {healthData.symptoms.map((s: any) => (
                          <div key={s.id} className="bg-white border border-gray-200 rounded-lg p-3 text-sm">
                            <div className="flex items-center justify-between">
                              <span className="font-medium text-gray-900">{s.symptom_name}</span>
                              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${s.severity === 'severe' ? 'bg-red-100 text-red-800' : s.severity === 'moderate' ? 'bg-orange-100 text-orange-800' : 'bg-yellow-100 text-yellow-800'}`}>{s.severity}</span>
                            </div>
                            {s.onset_date && <p className="text-xs text-gray-400 mt-1">Since {format(new Date(s.onset_date), 'MMM d, yyyy')}</p>}
                            {s.body_part && <p className="text-xs text-gray-500">Location: {s.body_part}</p>}
                            {s.description && <p className="text-xs text-gray-500 italic mt-1">{s.description}</p>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {healthData.allergies?.length > 0 && (
                    <div>
                      <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-900 mb-3"><Shield className="h-4 w-4 text-red-600" /> Allergies ({healthData.allergies.length})</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {healthData.allergies.map((a: any) => (
                          <div key={a.id} className="bg-white border border-gray-200 rounded-lg p-3 text-sm">
                            <p className="font-medium text-gray-900">{a.allergen}</p>
                            <p className="text-gray-600 capitalize">{a.severity} · {a.reaction || 'Reaction not specified'}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {healthData.immunizations?.length > 0 && (
                    <div>
                      <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-900 mb-3"><Shield className="h-4 w-4 text-teal-600" /> Immunizations ({healthData.immunizations.length})</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {healthData.immunizations.map((i: any) => (
                          <div key={i.id} className="bg-white border border-gray-200 rounded-lg p-3 text-sm">
                            <p className="font-medium text-gray-900">{i.vaccine_name}</p>
                            <p className="text-gray-600">Given: {i.date_administered ? format(new Date(i.date_administered), 'MMM d, yyyy') : '—'}</p>
                            {i.next_dose_date && <p className="text-xs text-gray-400">Next: {format(new Date(i.next_dose_date), 'MMM d, yyyy')}</p>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {healthData.lab_results?.length > 0 && (
                    <div>
                      <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-900 mb-3"><FileText className="h-4 w-4 text-purple-600" /> Lab Results (Latest {healthData.lab_results.length})</h3>
                      <div className="space-y-2">
                        {healthData.lab_results.map((l: any) => (
                          <div key={l.id} className="bg-white border border-gray-200 rounded-lg p-3 text-sm">
                            <div className="flex items-center justify-between">
                              <span className="font-medium text-gray-900">{l.test_name}</span>
                              <span className="text-xs text-gray-400">{l.test_date ? format(new Date(l.test_date), 'MMM d, yyyy') : '—'}</span>
                            </div>
                            <p className="text-gray-700 mt-1">Result: {l.result_value} {l.result_unit || ''}{l.result_text ? ` (${l.result_text})` : ''}</p>
                            {l.reference_range && <p className="text-xs text-gray-500">Reference: {l.reference_range}</p>}
                            {l.notes && <p className="text-xs text-gray-500 italic mt-1">{l.notes}</p>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {healthData.care_plans?.length > 0 && (
                    <div>
                      <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-900 mb-3"><Calendar className="h-4 w-4 text-indigo-600" /> Care Plans ({healthData.care_plans.length})</h3>
                      <div className="space-y-2">
                        {healthData.care_plans.map((c: any) => (
                          <div key={c.id} className="bg-white border border-gray-200 rounded-lg p-3 text-sm">
                            <div className="flex items-center justify-between">
                              <span className="font-medium text-gray-900">{c.title}</span>
                              <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">{c.status}</span>
                            </div>
                            {c.description && <p className="text-gray-600 mt-1">{c.description}</p>}
                            <p className="text-xs text-gray-400 mt-1">{c.start_date ? format(new Date(c.start_date), 'MMM d, yyyy') : ''} → {c.end_date ? format(new Date(c.end_date), 'MMM d, yyyy') : 'ongoing'}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {healthData.clinical_workflows?.length > 0 && (
                    <div>
                      <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-900 mb-3"><Stethoscope className="h-4 w-4 text-teal-600" /> Clinical Visits ({healthData.clinical_workflows.length})</h3>
                      <div className="space-y-2">
                        {healthData.clinical_workflows.map((cw: any) => (
                          <ClinicalVisitCard key={cw.id} visit={cw} />
                        ))}
                      </div>
                    </div>
                  )}
                  {healthData.health_notes?.length > 0 && (
                    <div>
                      <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-900 mb-3"><FileText className="h-4 w-4 text-gray-600" /> Health Notes (Latest {healthData.health_notes.length})</h3>
                      <div className="space-y-2">
                        {healthData.health_notes.map((h: any) => (
                          <div key={h.id} className="bg-white border border-gray-200 rounded-lg p-3 text-sm">
                            <p className="font-medium text-gray-900">{h.title}</p>
                            <p className="text-gray-600 mt-1">{h.content}</p>
                            <p className="text-xs text-gray-400 mt-1">{h.created_at ? format(new Date(h.created_at), 'MMM d, yyyy') : ''}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {!healthData.profile && !healthData.vital_signs?.length && !healthData.medications?.length && !healthData.symptoms?.length && !healthData.allergies?.length && !healthData.immunizations?.length && !healthData.lab_results?.length && !healthData.care_plans?.length && !healthData.clinical_workflows?.length && !healthData.health_notes?.length && (
                    <div className="text-center py-8 text-gray-500"><p>This patient has no health records yet.</p></div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Helper sub-components ────────────────────────────────────────────────────

function ActiveConfigCard({ config }: { config: ThresholdConfig }) {
  const sym = currencySymbols[config.currency] || config.currency;
  const examples = [1, 2, 4, 6].map(size => ({
    size,
    threshold: config.base_amount + (size - 1) * config.per_additional_person_amount,
  }));
  return (
    <div className="bg-white border border-green-200 rounded-xl p-5 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <div>
          <span className="text-lg font-bold text-gray-900">{config.currency}</span>
          <span className="ml-2 px-2 py-0.5 text-xs font-semibold bg-green-100 text-green-700 rounded-full">Active</span>
        </div>
        <span className="text-xs text-gray-400">eff. {format(new Date(config.effective_from), 'MMM d, yyyy')}</span>
      </div>
      <div className="space-y-1 mb-3">
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">Base (1 person)</span>
          <span className="font-semibold text-gray-900">{sym}{formatNumber(config.base_amount)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">Per additional person</span>
          <span className="font-semibold text-gray-900">+ {sym}{formatNumber(config.per_additional_person_amount)}</span>
        </div>
      </div>
      <div className="border-t border-gray-100 pt-3">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Poverty Thresholds by Household</p>
        <div className="grid grid-cols-2 gap-1.5">
          {examples.map(ex => (
            <div key={ex.size} className="bg-gray-50 rounded-lg p-2">
              <p className="text-xs text-gray-400">{ex.size} person{ex.size > 1 ? 's' : ''}</p>
              <p className="text-xs font-bold text-gray-800">{sym}{formatNumber(ex.threshold)}/yr</p>
              <p className="text-xs text-gray-400">Chronic &lt; {sym}{formatNumber(ex.threshold * 1.5)}</p>
              <p className="text-xs text-gray-400">Situational &lt; {sym}{formatNumber(ex.threshold * 2.0)}</p>
            </div>
          ))}
        </div>
      </div>
      {config.notes && <p className="text-xs text-gray-400 italic mt-3 border-t border-gray-100 pt-2">{config.notes}</p>}
      <p className="text-xs text-gray-400 mt-1">Set by {config.created_by_name}</p>
    </div>
  );
}

function ThresholdPreview({ currency, baseAmount, perPerson }: { currency: string; baseAmount: number; perPerson: number }) {
  const sym = currencySymbols[currency] || currency;
  const sizes = [1, 2, 3, 4, 5, 6];
  return (
    <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
      <p className="text-xs font-semibold text-blue-900 uppercase tracking-wide mb-3">Preview — Eligibility Ceilings by Household Size</p>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-blue-700">
              <th className="text-left py-1 pr-4 font-semibold">Household</th>
              <th className="text-right py-1 pr-4 font-semibold">Poverty Threshold</th>
              <th className="text-right py-1 pr-4 font-semibold">Chronic (150%) ceiling</th>
              <th className="text-right py-1 font-semibold">Situational (200%) ceiling</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-blue-100">
            {sizes.map(size => {
              const threshold = baseAmount + (size - 1) * perPerson;
              return (
                <tr key={size} className="text-blue-900">
                  <td className="py-1.5 pr-4">{size} person{size > 1 ? 's' : ''}</td>
                  <td className="text-right py-1.5 pr-4 font-medium">{sym}{formatNumber(threshold)}</td>
                  <td className="text-right py-1.5 pr-4">{sym}{formatNumber(threshold * 1.5)}</td>
                  <td className="text-right py-1.5">{sym}{formatNumber(threshold * 2.0)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Clinical visit card & helpers (unchanged from before) ────────────────────

function fmtDateShort(d: string | null): string {
  if (!d) return '—';
  return format(new Date(d), 'MMM d, yyyy');
}

function FieldRow({ label, value }: { label: string; value: any }) {
  if (!value && value !== 0) return null;
  return (
    <div className="flex gap-2 text-xs">
      <span className="text-gray-500 font-medium min-w-[100px] flex-shrink-0">{label}:</span>
      <span className="text-gray-800">{String(value)}</span>
    </div>
  );
}

function renderVitalsService(d: any) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-1 mt-1">
      {d.bp && <FieldRow label="BP" value={`${d.bp} mmHg`} />}
      {d.pulse && <FieldRow label="Pulse" value={`${d.pulse} bpm`} />}
      {d.temp && <FieldRow label="Temp" value={`${d.temp}°C`} />}
      {d.weight && <FieldRow label="Weight" value={`${d.weight} kg`} />}
      {d.height && <FieldRow label="Height" value={`${d.height} cm`} />}
      {d.spo2 && <FieldRow label="SpO2" value={`${d.spo2}%`} />}
      {d.rr && <FieldRow label="Resp Rate" value={`${d.rr}/min`} />}
      {d.blood_glucose && <FieldRow label="Glucose" value={`${d.blood_glucose} mg/dL`} />}
      {d.notes && <div className="col-span-2"><FieldRow label="Notes" value={d.notes} /></div>}
    </div>
  );
}

function renderMedicationService(d: any) {
  const items: any[] = Array.isArray(d.prescription_items) ? d.prescription_items : [];
  if (!items.length) return <p className="text-xs text-gray-400 italic mt-1">No prescription items</p>;
  return (
    <div className="mt-1 space-y-1.5">
      {items.map((med, i) => (
        <div key={med.id || i} className="pl-2.5 border-l-2 border-blue-200 space-y-0.5">
          <span className="font-medium text-gray-800 text-xs">{med.name}</span>
          {med.dosage && <FieldRow label="Dosage" value={med.dosage} />}
          {med.frequency && <FieldRow label="Frequency" value={med.frequency.replace(/_/g, ' ')} />}
          {med.route && <FieldRow label="Route" value={med.route} />}
          {med.notes && <p className="text-gray-500 italic text-xs">{med.notes}</p>}
        </div>
      ))}
    </div>
  );
}

function renderLabService(d: any) {
  const reqs: any[] = Array.isArray(d.lab_requests) ? d.lab_requests : [];
  return (
    <div className="mt-1 space-y-1">
      {d.lab_tests && <FieldRow label="Tests" value={d.lab_tests} />}
      {d.notes && <FieldRow label="Notes" value={d.notes} />}
      {reqs.length > 0 && reqs.map((t, i) => (
        <div key={t.id || i} className="pl-2.5 border-l-2 border-purple-200 space-y-0.5">
          <span className="font-medium text-gray-800 text-xs">{t.name}</span>
          {t.result_value && <p className="text-gray-700 text-xs font-medium">Result: {t.result_value}</p>}
        </div>
      ))}
    </div>
  );
}

function renderProcedureService(d: any) {
  return (
    <div className="mt-1 space-y-1">
      {d.procedure_name && <FieldRow label="Procedure" value={d.procedure_name} />}
      {d.notes && <FieldRow label="Notes" value={d.notes} />}
    </div>
  );
}

function renderHospitalService(d: any) {
  return (
    <div className="mt-1 space-y-1">
      {d.hospital_name && <FieldRow label="Hospital" value={d.hospital_name} />}
      {d.admission_date && <FieldRow label="Admitted" value={fmtDateShort(d.admission_date)} />}
      {d.discharge_date && <FieldRow label="Discharged" value={fmtDateShort(d.discharge_date)} />}
      {d.ward && <FieldRow label="Ward" value={d.ward} />}
      {d.admission_notes && <FieldRow label="Notes" value={d.admission_notes} />}
    </div>
  );
}

function renderTransportService(d: any) {
  return (
    <div className="mt-1 space-y-1">
      {d.transport_type && <FieldRow label="Type" value={d.transport_type} />}
      {d.origin && <FieldRow label="From" value={d.origin} />}
      {d.destination && <FieldRow label="To" value={d.destination} />}
      {d.transport_date && <FieldRow label="Date" value={fmtDateShort(d.transport_date)} />}
      {d.notes && <FieldRow label="Notes" value={d.notes} />}
    </div>
  );
}

const SERVICE_RENDERERS: Record<string, (d: any) => React.ReactNode> = {
  'Check Vital Signs': renderVitalsService,
  'Vital Signs': renderVitalsService,
  'Prescribe Medications': renderMedicationService,
  'Medication': renderMedicationService,
  'Order Laboratory Tests': renderLabService,
  'Laboratory Tests': renderLabService,
  'Procedure': renderProcedureService,
  'Hospital Admission and Discharge': renderHospitalService,
  'Hospital Admission': renderHospitalService,
  'Medical Transport': renderTransportService,
};

function ServiceRow({ s }: { s: any }) {
  const d = s.data || {};
  const name: string = s.name || '';
  const renderer = SERVICE_RENDERERS[name];
  const skipKeys = new Set(['id', 'status', 'name', 'goal', 'due_date', 'follow_up_date', 'additional_notes']);
  const genericEntries = Object.entries(d).filter(([k, v]) => !skipKeys.has(k) && v != null && v !== '' && !Array.isArray(v));
  const details = renderer ? renderer(d) : genericEntries.length > 0 ? (
    <div className="mt-1 space-y-1">
      {genericEntries.map(([k, v]) => (
        <FieldRow key={k} label={k.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())} value={String(v)} />
      ))}
    </div>
  ) : null;
  return (
    <div className={`rounded-lg p-2.5 text-xs border ${s.status === 'done' ? 'bg-green-50/60 border-green-100' : 'bg-white border-gray-100'}`}>
      <div className="flex items-center gap-2 mb-1">
        {s.status === 'done' ? <CheckCircle className="w-3.5 h-3.5 text-green-500" /> : <XCircle className="w-3.5 h-3.5 text-gray-300" />}
        <span className="font-medium text-gray-800">{name}</span>
        <span className={`ml-auto text-xs px-1.5 py-0.5 rounded-full font-medium ${s.status === 'done' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{s.status}</span>
      </div>
      {s.goal && <p className="text-gray-500 mb-1 ml-5">Purpose: {s.goal}</p>}
      {details && <div className="ml-5 mt-1 border-t border-gray-100 pt-1.5">{details}</div>}
      {s.additional_notes && <p className="text-gray-500 italic ml-5 mt-0.5">{s.additional_notes}</p>}
    </div>
  );
}

// ─── File icon helper ─────────────────────────────────────────────────────────

function FileIcon({ mime }: { mime: string }) {
  if (mime?.startsWith('image/')) return <FileImage className="w-4 h-4 text-blue-500" />;
  if (mime?.startsWith('video/')) return <FileVideo className="w-4 h-4 text-purple-500" />;
  return <File className="w-4 h-4 text-gray-500" />;
}

function fileTypeBadge(mime: string) {
  if (!mime) return 'FILE';
  if (mime.startsWith('image/')) return mime.replace('image/', '').toUpperCase();
  if (mime === 'application/pdf') return 'PDF';
  if (mime.includes('word')) return 'DOC';
  if (mime.includes('sheet') || mime.includes('excel')) return 'XLS';
  const parts = mime.split('/');
  return (parts[1] || parts[0]).toUpperCase().slice(0, 6);
}

// ─── Clinical visit files panel ───────────────────────────────────────────────

interface SignedFile { path: string; name: string; mime: string; signedUrl: string | null; loading: boolean; serviceName: string; }

function ClinicalFilesPanel({ services }: { services: any[] }) {
  const [files, setFiles] = useState<SignedFile[]>([]);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fetched = useRef(false);

  useEffect(() => {
    if (fetched.current) return;
    fetched.current = true;

    // Collect all procedure files across all services
    const raw: { path: string; name: string; mime: string; serviceName: string }[] = [];
    for (const svc of services) {
      const procFiles: any[] = svc?.data?.procedure_files ?? [];
      for (const f of procFiles) {
        if (f?.path) raw.push({ path: f.path, name: f.name || f.path.split('/').pop() || 'File', mime: f.mime || '', serviceName: svc.name || 'Procedure' });
      }
    }
    if (raw.length === 0) return;

    // Initialise with loading state
    setFiles(raw.map(f => ({ ...f, signedUrl: null, loading: true })));

    // Generate fresh signed URLs (1-hour expiry)
    Promise.all(
      raw.map(f =>
        supabase.storage.from('clinical-files').createSignedUrl(f.path, 3600)
          .then(({ data }) => ({ ...f, signedUrl: data?.signedUrl ?? null, loading: false }))
          .catch(() => ({ ...f, signedUrl: null, loading: false }))
      )
    ).then(setFiles);
  }, [services]);

  if (files.length === 0) return null;

  return (
    <div>
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-1.5">
        <Paperclip className="w-3.5 h-3.5" />Attached Files ({files.length})
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {files.map((f, i) => (
          <div key={i} className="flex items-start gap-3 bg-white border border-gray-200 rounded-lg p-3">
            <div className="mt-0.5 flex-shrink-0">
              {f.loading ? <Loader2 className="w-4 h-4 text-gray-400 animate-spin" /> : <FileIcon mime={f.mime} />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate" title={f.name}>{f.name}</p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-gray-100 text-gray-600">{fileTypeBadge(f.mime)}</span>
                <span className="text-xs text-gray-400">{f.serviceName}</span>
              </div>
            </div>
            {!f.loading && f.signedUrl && (
              <div className="flex items-center gap-1 flex-shrink-0">
                {f.mime?.startsWith('image/') && (
                  <button
                    onClick={() => setPreviewUrl(f.signedUrl)}
                    className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 transition-colors"
                    title="Preview"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                )}
                <a
                  href={f.signedUrl}
                  download={f.name}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1.5 rounded-lg text-gray-600 hover:bg-gray-50 transition-colors"
                  title="Download"
                >
                  <Download className="w-3.5 h-3.5" />
                </a>
              </div>
            )}
            {!f.loading && !f.signedUrl && (
              <span className="text-xs text-red-400 flex-shrink-0">Unavailable</span>
            )}
          </div>
        ))}
      </div>

      {/* Image preview lightbox */}
      {previewUrl && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4"
          onClick={() => setPreviewUrl(null)}
        >
          <div className="relative max-w-3xl max-h-full" onClick={e => e.stopPropagation()}>
            <button
              onClick={() => setPreviewUrl(null)}
              className="absolute -top-3 -right-3 z-10 p-1.5 bg-white rounded-full shadow-lg text-gray-700 hover:text-gray-900"
            >
              <X className="w-4 h-4" />
            </button>
            <img src={previewUrl} alt="Preview" className="max-w-full max-h-[80vh] rounded-xl object-contain" />
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Clinical visit card ───────────────────────────────────────────────────────

function ClinicalVisitCard({ visit }: { visit: any }) {
  const [expanded, setExpanded] = useState(false);
  const services: any[] = visit.services || [];
  const doneCount = services.filter(s => s.status === 'done').length;

  // Count all procedure files across services
  const totalFiles = services.reduce((n, s) => n + (s?.data?.procedure_files?.length ?? 0), 0);

  const renderJsonField = (label: string, value: any) => {
    if (!value) return null;
    const display = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
    return (
      <div>
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-0.5">{label}</p>
        <p className="text-sm text-gray-800 whitespace-pre-line">{display}</p>
      </div>
    );
  };

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden">
      <button onClick={() => setExpanded(e => !e)} className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors text-left">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-gray-900">{visit.visit_type}</span>
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
              visit.status === 'completed' ? 'bg-green-100 text-green-700'
              : visit.status === 'active' ? 'bg-blue-100 text-blue-700'
              : 'bg-gray-100 text-gray-500'
            }`}>{visit.status}</span>
            {visit.priority && visit.priority !== 'routine' && (
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                visit.priority === 'urgent' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
              }`}>{visit.priority}</span>
            )}
            {totalFiles > 0 && (
              <span className="flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                <Paperclip className="w-3 h-3" />{totalFiles} file{totalFiles !== 1 ? 's' : ''}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 mt-0.5 text-xs text-gray-500">
            <span>{visit.provider_name || 'Provider'}</span>
            <span>·</span>
            <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{fmtDateShort(visit.created_at)}</span>
            {services.length > 0 && <span>· {doneCount}/{services.length} services done</span>}
          </div>
        </div>
        {expanded ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
      </button>
      {expanded && (
        <div className="border-t border-gray-200 px-4 py-3 bg-gray-50/30 space-y-3">
          {(visit.chief_complaint || visit.diagnosis || visit.treatment_plan || visit.medications_prescribed || visit.lab_tests_ordered || visit.symptoms) && (
            <div className="bg-white rounded-lg border border-gray-200 p-3 space-y-2">
              {visit.chief_complaint && <div><p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-0.5">Chief Complaint</p><p className="text-sm text-gray-800">{visit.chief_complaint}</p></div>}
              {visit.symptoms && renderJsonField('Presenting Symptoms', visit.symptoms)}
              {visit.diagnosis && <div><p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-0.5">Diagnosis</p><p className="text-sm text-gray-800">{visit.diagnosis}</p></div>}
              {visit.treatment_plan && <div><p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-0.5">Treatment Plan</p><p className="text-sm text-gray-800 whitespace-pre-line">{visit.treatment_plan}</p></div>}
              {visit.medications_prescribed && renderJsonField('Medications Prescribed', visit.medications_prescribed)}
              {visit.lab_tests_ordered && renderJsonField('Lab Tests Ordered', visit.lab_tests_ordered)}
            </div>
          )}
          {services.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Service Reports ({services.length})</p>
              <div className="space-y-1.5">{services.map((s, i) => <ServiceRow key={s.id || i} s={s} />)}</div>
            </div>
          )}
          {/* Attached procedure files */}
          {totalFiles > 0 && <ClinicalFilesPanel services={services} />}
          {visit.notes && (
            <div className="bg-white rounded-lg border border-gray-200 p-3">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-0.5">Visit Notes</p>
              <p className="text-sm text-gray-600 italic whitespace-pre-line">{visit.notes}</p>
            </div>
          )}
          {visit.follow_up_date && (
            <p className="text-xs text-teal-600 flex items-center gap-1.5 font-medium"><Calendar className="w-3.5 h-3.5" />Follow-up: {fmtDateShort(visit.follow_up_date)}</p>
          )}
        </div>
      )}
    </div>
  );
}

export default AdminIndigentSupport;
