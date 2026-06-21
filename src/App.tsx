import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAppStore } from './stores/appStore';
import Login from './pages/Login';
import Layout from './components/Layout';
import Home from './pages/Home';
import POS from './pages/POS';
import Products from './pages/Products';
import Inventory from './pages/Inventory';
import Reports from './pages/Reports';
import Analytics from './pages/Analytics';
import Customers from './pages/Customers';
import Tables from './pages/Tables';
import Expenses from './pages/Expenses';
import Settings from './pages/Settings';
import Users from './pages/Users';
import Backup from './pages/Backup';
import { hasPermission } from './utils/helpers';

function ProtectedRoute({ children, permission }: { children: React.ReactNode; permission?: string }) {
  const user = useAppStore((s) => s.user);
  if (!user) return <Navigate to="/login" replace />;
  if (permission && !hasPermission(user.role, permission)) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export default function App() {
  const { setSettings } = useAppStore();

  useEffect(() => {
    document.documentElement.classList.remove('dark');
  }, []);

  useEffect(() => {
    window.electronAPI?.getSettings().then((settings) => {
      setSettings(settings);
    });
  }, [setSettings]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<ProtectedRoute permission="sales"><Layout /></ProtectedRoute>}>
          <Route index element={<Home />} />
          <Route path="sales" element={<POS />} />
          <Route path="products" element={<ProtectedRoute permission="products"><Products /></ProtectedRoute>} />
          <Route path="inventory" element={<ProtectedRoute permission="inventory"><Inventory /></ProtectedRoute>} />
          <Route path="reports" element={<ProtectedRoute permission="reports"><Reports /></ProtectedRoute>} />
          <Route path="analytics" element={<ProtectedRoute permission="analytics"><Analytics /></ProtectedRoute>} />
          <Route path="customers" element={<ProtectedRoute permission="customers"><Customers /></ProtectedRoute>} />
          <Route path="tables" element={<ProtectedRoute permission="tables"><Tables /></ProtectedRoute>} />
          <Route path="expenses" element={<ProtectedRoute permission="expenses"><Expenses /></ProtectedRoute>} />
          <Route path="settings" element={<ProtectedRoute permission="settings"><Settings /></ProtectedRoute>} />
          <Route path="users" element={<ProtectedRoute permission="users"><Users /></ProtectedRoute>} />
          <Route path="backup" element={<ProtectedRoute permission="backup"><Backup /></ProtectedRoute>} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
