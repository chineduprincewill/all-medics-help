import React from 'react';
import { X, ShoppingCart, Trash2, Plus, Minus, Package, Truck } from 'lucide-react';
import { useCartStore } from '../store/cartStore';
import { useNavigate } from 'react-router-dom';

const currencySymbols: Record<string, string> = {
  NGN: '₦', USD: '$', GBP: '£', EUR: '€', GHS: 'GH₵', KES: 'KSh', ZAR: 'R',
};

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ isOpen, onClose }) => {
  const { items, removeItem, updateQuantity, total, clearCart, itemCount } = useCartStore();
  const navigate = useNavigate();

  const handleCheckout = () => {
    onClose();
    navigate('/checkout');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div className="absolute inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={onClose} />

      <div className="fixed inset-y-0 right-0 flex max-w-full">
        <div className="w-screen max-w-md">
          <div className="flex h-full flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between px-4 py-6 sm:px-6 border-b border-gray-200">
              <h2 className="text-lg font-medium text-gray-900 flex items-center">
                <ShoppingCart className="h-6 w-6 mr-2" />
                Shopping Cart ({itemCount} {itemCount === 1 ? 'item' : 'items'})
              </h2>
              <button
                type="button"
                className="rounded-md text-gray-400 hover:text-gray-500"
                onClick={onClose}
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            {items.length === 0 ? (
              <div className="flex-1 px-4 py-6 sm:px-6">
                <div className="flex flex-col items-center justify-center h-full">
                  <ShoppingCart className="h-12 w-12 text-gray-400 mb-4" />
                  <p className="text-gray-500">Your cart is empty</p>
                  <button
                    onClick={() => {
                      onClose();
                      navigate('/marketplace');
                    }}
                    className="mt-4 text-green-600 hover:text-green-700"
                  >
                    Continue Shopping
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
                  <ul className="-my-6 divide-y divide-gray-200">
                    {items.map((item) => {
                      const symbol = currencySymbols[item.currency || 'NGN'] || item.currency || '₦';
                      const atMax = item.maxQuantity !== undefined && item.quantity >= item.maxQuantity;

                      return (
                        <li key={item.id} className="flex py-6">
                          <div className="h-24 w-24 flex-shrink-0 overflow-hidden rounded-md border border-gray-200">
                            <img
                              src={item.image_url}
                              alt={item.name}
                              className="h-full w-full object-cover object-center"
                            />
                          </div>

                          <div className="ml-4 flex flex-1 flex-col">
                            <div>
                              <div className="flex justify-between text-base font-medium text-gray-900">
                                <h3 className="pr-2 line-clamp-2">{item.name}</h3>
                                <p className="ml-4 whitespace-nowrap">
                                  {symbol}{(item.price * item.quantity).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                </p>
                              </div>
                              <div className="mt-1 flex items-center gap-2">
                                {item.shippingMode === 'delivery' ? (
                                  <span className="inline-flex items-center gap-1 text-xs text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                                    <Truck className="h-3 w-3" /> Delivery
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-xs text-gray-600 bg-gray-100 px-2 py-0.5 rounded-full">
                                    <Package className="h-3 w-3" /> Pick Up
                                  </span>
                                )}
                                {item.maxQuantity !== undefined && (
                                  <span className="text-xs text-gray-400">{item.maxQuantity} available</span>
                                )}
                              </div>
                            </div>
                            <div className="flex flex-1 items-end justify-between text-sm mt-2">
                              <div className="flex items-center border rounded-lg overflow-hidden">
                                <button
                                  onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                  className="p-2 hover:bg-gray-100 transition-colors"
                                >
                                  <Minus className="h-4 w-4" />
                                </button>
                                <span className="px-4 py-2 border-x text-sm font-medium min-w-[40px] text-center">
                                  {item.quantity}
                                </span>
                                <button
                                  onClick={() => {
                                    if (!atMax) updateQuantity(item.id, item.quantity + 1);
                                  }}
                                  disabled={atMax}
                                  className={`p-2 transition-colors ${atMax ? 'text-gray-300 cursor-not-allowed' : 'hover:bg-gray-100'}`}
                                  title={atMax ? 'Maximum stock reached' : undefined}
                                >
                                  <Plus className="h-4 w-4" />
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={() => removeItem(item.id)}
                                className="font-medium text-red-500 hover:text-red-600 transition-colors"
                              >
                                <Trash2 className="h-5 w-5" />
                              </button>
                            </div>
                            {atMax && (
                              <p className="text-xs text-amber-600 mt-1">Max stock reached</p>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="border-t border-gray-200 px-4 py-6 sm:px-6">
                  <div className="flex justify-between text-base font-medium text-gray-900 mb-1">
                    <p>Subtotal</p>
                    <p>
                      {/* Show combined total; for mixed currencies just show each line in checkout */}
                      {items.length > 0 && (() => {
                        const currencies = [...new Set(items.map(i => i.currency || 'NGN'))];
                        if (currencies.length === 1) {
                          const sym = currencySymbols[currencies[0]] || currencies[0];
                          return `${sym}${total.toLocaleString(undefined, { minimumFractionDigits: 2 })}`;
                        }
                        return items.map(i => {
                          const sym = currencySymbols[i.currency || 'NGN'] || i.currency || '₦';
                          return `${sym}${(i.price * i.quantity).toLocaleString(undefined, { minimumFractionDigits: 2 })}`;
                        }).join(' + ');
                      })()}
                    </p>
                  </div>
                  <p className="text-sm text-gray-500 mb-6">Shipping and taxes calculated at checkout.</p>
                  <div className="space-y-3">
                    <button
                      onClick={handleCheckout}
                      className="w-full flex justify-center items-center px-6 py-3 border border-transparent rounded-md shadow-sm text-base font-medium text-white bg-green-600 hover:bg-green-700 transition-colors"
                    >
                      Proceed to Checkout
                    </button>
                    <button
                      type="button"
                      onClick={clearCart}
                      className="w-full flex justify-center items-center px-6 py-3 border border-gray-300 rounded-md shadow-sm text-base font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors"
                    >
                      Clear Cart
                    </button>
                  </div>
                  <div className="mt-6 flex justify-center text-center text-sm text-gray-500">
                    <button
                      type="button"
                      className="font-medium text-green-600 hover:text-green-500"
                      onClick={() => {
                        onClose();
                        navigate('/marketplace');
                      }}
                    >
                      Continue Shopping <span aria-hidden="true">&rarr;</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
