// ============================================================
// Stock Adjustment Modal - Add/remove stock with reason
// ============================================================

import { useState, useEffect } from 'react';
import { db } from '@/db';
import { useToast } from '@/hooks/useToast';
import { nowISO } from '@/utils/date';
import {
  HiOutlineXMark,
  HiOutlineCheckCircle,
  HiOutlinePlusCircle,
  HiOutlineMinusCircle
} from 'react-icons/hi2';
import type { Product } from '@/types';

interface Props {
  productId: number;
  onClose: () => void;
  onAdjusted: () => void;
}

export default function StockAdjustmentModal({ productId, onClose, onAdjusted }: Props) {
  const { showToast } = useToast();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [adjustmentType, setAdjustmentType] = useState<'add' | 'remove'>('add');
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState('');

  useEffect(() => {
    db.products.get(productId).then((p) => {
      if (p) setProduct(p);
      setLoading(false);
    });
  }, [productId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!product) return;

    const qty = parseInt(quantity) || 0;
    if (qty <= 0) {
      showToast('warning', 'Quantity must be greater than 0');
      return;
    }

    if (adjustmentType === 'remove' && qty > product.stockQuantity) {
      showToast('warning', `Cannot remove more than current stock (${product.stockQuantity})`);
      return;
    }

    if (!reason.trim()) {
      showToast('warning', 'Please provide a reason for the adjustment');
      return;
    }

    setSaving(true);
    try {
      const newStock =
        adjustmentType === 'add'
          ? product.stockQuantity + qty
          : product.stockQuantity - qty;

      await db.transaction('rw', db.products, db.stockMovements, async () => {
        // Update product stock
        await db.products.update(productId, { stockQuantity: newStock });

        // Log stock movement
        await db.stockMovements.add({
          productId,
          type: adjustmentType === 'add' ? 'in' : 'out',
          quantity: qty,
          reason: reason.trim(),
          createdAt: nowISO()
        });
      });

      showToast(
        'success',
        `Stock ${adjustmentType === 'add' ? 'added' : 'removed'}! New stock: ${newStock}`
      );
      onAdjusted();
      onClose();
    } catch (err) {
      console.error(err);
      showToast('error', 'Failed to adjust stock');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl p-8 text-center">
          <div className="animate-spin text-4xl mb-2">⏳</div>
          <p className="text-gray-500">Loading...</p>
        </div>
      </div>
    );
  }

  if (!product) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-800">Adjust Stock</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <HiOutlineXMark className="w-5 h-5" />
          </button>
        </div>

        {/* Product Info */}
        <div className="p-4 bg-gray-50 border-b border-gray-200">
          <p className="font-semibold text-gray-800">{product.name}</p>
          <p className="text-sm text-gray-600 mt-1">
            Current stock: <span className="font-bold">{product.stockQuantity}</span>
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {/* Adjustment Type */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Adjustment Type
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setAdjustmentType('add')}
                className={`py-3 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors ${
                  adjustmentType === 'add'
                    ? 'bg-green-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <HiOutlinePlusCircle className="w-5 h-5" />
                Add Stock
              </button>
              <button
                type="button"
                onClick={() => setAdjustmentType('remove')}
                className={`py-3 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors ${
                  adjustmentType === 'remove'
                    ? 'bg-red-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <HiOutlineMinusCircle className="w-5 h-5" />
                Remove Stock
              </button>
            </div>
          </div>

          {/* Quantity */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Quantity
            </label>
            <input
              type="number"
              min="1"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 text-lg"
              placeholder="0"
              autoFocus
            />
          </div>

          {/* Reason */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Reason *
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              placeholder={
                adjustmentType === 'add'
                  ? 'e.g., Restocked from supplier, Received shipment'
                  : 'e.g., Damaged, Lost, Returned to supplier'
              }
            />
          </div>

          {/* Preview */}
          {quantity && parseInt(quantity) > 0 && (
            <div
              className={`rounded-lg p-3 ${
                adjustmentType === 'add'
                  ? 'bg-green-50 border border-green-200'
                  : 'bg-red-50 border border-red-200'
              }`}
            >
              <div className="flex justify-between text-sm">
                <span>New stock will be:</span>
                <span className="font-bold">
                  {adjustmentType === 'add'
                    ? product.stockQuantity + parseInt(quantity)
                    : product.stockQuantity - parseInt(quantity)}
                </span>
              </div>
            </div>
          )}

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
                  Adjusting...
                </>
              ) : (
                <>
                  <HiOutlineCheckCircle className="w-5 h-5" />
                  Confirm Adjustment
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}