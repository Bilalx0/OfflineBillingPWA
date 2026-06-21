// ============================================================
// ShopBilling - Application Entry Point
// ============================================================

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';

// Import PWA registration with proper types
import { registerSW } from 'virtual:pwa-register';

// Register service worker for offline support
registerSW({
  immediate: true,
  onRegisteredSW(swUrl: string, r: ServiceWorkerRegistration | undefined) {
    console.log('Service worker registered:', swUrl);
    // Check for updates every hour
    if (r) {
      setInterval(() => r.update(), 60 * 60 * 1000);
    }
  },
  onNeedRefresh() {
    if (confirm('A new version is available. Reload to update?')) {
      window.location.reload();
    }
  },
  onOfflineReady() {
    console.log('✅ App is ready to work offline!');
  }
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);