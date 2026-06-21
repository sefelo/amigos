import { useEffect, useState } from 'react';
import type { Product, Category, InventoryItem } from '../types';
import { formatUSD } from '../utils/helpers';
import { Plus, Pencil, Trash2, X } from 'lucide-react';

export default function Products() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [editing, setEditing] = useState<Partial<Product> | null>(null);
  const [showForm, setShowForm] = useState(false);

  const load = async () => {
    const [p, c, i] = await Promise.all([
      window.electronAPI.getProducts(),
      window.electronAPI.getCategories(),
      window.electronAPI.getInventory(),
    ]);
    setProducts(p);
    setCategories(c);
    setInventory(i);
  };

  useEffect(() => { load(); }, []);

  const emptyProduct = (): Partial<Product> => ({
    name: '', category_id: categories[0]?.id || 1, cost_price: 0, selling_price: 0,
    stock_quantity: 0, ingredients: [], extras: [],
  });

  const handleSave = async () => {
    if (!editing?.name) return;
    if (editing.id) {
      await window.electronAPI.updateProduct(editing.id, editing);
    } else {
      await window.electronAPI.createProduct(editing);
    }
    setShowForm(false);
    setEditing(null);
    load();
  };

  const handleDelete = async (id: number) => {
    if (confirm('Delete this product?')) {
      await window.electronAPI.deleteProduct(id);
      load();
    }
  };

  const addIngredient = () => {
    const ings = [...(editing?.ingredients || []), { name: '', inventory_item_id: null, quantity_used: 1, is_removable: 1, is_default: 1 }];
    setEditing({ ...editing, ingredients: ings as Product['ingredients'] });
  };

  const addExtra = () => {
    const extras = [...(editing?.extras || []), { name: '', price: 0, inventory_item_id: null, quantity_used: 1 }];
    setEditing({ ...editing, extras: extras as Product['extras'] });
  };

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Product Management</h1>
        <button onClick={() => { setEditing(emptyProduct()); setShowForm(true); }} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add Product
        </button>
      </div>

      <div className="grid gap-3">
        {products.map((p) => (
          <div key={p.id} className="card p-4 flex items-center justify-between">
            <div>
              <div className="font-bold text-lg">{p.name}</div>
              <div className="text-sm text-gray-500">{p.category_name} · Stock: {p.stock_quantity}</div>
              <div className="flex gap-4 mt-1 text-sm">
                <span>Cost: {formatUSD(p.cost_price)}</span>
                <span className="text-amigos-500 font-semibold">Sell: {formatUSD(p.selling_price)}</span>
                <span className="text-green-500">Profit: {formatUSD(p.selling_price - p.cost_price)}</span>
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => { setEditing(p); setShowForm(true); }} className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800"><Pencil className="w-4 h-4" /></button>
              <button onClick={() => handleDelete(p.id)} className="p-2 rounded-xl hover:bg-red-50 dark:hover:bg-red-950/30 text-red-500"><Trash2 className="w-4 h-4" /></button>
            </div>
          </div>
        ))}
      </div>

      {showForm && editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="card w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">{editing.id ? 'Edit' : 'Add'} Product</h2>
              <button onClick={() => { setShowForm(false); setEditing(null); }}><X className="w-5 h-5" /></button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2"><label className="text-sm text-gray-500">Name</label><input className="input mt-1" value={editing.name || ''} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></div>
              <div><label className="text-sm text-gray-500">Category</label>
                <select className="input mt-1" value={editing.category_id} onChange={(e) => setEditing({ ...editing, category_id: Number(e.target.value) })}>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div><label className="text-sm text-gray-500">Stock</label><input className="input mt-1" type="number" value={editing.stock_quantity || 0} onChange={(e) => setEditing({ ...editing, stock_quantity: Number(e.target.value) })} /></div>
              <div><label className="text-sm text-gray-500">Cost Price ($)</label><input className="input mt-1" type="number" step="0.01" value={editing.cost_price || 0} onChange={(e) => setEditing({ ...editing, cost_price: Number(e.target.value) })} /></div>
              <div><label className="text-sm text-gray-500">Selling Price ($)</label><input className="input mt-1" type="number" step="0.01" value={editing.selling_price || 0} onChange={(e) => setEditing({ ...editing, selling_price: Number(e.target.value) })} /></div>
            </div>

            <div className="mt-4">
              <div className="flex justify-between items-center mb-2">
                <h3 className="font-semibold">Ingredients</h3>
                <button onClick={addIngredient} className="text-sm text-amigos-500">+ Add</button>
              </div>
              {(editing.ingredients || []).map((ing, i) => (
                <div key={i} className="flex gap-2 mb-2">
                  <input className="input flex-1" placeholder="Name" value={ing.name} onChange={(e) => {
                    const ings = [...(editing.ingredients || [])]; ings[i] = { ...ing, name: e.target.value }; setEditing({ ...editing, ingredients: ings });
                  }} />
                  <select className="input w-40" value={ing.inventory_item_id || ''} onChange={(e) => {
                    const ings = [...(editing.ingredients || [])]; ings[i] = { ...ing, inventory_item_id: Number(e.target.value) || null }; setEditing({ ...editing, ingredients: ings });
                  }}>
                    <option value="">No inventory</option>
                    {inventory.map((inv) => <option key={inv.id} value={inv.id}>{inv.name}</option>)}
                  </select>
                  <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={!!ing.is_removable} onChange={(e) => {
                    const ings = [...(editing.ingredients || [])]; ings[i] = { ...ing, is_removable: e.target.checked ? 1 : 0 }; setEditing({ ...editing, ingredients: ings });
                  }} /> Removable</label>
                </div>
              ))}
            </div>

            <div className="mt-4">
              <div className="flex justify-between items-center mb-2">
                <h3 className="font-semibold">Extras</h3>
                <button onClick={addExtra} className="text-sm text-amigos-500">+ Add</button>
              </div>
              {(editing.extras || []).map((ext, i) => (
                <div key={i} className="flex gap-2 mb-2">
                  <input className="input flex-1" placeholder="Name" value={ext.name} onChange={(e) => {
                    const extras = [...(editing.extras || [])]; extras[i] = { ...ext, name: e.target.value }; setEditing({ ...editing, extras });
                  }} />
                  <input className="input w-24" type="number" step="0.01" placeholder="Price" value={ext.price} onChange={(e) => {
                    const extras = [...(editing.extras || [])]; extras[i] = { ...ext, price: Number(e.target.value) }; setEditing({ ...editing, extras });
                  }} />
                </div>
              ))}
            </div>

            <button onClick={handleSave} className="btn-primary w-full mt-6 py-3">Save Product</button>
          </div>
        </div>
      )}
    </div>
  );
}
