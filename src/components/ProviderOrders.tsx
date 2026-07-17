import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import { toast } from 'sonner';
import {
  Inbox, CheckCircle, Loader, PackageCheck, Truck, CheckCircle2, XCircle,
  RefreshCw, Search, ChevronDown, ChevronUp, Package, MapPin, Phone, Mail,
  Clock, User, ShoppingBag, X, AlertCircle, ArrowRightCircle, MessageSquare,
} from 'lucide-react';
import {
  ORDER_STATUSES, STATUS_META, STATUS_FLOW, nextStatus, statusStep,
  formatCurrency, formatDateTime, timeAgo, turnAroundTime,
  type OrderStatus, type OrderWithItems, type OrderItem, type StatusHistoryEntry,
} from '../lib/orderTracking';
import OrderChat from './OrderChat';

const STATUS_ICONS: Record<string, React.ReactNode> = {
  received: <Inbox className="h-3.5 w-3.5" />,
  confirmed: <CheckCircle className="h-3.5 w-3.5" />,
  processing: <Loader className="h-3.5 w-3.5" />,
  ready: <PackageCheck className="h-3.5 w-3.5" />,
  awaiting_fulfillment: <Truck className="h-3.5 w-3.5" />,
  fulfilled: <CheckCircle2 className="h-3.5 w-3.5" />,
  cancelled: <XCircle className="h-3.5 w-3.5" />,
};

const ProviderOrders: React.FC = () => {
  const { user } = useAuthStore();
  const [orders, setOrders] = useState<OrderWithItems[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [statusUpdating, setStatusUpdating] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [chatModal, setChatModal] = useState<{ orderId: string; orderNumber: string } | null>(null);
  const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({});

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const { data: rawOrders, error: oErr } = await supabase
        .from('orders')
        .select('id, order_number, status, subtotal, total, user_id, shipping_name, shipping_email, shipping_phone, shipping_address, shipping_city, shipping_state, shipping_country, shipping_postal_code, notes, created_at, updated_at')
        .order('created_at', { ascending: false });

      if (oErr) throw oErr;
      if (!rawOrders || rawOrders.length === 0) { setOrders([]); return; }

      const orderIds = rawOrders.map(o => o.id);

      const [{ data: items }, { data: history }] = await Promise.all([
        supabase
          .from('order_items')
          .select('id, order_id, product_id, product_name, product_image, price, currency, quantity, shipping_mode, subtotal')
          .in('order_id', orderIds),
        supabase
          .from('order_status_history')
          .select('id, order_id, status, previous_status, changed_by, changed_by_role, notes, created_at')
          .in('order_id', orderIds)
          .order('created_at', { ascending: true }),
      ]);

      // Fetch provider info for items
      const productIds = [...new Set((items || []).map(i => i.product_id).filter(Boolean))] as string[];
      let providerMap: Record<string, { provider_id: string; provider_name: string; provider_email: string }> = {};
      if (productIds.length > 0) {
        const { data: products } = await supabase
          .from('products')
          .select('id, provider_id')
          .in('id', productIds);

        const providerIds = [...new Set((products || []).map(p => p.provider_id).filter(Boolean))] as string[];
        if (providerIds.length > 0) {
          const { data: profiles } = await supabase
            .from('profiles')
            .select('id, full_name')
            .in('id', providerIds);

          const profileMap: Record<string, string> = {};
          (profiles || []).forEach(p => { profileMap[p.id] = p.full_name || ''; });

          (products || []).forEach(p => {
            if (p.provider_id) {
              providerMap[p.id] = {
                provider_id: p.provider_id,
                provider_name: profileMap[p.provider_id] || '',
                provider_email: '',
              };
            }
          });
        }
      }

      // Filter to only orders containing this provider's products
      const providerOrderIds = new Set<string>();
      const enriched: OrderWithItems[] = rawOrders
        .filter(o => {
          const orderItems = (items || []).filter(i => i.order_id === o.id);
          const hasOwnProduct = orderItems.some(i => {
            const pinfo = i.product_id ? providerMap[i.product_id] : null;
            return pinfo?.provider_id === user?.id;
          });
          if (hasOwnProduct) {
            providerOrderIds.add(o.id);
            return true;
          }
          return false;
        })
        .map(o => ({
          ...o,
          status: o.status as OrderStatus,
          items: (items || [])
            .filter(i => i.order_id === o.id)
            .map(i => ({
              id: i.id,
              product_id: i.product_id,
              product_name: i.product_name,
              product_image: i.product_image,
              price: Number(i.price),
              currency: i.currency,
              quantity: i.quantity,
              shipping_mode: i.shipping_mode as 'pickup' | 'delivery',
              subtotal: Number(i.subtotal),
              provider_id: i.product_id ? providerMap[i.product_id]?.provider_id : null,
              provider_name: i.product_id ? providerMap[i.product_id]?.provider_name : null,
              provider_email: i.product_id ? providerMap[i.product_id]?.provider_email : null,
            })),
          status_history: (history || [])
            .filter(h => h.order_id === o.id)
            .map(h => ({
              id: h.id,
              status: h.status,
              previous_status: h.previous_status,
              changed_by: h.changed_by,
              changed_by_role: h.changed_by_role,
              notes: h.notes,
              created_at: h.created_at,
            })),
        }));

      // Fetch unread message counts (isolated so a failure doesn't wipe orders)
      try {
        const { data: unread } = await supabase.rpc('get_order_unread_counts');
        const uMap: Record<string, number> = {};
        (unread || []).forEach((u: any) => { uMap[u.order_id] = Number(u.unread_count); });
        setUnreadCounts(uMap);
      } catch { /* unread counts are non-critical */ }

      setOrders(enriched);
    } catch (e: any) {
      toast.error(e?.message || 'Failed to load orders');
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => { fetchOrders(); }, [fetchOrders, refreshKey]);

  // Realtime: update unread counts when new messages arrive
  useEffect(() => {
    if (!user?.id || orders.length === 0) return;
    const orderIds = orders.map(o => o.id);
    const ch = supabase
      .channel('provider_orders_unread_tracker')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'order_messages',
        filter: `order_id=in.(${orderIds.join(',')})`,
      }, (payload) => {
        const newMsg = payload.new as any;
        if (newMsg.sender_id === user.id) return;
        setUnreadCounts(prev => ({
          ...prev,
          [newMsg.order_id]: (prev[newMsg.order_id] || 0) + 1,
        }));
      })
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'order_messages',
        filter: `order_id=in.(${orderIds.join(',')})`,
      }, (payload) => {
        const updated = payload.new as any;
        const old = payload.old as any;
        if (updated.read_at && !old.read_at) {
          setUnreadCounts(prev => {
            const next = { ...prev };
            const cur = next[updated.order_id] || 0;
            if (cur > 0) next[updated.order_id] = cur - 1;
            return next;
          });
        }
      })
      .subscribe();
    return () => { ch.unsubscribe(); };
  }, [user?.id, orders]);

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
    if (!confirm('Are you sure you want to cancel this order?')) return;
    await handleUpdateStatus(orderId, 'cancelled');
  };

  const filtered = orders.filter(o => {
    if (filterStatus !== 'all' && o.status !== filterStatus) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      return (
        o.order_number?.toLowerCase().includes(q) ||
        o.shipping_name?.toLowerCase().includes(q) ||
        o.shipping_email?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const stats = {
    total: orders.length,
    received: orders.filter(o => o.status === 'received').length,
    inProgress: orders.filter(o => ['confirmed', 'processing', 'ready', 'awaiting_fulfillment'].includes(o.status)).length,
    fulfilled: orders.filter(o => o.status === 'fulfilled').length,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-green-600" /> Store Orders
          </h2>
          <p className="text-sm text-gray-500 mt-0.5">Track and manage orders placed for your products</p>
        </div>
        <button
          onClick={() => setRefreshKey(k => k + 1)}
          className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 transition-colors"
        >
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard label="Total Orders" value={stats.total} icon={<ShoppingBag className="h-4 w-4" />} color="bg-gray-100 text-gray-700" />
        <StatCard label="Received" value={stats.received} icon={<Inbox className="h-4 w-4" />} color="bg-blue-100 text-blue-700" />
        <StatCard label="In Progress" value={stats.inProgress} icon={<Loader className="h-4 w-4" />} color="bg-amber-100 text-amber-700" />
        <StatCard label="Fulfilled" value={stats.fulfilled} icon={<CheckCircle2 className="h-4 w-4" />} color="bg-green-100 text-green-700" />
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search order #, customer..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="pl-9 pr-3 py-2 w-full border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          />
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => setFilterStatus('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filterStatus === 'all' ? 'bg-green-600 text-white' : 'bg-white border border-gray-300 text-gray-600 hover:border-green-400'}`}
          >
            All
            <span className={`ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${filterStatus === 'all' ? 'bg-white/25 text-white' : 'bg-gray-100 text-gray-600'}`}>{orders.length}</span>
          </button>
          {ORDER_STATUSES.map(s => {
            const count = orders.filter(o => o.status === s).length;
            return (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filterStatus === s ? 'bg-green-600 text-white' : 'bg-white border border-gray-300 text-gray-600 hover:border-green-400'}`}
            >
              {STATUS_META[s].short}
              {count > 0 && (
                <span className={`ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${filterStatus === s ? 'bg-white/25 text-white' : 'bg-gray-100 text-gray-600'}`}>{count}</span>
              )}
            </button>
            );
          })}
        </div>
      </div>

      {/* Orders list */}
      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-green-500" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 py-16 text-center">
          <Package className="h-12 w-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No orders found</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(order => (
            <OrderCard
              key={order.id}
              order={order}
              expanded={expandedId === order.id}
              onToggle={() => setExpandedId(expandedId === order.id ? null : order.id)}
              onUpdateStatus={handleUpdateStatus}
              onCancel={handleCancel}
              statusUpdating={statusUpdating === order.id}
              unreadCount={unreadCounts[order.id]}
              onOpenChat={(orderId, orderNumber) => setChatModal({ orderId, orderNumber })}
            />
          ))}
        </div>
      )}

      {chatModal && (
        <OrderChat
          orderId={chatModal.orderId}
          orderNumber={chatModal.orderNumber}
          isOpen={true}
          onClose={() => setChatModal(null)}
          senderRole="provider"
        />
      )}
    </div>
  );
};

const StatCard: React.FC<{ label: string; value: number; icon: React.ReactNode; color: string }> = ({ label, value, icon, color }) => (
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

// ── Order card ──────────────────────────────────────────────────────
const OrderCard: React.FC<{
  order: OrderWithItems;
  expanded: boolean;
  onToggle: () => void;
  onUpdateStatus: (orderId: string, newStatus: OrderStatus) => void;
  onCancel: (orderId: string) => void;
  statusUpdating: boolean;
  unreadCount?: number;
  onOpenChat: (orderId: string, orderNumber: string) => void;
}> = ({ order, expanded, onToggle, onUpdateStatus, onCancel, statusUpdating, unreadCount, onOpenChat }) => {
  const myItems = (order.items || []).filter(i => i.provider_id === null || true);
  const totalItems = (order.items || []).reduce((sum, i) => sum + i.quantity, 0);
  const firstCurrency = order.items?.[0]?.currency || 'NGN';
  const history = order.status_history || [];
  const tat = history.length >= 2 ? turnAroundTime(history[0].created_at, history[history.length - 1].created_at) : turnAroundTime(order.created_at);
  const next = nextStatus(order.status as OrderStatus);
  const isTerminal = order.status === 'fulfilled' || order.status === 'cancelled';

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      {/* Header row */}
      <div className="px-5 py-4 flex items-center justify-between gap-4 flex-wrap cursor-pointer hover:bg-gray-50 transition-colors" onClick={onToggle}>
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
          {unreadCount && unreadCount > 0 ? (
            <span className="relative inline-flex items-center justify-center" title={`${unreadCount} unread message${unreadCount !== 1 ? 's' : ''}`}>
              <MessageSquare className="h-5 w-5 text-blue-500" />
              <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[10px] font-bold rounded-full min-w-[16px] h-[16px] flex items-center justify-center px-1">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            </span>
          ) : null}
          <div className="text-right">
            <p className="text-sm font-bold text-gray-900">{formatCurrency(order.total, firstCurrency)}</p>
            <p className="text-xs text-gray-400">{totalItems} item{totalItems !== 1 ? 's' : ''}</p>
          </div>
          {expanded ? <ChevronUp className="h-5 w-5 text-gray-400" /> : <ChevronDown className="h-5 w-5 text-gray-400" />}
        </div>
      </div>

      {expanded && (
        <div className="border-t border-gray-100 px-5 py-5 space-y-5 bg-gray-50/50">
          {/* Items */}
          <div>
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Items</h4>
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
                    <div className="flex items-center gap-2 mt-0.5 text-xs text-gray-500">
                      <span>Qty: {item.quantity}</span>
                      <span>·</span>
                      <span>{formatCurrency(item.price, item.currency)}</span>
                      {item.shipping_mode === 'delivery' ? (
                        <span className="inline-flex items-center gap-0.5 text-blue-600"><Truck className="h-3 w-3" /> Delivery</span>
                      ) : (
                        <span className="inline-flex items-center gap-0.5 text-gray-500"><Package className="h-3 w-3" /> Pickup</span>
                      )}
                    </div>
                  </div>
                  <p className="text-sm font-semibold text-gray-900 whitespace-nowrap">{formatCurrency(item.subtotal, item.currency)}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Customer info */}
          <div>
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Customer</h4>
            <div className="bg-white rounded-lg border border-gray-100 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <InfoLine icon={<User className="h-4 w-4 text-gray-400" />} label="Name" value={order.shipping_name} />
              <InfoLine icon={<Mail className="h-4 w-4 text-gray-400" />} label="Email" value={order.shipping_email} />
              {order.shipping_phone && <InfoLine icon={<Phone className="h-4 w-4 text-gray-400" />} label="Phone" value={order.shipping_phone} />}
              {order.shipping_address && <InfoLine icon={<MapPin className="h-4 w-4 text-gray-400" />} label="Address" value={`${order.shipping_address}, ${order.shipping_city || ''}, ${order.shipping_state || ''}, ${order.shipping_country || ''}`} />}
              {order.notes && <div className="sm:col-span-2"><InfoLine icon={<AlertCircle className="h-4 w-4 text-gray-400" />} label="Notes" value={order.notes} /></div>}
            </div>
          </div>

          {/* Status timeline */}
          <div>
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Status Timeline & Turn-Around Time</h4>
            <div className="bg-white rounded-lg border border-gray-100 p-4">
              <StatusTimeline history={history} createdAt={order.created_at} />
            </div>
          </div>

          {/* Actions */}
          {!isTerminal && (
            <div className="flex items-center gap-2 flex-wrap pt-1">
              {next && (
                <button
                  onClick={() => onUpdateStatus(order.id, next)}
                  disabled={statusUpdating}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-colors"
                >
                  {statusUpdating ? <Loader className="h-4 w-4 animate-spin" /> : <ArrowRightCircle className="h-4 w-4" />}
                  Advance to "{STATUS_META[next].label}"
                </button>
              )}
              {/* Quick jump dropdown */}
              <select
                value=""
                onChange={e => { if (e.target.value) onUpdateStatus(order.id, e.target.value as OrderStatus); }}
                disabled={statusUpdating}
                className="text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500 bg-white"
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

          {/* Chat with buyer */}
          <div className="pt-1">
            <button
              onClick={() => onOpenChat(order.id, order.order_number)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 text-sm font-medium rounded-lg transition-colors relative"
            >
              <MessageSquare className="h-4 w-4" /> Chat with Buyer
              {unreadCount && unreadCount > 0 ? (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              ) : null}
            </button>
          </div>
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

// ── Status timeline ─────────────────────────────────────────────────
export const StatusTimeline: React.FC<{ history: StatusHistoryEntry[]; createdAt: string }> = ({ history, createdAt }) => {
  const allSteps = STATUS_FLOW;
  const historyMap: Record<string, StatusHistoryEntry> = {};
  history.forEach(h => { if (!historyMap[h.status]) historyMap[h.status] = h; });

  return (
    <div className="space-y-0">
      {allSteps.map((status, idx) => {
        const entry = historyMap[status];
        const reached = !!entry;
        const meta = STATUS_META[status];
        const prevEntry = idx > 0 ? historyMap[allSteps[idx - 1]] : null;
        const duration = reached && prevEntry ? turnAroundTime(prevEntry.created_at, entry.created_at) : null;

        return (
          <div key={status} className="flex gap-3">
            {/* Line + dot */}
            <div className="flex flex-col items-center">
              <div className={`h-7 w-7 rounded-full flex items-center justify-center flex-shrink-0 ${reached ? `${meta.bg} ${meta.color}` : 'bg-gray-100 text-gray-300'}`}>
                {reached ? STATUS_ICONS[status] : <div className="h-2 w-2 rounded-full bg-gray-300" />}
              </div>
              {idx < allSteps.length - 1 && (
                <div className={`w-0.5 flex-1 min-h-[20px] ${reached ? 'bg-green-300' : 'bg-gray-200'}`} />
              )}
            </div>
            {/* Content */}
            <div className="pb-3">
              <p className={`text-sm font-medium ${reached ? 'text-gray-900' : 'text-gray-400'}`}>{meta.label}</p>
              {reached ? (
                <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5">
                  <Clock className="h-3 w-3" />
                  <span>{formatDateTime(entry.created_at)}</span>
                  {duration && <span className="text-gray-400">· {duration}</span>}
                  {entry.changed_by_role !== 'system' && entry.changed_by_role !== 'customer' && (
                    <span className="px-1.5 py-0.5 bg-gray-100 rounded text-[10px] capitalize">{entry.changed_by_role}</span>
                  )}
                </div>
              ) : (
                <p className="text-xs text-gray-400 mt-0.5">Pending</p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default ProviderOrders;
