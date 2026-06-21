// ============================================================
// ShopBilling - Main Application Component
// Sets up routing and global providers
// ============================================================

import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ToastProvider } from '@/hooks/useToast';
import Layout from '@/components/Layout';

// Import all page components
import Dashboard  from '@/pages/Dashboard';
import NewBill from '@/pages/NewBill';
import BillsHistory from '@/pages/BillsHistory';
import Customers from '@/pages/Customers';
import Inventory from '@/pages/Inventory';
import Settings from '@/pages/Settings';

export default function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/new-bill" element={<NewBill />} />
            <Route path="/bills" element={<BillsHistory />} />
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/customers" element={<Customers />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}