// ============================================================
// Main App Layout - Sidebar + Content Area
// ============================================================

import { NavLink, Outlet } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { db, ensureDefaultSettings } from '@/db';
import {
  HiOutlineHome,
  HiOutlineDocumentText,
  HiOutlineClipboardDocumentList,
  HiOutlineUsers,
  HiOutlineCube,
  HiOutlineCog6Tooth,
  HiOutlineWifi,
  HiOutlineSignalSlash
} from 'react-icons/hi2';
import type { ShopSettings } from '@/types';

const navItems = [
  { to: '/', label: 'Dashboard', icon: HiOutlineHome },
  { to: '/new-bill', label: 'New Bill', icon: HiOutlineDocumentText },
  { to: '/bills', label: 'Bills History', icon: HiOutlineClipboardDocumentList },
  { to: '/customers', label: 'Customers', icon: HiOutlineUsers },
  { to: '/inventory', label: 'Inventory', icon: HiOutlineCube },
  { to: '/settings', label: 'Settings', icon: HiOutlineCog6Tooth }
];

export default function Layout() {
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  useEffect(() => {
    ensureDefaultSettings().then(async () => {
      const s = await db.settings.toCollection().first();
      if (s) setSettings(s);
    });

    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <aside className="w-64 bg-primary-800 text-white flex flex-col shadow-xl">
        {/* Shop Header */}
        <div className="p-4 border-b border-primary-700">
          <div className="flex items-center gap-3">
            {settings?.logo ? (
              <img src={settings.logo} alt="Logo" className="w-10 h-10 rounded-lg object-cover" />
            ) : (
              <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                <HiOutlineCube className="w-6 h-6" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <h1 className="font-bold text-lg truncate">
                {settings?.shopName || 'ShopBilling'}
              </h1>
              <p className="text-xs text-primary-200">Spare Parts Billing</p>
            </div>  
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-lg text-base font-medium transition-colors ${
                    isActive
                      ? 'bg-white text-primary-800 shadow-md'
                      : 'text-white/90 hover:bg-primary-700'
                  }`
                }
              >
                <Icon className="w-6 h-6" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Offline Indicator */}
        <div className="p-3 border-t border-primary-700">
          <div
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs ${
              isOffline ? 'bg-yellow-500/20 text-yellow-200' : 'bg-green-500/20 text-green-200'
            }`}
          >
            {isOffline ? (
              <HiOutlineSignalSlash className="w-4 h-4" />
            ) : (
              <HiOutlineWifi className="w-4 h-4" />
            )}
            <span className={`w-2 h-2 rounded-full ${isOffline ? 'bg-yellow-400' : 'bg-green-400'}`} />
            {isOffline ? 'Offline Mode' : 'All data saved locally'}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <div className="p-6 max-w-7xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}