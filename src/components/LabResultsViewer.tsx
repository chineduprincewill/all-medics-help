import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { FileText, Calendar, FlaskConical, Clock, ChevronDown } from 'lucide-react';
import { toast } from 'sonner';
import { format, parseISO } from 'date-fns';

// ─── Legacy lab_results table row ─────────────────────────────────────────────

interface LegacyLabResult {
  id: string;
  test_name: string;
  test_date: string;
  result_value?: number;
  result_text?: string;
  result_unit?: string;
  reference_range?: string;
  status?: string;
  ordered_by?: string;
  lab_name?: string;
  notes?: string;
  created_at: string;
}

// ─── Structured lab request from clinical_workflows ───────────────────────────

interface LabTestRequest {
  id: string;
  category: string;
  name: string;
  status: 'pending' | 'resulted' | 'cancelled';
  result_value?: string;
  reference_range?: string;
  result_notes?: string;
}

interface WorkflowLabGroup {
  workflowId: string;
  visitDate: string;
  visitType: string;
  providerName: string;
  labNotes?: string;
  requests: LabTestRequest[];
}

// ─── Combined unified row ─────────────────────────────────────────────────────

type LabSource = { kind: 'legacy'; result: LegacyLabResult } | { kind: 'workflow'; group: WorkflowLabGroup };

export default function LabResultsViewer() {
  const [legacy, setLegacy] = useState<LegacyLabResult[]>([]);
  const [groups, setGroups] = useState<WorkflowLabGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null);

  useEffect(() => { load(); }, []);

  const load = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const [legacyRes, workflowRes] = await Promise.all([
        supabase.from('lab_results').select('*').eq('user_id', user.id).order('test_date', { ascending: false }),
        supabase
          .from('clinical_workflows')
          .select('id, created_at, visit_type, services, profiles:provider_id(full_name, first_name, last_name)')
          .eq('patient_id', user.id)
          .order('created_at', { ascending: false }),
      ]);

      if (legacyRes.error) throw legacyRes.error;
      if (workflowRes.error) throw workflowRes.error;
      setLegacy(legacyRes.data ?? []);

      const built: WorkflowLabGroup[] = [];
      for (const wf of (workflowRes.data ?? [])) {
        const services: any[] = wf.services ?? [];
        const p = wf.profiles as any;
        const providerName = p?.full_name || [p?.first_name, p?.last_name].filter(Boolean).join(' ') || 'Healthcare Provider';
        for (const svc of services) {
          if (svc.name !== 'Order Laboratory Tests') continue;
          const requests: LabTestRequest[] = (svc.data?.lab_requests ?? []).filter((r: LabTestRequest) => r.status !== 'cancelled');
          if (requests.length === 0 && !svc.data?.lab_notes) continue;
          built.push({
            workflowId: `${wf.id}-${svc.id}`,
            visitDate: wf.created_at,
            visitType: wf.visit_type,
            providerName,
            labNotes: svc.data?.lab_notes,
            requests,
          });
        }
      }
      setGroups(built);
    } catch (err: any) {
      toast.error('Failed to load lab results');
    } finally {
      setLoading(false);
    }
  };

  const isEmpty = legacy.length === 0 && groups.length === 0;

  const statusColor = (s?: string) => {
    switch (s) {
      case 'normal': return 'bg-green-100 text-green-700 border-green-200';
      case 'abnormal': return 'bg-orange-100 text-orange-700 border-orange-200';
      case 'critical': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-gray-100 text-gray-600 border-gray-200';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-6 flex items-center gap-3">
        <div className="p-3 bg-blue-100 rounded-xl">
          <FileText className="w-7 h-7 text-blue-600" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Lab Results</h2>
          <p className="text-gray-500 text-sm">View laboratory test results added by your healthcare provider</p>
        </div>
      </div>

      {isEmpty && (
        <div className="bg-white rounded-2xl border border-gray-200 p-14 text-center">
          <FileText className="w-14 h-14 text-gray-200 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-1">No Lab Results</h3>
          <p className="text-sm text-gray-500">Your healthcare provider will add laboratory test results here when available</p>
        </div>
      )}

      <div className="space-y-4">
        {/* Workflow-sourced lab groups (newest first) */}
        {groups.map(group => {
          const resulted = group.requests.filter(r => r.status === 'resulted').length;
          const pending = group.requests.filter(r => r.status === 'pending').length;
          const isOpen = expandedGroup === group.workflowId;

          return (
            <div key={group.workflowId} className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm">
              {/* Group header */}
              <button
                type="button"
                className="w-full flex items-center gap-4 px-5 py-4 hover:bg-gray-50 transition-colors text-left"
                onClick={() => setExpandedGroup(isOpen ? null : group.workflowId)}
              >
                <div className="p-2 bg-blue-50 rounded-lg flex-shrink-0">
                  <FlaskConical className="w-5 h-5 text-blue-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-semibold text-gray-900">Laboratory Tests</p>
                    <span className="text-xs text-gray-400">{group.visitType}</span>
                  </div>
                  <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                    <span className="flex items-center gap-1 text-xs text-gray-500">
                      <Calendar className="w-3.5 h-3.5" />
                      {format(parseISO(group.visitDate), 'MMM d, yyyy')}
                    </span>
                    <span className="text-xs text-gray-400">Ordered by {group.providerName}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  {resulted > 0 && (
                    <span className="text-xs font-medium text-green-700 bg-green-100 px-2.5 py-1 rounded-full">
                      {resulted} resulted
                    </span>
                  )}
                  {pending > 0 && (
                    <span className="text-xs font-medium text-yellow-700 bg-yellow-100 px-2.5 py-1 rounded-full flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {pending} pending
                    </span>
                  )}
                  <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </div>
              </button>

              {/* Expanded test list */}
              {isOpen && (
                <div className="border-t border-gray-100 px-5 pb-4 pt-3 space-y-2">
                  {group.labNotes && (
                    <div className="bg-blue-50 rounded-lg px-3 py-2 mb-3">
                      <p className="text-xs font-semibold text-blue-700 mb-0.5">Lab Order Notes</p>
                      <p className="text-xs text-blue-800">{group.labNotes}</p>
                    </div>
                  )}
                  {group.requests.map(req => (
                    <div
                      key={req.id}
                      className={`rounded-xl border px-4 py-3 ${req.status === 'resulted' ? 'border-green-200 bg-green-50/60' : 'border-yellow-200 bg-yellow-50/40'}`}
                    >
                      <div className="flex items-start gap-3">
                        <span className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${req.status === 'resulted' ? 'bg-green-500' : 'bg-yellow-400'}`} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-medium text-gray-900">{req.name}</p>
                            <span className="text-xs text-gray-400">({req.category})</span>
                            {req.status === 'pending' && (
                              <span className="text-xs font-medium text-yellow-700 bg-yellow-100 px-2 py-0.5 rounded-full ml-auto">
                                Awaiting result
                              </span>
                            )}
                          </div>
                          {req.status === 'resulted' && (
                            <div className="mt-2 bg-white rounded-lg border border-green-100 px-3 py-2">
                              <div className="flex items-center gap-3 flex-wrap">
                                <div>
                                  <p className="text-xs text-gray-500 mb-0.5">Result</p>
                                  <p className="text-sm font-semibold text-gray-900">{req.result_value}</p>
                                </div>
                                {req.reference_range && (
                                  <div className="border-l border-gray-200 pl-3">
                                    <p className="text-xs text-gray-500 mb-0.5">Reference Range</p>
                                    <p className="text-sm text-gray-700">{req.reference_range}</p>
                                  </div>
                                )}
                              </div>
                              {req.result_notes && (
                                <p className="text-xs text-gray-600 mt-2 pt-2 border-t border-gray-100 italic">{req.result_notes}</p>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {/* Legacy lab_results table rows */}
        {legacy.map(result => (
          <div key={result.id} className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="flex items-start gap-4 px-5 py-4">
              <div className="p-2 bg-gray-100 rounded-lg flex-shrink-0">
                <FlaskConical className="w-5 h-5 text-gray-500" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm font-semibold text-gray-900">{result.test_name}</p>
                  {result.status && (
                    <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full border ${statusColor(result.status)}`}>
                      {result.status.charAt(0).toUpperCase() + result.status.slice(1)}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1 mt-0.5 text-xs text-gray-400">
                  <Calendar className="w-3.5 h-3.5" />
                  {format(parseISO(result.test_date), 'MMM d, yyyy')}
                  {result.ordered_by && <span className="ml-2">· Ordered by {result.ordered_by}</span>}
                  {result.lab_name && <span className="ml-2">· {result.lab_name}</span>}
                </div>

                {(result.result_value != null || result.result_text) && (
                  <div className="mt-2 bg-gray-50 rounded-lg border border-gray-200 px-3 py-2">
                    <div className="flex items-center gap-3 flex-wrap">
                      <div>
                        <p className="text-xs text-gray-500 mb-0.5">Result</p>
                        <p className="text-sm font-semibold text-gray-900">
                          {result.result_value != null ? result.result_value : result.result_text}
                          {result.result_unit && <span className="text-gray-500 font-normal ml-1">{result.result_unit}</span>}
                        </p>
                      </div>
                      {result.reference_range && (
                        <div className="border-l border-gray-200 pl-3">
                          <p className="text-xs text-gray-500 mb-0.5">Reference Range</p>
                          <p className="text-sm text-gray-700">{result.reference_range}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {result.notes && (
                  <div className="mt-2 bg-blue-50 rounded-lg px-3 py-2">
                    <p className="text-xs font-semibold text-blue-700 mb-0.5">Notes</p>
                    <p className="text-xs text-blue-900">{result.notes}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
