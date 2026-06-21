import { useEffect, useState } from 'react';
import type { User } from '../types';
import { Plus, Trash2 } from 'lucide-react';

export default function Users() {
  const [users, setUsers] = useState<User[]>([]);
  const [form, setForm] = useState<{ id?: number; username: string; password: string; role: string; name: string } | null>(null);

  const load = async () => setUsers(await window.electronAPI.getUsers());
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!form) return;
    if (form.id) await window.electronAPI.updateUser(form.id, form);
    else await window.electronAPI.createUser(form);
    setForm(null);
    load();
  };

  const remove = async (id: number) => {
    if (confirm('Delete user?')) { await window.electronAPI.deleteUser(id); load(); }
  };

  const roleColors: Record<string, string> = {
    admin: 'bg-purple-500/10 text-purple-500',
    manager: 'bg-blue-500/10 text-blue-500',
    cashier: 'bg-green-500/10 text-green-500',
  };

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">User Management</h1>
        <button onClick={() => setForm({ username: '', password: '', role: 'cashier', name: '' })} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" /> Add User
        </button>
      </div>

      <div className="grid gap-3 max-w-lg">
        {users.map((u) => (
          <div key={u.id} className="card p-4 flex items-center justify-between">
            <div>
              <div className="font-bold">{u.name}</div>
              <div className="text-sm text-gray-500">@{u.username}</div>
            </div>
            <div className="flex items-center gap-2">
              <span className={`px-3 py-1 rounded-full text-xs font-bold capitalize ${roleColors[u.role]}`}>{u.role}</span>
              <button onClick={() => setForm({ ...u, password: '' })} className="text-sm text-amigos-500 px-2">Edit</button>
              <button onClick={() => remove(u.id)} className="p-1 text-red-400"><Trash2 className="w-4 h-4" /></button>
            </div>
          </div>
        ))}
      </div>

      {form && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="card p-6 w-full max-w-md space-y-4">
            <h2 className="text-xl font-bold">{form.id ? 'Edit' : 'Add'} User</h2>
            <input className="input" placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input className="input" placeholder="Username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
            <input className="input" type="password" placeholder={form.id ? 'New Password (leave blank to keep)' : 'Password'} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            <select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              <option value="admin">Admin — Full Access</option>
              <option value="manager">Manager — Reports + Sales</option>
              <option value="cashier">Cashier — Sales Only</option>
            </select>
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
