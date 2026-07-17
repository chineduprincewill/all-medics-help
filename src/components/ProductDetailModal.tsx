import React, { useEffect, useState } from 'react';
import { X, ShoppingCart, Shield, Tag, MapPin, Package, Truck, FileText, ExternalLink, Calendar, BookOpen, Lock, Download, ChevronLeft, ChevronRight, Eye, LogIn, Star } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useCartStore } from '../store/cartStore';
import { toast } from 'sonner';

interface HmoCoverage {
  id: string;
  hmo_name: string;
  policy_category: string;
  notes: string;
  logo_url: string | null;
}

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  currency?: string;
  category: string;
  image_url: string;
  gallery_images?: string[];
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
  brand?: string;
  sku?: string;
  continent?: string;
  country?: string;
  state?: string;
  city?: string;
  district?: string;
  user_manual_url?: string;
  user_manual_is_paid?: boolean;
  provider_id?: string;
  latitude?: number;
  longitude?: number;
}

interface Props {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
  onSimilarItems?: (category: string) => void;
}

const currencySymbols: Record<string, string> = {
  NGN: '₦', USD: '$', GBP: '£', EUR: '€', GHS: 'GH₵', KES: 'KSh', ZAR: 'R',
};

export const ProductDetailModal: React.FC<Props> = ({ product, isOpen, onClose, onSimilarItems }) => {
  const [hmoCoverages, setHmoCoverages] = useState<HmoCoverage[]>([]);
  const [loadingHmo, setLoadingHmo] = useState(false);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [manualPassword, setManualPassword] = useState('');
  const [manualDownloading, setManualDownloading] = useState(false);
  const [showPasswordInput, setShowPasswordInput] = useState(false);
  const [hasPurchased, setHasPurchased] = useState(false);
  const [authUser, setAuthUser] = useState<string | null>(null);
  const [provider, setProvider] = useState<{ name: string; entity_type: string | null; role: string; avg_rating: number; total_reviews: number } | null>(null);
  const [salesCount, setSalesCount] = useState(0);
  const [shippingMode, setShippingMode] = useState<'pickup' | 'delivery' | null>(null);
  const { addItem, getItemQuantity } = useCartStore();

  const allImages = [
    ...(product?.image_url ? [product.image_url] : []),
    ...(product?.gallery_images?.filter(Boolean) || []),
  ];

  useEffect(() => {
    if (!product || !isOpen) return;
    setGalleryIndex(0);
    setShowPasswordInput(false);
    setManualPassword('');
    setHasPurchased(false);
    setProvider(null);
    setSalesCount(0);
    setShippingMode(null);
    setLoadingHmo(true);

    // Check auth + purchase status
    supabase.auth.getUser().then(({ data: { user } }) => {
      setAuthUser(user?.id || null);
      if (user && product.user_manual_is_paid) {
        supabase
          .from('product_purchases')
          .select('id')
          .eq('user_id', user.id)
          .eq('product_id', product.id)
          .maybeSingle()
          .then(({ data }) => setHasPurchased(!!data));
      }
    });

    supabase
      .from('product_hmo_coverage')
      .select('id, hmo_name, policy_category, notes, logo_url')
      .eq('product_id', product.id)
      .then(({ data }) => {
        setHmoCoverages(data || []);
        setLoadingHmo(false);
      });

    // Fetch provider profile + rating
    if (product.provider_id) {
      Promise.all([
        supabase
          .from('profiles')
          .select('first_name, last_name, role, entity_type')
          .eq('id', product.provider_id)
          .maybeSingle(),
        supabase
          .rpc('get_provider_rating', { provider_uuid: product.provider_id }),
      ]).then(([profileRes, ratingRes]) => {
        if (profileRes.data) {
          const name = profileRes.data.role === 'institution'
            ? (profileRes.data.entity_type || 'Institution')
            : [profileRes.data.first_name, profileRes.data.last_name].filter(Boolean).join(' ') || 'Provider';
          setProvider({
            name,
            entity_type: profileRes.data.entity_type,
            role: profileRes.data.role,
            avg_rating: ratingRes.data?.average_rating || 0,
            total_reviews: ratingRes.data?.total_reviews || 0,
          });
        }
      });
    }

    // Fetch sales count
    supabase
      .rpc('get_product_sales_count', { p_product_id: product.id })
      .then(({ data }) => setSalesCount(data || 0));
  }, [product?.id, isOpen]);

  if (!isOpen || !product) return null;

  const symbol = currencySymbols[product.currency || 'NGN'] || product.currency || '₦';
  const quantity = getItemQuantity(product.id);
  const locationParts = [product.city, product.state, product.country].filter(Boolean);

  const handleDownloadManual = async () => {
    if (!product.user_manual_url && !product.user_manual_is_paid) return;

    // Must be logged in to download any manual
    if (!authUser) {
      toast.error('Please log in to download the manual');
      return;
    }

    // Paid manual: if user hasn't purchased, require password
    if (product.user_manual_is_paid && !hasPurchased && !showPasswordInput) {
      setShowPasswordInput(true);
      return;
    }

    setManualDownloading(true);
    try {
      const { data, error } = await supabase.rpc('get_product_manual_url', {
        p_product_id: product.id,
        p_password: (product.user_manual_is_paid && !hasPurchased) ? manualPassword : null,
      });

      if (error || !data) {
        toast.error('Incorrect password or manual unavailable');
        return;
      }

      const link = document.createElement('a');
      link.href = data;
      link.target = '_blank';
      link.download = `${product.name}-manual`;
      link.click();
      setShowPasswordInput(false);
      setManualPassword('');
      toast.success('Download started');
    } catch {
      toast.error('Failed to download manual');
    } finally {
      setManualDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-start justify-center min-h-screen px-4 py-8">
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

        <div className="relative bg-white rounded-2xl max-w-3xl w-full shadow-2xl overflow-hidden">
          {/* Image gallery */}
          <div className="relative h-60 bg-gray-100">
            <img
              src={allImages[galleryIndex] || 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=800&q=80'}
              alt={product.name}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />

            {/* Gallery navigation */}
            {allImages.length > 1 && (
              <>
                <button
                  onClick={() => setGalleryIndex(i => (i - 1 + allImages.length) % allImages.length)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-white/80 hover:bg-white shadow transition-colors"
                >
                  <ChevronLeft className="h-4 w-4 text-gray-700" />
                </button>
                <button
                  onClick={() => setGalleryIndex(i => (i + 1) % allImages.length)}
                  className="absolute right-10 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-white/80 hover:bg-white shadow transition-colors"
                >
                  <ChevronRight className="h-4 w-4 text-gray-700" />
                </button>
                {/* Dot indicators */}
                <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex gap-1.5">
                  {allImages.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setGalleryIndex(i)}
                      className={`h-1.5 rounded-full transition-all ${i === galleryIndex ? 'w-5 bg-white' : 'w-1.5 bg-white/50'}`}
                    />
                  ))}
                </div>
              </>
            )}

            <button
              onClick={onClose}
              className="absolute top-3 right-3 p-1.5 rounded-full bg-white/90 hover:bg-white shadow transition-colors"
            >
              <X className="h-5 w-5 text-gray-700" />
            </button>

            {/* Thumbnail strip */}
            {allImages.length > 1 && (
              <div className="absolute bottom-3 left-4 flex gap-2 overflow-x-auto max-w-[calc(100%-80px)]">
                {allImages.map((url, i) => (
                  <button
                    key={i}
                    onClick={() => setGalleryIndex(i)}
                    className={`h-9 w-9 rounded-md overflow-hidden flex-shrink-0 border-2 transition-all ${i === galleryIndex ? 'border-white' : 'border-white/30'}`}
                  >
                    <img src={url} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            <div className="absolute bottom-3 right-4">
              <span className="text-xs font-medium text-white bg-green-600 px-2.5 py-1 rounded-full">
                {product.category}
              </span>
            </div>
          </div>

          <div className="p-6 space-y-5 max-h-[60vh] overflow-y-auto">
            {/* Title + price */}
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-3">
                  <h2 className="text-2xl font-bold text-gray-900">{product.name}</h2>
                  {salesCount > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-50 text-green-700 border border-green-200">
                      <ShoppingCart className="h-3 w-3" /> {salesCount} sold
                    </span>
                  )}
                </div>
                {product.brand && <p className="text-sm text-gray-500 mt-0.5">by {product.brand}</p>}
                {provider && (
                  <div className="flex items-center gap-2 mt-1">
                    <p className="text-xs text-gray-400">
                      <span className="font-medium text-gray-600">{provider.name}</span>
                      {provider.entity_type && <span className="ml-1 text-gray-400">· {provider.entity_type}</span>}
                      {!provider.entity_type && provider.role && <span className="ml-1 text-gray-400">· {provider.role.charAt(0).toUpperCase() + provider.role.slice(1)}</span>}
                    </p>
                    {provider.total_reviews > 0 && (
                      <span className="inline-flex items-center gap-1 text-xs">
                        <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                        <span className="font-medium text-gray-700">{provider.avg_rating.toFixed(1)}</span>
                        <span className="text-gray-400">({provider.total_reviews})</span>
                      </span>
                    )}
                  </div>
                )}
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-2xl font-bold text-gray-900">
                  {symbol}{product.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                {product.currency && product.currency !== 'NGN' && (
                  <p className="text-xs text-gray-400">{product.currency}</p>
                )}
              </div>
            </div>

            {/* Description */}
            <p className="text-gray-600 text-sm leading-relaxed">{product.description}</p>

            {/* Tags */}
            {product.tags && product.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {product.tags.map(tag => (
                  <span key={tag} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                    <Tag className="h-3 w-3" />{tag}
                  </span>
                ))}
              </div>
            )}

            {/* Details grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Product info */}
              <section className="bg-gray-50 rounded-xl p-4 space-y-2">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
                  <Package className="h-3.5 w-3.5" /> Product Info
                </h3>
                {product.sku && <Row label="SKU" value={product.sku} />}
                {product.dosage_form && <Row label="Dosage Form" value={product.dosage_form} />}
              </section>

              {(locationParts.length > 0 || product.latitude || product.longitude) && (
                <section className="bg-gray-50 rounded-xl p-4 space-y-3">
                  <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5" /> Location
                  </h3>
                  {locationParts.length > 0 && (
                    <p className="text-sm text-gray-700">{locationParts.join(', ')}</p>
                  )}
                  {(product.latitude && product.longitude) ? (
                    <div className="space-y-1.5">
                      <p className="text-xs text-gray-500 font-mono">
                        {product.latitude.toFixed(6)}, {product.longitude.toFixed(6)}
                      </p>
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${product.latitude},${product.longitude}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-lg transition-colors"
                      >
                        <MapPin className="h-3.5 w-3.5" /> Get Directions
                      </a>
                    </div>
                  ) : null}
                </section>
              )}

              {(product.manufacturer || product.country_manufactured) && (
                <section className="bg-gray-50 rounded-xl p-4 space-y-2">
                  <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
                    <Package className="h-3.5 w-3.5" /> Manufacturing
                  </h3>
                  {product.manufacturer && <Row label="Manufacturer" value={product.manufacturer} />}
                  {product.country_manufactured && <Row label="Country" value={product.country_manufactured} />}
                  {product.manufacturer_address && <Row label="Address" value={product.manufacturer_address} />}
                </section>
              )}

              {product.distributor && (
                <section className="bg-gray-50 rounded-xl p-4 space-y-2">
                  <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
                    <Truck className="h-3.5 w-3.5" /> Distribution
                  </h3>
                  <Row label="Distributor" value={product.distributor} />
                  {product.distributor_address && <Row label="Address" value={product.distributor_address} />}
                </section>
              )}

              {(product.registration_number || product.lot_number || product.expiry_date) && (
                <section className="bg-gray-50 rounded-xl p-4 space-y-2 sm:col-span-2">
                  <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5" /> Regulatory
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {product.registration_number && <Row label="Reg. No." value={product.registration_number} />}
                    {product.lot_number && <Row label="Lot No." value={product.lot_number} />}
                    {product.expiry_date && (
                      <div>
                        <p className="text-xs text-gray-500">Expiry</p>
                        <p className="text-sm font-medium text-gray-800 flex items-center gap-1">
                          <Calendar className="h-3 w-3 text-gray-400" />
                          {new Date(product.expiry_date).toLocaleDateString()}
                        </p>
                      </div>
                    )}
                  </div>
                  {product.verification_url && (
                    <a href={product.verification_url} target="_blank" rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-800 mt-1">
                      <ExternalLink className="h-3.5 w-3.5" /> Verify on regulatory portal
                    </a>
                  )}
                </section>
              )}
            </div>

            {/* User Manual */}
            {product.user_manual_url && (
              <section className="bg-amber-50 border border-amber-100 rounded-xl p-4">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1.5 mb-3">
                  <BookOpen className="h-3.5 w-3.5 text-amber-600" /> User Manual
                </h3>
                {product.user_manual_is_paid ? (
                  <div className="space-y-3">
                    {!authUser ? (
                      // Not logged in
                      <div className="flex items-center gap-2 text-sm text-amber-700">
                        <Lock className="h-4 w-4 flex-shrink-0" />
                        <span>This manual is password-protected. <strong>Log in</strong> — if you've purchased this product, it will unlock automatically.</span>
                      </div>
                    ) : hasPurchased ? (
                      // Logged in + purchased → show free download
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-sm text-green-700">
                          <Download className="h-4 w-4 flex-shrink-0" />
                          <span>Unlocked — you've purchased this product.</span>
                        </div>
                        <button
                          onClick={handleDownloadManual}
                          disabled={manualDownloading}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors"
                        >
                          {manualDownloading
                            ? <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            : <Download className="h-4 w-4" />}
                          Download Manual
                        </button>
                      </div>
                    ) : (
                      // Logged in but not purchased → need password
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 text-sm text-amber-700">
                          <Lock className="h-4 w-4 flex-shrink-0" />
                          <span>Password-protected. Purchase this product to unlock automatically, or enter the password below.</span>
                        </div>
                        {showPasswordInput && (
                          <div className="flex gap-2">
                            <input
                              type="password"
                              className="flex-1 rounded-md border-gray-300 shadow-sm focus:border-amber-500 focus:ring-amber-500 text-sm"
                              placeholder="Enter download password..."
                              value={manualPassword}
                              onChange={(e) => setManualPassword(e.target.value)}
                              onKeyDown={(e) => { if (e.key === 'Enter') handleDownloadManual(); }}
                            />
                          </div>
                        )}
                        <button
                          onClick={handleDownloadManual}
                          disabled={manualDownloading || (showPasswordInput && !manualPassword)}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors"
                        >
                          {manualDownloading
                            ? <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            : <>{showPasswordInput ? <Download className="h-4 w-4" /> : <Lock className="h-4 w-4" />}</>}
                          {showPasswordInput ? 'Download' : 'Unlock Manual'}
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  // Free manual — must be logged in
                  <div className="space-y-2">
                    {!authUser && (
                      <p className="text-sm text-amber-700 flex items-center gap-1.5">
                        <LogIn className="h-4 w-4 flex-shrink-0" /> Log in to download this manual.
                      </p>
                    )}
                    <button
                      onClick={handleDownloadManual}
                      disabled={manualDownloading || !authUser}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors"
                    >
                      {manualDownloading
                        ? <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        : <Download className="h-4 w-4" />}
                      Download Free Manual
                    </button>
                  </div>
                )}
              </section>
            )}

            {/* HMO Coverage */}
            {(loadingHmo || hmoCoverages.length > 0) && (
              <section>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1.5 mb-3">
                  <Shield className="h-3.5 w-3.5 text-blue-500" /> HMO Coverage
                </h3>
                {loadingHmo ? (
                  <div className="text-sm text-gray-400">Loading...</div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {hmoCoverages.map(hmo => (
                      <div key={hmo.id} className="flex items-start gap-3 p-3 bg-blue-50 border border-blue-100 rounded-xl">
                        {hmo.logo_url ? (
                          <img src={hmo.logo_url} alt={hmo.hmo_name}
                            className="h-10 w-10 rounded-full object-contain bg-white border border-blue-100 flex-shrink-0"
                            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                        ) : (
                          <div className="h-10 w-10 rounded-full bg-blue-200 flex items-center justify-center flex-shrink-0">
                            <Shield className="h-5 w-5 text-blue-600" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-gray-900 truncate">{hmo.hmo_name}</p>
                          {hmo.policy_category && (
                            <p className="text-xs text-blue-700 font-medium">{hmo.policy_category}</p>
                          )}
                          {hmo.notes && <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{hmo.notes}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* See similar items */}
            {onSimilarItems && (
              <button
                onClick={() => { onSimilarItems(product.category); onClose(); }}
                className="w-full text-center text-sm text-blue-600 hover:text-blue-800 py-2 flex items-center justify-center gap-1.5 hover:bg-blue-50 rounded-lg transition-colors"
              >
                <Eye className="h-4 w-4" /> See similar items in {product.category}
              </button>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-gray-100 bg-white space-y-3">
            {/* Shipping selection */}
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Fulfilment method <span className="text-red-500">*required</span></p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShippingMode('pickup')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg border text-sm font-medium transition-colors ${
                    shippingMode === 'pickup'
                      ? 'bg-green-600 text-white border-green-600'
                      : 'border-gray-200 text-gray-600 hover:border-green-400 hover:text-green-700'
                  }`}
                >
                  <Package className="h-4 w-4" /> Pick Up
                </button>
                <button
                  onClick={() => setShippingMode('delivery')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg border text-sm font-medium transition-colors ${
                    shippingMode === 'delivery'
                      ? 'bg-green-600 text-white border-green-600'
                      : 'border-gray-200 text-gray-600 hover:border-green-400 hover:text-green-700'
                  }`}
                >
                  <Truck className="h-4 w-4" /> Delivery
                </button>
              </div>
              {!shippingMode && (
                <p className="text-xs text-amber-600 mt-1.5 flex items-center gap-1">
                  <span>Select a fulfilment method to add to cart</span>
                </p>
              )}
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="text-xl font-bold text-gray-900">
                  {symbol}{product.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                {quantity > 0 && (
                  <p className="text-xs text-green-600 font-medium">{quantity} in your cart</p>
                )}
              </div>
              <button
                onClick={() => {
                  if (!shippingMode) { toast.error('Please select Pick Up or Delivery first'); return; }
                  addItem({ ...product, shippingMode } as any);
                  toast.success(`${product.name} added to cart (${shippingMode === 'pickup' ? 'Pick Up' : 'Delivery'})`);
                }}
                className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-5 py-2.5 rounded-xl font-medium transition-colors shadow-sm"
              >
                <ShoppingCart className="h-5 w-5" />
                Add to Cart
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const Row: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div>
    <p className="text-xs text-gray-500">{label}</p>
    <p className="text-sm font-medium text-gray-800 break-words">{value}</p>
  </div>
);
