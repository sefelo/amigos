import { app, ipcMain, dialog, BrowserWindow } from 'electron';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import { getDatabase, getDbPath, getAllSettings, setSetting, getSetting } from './database/schema';

type ProductWithDetails = {
  id: number;
  name: string;
  category_name?: string;
  ingredients: { name: string; inventory_item_id: number | null; quantity_used: number; is_removable: number }[];
  extras: { name: string; inventory_item_id: number | null; quantity_used: number }[];
};

function generateOrderNumber(): string {
  const now = new Date();
  const date = now.toISOString().slice(0, 10).replace(/-/g, '');
  const count = getDatabase().prepare("SELECT COUNT(*) as c FROM orders WHERE date(created_at) = date('now')").get() as { c: number };
  return `AMG-${date}-${String(count.c + 1).padStart(4, '0')}`;
}

function getProductWithDetails(id: number): ProductWithDetails | null {
  const db = getDatabase();
  const product = db.prepare(`
    SELECT p.*, c.name as category_name FROM products p
    JOIN categories c ON p.category_id = c.id WHERE p.id = ?
  `).get(id) as (ProductWithDetails & Record<string, unknown>) | undefined;
  if (!product) return null;
  const ingredients = db.prepare('SELECT * FROM product_ingredients WHERE product_id = ?').all(id) as ProductWithDetails['ingredients'];
  const extras = db.prepare('SELECT * FROM product_extras WHERE product_id = ?').all(id) as ProductWithDetails['extras'];
  return { ...product, ingredients, extras };
}

function deductInventory(productId: number, quantity: number, removedIngredients: string[], extras: { name: string }[]) {
  const db = getDatabase();
  const product = getProductWithDetails(productId);
  if (!product) return;

  const deduct = db.prepare('UPDATE inventory_items SET quantity = quantity - ? WHERE id = ?');
  const log = db.prepare('INSERT INTO inventory_log (inventory_item_id, change_amount, reason) VALUES (?, ?, ?)');

  for (const ing of product.ingredients as { name: string; inventory_item_id: number | null; quantity_used: number; is_removable: number }[]) {
    if (removedIngredients.includes(ing.name)) continue;
    if (ing.inventory_item_id) {
      deduct.run(ing.quantity_used * quantity, ing.inventory_item_id);
      log.run(ing.inventory_item_id, -(ing.quantity_used * quantity), `Order: ${product.name}`);
    }
  }

  for (const extra of extras) {
    const extraDef = (product.extras as { name: string; inventory_item_id: number | null; quantity_used: number }[]).find((e) => e.name === extra.name);
    if (extraDef?.inventory_item_id) {
      deduct.run(extraDef.quantity_used * quantity, extraDef.inventory_item_id);
      log.run(extraDef.inventory_item_id, -extraDef.quantity_used * quantity, `Extra: ${extra.name}`);
    }
  }
}

export function registerIpcHandlers() {
  ipcMain.handle('login', async (_, username: string, password: string) => {
    const db = getDatabase();
    const user = db.prepare('SELECT id, username, password_hash, role, name FROM users WHERE username = ?').get(username) as
      | { id: number; username: string; password_hash: string; role: string; name: string }
      | undefined;
    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      return { success: false, error: 'Invalid username or password' };
    }
    return { success: true, user: { id: user.id, username: user.username, role: user.role, name: user.name } };
  });

  ipcMain.handle('getSettings', async () => getAllSettings());

  ipcMain.handle('updateSettings', async (_, settings: Record<string, unknown>) => {
    Object.entries(settings).forEach(([key, value]) => setSetting(key, String(value)));
    return getAllSettings();
  });

  ipcMain.handle('getCategories', async () => {
    return getDatabase().prepare('SELECT * FROM categories ORDER BY sort_order').all();
  });

  ipcMain.handle('getProducts', async (_, categoryId?: number) => {
    const db = getDatabase();
    let products;
    if (categoryId) {
      products = db.prepare(`
        SELECT p.*, c.name as category_name FROM products p
        JOIN categories c ON p.category_id = c.id
        WHERE p.category_id = ? AND p.is_active = 1 ORDER BY p.name
      `).all(categoryId);
    } else {
      products = db.prepare(`
        SELECT p.*, c.name as category_name FROM products p
        JOIN categories c ON p.category_id = c.id
        WHERE p.is_active = 1 ORDER BY c.sort_order, p.name
      `).all();
    }
    return (products as { id: number }[]).map((p) => getProductWithDetails(p.id));
  });

  ipcMain.handle('getProduct', async (_, id: number) => getProductWithDetails(id));

  ipcMain.handle('createProduct', async (_, product: Record<string, unknown>) => {
    const db = getDatabase();
    const result = db.prepare(`
      INSERT INTO products (name, category_id, cost_price, selling_price, image, stock_quantity)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(product.name, product.category_id, product.cost_price, product.selling_price, product.image || null, product.stock_quantity || 0);
    const productId = result.lastInsertRowid as number;

    for (const ing of (product.ingredients as Record<string, unknown>[]) || []) {
      db.prepare(`
        INSERT INTO product_ingredients (product_id, name, inventory_item_id, quantity_used, is_removable, is_default)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(productId, ing.name, ing.inventory_item_id || null, ing.quantity_used || 1, ing.is_removable ?? 1, ing.is_default ?? 1);
    }
    for (const extra of (product.extras as Record<string, unknown>[]) || []) {
      db.prepare(`
        INSERT INTO product_extras (product_id, name, price, inventory_item_id, quantity_used)
        VALUES (?, ?, ?, ?, ?)
      `).run(productId, extra.name, extra.price, extra.inventory_item_id || null, extra.quantity_used || 1);
    }
    return getProductWithDetails(productId);
  });

  ipcMain.handle('updateProduct', async (_, id: number, product: Record<string, unknown>) => {
    const db = getDatabase();
    db.prepare(`
      UPDATE products SET name=?, category_id=?, cost_price=?, selling_price=?, image=?, stock_quantity=?, is_active=?
      WHERE id=?
    `).run(product.name, product.category_id, product.cost_price, product.selling_price, product.image || null, product.stock_quantity, product.is_active ?? 1, id);

    db.prepare('DELETE FROM product_ingredients WHERE product_id = ?').run(id);
    db.prepare('DELETE FROM product_extras WHERE product_id = ?').run(id);

    for (const ing of (product.ingredients as Record<string, unknown>[]) || []) {
      db.prepare(`
        INSERT INTO product_ingredients (product_id, name, inventory_item_id, quantity_used, is_removable, is_default)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(id, ing.name, ing.inventory_item_id || null, ing.quantity_used || 1, ing.is_removable ?? 1, ing.is_default ?? 1);
    }
    for (const extra of (product.extras as Record<string, unknown>[]) || []) {
      db.prepare(`
        INSERT INTO product_extras (product_id, name, price, inventory_item_id, quantity_used)
        VALUES (?, ?, ?, ?, ?)
      `).run(id, extra.name, extra.price, extra.inventory_item_id || null, extra.quantity_used || 1);
    }
    return getProductWithDetails(id);
  });

  ipcMain.handle('deleteProduct', async (_, id: number) => {
    getDatabase().prepare('UPDATE products SET is_active = 0 WHERE id = ?').run(id);
    return true;
  });

  ipcMain.handle('getInventory', async () => {
    return getDatabase().prepare('SELECT * FROM inventory_items ORDER BY name').all();
  });

  ipcMain.handle('updateInventory', async (_, id: number, data: Record<string, unknown>) => {
    const db = getDatabase();
    db.prepare(`
      UPDATE inventory_items SET name=?, unit=?, quantity=?, min_quantity=?, cost_per_unit=? WHERE id=?
    `).run(data.name, data.unit, data.quantity, data.min_quantity, data.cost_per_unit, id);
    return db.prepare('SELECT * FROM inventory_items WHERE id = ?').get(id);
  });

  ipcMain.handle('createOrder', async (_, orderData: Record<string, unknown>) => {
    const db = getDatabase();
    const settings = getAllSettings();
    const orderNumber = generateOrderNumber();

    const transaction = db.transaction(() => {
      const result = db.prepare(`
        INSERT INTO orders (order_number, order_type, table_id, customer_id, customer_name, customer_phone,
          customer_address, driver_name, delivery_fee, subtotal, tax, discount, total_usd, total_lbp,
          exchange_rate, cost_total, payment_method, status, cashier_id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'completed', ?)
      `).run(
        orderNumber, orderData.order_type, orderData.table_id || null, orderData.customer_id || null,
        orderData.customer_name || null, orderData.customer_phone || null, orderData.customer_address || null,
        orderData.driver_name || null, orderData.delivery_fee || 0, orderData.subtotal, orderData.tax,
        orderData.discount || 0, orderData.total_usd, orderData.total_lbp, settings.exchange_rate,
        orderData.cost_total, orderData.payment_method || 'cash', orderData.cashier_id
      );
      const orderId = result.lastInsertRowid as number;

      for (const item of orderData.items as Record<string, unknown>[]) {
        db.prepare(`
          INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price, cost_price, total, removed_ingredients, extras, notes)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          orderId, item.product_id, item.name, item.quantity, item.unit_price, item.cost_price, item.total,
          JSON.stringify(item.removed_ingredients || []), JSON.stringify(item.extras || []), item.notes || ''
        );
        deductInventory(
          item.product_id as number,
          item.quantity as number,
          (item.removed_ingredients as string[]) || [],
          (item.extras as { name: string }[]) || []
        );
        db.prepare('UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?').run(item.quantity, item.product_id);
      }

      if (orderData.table_id) {
        db.prepare("UPDATE tables SET status = 'available', current_order_id = NULL WHERE id = ?").run(orderData.table_id);
      }

      if (orderData.customer_id && orderData.loyalty_points_earned) {
        db.prepare('UPDATE customers SET loyalty_points = loyalty_points + ? WHERE id = ?')
          .run(orderData.loyalty_points_earned, orderData.customer_id);
      }

      if (orderData.loyalty_points_redeemed && orderData.customer_id) {
        db.prepare('UPDATE customers SET loyalty_points = loyalty_points - ? WHERE id = ?')
          .run(orderData.loyalty_points_redeemed, orderData.customer_id);
      }

      const currentBalance = parseFloat(getSetting('cash_drawer_balance') || '0');
      setSetting('cash_drawer_balance', String(currentBalance + (orderData.total_usd as number)));

      return orderId;
    });

    const orderId = transaction();
    return db.prepare(`
      SELECT o.*, u.name as cashier_name FROM orders o
      LEFT JOIN users u ON o.cashier_id = u.id WHERE o.id = ?
    `).get(orderId);
  });

  ipcMain.handle('getOrders', async (_, filters?: Record<string, string>) => {
    const db = getDatabase();
    let query = `SELECT o.*, u.name as cashier_name FROM orders o LEFT JOIN users u ON o.cashier_id = u.id WHERE 1=1`;
    const params: string[] = [];
    if (filters?.date) { query += ` AND date(o.created_at) = date(?)`; params.push(filters.date); }
    if (filters?.startDate) { query += ` AND date(o.created_at) >= date(?)`; params.push(filters.startDate); }
    if (filters?.endDate) { query += ` AND date(o.created_at) <= date(?)`; params.push(filters.endDate); }
    query += ' ORDER BY o.created_at DESC';
    const orders = db.prepare(query).all(...params) as { id: number }[];
    return orders.map((o) => {
      const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(o.id);
      return { ...o, items };
    });
  });

  ipcMain.handle('getOrder', async (_, id: number) => {
    const db = getDatabase();
    const order = db.prepare(`
      SELECT o.*, u.name as cashier_name FROM orders o
      LEFT JOIN users u ON o.cashier_id = u.id WHERE o.id = ?
    `).get(id);
    if (!order) return null;
    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(id);
    return { ...order, items };
  });

  ipcMain.handle('getCustomers', async () => {
    return getDatabase().prepare('SELECT * FROM customers ORDER BY name').all();
  });

  ipcMain.handle('createCustomer', async (_, customer: Record<string, unknown>) => {
    const db = getDatabase();
    const result = db.prepare('INSERT INTO customers (name, phone, address, loyalty_points) VALUES (?, ?, ?, ?)')
      .run(customer.name, customer.phone || '', customer.address || '', customer.loyalty_points || 0);
    return db.prepare('SELECT * FROM customers WHERE id = ?').get(result.lastInsertRowid);
  });

  ipcMain.handle('updateCustomer', async (_, id: number, customer: Record<string, unknown>) => {
    const db = getDatabase();
    db.prepare('UPDATE customers SET name=?, phone=?, address=?, loyalty_points=? WHERE id=?')
      .run(customer.name, customer.phone, customer.address, customer.loyalty_points, id);
    return db.prepare('SELECT * FROM customers WHERE id = ?').get(id);
  });

  ipcMain.handle('getTables', async () => {
    return getDatabase().prepare('SELECT * FROM tables ORDER BY number').all();
  });

  ipcMain.handle('updateTable', async (_, id: number, data: Record<string, unknown>) => {
    const db = getDatabase();
    db.prepare('UPDATE tables SET status=?, current_order_id=? WHERE id=?')
      .run(data.status, data.current_order_id ?? null, id);
    return db.prepare('SELECT * FROM tables WHERE id = ?').get(id);
  });

  ipcMain.handle('getExpenses', async (_, filters?: Record<string, string>) => {
    const db = getDatabase();
    let query = 'SELECT * FROM expenses WHERE 1=1';
    const params: string[] = [];
    if (filters?.startDate) { query += ' AND date >= date(?)'; params.push(filters.startDate); }
    if (filters?.endDate) { query += ' AND date <= date(?)'; params.push(filters.endDate); }
    query += ' ORDER BY date DESC';
    return db.prepare(query).all(...params);
  });

  ipcMain.handle('createExpense', async (_, expense: Record<string, unknown>) => {
    const db = getDatabase();
    const result = db.prepare('INSERT INTO expenses (category, description, amount, date) VALUES (?, ?, ?, ?)')
      .run(expense.category, expense.description, expense.amount, expense.date);
    return db.prepare('SELECT * FROM expenses WHERE id = ?').get(result.lastInsertRowid);
  });

  ipcMain.handle('deleteExpense', async (_, id: number) => {
    getDatabase().prepare('DELETE FROM expenses WHERE id = ?').run(id);
    return true;
  });

  ipcMain.handle('getDailySummary', async (_, date?: string) => {
    const db = getDatabase();
    const targetDate = date || new Date().toISOString().slice(0, 10);
    const orders = db.prepare(`
      SELECT COUNT(*) as orders_count, COALESCE(SUM(total_usd), 0) as revenue,
        COALESCE(SUM(cost_total), 0) as cost
      FROM orders WHERE date(created_at) = date(?) AND status = 'completed'
    `).get(targetDate) as { orders_count: number; revenue: number; cost: number };
    const expenses = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE date = date(?)
    `).get(targetDate) as { total: number };
    const profit = orders.revenue - orders.cost;
    return {
      orders_count: orders.orders_count,
      revenue: orders.revenue,
      cost: orders.cost,
      profit,
      expenses: expenses.total,
      net_profit: profit - expenses.total,
    };
  });

  ipcMain.handle('getEndOfDayReport', async (_, date?: string) => {
    const db = getDatabase();
    const targetDate = date || new Date().toISOString().slice(0, 10);
    const settings = getAllSettings();

    const sales = db.prepare(`
      SELECT COALESCE(SUM(total_usd), 0) as sales_usd, COALESCE(SUM(total_lbp), 0) as sales_lbp,
        COALESCE(SUM(cost_total), 0) as cogs, COUNT(*) as orders_count
      FROM orders WHERE date(created_at) = date(?) AND status = 'completed'
    `).get(targetDate) as { sales_usd: number; sales_lbp: number; cogs: number; orders_count: number };

    const expenses = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE date = date(?)
    `).get(targetDate) as { total: number };

    const mostSold = db.prepare(`
      SELECT oi.product_name, SUM(oi.quantity) as qty FROM order_items oi
      JOIN orders o ON oi.order_id = o.id
      WHERE date(o.created_at) = date(?) AND o.status = 'completed'
      GROUP BY oi.product_name ORDER BY qty DESC LIMIT 1
    `).get(targetDate) as { product_name: string; qty: number } | undefined;

    const leastSold = db.prepare(`
      SELECT oi.product_name, SUM(oi.quantity) as qty FROM order_items oi
      JOIN orders o ON oi.order_id = o.id
      WHERE date(o.created_at) = date(?) AND o.status = 'completed'
      GROUP BY oi.product_name ORDER BY qty ASC LIMIT 1
    `).get(targetDate) as { product_name: string; qty: number } | undefined;

    const grossProfit = sales.sales_usd - sales.cogs;
    const netProfit = grossProfit - expenses.total;

    return {
      date: targetDate,
      sales_usd: sales.sales_usd,
      sales_lbp: sales.sales_lbp,
      expenses: expenses.total,
      cogs: sales.cogs,
      gross_profit: grossProfit,
      net_profit: netProfit,
      most_sold_item: mostSold?.product_name || 'N/A',
      least_sold_item: leastSold?.product_name || 'N/A',
      cash_drawer_balance: parseFloat(getSetting('cash_drawer_balance') || '0'),
      orders_count: sales.orders_count,
      exchange_rate: settings.exchange_rate,
    };
  });

  ipcMain.handle('getProfitReport', async (_, startDate: string, endDate: string) => {
    const db = getDatabase();
    const result = db.prepare(`
      SELECT COALESCE(SUM(total_usd), 0) as revenue, COALESCE(SUM(cost_total), 0) as cost, COUNT(*) as orders_count
      FROM orders WHERE date(created_at) >= date(?) AND date(created_at) <= date(?) AND status = 'completed'
    `).get(startDate, endDate) as { revenue: number; cost: number; orders_count: number };
    const profit = result.revenue - result.cost;
    return {
      revenue: result.revenue,
      cost: result.cost,
      profit,
      margin: result.revenue > 0 ? (profit / result.revenue) * 100 : 0,
      orders_count: result.orders_count,
    };
  });

  ipcMain.handle('getAnalytics', async () => {
    const db = getDatabase();
    const today = new Date().toISOString().slice(0, 10);
    const monthStart = today.slice(0, 7) + '-01';

    const todayData = db.prepare(`
      SELECT COALESCE(SUM(total_usd), 0) as sales, COALESCE(SUM(cost_total), 0) as cost
      FROM orders WHERE date(created_at) = date(?) AND status = 'completed'
    `).get(today) as { sales: number; cost: number };

    const monthData = db.prepare(`
      SELECT COALESCE(SUM(total_usd), 0) as sales, COALESCE(SUM(cost_total), 0) as cost
      FROM orders WHERE date(created_at) >= date(?) AND status = 'completed'
    `).get(monthStart) as { sales: number; cost: number };

    const topProducts = db.prepare(`
      SELECT oi.product_name as name, SUM(oi.quantity) as quantity, SUM(oi.total) as revenue
      FROM order_items oi JOIN orders o ON oi.order_id = o.id
      WHERE date(o.created_at) >= date(?) AND o.status = 'completed'
      GROUP BY oi.product_name ORDER BY quantity DESC LIMIT 5
    `).all(monthStart);

    const lowStock = db.prepare(`
      SELECT * FROM inventory_items WHERE quantity <= min_quantity ORDER BY quantity ASC
    `).all();

    return {
      today_sales: todayData.sales,
      today_cost: todayData.cost,
      today_profit: todayData.sales - todayData.cost,
      monthly_sales: monthData.sales,
      monthly_profit: monthData.sales - monthData.cost,
      top_products: topProducts,
      low_stock: lowStock,
    };
  });

  ipcMain.handle('getUsers', async () => {
    return getDatabase().prepare('SELECT id, username, role, name FROM users ORDER BY name').all();
  });

  ipcMain.handle('createUser', async (_, user: Record<string, string>) => {
    const db = getDatabase();
    const hash = bcrypt.hashSync(user.password, 10);
    const result = db.prepare('INSERT INTO users (username, password_hash, role, name) VALUES (?, ?, ?, ?)')
      .run(user.username, hash, user.role, user.name);
    return db.prepare('SELECT id, username, role, name FROM users WHERE id = ?').get(result.lastInsertRowid);
  });

  ipcMain.handle('updateUser', async (_, id: number, user: Record<string, string>) => {
    const db = getDatabase();
    if (user.password) {
      const hash = bcrypt.hashSync(user.password, 10);
      db.prepare('UPDATE users SET username=?, password_hash=?, role=?, name=? WHERE id=?')
        .run(user.username, hash, user.role, user.name, id);
    } else {
      db.prepare('UPDATE users SET username=?, role=?, name=? WHERE id=?')
        .run(user.username, user.role, user.name, id);
    }
    return db.prepare('SELECT id, username, role, name FROM users WHERE id = ?').get(id);
  });

  ipcMain.handle('deleteUser', async (_, id: number) => {
    getDatabase().prepare('DELETE FROM users WHERE id = ?').run(id);
    return true;
  });

  ipcMain.handle('backupDatabase', async () => {
    try {
      const result = await dialog.showSaveDialog({
        title: 'Backup Database',
        defaultPath: `amigos-backup-${new Date().toISOString().slice(0, 10)}.db`,
        filters: [{ name: 'Database', extensions: ['db'] }],
      });
      if (result.canceled || !result.filePath) return { success: false, error: 'Cancelled' };
      fs.copyFileSync(getDbPath(), result.filePath);
      return { success: true, path: result.filePath };
    } catch (e) {
      return { success: false, error: String(e) };
    }
  });

  ipcMain.handle('restoreDatabase', async () => {
    try {
      const result = await dialog.showOpenDialog({
        title: 'Restore Database',
        filters: [{ name: 'Database', extensions: ['db'] }],
        properties: ['openFile'],
      });
      if (result.canceled || !result.filePaths[0]) return { success: false, error: 'Cancelled' };
      fs.copyFileSync(result.filePaths[0], getDbPath());
      return { success: true };
    } catch (e) {
      return { success: false, error: String(e) };
    }
  });

  ipcMain.handle('exportReportExcel', async (_, data: Record<string, unknown>, filename: string) => {
    try {
      const XLSX = require('xlsx');
      const result = await dialog.showSaveDialog({
        title: 'Export Excel',
        defaultPath: `${filename}.xlsx`,
        filters: [{ name: 'Excel', extensions: ['xlsx'] }],
      });
      if (result.canceled || !result.filePath) return { success: false };
      const ws = XLSX.utils.json_to_sheet(data.rows as Record<string, unknown>[]);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, data.sheetName as string || 'Report');
      XLSX.writeFile(wb, result.filePath);
      return { success: true, path: result.filePath };
    } catch (e) {
      return { success: false };
    }
  });

  ipcMain.handle('printReceipt', async (_, html: string) => {
    try {
      const printWin = new BrowserWindow({ show: false, webPreferences: { nodeIntegration: false } });
      await printWin.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
      await new Promise<void>((resolve, reject) => {
        printWin.webContents.print({ silent: true, printBackground: true }, (success, failureReason) => {
          if (success) {
            resolve();
          } else {
            reject(new Error(failureReason || 'Failed to print receipt'));
          }
        });
      });
      printWin.close();
      return { success: true };
    } catch (e) {
      return { success: false, error: String(e) };
    }
  });

  ipcMain.handle('openCashDrawer', async () => {
    try {
      const drawerWin = new BrowserWindow({ show: false, webPreferences: { nodeIntegration: false } });
      await drawerWin.loadURL('data:text/html;charset=utf-8,<html><body style="margin:0"></body></html>');
      await new Promise<void>((resolve, reject) => {
        drawerWin.webContents.print({ silent: true, printBackground: false }, (success, failureReason) => {
          if (success) {
            resolve();
          } else {
            reject(new Error(failureReason || 'Failed to trigger cash drawer'));
          }
        });
      });
      drawerWin.close();
      return { success: true };
    } catch (e) {
      return { success: false, error: String(e) };
    }
  });
}
