import { useState } from 'react';
import { Database, Download, Upload, CheckCircle, AlertCircle } from 'lucide-react';

export default function Backup() {
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const backup = async () => {
    const result = await window.electronAPI.backupDatabase();
    if (result.success) setMessage({ type: 'success', text: `Backup saved to ${result.path}` });
    else setMessage({ type: 'error', text: result.error || 'Backup failed' });
  };

  const restore = async () => {
    if (!confirm('This will replace all current data. Continue?')) return;
    const result = await window.electronAPI.restoreDatabase();
    if (result.success) setMessage({ type: 'success', text: 'Database restored. Please restart the app.' });
    else setMessage({ type: 'error', text: result.error || 'Restore failed' });
  };

  return (
    <div className="h-full overflow-y-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Backup & Restore</h1>

      {message && (
        <div className={`card p-4 mb-6 flex items-center gap-3 ${message.type === 'success' ? 'border-green-500/30 bg-green-500/5' : 'border-red-500/30 bg-red-500/5'}`}>
          {message.type === 'success' ? <CheckCircle className="w-5 h-5 text-green-500" /> : <AlertCircle className="w-5 h-5 text-red-500" />}
          <span>{message.text}</span>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6 max-w-2xl">
        <div className="card p-6">
          <Database className="w-10 h-10 text-amigos-500 mb-4" />
          <h2 className="text-lg font-bold mb-2">Manual Backup</h2>
          <p className="text-sm text-gray-500 mb-4">Export your entire database to a file for safekeeping.</p>
          <button onClick={backup} className="btn-primary w-full flex items-center justify-center gap-2">
            <Download className="w-4 h-4" /> Create Backup
          </button>
        </div>

        <div className="card p-6">
          <Upload className="w-10 h-10 text-blue-500 mb-4" />
          <h2 className="text-lg font-bold mb-2">Restore Backup</h2>
          <p className="text-sm text-gray-500 mb-4">Import a previously saved database backup file.</p>
          <button onClick={restore} className="btn-secondary w-full flex items-center justify-center gap-2 border-2 border-blue-500 text-blue-500">
            <Upload className="w-4 h-4" /> Restore Backup
          </button>
        </div>
      </div>

      <div className="card p-6 mt-6 max-w-2xl">
        <h2 className="font-bold mb-2">Automatic Backup</h2>
        <p className="text-sm text-gray-500">
          The database is stored locally and persists between sessions. Create regular manual backups
          to protect your business data. Backups include all products, orders, inventory, customers, and settings.
        </p>
      </div>
    </div>
  );
}
