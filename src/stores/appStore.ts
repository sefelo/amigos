import { create } from 'zustand';
import type { User, Settings, CartItem, Category, Product, Customer, Table } from '../types';

interface AppState {
  user: User | null;
  settings: Settings | null;
  theme: 'light' | 'dark';
  cart: CartItem[];
  categories: Category[];
  products: Product[];
  customers: Customer[];
  tables: Table[];
  selectedCategory: number | null;
  orderType: 'dine-in' | 'takeaway' | 'delivery';
  selectedTable: number | null;
  selectedCustomer: number | null;
  deliveryInfo: { name: string; phone: string; address: string; driver: string; fee: number };
  discount: number;
  discountType: 'fixed' | 'percent';
  loyaltyPointsRedeemed: number;

  setUser: (user: User | null) => void;
  setSettings: (settings: Settings) => void;
  setTheme: (theme: 'light' | 'dark') => void;
  setCategories: (categories: Category[]) => void;
  setProducts: (products: Product[]) => void;
  setCustomers: (customers: Customer[]) => void;
  setTables: (tables: Table[]) => void;
  setSelectedCategory: (id: number | null) => void;
  setOrderType: (type: 'dine-in' | 'takeaway' | 'delivery') => void;
  setSelectedTable: (id: number | null) => void;
  setSelectedCustomer: (id: number | null) => void;
  setDeliveryInfo: (info: Partial<AppState['deliveryInfo']>) => void;
  setDiscount: (amount: number, type?: 'fixed' | 'percent') => void;
  setLoyaltyPointsRedeemed: (points: number) => void;

  addToCart: (item: CartItem) => void;
  updateCartItem: (id: string, updates: Partial<CartItem>) => void;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  user: null,
  settings: null,
  theme: 'light',
  cart: [],
  categories: [],
  products: [],
  customers: [],
  tables: [],
  selectedCategory: null,
  orderType: 'dine-in',
  selectedTable: null,
  selectedCustomer: null,
  deliveryInfo: { name: '', phone: '', address: '', driver: '', fee: 0 },
  discount: 0,
  discountType: 'fixed',
  loyaltyPointsRedeemed: 0,

  setUser: (user) => set({ user }),
  setSettings: (settings) => set({ settings, theme: 'light' }),
  setTheme: (theme) => set({ theme }),
  setCategories: (categories) => set({ categories }),
  setProducts: (products) => set({ products }),
  setCustomers: (customers) => set({ customers }),
  setTables: (tables) => set({ tables }),
  setSelectedCategory: (id) => set({ selectedCategory: id }),
  setOrderType: (type) => set({ orderType: type }),
  setSelectedTable: (id) => set({ selectedTable: id }),
  setSelectedCustomer: (id) => set({ selectedCustomer: id }),
  setDeliveryInfo: (info) => set({ deliveryInfo: { ...get().deliveryInfo, ...info } }),
  setDiscount: (amount, type) => set({ discount: amount, ...(type ? { discountType: type } : {}) }),
  setLoyaltyPointsRedeemed: (points) => set({ loyaltyPointsRedeemed: points }),

  addToCart: (item) => set({ cart: [...get().cart, item] }),
  updateCartItem: (id, updates) =>
    set({ cart: get().cart.map((i) => (i.id === id ? { ...i, ...updates } : i)) }),
  removeFromCart: (id) => set({ cart: get().cart.filter((i) => i.id !== id) }),
  clearCart: () => set({
    cart: [],
    discount: 0,
    loyaltyPointsRedeemed: 0,
    selectedTable: null,
    deliveryInfo: { name: '', phone: '', address: '', driver: '', fee: 0 },
  }),
}));

export function getCartTotals(cart: CartItem[], settings: Settings, discount: number, discountType: 'fixed' | 'percent', deliveryFee: number, loyaltyPointsRedeemed = 0) {
  const subtotal = cart.reduce((sum, item) => {
    const extrasTotal = item.extras.reduce((s, e) => s + e.price, 0);
    return sum + (item.unit_price + extrasTotal) * item.quantity;
  }, 0);

  const costTotal = cart.reduce((sum, item) => sum + item.cost_price * item.quantity, 0);

  let discountAmount = discountType === 'percent' ? subtotal * (discount / 100) : discount;
  const loyaltyDiscount = loyaltyPointsRedeemed / 100; // 100 points = $1 off
  discountAmount = Math.min(discountAmount + loyaltyDiscount, subtotal);

  const afterDiscount = subtotal - discountAmount + deliveryFee;
  const tax = afterDiscount * (settings.tax_rate / 100);
  const totalUsd = afterDiscount + tax;
  const totalLbp = totalUsd * settings.exchange_rate;

  return { subtotal, costTotal, discountAmount, loyaltyDiscount, tax, totalUsd, totalLbp, deliveryFee };
}
