import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/adminSupabase';
import { toast } from 'sonner';
import {
  DollarSign, Clock, CheckCircle, XCircle, Banknote, RefreshCw,
  TrendingUp, Search, Filter, MessageSquare,
} from 'lucide-react';
import PayoutChat from '../components/PayoutChat';
import { useAdminScope } from '../lib/adminScope';

interface PayoutRow {
  id: string;
  provider_id: string;
  provider_name: string;
  provider_email: string;
  amount_requested: number;
  commission_pct: number;
  commission_amount: number;
  payout_amount: number;
  bank_name: string;
  account_number: string;
  account_name: string;
  status: 'pending' | 'approved' | 'rejected' | 'paid';
  admin_notes: string | null;
  processed_at: string | null;
  created_at: string;
}

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  approved: 'bg-blue-100 text-blue-800',
  rejected: 'bg-red-100 text-red-800',
  paid: 'bg-green-100 text-green-800',
};

const STATUS_ICONS: Record<string, React.ReactNode> = {
  pending: <Clock className="h-3.5 w-3.5" />,
  approved: <CheckCircle className="h-3.5 w-3.5" />,
  rejected: <XCircle className="h-3.5 w-3.5" />,
  paid: <Banknote className="h-3.5 w-3.5" />,
};

const AdminPayouts: React.FC = () => {
  const [allPayouts, setAllPayouts] = useState<PayoutRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [chatModal, setChatModal] = useState<{ id: string; providerName: string; amount: string } | null>(null);
  const [payoutUnreadCounts, setPayoutUnreadCounts] = useState<Record<string, number>>({});
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});
  const [commissionPct, setCommissionPct] = useState(10);
  const [editingCommission, setEditingCommission] = useState(false);
  const [newCommission, setNewCommission] = useState('');
  const [savingCommission, setSavingCommission] = useState(false);

  useEffect(() => {
    fetchPayouts();
    fetchCommission();
  }, []); // fetch all once, filter client-side

  const { isSuperAdmin, scope } = useAdminScope();

  const fetchPayouts = async () => {
    setLoading(true);
    try {
      const sc = (!isSuperAdmin && scope) ? scope : null;
      const { data, error } = await supabase.rpc('admin_get_payout_requests', {
        p_status: null,
        p_scope_continent_ids: sc?.continent_ids?.length ? sc.continent_ids : null,
        p_scope_country_ids:   sc?.country_ids?.length  ? sc.country_ids   : null,
        p_scope_state_ids:     sc?.state_ids?.length    ? sc.state_ids     : null,
        p_scope_region_ids:    sc?.region_ids?.length   ? sc.region_ids    : null,
        p_scope_city_ids:      sc?.city_ids?.length     ? sc.city_ids      : null,
      });
      if (error) throw error;
      setAllPayouts((data || []) as PayoutRow[]);

      // Fetch unread counts for payout chats
      const { data: unread } = await supabase.rpc('get_payout_unread_counts');
      const uMap: Record<string, number> = {};
      (unread || []).forEach((u: any) => { uMap[u.payout_request_id] = Number(u.unread_count); });
      setPayoutUnreadCounts(uMap);
    } catch (e: any) {
      toast.error('Failed to load payout requests');
    } finally {
      setLoading(false);
    }
  };

  const fetchCommission = async () => {
    const { data } = await supabase.from('platform_settings').select('value').eq('key', 'payout_commission_pct').maybeSingle();
    if (data) setCommissionPct(parseFloat(data.value));
  };

  const handleAction = async (id: string, action: 'approved' | 'rejected' | 'paid') => {
    setActionLoadingId(id);
    try {
      const { error } = await supabase.rpc('admin_process_payout_request', {
        p_request_id: id,
        p_action: action,
        p_notes: notesMap[id] || null,
      });
      if (error) throw error;
      toast.success(`Payout ${action} successfully`);
      fetchPayouts();
    } catch (e: any) {
      toast.error(e.message || 'Action failed');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleSaveCommission = async () => {
    const val = parseFloat(newCommission);
    if (isNaN(val) || val < 0 || val > 100) { toast.error('Enter a value between 0 and 100'); return; }
    setSavingCommission(true);
    try {
      const { error } = await supabase
        .from('platform_settings')
        .upsert({ key: 'payout_commission_pct', value: val.toString(), updated_at: new Date().toISOString() });
      if (error) throw error;
      setCommissionPct(val);
      setEditingCommission(false);
      toast.success('Commission rate updated');
    } catch {
      toast.error('Failed to update commission rate');
    } finally {
      setSavingCommission(false);
    }
  };

  const payouts = allPayouts.filter(p => filterStatus === 'all' || p.status === filterStatus);

  const payoutStatusCounts: Record<string, number> = {};
  allPayouts.forEach(p => { payoutStatusCounts[p.status] = (payoutStatusCounts[p.status] || 0) + 1; });

  const filtered = payouts.filter(p => {
    if (!searchTerm) return true;
    const q = searchTerm.toLowerCase();
    return (
      p.provider_name?.toLowerCase().includes(q) ||
      p.provider_email?.toLowerCase().includes(q) ||
      p.account_name?.toLowerCase().includes(q) ||
      p.bank_name?.toLowerCase().includes(q)
    );
  });

  const totalPending = payouts.filter(p => p.status === 'pending').reduce((s, p) => s + Number(p.amount_requested), 0);
  const totalPaid = payouts.filter(p => p.status === 'paid').reduce((s, p) => s + Number(p.payout_amount), 0);
  const totalCommission = payouts.filter(p => p.status === 'paid').reduce((s, p) => s + Number(p.commission_amount), 0);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Payout Management</h1>
          <p className="text-sm text-gray-500 mt-0.5">Review and process provider payout requests</p>
        </div>
        <button onClick={fetchPayouts} className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 transition-colors">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-5">
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-yellow-100 rounded-lg"><Clock className="h-4 w-4 text-yellow-600" /></div>
            <span className="text-xs text-gray-500 uppercase tracking-wide">Pending</span>
          </div>
          <p className="text-xl font-bold text-gray-900">₦{totalPending.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
          <p className="text-xs text-gray-400 mt-0.5">{payouts.filter(p => p.status === 'pending').length} request(s)</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-green-100 rounded-lg"><Banknote className="h-4 w-4 text-green-600" /></div>
            <span className="text-xs text-gray-500 uppercase tracking-wide">Total Paid Out</span>
          </div>
          <p className="text-xl font-bold text-gray-900">₦{totalPaid.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
          <p className="text-xs text-gray-400 mt-0.5">{payouts.filter(p => p.status === 'paid').length} transaction(s)</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-blue-100 rounded-lg"><TrendingUp className="h-4 w-4 text-blue-600" /></div>
            <span className="text-xs text-gray-500 uppercase tracking-wide">Platform Earned</span>
          </div>
          <p className="text-xl font-bold text-gray-900">₦{totalCommission.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
          <p className="text-xs text-gray-400 mt-0.5">From commissions</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-gray-100 rounded-lg"><DollarSign className="h-4 w-4 text-gray-600" /></div>
            <span className="text-xs text-gray-500 uppercase tracking-wide">Commission Rate</span>
          </div>
          {editingCommission ? (
            <div className="flex items-center gap-2 mt-1">
              <input
                type="number" min="0" max="100" step="0.5" value={newCommission}
                onChange={(e) => setNewCommission(e.target.value)}
                className="w-16 border border-gray-300 rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                autoFocus
              />
              <span className="text-sm text-gray-500">%</span>
              <button onClick={handleSaveCommission} disabled={savingCommission}
                className="text-xs px-2 py-1 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50">
                Save
              </button>
              <button onClick={() => setEditingCommission(false)} className="text-xs text-gray-400 hover:text-gray-600">Cancel</button>
            </div>
          ) : (
            <div className="flex items-end gap-2">
              <p className="text-xl font-bold text-gray-900">{commissionPct}%</p>
              <button onClick={() => { setEditingCommission(true); setNewCommission(commissionPct.toString()); }}
                className="text-xs text-green-600 hover:text-green-700 mb-0.5">Edit</button>
            </div>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <input
            type="text" placeholder="Search provider or bank..."
            value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 pr-3 py-2 w-full border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-gray-400" />
          {(['all', 'pending', 'approved', 'rejected', 'paid'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filterStatus === s ? 'bg-green-600 text-white' : 'bg-white border border-gray-300 text-gray-600 hover:border-green-400'}`}
            >
              {s === 'all' ? `All (${allPayouts.length})` : `${s.charAt(0).toUpperCase() + s.slice(1)} (${payoutStatusCounts[s] || 0})`}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16"><div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-green-500" /></div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-gray-500">No payout requests found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-100">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Provider</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Requested</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fee</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Net Payout</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Bank Details</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Chat</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((req) => (
                  <tr key={req.id} className="hover:bg-gray-50">
                    <td className="px-5 py-4">
                      <div className="text-sm font-medium text-gray-900">{req.provider_name || '—'}</div>
                      <div className="text-xs text-gray-500">{req.provider_email}</div>
                    </td>
                    <td className="px-5 py-4 text-sm text-gray-500 whitespace-nowrap">
                      {new Date(req.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-4 text-sm font-semibold text-gray-900">
                      ₦{Number(req.amount_requested).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-5 py-4 text-sm text-red-600">
                      -{req.commission_pct}% (₦{Number(req.commission_amount).toLocaleString(undefined, { minimumFractionDigits: 2 })})
                    </td>
                    <td className="px-5 py-4 text-sm font-bold text-green-700">
                      ₦{Number(req.payout_amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-5 py-4">
                      <div className="text-sm text-gray-900">{req.bank_name}</div>
                      <div className="text-xs text-gray-500">{req.account_number}</div>
                      <div className="text-xs text-gray-500">{req.account_name}</div>
                    </td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[req.status]}`}>
                        {STATUS_ICONS[req.status]} {req.status.charAt(0).toUpperCase() + req.status.slice(1)}
                      </span>
                      {req.admin_notes && <p className="text-xs text-gray-400 mt-1 max-w-[120px] truncate">{req.admin_notes}</p>}
                    </td>
                    <td className="px-5 py-4">
                      <button
                        onClick={() => setChatModal({ id: req.id, providerName: req.provider_name || 'Provider', amount: `₦${Number(req.amount_requested).toLocaleString()}` })}
                        className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-gray-50 hover:bg-gray-100 text-gray-700 font-medium rounded-lg transition-colors relative"
                      >
                        <MessageSquare className="h-3.5 w-3.5" /> Chat
                        {payoutUnreadCounts[req.id] > 0 && (
                          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full min-w-[16px] h-[16px] flex items-center justify-center px-1">
                            {payoutUnreadCounts[req.id] > 99 ? '99+' : payoutUnreadCounts[req.id]}
                          </span>
                        )}
                      </button>
                    </td>
                    <td className="px-5 py-4">
                      {req.status === 'pending' && (
                        <div className="space-y-2 min-w-[180px]">
                          <input
                            type="text" placeholder="Admin notes (optional)"
                            value={notesMap[req.id] || ''}
                            onChange={(e) => setNotesMap(prev => ({ ...prev, [req.id]: e.target.value }))}
                            className="w-full text-xs border border-gray-200 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-green-500"
                          />
                          <div className="flex gap-1.5">
                            <button
                              onClick={() => handleAction(req.id, 'approved')}
                              disabled={actionLoadingId === req.id}
                              className="flex-1 text-xs py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded transition-colors"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleAction(req.id, 'rejected')}
                              disabled={actionLoadingId === req.id}
                              className="flex-1 text-xs py-1.5 bg-red-100 hover:bg-red-200 disabled:opacity-50 text-red-700 rounded transition-colors"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      )}
                      {req.status === 'approved' && (
                        <button
                          onClick={() => handleAction(req.id, 'paid')}
                          disabled={actionLoadingId === req.id}
                          className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white rounded transition-colors"
                        >
                          <Banknote className="h-3.5 w-3.5" /> Mark as Paid
                        </button>
                      )}
                      {(req.status === 'paid' || req.status === 'rejected') && (
                        <span className="text-xs text-gray-400">
                          {req.processed_at ? new Date(req.processed_at).toLocaleDateString() : '—'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {chatModal && (
        <PayoutChat
          payoutRequestId={chatModal.id}
          providerName={chatModal.providerName}
          amountRequested={chatModal.amount}
          isOpen={true}
          onClose={() => setChatModal(null)}
          isAdmin={true}
        />
      )}
    </div>
  );
};

export default AdminPayouts;
