import { useEffect, useState } from 'react';
import { useAppStore } from '../stores/appStore';
import { formatLBP } from '../utils/helpers';
import { Save } from 'lucide-react';

export default function SettingsPage() {
  const { settings, setSettings } = useAppStore();
  const [form, setForm] = useState({
    exchange_rate: 90000,
    tax_rate: 11,
    store_name: 'Amigos Snack',
    store_address: '',
    store_phone: '',
    receipt_footer: '',
    loyalty_points_per_dollar: 1,
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (settings) {
      setForm({
        exchange_rate: settings.exchange_rate,
        tax_rate: settings.tax_rate,
        store_name: settings.store_name,
        store_address: settings.store_address,
        store_phone: settings.store_phone,
        receipt_footer: settings.receipt_footer,
        loyalty_points_per_dollar: settings.loyalty_points_per_dollar,
      });
    }
  }, [settings]);

  const save = async () => {
    const updated = await window.electronAPI.updateSettings(form);
    setSettings(updated);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="h-full overflow-y-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Settings</h1>

      <div className="card p-6 max-w-xl space-y-5">
        <div>
          <label className="text-sm font-semibold text-gray-500">Store Name</label>
          <input className="input mt-1" value={form.store_name} onChange={(e) => setForm({ ...form, store_name: e.target.value })} />
        </div>
        <div>
          <label className="text-sm font-semibold text-gray-500">Address</label>
          <input className="input mt-1" value={form.store_address} onChange={(e) => setForm({ ...form, store_address: e.target.value })} />
        </div>
        <div>
          <label className="text-sm font-semibold text-gray-500">Phone</label>
          <input className="input mt-1" value={form.store_phone} onChange={(e) => setForm({ ...form, store_phone: e.target.value })} />
        </div>

        <div className="border-t border-gray-200 dark:border-gray-800 pt-5">
          <label className="text-sm font-semibold text-amigos-500">Exchange Rate</label>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-sm">1 USD =</span>
            <input className="input flex-1" type="number" value={form.exchange_rate} onChange={(e) => setForm({ ...form, exchange_rate: Number(e.target.value) })} />
            <span className="text-sm">L.L</span>
          </div>
          <p className="text-xs text-gray-500 mt-1">Example: $4.50 = {formatLBP(4.5, form.exchange_rate)}</p>
        </div>

        <div>
          <label className="text-sm font-semibold text-gray-500">Tax Rate (%)</label>
          <input className="input mt-1" type="number" step="0.1" value={form.tax_rate} onChange={(e) => setForm({ ...form, tax_rate: Number(e.target.value) })} />
        </div>

        <div>
          <label className="text-sm font-semibold text-gray-500">Loyalty Points per $1</label>
          <input className="input mt-1" type="number" value={form.loyalty_points_per_dollar} onChange={(e) => setForm({ ...form, loyalty_points_per_dollar: Number(e.target.value) })} />
        </div>

        <div>
          <label className="text-sm font-semibold text-gray-500">Receipt Footer Message</label>
          <input className="input mt-1" value={form.receipt_footer} onChange={(e) => setForm({ ...form, receipt_footer: e.target.value })} />
        </div>

        <button onClick={save} className="btn-primary w-full py-3 flex items-center justify-center gap-2">
          <Save className="w-4 h-4" /> {saved ? 'Saved!' : 'Save Settings'}
        </button>
      </div>
    </div>
  );
}
