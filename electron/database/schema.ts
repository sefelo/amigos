import Database from 'better-sqlite3';
import path from 'path';
import { app } from 'electron';
import fs from 'fs';
import bcrypt from 'bcryptjs';

let db: Database.Database;

export function getDbPath(): string {
  const userDataPath = app.getPath('userData');
  return path.join(userDataPath, 'amigos-pos.db');
}

export function initDatabase(): Database.Database {
  const dbPath = getDbPath();
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  createSchema();
  seedData();
  return db;
}

export function getDatabase(): Database.Database {
  if (!db) {
    return initDatabase();
  }
  return db;
}

function createSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'manager', 'cashier')),
      name TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      sort_order INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS inventory_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      unit TEXT DEFAULT 'pcs',
      quantity REAL DEFAULT 0,
      min_quantity REAL DEFAULT 10,
      cost_per_unit REAL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category_id INTEGER NOT NULL,
      cost_price REAL NOT NULL DEFAULT 0,
      selling_price REAL NOT NULL DEFAULT 0,
      image TEXT,
      stock_quantity INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (category_id) REFERENCES categories(id)
    );

    CREATE TABLE IF NOT EXISTS product_ingredients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      inventory_item_id INTEGER,
      quantity_used REAL DEFAULT 1,
      is_removable INTEGER DEFAULT 1,
      is_default INTEGER DEFAULT 1,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
      FOREIGN KEY (inventory_item_id) REFERENCES inventory_items(id)
    );

    CREATE TABLE IF NOT EXISTS product_extras (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      price REAL NOT NULL DEFAULT 0,
      inventory_item_id INTEGER,
      quantity_used REAL DEFAULT 1,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
      FOREIGN KEY (inventory_item_id) REFERENCES inventory_items(id)
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT,
      address TEXT DEFAULT '',
      loyalty_points INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS tables (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      number INTEGER UNIQUE NOT NULL,
      name TEXT NOT NULL,
      status TEXT DEFAULT 'available' CHECK(status IN ('available', 'occupied')),
      current_order_id INTEGER
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT UNIQUE NOT NULL,
      order_type TEXT DEFAULT 'dine-in' CHECK(order_type IN ('dine-in', 'takeaway', 'delivery')),
      table_id INTEGER,
      customer_id INTEGER,
      customer_name TEXT,
      customer_phone TEXT,
      customer_address TEXT,
      driver_name TEXT,
      delivery_fee REAL DEFAULT 0,
      subtotal REAL NOT NULL DEFAULT 0,
      tax REAL DEFAULT 0,
      discount REAL DEFAULT 0,
      total_usd REAL NOT NULL DEFAULT 0,
      total_lbp REAL NOT NULL DEFAULT 0,
      exchange_rate REAL NOT NULL DEFAULT 90000,
      cost_total REAL DEFAULT 0,
      payment_method TEXT DEFAULT 'cash',
      status TEXT DEFAULT 'completed',
      cashier_id INTEGER,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (table_id) REFERENCES tables(id),
      FOREIGN KEY (customer_id) REFERENCES customers(id),
      FOREIGN KEY (cashier_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      product_name TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      unit_price REAL NOT NULL,
      cost_price REAL NOT NULL DEFAULT 0,
      total REAL NOT NULL,
      removed_ingredients TEXT DEFAULT '[]',
      extras TEXT DEFAULT '[]',
      notes TEXT DEFAULT '',
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      amount REAL NOT NULL,
      date TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS inventory_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      inventory_item_id INTEGER NOT NULL,
      change_amount REAL NOT NULL,
      reason TEXT,
      order_id INTEGER,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (inventory_item_id) REFERENCES inventory_items(id)
    );
  `);
}

function seedData() {
  const userCount = db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number };
  if (userCount.c > 0) return;

  const hash = bcrypt.hashSync('admin123', 10);
  db.prepare('INSERT INTO users (username, password_hash, role, name) VALUES (?, ?, ?, ?)').run('admin', hash, 'admin', 'Administrator');
  db.prepare('INSERT INTO users (username, password_hash, role, name) VALUES (?, ?, ?, ?)').run('manager', bcrypt.hashSync('manager123', 10), 'manager', 'Manager');
  db.prepare('INSERT INTO users (username, password_hash, role, name) VALUES (?, ?, ?, ?)').run('cashier', bcrypt.hashSync('cashier123', 10), 'cashier', 'Cashier');

  const settings = [
    ['exchange_rate', '90000'],
    ['tax_rate', '11'],
    ['store_name', 'Amigos Snack'],
    ['store_address', 'Beirut, Lebanon'],
    ['store_phone', '+961 1 234 567'],
    ['receipt_footer', 'Thank you for visiting Amigos Snack!'],
    ['loyalty_points_per_dollar', '1'],
    ['theme', 'light'],
    ['cash_drawer_balance', '0'],
  ];
  const insertSetting = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
  settings.forEach(([k, v]) => insertSetting.run(k, v));

  const categories = [
    ['Burgers', 1], ['Sandwiches', 2], ['Hot Dogs', 3], ['Shawarma', 4],
    ['Pizzas', 5], ['Drinks', 6], ['Desserts', 7], ['Add-ons', 8],
  ];
  const insertCat = db.prepare('INSERT INTO categories (name, sort_order) VALUES (?, ?)');
  categories.forEach(([name, order]) => insertCat.run(name, order));

  const inventory = [
    ['Bread', 'pcs', 200, 20, 0.15],
    ['Cheese', 'pcs', 150, 15, 0.30],
    ['Meat', 'kg', 50, 5, 8.00],
    ['Chicken', 'kg', 40, 5, 6.00],
    ['Potatoes', 'kg', 100, 10, 1.50],
    ['Pepsi', 'bottle', 100, 10, 0.50],
    ['Cola', 'bottle', 100, 10, 0.50],
    ['Ketchup', 'bottle', 20, 3, 2.00],
    ['Mayo', 'bottle', 20, 3, 2.50],
    ['Lettuce', 'pcs', 100, 10, 0.10],
    ['Tomato', 'pcs', 100, 10, 0.10],
    ['Onion', 'pcs', 100, 10, 0.05],
    ['Sauce', 'pcs', 200, 20, 0.05],
    ['Pickles', 'pcs', 100, 10, 0.08],
    ['Patty', 'pcs', 150, 15, 1.20],
    ['Bun', 'pcs', 200, 20, 0.20],
  ];
  const insertInv = db.prepare('INSERT INTO inventory_items (name, unit, quantity, min_quantity, cost_per_unit) VALUES (?, ?, ?, ?, ?)');
  inventory.forEach(([name, unit, qty, min, cost]) => insertInv.run(name, unit, qty, min, cost));

  const getInvId = (name: string) => {
    const row = db.prepare('SELECT id FROM inventory_items WHERE name = ?').get(name) as { id: number } | undefined;
    return row?.id ?? null;
  };

  const getCatId = (name: string) => {
    const row = db.prepare('SELECT id FROM categories WHERE name = ?').get(name) as { id: number } | undefined;
    return row!.id;
  };

  const products = [
    { name: 'Classic Burger', cat: 'Burgers', cost: 2.10, sell: 5.00, ingredients: ['Bun', 'Patty', 'Lettuce', 'Tomato', 'Onion', 'Sauce', 'Pickles', 'Cheese'], extras: [['Extra Cheese', 0.50, 'Cheese'], ['Extra Patty', 2.00, 'Patty'], ['Extra Sauce', 0.25, 'Sauce']] },
    { name: 'Cheese Burger', cat: 'Burgers', cost: 2.50, sell: 5.50, ingredients: ['Bun', 'Patty', 'Cheese', 'Lettuce', 'Tomato', 'Sauce'], extras: [['Extra Cheese', 0.50, 'Cheese'], ['Extra Patty', 2.00, 'Patty']] },
    { name: 'Double Burger', cat: 'Burgers', cost: 3.50, sell: 7.00, ingredients: ['Bun', 'Patty', 'Patty', 'Cheese', 'Lettuce', 'Tomato', 'Sauce'], extras: [['Extra Cheese', 0.50, 'Cheese']] },
    { name: 'Club Sandwich', cat: 'Sandwiches', cost: 2.00, sell: 4.50, ingredients: ['Bread', 'Chicken', 'Lettuce', 'Tomato', 'Cheese', 'Mayo'], extras: [['Extra Cheese', 0.50, 'Cheese']] },
    { name: 'Chicken Sandwich', cat: 'Sandwiches', cost: 1.80, sell: 4.00, ingredients: ['Bread', 'Chicken', 'Lettuce', 'Mayo'], extras: [] },
    { name: 'Classic Hot Dog', cat: 'Hot Dogs', cost: 1.20, sell: 3.00, ingredients: ['Bread', 'Meat', 'Ketchup', 'Mustard'], extras: [['Extra Sauce', 0.25, 'Ketchup']] },
    { name: 'Chicken Shawarma', cat: 'Shawarma', cost: 2.00, sell: 4.50, ingredients: ['Bread', 'Chicken', 'Lettuce', 'Tomato', 'Sauce', 'Pickles'], extras: [['Extra Sauce', 0.25, 'Sauce']] },
    { name: 'Beef Shawarma', cat: 'Shawarma', cost: 2.50, sell: 5.00, ingredients: ['Bread', 'Meat', 'Lettuce', 'Tomato', 'Sauce', 'Pickles'], extras: [] },
    { name: 'Margherita Pizza', cat: 'Pizzas', cost: 3.00, sell: 7.00, ingredients: ['Bread', 'Cheese', 'Tomato', 'Sauce'], extras: [['Extra Cheese', 1.00, 'Cheese']] },
    { name: 'Pepperoni Pizza', cat: 'Pizzas', cost: 3.50, sell: 8.00, ingredients: ['Bread', 'Cheese', 'Meat', 'Sauce'], extras: [] },
    { name: 'Pepsi', cat: 'Drinks', cost: 0.50, sell: 1.50, ingredients: ['Pepsi'], extras: [] },
    { name: 'Cola', cat: 'Drinks', cost: 0.50, sell: 1.50, ingredients: ['Cola'], extras: [] },
    { name: 'French Fries', cat: 'Add-ons', cost: 0.80, sell: 2.00, ingredients: ['Potatoes', 'Ketchup'], extras: [] },
    { name: 'Chocolate Cake', cat: 'Desserts', cost: 1.50, sell: 3.50, ingredients: [], extras: [] },
    { name: 'Ice Cream', cat: 'Desserts', cost: 1.00, sell: 2.50, ingredients: [], extras: [] },
  ];

  const insertProduct = db.prepare('INSERT INTO products (name, category_id, cost_price, selling_price, stock_quantity) VALUES (?, ?, ?, ?, ?)');
  const insertIngredient = db.prepare('INSERT INTO product_ingredients (product_id, name, inventory_item_id, quantity_used, is_removable, is_default) VALUES (?, ?, ?, ?, ?, ?)');
  const insertExtra = db.prepare('INSERT INTO product_extras (product_id, name, price, inventory_item_id, quantity_used) VALUES (?, ?, ?, ?, ?)');

  products.forEach((p) => {
    const result = insertProduct.run(p.name, getCatId(p.cat), p.cost, p.sell, 100);
    const productId = result.lastInsertRowid as number;
    p.ingredients.forEach((ing) => {
      insertIngredient.run(productId, ing, getInvId(ing), 1, ing !== 'Patty' && ing !== 'Bun' && ing !== 'Bread' ? 1 : 0, 1);
    });
    p.extras.forEach(([name, price, invName]) => {
      insertExtra.run(productId, name, price, getInvId(invName as string), 1);
    });
  });

  for (let i = 1; i <= 12; i++) {
    db.prepare('INSERT INTO tables (number, name, status) VALUES (?, ?, ?)').run(i, `Table ${i}`, 'available');
  }

  db.prepare('INSERT INTO customers (name, phone, address, loyalty_points) VALUES (?, ?, ?, ?)').run('Walk-in Customer', '', '', 0);
}

export function getSetting(key: string): string {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as { value: string } | undefined;
  return row?.value ?? '';
}

export function setSetting(key: string, value: string) {
  db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(key, value);
}

export function getAllSettings() {
  const rows = db.prepare('SELECT key, value FROM settings').all() as { key: string; value: string }[];
  const settings: Record<string, string> = {};
  rows.forEach((r) => { settings[r.key] = r.value; });
  return {
    exchange_rate: parseFloat(settings.exchange_rate || '90000'),
    tax_rate: parseFloat(settings.tax_rate || '11'),
    store_name: settings.store_name || 'Amigos Snack',
    store_address: settings.store_address || '',
    store_phone: settings.store_phone || '',
    receipt_footer: settings.receipt_footer || 'Thank you!',
    loyalty_points_per_dollar: parseFloat(settings.loyalty_points_per_dollar || '1'),
    theme: 'light' as const,
  };
}
