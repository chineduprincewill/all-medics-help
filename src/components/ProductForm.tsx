import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { X, Upload, Trash2, Tag as TagIcon, Plus, Shield, BookOpen, Lock, Image as ImageIcon, MapPin, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { locationData } from '../lib/locationData';

interface HmoCoverage {
  id?: string;
  hmo_name: string;
  policy_category: string;
  notes: string;
  logo_url: string;
}

const currencies = [
  { code: 'NGN', symbol: '₦', label: 'NGN' },
  { code: 'USD', symbol: '$', label: 'USD' },
  { code: 'GBP', symbol: '£', label: 'GBP' },
  { code: 'EUR', symbol: '€', label: 'EUR' },
  { code: 'GHS', symbol: 'GH₵', label: 'GHS' },
  { code: 'KES', symbol: 'KSh', label: 'KES' },
  { code: 'ZAR', symbol: 'R', label: 'ZAR' },
];

interface ProductFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  editProduct?: {
    id: string;
    name: string;
    description: string;
    price: number;
    currency?: string;
    category: string;
    sku: string;
    brand: string;
    is_featured: boolean;
    image_url: string;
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
  };
}

const categories = [
  'Medicines and Vitamins',
  'Healthcare and Diets',
  'Equipment and Devices',
  'Reagents and Consumables'
];

const commonTags = [
  'Prescription',
  'Over-the-Counter',
  'Generic',
  'Brand Name',
  'Antibiotics',
  'Pain Relief',
  'Chronic Care',
  'Emergency',
  'Pediatric',
  'Geriatric',
  'Diabetes',
  'Heart Health',
  'Respiratory',
  'Supplements'
];

const dosageForms = [
  'Tablet',
  'Capsule',
  'Liquid',
  'Injection',
  'Cream',
  'Ointment',
  'Gel',
  'Powder',
  'Spray',
  'Patch',
  'Other'
];

const inputCls = 'mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring-green-500 text-sm';

export const ProductForm: React.FC<ProductFormProps> = ({
  isOpen,
  onClose,
  onSuccess,
  editProduct
}) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    category: '',
    sku: '',
    brand: '',
    is_featured: false,
    image_url: '',
    quantity: '0',
    low_stock_threshold: '5',
    dosage_form: '',
    country_manufactured: '',
    manufacturer: '',
    manufacturer_address: '',
    distributor: '',
    distributor_address: '',
    registration_number: '',
    lot_number: '',
    expiry_date: '',
    verification_url: '',
    currency: 'NGN',
    continent: '',
    country: '',
    state: '',
    region: '',
    city: '',
    district: '',
    latitude: '',
    longitude: '',
    tags: [] as string[],
    customTag: ''
  });

  const [hmoCoverages, setHmoCoverages] = useState<HmoCoverage[]>([]);
  const [loading, setLoading] = useState(false);
  const [geolocating, setGeolocating] = useState(false);
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [galleryFiles, setGalleryFiles] = useState<{ file: File; preview: string }[]>([]);
  const [manualFile, setManualFile] = useState<File | null>(null);
  const [manualUrl, setManualUrl] = useState('');
  const [manualIsPaid, setManualIsPaid] = useState(false);
  const [manualPassword, setManualPassword] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');

  // Compute available location options from formData directly
  const availableCountries = formData.continent ? locationData.countries[formData.continent] || [] : [];
  const availableStates = formData.country ? locationData.states[formData.country] || [] : [];
  const availableRegions = formData.state ? locationData.regions[formData.state] || [] : [];
  const availableCities = formData.region ? locationData.cities[formData.region] || [] : [];
  const availableDistricts = formData.city ? locationData.districts[formData.city] || [] : [];

  const handleTagSelect = (tag: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.includes(tag)
        ? prev.tags.filter(t => t !== tag)
        : [...prev.tags, tag]
    }));
  };

  const handleUseCurrentLocation = () => {
    if (!('geolocation' in navigator)) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }
    setGeolocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setFormData(prev => ({
          ...prev,
          latitude: position.coords.latitude.toFixed(6),
          longitude: position.coords.longitude.toFixed(6),
        }));
        toast.success('Location detected and filled in');
        setGeolocating(false);
      },
      (error) => {
        toast.error('Could not get your location. Please allow location access.');
        setGeolocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleAddCustomTag = () => {
    if (formData.customTag && !formData.tags.includes(formData.customTag)) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, prev.customTag],
        customTag: ''
      }));
    }
  };

  const handleRemoveTag = (tag: string) => {
    setFormData(prev => ({ ...prev, tags: prev.tags.filter(t => t !== tag) }));
  };

  const addHmoCoverage = () => {
    setHmoCoverages(prev => [...prev, { hmo_name: '', policy_category: '', notes: '', logo_url: '' }]);
  };

  const updateHmoCoverage = (index: number, field: keyof HmoCoverage, value: string) => {
    setHmoCoverages(prev => prev.map((c, i) => i === index ? { ...c, [field]: value } : c));
  };

  const removeHmoCoverage = (index: number) => {
    setHmoCoverages(prev => prev.filter((_, i) => i !== index));
  };

  useEffect(() => {
    if (editProduct) {
      setFormData({
        name: editProduct.name,
        description: editProduct.description,
        price: editProduct.price.toString(),
        category: editProduct.category,
        sku: editProduct.sku || '',
        brand: editProduct.brand || '',
        is_featured: editProduct.is_featured,
        image_url: editProduct.image_url,
        quantity: '0',
        low_stock_threshold: '5',
        dosage_form: editProduct.dosage_form || '',
        country_manufactured: editProduct.country_manufactured || '',
        manufacturer: editProduct.manufacturer || '',
        manufacturer_address: editProduct.manufacturer_address || '',
        distributor: editProduct.distributor || '',
        distributor_address: editProduct.distributor_address || '',
        registration_number: editProduct.registration_number || '',
        lot_number: editProduct.lot_number || '',
        expiry_date: editProduct.expiry_date || '',
        verification_url: editProduct.verification_url || '',
        currency: editProduct.currency || 'NGN',
        continent: editProduct.continent || '',
        country: editProduct.country || '',
        state: editProduct.state || '',
        region: editProduct.region || '',
        city: editProduct.city || '',
        district: editProduct.district || '',
        latitude: '',
        longitude: '',
        latitude: (editProduct as any).latitude?.toString() || '',
        longitude: (editProduct as any).longitude?.toString() || '',
        tags: editProduct.tags || [],
        customTag: ''
      });
      setImagePreview(editProduct.image_url);
      setGalleryImages(editProduct.gallery_images || []);
      setManualUrl(editProduct.user_manual_url || '');
      setManualIsPaid(editProduct.user_manual_is_paid || false);

      // Load existing HMO coverage
      supabase
        .from('product_hmo_coverage')
        .select('id, hmo_name, policy_category, notes')
        .eq('product_id', editProduct.id)
        .then(({ data }) => {
          if (data) setHmoCoverages(data.map(r => ({ id: r.id, hmo_name: r.hmo_name, policy_category: r.policy_category, notes: r.notes || '', logo_url: (r as any).logo_url || '' })));
        });

      // Load existing inventory threshold
      supabase
        .from('product_inventory')
        .select('low_stock_threshold')
        .eq('product_id', editProduct.id)
        .maybeSingle()
        .then(({ data }) => {
          if (data) setFormData(prev => ({ ...prev, low_stock_threshold: data.low_stock_threshold.toString() }));
        });
    }
  }, [editProduct]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const uploadImage = async (file: File): Promise<string> => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Math.random()}.${fileExt}`;
    const filePath = `product-images/${fileName}`;
    const { error } = await supabase.storage.from('products').upload(filePath, file);
    if (error) throw error;
    return supabase.storage.from('products').getPublicUrl(filePath).data.publicUrl;
  };

  const uploadFile = async (file: File, folder: string): Promise<string> => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${fileExt}`;
    const filePath = `${folder}/${fileName}`;
    const { error } = await supabase.storage.from('products').upload(filePath, file);
    if (error) throw error;
    return supabase.storage.from('products').getPublicUrl(filePath).data.publicUrl;
  };

  const handleGalleryAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    files.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setGalleryFiles(prev => [...prev, { file, preview: reader.result as string }]);
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const removeGalleryFile = (index: number) => {
    setGalleryFiles(prev => prev.filter((_, i) => i !== index));
  };

  const removeGalleryUrl = (index: number) => {
    setGalleryImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleManualFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setManualFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);

      let imageUrl = formData.image_url;
      if (imageFile) imageUrl = await uploadImage(imageFile);

      // Upload new gallery images
      const newGalleryUrls = await Promise.all(
        galleryFiles.map(({ file }) => uploadFile(file, 'product-gallery'))
      );
      const allGalleryImages = [...galleryImages, ...newGalleryUrls];

      // Upload user manual if a new file was selected
      let finalManualUrl = manualUrl;
      if (manualFile) finalManualUrl = await uploadFile(manualFile, 'product-manuals');

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const productData = {
        name: formData.name,
        description: formData.description,
        price: parseFloat(formData.price),
        category: formData.category,
        sku: formData.sku || null,
        brand: formData.brand || null,
        is_featured: formData.is_featured,
        image_url: imageUrl || null,
        provider_id: user.id,
        is_published: true,
        dosage_form: formData.dosage_form || null,
        country_manufactured: formData.country_manufactured || null,
        manufacturer: formData.manufacturer || null,
        manufacturer_address: formData.manufacturer_address || null,
        distributor: formData.distributor || null,
        distributor_address: formData.distributor_address || null,
        registration_number: formData.registration_number || null,
        lot_number: formData.lot_number || null,
        expiry_date: formData.expiry_date || null,
        verification_url: formData.verification_url || null,
        currency: formData.currency,
        continent: formData.continent || null,
        country: formData.country || null,
        state: formData.state || null,
        region: formData.region || null,
        city: formData.city || null,
        district: formData.district || null,
        latitude: formData.latitude ? parseFloat(formData.latitude) : null,
        longitude: formData.longitude ? parseFloat(formData.longitude) : null,
        gallery_images: allGalleryImages,
        user_manual_url: finalManualUrl || null,
        user_manual_is_paid: manualIsPaid,
        user_manual_password: (manualIsPaid && manualPassword) ? manualPassword : null,
        tags: formData.tags
      };

      let productId: string;

      if (editProduct) {
        const { error } = await supabase
          .from('products')
          .update(productData)
          .eq('id', editProduct.id);
        if (error) throw error;
        productId = editProduct.id;

        // Update inventory threshold; if no inventory row exists yet, create one
        const { data: existingInv } = await supabase
          .from('product_inventory')
          .select('id, quantity')
          .eq('product_id', productId)
          .maybeSingle();
        if (existingInv) {
          await supabase
            .from('product_inventory')
            .update({ low_stock_threshold: parseInt(formData.low_stock_threshold) })
            .eq('product_id', productId);
        } else {
          await supabase
            .from('product_inventory')
            .insert({ product_id: productId, quantity: parseInt(formData.quantity), low_stock_threshold: parseInt(formData.low_stock_threshold) });
        }
      } else {
        const { data: product, error } = await supabase
          .from('products')
          .insert([productData])
          .select()
          .single();
        if (error) throw error;
        productId = product.id;

        const { error: inventoryError } = await supabase
          .from('product_inventory')
          .insert([{
            product_id: productId,
            quantity: parseInt(formData.quantity),
            low_stock_threshold: parseInt(formData.low_stock_threshold)
          }]);
        if (inventoryError) throw inventoryError;
      }

      // Sync HMO coverage
      const validCoverages = hmoCoverages.filter(c => c.hmo_name.trim() && c.policy_category.trim());

      if (editProduct) {
        // Delete rows not in the current list
        const keepIds = validCoverages.filter(c => c.id).map(c => c.id!);
        if (keepIds.length > 0) {
          await supabase.from('product_hmo_coverage')
            .delete()
            .eq('product_id', productId)
            .not('id', 'in', `(${keepIds.join(',')})`);
        } else {
          await supabase.from('product_hmo_coverage').delete().eq('product_id', productId);
        }

        // Upsert remaining
        for (const coverage of validCoverages) {
          if (coverage.id) {
            await supabase.from('product_hmo_coverage')
              .update({ hmo_name: coverage.hmo_name, policy_category: coverage.policy_category, notes: coverage.notes, logo_url: coverage.logo_url || null, updated_at: new Date().toISOString() })
              .eq('id', coverage.id);
          } else {
            await supabase.from('product_hmo_coverage')
              .insert({ product_id: productId, hmo_name: coverage.hmo_name, policy_category: coverage.policy_category, notes: coverage.notes, logo_url: coverage.logo_url || null });
          }
        }
      } else if (validCoverages.length > 0) {
        const { error: covErr } = await supabase.from('product_hmo_coverage').insert(
          validCoverages.map(c => ({ product_id: productId, hmo_name: c.hmo_name, policy_category: c.policy_category, notes: c.notes, logo_url: c.logo_url || null }))
        );
        if (covErr) console.error('HMO coverage save error:', covErr);
      }

      toast.success(`Product ${editProduct ? 'updated' : 'created'} successfully`);
      onSuccess();
      onClose();
    } catch (error: any) {
      console.error('Error saving product:', error);
      toast.error(error?.message || 'Failed to save product');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 py-8">
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={onClose} />

        <div className="relative bg-white rounded-xl max-w-4xl w-full shadow-2xl">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">
              {editProduct ? 'Edit Product' : 'Add New Product'}
            </h2>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="p-6 max-h-[80vh] overflow-y-auto">
            <form onSubmit={handleSubmit} className="space-y-6">

              {/* Basic Information */}
              <section className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Basic Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Product Name</label>
                    <input type="text" required className={inputCls} value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Category</label>
                    <select required className={inputCls} value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}>
                      <option value="">Select a category</option>
                      {categories.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">SKU</label>
                    <input type="text" required className={inputCls} value={formData.sku}
                      onChange={(e) => setFormData({ ...formData, sku: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Brand</label>
                    <input type="text" required className={inputCls} value={formData.brand}
                      onChange={(e) => setFormData({ ...formData, brand: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Price</label>
                    <div className="mt-1 flex rounded-md shadow-sm">
                      <select
                        className="rounded-l-md border border-r-0 border-gray-300 bg-gray-50 px-3 py-2 text-sm text-gray-700 focus:border-green-500 focus:ring-green-500"
                        value={formData.currency}
                        onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                      >
                        {currencies.map(c => (
                          <option key={c.code} value={c.code}>{c.label}</option>
                        ))}
                      </select>
                      <input
                        type="number"
                        required
                        min="0"
                        step="0.01"
                        className="flex-1 rounded-r-md border border-gray-300 focus:border-green-500 focus:ring-green-500 text-sm px-3 py-2"
                        value={formData.price}
                        onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                        placeholder="0.00"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      {editProduct ? 'Initial Quantity' : 'Initial Quantity'}
                      {editProduct && <span className="text-xs text-gray-400 font-normal ml-1">(use Restock to add more)</span>}
                    </label>
                    <input type="number" required={!editProduct} min="0" className={inputCls} value={formData.quantity}
                      disabled={!!editProduct}
                      onChange={(e) => setFormData({ ...formData, quantity: e.target.value })} />
                  </div>

                  {/* Tags */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Tags</label>
                    <div className="space-y-2">
                      <div className="flex flex-wrap gap-2">
                        {commonTags.map(tag => (
                          <button key={tag} type="button" onClick={() => handleTagSelect(tag)}
                            className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                              formData.tags.includes(tag)
                                ? 'bg-green-100 text-green-800 border border-green-300'
                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-transparent'
                            }`}>
                            <TagIcon className="h-3 w-3 mr-1" />{tag}
                          </button>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <input type="text" placeholder="Add custom tag..."
                          className="flex-1 rounded-md border-gray-300 shadow-sm focus:border-green-500 focus:ring-green-500 text-sm"
                          value={formData.customTag}
                          onChange={(e) => setFormData(prev => ({ ...prev, customTag: e.target.value }))}
                          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddCustomTag(); } }} />
                        <button type="button" onClick={handleAddCustomTag}
                          className="px-3 py-1.5 bg-green-600 text-white rounded-md hover:bg-green-700 text-sm">Add</button>
                      </div>
                      {formData.tags.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {formData.tags.map(tag => (
                            <span key={tag} className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                              {tag}
                              <button type="button" onClick={() => handleRemoveTag(tag)} className="ml-1.5 text-green-600 hover:text-green-800">×</button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </section>

              {/* Product Details */}
              <section className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Product Details</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Description</label>
                    <textarea rows={3} required className={inputCls} value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Dosage Form <span className="text-gray-400 font-normal">(optional)</span></label>
                      <select className={inputCls} value={formData.dosage_form}
                        onChange={(e) => setFormData({ ...formData, dosage_form: e.target.value })}>
                        <option value="">Select dosage form</option>
                        {dosageForms.map(f => <option key={f} value={f}>{f}</option>)}
                      </select>
                    </div>
                  </div>
                </div>
              </section>

              {/* Location Information */}
              <section className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Location Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Continent</label>
                    <select className={inputCls} value={formData.continent}
                      onChange={(e) => {
                        setFormData(prev => ({ ...prev, continent: e.target.value, country: '', state: '', region: '', city: '', district: '' }));
                      }}>
                      <option value="">Select Continent</option>
                      {locationData.continents.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  {availableCountries.length > 0 && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Country</label>
                      <select className={inputCls} value={formData.country}
                        onChange={(e) => {
                          setFormData(prev => ({ ...prev, country: e.target.value, state: '', region: '', city: '', district: '' }));
                        }}>
                        <option value="">Select Country</option>
                        {availableCountries.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                  )}
                  {availableStates.length > 0 && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700">State/Province</label>
                      <select className={inputCls} value={formData.state}
                        onChange={(e) => {
                          setFormData(prev => ({ ...prev, state: e.target.value, region: '', city: '', district: '' }));
                        }}>
                        <option value="">Select State</option>
                        {availableStates.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  )}
                  {availableRegions.length > 0 && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Region</label>
                      <select className={inputCls} value={formData.region}
                        onChange={(e) => {
                          setFormData(prev => ({ ...prev, region: e.target.value, city: '', district: '' }));
                        }}>
                        <option value="">Select Region</option>
                        {availableRegions.map(r => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </div>
                  )}
                  {availableCities.length > 0 && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700">City</label>
                      <select className={inputCls} value={formData.city}
                        onChange={(e) => {
                          setFormData(prev => ({ ...prev, city: e.target.value, district: '' }));
                        }}>
                        <option value="">Select City</option>
                        {availableCities.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                  )}
                  {availableDistricts.length > 0 && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700">District</label>
                      <select className={inputCls} value={formData.district}
                        onChange={(e) => {
                          setFormData(prev => ({ ...prev, district: e.target.value }));
                        }}>
                        <option value="">Select District</option>
                        {availableDistricts.map(d => <option key={d} value={d}>{d}</option>)}
                      </select>
                    </div>
                  )}
                  <div className="md:col-span-2">
                    <button
                      type="button"
                      onClick={handleUseCurrentLocation}
                      disabled={geolocating}
                      className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-green-700 border border-green-300 bg-green-50 rounded-md hover:bg-green-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {geolocating ? <Loader2 className="h-4 w-4 animate-spin" /> : <MapPin className="h-4 w-4" />}
                      {geolocating ? 'Detecting location...' : 'Use Current Location'}
                    </button>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Latitude</label>
                    <input type="number" step="0.000001" className={inputCls} value={formData.latitude}
                      onChange={(e) => setFormData({ ...formData, latitude: e.target.value })} placeholder="e.g. 6.5244" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Longitude</label>
                    <input type="number" step="0.000001" className={inputCls} value={formData.longitude}
                      onChange={(e) => setFormData({ ...formData, longitude: e.target.value })} placeholder="e.g. 3.3792" />
                  </div>
                </div>
              </section>

              {/* Manufacturing Information */}
              <section className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Manufacturing Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Country of Manufacture</label>
                    <input type="text" required className={inputCls} value={formData.country_manufactured}
                      onChange={(e) => setFormData({ ...formData, country_manufactured: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Manufacturer</label>
                    <input type="text" required className={inputCls} value={formData.manufacturer}
                      onChange={(e) => setFormData({ ...formData, manufacturer: e.target.value })} />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700">Manufacturer Address</label>
                    <textarea required rows={2} className={inputCls} value={formData.manufacturer_address}
                      onChange={(e) => setFormData({ ...formData, manufacturer_address: e.target.value })} />
                  </div>
                </div>
              </section>

              {/* Distribution Information */}
              <section className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Distribution Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Distributor</label>
                    <input type="text" required className={inputCls} value={formData.distributor}
                      onChange={(e) => setFormData({ ...formData, distributor: e.target.value })} />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700">Distributor Address</label>
                    <textarea required rows={2} className={inputCls} value={formData.distributor_address}
                      onChange={(e) => setFormData({ ...formData, distributor_address: e.target.value })} />
                  </div>
                </div>
              </section>

              {/* Regulatory Information */}
              <section className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Regulatory Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Registration Number</label>
                    <input type="text" required className={inputCls} value={formData.registration_number}
                      onChange={(e) => setFormData({ ...formData, registration_number: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Lot Number</label>
                    <input type="text" required className={inputCls} value={formData.lot_number}
                      onChange={(e) => setFormData({ ...formData, lot_number: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Expiry Date</label>
                    <input type="date" required className={inputCls} value={formData.expiry_date}
                      onChange={(e) => setFormData({ ...formData, expiry_date: e.target.value })}
                      min={new Date().toISOString().split('T')[0]} />
                  </div>
                  <div className="md:col-span-3">
                    <label className="block text-sm font-medium text-gray-700">
                      Verification URL <span className="text-gray-400 font-normal">(optional — link to regulatory body verification page)</span>
                    </label>
                    <input type="url" className={inputCls} value={formData.verification_url}
                      onChange={(e) => setFormData({ ...formData, verification_url: e.target.value })}
                      placeholder="https://www.nafdac.gov.ng/verify/..." />
                  </div>
                </div>
              </section>

              {/* HMO Coverage */}
              <section className="bg-gray-50 p-4 rounded-lg">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Shield className="h-4 w-4 text-blue-600" />
                    <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">HMO Coverage</h3>
                  </div>
                  <button type="button" onClick={addHmoCoverage}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm font-medium transition-colors">
                    <Plus className="h-3.5 w-3.5" /> Add HMO
                  </button>
                </div>

                {hmoCoverages.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-4 border-2 border-dashed border-gray-200 rounded-lg">
                    No HMO coverage added. Click "Add HMO" to indicate which HMOs cover this product.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {hmoCoverages.map((coverage, index) => (
                      <div key={index} className="p-3 bg-white border border-gray-200 rounded-lg space-y-3">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {/* HMO Logo */}
                          <div className="md:col-span-2 flex items-center gap-3">
                            {coverage.logo_url && (
                              <img src={coverage.logo_url} alt="HMO logo"
                                className="h-10 w-10 rounded-full object-contain border border-gray-200 bg-white flex-shrink-0"
                                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                            )}
                            <div className="flex-1">
                              <label className="block text-xs font-medium text-gray-600 mb-1">HMO Logo URL <span className="text-gray-400 font-normal">(optional)</span></label>
                              <input type="url"
                                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm"
                                value={coverage.logo_url} placeholder="https://example.com/hmo-logo.png"
                                onChange={(e) => updateHmoCoverage(index, 'logo_url', e.target.value)} />
                            </div>
                          </div>
                          {/* HMO Name */}
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">HMO Name</label>
                            <input type="text"
                              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm"
                              value={coverage.hmo_name} placeholder="e.g. NHIS, Hygeia, Reliance..."
                              onChange={(e) => updateHmoCoverage(index, 'hmo_name', e.target.value)} />
                          </div>
                          {/* Policy Category - free text */}
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">Policy Category</label>
                            <input type="text"
                              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm"
                              value={coverage.policy_category} placeholder="e.g. Essential Drugs, Chronic Care..."
                              onChange={(e) => updateHmoCoverage(index, 'policy_category', e.target.value)} />
                          </div>
                          {/* Notes */}
                          <div className="md:col-span-2">
                            <label className="block text-xs font-medium text-gray-600 mb-1">Notes <span className="text-gray-400 font-normal">(optional)</span></label>
                            <input type="text"
                              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm"
                              value={coverage.notes} placeholder="Any additional coverage details..."
                              onChange={(e) => updateHmoCoverage(index, 'notes', e.target.value)} />
                          </div>
                        </div>
                        <div className="flex justify-end">
                          <button type="button" onClick={() => removeHmoCoverage(index)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-red-600 hover:bg-red-50 rounded-md transition-colors text-xs font-medium">
                            <Trash2 className="h-3.5 w-3.5" /> Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Product Images */}
              <section className="bg-gray-50 p-4 rounded-lg space-y-5">
                <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide flex items-center gap-2">
                  <ImageIcon className="h-4 w-4" /> Product Images
                </h3>

                {/* Thumbnail / Main Image */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Marketplace Thumbnail <span className="text-gray-400 font-normal">(main image shown on product card)</span>
                  </label>
                  <div className="flex justify-center px-6 pt-4 pb-5 border-2 border-gray-300 border-dashed rounded-md">
                    <div className="space-y-1 text-center">
                      {imagePreview ? (
                        <div className="relative inline-block">
                          <img src={imagePreview} alt="Thumbnail preview" className="mx-auto h-28 w-28 object-cover rounded-md" />
                          <button type="button"
                            onClick={() => { setImageFile(null); setImagePreview(''); setFormData(prev => ({ ...prev, image_url: '' })); }}
                            className="absolute -top-2 -right-2 bg-red-100 rounded-full p-1 text-red-600 hover:text-red-700">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <Upload className="mx-auto h-8 w-8 text-gray-400" />
                          <div className="flex text-sm text-gray-600 justify-center">
                            <label htmlFor="thumbnail-upload"
                              className="cursor-pointer font-medium text-green-600 hover:text-green-500">
                              <span>Upload thumbnail</span>
                              <input id="thumbnail-upload" type="file" className="sr-only" accept="image/*" onChange={handleImageChange} />
                            </label>
                          </div>
                          <p className="text-xs text-gray-400">PNG, JPG up to 10MB</p>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Gallery Images */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Additional Views <span className="text-gray-400 font-normal">(multiple angles, packaging, etc.)</span>
                  </label>
                  <div className="flex flex-wrap gap-3 mb-3">
                    {/* Existing gallery images */}
                    {galleryImages.map((url, i) => (
                      <div key={`existing-${i}`} className="relative">
                        <img src={url} alt={`View ${i + 1}`} className="h-20 w-20 object-cover rounded-md border border-gray-200" />
                        <button type="button" onClick={() => removeGalleryUrl(i)}
                          className="absolute -top-1.5 -right-1.5 bg-red-100 rounded-full p-0.5 text-red-600 hover:text-red-700">
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                    {/* New files to upload */}
                    {galleryFiles.map((item, i) => (
                      <div key={`new-${i}`} className="relative">
                        <img src={item.preview} alt={`New view ${i + 1}`} className="h-20 w-20 object-cover rounded-md border border-green-300" />
                        <button type="button" onClick={() => removeGalleryFile(i)}
                          className="absolute -top-1.5 -right-1.5 bg-red-100 rounded-full p-0.5 text-red-600 hover:text-red-700">
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                    {/* Add button */}
                    <label className="h-20 w-20 flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-md cursor-pointer hover:border-green-400 transition-colors text-gray-400 hover:text-green-500">
                      <Plus className="h-5 w-5" />
                      <span className="text-xs mt-1">Add</span>
                      <input type="file" multiple accept="image/*" className="sr-only" onChange={handleGalleryAdd} />
                    </label>
                  </div>
                </div>
              </section>

              {/* User Manual */}
              <section className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide flex items-center gap-2 mb-4">
                  <BookOpen className="h-4 w-4 text-gray-600" /> User Manual
                </h3>
                <div className="space-y-4">
                  {/* Upload or show current */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Manual File <span className="text-gray-400 font-normal">(PDF, DOCX)</span></label>
                    {manualUrl && !manualFile ? (
                      <div className="flex items-center gap-3 p-3 bg-white border border-gray-200 rounded-md">
                        <BookOpen className="h-5 w-5 text-blue-500 flex-shrink-0" />
                        <a href={manualUrl} target="_blank" rel="noopener noreferrer"
                          className="text-sm text-blue-600 hover:underline truncate flex-1">
                          Current manual
                        </a>
                        <button type="button" onClick={() => setManualUrl('')}
                          className="text-red-500 hover:text-red-700 text-xs">Remove</button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3">
                        <label className="flex-1 flex items-center gap-2 cursor-pointer px-4 py-2.5 border border-gray-300 rounded-md bg-white hover:bg-gray-50 text-sm text-gray-600 transition-colors">
                          <Upload className="h-4 w-4 text-gray-400" />
                          {manualFile ? manualFile.name : 'Choose file...'}
                          <input type="file" className="sr-only" accept=".pdf,.doc,.docx" onChange={handleManualFileChange} />
                        </label>
                        {manualFile && (
                          <button type="button" onClick={() => setManualFile(null)} className="text-red-500 hover:text-red-700">
                            <X className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Free / Paid toggle */}
                  {(manualUrl || manualFile) && (
                    <div className="flex items-center gap-4">
                      <span className="text-sm font-medium text-gray-700">Download type:</span>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="radio" name="manual_type" checked={!manualIsPaid}
                          onChange={() => setManualIsPaid(false)}
                          className="accent-green-600" />
                        <span className="text-sm text-gray-700">Free download</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="radio" name="manual_type" checked={manualIsPaid}
                          onChange={() => setManualIsPaid(true)}
                          className="accent-green-600" />
                        <div className="flex items-center gap-1 text-sm text-gray-700">
                          <Lock className="h-3.5 w-3.5 text-amber-500" /> Password-protected
                        </div>
                      </label>
                    </div>
                  )}

                  {/* Password field */}
                  {manualIsPaid && (manualUrl || manualFile) && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Download Password <span className="text-gray-400 font-normal">(users must enter this to download)</span>
                      </label>
                      <input type="text" className={inputCls} value={manualPassword}
                        onChange={(e) => setManualPassword(e.target.value)}
                        placeholder="Set a password for this manual..." />
                    </div>
                  )}
                </div>
              </section>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={onClose}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={loading}
                  className={`px-5 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 transition-colors ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}>
                  {loading ? 'Saving...' : editProduct ? 'Update Product' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
