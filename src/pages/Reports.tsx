import { useEffect, useState } from 'react';
import type { DailySummary, EndOfDayReport, ProfitReport } from '../types';
import { formatUSD, formatLBP, exportToPDF } from '../utils/helpers';
import { useAppStore } from '../stores/appStore';
import { FileDown, FileSpreadsheet, Printer } from 'lucide-react';

type ReportTab = 'daily' | 'eod' | 'profit' | 'cost';

export default function Reports() {
  const settings = useAppStore((s) => s.settings);
  const [tab, setTab] = useState<ReportTab>('daily');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState(new Date().toISOString().slice(0, 10));
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly' | 'custom'>('daily');

  const [daily, setDaily] = useState<DailySummary | null>(null);
  const [eod, setEod] = useState<EndOfDayReport | null>(null);
  const [profit, setProfit] = useState<ProfitReport | null>(null);
  const [inventory, setInventory] = useState<{ name: string; quantity: number; cost_per_unit: number; value: number }[]>([]);

  const exchangeRate = settings?.exchange_rate || 90000;

  const loadDaily = async () => setDaily(await window.electronAPI.getDailySummary(date));
  const loadEod = async () => setEod(await window.electronAPI.getEndOfDayReport(date));
  const loadProfit = async () => {
    let start = startDate, end = endDate;
    const now = new Date();
    if (period === 'daily') { start = end = now.toISOString().slice(0, 10); }
    else if (period === 'weekly') { start = new Date(now.getTime() - 7 * 86400000).toISOString().slice(0, 10); end = now.toISOString().slice(0, 10); }
    else if (period === 'monthly') { start = now.toISOString().slice(0, 7) + '-01'; end = now.toISOString().slice(0, 10); }
    setProfit(await window.electronAPI.getProfitReport(start, end));
  };
  const loadCost = async () => {
    const items = await window.electronAPI.getInventory();
    setInventory(items.map((i) => ({ name: i.name, quantity: i.quantity, cost_per_unit: i.cost_per_unit, value: i.quantity * i.cost_per_unit })));
  };

  useEffect(() => { loadDaily(); loadEod(); loadProfit(); loadCost(); }, [date, startDate, endDate, period]);

  const tabs = [
    { id: 'daily' as const, label: 'Daily Summary' },
    { id: 'eod' as const, label: 'End of Day' },
    { id: 'profit' as const, label: 'Profit Report' },
    { id: 'cost' as const, label: 'Cost Report' },
  ];

  const exportEodExcel = async () => {
    if (!eod) return;
    await window.electronAPI.exportReportExcel({
      sheetName: 'End of Day',
      rows: [
        { Field: 'Date', Value: eod.date },
        { Field: 'Sales USD', Value: eod.sales_usd },
        { Field: 'Sales LBP', Value: eod.sales_lbp },
        { Field: 'Expenses', Value: eod.expenses },
        { Field: 'COGS', Value: eod.cogs },
        { Field: 'Gross Profit', Value: eod.gross_profit },
        { Field: 'Net Profit', Value: eod.net_profit },
        { Field: 'Most Sold', Value: eod.most_sold_item },
        { Field: 'Least Sold', Value: eod.least_sold_item },
        { Field: 'Cash Drawer', Value: eod.cash_drawer_balance },
      ],
    }, `eod-report-${date}`);
  };

  const printEodPdf = () => {
    if (!eod) return;
    const content = [
      `Date: ${eod.date}`, `Sales USD: ${formatUSD(eod.sales_usd)}`, `Sales LBP: ${formatLBP(eod.sales_usd, exchangeRate)}`,
      `Expenses: ${formatUSD(eod.expenses)}`, `COGS: ${formatUSD(eod.cogs)}`,
      `Gross Profit: ${formatUSD(eod.gross_profit)}`, `Net Profit: ${formatUSD(eod.net_profit)}`,
      `Most Sold: ${eod.most_sold_item}`, `Least Sold: ${eod.least_sold_item}`,
      `Cash Drawer: ${formatUSD(eod.cash_drawer_balance)}`, `Orders: ${eod.orders_count}`,
    ].join('\n');
    exportToPDF('End of Day Report', content);
  };

  return (
    <div className="h-full overflow-y-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Reports</h1>

      <div className="flex gap-2 mb-6 overflow-x-auto">
        {tabs.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`px-5 py-2.5 rounded-xl font-semibold whitespace-nowrap ${tab === t.id ? 'bg-amigos-500 text-white' : 'bg-gray-100 dark:bg-gray-800'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'daily' && daily && (
        <div>
          <input type="date" className="input w-48 mb-4" value={date} onChange={(e) => setDate(e.target.value)} />
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { label: 'Orders', value: daily.orders_count.toString(), color: 'text-blue-500' },
              { label: 'Revenue', value: formatUSD(daily.revenue), color: 'text-amigos-500' },
              { label: 'Cost', value: formatUSD(daily.cost), color: 'text-red-400' },
              { label: 'Profit', value: formatUSD(daily.profit), color: 'text-green-500' },
              { label: 'Expenses', value: formatUSD(daily.expenses), color: 'text-yellow-500' },
              { label: 'Net Profit', value: formatUSD(daily.net_profit), color: 'text-green-600' },
            ].map((s) => (
              <div key={s.label} className="stat-card">
                <div className="text-sm text-gray-500">{s.label}</div>
                <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'eod' && eod && (
        <div>
          <div className="flex gap-2 mb-4 flex-wrap">
            <input type="date" className="input w-48" value={date} onChange={(e) => setDate(e.target.value)} />
            <button onClick={printEodPdf} className="btn-secondary flex items-center gap-2"><Printer className="w-4 h-4" /> PDF</button>
            <button onClick={exportEodExcel} className="btn-secondary flex items-center gap-2"><FileSpreadsheet className="w-4 h-4" /> Excel</button>
          </div>
          <div className="card p-6 space-y-3 max-w-lg">
            <h2 className="text-lg font-bold mb-2">End of Day — {eod.date}</h2>
            {[
              ['Sales USD', formatUSD(eod.sales_usd)],
              ['Sales LBP', formatLBP(eod.sales_usd, exchangeRate)],
              ['Expenses', formatUSD(eod.expenses)],
              ['Cost of Goods Sold', formatUSD(eod.cogs)],
              ['Gross Profit', formatUSD(eod.gross_profit)],
              ['Net Profit', formatUSD(eod.net_profit)],
              ['Most Sold Item', eod.most_sold_item],
              ['Least Sold Item', eod.least_sold_item],
              ['Cash Drawer Balance', formatUSD(eod.cash_drawer_balance)],
              ['Exchange Rate', `1 USD = ${eod.exchange_rate.toLocaleString()} L.L`],
            ].map(([label, value]) => (
              <div key={label as string} className="flex justify-between py-2 border-b border-gray-100 dark:border-gray-800">
                <span className="text-gray-500">{label}</span>
                <span className="font-semibold">{value}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'profit' && profit && (
        <div>
          <div className="flex gap-2 mb-4 flex-wrap">
            {(['daily', 'weekly', 'monthly', 'custom'] as const).map((p) => (
              <button key={p} onClick={() => setPeriod(p)} className={`px-4 py-2 rounded-xl capitalize ${period === p ? 'bg-amigos-500 text-white' : 'bg-gray-100 dark:bg-gray-800'}`}>{p}</button>
            ))}
          </div>
          {period === 'custom' && (
            <div className="flex gap-2 mb-4">
              <input type="date" className="input w-48" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              <input type="date" className="input w-48" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>
          )}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="stat-card"><div className="text-sm text-gray-500">Revenue</div><div className="text-2xl font-bold text-amigos-500">{formatUSD(profit.revenue)}</div></div>
            <div className="stat-card"><div className="text-sm text-gray-500">Cost</div><div className="text-2xl font-bold text-red-400">{formatUSD(profit.cost)}</div></div>
            <div className="stat-card"><div className="text-sm text-gray-500">Profit</div><div className="text-2xl font-bold text-green-500">{formatUSD(profit.profit)}</div></div>
            <div className="stat-card"><div className="text-sm text-gray-500">Margin</div><div className="text-2xl font-bold">{profit.margin.toFixed(1)}%</div></div>
          </div>
        </div>
      )}

      {tab === 'cost' && (
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-800 text-left text-sm text-gray-500">
                <th className="p-4">Ingredient</th><th className="p-4">Quantity</th><th className="p-4">Cost/Unit</th><th className="p-4">Total Value</th>
              </tr>
            </thead>
            <tbody>
              {inventory.map((i) => (
                <tr key={i.name} className="border-b border-gray-100 dark:border-gray-800/50">
                  <td className="p-4 font-semibold">{i.name}</td>
                  <td className="p-4">{i.quantity}</td>
                  <td className="p-4">{formatUSD(i.cost_per_unit)}</td>
                  <td className="p-4 font-semibold">{formatUSD(i.value)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="font-bold">
                <td className="p-4" colSpan={3}>Total Inventory Value</td>
                <td className="p-4 text-amigos-500">{formatUSD(inventory.reduce((s, i) => s + i.value, 0))}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}
