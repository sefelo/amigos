import { useEffect, useState } from 'react';
import type { InventoryItem } from '../types';
import { formatUSD } from '../utils/helpers';
import { AlertTriangle, Pencil, Save } from 'lucide-react';

export default function InventoryPage() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [editing, setEditing] = useState<number | null>(null);
  const [editData, setEditData] = useState<Partial<InventoryItem>>({});

  const load = async () => {
    setItems(await window.electronAPI.getInventory());
  };

  useEffect(() => { load(); }, []);

  const startEdit = (item: InventoryItem) => {
    setEditing(item.id);
    setEditData(item);
  };

  const saveEdit = async () => {
    if (editing) {
      await window.electronAPI.updateInventory(editing, editData);
      setEditing(null);
      load();
    }
  };

  const totalValue = items.reduce((s, i) => s + i.quantity * i.cost_per_unit, 0);
  const lowStock = items.filter((i) => i.quantity <= i.min_quantity);

  return (
    <div className="h-full overflow-y-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Inventory Management</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="stat-card">
          <div className="text-sm text-gray-500">Total Items</div>
          <div className="text-2xl font-bold">{items.length}</div>
        </div>
        <div className="stat-card">
          <div className="text-sm text-gray-500">Inventory Value</div>
          <div className="text-2xl font-bold text-amigos-500">{formatUSD(totalValue)}</div>
        </div>
        <div className="stat-card">
          <div className="text-sm text-gray-500">Low Stock Alerts</div>
          <div className="text-2xl font-bold text-red-500">{lowStock.length}</div>
        </div>
      </div>

      {lowStock.length > 0 && (
        <div className="card p-4 mb-6 border-red-500/30 bg-red-500/5">
          <div className="flex items-center gap-2 text-red-500 font-semibold mb-2">
            <AlertTriangle className="w-5 h-5" /> Low Stock Alerts
          </div>
          <div className="flex flex-wrap gap-2">
            {lowStock.map((i) => (
              <span key={i.id} className="px-3 py-1 rounded-full bg-red-500/10 text-red-500 text-sm">
                {i.name}: {i.quantity} {i.unit} (min: {i.min_quantity})
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="card overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200 dark:border-gray-800 text-left text-sm text-gray-500">
              <th className="p-4">Item</th>
              <th className="p-4">Quantity</th>
              <th className="p-4">Unit</th>
              <th className="p-4">Min Qty</th>
              <th className="p-4">Cost/Unit</th>
              <th className="p-4">Value</th>
              <th className="p-4">Status</th>
              <th className="p-4"></th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-b border-gray-100 dark:border-gray-800/50 hover:bg-gray-50 dark:hover:bg-gray-800/30">
                <td className="p-4 font-semibold">{item.name}</td>
                <td className="p-4">
                  {editing === item.id ? (
                    <input className="input w-24 py-1" type="number" value={editData.quantity} onChange={(e) => setEditData({ ...editData, quantity: Number(e.target.value) })} />
                  ) : item.quantity}
                </td>
                <td className="p-4">{item.unit}</td>
                <td className="p-4">
                  {editing === item.id ? (
                    <input className="input w-24 py-1" type="number" value={editData.min_quantity} onChange={(e) => setEditData({ ...editData, min_quantity: Number(e.target.value) })} />
                  ) : item.min_quantity}
                </td>
                <td className="p-4">
                  {editing === item.id ? (
                    <input className="input w-24 py-1" type="number" step="0.01" value={editData.cost_per_unit} onChange={(e) => setEditData({ ...editData, cost_per_unit: Number(e.target.value) })} />
                  ) : formatUSD(item.cost_per_unit)}
                </td>
                <td className="p-4">{formatUSD(item.quantity * item.cost_per_unit)}</td>
                <td className="p-4">
                  {item.quantity <= item.min_quantity ? (
                    <span className="px-2 py-1 rounded-full bg-red-500/10 text-red-500 text-xs font-semibold">Low</span>
                  ) : (
                    <span className="px-2 py-1 rounded-full bg-green-500/10 text-green-500 text-xs font-semibold">OK</span>
                  )}
                </td>
                <td className="p-4">
                  {editing === item.id ? (
                    <button onClick={saveEdit} className="p-2 text-green-500"><Save className="w-4 h-4" /></button>
                  ) : (
                    <button onClick={() => startEdit(item)} className="p-2 text-gray-400 hover:text-amigos-500"><Pencil className="w-4 h-4" /></button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
