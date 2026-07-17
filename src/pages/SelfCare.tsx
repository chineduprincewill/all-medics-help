import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import {
  Activity, Heart, Pill, AlertCircle, Target, FileText,
  Syringe, Stethoscope, ClipboardList, TrendingUp, Calendar,
  Plus, ChevronRight, ArrowLeft, Apple, Star, Shield, AlertTriangle
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import VitalSignsTracker from '../components/VitalSignsTracker';
import MedicationManager from '../components/MedicationManager';
import SymptomTracker from '../components/SymptomTracker';
import HealthGoalsTracker from '../components/HealthGoalsTracker';
import CarePlansManager from '../components/CarePlansManager';
import ImmunizationsTracker from '../components/ImmunizationsTracker';
import AllergiesManager from '../components/AllergiesManager';
import LabResultsViewer from '../components/LabResultsViewer';
import HealthNotesManager from '../components/HealthNotesManager';
import InteractiveSelfDiagnosis from '../components/InteractiveSelfDiagnosis';
import PredictiveHealthAnalysis from '../components/PredictiveHealthAnalysis';
import ProviderReviewSystem from '../components/ProviderReviewSystem';
import IndigentSupportSystem from '../components/IndigentSupportSystem';
import RegulatoryComplaintSystem from '../components/RegulatoryComplaintSystem';

interface QuickStats {
  latestVitals: any;
  activeMedications: number;
  activeSymptoms: number;
  activeGoals: number;
  upcomingAppointments: number;
}

interface IndigentStatus {
  isVerified: boolean;
  hasApprovedAssessment: boolean;
  hasSubmittedRequest: boolean;
  requestStatus: string | null;
}

export default function SelfCare() {
  const navigate = useNavigate();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState<QuickStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [disputeProps, setDisputeProps] = useState<{
    referenceId?: string;
    title?: string;
    description?: string;
    transporterName?: string;
    workflowId?: string;
    serviceId?: string;
  }>({});
  const [indigentStatus, setIndigentStatus] = useState<IndigentStatus>({
    isVerified: false,
    hasApprovedAssessment: false,
    hasSubmittedRequest: false,
    requestStatus: null,
  });

  useEffect(() => {
    const state = location.state as {
      openTab?: string;
      disputeReferenceId?: string;
      disputeTitle?: string;
      disputeDescription?: string;
      disputeTransporterName?: string;
      workflowId?: string;
      serviceId?: string;
    };
    if (state?.openTab) {
      setActiveTab(state.openTab);
    }
    if (state?.disputeReferenceId) {
      setDisputeProps({
        referenceId: state.disputeReferenceId,
        title: state.disputeTitle,
        description: state.disputeDescription,
        transporterName: state.disputeTransporterName,
        workflowId: state.workflowId,
        serviceId: state.serviceId,
      });
    }

    // Also read URL search params (from window.location.href navigation in modals)
    const params = new URLSearchParams(location.search);
    const tabParam = params.get('tab');
    const refParam = params.get('ref');
    if (tabParam) setActiveTab(tabParam);
    if (refParam) {
      setDisputeProps({
        referenceId: refParam,
        transporterName: params.get('transporter') || undefined,
        workflowId: params.get('wf') || undefined,
        serviceId: params.get('svc') || undefined,
        title: refParam ? `Dispute – Transport Tracking ID: ${refParam}` : undefined,
        description: refParam ? `I am filing a dispute regarding medical transport service with tracking ID: ${refParam}.` : undefined,
      });
    }
  }, [location]);

  useEffect(() => {
    loadQuickStats();
    loadIndigentStatus();
  }, []);

  const loadIndigentStatus = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('verification_status')
        .eq('id', user.id)
        .maybeSingle();

      const isVerified = profile?.verification_status === 'verified';

      const { data: assessments } = await supabase
        .from('indigent_status_assessments')
        .select('id, status')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      const hasApprovedAssessment = (assessments || []).some(a => a.status === 'approved');

      const { data: requests } = await supabase
        .from('indigent_support_requests')
        .select('id, status')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      const hasSubmittedRequest = (requests || []).length > 0;
      const latestRequest = (requests || [])[0];

      setIndigentStatus({
        isVerified,
        hasApprovedAssessment,
        hasSubmittedRequest,
        requestStatus: latestRequest?.status || null,
      });
    } catch {
      // Non-critical: card just stays hidden
    }
  };

  const loadQuickStats = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const [vitalsData, medsData, symptomsData, goalsData] = await Promise.all([
        supabase
          .from('vital_signs')
          .select('*')
          .eq('user_id', user.id)
          .order('recorded_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase
          .from('medications')
          .select('id')
          .eq('user_id', user.id)
          .eq('is_active', true),
        supabase
          .from('symptoms')
          .select('id')
          .eq('user_id', user.id)
          .eq('is_resolved', false),
        supabase
          .from('health_goals')
          .select('id')
          .eq('user_id', user.id)
          .eq('status', 'in_progress'),
      ]);

      setStats({
        latestVitals: vitalsData.data,
        activeMedications: medsData.data?.length || 0,
        activeSymptoms: symptomsData.data?.length || 0,
        activeGoals: goalsData.data?.length || 0,
        upcomingAppointments: 0,
      });
    } catch (error: any) {
      toast.error('Failed to load stats');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const modules = [
    {
      id: 'vital-signs',
      title: 'Vital Signs',
      description: 'Track blood pressure, heart rate, temperature, and more',
      icon: Activity,
      color: 'bg-red-500',
      stats: stats?.latestVitals ? 'Last recorded: ' + format(new Date(stats.latestVitals.recorded_at), 'MMM d') : 'No data yet',
    },
    {
      id: 'medications',
      title: 'Medications',
      description: 'Manage prescriptions and track medication adherence',
      icon: Pill,
      color: 'bg-blue-500',
      stats: `${stats?.activeMedications || 0} active medications`,
    },
    {
      id: 'symptoms',
      title: 'Symptom Tracker',
      description: 'Log and monitor symptoms over time',
      icon: AlertCircle,
      color: 'bg-orange-500',
      stats: `${stats?.activeSymptoms || 0} active symptoms`,
    },
    {
      id: 'health-goals',
      title: 'Health Goals',
      description: 'Set and track your health and wellness goals',
      icon: Target,
      color: 'bg-green-500',
      stats: `${stats?.activeGoals || 0} goals in progress`,
    },
    {
      id: 'care-plans',
      title: 'Care Plans',
      description: 'View personalized care plans and linked clinical workflows',
      icon: ClipboardList,
      color: 'bg-purple-500',
      stats: 'View your care plans and workflows',
    },
    {
      id: 'immunizations',
      title: 'Immunizations',
      description: 'Track vaccination history and upcoming shots',
      icon: Syringe,
      color: 'bg-teal-500',
      stats: 'View immunization records',
    },
    {
      id: 'allergies',
      title: 'Allergies',
      description: 'Manage your allergy information',
      icon: AlertCircle,
      color: 'bg-red-500',
      stats: 'View allergy list',
    },
    {
      id: 'lab-results',
      title: 'Lab Results',
      description: 'Access your laboratory test results',
      icon: FileText,
      color: 'bg-indigo-500',
      stats: 'View lab results',
    },
    {
      id: 'health-notes',
      title: 'Health Notes',
      description: 'Keep personal health notes and observations',
      icon: FileText,
      color: 'bg-gray-500',
      stats: 'View your notes',
    },
  ];

  if (activeTab === 'vital-signs') {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <button
          onClick={() => setActiveTab('overview')}
          className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-6"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Dashboard
        </button>
        <VitalSignsTracker />
      </div>
    );
  }

  if (activeTab === 'medications') {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <button
          onClick={() => setActiveTab('overview')}
          className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-6"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Dashboard
        </button>
        <MedicationManager />
      </div>
    );
  }

  if (activeTab === 'symptoms') {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <button
          onClick={() => setActiveTab('overview')}
          className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-6"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Dashboard
        </button>
        <SymptomTracker />
      </div>
    );
  }

  if (activeTab === 'health-goals') {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <button
          onClick={() => setActiveTab('overview')}
          className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-6"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Dashboard
        </button>
        <HealthGoalsTracker />
      </div>
    );
  }

  if (activeTab === 'care-plans') {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <button
          onClick={() => setActiveTab('overview')}
          className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-6"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Dashboard
        </button>
        <CarePlansManager />
      </div>
    );
  }

  if (activeTab === 'immunizations') {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <button
          onClick={() => setActiveTab('overview')}
          className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-6"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Dashboard
        </button>
        <ImmunizationsTracker />
      </div>
    );
  }

  if (activeTab === 'allergies') {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <button
          onClick={() => setActiveTab('overview')}
          className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-6"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Dashboard
        </button>
        <AllergiesManager />
      </div>
    );
  }

  if (activeTab === 'lab-results') {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <button
          onClick={() => setActiveTab('overview')}
          className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-6"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Dashboard
        </button>
        <LabResultsViewer />
      </div>
    );
  }

  if (activeTab === 'health-notes') {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <button
          onClick={() => setActiveTab('overview')}
          className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-6"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Dashboard
        </button>
        <HealthNotesManager />
      </div>
    );
  }

  if (activeTab === 'self-diagnosis') {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <button
          onClick={() => setActiveTab('overview')}
          className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-6"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Dashboard
        </button>
        <InteractiveSelfDiagnosis />
      </div>
    );
  }

  if (activeTab === 'predictive-analysis') {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <button
          onClick={() => setActiveTab('overview')}
          className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-6"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Dashboard
        </button>
        <PredictiveHealthAnalysis />
      </div>
    );
  }

  if (activeTab === 'provider-reviews') {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <button
          onClick={() => setActiveTab('overview')}
          className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-6"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Dashboard
        </button>
        <ProviderReviewSystem />
      </div>
    );
  }

  if (activeTab === 'indigent-support') {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <button
          onClick={() => setActiveTab('overview')}
          className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-6"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Dashboard
        </button>
        <IndigentSupportSystem />
      </div>
    );
  }

  if (activeTab === 'regulatory-complaints') {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <button
          onClick={() => setActiveTab('overview')}
          className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-6"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Dashboard
        </button>
        <RegulatoryComplaintSystem
          prefillReferenceId={disputeProps.referenceId}
          prefillTitle={disputeProps.title}
          prefillDescription={disputeProps.description}
          prefillTransporterName={disputeProps.transporterName}
          workflowId={disputeProps.workflowId}
          serviceId={disputeProps.serviceId}
          onDisputeSubmitted={() => setDisputeProps({})}
        />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8 flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Self-Care Dashboard</h1>
          <p className="text-gray-600">
            Manage your health information, track vital signs, medications, and achieve your wellness goals
          </p>
        </div>
      </div>

      {/* Quick Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-2">
            <div className="p-2 bg-red-100 rounded-lg">
              <Heart className="w-6 h-6 text-red-600" />
            </div>
            <TrendingUp className="w-5 h-5 text-green-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-1">Latest Vitals</h3>
          {stats?.latestVitals ? (
            <div className="space-y-1">
              {stats.latestVitals.systolic_bp && (
                <p className="text-sm text-gray-600">
                  BP: {stats.latestVitals.systolic_bp}/{stats.latestVitals.diastolic_bp} mmHg
                </p>
              )}
              {stats.latestVitals.heart_rate && (
                <p className="text-sm text-gray-600">HR: {stats.latestVitals.heart_rate} bpm</p>
              )}
            </div>
          ) : (
            <p className="text-sm text-gray-500">No vitals recorded</p>
          )}
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-2">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Pill className="w-6 h-6 text-blue-600" />
            </div>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-1">Medications</h3>
          <p className="text-3xl font-bold text-blue-600">{stats?.activeMedications || 0}</p>
          <p className="text-sm text-gray-600">Active prescriptions</p>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-2">
            <div className="p-2 bg-orange-100 rounded-lg">
              <AlertCircle className="w-6 h-6 text-orange-600" />
            </div>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-1">Symptoms</h3>
          <p className="text-3xl font-bold text-orange-600">{stats?.activeSymptoms || 0}</p>
          <p className="text-sm text-gray-600">Active symptoms</p>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-2">
            <div className="p-2 bg-green-100 rounded-lg">
              <Target className="w-6 h-6 text-green-600" />
            </div>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-1">Health Goals</h3>
          <p className="text-3xl font-bold text-green-600">{stats?.activeGoals || 0}</p>
          <p className="text-sm text-gray-600">Goals in progress</p>
        </div>
      </div>

      {/* Self-Care Modules */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Health Management</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {modules.map((module) => {
            const Icon = module.icon;
            return (
              <button
                key={module.id}
                onClick={() => setActiveTab(module.id)}
                className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow text-left group"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className={`p-3 ${module.color} rounded-lg`}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-gray-600 transition-colors" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">{module.title}</h3>
                <p className="text-sm text-gray-600 mb-3">{module.description}</p>
                <p className="text-xs text-gray-500">{module.stats}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Health Insights and Resources */}
      <div className="mt-8 bg-gray-50 rounded-lg p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Health Insights &amp; Resources</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <button
            onClick={() => setActiveTab('self-diagnosis')}
            className="bg-white rounded-lg p-4 hover:shadow-md transition-shadow text-left group"
          >
            <Stethoscope className="w-8 h-8 text-blue-600 mb-2" />
            <h3 className="font-semibold mb-1 group-hover:text-blue-600">First Aid Guide</h3>
            <p className="text-sm text-gray-600">Self-diagnosis guide for common conditions</p>
          </button>
          <button
            onClick={() => navigate('/food-monitoring')}
            className="bg-white rounded-lg p-4 hover:shadow-md transition-shadow text-left group"
          >
            <Apple className="w-8 h-8 text-green-600 mb-2" />
            <h3 className="font-semibold mb-1 group-hover:text-green-600">Nutrition Monitoring</h3>
            <p className="text-sm text-gray-600">Track food intake and analyze nutritional content</p>
          </button>
          <button
            onClick={() => setActiveTab('predictive-analysis')}
            className="bg-white rounded-lg p-4 hover:shadow-md transition-shadow text-left group"
          >
            <TrendingUp className="w-8 h-8 text-purple-600 mb-2" />
            <h3 className="font-semibold mb-1 group-hover:text-purple-600">Predictive Health Analysis</h3>
            <p className="text-sm text-gray-600">AI-powered health predictions based on your data</p>
          </button>
          <button
            onClick={() => setActiveTab('provider-reviews')}
            className="bg-white rounded-lg p-4 hover:shadow-md transition-shadow text-left group"
          >
            <Star className="w-8 h-8 text-orange-600 mb-2" />
            <h3 className="font-semibold mb-1 group-hover:text-orange-600">Provider Reviews</h3>
            <p className="text-sm text-gray-600">Read and write reviews for healthcare providers</p>
          </button>
          {!indigentStatus.isVerified ? (
            <div className="bg-white rounded-lg p-4 opacity-60 cursor-not-allowed">
              <Shield className="w-8 h-8 text-gray-400 mb-2" />
              <h3 className="font-semibold mb-1 text-gray-500">Financial Support</h3>
              <p className="text-sm text-gray-400">Verify your account to access indigent support</p>
            </div>
          ) : (
            <button
              onClick={() => setActiveTab('indigent-support')}
              className="bg-white rounded-lg p-4 hover:shadow-md transition-shadow text-left group"
            >
              <Shield className="w-8 h-8 text-teal-600 mb-2" />
              <h3 className="font-semibold mb-1 group-hover:text-teal-600">Financial Support</h3>
              <p className="text-sm text-gray-600">Apply for indigent status and healthcare assistance</p>
            </button>
          )}
          <button
            onClick={() => setActiveTab('regulatory-complaints')}
            className="bg-white rounded-lg p-4 hover:shadow-md transition-shadow text-left group"
          >
            <AlertTriangle className="w-8 h-8 text-red-600 mb-2" />
            <h3 className="font-semibold mb-1 group-hover:text-red-600">Report to Regulators</h3>
            <p className="text-sm text-gray-600">File complaints about malpractice or unsafe practices</p>
          </button>
        </div>
      </div>
    </div>
  );
}
