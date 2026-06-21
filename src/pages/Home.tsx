import { NavLink } from 'react-router-dom';
import { useAppStore } from '../stores/appStore';
import { hasPermission } from '../utils/helpers';
import {
  ShoppingCart, Package, Warehouse, BarChart3, TrendingUp,
  Users, Grid3X3, Receipt, Settings, UserCog, Database,
} from 'lucide-react';

const modules = [
  { path: '/sales', title: 'Sales', description: 'Open the POS and start taking orders.', icon: ShoppingCart, permission: 'sales' },
  { path: '/products', title: 'Products', description: 'Create and edit menu items.', icon: Package, permission: 'products' },
  { path: '/inventory', title: 'Inventory', description: 'Track stock and ingredients.', icon: Warehouse, permission: 'inventory' },
  { path: '/reports', title: 'Reports', description: 'View daily and profit reports.', icon: BarChart3, permission: 'reports' },
  { path: '/analytics', title: 'Analytics', description: 'Check performance and trends.', icon: TrendingUp, permission: 'analytics' },
  { path: '/customers', title: 'Customers', description: 'Manage loyalty and customer records.', icon: Users, permission: 'customers' },
  { path: '/tables', title: 'Tables', description: 'Manage dine-in table status.', icon: Grid3X3, permission: 'tables' },
  { path: '/expenses', title: 'Expenses', description: 'Log business expenses.', icon: Receipt, permission: 'expenses' },
  { path: '/settings', title: 'Settings', description: 'Store info, tax, and exchange rate.', icon: Settings, permission: 'settings' },
  { path: '/users', title: 'Users', description: 'Manage staff accounts and roles.', icon: UserCog, permission: 'users' },
  { path: '/backup', title: 'Backup', description: 'Backup or restore the database.', icon: Database, permission: 'backup' },
];

export default function Home() {
  const user = useAppStore((state) => state.user);
  const settings = useAppStore((state) => state.settings);

  const visibleModules = modules.filter((module) => user && hasPermission(user.role, module.permission));

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="card p-6 bg-white/90 border-rose-100 shadow-xl shadow-rose-200/30">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 rounded-2xl bg-amigos-500 flex items-center justify-center">
              <Grid3X3 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Main Menu</h1>
              <p className="text-sm text-gray-500">Choose where you want to go next.</p>
            </div>
          </div>
          <div className="text-sm text-gray-500">
            {settings?.store_name || 'Amigos Snack'} · {user?.role}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visibleModules.map((module) => {
            const Icon = module.icon;
            return (
              <NavLink
                key={module.path}
                to={module.path}
                className="card group p-5 bg-white border-rose-100 hover:border-amigos-300 hover:shadow-lg hover:shadow-rose-200/40 transition-all"
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-amigos-500/10 text-amigos-500 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-lg font-semibold text-gray-900">{module.title}</div>
                    <p className="mt-1 text-sm text-gray-500 leading-6">{module.description}</p>
                  </div>
                </div>
              </NavLink>
            );
          })}
        </div>
      </div>
    </div>
  );
}