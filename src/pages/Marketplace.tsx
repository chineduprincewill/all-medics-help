import React, { useState, useEffect, useRef } from 'react';
import { Search, ShoppingCart, Zap } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { CartDrawer } from '../components/CartDrawer';
import { useCartStore } from '../store/cartStore';
import { ProductCard } from '../components/ProductCard';
import { ProductDetailModal } from '../components/ProductDetailModal';
import { MarketplaceFilters } from '../components/MarketplaceFilters';
import { LocationFilter as LocationFilterType, defaultLocationFilter } from '../lib/locationData';
import { toast } from 'sonner';

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  currency?: string;
  category: string;
  image_url: string;
  tags?: string[];
  continent?: string;
  country?: string;
  state?: string;
  region?: string;
  city?: string;
  district?: string;
  provider_id?: string;
  brand?: string;
  sku?: string;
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
  latitude?: number;
  longitude?: number;
  gallery_images?: string[];
  user_manual_url?: string;
  user_manual_is_paid?: boolean;
  inventory?: { quantity: number; low_stock_threshold: number }[];
}

interface Coordinates {
  latitude: number | null;
  longitude: number | null;
}

const CATEGORIES = [
  'Medicines and Vitamins',
  'Healthcare and Diets',
  'Equipment and Devices',
  'Reagents and Consumables',
];

// Haversine distance in metres between two lat/lng points
function haversineMetres(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const Marketplace = () => {
  const [searchParams] = useSearchParams();
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>(() => {
    const cat = searchParams.get('category');
    return cat ? [cat] : [];
  });
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [locationFilter, setLocationFilter] = useState<LocationFilterType>(defaultLocationFilter);
  const [sortBy, setSortBy] = useState<string>('name_asc');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [distance, setDistance] = useState<number>(5);
  const [userLocation, setUserLocation] = useState<Coordinates>({ latitude: null, longitude: null });
  const [popularTags, setPopularTags] = useState<{ tag: string; count: number }[]>([]);
  const [priceRange, setPriceRange] = useState({ min: 0, max: 1000 });
  const [currentPriceRange, setCurrentPriceRange] = useState({ min: 0, max: 1000 });
  const priceRangeInitialised = useRef(false);
  const { itemCount } = useCartStore();
  const [sosOnly, setSosOnly] = useState(false);
  const [sosProviderIds, setSosProviderIds] = useState<Set<string>>(new Set());

  // Fetch all products (unfiltered) once and whenever sort changes
  useEffect(() => {
    fetchProducts();
  }, [sortBy]);

  // Fetch SOS and tags once on mount
  useEffect(() => {
    fetchPopularTags();
    fetchSosProviderIds();
  }, []);

  const fetchSosProviderIds = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const currentTime = new Date().toTimeString().slice(0, 8);

      const { data: busyProviders } = await supabase
        .from('appointments')
        .select('provider_id')
        .eq('status', 'in_progress')
        .eq('date', today)
        .lte('time', currentTime);

      const busyIds = new Set((busyProviders || []).map((r: any) => r.provider_id));

      const { data, error } = await supabase
        .from('profiles')
        .select('id')
        .eq('is_sos_available', true)
        .in('role', ['healthcare', 'institution']);

      if (error) throw error;

      const availableIds = new Set(
        (data || []).filter((p: any) => !busyIds.has(p.id)).map((p: any) => p.id)
      );
      setSosProviderIds(availableIds);
    } catch (error) {
      console.error('Error fetching SOS provider IDs:', error);
    }
  };

  const fetchPopularTags = async () => {
    try {
      const { data, error } = await supabase
        .from('product_tags')
        .select('name, usage_count')
        .order('usage_count', { ascending: false })
        .limit(10);

      if (error) throw error;
      setPopularTags((data || []).map((tag: any) => ({ tag: tag.name, count: tag.usage_count })));
    } catch (error) {
      console.error('Error fetching popular tags:', error);
      setPopularTags([]);
    }
  };

  const fetchProducts = async () => {
    try {
      setLoading(true);
      let query = supabase
        .from('products')
        .select('*, inventory:product_inventory(quantity, low_stock_threshold)')
        .eq('is_published', true);

      switch (sortBy) {
        case 'price_asc': query = query.order('price', { ascending: true }); break;
        case 'price_desc': query = query.order('price', { ascending: false }); break;
        case 'name_desc': query = query.order('name', { ascending: false }); break;
        default: query = query.order('name', { ascending: true }); break;
      }

      const { data, error } = await query;
      if (error) throw error;

      const products = data || [];
      setAllProducts(products);

      // Initialise price range bounds from full product list (only once)
      if (!priceRangeInitialised.current && products.length > 0) {
        const prices = products.map((p: any) => p.price as number);
        const minPrice = Math.min(...prices);
        const maxPrice = Math.max(...prices);
        if (isFinite(minPrice) && isFinite(maxPrice)) {
          setPriceRange({ min: minPrice, max: maxPrice });
          setCurrentPriceRange({ min: minPrice, max: maxPrice });
          priceRangeInitialised.current = true;
        }
      }
    } catch (error) {
      console.error('Error fetching products:', error);
      toast.error('Failed to fetch products');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (filters: any) => {
    if ('categories' in filters) setSelectedCategories(filters.categories);
    if ('tags' in filters) setSelectedTags(filters.tags);
    if ('location' in filters) setLocationFilter(filters.location);
    if ('distance' in filters) setDistance(filters.distance);
    if ('priceRange' in filters) setCurrentPriceRange(filters.priceRange);
  };

  // Apply all filters client-side on the full product list
  const filteredProducts = allProducts.filter(product => {
    // Search
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      const matches =
        product.name.toLowerCase().includes(q) ||
        product.description.toLowerCase().includes(q);
      if (!matches) return false;
    }

    // Categories (skip if "All" or empty)
    if (selectedCategories.length > 0 && !selectedCategories.includes('All')) {
      if (!selectedCategories.includes(product.category)) return false;
    }

    // Tags — product must contain ALL selected tags
    if (selectedTags.length > 0) {
      const productTags = product.tags || [];
      if (!selectedTags.every(t => productTags.includes(t))) return false;
    }

    // Price range
    if (product.price < currentPriceRange.min || product.price > currentPriceRange.max) return false;

    // Location hierarchy filters
    if (locationFilter.continent && product.continent !== locationFilter.continent) return false;
    if (locationFilter.country && product.country !== locationFilter.country) return false;
    if (locationFilter.state && product.state !== locationFilter.state) return false;
    if (locationFilter.region && (product as any).region !== locationFilter.region) return false;
    if (locationFilter.city && product.city !== locationFilter.city) return false;
    if (locationFilter.district && product.district !== locationFilter.district) return false;

    // Distance filter — only applies when user location is known and product has coordinates
    if (userLocation.latitude !== null && userLocation.longitude !== null) {
      if (product.latitude != null && product.longitude != null) {
        const metres = haversineMetres(
          userLocation.latitude,
          userLocation.longitude,
          product.latitude,
          product.longitude
        );
        if (metres > distance * 1000) return false;
      }
      // Products without coordinates are excluded when a distance filter is active
      // Comment out the line below if you want to show them anyway
      // else return false;
    }

    // SOS providers
    if (sosOnly && !(product.provider_id != null && sosProviderIds.has(product.provider_id))) return false;

    return true;
  });

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-4 md:mb-0">Healthcare Marketplace</h1>

        <div className="flex items-center space-x-4">
          <div className="relative">
            <input
              type="text"
              placeholder="Search products..."
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg w-full md:w-64 focus:outline-none focus:ring-2 focus:ring-green-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <Search className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          >
            <option value="name_asc">Name A–Z</option>
            <option value="name_desc">Name Z–A</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>

          <button
            onClick={() => setIsCartOpen(true)}
            className="relative p-2 text-gray-600 hover:text-gray-900"
          >
            <ShoppingCart className="h-6 w-6" />
            {itemCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-green-600 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                {itemCount}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Filters Sidebar */}
        <div className="md:col-span-1">
          <div className="bg-white p-4 rounded-lg shadow space-y-4">
            {/* SOS Filter */}
            <div className="border border-red-200 rounded-lg p-3 bg-red-50">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sosOnly}
                  onChange={(e) => setSosOnly(e.target.checked)}
                  className="w-4 h-4 accent-red-600 cursor-pointer"
                />
                <div className="flex items-center gap-1.5">
                  <Zap className="h-4 w-4 text-red-600 flex-shrink-0" />
                  <span className="text-sm font-semibold text-red-700">SOS Providers Only</span>
                </div>
              </label>
              <p className="text-xs text-red-500 mt-1 ml-6">
                Show products from providers available for emergencies
              </p>
            </div>

            <MarketplaceFilters
              onFilterChange={handleFilterChange}
              onLocationChange={setUserLocation}
              categories={CATEGORIES}
              popularTags={popularTags}
              priceRange={priceRange}
              selectedCategories={selectedCategories}
              selectedTags={selectedTags}
              currentPriceRange={currentPriceRange}
            />
          </div>
        </div>

        {/* Product Grid */}
        <div className="md:col-span-3">
          {sosOnly && (
            <div className="mb-4 flex items-center gap-2 px-4 py-2.5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              <Zap className="h-4 w-4 flex-shrink-0" />
              <span>
                Showing products from <strong>{sosProviderIds.size}</strong> SOS-available provider{sosProviderIds.size !== 1 ? 's' : ''}
              </span>
            </div>
          )}
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-green-500"></div>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500 text-lg">No products found</p>
              <p className="text-sm text-gray-400 mt-1">
                Try adjusting your filters or search term
              </p>
            </div>
          ) : (
            <>
              <p className="text-xs text-gray-400 mb-3">{filteredProducts.length} product{filteredProducts.length !== 1 ? 's' : ''} found</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onExpand={() => setSelectedProduct(product)}
                    onSimilarItems={() => {
                      setSelectedCategories([product.category]);
                    }}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      <CartDrawer isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
      <ProductDetailModal
        product={selectedProduct}
        isOpen={!!selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onSimilarItems={(category) => {
          setSelectedCategories([category]);
          setSelectedProduct(null);
        }}
      />
    </div>
  );
};

export default Marketplace;
