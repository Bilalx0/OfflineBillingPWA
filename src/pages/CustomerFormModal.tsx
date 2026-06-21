// ============================================================
// Customer Form Modal - Add or edit a customer
// ============================================================

import { useState, useEffect } from 'react';
import { db } from '@/db';
import { useToast } from '@/hooks/useToast';
import { nowISO } from '@/utils/date';
import {
  HiOutlineXMark,
  HiOutlineCheckCircle,
  HiOutlineUser
} from 'react-icons/hi2';
import type { Customer } from '@/types';

interface Props {
  customerId: number | null; // null = add new
  onClose: () => void;
  onSaved: () => void;
}

export default function CustomerFormModal({ customerId, onClose, onSaved }: Props) {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    phone: '',
    address: ''
  });

  // Load existing customer if editing
  useEffect(() => {
    if (customerId) {
      setLoading(true);
      db.customers.get(customerId).then((c) => {
        if (c) {
          setForm({
            name: c.name,
            phone: c.phone,
            address: c.address
          });
        }
        setLoading(false);
      });
    }
  }, [customerId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.name.trim()) {
      showToast('warning', 'Customer name is required');
      return;
    }

    setSaving(true);
    try {
      if (customerId) {
        await db.customers.update(customerId, {
          name: form.name.trim(),
          phone: form.phone.trim(),
          address: form.address.trim()
        });
        showToast('success', 'Customer updated!');
      } else {
        await db.customers.add({
          name: form.name.trim(),
          phone: form.phone.trim(),
          address: form.address.trim(),
          totalUdhaar: 0,
          createdAt: nowISO()
        });
        showToast('success', 'Customer added!');
      }

      onSaved();
      onClose();
    } catch (err) {
      console.error(err);
      showToast('error', 'Failed to save customer');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <HiOutlineUser className="w-6 h-6 text-primary-600" />
            {customerId ? 'Edit Customer' : 'Add New Customer'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <HiOutlineXMark className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin text-4xl mb-2">⏳</div>
              <p className="text-gray-500">Loading...</p>
            </div>
          ) : (
            <>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  Customer Name *
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g., Ahmed Khan"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                  autoFocus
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
                  placeholder="03001234567"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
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
                  placeholder="Street, area, city"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div className="flex gap-2 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 px-4 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 px-4 py-3 bg-primary-600 hover:bg-primary-700 disabled:bg-gray-300 text-white rounded-lg font-medium flex items-center justify-center gap-2"
                >
                  {saving ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <HiOutlineCheckCircle className="w-5 h-5" />
                      {customerId ? 'Update' : 'Add Customer'}
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
}