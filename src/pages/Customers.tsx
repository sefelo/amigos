import { useEffect, useState } from 'react';
import type { Customer } from '../types';
import { Plus, Pencil, Star } from 'lucide-react';

export default function Customers() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [form, setForm] = useState<Partial<Customer> | null>(null);

  const load = async () => setCustomers(await window.electronAPI.getCustomers());

  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!form?.name) return;
    if (form.id) await window.electronAPI.updateCustomer(form.id, form);
    else await window.electronAPI.createCustomer(form);
    setForm(null);
    load();
  };

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Customer Management</h1>
        <button onClick={() => setForm({ name: '', phone: '', address: '', loyalty_points: 0 })} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add Customer
        </button>
      </div>

      <div className="grid gap-3">
        {customers.filter((c) => c.name !== 'Walk-in Customer').map((c) => (
          <div key={c.id} className="card p-4 flex items-center justify-between">
            <div>
              <div className="font-bold">{c.name}</div>
              <div className="text-sm text-gray-500">{c.phone} · {c.address}</div>
              <div className="flex items-center gap-1 mt-1 text-amigos-500 text-sm font-semibold">
                <Star className="w-4 h-4" /> {c.loyalty_points} points
              </div>
            </div>
            <button onClick={() => setForm(c)} className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800"><Pencil className="w-4 h-4" /></button>
          </div>
        ))}
      </div>

      {form && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="card p-6 w-full max-w-md space-y-4">
            <h2 className="text-xl font-bold">{form.id ? 'Edit' : 'Add'} Customer</h2>
            <input className="input" placeholder="Name" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input className="input" placeholder="Phone" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <input className="input" placeholder="Address" value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            {form.id && (
              <input className="input" type="number" placeholder="Loyalty Points" value={form.loyalty_points || 0} onChange={(e) => setForm({ ...form, loyalty_points: Number(e.target.value) })} />
            )}
            <div className="flex gap-2">
              <button onClick={save} className="btn-primary flex-1">Save</button>
              <button onClick={() => setForm(null)} className="btn-secondary flex-1">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
