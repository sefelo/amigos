import { useEffect, useState, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { useAppStore, getCartTotals } from '../stores/appStore';
import type { Product } from '../types';
import { formatUSD, formatLBP, generateReceiptHTML } from '../utils/helpers';
import ProductCustomizeModal from '../components/ProductCustomizeModal';
import {
  Trash2, Plus, Minus, Banknote, Truck, ShoppingBag,
  Utensils, Percent, Star, CheckCircle,
} from 'lucide-react';

export default function POS() {
  const {
    settings, user, cart, categories, products, customers, tables,
    selectedCategory, orderType, selectedTable, selectedCustomer,
    deliveryInfo, discount, discountType, loyaltyPointsRedeemed,
    setCategories, setProducts, setCustomers, setTables,
    setSelectedCategory, setOrderType, setSelectedTable, setSelectedCustomer,
    setDeliveryInfo, setDiscount, setLoyaltyPointsRedeemed,
    addToCart, updateCartItem, removeFromCart, clearCart,
  } = useAppStore();

  const [customizeProduct, setCustomizeProduct] = useState<Product | null>(null);
  const [processing, setProcessing] = useState(false);
  const [showDiscount, setShowDiscount] = useState(false);
  const [lastOrder, setLastOrder] = useState<Record<string, unknown> | null>(null);

  const exchangeRate = settings?.exchange_rate || 90000;
  const deliveryFee = orderType === 'delivery' ? deliveryInfo.fee : 0;
  const totals = settings ? getCartTotals(cart, settings, discount, discountType, deliveryFee, loyaltyPointsRedeemed) : null;

  const loadData = useCallback(async () => {
    const [cats, prods, custs, tbls] = await Promise.all([
      window.electronAPI.getCategories(),
      window.electronAPI.getProducts(),
      window.electronAPI.getCustomers(),
      window.electronAPI.getTables(),
    ]);
    setCategories(cats);
    setProducts(prods);
    setCustomers(custs);
    setTables(tbls);
    if (cats.length && !selectedCategory) setSelectedCategory(cats[0].id);
  }, [setCategories, setProducts, setCustomers, setTables, selectedCategory, setSelectedCategory]);

  useEffect(() => { loadData(); }, [loadData]);

  const filteredProducts = selectedCategory
    ? products.filter((p) => p.category_id === selectedCategory)
    : products;

  const handleProductClick = async (product: Product) => {
    const full = await window.electronAPI.getProduct(product.id);
    if (!full) return;
    const hasCustomizations = (full.ingredients?.length > 0) || (full.extras?.length > 0);
    if (hasCustomizations) {
      setCustomizeProduct(full);
    } else {
      addToCart({
        id: uuidv4(),
        product_id: product.id,
        name: product.name,
        unit_price: product.selling_price,
        cost_price: product.cost_price,
        quantity: 1,
        removed_ingredients: [],
        extras: [],
      });
    }
  };

  const handleCustomizeConfirm = (data: {
    removed_ingredients: string[];
    extras: { name: string; price: number }[];
    quantity: number;
    notes: string;
  }) => {
    if (!customizeProduct) return;
    addToCart({
      id: uuidv4(),
      product_id: customizeProduct.id,
      name: customizeProduct.name,
      unit_price: customizeProduct.selling_price,
      cost_price: customizeProduct.cost_price,
      quantity: data.quantity,
      removed_ingredients: data.removed_ingredients,
      extras: data.extras,
      notes: data.notes,
    });
    setCustomizeProduct(null);
  };

  const handleCheckout = async () => {
    if (!settings || !user || !totals || cart.length === 0) return;
    setProcessing(true);
    try {
      const customer = selectedCustomer ? customers.find((c) => c.id === selectedCustomer) : null;
      const loyaltyEarned = Math.floor(totals.totalUsd * settings.loyalty_points_per_dollar);

      const order = await window.electronAPI.createOrder({
        order_type: orderType,
        table_id: orderType === 'dine-in' ? selectedTable : null,
        customer_id: selectedCustomer,
        customer_name: orderType === 'delivery' ? deliveryInfo.name : customer?.name,
        customer_phone: orderType === 'delivery' ? deliveryInfo.phone : customer?.phone,
        customer_address: orderType === 'delivery' ? deliveryInfo.address : customer?.address,
        driver_name: orderType === 'delivery' ? deliveryInfo.driver : null,
        delivery_fee: deliveryFee,
        subtotal: totals.subtotal,
        tax: totals.tax,
        discount: totals.discountAmount,
        total_usd: totals.totalUsd,
        total_lbp: totals.totalLbp,
        cost_total: totals.costTotal,
        payment_method: 'cash',
        cashier_id: user.id,
        loyalty_points_earned: loyaltyEarned,
        loyalty_points_redeemed: loyaltyPointsRedeemed,
        items: cart.map((item) => ({
          product_id: item.product_id,
          name: item.name,
          quantity: item.quantity,
          unit_price: item.unit_price,
          cost_price: item.cost_price,
          total: (item.unit_price + item.extras.reduce((s, e) => s + e.price, 0)) * item.quantity,
          removed_ingredients: item.removed_ingredients,
          extras: item.extras,
          notes: item.notes || '',
        })),
      });

      setLastOrder(order as Record<string, unknown>);
      const receiptHtml = generateReceiptHTML(order as Record<string, unknown>, settings as unknown as Record<string, unknown>);
      await window.electronAPI.printReceipt(receiptHtml).catch((error) => {
        console.error(error);
      });
      await window.electronAPI.openCashDrawer().catch((error) => {
        console.error(error);
      });
      clearCart();
      loadData();
    } catch (e) {
      console.error(e);
    }
    setProcessing(false);
  };

  const orderTypes = [
    { id: 'dine-in' as const, icon: Utensils, label: 'Dine-In' },
    { id: 'takeaway' as const, icon: ShoppingBag, label: 'Takeaway' },
    { id: 'delivery' as const, icon: Truck, label: 'Delivery' },
  ];

  return (
    <div className="flex h-full">
      {/* Order Panel - Left */}
      <div className="w-[380px] flex-shrink-0 flex flex-col border-r border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
        <div className="p-4 border-b border-gray-200 dark:border-gray-800">
          <div className="flex gap-1 mb-3">
            {orderTypes.map(({ id, icon: Icon, label }) => (
              <button
                key={id}
                onClick={() => setOrderType(id)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold transition-all touch-manipulation ${
                  orderType === id ? 'bg-amigos-500 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-500'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>

          {orderType === 'dine-in' && (
            <select className="input text-sm" value={selectedTable || ''} onChange={(e) => setSelectedTable(Number(e.target.value) || null)}>
              <option value="">Select Table</option>
              {tables.map((t) => (
                <option key={t.id} value={t.id}>{t.name} ({t.status})</option>
              ))}
            </select>
          )}

          {orderType === 'delivery' && (
            <div className="space-y-2">
              <input className="input text-sm" placeholder="Customer Name" value={deliveryInfo.name} onChange={(e) => setDeliveryInfo({ name: e.target.value })} />
              <input className="input text-sm" placeholder="Phone" value={deliveryInfo.phone} onChange={(e) => setDeliveryInfo({ phone: e.target.value })} />
              <input className="input text-sm" placeholder="Address" value={deliveryInfo.address} onChange={(e) => setDeliveryInfo({ address: e.target.value })} />
              <input className="input text-sm" placeholder="Driver" value={deliveryInfo.driver} onChange={(e) => setDeliveryInfo({ driver: e.target.value })} />
              <input className="input text-sm" type="number" placeholder="Delivery Fee ($)" value={deliveryInfo.fee || ''} onChange={(e) => setDeliveryInfo({ fee: parseFloat(e.target.value) || 0 })} />
            </div>
          )}

          <select className="input text-sm mt-2" value={selectedCustomer || ''} onChange={(e) => setSelectedCustomer(Number(e.target.value) || null)}>
            <option value="">Walk-in Customer</option>
            {customers.filter((c) => c.name !== 'Walk-in Customer').map((c) => (
              <option key={c.id} value={c.id}>{c.name} ({c.loyalty_points} pts)</option>
            ))}
          </select>

          {selectedCustomer && (() => {
            const cust = customers.find((c) => c.id === selectedCustomer);
            if (!cust || cust.loyalty_points <= 0) return null;
            return (
              <div className="mt-2 flex gap-2 items-center">
                <Star className="w-4 h-4 text-amigos-500" />
                <input
                  className="input text-sm flex-1"
                  type="number"
                  placeholder={`Redeem points (max ${cust.loyalty_points})`}
                  value={loyaltyPointsRedeemed || ''}
                  onChange={(e) => setLoyaltyPointsRedeemed(Math.min(Number(e.target.value) || 0, cust.loyalty_points))}
                />
              </div>
            );
          })()}
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {cart.length === 0 ? (
            <div className="text-center text-gray-400 py-12">
              <ShoppingBag className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>No items yet</p>
              <p className="text-sm mt-1">Tap a product to add</p>
            </div>
          ) : (
            cart.map((item) => {
              const itemTotal = (item.unit_price + item.extras.reduce((s, e) => s + e.price, 0)) * item.quantity;
              return (
                <div key={item.id} className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold truncate">{item.name}</div>
                      {item.removed_ingredients.map((r) => (
                        <div key={r} className="text-xs text-red-400">No {r}</div>
                      ))}
                      {item.extras.map((e) => (
                        <div key={e.name} className="text-xs text-green-500">+ {e.name}</div>
                      ))}
                      <div className="text-xs text-gray-500 mt-0.5">
                        {formatUSD(item.unit_price)} × {item.quantity}
                      </div>
                    </div>
                    <div className="text-right ml-2">
                      <div className="font-bold text-amigos-500">{formatUSD(itemTotal)}</div>
                      <div className="text-xs text-gray-500">{formatLBP(itemTotal, exchangeRate)}</div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <div className="flex items-center gap-2">
                      <button onClick={() => updateCartItem(item.id, { quantity: Math.max(1, item.quantity - 1) })} className="w-8 h-8 rounded-lg bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="font-bold w-6 text-center">{item.quantity}</span>
                      <button onClick={() => updateCartItem(item.id, { quantity: item.quantity + 1 })} className="w-8 h-8 rounded-lg bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <button onClick={() => removeFromCart(item.id)} className="p-2 text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Totals & Checkout */}
        {totals && (
          <div className="p-4 border-t border-gray-200 dark:border-gray-800 space-y-2">
            <div className="flex justify-between text-sm"><span>Subtotal</span><span>{formatUSD(totals.subtotal)}</span></div>
            {deliveryFee > 0 && <div className="flex justify-between text-sm"><span>Delivery</span><span>{formatUSD(deliveryFee)}</span></div>}
            {totals.discountAmount > 0 && <div className="flex justify-between text-sm text-green-500"><span>Discount</span><span>-{formatUSD(totals.discountAmount)}</span></div>}
            <div className="flex justify-between text-sm"><span>Tax ({settings?.tax_rate}%)</span><span>{formatUSD(totals.tax)}</span></div>
            <div className="border-t border-gray-200 dark:border-gray-700 pt-2">
              <div className="flex justify-between items-center">
                <span className="font-bold">Total USD</span>
                <span className="text-xl font-bold text-amigos-500">{formatUSD(totals.totalUsd)}</span>
              </div>
              <div className="flex justify-between items-center mt-0.5">
                <span className="text-sm text-gray-500">Total L.L</span>
                <span className="text-sm font-semibold text-gray-500">{formatLBP(totals.totalUsd, exchangeRate)}</span>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button onClick={() => setShowDiscount(!showDiscount)} className="btn-secondary flex-1 text-sm py-2">
                <Percent className="w-4 h-4 inline mr-1" />Discount
              </button>
              <button onClick={() => clearCart()} className="btn-secondary text-sm py-2 px-3">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            {showDiscount && (
              <div className="flex gap-2">
                <input className="input text-sm flex-1" type="number" placeholder="Amount" value={discount || ''} onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)} />
                <select className="input text-sm w-24" value={discountType} onChange={(e) => setDiscount(discount, e.target.value as 'fixed' | 'percent')}>
                  <option value="fixed">$</option>
                  <option value="percent">%</option>
                </select>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button onClick={() => handleCheckout()} disabled={processing || cart.length === 0} className="btn-primary py-3.5 flex items-center justify-center gap-2">
                <Banknote className="w-5 h-5" /> Cash
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Products Panel - Right */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="p-4 border-b border-gray-200 dark:border-gray-800 overflow-x-auto">
          <div className="flex gap-2">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-5 py-3 rounded-xl font-semibold whitespace-nowrap transition-all touch-manipulation ${
                  selectedCategory === cat.id
                    ? 'bg-amigos-500 text-white shadow-lg shadow-amigos-500/25'
                    : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
            {filteredProducts.map((product) => (
              <button
                key={product.id}
                onClick={() => handleProductClick(product)}
                className="card p-4 text-left hover:ring-2 hover:ring-amigos-500/50 active:scale-[0.97] transition-all touch-manipulation min-h-[120px] flex flex-col justify-between"
              >
                <div>
                  <div className="font-bold text-base leading-tight">{product.name}</div>
                  <div className="text-xs text-gray-500 mt-1 capitalize">{product.category_name}</div>
                </div>
                <div className="mt-3">
                  <div className="text-lg font-bold text-amigos-500">{formatUSD(product.selling_price)}</div>
                  <div className="text-xs text-gray-500">{formatLBP(product.selling_price, exchangeRate)}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="px-4 py-2 border-t border-gray-200 dark:border-gray-800 text-xs text-gray-500 flex justify-between">
          <span>Rate: 1 USD = {exchangeRate.toLocaleString()} L.L</span>
          <span>{filteredProducts.length} products</span>
        </div>
      </div>

      {customizeProduct && (
        <ProductCustomizeModal
          product={customizeProduct}
          exchangeRate={exchangeRate}
          onConfirm={handleCustomizeConfirm}
          onClose={() => setCustomizeProduct(null)}
        />
      )}

      {lastOrder && (
        <div className="fixed bottom-4 right-4 z-40 card p-4 shadow-2xl flex items-center gap-3 animate-in">
          <CheckCircle className="w-6 h-6 text-green-500" />
          <div>
            <div className="font-semibold">Order Complete!</div>
            <div className="text-sm text-gray-500">{lastOrder.order_number as string}</div>
          </div>
          <button onClick={() => setLastOrder(null)} className="ml-2 text-gray-400 hover:text-gray-600">✕</button>
        </div>
      )}
    </div>
  );
}
