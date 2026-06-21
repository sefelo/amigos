import { useState } from 'react';
import type { Product, ProductIngredient, ProductExtra } from '../types';
import { formatDualPrice } from '../utils/helpers';
import { X, Plus, Minus } from 'lucide-react';

interface Props {
  product: Product;
  exchangeRate: number;
  onConfirm: (data: {
    removed_ingredients: string[];
    extras: { name: string; price: number }[];
    quantity: number;
    notes: string;
  }) => void;
  onClose: () => void;
}

export default function ProductCustomizeModal({ product, exchangeRate, onConfirm, onClose }: Props) {
  const removableIngredients = (product.ingredients || []).filter((i: ProductIngredient) => i.is_removable);
  const [removed, setRemoved] = useState<string[]>([]);
  const [selectedExtras, setSelectedExtras] = useState<{ name: string; price: number }[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');

  const extrasTotal = selectedExtras.reduce((s, e) => s + e.price, 0);
  const unitTotal = product.selling_price + extrasTotal;
  const lineTotal = unitTotal * quantity;
  const prices = formatDualPrice(lineTotal, exchangeRate);

  const toggleIngredient = (name: string) => {
    setRemoved((prev) => (prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]));
  };

  const toggleExtra = (extra: ProductExtra) => {
    setSelectedExtras((prev) => {
      const exists = prev.find((e) => e.name === extra.name);
      if (exists) return prev.filter((e) => e.name !== extra.name);
      return [...prev, { name: extra.name, price: extra.price }];
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="card w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white dark:bg-gray-900 p-5 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold">{product.name}</h2>
            <div className="text-sm text-gray-500 mt-0.5">
              {formatDualPrice(product.selling_price, exchangeRate).usd} · {formatDualPrice(product.selling_price, exchangeRate).lbp}
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {removableIngredients.length > 0 && (
            <div>
              <h3 className="font-semibold mb-3 text-sm uppercase tracking-wide text-gray-500">Ingredients</h3>
              <div className="grid grid-cols-2 gap-2">
                {removableIngredients.map((ing: ProductIngredient) => {
                  const isIncluded = !removed.includes(ing.name);
                  return (
                    <button
                      key={ing.id}
                      onClick={() => toggleIngredient(ing.name)}
                      className={`flex items-center gap-2 p-3 rounded-xl border-2 transition-all touch-manipulation ${
                        isIncluded
                          ? 'border-amigos-500 bg-amigos-500/10 text-amigos-600 dark:text-amigos-400'
                          : 'border-gray-200 dark:border-gray-700 line-through opacity-50'
                      }`}
                    >
                      <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center ${isIncluded ? 'bg-amigos-500 border-amigos-500' : 'border-gray-300'}`}>
                        {isIncluded && <span className="text-white text-xs">✓</span>}
                      </div>
                      <span className="font-medium">{ing.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {(product.extras || []).length > 0 && (
            <div>
              <h3 className="font-semibold mb-3 text-sm uppercase tracking-wide text-gray-500">Extra Ingredients</h3>
              <div className="space-y-2">
                {(product.extras as ProductExtra[]).map((extra) => {
                  const isSelected = selectedExtras.some((e) => e.name === extra.name);
                  return (
                    <button
                      key={extra.id}
                      onClick={() => toggleExtra(extra)}
                      className={`w-full flex items-center justify-between p-3 rounded-xl border-2 transition-all touch-manipulation ${
                        isSelected ? 'border-green-500 bg-green-500/10' : 'border-gray-200 dark:border-gray-700'
                      }`}
                    >
                      <span className="font-medium">{extra.name}</span>
                      <span className="text-green-600 dark:text-green-400 font-semibold">+${extra.price.toFixed(2)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label className="font-semibold mb-2 block text-sm text-gray-500">Notes</label>
            <input className="input" placeholder="Special instructions..." value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>

          <div className="flex items-center justify-between">
            <span className="font-semibold">Quantity</span>
            <div className="flex items-center gap-3">
              <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                <Minus className="w-4 h-4" />
              </button>
              <span className="text-xl font-bold w-8 text-center">{quantity}</span>
              <button onClick={() => setQuantity(quantity + 1)} className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="sticky bottom-0 bg-white dark:bg-gray-900 p-5 border-t border-gray-200 dark:border-gray-800">
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className="text-2xl font-bold text-amigos-500">{prices.usd}</div>
              <div className="text-sm text-gray-500">{prices.lbp}</div>
            </div>
          </div>
          <button
            onClick={() => onConfirm({ removed_ingredients: removed, extras: selectedExtras, quantity, notes })}
            className="btn-primary w-full py-4 text-lg"
          >
            Add to Order
          </button>
        </div>
      </div>
    </div>
  );
}
