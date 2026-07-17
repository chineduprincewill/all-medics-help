import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import {
  Package, Image, Tag, Archive, AlertTriangle, Plus, CreditCard as Edit,
  Trash2, Search, RefreshCw, MinusCircle, History, X, ChevronDown, ChevronUp,
  TrendingUp, DollarSign, Send, Clock, CheckCircle, XCircle, Banknote,
  ShoppingBag, MessageSquare,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '../store/authStore';
import { ProductForm } from '../components/ProductForm';
import ProviderOrders from '../components/ProviderOrders';
import PayoutChat from '../components/PayoutChat';

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  currency?: string;
  category: string;
  image_url: string;
  sku: string;
  brand: string;
  is_featured: boolean;
  is_published: boolean;
  stock_status: 'in_stock' | 'low_stock' | 'out_of_stock';
  provider_id: string;
  tags?: string[];
  dosage_form?: string;
  country_manufactured?: string;
  manufacturer?: string;
  manufacturer_address?: string;
  distributor?: string;
  distributor_address?: string;
  registration_number?: string;
  lot_number?: string;
  expiry_date?: string;
  verification_url?: string;
  gallery_images?: string[];
  user_manual_url?: string;
  user_manual_is_paid?: boolean;
  continent?: string;
  country?: string;
  state?: string;
  region?: string;
  city?: string;
  district?: string;
  latitude?: number;
  longitude?: number;
  inventory?: { quantity: number; low_stock_threshold: number };
}

interface EarningRow {
  product_id: string;
  product_name: string;
  total_qty_sold: number;
  total_revenue: number;
  currency: string;
  last_sale_at: string;
}

interface PayoutRequest {
  id: string;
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

const currencySymbols: Record<string, string> = {
  NGN: '₦', USD: '$', GBP: '£', EUR: '€', GHS: 'GH₵', KES: 'KSh', ZAR: 'R',
};

const StoreManagement = () => {
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'products' | 'orders' | 'sales'>('products');

  // Products / Inventory
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [isProductFormOpen, setIsProductFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | undefined>();
  const [restockingId, setRestockingId] = useState<string | null>(null);
  const [restockQty, setRestockQty] = useState('');
  const [restockLoading, setRestockLoading] = useState(false);
  const [restockMode, setRestockMode] = useState<'add' | 'adjust'>('add');
  const [adjustNotes, setAdjustNotes] = useState('');
  const [historyProductId, setHistoryProductId] = useState<string | null>(null);
  const [historyData, setHistoryData] = useState<{ id: string; change_qty: number; reason: string; notes: string | null; quantity_after: number; created_at: string }[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Sales & Payouts
  const [earnings, setEarnings] = useState<EarningRow[]>([]);
  const [earningsLoading, setEarningsLoading] = useState(false);
  const [payoutRequests, setPayoutRequests] = useState<PayoutRequest[]>([]);
  const [payoutsLoading, setPayoutsLoading] = useState(false);
  const [commissionPct, setCommissionPct] = useState(10);
  const [showPayoutForm, setShowPayoutForm] = useState(false);
  const [payoutForm, setPayoutForm] = useState({
    amount_requested: '',
    bank_name: '',
    account_number: '',
    account_name: '',
  });
  const [submittingPayout, setSubmittingPayout] = useState(false);
  const [salesDateFrom, setSalesDateFrom] = useState('');
  const [salesDateTo, setSalesDateTo] = useState('');
  const [salesProductSearch, setSalesProductSearch] = useState('');
  const [payoutChatModal, setPayoutChatModal] = useState<{ id: string; providerName: string; amount: string } | null>(null);
  const [payoutUnreadCounts, setPayoutUnreadCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    if (user) fetchProducts();
  }, [user]);

  useEffect(() => {
    if (activeTab === 'sales' && user) {
      fetchEarnings();
      fetchPayouts();
      fetchCommission();
    }
  }, [activeTab, user, salesDateFrom, salesDateTo]);

  // ── Products ────────────────────────────────────────────────────
  const fetchProducts = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('products')
        .select('*, inventory:product_inventory(quantity, low_stock_threshold)')
        .eq('provider_id', user?.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      setProducts(data || []);
    } catch {
      toast.error('Failed to fetch products');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (productId: string, isPublished: boolean) => {
    try {
      const { error } = await supabase
        .from('products')
        .update({ is_published: isPublished })
        .eq('id', productId)
        .eq('provider_id', user?.id);
      if (error) throw error;
      toast.success(`Product ${isPublished ? 'published' : 'unpublished'} successfully`);
      fetchProducts();
    } catch {
      toast.error('Failed to update product status');
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    try {
      const { error } = await supabase.from('products').delete().eq('id', productId).eq('provider_id', user?.id);
      if (error) throw error;
      toast.success('Product deleted successfully');
      fetchProducts();
    } catch {
      toast.error('Failed to delete product');
    }
  };

  const getInv = (product: Product) => {
    if (!product.inventory) return null;
    return Array.isArray(product.inventory) ? product.inventory[0] || null : product.inventory;
  };

  const handleInventoryChange = async (productId: string) => {
    const qty = parseInt(restockQty);
    if (isNaN(qty) || qty === 0) { toast.error('Enter a non-zero quantity'); return; }
    if (restockMode === 'add' && qty < 0) { toast.error('Use "Adjust" to reduce stock'); return; }
    setRestockLoading(true);
    try {
      const { data: inv, error: fetchErr } = await supabase
        .from('product_inventory').select('quantity').eq('product_id', productId).maybeSingle();
      if (fetchErr) throw fetchErr;
      const currentQty = inv?.quantity ?? 0;
      const newQty = Math.max(0, currentQty + qty);
      if (inv) {
        const { error } = await supabase.from('product_inventory').update({ quantity: newQty, last_restock_date: new Date().toISOString() }).eq('product_id', productId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('product_inventory').insert({ product_id: productId, quantity: newQty, low_stock_threshold: 5, last_restock_date: new Date().toISOString() });
        if (error) throw error;
      }
      const { data: { user: authUser } } = await supabase.auth.getUser();
      await supabase.from('product_inventory_history').insert({
        product_id: productId, change_qty: qty,
        reason: restockMode === 'add' ? 'restock' : 'adjustment',
        notes: adjustNotes.trim() || null, quantity_after: newQty, created_by: authUser?.id || null,
      });
      toast.success(qty > 0 ? `Added ${qty} units to stock` : `Reduced stock by ${Math.abs(qty)} units`);
      setRestockingId(null); setRestockQty(''); setAdjustNotes(''); setRestockMode('add');
      fetchProducts();
      if (historyProductId === productId) fetchHistory(productId);
    } catch (err: any) {
      toast.error(err.message || 'Failed to update inventory');
    } finally {
      setRestockLoading(false);
    }
  };

  const fetchHistory = async (productId: string) => {
    setHistoryLoading(true);
    try {
      const { data, error } = await supabase.from('product_inventory_history')
        .select('id, change_qty, reason, notes, quantity_after, created_at')
        .eq('product_id', productId).order('created_at', { ascending: false }).limit(50);
      if (error) throw error;
      setHistoryData(data || []);
    } catch {
      toast.error('Failed to load history');
    } finally {
      setHistoryLoading(false);
    }
  };

  const toggleHistory = (productId: string) => {
    if (historyProductId === productId) { setHistoryProductId(null); setHistoryData([]); }
    else { setHistoryProductId(productId); fetchHistory(productId); }
  };

  // ── Sales & Payouts ─────────────────────────────────────────────
  const fetchEarnings = async () => {
    setEarningsLoading(true);
    try {
      const { data, error } = await supabase.rpc('get_provider_earnings_by_date', {
        p_start_date: salesDateFrom || null,
        p_end_date: salesDateTo || null,
      });
      if (error) throw error;
      setEarnings(data || []);
    } catch {
      toast.error('Failed to load earnings');
    } finally {
      setEarningsLoading(false);
    }
  };

  const fetchPayouts = async () => {
    setPayoutsLoading(true);
    try {
      const { data, error } = await supabase
        .from('payout_requests')
        .select('*')
        .eq('provider_id', user?.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      setPayoutRequests(data || []);

      // Fetch unread counts for payout chats
      const { data: unread } = await supabase.rpc('get_payout_unread_counts');
      const uMap: Record<string, number> = {};
      (unread || []).forEach((u: any) => { uMap[u.payout_request_id] = Number(u.unread_count); });
      setPayoutUnreadCounts(uMap);
    } catch {
      toast.error('Failed to load payout requests');
    } finally {
      setPayoutsLoading(false);
    }
  };

  const fetchCommission = async () => {
    const { data } = await supabase.from('platform_settings').select('value').eq('key', 'payout_commission_pct').maybeSingle();
    if (data) setCommissionPct(parseFloat(data.value));
  };

  const totalEarned = earnings.reduce((sum, r) => sum + Number(r.total_revenue), 0);
  const totalPaidOut = payoutRequests.filter(p => p.status === 'paid').reduce((sum, p) => sum + Number(p.payout_amount), 0);
  const pendingPayouts = payoutRequests.filter(p => p.status === 'pending').reduce((sum, p) => sum + Number(p.amount_requested), 0);
  const availableBalance = totalEarned - totalPaidOut - pendingPayouts;

  const handlePayoutFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPayoutForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmitPayout = async () => {
    const amount = parseFloat(payoutForm.amount_requested);
    if (isNaN(amount) || amount <= 0) { toast.error('Enter a valid amount'); return; }
    if (amount > availableBalance) { toast.error(`Amount exceeds available balance`); return; }
    if (!payoutForm.bank_name.trim()) { toast.error('Bank name is required'); return; }
    if (!payoutForm.account_number.trim()) { toast.error('Account number is required'); return; }
    if (!payoutForm.account_name.trim()) { toast.error('Account name is required'); return; }

    const commissionAmount = (amount * commissionPct) / 100;
    const payoutAmount = amount - commissionAmount;

    setSubmittingPayout(true);
    try {
      const { error } = await supabase.from('payout_requests').insert({
        provider_id: user?.id,
        amount_requested: amount,
        commission_pct: commissionPct,
        commission_amount: commissionAmount,
        payout_amount: payoutAmount,
        bank_name: payoutForm.bank_name,
        account_number: payoutForm.account_number,
        account_name: payoutForm.account_name,
      });
      if (error) throw error;
      toast.success('Payout request submitted successfully');
      setShowPayoutForm(false);
      setPayoutForm({ amount_requested: '', bank_name: '', account_number: '', account_name: '' });
      fetchPayouts();
    } catch (err: any) {
      toast.error(err.message || 'Failed to submit payout request');
    } finally {
      setSubmittingPayout(false);
    }
  };

  const filteredProducts = products.filter(product => {
    const matchesSearch =
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.sku?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.brand?.toLowerCase().includes(searchTerm.toLowerCase());
    if (selectedStatus === 'all') return matchesSearch;
    return matchesSearch && product.stock_status === selectedStatus;
  });

  const getStockStatusColor = (status: string) => {
    switch (status) {
      case 'in_stock': return 'bg-green-100 text-green-800';
      case 'low_stock': return 'bg-yellow-100 text-yellow-800';
      case 'out_of_stock': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const statusBadge = (status: PayoutRequest['status']) => {
    const map: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-800',
      approved: 'bg-blue-100 text-blue-800',
      rejected: 'bg-red-100 text-red-800',
      paid: 'bg-green-100 text-green-800',
    };
    const icons: Record<string, React.ReactNode> = {
      pending: <Clock className="h-3 w-3" />,
      approved: <CheckCircle className="h-3 w-3" />,
      rejected: <XCircle className="h-3 w-3" />,
      paid: <Banknote className="h-3 w-3" />,
    };
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${map[status]}`}>
        {icons[status]} {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Store Management</h1>
        <p className="mt-1 text-gray-600">Manage your healthcare products, inventory, and earnings</p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 mb-8">
        <button
          onClick={() => setActiveTab('products')}
          className={`px-5 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'products' ? 'border-green-600 text-green-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
        >
          <span className="flex items-center gap-2"><Package className="h-4 w-4" /> Products & Inventory</span>
        </button>
        <button
          onClick={() => setActiveTab('orders')}
          className={`px-5 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'orders' ? 'border-green-600 text-green-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
        >
          <span className="flex items-center gap-2"><ShoppingBag className="h-4 w-4" /> Orders</span>
        </button>
        <button
          onClick={() => setActiveTab('sales')}
          className={`px-5 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'sales' ? 'border-green-600 text-green-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
        >
          <span className="flex items-center gap-2"><TrendingUp className="h-4 w-4" /> Sales & Payouts</span>
        </button>
      </div>

      {/* ── Products Tab ─────────────────────────────────── */}
      {activeTab === 'products' && (
        <>
          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <Package className="h-10 w-10 text-blue-600" />
                <div className="ml-4">
                  <h3 className="text-gray-500 text-sm">Total Products</h3>
                  <p className="text-2xl font-semibold text-gray-900">{products.length}</p>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <Archive className="h-10 w-10 text-green-600" />
                <div className="ml-4">
                  <h3 className="text-gray-500 text-sm">In Stock</h3>
                  <p className="text-2xl font-semibold text-gray-900">{products.filter(p => p.stock_status === 'in_stock').length}</p>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <AlertTriangle className="h-10 w-10 text-yellow-600" />
                <div className="ml-4">
                  <h3 className="text-gray-500 text-sm">Low Stock</h3>
                  <p className="text-2xl font-semibold text-gray-900">{products.filter(p => p.stock_status === 'low_stock').length}</p>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <Tag className="h-10 w-10 text-purple-600" />
                <div className="ml-4">
                  <h3 className="text-gray-500 text-sm">Featured</h3>
                  <p className="text-2xl font-semibold text-gray-900">{products.filter(p => p.is_featured).length}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="bg-white rounded-lg shadow mb-8">
            <div className="p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-center space-x-4">
                <div className="relative">
                  <input
                    type="text" placeholder="Search products..."
                    className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg w-full md:w-64 focus:outline-none focus:ring-2 focus:ring-green-500"
                    value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
                  />
                  <Search className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
                </div>
                <select
                  className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500"
                  value={selectedStatus} onChange={(e) => setSelectedStatus(e.target.value)}
                >
                  <option value="all">All Status</option>
                  <option value="in_stock">In Stock</option>
                  <option value="low_stock">Low Stock</option>
                  <option value="out_of_stock">Out of Stock</option>
                </select>
              </div>
              <button
                onClick={() => { setEditingProduct(undefined); setIsProductFormOpen(true); }}
                className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                <Plus className="h-5 w-5 mr-2" /> Add Product
              </button>
            </div>
          </div>

          {/* Products Table */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">SKU / Brand</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Inventory</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Price</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {loading ? (
                    <tr><td colSpan={6} className="px-6 py-4 text-center">
                      <div className="flex justify-center"><div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-green-500" /></div>
                    </td></tr>
                  ) : filteredProducts.length === 0 ? (
                    <tr><td colSpan={6} className="px-6 py-4 text-center text-gray-500">No products found</td></tr>
                  ) : (
                    filteredProducts.map((product) => (
                      <React.Fragment key={product.id}>
                        <tr className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <img className="h-10 w-10 rounded-lg object-cover flex-shrink-0" src={product.image_url} alt={product.name} />
                              <div className="ml-4">
                                <div className="text-sm font-medium text-gray-900">{product.name}</div>
                                <div className="text-sm text-gray-500">{product.category}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm text-gray-900">{product.sku}</div>
                            <div className="text-sm text-gray-500">{product.brand}</div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStockStatusColor(product.stock_status)}`}>
                              {product.stock_status.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {(() => { const inv = getInv(product); return inv ? (
                              <div>
                                <div className="font-medium text-gray-900">{inv.quantity} in stock</div>
                                <div className="text-xs text-gray-500">Threshold: {inv.low_stock_threshold}</div>
                              </div>
                            ) : <span className="text-gray-400">No inventory</span>; })()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {(currencySymbols[product.currency || 'NGN'] || product.currency || '₦')}{product.price.toFixed(2)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                            <div className="flex items-center justify-end space-x-3">
                              {restockingId === product.id ? (
                                <div className="flex flex-col gap-1.5 min-w-[160px]">
                                  <div className="flex gap-1">
                                    <button type="button" onClick={() => setRestockMode('add')}
                                      className={`flex-1 text-xs px-2 py-1 rounded border transition-colors ${restockMode === 'add' ? 'bg-green-600 text-white border-green-600' : 'border-gray-300 text-gray-600 hover:border-green-400'}`}>
                                      + Restock
                                    </button>
                                    <button type="button" onClick={() => setRestockMode('adjust')}
                                      className={`flex-1 text-xs px-2 py-1 rounded border transition-colors ${restockMode === 'adjust' ? 'bg-amber-600 text-white border-amber-600' : 'border-gray-300 text-gray-600 hover:border-amber-400'}`}>
                                      − Adjust
                                    </button>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <input
                                      type="number" min={restockMode === 'add' ? '1' : undefined}
                                      placeholder={restockMode === 'add' ? 'Add qty' : 'Remove qty'}
                                      className="w-20 border border-gray-300 rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-green-500"
                                      value={restockQty} onChange={(e) => setRestockQty(e.target.value)}
                                      onKeyDown={(e) => { if (e.key === 'Enter') handleInventoryChange(product.id); if (e.key === 'Escape') { setRestockingId(null); setRestockQty(''); setAdjustNotes(''); setRestockMode('add'); } }}
                                      autoFocus
                                    />
                                    <button onClick={() => handleInventoryChange(product.id)} disabled={restockLoading}
                                      className={`text-xs px-2 py-1 ${restockMode === 'add' ? 'bg-green-600 hover:bg-green-700' : 'bg-amber-600 hover:bg-amber-700'} text-white rounded disabled:opacity-50`}>
                                      {restockLoading ? '...' : 'OK'}
                                    </button>
                                    <button onClick={() => { setRestockingId(null); setRestockQty(''); setAdjustNotes(''); setRestockMode('add'); }} className="text-gray-400 hover:text-gray-600">
                                      <X className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                  {restockMode === 'adjust' && (
                                    <input type="text" placeholder="Reason (optional)"
                                      className="border border-gray-200 rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-amber-400"
                                      value={adjustNotes} onChange={(e) => setAdjustNotes(e.target.value)}
                                    />
                                  )}
                                </div>
                              ) : (
                                <div className="flex items-center gap-1">
                                  <button onClick={() => { setRestockingId(product.id); setRestockQty(''); setRestockMode('add'); }}
                                    className="text-green-600 hover:text-green-700" title="Restock / Adjust inventory">
                                    <RefreshCw className="h-4 w-4" />
                                  </button>
                                  <button onClick={() => toggleHistory(product.id)}
                                    className={`transition-colors ${historyProductId === product.id ? 'text-blue-600' : 'text-gray-400 hover:text-blue-500'}`}
                                    title="Stock history">
                                    <History className="h-4 w-4" />
                                  </button>
                                </div>
                              )}
                              <button
                                onClick={() => handleStatusChange(product.id, !product.is_published)}
                                className={`text-sm ${product.is_published ? 'text-yellow-600 hover:text-yellow-700' : 'text-green-600 hover:text-green-700'}`}
                              >
                                {product.is_published ? 'Unpublish' : 'Publish'}
                              </button>
                              <button onClick={() => { setEditingProduct(product); setIsProductFormOpen(true); }} className="text-blue-600 hover:text-blue-700">
                                <Edit className="h-5 w-5" />
                              </button>
                              <button onClick={() => handleDeleteProduct(product.id)} className="text-red-600 hover:text-red-700">
                                <Trash2 className="h-5 w-5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                        {historyProductId === product.id && (
                          <tr className="bg-blue-50">
                            <td colSpan={6} className="px-6 py-4">
                              <div className="flex items-center justify-between mb-3">
                                <h4 className="text-sm font-semibold text-blue-800 flex items-center gap-2">
                                  <History className="h-4 w-4" /> Inventory History — {product.name}
                                </h4>
                                <button onClick={() => { setHistoryProductId(null); setHistoryData([]); }} className="text-blue-400 hover:text-blue-600">
                                  <X className="h-4 w-4" />
                                </button>
                              </div>
                              {historyLoading ? (
                                <div className="text-sm text-gray-500">Loading...</div>
                              ) : historyData.length === 0 ? (
                                <p className="text-sm text-gray-500">No history yet.</p>
                              ) : (
                                <div className="overflow-x-auto">
                                  <table className="min-w-full text-xs">
                                    <thead>
                                      <tr className="text-left text-blue-700 border-b border-blue-200">
                                        <th className="py-1 pr-4">Date</th>
                                        <th className="py-1 pr-4">Change</th>
                                        <th className="py-1 pr-4">Stock After</th>
                                        <th className="py-1 pr-4">Type</th>
                                        <th className="py-1">Notes</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {historyData.map(h => (
                                        <tr key={h.id} className="border-b border-blue-100 last:border-0">
                                          <td className="py-1.5 pr-4 text-gray-600 whitespace-nowrap">{new Date(h.created_at).toLocaleString()}</td>
                                          <td className={`py-1.5 pr-4 font-semibold ${h.change_qty > 0 ? 'text-green-700' : 'text-red-600'}`}>
                                            {h.change_qty > 0 ? `+${h.change_qty}` : h.change_qty}
                                          </td>
                                          <td className="py-1.5 pr-4 text-gray-700">{h.quantity_after}</td>
                                          <td className="py-1.5 pr-4">
                                            <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${h.reason === 'restock' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                                              {h.reason}
                                            </span>
                                          </td>
                                          <td className="py-1.5 text-gray-500">{h.notes || '—'}</td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              )}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ── Orders Tab ──────────────────────────────────── */}
      {activeTab === 'orders' && (
        <ProviderOrders />
      )}

      {/* ── Sales & Payouts Tab ──────────────────────────── */}
      {activeTab === 'sales' && (
        <div className="space-y-8">
          {/* Balance cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-green-100 rounded-lg"><TrendingUp className="h-5 w-5 text-green-600" /></div>
                <span className="text-sm text-gray-500">Total Earned</span>
              </div>
              <p className="text-2xl font-bold text-gray-900">₦{totalEarned.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
              <p className="text-xs text-gray-400 mt-1">Across all confirmed orders</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-amber-100 rounded-lg"><Clock className="h-5 w-5 text-amber-600" /></div>
                <span className="text-sm text-gray-500">Pending Payout</span>
              </div>
              <p className="text-2xl font-bold text-gray-900">₦{pendingPayouts.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
              <p className="text-xs text-gray-400 mt-1">Awaiting admin approval</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-blue-100 rounded-lg"><DollarSign className="h-5 w-5 text-blue-600" /></div>
                <span className="text-sm text-gray-500">Available Balance</span>
              </div>
              <p className="text-2xl font-bold text-gray-900">₦{Math.max(0, availableBalance).toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
              <p className="text-xs text-gray-400 mt-1">After {commissionPct}% platform fee</p>
            </div>
          </div>

          {/* Earnings by product */}
          <div className="bg-white rounded-xl border border-gray-200">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between flex-wrap gap-3">
              <h2 className="text-base font-semibold text-gray-900">Sales Breakdown by Product</h2>
              {/* Filters */}
              <div className="flex items-center gap-2 flex-wrap">
                <input
                  type="date"
                  value={salesDateFrom}
                  onChange={e => setSalesDateFrom(e.target.value)}
                  className="text-xs border border-gray-300 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-green-500"
                  placeholder="From"
                />
                <span className="text-xs text-gray-400">to</span>
                <input
                  type="date"
                  value={salesDateTo}
                  onChange={e => setSalesDateTo(e.target.value)}
                  className="text-xs border border-gray-300 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-green-500"
                  placeholder="To"
                />
                {(salesDateFrom || salesDateTo) && (
                  <button
                    onClick={() => { setSalesDateFrom(''); setSalesDateTo(''); }}
                    className="text-xs text-gray-400 hover:text-gray-600"
                  >Clear</button>
                )}
              </div>
            </div>
            {/* Product search */}
            <div className="px-6 py-3 border-b border-gray-100">
              <input
                type="text"
                placeholder="Filter by product name..."
                value={salesProductSearch}
                onChange={e => setSalesProductSearch(e.target.value)}
                className="w-full max-w-xs text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>
            {earningsLoading ? (
              <div className="flex justify-center py-10"><div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-green-500" /></div>
            ) : earnings.length === 0 ? (
              <div className="py-12 text-center text-gray-500">No sales yet. Start by adding and publishing your products.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-100">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Units Sold</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Revenue</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Last Sale</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {earnings
                      .filter(row => !salesProductSearch || row.product_name?.toLowerCase().includes(salesProductSearch.toLowerCase()))
                      .map((row) => {
                      const sym = currencySymbols[row.currency] || row.currency;
                      return (
                        <tr key={row.product_id} className="hover:bg-gray-50">
                          <td className="px-6 py-3 text-sm font-medium text-gray-900">{row.product_name}</td>
                          <td className="px-6 py-3 text-sm text-gray-700">{row.total_qty_sold}</td>
                          <td className="px-6 py-3 text-sm font-semibold text-gray-900">{sym}{Number(row.total_revenue).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                          <td className="px-6 py-3 text-sm text-gray-500">{row.last_sale_at ? new Date(row.last_sale_at).toLocaleDateString() : '—'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-gray-50">
                    {(() => {
                      const filteredEarnings = earnings.filter(row => !salesProductSearch || row.product_name?.toLowerCase().includes(salesProductSearch.toLowerCase()));
                      const totalUnits = filteredEarnings.reduce((s, r) => s + Number(r.total_qty_sold), 0);
                      const byCurrency: Record<string, number> = {};
                      filteredEarnings.forEach(r => {
                        byCurrency[r.currency] = (byCurrency[r.currency] || 0) + Number(r.total_revenue);
                      });
                      return (
                        <tr>
                          <td className="px-6 py-3 text-sm font-bold text-gray-900">Subtotal ({filteredEarnings.length} products)</td>
                          <td className="px-6 py-3 text-sm font-bold text-gray-900">{totalUnits}</td>
                          <td className="px-6 py-3 text-sm font-bold text-green-700">
                            {Object.entries(byCurrency).map(([cur, amt]) => (
                              <span key={cur} className="mr-2">{currencySymbols[cur] || cur}{amt.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                            ))}
                          </td>
                          <td className="px-6 py-3"></td>
                        </tr>
                      );
                    })()}
                  </tfoot>
                </table>
              </div>
            )}
          </div>

          {/* Request Payout */}
          <div className="bg-white rounded-xl border border-gray-200">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-gray-900">Payout Requests</h2>
                <p className="text-sm text-gray-500">Platform retains {commissionPct}% commission on each payout</p>
              </div>
              {availableBalance > 0 && !showPayoutForm && (
                <button
                  onClick={() => setShowPayoutForm(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg transition-colors"
                >
                  <Send className="h-4 w-4" /> Request Payout
                </button>
              )}
            </div>

            {showPayoutForm && (
              <div className="px-6 py-5 bg-green-50 border-b border-green-200">
                <h3 className="text-sm font-semibold text-green-800 mb-4">New Payout Request</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Amount to Withdraw (₦) <span className="text-red-500">*</span></label>
                    <input
                      name="amount_requested" type="number" min="1" step="0.01"
                      placeholder={`Max: ₦${Math.max(0, availableBalance).toFixed(2)}`}
                      value={payoutForm.amount_requested} onChange={handlePayoutFormChange}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                    {payoutForm.amount_requested && !isNaN(parseFloat(payoutForm.amount_requested)) && (
                      <p className="text-xs text-green-700 mt-1">
                        You receive: ₦{(parseFloat(payoutForm.amount_requested) * (1 - commissionPct / 100)).toFixed(2)} after {commissionPct}% fee
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Bank Name <span className="text-red-500">*</span></label>
                    <input
                      name="bank_name" placeholder="e.g. First Bank Nigeria"
                      value={payoutForm.bank_name} onChange={handlePayoutFormChange}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Account Number <span className="text-red-500">*</span></label>
                    <input
                      name="account_number" placeholder="0123456789"
                      value={payoutForm.account_number} onChange={handlePayoutFormChange}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Account Name <span className="text-red-500">*</span></label>
                    <input
                      name="account_name" placeholder="John Doe Healthcare Ltd"
                      value={payoutForm.account_name} onChange={handlePayoutFormChange}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={handleSubmitPayout} disabled={submittingPayout}
                    className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white text-sm font-medium rounded-lg transition-colors"
                  >
                    {submittingPayout ? <><div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Submitting...</> : <><Send className="h-4 w-4" /> Submit Request</>}
                  </button>
                  <button onClick={() => setShowPayoutForm(false)} className="px-4 py-2 border border-gray-300 text-gray-700 text-sm rounded-lg hover:bg-gray-50 transition-colors">Cancel</button>
                </div>
              </div>
            )}

            {payoutsLoading ? (
              <div className="flex justify-center py-10"><div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-green-500" /></div>
            ) : payoutRequests.length === 0 ? (
              <div className="py-10 text-center text-gray-500">No payout requests yet.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-100">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Requested</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fee ({commissionPct}%)</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Net Payout</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Bank</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Notes</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Chat</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {payoutRequests.map((req) => (
                      <tr key={req.id} className="hover:bg-gray-50">
                        <td className="px-6 py-3 text-sm text-gray-500 whitespace-nowrap">{new Date(req.created_at).toLocaleDateString()}</td>
                        <td className="px-6 py-3 text-sm font-medium text-gray-900">₦{Number(req.amount_requested).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                        <td className="px-6 py-3 text-sm text-red-600">-₦{Number(req.commission_amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                        <td className="px-6 py-3 text-sm font-semibold text-green-700">₦{Number(req.payout_amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                        <td className="px-6 py-3 text-sm text-gray-600">
                          <div>{req.bank_name}</div>
                          <div className="text-xs text-gray-400">{req.account_number} · {req.account_name}</div>
                        </td>
                        <td className="px-6 py-3">{statusBadge(req.status)}</td>
                        <td className="px-6 py-3 text-sm text-gray-500">{req.admin_notes || '—'}</td>
                        <td className="px-6 py-3">
                          <button
                            onClick={() => setPayoutChatModal({ id: req.id, providerName: 'You', amount: `₦${Number(req.amount_requested).toLocaleString()}` })}
                            className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-green-50 hover:bg-green-100 text-green-700 font-medium rounded-lg transition-colors relative"
                          >
                            <MessageSquare className="h-3.5 w-3.5" /> Chat
                            {payoutUnreadCounts[req.id] > 0 && (
                              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full min-w-[16px] h-[16px] flex items-center justify-center px-1">
                                {payoutUnreadCounts[req.id] > 99 ? '99+' : payoutUnreadCounts[req.id]}
                              </span>
                            )}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      <ProductForm
        isOpen={isProductFormOpen}
        onClose={() => { setIsProductFormOpen(false); setEditingProduct(undefined); }}
        onSuccess={fetchProducts}
        editProduct={editingProduct}
      />

      {payoutChatModal && (
        <PayoutChat
          payoutRequestId={payoutChatModal.id}
          providerName={payoutChatModal.providerName}
          amountRequested={payoutChatModal.amount}
          isOpen={true}
          onClose={() => setPayoutChatModal(null)}
        />
      )}
    </div>
  );
};

export default StoreManagement;
