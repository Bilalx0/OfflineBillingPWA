// ============================================================
// Settings - Shop info, backup, restore, clear data
// ============================================================

import { useState, useEffect, useRef } from 'react';
import { db, exportDatabase, importDatabase, clearAllData } from '@/db';
import { useToast } from '@/hooks/useToast';
import {
  HiOutlineCog6Tooth,
  HiOutlineCheckCircle,
  HiOutlineArrowDownTray,
  HiOutlineArrowUpTray,
  HiOutlineTrash,
  HiOutlinePhoto
} from 'react-icons/hi2';
import type { ShopSettings } from '@/types';
import ConfirmDialog from './ConfirmDialog';

export default function Settings() {
  const { showToast } = useToast();
  const logoInputRef = useRef<HTMLInputElement>(null);

  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [clearing, setClearing] = useState(false);

  // Dialogs
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showImportConfirm, setShowImportConfirm] = useState(false);
  const [pendingImportData, setPendingImportData] = useState<string | null>(null);

  const [form, setForm] = useState({
    shopName: '',
    address: '',
    phone: '',
    logo: ''
  });

  // Load settings
  useEffect(() => {
    db.settings.toCollection().first().then((s) => {
      if (s) {
        setSettings(s);
        setForm({
          shopName: s.shopName,
          address: s.address,
          phone: s.phone,
          logo: s.logo
        });
      }
      setLoading(false);
    });
  }, []);

  // Save shop info
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings?.id) return;

    if (!form.shopName.trim()) {
      showToast('warning', 'Shop name is required');
      return;
    }

    setSaving(true);
    try {
      await db.settings.update(settings.id, {
        shopName: form.shopName.trim(),
        address: form.address.trim(),
        phone: form.phone.trim(),
        logo: form.logo
      });
      showToast('success', 'Settings saved!');
    } catch (err) {
      console.error(err);
      showToast('error', 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  // Handle logo upload
  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      showToast('warning', 'Logo must be less than 2MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      setForm({ ...form, logo: dataUrl });
    };
    reader.readAsDataURL(file);

    if (logoInputRef.current) logoInputRef.current.value = '';
  };

  // Export backup
  const handleExport = async () => {
    try {
      const json = await exportDatabase();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `shopbilling-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast('success', 'Backup downloaded!');
    } catch (err) {
      console.error(err);
      showToast('error', 'Failed to export backup');
    }
  };

  // Import backup (file reader)
  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      try {
        JSON.parse(content); // Validate JSON
        setPendingImportData(content);
        setShowImportConfirm(true);
      } catch {
        showToast('error', 'Invalid backup file');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Confirm import
  const confirmImport = async () => {
    if (!pendingImportData) return;
    setImporting(true);
    try {
      await importDatabase(pendingImportData);
      showToast('success', 'Backup restored! Reloading...');
      setTimeout(() => window.location.reload(), 1500);
    } catch (err) {
      console.error(err);
      showToast('error', 'Failed to restore backup');
    } finally {
      setImporting(false);
      setShowImportConfirm(false);
      setPendingImportData(null);
    }
  };

  // Clear all data
  const handleClear = async () => {
    setClearing(true);
    try {
      await clearAllData();
      showToast('success', 'All data cleared! Reloading...');
      setTimeout(() => window.location.reload(), 1500);
    } catch (err) {
      console.error(err);
      showToast('error', 'Failed to clear data');
    } finally {
      setClearing(false);
      setShowClearConfirm(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin text-4xl">⏳</div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
          <HiOutlineCog6Tooth className="w-8 h-8 text-primary-600" />
          Settings
        </h1>
        <p className="text-gray-500 mt-1">Manage your shop information and data</p>
      </div>

      {/* Shop Info */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h2 className="text-lg font-bold text-gray-800 mb-4">Shop Information</h2>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Shop Name *
            </label>
            <input
              type="text"
              value={form.shopName}
              onChange={(e) => setForm({ ...form, shopName: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              placeholder="Your shop name"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Address
            </label>
            <textarea
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              rows={2}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              placeholder="Shop address"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Phone Number
            </label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              placeholder="03001234567"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Shop Logo
            </label>
            <div className="flex items-center gap-4">
              {form.logo ? (
                <img
                  src={form.logo}
                  alt="Logo"
                  className="w-20 h-20 object-contain border border-gray-200 rounded-lg"
                />
              ) : (
                <div className="w-20 h-20 bg-gray-100 rounded-lg flex items-center justify-center">
                  <HiOutlinePhoto className="w-8 h-8 text-gray-400" />
                </div>
              )}
              <div className="flex-1 space-y-2">
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium flex items-center gap-2"
                >
                  <HiOutlinePhoto className="w-5 h-5" />
                  {form.logo ? 'Change Logo' : 'Upload Logo'}
                </button>
                {form.logo && (
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, logo: '' })}
                    className="block text-sm text-red-600 hover:underline"
                  >
                    Remove logo
                  </button>
                )}
                <p className="text-xs text-gray-500">
                  Appears on invoices. Max 2MB.
                </p>
              </div>
              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                onChange={handleLogoChange}
                className="hidden"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-gray-200">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-3 bg-primary-600 hover:bg-primary-700 disabled:bg-gray-300 text-white rounded-lg font-medium flex items-center gap-2"
            >
              {saving ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <HiOutlineCheckCircle className="w-5 h-5" />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Backup & Restore */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h2 className="text-lg font-bold text-gray-800 mb-4">Backup & Restore</h2>
        <p className="text-sm text-gray-600 mb-4">
          Export your data as a backup file. Save it to Google Drive, USB, or email it to yourself.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <button
            onClick={handleExport}
            className="px-4 py-4 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium flex items-center justify-center gap-2"
          >
            <HiOutlineArrowDownTray className="w-5 h-5" />
            Export Backup (JSON)
          </button>
          <label className="px-4 py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium flex items-center justify-center gap-2 cursor-pointer">
            <HiOutlineArrowUpTray className="w-5 h-5" />
            Restore from Backup
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              className="hidden"
            />
          </label>
        </div>

        <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800">
          💡 <strong>Tip:</strong> Export a backup regularly and save it to a safe place.
          If you clear browser data or change devices, you can restore from this file.
        </div>
      </div>

      {/* Danger Zone */}
      <div className="bg-white rounded-xl shadow-sm p-6 border-2 border-red-200">
        <h2 className="text-lg font-bold text-red-700 mb-2">Danger Zone</h2>
        <p className="text-sm text-gray-600 mb-4">
          These actions are permanent and cannot be undone.
        </p>

        <button
          onClick={() => setShowClearConfirm(true)}
          className="px-4 py-3 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg font-medium flex items-center gap-2 border border-red-200"
        >
          <HiOutlineTrash className="w-5 h-5" />
          Clear All Data
        </button>
        <p className="text-xs text-gray-500 mt-2">
          Deletes all customers, products, bills, and settings.
        </p>
      </div>

      {/* App Info */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h2 className="text-lg font-bold text-gray-800 mb-2">About</h2>
        <div className="text-sm text-gray-600 space-y-1">
          <p>
            <strong>ShopBilling</strong> — Offline-first billing app f45`or spare parts shops
          </p>
          <p>Version 1.0.0</p>
          <p>All data is stored locally in your browser (IndexedDB).</p>
          <p>No internet required. No cloud. Your data stays on this device.</p>
        </div>
      </div>

      {/* Confirm Dialogs */}
      {showImportConfirm && (
        <ConfirmDialog
          title="Restore from Backup?"
          message="This will REPLACE all current data with the backup.\n\nMake sure you have a recent backup of your current data first.\n\nThis action cannot be undone."
          confirmText="Yes, Restore"
          variant="warning"
          onConfirm={confirmImport}
          onCancel={() => {
            setShowImportConfirm(false);
            setPendingImportData(null);
          }}
          loading={importing}
        />
      )}

      {showClearConfirm && (
        <ConfirmDialog
          title="Clear All Data?"
          message="This will PERMANENTLY delete:\n\n• All customers\n• All products\n• All bills\n• All payment records\n• All stock movements\n\nThis action CANNOT be undone."
          confirmText="Yes, Delete Everything"
          variant="danger"
          onConfirm={handleClear}
          onCancel={() => setShowClearConfirm(false)}
          loading={clearing}
        />
      )}
    </div>
  );
}