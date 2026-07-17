import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image_url: string;
  category: string;
  description: string;
  currency?: string;
  shippingMode?: 'pickup' | 'delivery';
  maxQuantity?: number;
}

interface CartState {
  items: CartItem[];
  addItem: (item: Omit<CartItem, 'quantity'>) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  total: number;
  itemCount: number;
  getItemQuantity: (id: string) => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],

      addItem: (item) => set((state) => {
        const existingItem = state.items.find((i) => i.id === item.id);
        if (existingItem) {
          const newQty = existingItem.quantity + 1;
          const capped = item.maxQuantity !== undefined ? Math.min(newQty, item.maxQuantity) : newQty;
          return {
            items: state.items.map((i) =>
              i.id === item.id ? { ...i, quantity: capped, maxQuantity: item.maxQuantity } : i
            ),
          };
        }
        return { items: [...state.items, { ...item, quantity: 1 }] };
      }),

      removeItem: (id) =>
        set((state) => ({
          items: state.items.filter((item) => item.id !== id),
        })),

      updateQuantity: (id, quantity) =>
        set((state) => {
          const item = state.items.find((i) => i.id === id);
          const safeQty =
            item?.maxQuantity !== undefined
              ? Math.min(quantity, item.maxQuantity)
              : quantity;
          return {
            items:
              safeQty === 0
                ? state.items.filter((i) => i.id !== id)
                : state.items.map((i) =>
                    i.id === id ? { ...i, quantity: safeQty } : i
                  ),
          };
        }),

      clearCart: () => set({ items: [] }),

      get total() {
        return get().items.reduce(
          (sum, item) => sum + item.price * item.quantity,
          0
        );
      },

      get itemCount() {
        return get().items.reduce(
          (sum, item) => sum + item.quantity,
          0
        );
      },

      getItemQuantity: (id) => {
        const item = get().items.find((item) => item.id === id);
        return item?.quantity || 0;
      },
    }),
    {
      name: 'cart-storage',
    }
  )
);
