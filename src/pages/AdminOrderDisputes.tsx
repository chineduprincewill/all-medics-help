import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/adminSupabase';
import { toast } from 'sonner';
import {
  AlertTriangle, RefreshCw, Search, ChevronDown, ChevronUp, Clock,
  CheckCircle, XCircle, Loader2, Package,
} from 'lucide-react';
import { useAdminScope } from '../lib/adminScope';

const DISPUTE_TYPE_LABELS: Record<string, string> = {
  item_not_received: 'Item Not Received',
  item_damaged: 'Item Damaged',
  wrong_item: 'Wrong Item',
  quality_issue: 'Quality Issue',
  refund_request: 'Refund Request',
  delivery_delay: 'Delivery Delay',
  billing_error: 'Billing Error',
  other: 'Other',
};

const STATUS_META: Record<string, { label: string; color: string; bg: string }> = {
  open:           { label: 'Open',          color: 'text-orange-700', bg: 'bg-orange-50 border-orange-200' },
  under_review:   { label: 'Under Review',  color: 'text-blue-700',   bg: 'bg-blue-50 border-blue-200' },
  resolved:       { label: 'Resolved',      color: 'text-green-700',  bg: 'bg-green-50 border-green-200' },
  dismissed:      { label: 'Dismissed',     color: 'text-gray-700',   bg: 'bg-gray-50 border-gray-200' },
};

interface Dispute {
  id: string;
  order_id: string;
  order_number: string;
  complainant_id: string;
  complainant_role: string;
  dispute_type: string;
  reason: string;
  description: string;
  status: string;
  resolution_notes: string | null;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
  complainant_name: string;
  order_total: number;
  order_status: string;
  items: any[];
}

const AdminOrderDisputes: React.FC = () => {
  const [allDisputes, setAllDisputes] = useState<Dispute[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const { isSuperAdmin, scope } = useAdminScope();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState<Record<string, string>>({});
  const [refreshKey, setRefreshKey] = useState(0);

  const fetchDisputes = useCallback(async () => {
    setLoading(true);
    try {
      const sc = (!isSuperAdmin && scope) ? scope : null;
      const { data, error } = await supabase.rpc('admin_get_all_order_disputes', {
        p_status: null,
        p_scope_continent_ids: sc?.continent_ids?.length ? sc.continent_ids : null,
        p_scope_country_ids:   sc?.country_ids?.length  ? sc.country_ids   : null,
        p_scope_state_ids:     sc?.state_ids?.length    ? sc.state_ids     : null,
        p_scope_region_ids:    sc?.region_ids?.length   ? sc.region_ids    : null,
        p_scope_city_ids:      sc?.city_ids?.length     ? sc.city_ids      : null,
      });
      if (error) throw error;
      setAllDisputes((data || []) as Dispute[]);
    } catch (e: any) {
      toast.error(e?.message || 'Failed to load disputes');
    } finally {
      setLoading(false);
    }
  }, [isSuperAdmin, scope]);

  useEffect(() => { fetchDisputes(); }, [fetchDisputes, refreshKey]);

  const handleResolve = async (disputeId: string, resolution: 'resolved' | 'dismissed') => {
    setActionLoading(disputeId);
    try {
      const { error } = await supabase.rpc('admin_resolve_order_dispute', {
        p_dispute_id: disputeId,
        p_resolution: resolution,
        p_notes: resolutionNotes[disputeId] || null,
      });
      if (error) throw error;
      toast.success(`Dispute ${resolution}`);
      setRefreshKey(k => k + 1);
    } catch (e: any) {
      toast.error(e?.message || 'Failed to resolve dispute');
    } finally {
      setActionLoading(null);
    }
  };

  const disputes = allDisputes.filter(d => filterStatus === 'all' || d.status === filterStatus);

  const disputeStatusCounts: Record<string, number> = {};
  allDisputes.forEach(d => { disputeStatusCounts[d.status] = (disputeStatusCounts[d.status] || 0) + 1; });

  const filtered = disputes.filter(d => {
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      return (
        d.order_number?.toLowerCase().includes(q) ||
        d.complainant_name?.toLowerCase().includes(q) ||
        d.reason?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const stats = {
    total: allDisputes.length,
    open: allDisputes.filter(d => d.status === 'open').length,
    underReview: allDisputes.filter(d => d.status === 'under_review').length,
    resolved: allDisputes.filter(d => d.status === 'resolved').length,
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Order Disputes</h1>
          <p className="text-sm text-gray-500 mt-0.5">Review and resolve customer order disputes</p>
        </div>
        <button onClick={() => setRefreshKey(k => k + 1)} className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 transition-colors">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <StatCard label="Total" value={stats.total} color="bg-gray-100 text-gray-700" />
        <StatCard label="Open" value={stats.open} color="bg-orange-100 text-orange-700" />
        <StatCard label="Under Review" value={stats.underReview} color="bg-blue-100 text-blue-700" />
        <StatCard label="Resolved" value={stats.resolved} color="bg-green-100 text-green-700" />
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search order #, customer, reason..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="pl-9 pr-3 py-2 w-full border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
          />
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          {['all', 'open', 'under_review', 'resolved', 'dismissed'].map(s => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filterStatus === s ? 'bg-red-600 text-white' : 'bg-white border border-gray-300 text-gray-600 hover:border-red-400'}`}
            >
              {s === 'all' ? `All (${allDisputes.length})` : `${STATUS_META[s]?.label || s} (${disputeStatusCounts[s] || 0})`}
            </button>
          ))}
        </div>
      </div>

      {/* Disputes list */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-red-500" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 py-16 text-center">
          <AlertTriangle className="h-12 w-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No disputes found</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(d => {
            const meta = STATUS_META[d.status] || STATUS_META.open;
            const expanded = expandedId === d.id;
            return (
              <div key={d.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <div className="px-5 py-4 flex items-center justify-between gap-4 flex-wrap cursor-pointer hover:bg-gray-50 transition-colors" onClick={() => setExpandedId(expanded ? null : d.id)}>
                  <div className="flex items-center gap-4 flex-wrap">
                    <div>
                      <p className="text-sm font-semibold text-gray-900 font-mono">{d.order_number}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{DISPUTE_TYPE_LABELS[d.dispute_type] || d.dispute_type}</p>
                    </div>
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${meta.bg} ${meta.color}`}>
                      {meta.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right hidden sm:block">
                      <p className="text-xs text-gray-400">Customer</p>
                      <p className="text-sm text-gray-700 max-w-[140px] truncate">{d.complainant_name}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-gray-400">{new Date(d.created_at).toLocaleDateString()}</p>
                    </div>
                    {expanded ? <ChevronUp className="h-5 w-5 text-gray-400" /> : <ChevronDown className="h-5 w-5 text-gray-400" />}
                  </div>
                </div>

                {expanded && (
                  <div className="border-t border-gray-100 px-5 py-5 space-y-4 bg-gray-50/50">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-gray-400 mb-1">Reason</p>
                        <p className="text-sm text-gray-900">{d.reason}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400 mb-1">Complainant</p>
                        <p className="text-sm text-gray-900">{d.complainant_name}</p>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs text-gray-400 mb-1">Description</p>
                      <p className="text-sm text-gray-900 bg-white rounded-lg border border-gray-100 p-3">{d.description}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-400 mb-1">Order Items</p>
                      <div className="bg-white rounded-lg border border-gray-100 p-3 space-y-1.5">
                        {(d.items || []).map((item, i) => (
                          <div key={i} className="flex items-center justify-between text-sm">
                            <span className="text-gray-900">{item.product_name} (x{item.quantity})</span>
                            <span className="text-gray-500">{item.provider_name || '—'}</span>
                          </div>
                        ))}
                        {(!d.items || d.items.length === 0) && <p className="text-sm text-gray-400">No items</p>}
                      </div>
                    </div>

                    {d.status === 'open' || d.status === 'under_review' ? (
                      <div className="space-y-2 pt-2">
                        <input
                          type="text"
                          placeholder="Resolution notes (optional)"
                          value={resolutionNotes[d.id] || ''}
                          onChange={e => setResolutionNotes(prev => ({ ...prev, [d.id]: e.target.value }))}
                          className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleResolve(d.id, 'resolved')}
                            disabled={actionLoading === d.id}
                            className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-colors"
                          >
                            {actionLoading === d.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />}
                            Mark Resolved
                          </button>
                          <button
                            onClick={() => handleResolve(d.id, 'dismissed')}
                            disabled={actionLoading === d.id}
                            className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 disabled:opacity-50 text-gray-700 text-sm font-medium rounded-lg transition-colors"
                          >
                            <XCircle className="h-4 w-4" /> Dismiss
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-white rounded-lg border border-gray-100 p-3 text-sm">
                        <p className="text-xs text-gray-400 mb-1">Resolution</p>
                        <p className="text-gray-900">{d.resolution_notes || 'No notes provided'}</p>
                        {d.resolved_at && <p className="text-xs text-gray-400 mt-1">Resolved on {new Date(d.resolved_at).toLocaleDateString()}</p>}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const StatCard: React.FC<{ label: string; value: number; color: string }> = ({ label, value, color }) => (
  <div className="bg-white rounded-xl border border-gray-200 p-4">
    <div className={`inline-flex px-2 py-1 rounded-lg text-xs font-medium mb-2 ${color}`}>{label}</div>
    <p className="text-xl font-bold text-gray-900">{value}</p>
  </div>
);

export default AdminOrderDisputes;
