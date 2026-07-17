import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import { toast } from 'sonner';
import {
  Inbox, CheckCircle, Loader, PackageCheck, Truck, CheckCircle2, XCircle,
  RefreshCw, Search, ChevronDown, ChevronUp, Package, MapPin, Phone, Mail,
  Clock, User, ShoppingBag, Store, AlertTriangle, MessageSquare,
} from 'lucide-react';
import {
  ORDER_STATUSES, STATUS_META, STATUS_FLOW,
  formatCurrency, formatDateTime, timeAgo, turnAroundTime,
  type OrderStatus, type OrderWithItems, type StatusHistoryEntry,
} from '../lib/orderTracking';
import { StatusTimeline } from './ProviderOrders';
import OrderDisputeModal from './OrderDisputeModal';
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

const MyOrders: React.FC = () => {
  const { user } = useAuthStore();
  const [orders, setOrders] = useState<OrderWithItems[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [disputeModal, setDisputeModal] = useState<{ orderId: string; orderNumber: string } | null>(null);
  const [orderDisputes, setOrderDisputes] = useState<Record<string, any[]>>({});
  const [chatModal, setChatModal] = useState<{ orderId: string; orderNumber: string } | null>(null);
  const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({});

  const fetchOrders = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const { data: rawOrders, error: oErr } = await supabase
        .from('orders')
        .select('id, order_number, status, subtotal, total, user_id, shipping_name, shipping_email, shipping_phone, shipping_address, shipping_city, shipping_state, shipping_country, shipping_postal_code, notes, created_at, updated_at')
        .eq('user_id', user.id)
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

      // Fetch provider info
      const productIds = [...new Set((items || []).map(i => i.product_id).filter(Boolean))] as string[];
      let providerMap: Record<string, { name: string; email: string }> = {};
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
              providerMap[p.id] = { name: profileMap[p.provider_id] || 'Provider', email: '' };
            }
          });
        }
      }

      const enriched: OrderWithItems[] = rawOrders.map(o => ({
        ...o,
        status: o.status as OrderStatus,
        items: (items || []).filter(i => i.order_id === o.id).map(i => ({
          id: i.id,
          product_id: i.product_id,
          product_name: i.product_name,
          product_image: i.product_image,
          price: Number(i.price),
          currency: i.currency,
          quantity: i.quantity,
          shipping_mode: i.shipping_mode as 'pickup' | 'delivery',
          subtotal: Number(i.subtotal),
          provider_name: i.product_id ? providerMap[i.product_id]?.name : null,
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

      setOrders(enriched);

      // Fetch disputes for these orders
      if (orderIds.length > 0) {
        const { data: disputes } = await supabase
          .from('order_disputes')
          .select('id, order_id, dispute_type, reason, status, created_at')
          .in('order_id', orderIds)
          .order('created_at', { ascending: false });
        const dMap: Record<string, any[]> = {};
        (disputes || []).forEach(d => {
          if (!dMap[d.order_id]) dMap[d.order_id] = [];
          dMap[d.order_id].push(d);
        });
        setOrderDisputes(dMap);
      }

      // Fetch unread message counts (isolated so a failure doesn't wipe orders)
      try {
        const { data: unread } = await supabase.rpc('get_order_unread_counts');
        const uMap: Record<string, number> = {};
        (unread || []).forEach((u: any) => { uMap[u.order_id] = Number(u.unread_count); });
        setUnreadCounts(uMap);
      } catch { /* unread counts are non-critical */ }
    } catch (e: any) {
      toast.error(e?.message || 'Failed to load your orders');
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
      .channel('myorders_unread_tracker')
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

  const filtered = orders.filter(o => {
    if (filterStatus !== 'all' && o.status !== filterStatus) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      return (
        o.order_number?.toLowerCase().includes(q) ||
        o.shipping_name?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const stats = {
    total: orders.length,
    active: orders.filter(o => !['fulfilled', 'cancelled'].includes(o.status)).length,
    fulfilled: orders.filter(o => o.status === 'fulfilled').length,
  };

  const statusCounts = React.useMemo(() => {
    const counts: Record<string, number> = {};
    ORDER_STATUSES.forEach(s => { counts[s] = 0; });
    orders.forEach(o => {
      if (counts[o.status] !== undefined) counts[o.status]++;
    });
    return counts;
  }, [orders]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-green-600" /> My Orders
          </h2>
          <p className="text-sm text-gray-500 mt-0.5">Track your orders and their fulfillment status</p>
        </div>
        <button
          onClick={() => setRefreshKey(k => k + 1)}
          className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 transition-colors"
        >
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <StatCard label="Total Orders" value={stats.total} icon={<ShoppingBag className="h-4 w-4" />} color="bg-gray-100 text-gray-700" />
        <StatCard label="Active" value={stats.active} icon={<Loader className="h-4 w-4" />} color="bg-amber-100 text-amber-700" />
        <StatCard label="Completed" value={stats.fulfilled} icon={<CheckCircle2 className="h-4 w-4" />} color="bg-green-100 text-green-700" />
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search order #..."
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
            <span className={`ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${filterStatus === 'all' ? 'bg-white/25 text-white' : 'bg-gray-100 text-gray-600'}`}>{stats.total}</span>
          </button>
          {ORDER_STATUSES.map(s => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filterStatus === s ? 'bg-green-600 text-white' : 'bg-white border border-gray-300 text-gray-600 hover:border-green-400'}`}
            >
              {STATUS_META[s].short}
              {statusCounts[s] > 0 && (
                <span className={`ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${filterStatus === s ? 'bg-white/25 text-white' : 'bg-gray-100 text-gray-600'}`}>{statusCounts[s]}</span>
              )}
            </button>
          ))}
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
          <p className="text-gray-500 mb-1">No orders yet</p>
          <p className="text-sm text-gray-400">Orders you place will appear here with full tracking</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(order => (
            <MyOrderCard
              key={order.id}
              order={order}
              expanded={expandedId === order.id}
              onToggle={() => setExpandedId(expandedId === order.id ? null : order.id)}
              disputes={orderDisputes[order.id]}
              onFileDispute={(orderId, orderNumber) => setDisputeModal({ orderId, orderNumber })}
              unreadCount={unreadCounts[order.id]}
              onOpenChat={(orderId, orderNumber) => setChatModal({ orderId, orderNumber })}
            />
          ))}
        </div>
      )}

      {disputeModal && (
        <OrderDisputeModal
          orderId={disputeModal.orderId}
          orderNumber={disputeModal.orderNumber}
          isOpen={true}
          onClose={() => setDisputeModal(null)}
          onSubmitted={() => setRefreshKey(k => k + 1)}
        />
      )}

      {chatModal && (
        <OrderChat
          orderId={chatModal.orderId}
          orderNumber={chatModal.orderNumber}
          isOpen={true}
          onClose={() => setChatModal(null)}
        />
      )}
    </div>
  );
};

// ── Stat card ───────────────────────────────────────────────────────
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
      {meta.label}
    </span>
  );
};

// ── Order card ──────────────────────────────────────────────────────
const MyOrderCard: React.FC<{
  order: OrderWithItems;
  expanded: boolean;
  onToggle: () => void;
  disputes?: any[];
  onFileDispute: (orderId: string, orderNumber: string) => void;
  unreadCount?: number;
  onOpenChat: (orderId: string, orderNumber: string) => void;
}> = ({ order, expanded, onToggle, disputes, onFileDispute, unreadCount, onOpenChat }) => {
  const totalItems = (order.items || []).reduce((sum, i) => sum + i.quantity, 0);
  const firstCurrency = order.items?.[0]?.currency || 'NGN';
  const history = order.status_history || [];
  const tat = history.length >= 2 ? turnAroundTime(history[0].created_at, history[history.length - 1].created_at) : turnAroundTime(order.created_at);
  const currentStep = STATUS_FLOW.indexOf(order.status as OrderStatus);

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

      {/* Progress bar (always visible) */}
      {!expanded && order.status !== 'cancelled' && (
        <div className="px-5 pb-3">
          <div className="flex items-center gap-1">
            {STATUS_FLOW.map((s, idx) => (
              <React.Fragment key={s}>
                <div className={`h-1.5 flex-1 rounded-full ${idx <= currentStep ? 'bg-green-500' : 'bg-gray-200'}`} />
              </React.Fragment>
            ))}
          </div>
          <div className="flex justify-between mt-1">
            {STATUS_FLOW.map((s, idx) => (
              <span key={s} className={`text-[9px] ${idx <= currentStep ? 'text-green-600 font-medium' : 'text-gray-400'}`}>
                {STATUS_META[s].short}
              </span>
            ))}
          </div>
        </div>
      )}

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
                    <div className="flex items-center gap-2 mt-0.5 text-xs text-gray-500 flex-wrap">
                      <span>Qty: {item.quantity}</span>
                      <span>·</span>
                      <span>{formatCurrency(item.price, item.currency)}</span>
                      {item.shipping_mode === 'delivery' ? (
                        <span className="inline-flex items-center gap-0.5 text-blue-600"><Truck className="h-3 w-3" /> Delivery</span>
                      ) : (
                        <span className="inline-flex items-center gap-0.5 text-gray-500"><Package className="h-3 w-3" /> Pickup</span>
                      )}
                      {item.provider_name && (
                        <span className="inline-flex items-center gap-0.5 text-gray-500"><Store className="h-3 w-3" /> {item.provider_name}</span>
                      )}
                    </div>
                  </div>
                  <p className="text-sm font-semibold text-gray-900 whitespace-nowrap">{formatCurrency(item.subtotal, item.currency)}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Shipping info */}
          <div>
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Delivery / Pickup Details</h4>
            <div className="bg-white rounded-lg border border-gray-100 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <InfoLine icon={<User className="h-4 w-4 text-gray-400" />} label="Name" value={order.shipping_name} />
              <InfoLine icon={<Mail className="h-4 w-4 text-gray-400" />} label="Email" value={order.shipping_email} />
              {order.shipping_phone && <InfoLine icon={<Phone className="h-4 w-4 text-gray-400" />} label="Phone" value={order.shipping_phone} />}
              {order.shipping_address && <InfoLine icon={<MapPin className="h-4 w-4 text-gray-400" />} label="Address" value={`${order.shipping_address}, ${order.shipping_city || ''}, ${order.shipping_state || ''}, ${order.shipping_country || ''}`} />}
              {order.notes && <div className="sm:col-span-2"><InfoLine icon={<Package className="h-4 w-4 text-gray-400" />} label="Order Notes" value={order.notes} /></div>}
            </div>
          </div>

          {/* Status timeline */}
          <div>
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Status Timeline & Turn-Around Time</h4>
            <div className="bg-white rounded-lg border border-gray-100 p-4">
              <StatusTimeline history={history} createdAt={order.created_at} />
            </div>
          </div>

          {/* Disputes */}
          {disputes && disputes.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Disputes</h4>
              <div className="space-y-2">
                {disputes.map(d => (
                  <div key={d.id} className="bg-orange-50 border border-orange-200 rounded-lg p-3 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-orange-900 capitalize">{d.dispute_type.replace(/_/g, ' ')}</p>
                      <p className="text-xs text-orange-700 mt-0.5">{d.reason}</p>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      d.status === 'open' ? 'bg-orange-100 text-orange-800' :
                      d.status === 'under_review' ? 'bg-blue-100 text-blue-800' :
                      d.status === 'resolved' ? 'bg-green-100 text-green-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>{d.status.replace(/_/g, ' ')}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          {order.status !== 'cancelled' && (!disputes || disputes.length === 0) && (
            <div className="pt-1">
              <button
                onClick={() => onFileDispute(order.id, order.order_number)}
                className="flex items-center gap-2 px-4 py-2 bg-orange-50 hover:bg-orange-100 text-orange-700 text-sm font-medium rounded-lg transition-colors"
              >
                <AlertTriangle className="h-4 w-4" /> File a Dispute
              </button>
            </div>
          )}

          {/* Chat button */}
          <div className="pt-1">
            <button
              onClick={() => onOpenChat(order.id, order.order_number)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 text-sm font-medium rounded-lg transition-colors relative"
            >
              <MessageSquare className="h-4 w-4" /> Chat with Seller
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

export default MyOrders;
