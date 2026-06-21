import { useEffect, useState } from 'react';
import type { Analytics } from '../types';
import { formatUSD } from '../utils/helpers';
import { TrendingUp, DollarSign, Package, AlertTriangle } from 'lucide-react';

export default function AnalyticsPage() {
  const [data, setData] = useState<Analytics | null>(null);

  useEffect(() => {
    window.electronAPI.getAnalytics().then(setData);
  }, []);

  if (!data) return <div className="p-6">Loading...</div>;

  return (
    <div className="h-full overflow-y-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Analytics Dashboard</h1>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
        {[
          { label: "Today's Sales", value: formatUSD(data.today_sales), icon: DollarSign, color: 'text-amigos-500' },
          { label: "Today's Cost", value: formatUSD(data.today_cost), icon: Package, color: 'text-red-400' },
          { label: "Today's Profit", value: formatUSD(data.today_profit), icon: TrendingUp, color: 'text-green-500' },
          { label: 'Monthly Sales', value: formatUSD(data.monthly_sales), icon: DollarSign, color: 'text-blue-500' },
          { label: 'Monthly Profit', value: formatUSD(data.monthly_profit), icon: TrendingUp, color: 'text-green-600' },
        ].map((s) => (
          <div key={s.label} className="stat-card">
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <s.icon className="w-4 h-4" /> {s.label}
            </div>
            <div className={`text-2xl font-bold mt-1 ${s.color}`}>{s.value}</div>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="card p-5">
          <h2 className="font-bold text-lg mb-4">Top Selling Products</h2>
          {data.top_products.length === 0 ? (
            <p className="text-gray-500">No sales data yet</p>
          ) : (
            <div className="space-y-3">
              {data.top_products.map((p, i) => (
                <div key={p.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-full bg-amigos-500/10 text-amigos-500 flex items-center justify-center font-bold text-sm">{i + 1}</span>
                    <div>
                      <div className="font-semibold">{p.name}</div>
                      <div className="text-xs text-gray-500">{p.quantity} sold</div>
                    </div>
                  </div>
                  <div className="font-bold text-amigos-500">{formatUSD(p.revenue)}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card p-5">
          <h2 className="font-bold text-lg mb-4 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-500" /> Inventory Alerts
          </h2>
          {data.low_stock.length === 0 ? (
            <p className="text-green-500">All items well stocked</p>
          ) : (
            <div className="space-y-2">
              {data.low_stock.map((item) => (
                <div key={item.id} className="flex justify-between p-3 rounded-xl bg-red-500/5 border border-red-500/20">
                  <span className="font-semibold">{item.name}</span>
                  <span className="text-red-500 text-sm">{item.quantity} / {item.min_quantity} min</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
