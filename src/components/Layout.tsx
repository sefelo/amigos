import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAppStore } from '../stores/appStore';
import {
  Grid3X3, LogOut, Sun, UtensilsCrossed,
} from 'lucide-react';

export default function Layout() {
  const { user, setUser, settings } = useAppStore();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    setUser(null);
    navigate('/login');
  };

  const currentLabel =
    location.pathname === '/sales' ? 'Sales' :
    location.pathname === '/products' ? 'Products' :
    location.pathname === '/inventory' ? 'Inventory' :
    location.pathname === '/reports' ? 'Reports' :
    location.pathname === '/analytics' ? 'Analytics' :
    location.pathname === '/customers' ? 'Customers' :
    location.pathname === '/tables' ? 'Tables' :
    location.pathname === '/expenses' ? 'Expenses' :
    location.pathname === '/settings' ? 'Settings' :
    location.pathname === '/users' ? 'Users' :
    location.pathname === '/backup' ? 'Backup' :
    'Home';

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <header className="flex items-center justify-between gap-4 border-b border-rose-100 bg-white/95 px-4 py-3 backdrop-blur">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-amigos-500 flex items-center justify-center flex-shrink-0">
            <UtensilsCrossed className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-sm truncate">{settings?.store_name || 'Amigos'}</div>
            <div className="text-xs text-gray-500 capitalize">{user?.role} · {currentLabel}</div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <NavLink
            to="/"
            className={({ isActive }) =>
              `flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
                isActive ? 'bg-amigos-500 text-white' : 'bg-rose-50 text-gray-700 hover:bg-rose-100'
              }`
            }
          >
            <Grid3X3 className="w-4 h-4" />
            Home
          </NavLink>
          <div className="flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-2 text-sm text-gray-500">
            <Sun className="w-4 h-4 text-amigos-500" />
            Light
          </div>
          <button onClick={handleLogout} className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-2 text-sm font-semibold text-red-500 hover:bg-red-100 transition-all">
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </header>

      <main className="flex-1 overflow-hidden">
        <Outlet />
      </main>
    </div>
  );
}
