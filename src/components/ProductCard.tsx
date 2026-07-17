import React, { useState } from 'react';
import { ShoppingCart, Heart, ChevronRight, Eye, Package, Truck } from 'lucide-react';
import { useCartStore } from '../store/cartStore';
import { toast } from 'sonner';

const currencySymbols: Record<string, string> = {
  NGN: '₦', USD: '$', GBP: '£', EUR: '€', GHS: 'GH₵', KES: 'KSh', ZAR: 'R',
};

interface Inventory {
  quantity: number;
  low_stock_threshold: number;
}

interface ProductCardProps {
  product: {
    id: string;
    name: string;
    description: string;
    price: number;
    currency?: string;
    category: string;
    image_url: string;
    inventory?: Inventory | Inventory[];
  };
  onExpand?: () => void;
  onSimilarItems?: () => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onExpand, onSimilarItems }) => {
  const { addItem, getItemQuantity } = useCartStore();
  const inCart = getItemQuantity(product.id);
  const symbol = currencySymbols[product.currency || 'NGN'] || product.currency || '₦';
  const [showShipping, setShowShipping] = useState(false);

  // Inventory may be returned as an array or single object by Supabase join
  const inv: Inventory | undefined = Array.isArray(product.inventory)
    ? product.inventory[0]
    : product.inventory;

  const isOutOfStock = inv ? inv.quantity === 0 : false;
  const isLowStock = inv ? inv.quantity > 0 && inv.quantity <= inv.low_stock_threshold : false;

  const stockBadge = () => {
    if (!inv) return null;
    if (isOutOfStock) return (
      <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-red-100 text-red-600">Out of stock</span>
    );
    if (isLowStock) return (
      <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-amber-100 text-amber-700">
        {inv.quantity} remaining
      </span>
    );
    return (
      <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-emerald-50 text-emerald-700">
        {inv.quantity} remaining
      </span>
    );
  };

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isOutOfStock) return;
    setShowShipping(true);
  };

  const confirmAdd = (e: React.MouseEvent, mode: 'pickup' | 'delivery') => {
    e.stopPropagation();
    addItem({
      ...product,
      shippingMode: mode,
      currency: product.currency || 'NGN',
      maxQuantity: inv?.quantity,
    } as any);
    toast.success(`${product.name} added to cart (${mode === 'pickup' ? 'Pick Up' : 'Delivery'})`);
    setShowShipping(false);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col group hover:shadow-md transition-shadow cursor-pointer">
      {/* Image */}
      <div className="relative h-44 overflow-hidden flex-shrink-0" onClick={onExpand}>
        <img
          src={product.image_url || 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=800&q=80'}
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <button
          className="absolute top-2 right-2 p-1.5 rounded-full bg-white/90 shadow hover:bg-white transition-colors"
          onClick={(e) => { e.stopPropagation(); toast.info('Feature coming soon!'); }}
        >
          <Heart className="h-4 w-4 text-gray-500" />
        </button>
        {/* Hover overlay */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center pointer-events-none">
          <div className="opacity-0 group-hover:opacity-100 transition-opacity bg-white/95 text-gray-700 text-xs font-medium px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow">
            <Eye className="h-3.5 w-3.5" /> View Details
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-col flex-1 p-4">
        {/* Category */}
        <div className="mb-2">
          <span className="text-xs font-medium text-green-700 bg-green-50 border border-green-100 px-2.5 py-0.5 rounded-full">
            {product.category}
          </span>
        </div>

        {/* Name */}
        <h3
          className="text-sm font-semibold text-gray-900 mb-1 line-clamp-2 leading-snug cursor-pointer hover:text-green-700 transition-colors"
          onClick={onExpand}
        >
          {product.name}
        </h3>

        {/* Description */}
        <p className="text-gray-500 text-xs leading-relaxed line-clamp-2 mb-3 flex-1">
          {product.description}
        </p>

        {/* Price + stock */}
        <div className="flex items-center gap-2 mb-3 flex-wrap">
          <span className="text-lg font-bold text-gray-900">
            {symbol}{product.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
          {stockBadge()}
        </div>

        {/* In-cart indicator */}
        {inCart > 0 && (
          <p className="text-xs text-green-600 font-medium mb-2">{inCart} in your cart</p>
        )}

        {/* Shipping picker or Add to Cart button */}
        {showShipping ? (
          <div className="space-y-2">
            <p className="text-xs font-medium text-gray-600 text-center">How will you receive this?</p>
            <div className="flex gap-2">
              <button
                onClick={(e) => confirmAdd(e, 'pickup')}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg border border-gray-200 text-xs font-medium text-gray-700 hover:border-green-500 hover:text-green-700 hover:bg-green-50 transition-colors"
              >
                <Package className="h-3.5 w-3.5" /> Pick Up
              </button>
              <button
                onClick={(e) => confirmAdd(e, 'delivery')}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg border border-gray-200 text-xs font-medium text-gray-700 hover:border-green-500 hover:text-green-700 hover:bg-green-50 transition-colors"
              >
                <Truck className="h-3.5 w-3.5" /> Delivery
              </button>
            </div>
            <button
              onClick={(e) => { e.stopPropagation(); setShowShipping(false); }}
              className="w-full text-center text-xs text-gray-400 hover:text-gray-600 py-1"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            onClick={handleAddToCart}
            disabled={isOutOfStock}
            className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              isOutOfStock
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : 'bg-green-600 hover:bg-green-700 text-white'
            }`}
          >
            <ShoppingCart className="h-4 w-4" />
            {isOutOfStock ? 'Out of Stock' : 'Add to Cart'}
          </button>
        )}

        {/* See similar items */}
        {!showShipping && (
          <button
            onClick={(e) => { e.stopPropagation(); onSimilarItems?.(); }}
            className="mt-2 w-full text-center text-xs text-gray-400 hover:text-green-600 transition-colors py-1 flex items-center justify-center gap-1"
          >
            See similar items <ChevronRight className="h-3 w-3" />
          </button>
        )}
      </div>
    </div>
  );
};
