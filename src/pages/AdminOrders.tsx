import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/adminSupabase';
import { toast } from 'sonner';
import {
  Inbox, CheckCircle, Loader, PackageCheck, Truck, CheckCircle2, XCircle,
  RefreshCw, Search, ChevronDown, ChevronUp, Package, MapPin, Phone, Mail,
  Clock, User, ShoppingBag, Store, TrendingUp, DollarSign, ArrowRightCircle,
  MessageSquare,
} from 'lucide-react';
import {
  ORDER_STATUSES, STATUS_META, STATUS_FLOW, nextStatus,
  formatCurrency, formatDateTime, timeAgo, turnAroundTime,
  type OrderStatus, type OrderItem, type StatusHistoryEntry,
} from '../lib/orderTracking';
import { StatusTimeline } from '../components/ProviderOrders';
import OrderChat from '../components/OrderChat';
import { useAdminScope } from '../lib/adminScope';

const STATUS_ICONS: Record<string, React.ReactNode> = {
  received: <Inbox className="h-3.5 w-3.5" />,
  confirmed: <CheckCircle className="h-3.5 w-3.5" />,
  processing: <Loader className="h-3.5 w-3.5" />,
  ready: <PackageCheck className="h-3.5 w-3.5" />,
  awaiting_fulfillment: <Truck className="h-3.5 w-3.5" />,
  fulfilled: <CheckCircle2 className="h-3.5 w-3.5" />,
  cancelled: <XCircle className="h-3.5 w-3.5" />,
};

interface AdminOrder {
  id: string;
  order_number: string;
  status: OrderStatus;
  subtotal: number;
  total: number;
  user_id: string | null;
  shipping_name: string;
  shipping_email: string;
  shipping_phone: string | null;
  shipping_address: string | null;
  shipping_city: string | null;
  shipping_state: string | null;
  shipping_country: string | null;
  shipping_postal_code: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  items: OrderItem[];
  status_history: StatusHistoryEntry[];
}

const AdminOrders: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [allOrders, setAllOrders] = useState<AdminOrder[]>([]);
  const { isSuperAdmin, scope } = useAdminScope();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [chatModal, setChatModal] = useState<{ orderId: string; orderNumber: string } | null>(null);
  const [statusUpdating, setStatusUpdating] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const sc = (!isSuperAdmin && scope) ? scope : null;
      const { data, error } = await supabase.rpc('admin_get_all_orders', {
        p_status: null,
        p_search: null,
        p_limit: 500,
        p_offset: 0,
        p_scope_continent_ids: sc?.continent_ids?.length ? sc.continent_ids : null,
        p_scope_country_ids:   sc?.country_ids?.length  ? sc.country_ids   : null,
        p_scope_state_ids:     sc?.state_ids?.length    ? sc.state_ids     : null,
        p_scope_region_ids:    sc?.region_ids?.length   ? sc.region_ids    : null,
        p_scope_city_ids:      sc?.city_ids?.length     ? sc.city_ids      : null,
      });
      if (error) throw error;
      setAllOrders((data || []) as AdminOrder[]);
    } catch (e: any) {
      toast.error(e?.message || 'Failed to load orders');
      setAllOrders([]);
    } finally {
      setLoading(false);
    }
  }, []); // fetch all once, filter client-side

  useEffect(() => { fetchOrders(); }, [fetchOrders, refreshKey]);

  const handleUpdateStatus = async (orderId: string, newStatus: OrderStatus) => {
    setStatusUpdating(orderId);
    try {
      const { error } = await supabase.rpc('update_order_status', {
        p_order_id: orderId,
        p_new_status: newStatus,
        p_notes: null,
      });
      if (error) throw error;
      toast.success(`Order status updated to "${STATUS_META[newStatus].label}"`);
      setRefreshKey(k => k + 1);
    } catch (e: any) {
      toast.error(e?.message || 'Failed to update status');
    } finally {
      setStatusUpdating(null);
    }
  };

  const handleCancel = async (orderId: string) => {
    if (!confirm('Cancel this order? This action cannot be undone.')) return;
    await handleUpdateStatus(orderId, 'cancelled');
  };

  // Status counts from full dataset
  const statusCounts: Record<string, number> = {};
  allOrders.forEach(o => { statusCounts[o.status] = (statusCounts[o.status] || 0) + 1; });

  // Apply client-side filters
  const orders = allOrders.filter(o => {
    if (filterStatus !== 'all' && o.status !== filterStatus) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      return o.order_number?.toLowerCase().includes(q) ||
             o.shipping_name?.toLowerCase().includes(q) ||
             o.shipping_email?.toLowerCase().includes(q);
    }
    return true;
  });

  // Collect unique providers for stats
  const allProviders = new Map<string, { name: string; email: string }>();
  orders.forEach(o => {
    (o.items || []).forEach(i => {
      if (i.provider_id) allProviders.set(i.provider_id, { name: i.provider_name || 'Provider', email: i.provider_email || '' });
    });
  });

  const stats = {
    total: orders.length,
    active: orders.filter(o => !['fulfilled', 'cancelled'].includes(o.status)).length,
    fulfilled: orders.filter(o => o.status === 'fulfilled').length,
    revenue: orders.filter(o => o.status !== 'cancelled').reduce((s, o) => s + Number(o.total), 0),
    providers: allProviders.size,
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Order Management</h1>
          <p className="text-sm text-gray-500 mt-0.5">Track all platform orders with buyer and seller details</p>
        </div>
        <button onClick={() => setRefreshKey(k => k + 1)} className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 transition-colors">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        <StatCard label="Total Orders" value={stats.total.toString()} icon={<ShoppingBag className="h-4 w-4" />} color="bg-gray-100 text-gray-700" />
        <StatCard label="Active" value={stats.active.toString()} icon={<Loader className="h-4 w-4" />} color="bg-amber-100 text-amber-700" />
        <StatCard label="Fulfilled" value={stats.fulfilled.toString()} icon={<CheckCircle2 className="h-4 w-4" />} color="bg-green-100 text-green-700" />
        <StatCard label="Total Value" value={formatCurrency(stats.revenue)} icon={<DollarSign className="h-4 w-4" />} color="bg-blue-100 text-blue-700" />
        <StatCard label="Providers" value={stats.providers.toString()} icon={<Store className="h-4 w-4" />} color="bg-violet-100 text-violet-700" />
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search order #, buyer name, email..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="pl-9 pr-3 py-2 w-full border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
          />
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => setFilterStatus('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filterStatus === 'all' ? 'bg-red-600 text-white' : 'bg-white border border-gray-300 text-gray-600 hover:border-red-400'}`}
          >
            All ({allOrders.length})
          </button>
          {ORDER_STATUSES.map(s => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filterStatus === s ? 'bg-red-600 text-white' : 'bg-white border border-gray-300 text-gray-600 hover:border-red-400'}`}
            >
              {STATUS_META[s].short} ({statusCounts[s] || 0})
            </button>
          ))}
        </div>
      </div>

      {/* Orders table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16">
            <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-red-500" />
          </div>
        ) : orders.length === 0 ? (
          <div className="py-16 text-center text-gray-500">
            <Package className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            No orders found
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {orders.map(order => (
              <AdminOrderRow
                key={order.id}
                order={order}
                expanded={expandedId === order.id}
                onToggle={() => setExpandedId(expandedId === order.id ? null : order.id)}
                onUpdateStatus={handleUpdateStatus}
                onCancel={handleCancel}
                statusUpdating={statusUpdating === order.id}
                onOpenChat={(orderId, orderNumber) => setChatModal({ orderId, orderNumber })}
              />
            ))}
          </div>
        )}
      </div>

      {chatModal && (
        <OrderChat
          orderId={chatModal.orderId}
          orderNumber={chatModal.orderNumber}
          isOpen={true}
          onClose={() => setChatModal(null)}
          readOnly={true}
          isAdmin={true}
        />
      )}
    </div>
  );
};

// ── Stat card ───────────────────────────────────────────────────────
const StatCard: React.FC<{ label: string; value: string; icon: React.ReactNode; color: string }> = ({ label, value, icon, color }) => (
  <div className="bg-white rounded-xl border border-gray-200 p-4">
    <div className="flex items-center gap-2 mb-1.5">
      <div className={`p-1.5 rounded-lg ${color}`}>{icon}</div>
      <span className="text-xs text-gray-500">{label}</span>
    </div>
    <p className="text-xl font-bold text-gray-900">{value}</p>
  </div>
);

// ── Status badge ────────────────────────────────────────────────────
const StatusBadge: React.FC<{ status: OrderStatus }> = ({ status }) => {
  const meta = STATUS_META[status];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${meta.bg} ${meta.color} ${meta.border} border`}>
      {STATUS_ICONS[status]}
      {meta.short}
    </span>
  );
};

// ── Admin order row ─────────────────────────────────────────────────
const AdminOrderRow: React.FC<{
  order: AdminOrder;
  expanded: boolean;
  onToggle: () => void;
  onUpdateStatus: (orderId: string, newStatus: OrderStatus) => void;
  onCancel: (orderId: string) => void;
  statusUpdating: boolean;
  onOpenChat: (orderId: string, orderNumber: string) => void;
}> = ({ order, expanded, onToggle, onUpdateStatus, onCancel, statusUpdating, onOpenChat }) => {
  const history = order.status_history || [];
  const tat = history.length >= 2 ? turnAroundTime(history[0].created_at, history[history.length - 1].created_at) : turnAroundTime(order.created_at);
  const next = nextStatus(order.status as OrderStatus);
  const isTerminal = order.status === 'fulfilled' || order.status === 'cancelled';
  const providers = [...new Map((order.items || []).map(i => [i.provider_id, i.provider_name])).entries()];
  const firstCurrency = order.items?.[0]?.currency || 'NGN';

  return (
    <div className="hover:bg-gray-50 transition-colors">
      {/* Collapsed view */}
      <div className="px-5 py-4 flex items-center justify-between gap-4 flex-wrap cursor-pointer" onClick={onToggle}>
        <div className="flex items-center gap-4 flex-wrap">
          <div>
            <p className="text-sm font-semibold text-gray-900 font-mono">{order.order_number}</p>
            <p className="text-xs text-gray-400 mt-0.5">{formatDateTime(order.created_at)} · {timeAgo(order.created_at)}</p>
          </div>
          <StatusBadge status={order.status as OrderStatus} />
          <div className="flex items-center gap-1.5 text-xs text-gray-500">
            <Clock className="h-3.5 w-3.5" /> TAT: <span className="font-medium text-gray-700">{tat}</span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          {/* Buyer */}
          <div className="text-right hidden sm:block">
            <p className="text-xs text-gray-400">Buyer</p>
            <p className="text-sm text-gray-700 max-w-[140px] truncate">{order.shipping_name}</p>
          </div>
          {/* Seller(s) */}
          <div className="text-right hidden md:block">
            <p className="text-xs text-gray-400">Seller{providers.length > 1 ? 's' : ''}</p>
            <p className="text-sm text-gray-700 max-w-[140px] truncate">
              {providers.map(([_, name]) => name || 'Provider').join(', ') || '—'}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm font-bold text-gray-900">{formatCurrency(order.total, firstCurrency)}</p>
            <p className="text-xs text-gray-400">{(order.items || []).length} item{(order.items || []).length !== 1 ? 's' : ''}</p>
          </div>
          {expanded ? <ChevronUp className="h-5 w-5 text-gray-400" /> : <ChevronDown className="h-5 w-5 text-gray-400" />}
        </div>
      </div>

      {expanded && (
        <div className="border-t border-gray-100 px-5 py-5 space-y-5 bg-gray-50/50">
          {/* Items with provider info */}
          <div>
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Items & Seller Information</h4>
            <div className="space-y-2">
              {(order.items || []).map(item => (
                <div key={item.id} className="flex items-center gap-3 bg-white rounded-lg border border-gray-100 p-3">
                  <div className="h-12 w-12 rounded-md overflow-hidden border border-gray-100 bg-gray-50 flex-shrink-0">
                    {item.product_image ? (
                      <img src={item.product_image} alt={item.product_name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center"><Package className="h-5 w-5 text-gray-300" /></div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 line-clamp-1">{item.product_name}</p>
                    <div className="flex items-center gap-2 mt-0.5 text-xs text-gray-500 flex-wrap">
                      <span>Qty: {item.quantity}</span>
                      <span>·</span>
                      <span>{formatCurrency(item.price, item.currency)}</span>
                      {item.shipping_mode === 'delivery' ? (
                        <span className="inline-flex items-center gap-0.5 text-blue-600"><Truck className="h-3 w-3" /> Delivery</span>
                      ) : (
                        <span className="inline-flex items-center gap-0.5 text-gray-500"><Package className="h-3 w-3" /> Pickup</span>
                      )}
                    </div>
                    {/* Seller info */}
                    {item.provider_name && (
                      <div className="flex items-center gap-1 mt-1 text-xs">
                        <Store className="h-3 w-3 text-violet-500" />
                        <span className="text-violet-700 font-medium">{item.provider_name}</span>
                        {item.provider_email && <span className="text-gray-400">· {item.provider_email}</span>}
                      </div>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-gray-900 whitespace-nowrap">{formatCurrency(item.subtotal, item.currency)}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Buyer + Seller info side by side */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Buyer */}
            <div>
              <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Buyer Information</h4>
              <div className="bg-white rounded-lg border border-gray-100 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <InfoLine icon={<User className="h-4 w-4 text-gray-400" />} label="Name" value={order.shipping_name} />
                <InfoLine icon={<Mail className="h-4 w-4 text-gray-400" />} label="Email" value={order.shipping_email} />
                {order.shipping_phone && <InfoLine icon={<Phone className="h-4 w-4 text-gray-400" />} label="Phone" value={order.shipping_phone} />}
                {order.shipping_address && <InfoLine icon={<MapPin className="h-4 w-4 text-gray-400" />} label="Address" value={`${order.shipping_address}, ${order.shipping_city || ''}, ${order.shipping_state || ''}, ${order.shipping_country || ''}`} />}
                {order.notes && <div className="sm:col-span-2"><InfoLine icon={<Package className="h-4 w-4 text-gray-400" />} label="Notes" value={order.notes} /></div>}
              </div>
            </div>

            {/* Seller(s) */}
            <div>
              <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Seller Information</h4>
              <div className="bg-white rounded-lg border border-gray-100 p-4 space-y-3 text-sm">
                {providers.map(([pid, name]) => {
                  const item = (order.items || []).find(i => i.provider_id === pid);
                  return (
                    <div key={pid} className="flex items-start gap-2 pb-2 border-b border-gray-50 last:border-0 last:pb-0">
                      <Store className="h-4 w-4 text-violet-500 mt-0.5" />
                      <div className="space-y-0.5">
                        <p className="text-sm font-medium text-gray-900">{name || 'Provider'}</p>
                        {item?.provider_email && <p className="text-xs text-gray-500 flex items-center gap-1"><Mail className="h-3 w-3" /> {item.provider_email}</p>}
                        {item?.provider_phone && <p className="text-xs text-gray-500 flex items-center gap-1"><Phone className="h-3 w-3" /> {item.provider_phone}</p>}
                        {item?.provider_address && <p className="text-xs text-gray-500 flex items-center gap-1"><MapPin className="h-3 w-3" /> {item.provider_address}</p>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Status timeline */}
          <div>
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Status Timeline & Turn-Around Time</h4>
            <div className="bg-white rounded-lg border border-gray-100 p-4">
              <StatusTimeline history={history} createdAt={order.created_at} />
            </div>
          </div>

          {/* Chat (read-only) */}
          <div>
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Order Chat</h4>
            <button
              onClick={() => onOpenChat(order.id, order.order_number)}
              className="flex items-center gap-2 px-4 py-2 bg-gray-50 hover:bg-gray-100 text-gray-700 text-sm font-medium rounded-lg transition-colors"
            >
              <MessageSquare className="h-4 w-4" /> View Buyer-Seller Chat (Read Only)
            </button>
          </div>

          {/* Admin actions */}
          {!isTerminal && (
            <div className="flex items-center gap-2 flex-wrap pt-1">
              {next && (
                <button
                  onClick={() => onUpdateStatus(order.id, next)}
                  disabled={statusUpdating}
                  className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-colors"
                >
                  {statusUpdating ? <Loader className="h-4 w-4 animate-spin" /> : <ArrowRightCircle className="h-4 w-4" />}
                  Advance to "{STATUS_META[next].label}"
                </button>
              )}
              <select
                value=""
                onChange={e => { if (e.target.value) onUpdateStatus(order.id, e.target.value as OrderStatus); }}
                disabled={statusUpdating}
                className="text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500 bg-white"
              >
                <option value="">Set status…</option>
                {STATUS_FLOW.map(s => (
                  <option key={s} value={s} disabled={s === order.status}>{STATUS_META[s].label}</option>
                ))}
              </select>
              <button
                onClick={() => onCancel(order.id)}
                disabled={statusUpdating}
                className="flex items-center gap-2 px-4 py-2 bg-red-50 hover:bg-red-100 text-red-700 text-sm font-medium rounded-lg transition-colors ml-auto"
              >
                <XCircle className="h-4 w-4" /> Cancel Order
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ── Info line ───────────────────────────────────────────────────────
const InfoLine: React.FC<{ icon: React.ReactNode; label: string; value: string }> = ({ icon, label, value }) => (
  <div className="flex items-start gap-2">
    <span className="mt-0.5">{icon}</span>
    <div>
      <p className="text-xs text-gray-400">{label}</p>
      <p className="text-sm text-gray-900">{value}</p>
    </div>
  </div>
);

export default AdminOrders;
