import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle, ShoppingBag, Package, Truck, ChevronRight, ArrowLeft,
  Loader2, MapPin, Navigation,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useCartStore } from '../store/cartStore';
import { useAuthStore } from '../store/authStore';
import { toast } from 'sonner';

const currencySymbols: Record<string, string> = {
  NGN: '₦', USD: '$', GBP: '£', EUR: '€', GHS: 'GH₵', KES: 'KSh', ZAR: 'R',
};

interface FormData {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  country: string;
  postal_code: string;
  delivery_latitude: string;
  delivery_longitude: string;
  notes: string;
}

const emptyForm: FormData = {
  name: '', email: '', phone: '',
  address: '', city: '', state: '', country: '', postal_code: '',
  delivery_latitude: '', delivery_longitude: '',
  notes: '',
};

const Checkout: React.FC = () => {
  const navigate = useNavigate();
  const { items, total, clearCart } = useCartStore();
  const user = useAuthStore((s) => s.user);

  const [form, setForm] = useState<FormData>(emptyForm);
  const [placing, setPlacing] = useState(false);
  const [geolocating, setGeolocating] = useState(false);
  const [orderResult, setOrderResult] = useState<{ order_id: string; order_number: string } | null>(null);

  const hasDelivery = items.some((i) => i.shippingMode === 'delivery');

  useEffect(() => {
    if (!user) return;
    const meta = user.user_metadata || {};
    const prefill: Partial<FormData> = {
      name: meta.full_name || `${meta.first_name || ''} ${meta.last_name || ''}`.trim() || '',
      email: user.email || '',
      phone: meta.phone || '',
    };
    setForm((prev) => ({ ...prev, ...prefill }));

    if (!prefill.phone) {
      supabase
        .from('profiles')
        .select('phone, first_name, last_name, full_name')
        .eq('id', user.id)
        .maybeSingle()
        .then(({ data }) => {
          if (data) {
            setForm((prev) => ({
              ...prev,
              name: prev.name || data.full_name || `${data.first_name || ''} ${data.last_name || ''}`.trim() || prev.name,
              phone: prev.phone || data.phone || '',
            }));
          }
        });
    }
  }, [user]);

  useEffect(() => {
    if (items.length === 0 && !orderResult) {
      navigate('/marketplace');
    }
  }, [items.length, orderResult, navigate]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }
    setGeolocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          delivery_latitude: pos.coords.latitude.toFixed(6),
          delivery_longitude: pos.coords.longitude.toFixed(6),
        }));
        toast.success('Location detected and filled in');
        setGeolocating(false);
      },
      (err) => {
        toast.error(`Could not get location: ${err.message}`);
        setGeolocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const validate = (): string | null => {
    if (!form.name.trim()) return 'Full name is required';
    if (!form.email.trim()) return 'Email is required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return 'Please enter a valid email';
    if (hasDelivery) {
      if (!form.address.trim()) return 'Delivery address is required';
      if (!form.city.trim()) return 'City is required';
      if (!form.country.trim()) return 'Country is required';
    }
    return null;
  };

  const handlePlaceOrder = async () => {
    const err = validate();
    if (err) { toast.error(err); return; }

    setPlacing(true);
    try {
      const p_items = items.map((item) => ({
        id: item.id,
        name: item.name,
        image_url: item.image_url,
        price: item.price,
        quantity: item.quantity,
        currency: item.currency || 'NGN',
        shippingMode: item.shippingMode || 'pickup',
      }));

      const { data, error } = await supabase.rpc('place_order', {
        p_items,
        p_shipping_name: form.name,
        p_shipping_email: form.email,
        p_shipping_phone: form.phone || null,
        p_shipping_address: form.address || null,
        p_shipping_city: form.city || null,
        p_shipping_state: form.state || null,
        p_shipping_country: form.country || null,
        p_shipping_postal_code: form.postal_code || null,
        p_delivery_latitude: form.delivery_latitude ? parseFloat(form.delivery_latitude) : null,
        p_delivery_longitude: form.delivery_longitude ? parseFloat(form.delivery_longitude) : null,
        p_notes: form.notes || null,
      });

      if (error) throw error;
      if (!data || !data.order_number) throw new Error('Unexpected response from server');

      setOrderResult(data as { order_id: string; order_number: string });
      clearCart();
    } catch (e: any) {
      toast.error(e?.message || 'Failed to place order. Please try again.');
    } finally {
      setPlacing(false);
    }
  };

  // ── Success screen ──────────────────────────────────────────────
  if (orderResult) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full text-center">
          <div className="flex justify-center mb-6">
            <div className="h-20 w-20 rounded-full bg-green-100 flex items-center justify-center">
              <CheckCircle className="h-10 w-10 text-green-600" />
            </div>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Order Confirmed!</h1>
          <p className="text-gray-500 mb-4">
            Thank you for your order. A confirmation has been sent to{' '}
            <span className="font-medium text-gray-700">{form.email}</span>.
          </p>

          {/* Payment notice */}
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-4 text-left">
            <p className="text-sm font-semibold text-amber-800 mb-1">Payment Pending</p>
            <p className="text-sm text-amber-700">
              Your order is confirmed. The provider will contact you via email or phone to
              arrange payment and confirm delivery or pick-up details.
            </p>
          </div>

          {hasDelivery && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6 text-left">
              <div className="flex items-start gap-2">
                <Truck className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
                <p className="text-sm text-blue-700">
                  The provider will reach out to arrange the delivery mechanism, schedule,
                  and any applicable delivery fees before shipment.
                </p>
              </div>
            </div>
          )}

          <div className="bg-gray-50 border border-gray-200 rounded-xl p-5 mb-8 text-left">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-500">Order number</span>
              <span className="font-mono font-semibold text-gray-900">{orderResult.order_number}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500">Status</span>
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-green-700 bg-green-50 px-2.5 py-0.5 rounded-full">
                <CheckCircle className="h-3.5 w-3.5" /> Confirmed
              </span>
            </div>
          </div>
          <div className="space-y-3">
            <button
              onClick={() => navigate('/marketplace')}
              className="w-full py-3 bg-green-600 hover:bg-green-700 text-white font-medium rounded-lg transition-colors"
            >
              Continue Shopping
            </button>
            {user && (
              <button
                onClick={() => navigate('/personal-account')}
                className="w-full py-3 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors"
              >
                View My Orders
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const currencyTotals = items.reduce<Record<string, number>>((acc, item) => {
    const cur = item.currency || 'NGN';
    acc[cur] = (acc[cur] || 0) + item.price * item.quantity;
    return acc;
  }, {});

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      <div className="flex items-center gap-3 mb-8">
        <button
          onClick={() => navigate('/marketplace')}
          className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <ArrowLeft className="h-5 w-5 text-gray-600" />
        </button>
        <h1 className="text-2xl font-bold text-gray-900">Checkout</h1>
      </div>

      <div className="flex items-center gap-2 mb-8 text-sm">
        <div className="flex items-center gap-1.5 text-green-600 font-medium">
          <ShoppingBag className="h-4 w-4" /> Cart
        </div>
        <ChevronRight className="h-4 w-4 text-gray-400" />
        <div className="flex items-center gap-1.5 text-green-600 font-semibold">
          <CheckCircle className="h-4 w-4" /> Details
        </div>
        <ChevronRight className="h-4 w-4 text-gray-400" />
        <div className="flex items-center gap-1.5 text-gray-400">
          <CheckCircle className="h-4 w-4" /> Confirmation
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        {/* ── Left: Form ──────────────────────────────── */}
        <div className="lg:col-span-3 space-y-6">

          {/* Contact */}
          <section className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-base font-semibold text-gray-900 mb-4">Contact Information</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="John Doe"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email <span className="text-red-500">*</span>
                  </label>
                  <input
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="you@example.com"
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                  <input
                    name="phone"
                    type="tel"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="+1 555 000 0000"
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Delivery address */}
          {hasDelivery && (
            <section className="bg-white rounded-xl border border-gray-200 p-6">
              <div className="flex items-center gap-2 mb-1">
                <Truck className="h-5 w-5 text-blue-500" />
                <h2 className="text-base font-semibold text-gray-900">Delivery Address</h2>
              </div>
              <p className="text-sm text-blue-600 mb-4">
                The provider will contact you to confirm the delivery schedule and any applicable delivery fees before shipment.
              </p>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Street Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    name="address"
                    value={form.address}
                    onChange={handleChange}
                    placeholder="123 Health Avenue"
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      City <span className="text-red-500">*</span>
                    </label>
                    <input
                      name="city"
                      value={form.city}
                      onChange={handleChange}
                      placeholder="Lagos"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">State / Province</label>
                    <input
                      name="state"
                      value={form.state}
                      onChange={handleChange}
                      placeholder="Lagos State"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Country <span className="text-red-500">*</span>
                    </label>
                    <input
                      name="country"
                      value={form.country}
                      onChange={handleChange}
                      placeholder="Nigeria"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Postal Code</label>
                    <input
                      name="postal_code"
                      value={form.postal_code}
                      onChange={handleChange}
                      placeholder="100001"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>
                </div>

                {/* Coordinates */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-sm font-medium text-gray-700">
                      Location Coordinates <span className="text-gray-400 font-normal">(optional but improves delivery accuracy)</span>
                    </label>
                    <button
                      type="button"
                      onClick={handleUseCurrentLocation}
                      disabled={geolocating}
                      className="flex items-center gap-1.5 text-xs font-medium text-green-600 hover:text-green-700 disabled:text-gray-400 transition-colors"
                    >
                      {geolocating ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Navigation className="h-3.5 w-3.5" />
                      )}
                      {geolocating ? 'Detecting...' : 'Use Current Location'}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="relative">
                      <MapPin className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" />
                      <input
                        name="delivery_latitude"
                        value={form.delivery_latitude}
                        onChange={handleChange}
                        placeholder="Latitude"
                        type="number"
                        step="any"
                        className="w-full rounded-lg border border-gray-300 pl-8 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      />
                    </div>
                    <div className="relative">
                      <MapPin className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" />
                      <input
                        name="delivery_longitude"
                        value={form.delivery_longitude}
                        onChange={handleChange}
                        placeholder="Longitude"
                        type="number"
                        step="any"
                        className="w-full rounded-lg border border-gray-300 pl-8 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                  {form.delivery_latitude && form.delivery_longitude && (
                    <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
                      <CheckCircle className="h-3.5 w-3.5" />
                      Coordinates saved: {parseFloat(form.delivery_latitude).toFixed(4)}, {parseFloat(form.delivery_longitude).toFixed(4)}
                    </p>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* Pickup notice */}
          {!hasDelivery && (
            <section className="bg-gray-50 rounded-xl border border-gray-200 p-5">
              <div className="flex items-start gap-3">
                <Package className="h-5 w-5 text-gray-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-gray-800">All items are for pick-up</p>
                  <p className="text-sm text-gray-500 mt-0.5">
                    The provider will contact you via email or phone to arrange the pick-up location, time, and payment.
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* Notes */}
          <section className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-base font-semibold text-gray-900 mb-3">Order Notes</h2>
            <textarea
              name="notes"
              value={form.notes}
              onChange={handleChange}
              rows={3}
              placeholder="Any special instructions or notes for your order..."
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent resize-none"
            />
          </section>

          {/* Payment notice */}
          <section className="bg-amber-50 rounded-xl border border-amber-200 p-5">
            <p className="text-sm font-semibold text-amber-800 mb-1">About Payment</p>
            <p className="text-sm text-amber-700">
              Payment is handled directly with the provider. After placing your order, the provider
              will contact you to confirm availability and arrange a secure payment method
              (bank transfer, mobile money, or other accepted options).
            </p>
          </section>
        </div>

        {/* ── Right: Order Summary ─────────────────────── */}
        <div className="lg:col-span-2">
          <div className="sticky top-6 space-y-4">
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h2 className="text-base font-semibold text-gray-900 mb-4">
                Order Summary ({items.length} {items.length === 1 ? 'item' : 'items'})
              </h2>

              <ul className="divide-y divide-gray-100 -mx-2">
                {items.map((item) => {
                  const sym = currencySymbols[item.currency || 'NGN'] || item.currency || '₦';
                  return (
                    <li key={item.id} className="flex gap-3 py-3 px-2">
                      <div className="h-14 w-14 flex-shrink-0 rounded-md overflow-hidden border border-gray-100">
                        <img src={item.image_url} alt={item.name} className="h-full w-full object-cover" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 line-clamp-1">{item.name}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-xs text-gray-500">Qty: {item.quantity}</span>
                          {item.shippingMode === 'delivery' ? (
                            <span className="inline-flex items-center gap-0.5 text-xs text-blue-600">
                              <Truck className="h-3 w-3" /> Delivery
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-0.5 text-xs text-gray-500">
                              <Package className="h-3 w-3" /> Pick up
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="text-sm font-semibold text-gray-900 whitespace-nowrap">
                        {sym}{(item.price * item.quantity).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </p>
                    </li>
                  );
                })}
              </ul>

              <div className="border-t border-gray-200 mt-3 pt-4 space-y-2">
                {Object.entries(currencyTotals).map(([cur, amt]) => {
                  const sym = currencySymbols[cur] || cur;
                  return (
                    <div key={cur} className="flex justify-between text-sm">
                      <span className="text-gray-500">Subtotal ({cur})</span>
                      <span className="font-medium text-gray-900">
                        {sym}{amt.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  );
                })}
                {hasDelivery && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Delivery fee</span>
                    <span className="text-gray-500">Arranged by provider</span>
                  </div>
                )}
              </div>
            </div>

            <button
              onClick={handlePlaceOrder}
              disabled={placing}
              className="w-full flex items-center justify-center gap-2 py-3.5 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white font-semibold rounded-xl transition-colors shadow-sm"
            >
              {placing ? (
                <><Loader2 className="h-5 w-5 animate-spin" /> Placing Order...</>
              ) : (
                <><CheckCircle className="h-5 w-5" /> Place Order</>
              )}
            </button>

            <p className="text-xs text-center text-gray-400">
              By placing your order you agree to our{' '}
              <a href="/terms" className="underline hover:text-gray-600">Terms of Service</a>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
