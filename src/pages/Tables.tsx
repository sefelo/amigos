import { useEffect, useState } from 'react';
import type { Table } from '../types';

export default function TablesPage() {
  const [tables, setTables] = useState<Table[]>([]);

  const load = async () => setTables(await window.electronAPI.getTables());
  useEffect(() => { load(); }, []);

  const toggleStatus = async (table: Table) => {
    const newStatus = table.status === 'available' ? 'occupied' : 'available';
    await window.electronAPI.updateTable(table.id, { status: newStatus, current_order_id: null });
    load();
  };

  return (
    <div className="h-full overflow-y-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Restaurant Tables</h1>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
        {tables.map((table) => (
          <button
            key={table.id}
            onClick={() => toggleStatus(table)}
            className={`card p-6 text-center transition-all touch-manipulation min-h-[140px] flex flex-col items-center justify-center ${
              table.status === 'occupied'
                ? 'ring-2 ring-red-500 bg-red-500/5'
                : 'ring-2 ring-green-500/30 hover:ring-green-500'
            }`}
          >
            <div className="text-3xl font-bold mb-2">{table.number}</div>
            <div className="text-sm text-gray-500">{table.name}</div>
            <div className={`mt-3 px-3 py-1 rounded-full text-xs font-bold uppercase ${
              table.status === 'occupied' ? 'bg-red-500/10 text-red-500' : 'bg-green-500/10 text-green-500'
            }`}>
              {table.status}
            </div>
          </button>
        ))}
      </div>
      <p className="text-sm text-gray-500 mt-4">Tap a table to toggle between Available and Occupied</p>
    </div>
  );
}
