export interface User {
  id: number;
  username: string;
  role: 'admin' | 'manager' | 'cashier';
  name: string;
}

export interface Category {
  id: number;
  name: string;
  sort_order: number;
}

export interface Product {
  id: number;
  name: string;
  category_id: number;
  category_name?: string;
  cost_price: number;
  selling_price: number;
  image: string | null;
  stock_quantity: number;
  is_active: number;
  ingredients: ProductIngredient[];
  extras: ProductExtra[];
}

export interface ProductIngredient {
  id: number;
  product_id: number;
  name: string;
  inventory_item_id: number | null;
  quantity_used: number;
  is_removable: number;
  is_default: number;
}

export interface ProductExtra {
  id: number;
  product_id: number;
  name: string;
  price: number;
  inventory_item_id: number | null;
  quantity_used: number;
}

export interface InventoryItem {
  id: number;
  name: string;
  unit: string;
  quantity: number;
  min_quantity: number;
  cost_per_unit: number;
}

export interface CartItemExtra {
  name: string;
  price: number;
}

export interface CartItem {
  id: string;
  product_id: number;
  name: string;
  unit_price: number;
  cost_price: number;
  quantity: number;
  removed_ingredients: string[];
  extras: CartItemExtra[];
  notes?: string;
}

export interface Customer {
  id: number;
  name: string;
  phone: string;
  address: string;
  loyalty_points: number;
}

export interface Table {
  id: number;
  number: number;
  name: string;
  status: 'available' | 'occupied';
  current_order_id: number | null;
}

export interface Order {
  id: number;
  order_number: string;
  order_type: 'dine-in' | 'takeaway' | 'delivery';
  table_id: number | null;
  customer_id: number | null;
  customer_name: string | null;
  customer_phone: string | null;
  customer_address: string | null;
  driver_name: string | null;
  delivery_fee: number;
  subtotal: number;
  tax: number;
  discount: number;
  total_usd: number;
  total_lbp: number;
  exchange_rate: number;
  cost_total: number;
  payment_method: string;
  status: string;
  cashier_id: number;
  cashier_name?: string;
  created_at: string;
  items?: OrderItem[];
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  product_name: string;
  quantity: number;
  unit_price: number;
  cost_price: number;
  total: number;
  removed_ingredients: string;
  extras: string;
  notes: string;
}

export interface Expense {
  id: number;
  category: string;
  description: string;
  amount: number;
  date: string;
  created_at: string;
}

export interface Settings {
  exchange_rate: number;
  tax_rate: number;
  store_name: string;
  store_address: string;
  store_phone: string;
  receipt_footer: string;
  loyalty_points_per_dollar: number;
  theme: 'light';
}

export interface DailySummary {
  orders_count: number;
  revenue: number;
  cost: number;
  profit: number;
  expenses: number;
  net_profit: number;
}

export interface EndOfDayReport {
  date: string;
  sales_usd: number;
  sales_lbp: number;
  expenses: number;
  cogs: number;
  gross_profit: number;
  net_profit: number;
  most_sold_item: string;
  least_sold_item: string;
  cash_drawer_balance: number;
  orders_count: number;
  exchange_rate: number;
}

export interface ProfitReport {
  revenue: number;
  cost: number;
  profit: number;
  margin: number;
  orders_count: number;
}

export interface Analytics {
  today_sales: number;
  today_cost: number;
  today_profit: number;
  monthly_sales: number;
  monthly_profit: number;
  top_products: { name: string; quantity: number; revenue: number }[];
  low_stock: InventoryItem[];
}

export interface ElectronAPI {
  login: (username: string, password: string) => Promise<{ success: boolean; user?: User; error?: string }>;
  getSettings: () => Promise<Settings>;
  updateSettings: (settings: Partial<Settings>) => Promise<Settings>;
  getCategories: () => Promise<Category[]>;
  getProducts: (categoryId?: number) => Promise<Product[]>;
  getProduct: (id: number) => Promise<Product | null>;
  createProduct: (product: Partial<Product>) => Promise<Product>;
  updateProduct: (id: number, product: Partial<Product>) => Promise<Product>;
  deleteProduct: (id: number) => Promise<boolean>;
  getInventory: () => Promise<InventoryItem[]>;
  updateInventory: (id: number, data: Partial<InventoryItem>) => Promise<InventoryItem>;
  createOrder: (order: Record<string, unknown>) => Promise<Order>;
  getOrders: (filters?: Record<string, string>) => Promise<Order[]>;
  getOrder: (id: number) => Promise<Order | null>;
  getCustomers: () => Promise<Customer[]>;
  createCustomer: (customer: Partial<Customer>) => Promise<Customer>;
  updateCustomer: (id: number, customer: Partial<Customer>) => Promise<Customer>;
  getTables: () => Promise<Table[]>;
  updateTable: (id: number, data: Partial<Table>) => Promise<Table>;
  getExpenses: (filters?: Record<string, string>) => Promise<Expense[]>;
  createExpense: (expense: Partial<Expense>) => Promise<Expense>;
  deleteExpense: (id: number) => Promise<boolean>;
  getDailySummary: (date?: string) => Promise<DailySummary>;
  getEndOfDayReport: (date?: string) => Promise<EndOfDayReport>;
  getProfitReport: (startDate: string, endDate: string) => Promise<ProfitReport>;
  getAnalytics: () => Promise<Analytics>;
  getUsers: () => Promise<User[]>;
  createUser: (user: Record<string, string>) => Promise<User>;
  updateUser: (id: number, user: Record<string, string>) => Promise<User>;
  deleteUser: (id: number) => Promise<boolean>;
  backupDatabase: () => Promise<{ success: boolean; path?: string; error?: string }>;
  restoreDatabase: () => Promise<{ success: boolean; error?: string }>;
  exportReportExcel: (data: Record<string, unknown>, filename: string) => Promise<{ success: boolean; path?: string }>;
  printReceipt: (html: string) => Promise<{ success: boolean; error?: string }>;
  openCashDrawer: () => Promise<{ success: boolean; error?: string }>;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
