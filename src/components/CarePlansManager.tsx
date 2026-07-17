import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import {
  ClipboardList, Calendar, CheckCircle, Activity, ChevronDown, ChevronUp,
  Clock, User, AlertCircle, FileText,
} from 'lucide-react';
import { toast } from 'sonner';
import { format, parseISO } from 'date-fns';

interface LabTestRequest {
  id: string;
  category: string;
  name: string;
  status: 'pending' | 'resulted' | 'cancelled';
  result_value?: string;
  reference_range?: string;
  result_notes?: string;
}

interface PrescriptionItem {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  route: string;
  status: 'pending' | 'collected' | 'cancelled';
  prescribed_by?: string;
  start_date?: string;
  end_date?: string;
  notes?: string;
  refills_remaining?: number;
}

interface ServiceData {
  bp?: string; pulse?: string; temp?: string; spo2?: string; weight?: string; height?: string;
  chief_complaint?: string; symptoms?: string; diagnosis?: string;
  lab_tests?: string; lab_requests?: LabTestRequest[]; lab_notes?: string;
  medications?: string;
  prescription_items?: PrescriptionItem[]; prescription_notes?: string;
  procedure_name?: string; notes?: string;
  // Medical Transport
  mt_status?: string; mt_tracking_id?: string; mt_priority?: string;
  mt_transporter_name?: string; mt_transporter_phone?: string;
  mt_vehicle_info?: string; mt_departure_point?: string;
  mt_departure_date?: string; mt_departure_time?: string;
  mt_destination_name?: string; mt_destination_type?: string;
  mt_duration_end_date?: string; mt_duration_end_time?: string;
  mt_receiver_name?: string; mt_receiver_phone?: string;
  mt_what_transported?: string; mt_item_name?: string; mt_item_quantity?: string;
  mt_arrival_date?: string; mt_arrival_time?: string; mt_arrival_condition?: string;
}

interface WorkflowService {
  id: string;
  name: string;
  status: 'pending' | 'done';
  depends_on: string[];
  data: ServiceData;
  goal?: string;
  due_date?: string;
  follow_up_date?: string;
  additional_notes?: string;
  care_plan_status?: 'not_started' | 'in_progress' | 'completed' | 'cancelled';
}

interface ClinicalWorkflow {
  id: string;
  visit_type: string;
  status: string;
  priority: string;
  chief_complaint: string;
  vital_signs: Record<string, string>;
  symptoms: string;
  diagnosis: string;
  treatment_plan: string;
  medications_prescribed: string;
  lab_tests_ordered: string;
  follow_up_date: string | null;
  notes: string | null;
  services: WorkflowService[];
  created_at: string;
  updated_at: string;
  profiles: { full_name: string } | null;
}

const PRIORITY_COLORS: Record<string, string> = {
  high: 'text-red-600 bg-red-50 border-red-200',
  medium: 'text-yellow-700 bg-yellow-50 border-yellow-200',
  low: 'text-green-700 bg-green-50 border-green-200',
};

const STATUS_COLORS: Record<string, string> = {
  active: 'text-blue-700 bg-blue-50 border-blue-200',
  pending: 'text-yellow-700 bg-yellow-50 border-yellow-200',
  completed: 'text-green-700 bg-green-50 border-green-200',
  cancelled: 'text-gray-600 bg-gray-50 border-gray-200',
};

const CP_STATUS_COLORS: Record<string, string> = {
  not_started: 'text-gray-600 bg-gray-100',
  in_progress: 'text-blue-700 bg-blue-100',
  completed: 'text-green-700 bg-green-100',
  cancelled: 'text-red-600 bg-red-100',
};

const CP_STATUS_LABELS: Record<string, string> = {
  not_started: 'Not Started',
  in_progress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

function fmt(dateStr: string) {
  try { return format(parseISO(dateStr), 'MMM d, yyyy'); } catch { return dateStr; }
}

export default function CarePlansManager() {
  const [workflows, setWorkflows] = useState<ClinicalWorkflow[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'active' | 'completed'>('active');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showCancelledMap, setShowCancelledMap] = useState<Record<string, boolean>>({});

  useEffect(() => { loadWorkflows(); }, []);

  // Real-time subscription so updates from the provider (or auto-transitions)
  // are reflected immediately without a manual refresh.
  const userIdRef = useRef<string | null>(null);
  useEffect(() => {
    let channel: ReturnType<typeof supabase.channel>;
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) return;
      userIdRef.current = user.id;
      channel = supabase
        .channel('care-plans-realtime')
        .on('postgres_changes', {
          event: 'UPDATE',
          schema: 'public',
          table: 'clinical_workflows',
          filter: `patient_id=eq.${user.id}`,
        }, (payload) => {
          const updated = payload.new as ClinicalWorkflow;
          setWorkflows(prev =>
            prev.map(w => w.id === updated.id ? { ...w, ...updated } : w)
          );
        })
        .subscribe();
    });
    return () => { if (channel) supabase.removeChannel(channel); };
  }, []);

  const loadWorkflows = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data, error } = await supabase
        .from('clinical_workflows')
        .select('*, profiles:provider_id(full_name)')
        .eq('patient_id', user.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      setWorkflows((data || []) as ClinicalWorkflow[]);
    } catch {
      toast.error('Failed to load care plans');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  const active = workflows.filter(w => w.status !== 'completed');
  const completed = workflows.filter(w => w.status === 'completed');
  const displayed = activeTab === 'active' ? active : completed;

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="p-3 bg-blue-100 rounded-lg">
          <ClipboardList className="w-8 h-8 text-blue-600" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Care Plans</h2>
          <p className="text-gray-600">View your personalized care plans and clinical workflows</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-3 mb-6">
        <button onClick={() => setActiveTab('active')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${activeTab === 'active' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
          Active Plans ({active.length})
        </button>
        <button onClick={() => setActiveTab('completed')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${activeTab === 'completed' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
          Completed ({completed.length})
        </button>
      </div>

      {/* Empty state */}
      {displayed.length === 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          {activeTab === 'active'
            ? <Activity className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            : <CheckCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />}
          <h3 className="text-xl font-semibold text-gray-900 mb-2">
            {activeTab === 'active' ? 'No Active Care Plans' : 'No Completed Care Plans'}
          </h3>
          <p className="text-gray-500 text-sm">
            {activeTab === 'active'
              ? 'Care plans will be created by your healthcare provider based on your clinical visits'
              : 'Completed care plans will appear here'}
          </p>
        </div>
      )}

      <div className="space-y-4">
        {displayed.map(workflow => {
          const services = workflow.services || [];
          const activeServices = services.filter(s => s.care_plan_status !== 'cancelled');
          const cancelledServices = services.filter(s => s.care_plan_status === 'cancelled');
          const doneCount = activeServices.filter(s => s.status === 'done').length;
          const pct = activeServices.length ? Math.round((doneCount / activeServices.length) * 100) : 0;
          const isExpanded = expandedId === workflow.id;
          const showCancelledHere = showCancelledMap[workflow.id] ?? false;

          return (
            <div key={workflow.id} className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
              {/* Card header */}
              <div className="p-5">
                {/* Title row */}
                <div className="flex items-start gap-3 mb-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h3 className="text-lg font-semibold text-gray-900">{workflow.visit_type}</h3>
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${STATUS_COLORS[workflow.status] ?? STATUS_COLORS.active}`}>
                        {workflow.status}
                      </span>
                      {workflow.priority && (
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${PRIORITY_COLORS[workflow.priority] ?? PRIORITY_COLORS.low}`}>
                          {workflow.priority.toUpperCase()} PRIORITY
                        </span>
                      )}
                    </div>

                    {/* Meta row */}
                    <div className="flex items-center gap-4 text-xs text-gray-500 flex-wrap">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {fmt(workflow.created_at)}
                      </span>
                      {workflow.profiles?.full_name && (
                        <span className="flex items-center gap-1">
                          <User className="w-3.5 h-3.5" />
                          {workflow.profiles.full_name}
                        </span>
                      )}
                      {workflow.follow_up_date && (
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          Follow-up: {fmt(workflow.follow_up_date)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Chief Complaint */}
                {workflow.chief_complaint && (
                  <div className="mb-3 bg-blue-50 border border-blue-100 rounded-lg px-4 py-2.5">
                    <p className="text-xs font-semibold text-blue-600 uppercase tracking-wide mb-0.5">Chief Complaint</p>
                    <p className="text-sm text-blue-900">{workflow.chief_complaint}</p>
                  </div>
                )}

                {/* Diagnosis */}
                {workflow.diagnosis && (
                  <div className="mb-3 bg-amber-50 border border-amber-100 rounded-lg px-4 py-2.5">
                    <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide mb-0.5">Diagnosis</p>
                    <p className="text-sm text-amber-900">{workflow.diagnosis}</p>
                  </div>
                )}

                {/* Notes */}
                {workflow.notes && (
                  <p className="text-sm text-gray-600 mb-3">
                    <span className="font-medium text-gray-700">Provider Notes:</span> {workflow.notes}
                  </p>
                )}

                {/* Progress bar */}
                {services.length > 0 && (
                  <div className="mb-3">
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="text-xs text-gray-500 font-medium">Care Plan Progress</span>
                      <span className="text-xs text-gray-500">{doneCount}/{services.length} services done</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${pct === 100 ? 'bg-green-500' : 'bg-blue-500'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Expand toggle */}
                {services.length > 0 && (
                  <button
                    onClick={() => setExpandedId(isExpanded ? null : workflow.id)}
                    className="flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-700 font-medium mt-1"
                  >
                    <Activity className="w-4 h-4" />
                    {isExpanded ? 'Hide' : 'View'} Services ({activeServices.length}{cancelledServices.length > 0 ? ` + ${cancelledServices.length} cancelled` : ''})
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                )}
              </div>

              {/* Expanded services list */}
              {isExpanded && (
                <div className="border-t border-gray-100 px-5 py-4 space-y-3 bg-gray-50/50">
                  {activeServices.map((svc, idx) => {
                    const isDone = svc.status === 'done';
                    const hasVitals = isDone && svc.data && (svc.data.bp || svc.data.pulse || svc.data.temp || svc.data.spo2 || svc.data.weight || svc.data.height);
                    const labReqs = svc.data?.lab_requests?.filter(r => r.status !== 'cancelled') ?? [];
                    const hasLabResults = labReqs.length > 0 || !!svc.data?.lab_notes;
                    const rxItems = svc.data?.prescription_items?.filter(i => i.status !== 'cancelled') ?? [];
                    const hasRx = rxItems.length > 0 || !!svc.data?.prescription_notes;
                    const hasClinical = isDone && svc.data && (svc.data.diagnosis || svc.data.medications || svc.data.lab_tests || svc.data.notes || svc.data.symptoms || svc.data.chief_complaint);

                    // Compute dynamically so stale stored values never mislead
                    const cpStatus: WorkflowService['care_plan_status'] = isDone ? 'completed' : (() => {
                      if (svc.name === 'Prescribe Medications' && rxItems.length > 0) {
                        const col = rxItems.filter(i => i.status === 'collected');
                        return col.length === rxItems.length ? 'completed' : col.length > 0 ? 'in_progress' : 'not_started';
                      }
                      if (svc.name === 'Order Laboratory Tests' && labReqs.length > 0) {
                        const res = labReqs.filter(r => r.status === 'resulted');
                        return res.length === labReqs.length ? 'completed' : res.length > 0 ? 'in_progress' : 'not_started';
                      }
                      if (svc.name === 'Medical Transport') {
                        const mtStatus = svc.data?.mt_status;
                        const coreSet = !!(svc.data?.mt_priority || svc.data?.mt_transporter_name || svc.data?.mt_departure_point || svc.data?.mt_destination_name);
                        if (mtStatus === 'Arrived/Delivered') return 'completed';
                        if (mtStatus === 'Cancelled') return 'cancelled';
                        if (mtStatus === 'In-progress' || mtStatus === 'Pending Confirmation' || mtStatus === 'Disputed') return 'in_progress';
                        if (coreSet) return 'in_progress';
                        return 'not_started';
                      }
                      return svc.care_plan_status ?? 'not_started';
                    })();

                    return (
                      <div key={svc.id} className={`rounded-xl border bg-white p-4 ${isDone ? 'border-green-200' : 'border-gray-200'}`}>
                        {/* Service header */}
                        <div className="flex items-center gap-3 mb-2">
                          <span className={`w-6 h-6 rounded-full text-xs font-semibold flex items-center justify-center flex-shrink-0 ${isDone ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-600'}`}>
                            {isDone ? <CheckCircle className="w-3.5 h-3.5" /> : idx + 1}
                          </span>
                          <span className={`flex-1 text-sm font-semibold ${isDone ? 'text-gray-500' : 'text-gray-900'}`}>{svc.name}</span>
                          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${CP_STATUS_COLORS[cpStatus]}`}>
                            {svc.name === 'Hospital Admission and Discharge' && svc.data?.admission_status === 'admitted' && cpStatus === 'in_progress'
                              ? 'Admitted'
                              : svc.name === 'Hospital Admission and Discharge' && svc.data?.admission_status === 'discharged'
                              ? 'Admitted / Discharged'
                              : CP_STATUS_LABELS[cpStatus]}
                          </span>
                        </div>

                        {/* Care plan detail fields */}
                        <div className="ml-9 space-y-1.5">
                          {svc.goal && (
                            <p className="text-xs text-gray-600">
                              <span className="font-semibold text-gray-700">Purpose:</span> {svc.goal}
                            </p>
                          )}

                          <div className="flex flex-wrap gap-x-5 gap-y-1">
                            {svc.due_date && (
                              <p className="text-xs text-gray-600 flex items-center gap-1">
                                <Calendar className="w-3 h-3 text-gray-400" />
                                <span className="font-semibold text-gray-700">Due:</span> {fmt(svc.due_date)}
                              </p>
                            )}
                            {svc.follow_up_date && (
                              <p className="text-xs text-gray-600 flex items-center gap-1">
                                <Clock className="w-3 h-3 text-gray-400" />
                                <span className="font-semibold text-gray-700">Follow-up:</span> {fmt(svc.follow_up_date)}
                              </p>
                            )}
                          </div>

                          {svc.additional_notes && (
                            <p className="text-xs text-gray-600">
                              <span className="font-semibold text-gray-700">Notes:</span> {svc.additional_notes}
                            </p>
                          )}

                          {/* Vitals data (when completed) */}
                          {hasVitals && (
                            <div className="mt-2 pt-2 border-t border-gray-100 grid grid-cols-3 gap-x-4 gap-y-1">
                              {svc.data.bp && <p className="text-xs text-gray-600"><span className="font-medium">BP:</span> {svc.data.bp}</p>}
                              {svc.data.pulse && <p className="text-xs text-gray-600"><span className="font-medium">Pulse:</span> {svc.data.pulse} bpm</p>}
                              {svc.data.temp && <p className="text-xs text-gray-600"><span className="font-medium">Temp:</span> {svc.data.temp}°C</p>}
                              {svc.data.spo2 && <p className="text-xs text-gray-600"><span className="font-medium">SpO2:</span> {svc.data.spo2}%</p>}
                              {svc.data.weight && <p className="text-xs text-gray-600"><span className="font-medium">Weight:</span> {svc.data.weight} kg</p>}
                              {svc.data.height && <p className="text-xs text-gray-600"><span className="font-medium">Height:</span> {svc.data.height} cm</p>}
                            </div>
                          )}

                          {/* Clinical data (when completed) */}
                          {hasClinical && (
                            <div className="mt-2 pt-2 border-t border-gray-100 space-y-1">
                              {svc.data.chief_complaint && <p className="text-xs text-gray-600"><span className="font-medium">Chief Complaint:</span> {svc.data.chief_complaint}</p>}
                              {svc.data.symptoms && <p className="text-xs text-gray-600"><span className="font-medium">Symptoms:</span> {svc.data.symptoms}</p>}
                              {svc.data.diagnosis && <p className="text-xs text-gray-600"><span className="font-medium">Diagnosis:</span> {svc.data.diagnosis}</p>}
                              {svc.data.medications && <p className="text-xs text-gray-600"><span className="font-medium">Medications:</span> {svc.data.medications}</p>}
                              {svc.data.lab_tests && <p className="text-xs text-gray-600"><span className="font-medium">Lab Tests:</span> {svc.data.lab_tests}</p>}
                              {svc.data.notes && <p className="text-xs text-gray-600"><span className="font-medium">Notes:</span> {svc.data.notes}</p>}
                            </div>
                          )}

                          {/* Structured lab results */}
                          {hasLabResults && (
                            <div className="mt-2 pt-2 border-t border-gray-100 space-y-1.5">
                              {svc.data.lab_notes && (
                                <p className="text-xs text-gray-600"><span className="font-medium">Lab Notes:</span> {svc.data.lab_notes}</p>
                              )}
                              {labReqs.length > 0 && (
                                <div className="space-y-1">
                                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Test Results</p>
                                  {labReqs.map(req => (
                                    <div key={req.id} className={`rounded-lg px-3 py-1.5 border text-xs ${req.status === 'resulted' ? 'border-green-200 bg-green-50' : 'border-yellow-200 bg-yellow-50/50'}`}>
                                      <div className="flex items-center gap-2">
                                        <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${req.status === 'resulted' ? 'bg-green-500' : 'bg-yellow-400'}`} />
                                        <span className="font-medium text-gray-800">{req.name}</span>
                                        <span className="text-gray-400">({req.category})</span>
                                        {req.result_value && <span className="ml-auto font-semibold text-green-700">{req.result_value}</span>}
                                        {!req.result_value && <span className="ml-auto text-yellow-600">Pending</span>}
                                      </div>
                                      {req.reference_range && <p className="text-gray-500 ml-3.5">Ref: {req.reference_range}</p>}
                                      {req.result_notes && <p className="text-gray-500 ml-3.5 italic">{req.result_notes}</p>}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}

                          {/* Structured prescription items */}
                          {hasRx && (
                            <div className="mt-2 pt-2 border-t border-gray-100 space-y-1.5">
                              {svc.data.prescription_notes && (
                                <p className="text-xs text-gray-600"><span className="font-medium">Notes:</span> {svc.data.prescription_notes}</p>
                              )}
                              {rxItems.length > 0 && (
                                <div className="space-y-1">
                                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Prescribed Medications</p>
                                  {rxItems.map(item => (
                                    <div key={item.id} className={`rounded-lg px-3 py-1.5 border text-xs ${item.status === 'collected' ? 'border-green-200 bg-green-50' : 'border-amber-200 bg-amber-50/40'}`}>
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${item.status === 'collected' ? 'bg-green-500' : 'bg-amber-400'}`} />
                                        <span className="font-medium text-gray-800">{item.name}</span>
                                        <span className="text-gray-500">{item.dosage}</span>
                                        <span className="text-gray-400">{item.frequency.replace(/_/g, ' ')}</span>
                                        <span className="text-gray-400">via {item.route}</span>
                                        <span className={`ml-auto font-semibold ${item.status === 'collected' ? 'text-green-700' : 'text-amber-600'}`}>
                                          {item.status === 'collected' ? 'Dispensed' : 'Pending'}
                                        </span>
                                      </div>
                                      {item.prescribed_by && (
                                        <p className="text-gray-500 mt-0.5 ml-3.5">By: {item.prescribed_by}</p>
                                      )}
                                      {(item.start_date || item.end_date) && (
                                        <p className="text-gray-500 mt-0.5 ml-3.5">
                                          {item.start_date && `Started: ${new Date(item.start_date).toLocaleDateString()}`}
                                          {item.start_date && item.end_date ? ' · ' : ''}
                                          {item.end_date && `Ends: ${new Date(item.end_date).toLocaleDateString()}`}
                                        </p>
                                      )}
                                      {item.notes && (
                                        <p className="text-gray-500 mt-0.5 ml-3.5 italic">{item.notes}</p>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}

                          {/* Medical Transport details */}
                          {svc.name === 'Medical Transport' && (() => {                            const d = svc.data ?? {};
                            const coreSet = !!(d.mt_priority || d.mt_transporter_name || d.mt_departure_point || d.mt_destination_name);
                            const mtStatus = (!coreSet && (!d.mt_status || d.mt_status === 'In-progress')) ? 'Not Started' : (d.mt_status ?? 'Not Started');
                            const hasMtData = coreSet || !!d.mt_tracking_id || !!d.mt_what_transported || !!d.mt_arrival_condition;
                            if (!hasMtData) return null;
                            const mtStatusColor: Record<string, string> = {
                              'Not Started': 'bg-gray-100 text-gray-500',
                              'In-progress': 'bg-blue-100 text-blue-700',
                              'Cancelled': 'bg-gray-200 text-gray-500',
                              'Pending Confirmation': 'bg-amber-100 text-amber-700',
                              'Arrived/Delivered': 'bg-green-100 text-green-700',
                              'Disputed': 'bg-red-100 text-red-700',
                            };
                            return (
                              <div className="mt-2 pt-2 border-t border-gray-100 space-y-1.5">
                                <div className="flex items-center gap-2 flex-wrap mb-1">
                                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Transport Details</p>
                                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${mtStatusColor[mtStatus] ?? 'bg-gray-100 text-gray-500'}`}>{mtStatus}</span>
                                  {d.mt_tracking_id && <span className="text-xs text-gray-400 font-mono ml-auto">ID: {d.mt_tracking_id}</span>}
                                </div>
                                <div className="rounded-lg border border-gray-200 bg-gray-50/60 px-3 py-2 space-y-1 text-xs">
                                  {d.mt_priority && <p><span className={`font-semibold px-1.5 py-0.5 rounded ${d.mt_priority === 'Emergency' ? 'bg-red-100 text-red-700' : 'bg-blue-50 text-blue-700'}`}>{d.mt_priority}</span></p>}
                                  {d.mt_transporter_name && <p className="text-gray-700"><span className="font-medium text-gray-500">Transporter:</span> {d.mt_transporter_name}{d.mt_transporter_phone ? ` · ${d.mt_transporter_phone}` : ''}</p>}
                                  {d.mt_vehicle_info && <p className="text-gray-700"><span className="font-medium text-gray-500">Vehicle:</span> {d.mt_vehicle_info}</p>}
                                  {d.mt_departure_point && <p className="text-gray-700"><span className="font-medium text-gray-500">From:</span> {d.mt_departure_point}{d.mt_departure_date ? ` · ${new Date(d.mt_departure_date).toLocaleDateString()}` : ''}{d.mt_departure_time ? ` at ${d.mt_departure_time}` : ''}</p>}
                                  {d.mt_destination_name && <p className="text-gray-700"><span className="font-medium text-gray-500">To:</span> {d.mt_destination_name}{d.mt_destination_type ? ` (${d.mt_destination_type})` : ''}{d.mt_duration_end_date ? ` · Expected ${new Date(d.mt_duration_end_date).toLocaleDateString()}` : ''}</p>}
                                  {d.mt_what_transported && <p className="text-gray-700"><span className="font-medium text-gray-500">Transporting:</span> {d.mt_what_transported}{d.mt_item_name ? ` — ${d.mt_item_name}` : ''}</p>}
                                  {d.mt_receiver_name && <p className="text-gray-700"><span className="font-medium text-gray-500">Receiver:</span> {d.mt_receiver_name}</p>}
                                  {d.mt_arrival_condition && <p className={`font-medium ${d.mt_arrival_condition === 'Satisfactory/Accepted' ? 'text-green-700' : 'text-red-600'}`}>Arrived: {d.mt_arrival_condition}{d.mt_arrival_date ? ` on ${new Date(d.mt_arrival_date).toLocaleDateString()}` : ''}</p>}
                                  {d.notes && <p className="text-gray-500 italic border-t border-gray-100 pt-1 mt-1">{d.notes}</p>}
                                </div>
                              </div>
                            );
                          })()}

                          {/* Hospital Admission & Discharge details */}
                          {svc.name === 'Hospital Admission and Discharge' && (() => {
                            const d = svc.data ?? {};
                            const admStatus = d.admission_status;
                            if (!admStatus && !d.admission_notes && !d.admission_date) return null;
                            const fmtDate = (iso?: string) => iso ? new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
                            return (
                              <div className="mt-2 pt-2 border-t border-gray-100 space-y-2">
                                {(d.admission_date || d.admission_notes) && (
                                  <div className="rounded-lg border border-blue-200 bg-blue-50/40 px-3 py-2.5 space-y-1 text-xs">
                                    <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide">Admission</p>
                                    {d.admission_date && (
                                      <p className="text-gray-700"><span className="font-medium text-gray-500">Date Admitted:</span> {fmtDate(d.admission_date)}</p>
                                    )}
                                    {d.admission_notes && (
                                      <p className="text-gray-700 whitespace-pre-wrap"><span className="font-medium text-gray-500">Notes:</span> {d.admission_notes}</p>
                                    )}
                                  </div>
                                )}
                                {admStatus === 'discharged' && (d.discharge_date || d.discharge_notes) && (
                                  <div className="rounded-lg border border-green-200 bg-green-50/40 px-3 py-2.5 space-y-1 text-xs">
                                    <p className="text-xs font-semibold text-green-700 uppercase tracking-wide">Discharge</p>
                                    {d.discharge_date && (
                                      <p className="text-gray-700"><span className="font-medium text-gray-500">Date Discharged:</span> {fmtDate(d.discharge_date)}</p>
                                    )}
                                    {d.discharge_notes && (
                                      <p className="text-gray-700 whitespace-pre-wrap"><span className="font-medium text-gray-500">Notes:</span> {d.discharge_notes}</p>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })()}

                          {/* Pending with no care plan info yet */}
                          {!isDone && !svc.goal && !svc.due_date && !svc.follow_up_date && !svc.additional_notes && svc.name !== 'Hospital Admission and Discharge' && svc.name !== 'Procedure' && (
                            <p className="text-xs text-gray-400 italic">Service details to be filled by your provider</p>
                          )}

                          {/* Procedure report details */}
                          {svc.name === 'Procedure' && (svc.data?.procedure_name || svc.data?.notes || (svc.data?.procedure_files ?? []).length > 0) && (
                            <div className="mt-2 pt-2 border-t border-gray-100 space-y-2">
                              {svc.data.procedure_name && (
                                <p className="text-xs text-gray-700"><span className="font-medium text-gray-500">Procedure:</span> {svc.data.procedure_name}</p>
                              )}
                              {svc.data.notes && (
                                <p className="text-xs text-gray-700 whitespace-pre-wrap"><span className="font-medium text-gray-500">Notes:</span> {svc.data.notes}</p>
                              )}
                              {(svc.data.procedure_files ?? []).length > 0 && (
                                <div className="space-y-1.5">
                                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Attachments</p>
                                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                    {(svc.data.procedure_files as { path: string; name: string; mime: string; url: string }[]).map(f => (
                                      <div key={f.path} className="rounded-lg border border-gray-200 overflow-hidden bg-gray-50">
                                        {f.mime.startsWith('image/') ? (
                                          <a href={f.url} target="_blank" rel="noopener noreferrer">
                                            <img src={f.url} alt={f.name} className="w-full h-20 object-cover hover:opacity-90 transition-opacity" />
                                          </a>
                                        ) : (
                                          <a href={f.url} target="_blank" rel="noopener noreferrer"
                                            className="flex flex-col items-center justify-center h-20 gap-1 hover:bg-gray-100 transition-colors">
                                            <FileText className="w-7 h-7 text-red-500" />
                                            <span className="text-xs text-gray-500 px-2 truncate w-full text-center">{f.name}</span>
                                          </a>
                                        )}
                                        <p className="text-xs text-gray-500 truncate px-2 py-1 border-t border-gray-200 bg-white">{f.name}</p>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {/* Cancelled services — collapsed summary */}
                  {cancelledServices.length > 0 && (
                    <div className="border border-dashed border-red-200 rounded-xl overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setShowCancelledMap(m => ({ ...m, [workflow.id]: !m[workflow.id] }))}
                        className="w-full flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-red-500 hover:bg-red-50/50 transition-colors"
                      >
                        <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                        <span className="flex-1 text-left">{cancelledServices.length} cancelled service{cancelledServices.length !== 1 ? 's' : ''}</span>
                        {showCancelledHere ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                      {showCancelledHere && (
                        <div className="border-t border-dashed border-red-200 divide-y divide-red-100">
                          {cancelledServices.map(svc => (
                            <div key={svc.id} className="flex items-center gap-3 px-4 py-2.5 bg-red-50/30">
                              <AlertCircle className="w-3.5 h-3.5 text-red-400 flex-shrink-0" />
                              <div className="flex-1 min-w-0">
                                <span className="text-sm text-gray-500 line-through">{svc.name}</span>
                                {svc.goal && <span className="text-xs text-gray-400 ml-2">— {svc.goal}</span>}
                              </div>
                              <span className="text-xs font-medium text-red-500 bg-red-100 px-2 py-0.5 rounded-full whitespace-nowrap">Not available</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
