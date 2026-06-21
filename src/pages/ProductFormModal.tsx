// ============================================================
// Product Form Modal - Add or edit a product
// ============================================================

import { useState, useEffect } from 'react';
import { db } from '@/db';
import { useToast } from '@/hooks/useToast';
import { round2 } from '@/utils/currency';
import { nowISO } from '@/utils/date';
import {
  HiOutlineXMark,
  HiOutlineCheckCircle,
  HiOutlineCube
} from 'react-icons/hi2';
import type { Product, ProductCategory } from '@/types';

interface Props {
  productId: number | null; // null = add new
  onClose: () => void;
  onSaved: () => void;
}

export default function ProductFormModal({ productId, onClose, onSaved }: Props) {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    category: 'motorcycle' as ProductCategory,
    purchasePrice: '',
    salePrice: '',
    stockQuantity: '',
    lowStockAlert: '5'
  });

  // Load existing product if editing
  useEffect(() => {
    if (productId) {
      setLoading(true);
      db.products.get(productId).then((p) => {
        if (p) {
          setForm({
            name: p.name,
            category: p.category,
            purchasePrice: p.purchasePrice.toString(),
            salePrice: p.salePrice.toString(),
            stockQuantity: p.stockQuantity.toString(),
            lowStockAlert: p.lowStockAlert.toString()
          });
        }
        setLoading(false);
      });
    }
  }, [productId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.name.trim()) {
      showToast('warning', 'Product name is required');
      return;
    }

    const purchasePrice = round2(parseFloat(form.purchasePrice) || 0);
    const salePrice = round2(parseFloat(form.salePrice) || 0);
    const stockQuantity = parseInt(form.stockQuantity) || 0;
    const lowStockAlert = parseInt(form.lowStockAlert) || 5;

    if (salePrice <= 0) {
      showToast('warning', 'Sale price must be greater than 0');
      return;
    }

    setSaving(true);
    try {
      if (productId) {
        // Update existing product
        await db.products.update(productId, {
          name: form.name.trim(),
          category: form.category,
          purchasePrice,
          salePrice,
          stockQuantity,
          lowStockAlert
        });
        showToast('success', 'Product updated!');
      } else {
        // Add new product
        await db.products.add({
          name: form.name.trim(),
          category: form.category,
          purchasePrice,
          salePrice,
          stockQuantity,
          lowStockAlert,
          createdAt: nowISO()
        });
        showToast('success', 'Product added!');
      }

      onSaved();
      onClose();
    } catch (err) {
      console.error(err);
      showToast('error', 'Failed to save product');
    } finally {
      setSaving(false);
    }
  };

  const profit = round2(
    (parseFloat(form.salePrice) || 0) - (parseFloat(form.purchasePrice) || 0)
  );
  const profitMargin =
    parseFloat(form.purchasePrice) > 0
      ? round2((profit / parseFloat(form.purchasePrice)) * 100)
      : 0;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <HiOutlineCube className="w-6 h-6 text-primary-600" />
            {productId ? 'Edit Product' : 'Add New Product'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg"
          >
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
              {/* Name */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g., Chain Sprocket Set, Brake Shoe"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                  autoFocus
                />
              </div>

              {/* Category */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  Category
                </label>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value as ProductCategory })
                  }
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                >
                  <option value="motorcycle">Motorcycle</option>
                  <option value="rickshaw">Rickshaw</option>
                  <option value="both">Both (Motorcycle & Rickshaw)</option>
                </select>
              </div>

              {/* Prices */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Purchase Price (₨)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.purchasePrice}
                    onChange={(e) => setForm({ ...form, purchasePrice: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Sale Price (₨) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.salePrice}
                    onChange={(e) => setForm({ ...form, salePrice: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                    placeholder="0"
                  />
                </div>
              </div>

              {/* Profit preview */}
              {parseFloat(form.purchasePrice) > 0 && parseFloat(form.salePrice) > 0 && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-green-700">Profit per unit:</span>
                    <span className="font-bold text-green-900">
                      ₨ {profit.toLocaleString()} ({profitMargin}%)
                    </span>
                  </div>
                </div>
              )}

              {/* Stock */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Current Stock
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.stockQuantity}
                    onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Low Stock Alert
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.lowStockAlert}
                    onChange={(e) => setForm({ ...form, lowStockAlert: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                    placeholder="5"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Alert when stock ≤ this
                  </p>
                </div>
              </div>

              {/* Actions */}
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
                      {productId ? 'Update' : 'Add Product'}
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