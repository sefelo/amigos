import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../stores/appStore';
import { UtensilsCrossed } from 'lucide-react';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { setUser } = useAppStore();
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      if (!window.electronAPI) {
        setError('This app must be opened with npm run electron:dev. The browser version cannot log in because it has no database connection.');
        return;
      }
      const result = await window.electronAPI.login(username, password);
      if (result.success && result.user) {
        setUser(result.user);
        navigate('/');
      } else {
        setError(result.error || 'Login failed');
      }
    } catch {
      setError('Could not reach the desktop backend. Close the browser tab and open the app with npm run electron:dev.');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-rose-50 via-white to-rose-100 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-amigos-500 shadow-2xl shadow-amigos-500/30 mb-4">
            <UtensilsCrossed className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Amigos Snack</h1>
          <p className="text-gray-500 mt-2">Point of Sale System</p>
        </div>

        <form onSubmit={handleLogin} className="card p-8 bg-white/95 backdrop-blur border-rose-100 shadow-xl shadow-rose-200/40">
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm text-center">
              {error}
            </div>
          )}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1.5">Username</label>
              <input
                className="input bg-white border-rose-200 text-gray-900 placeholder:text-gray-400"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
                autoFocus
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1.5">Password</label>
              <input
                type="password"
                className="input bg-white border-rose-200 text-gray-900 placeholder:text-gray-400"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
              />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full py-3.5 text-lg mt-2">
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
