// ============================================================
// Bill Summary - Totals, payment status, save button
// ============================================================

import { useState } from 'react';
import {
  HiOutlineBanknotes,
  HiOutlineCheckCircle,
  HiOutlineCreditCard,
  HiOutlineClipboardDocumentList,
  HiOutlineArrowPath,
  HiOutlineExclamationTriangle,
  HiOutlineSparkles
} from 'react-icons/hi2';
import type { PaymentStatus } from '@/types';
import { formatPKR, round2 } from '@/utils/currency';
import type { BillItemDraft } from './BillItemsTable';

interface Props {
  items: BillItemDraft[];
  hasOverStock: boolean;
  canSave: boolean;
  onSave: (status: PaymentStatus, paidAmount: number) => void;
  onReset: () => void;
  saving: boolean;
}

export default function BillSummary({
  items,
  hasOverStock,
  canSave,
  onSave,
  onReset,
  saving
}: Props) {
  const [status, setStatus] = useState<PaymentStatus>('paid');
  const [paidAmount, setPaidAmount] = useState<string>('');

  const subtotal = round2(items.reduce((sum, i) => sum + i.totalPrice, 0));

  const handleStatusChange = (newStatus: PaymentStatus) => {
    setStatus(newStatus);
    if (newStatus === 'paid') {
      setPaidAmount(subtotal.toString());
    } else if (newStatus === 'udhaar') {
      setPaidAmount('0');
    } else if (newStatus === 'partial') {
      setPaidAmount('0');
    }
  };

  const paid = status === 'paid' ? subtotal : round2(parseFloat(paidAmount) || 0);
  const due = round2(Math.max(0, subtotal - paid));

  const handlePaidChange = (val: string) => {
    const num = round2(parseFloat(val) || 0);
    setPaidAmount(Math.min(num, subtotal).toString());
  };

  const handleSave = () => {
    onSave(status, paid);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm p-5 sticky top-4">
      <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
        <HiOutlineBanknotes className="w-5 h-5 text-primary-600" />
        Bill Summary
      </h3>

      {/* Totals */}
      <div className="space-y-2 mb-5 pb-4 border-b border-gray-200">
        <div className="flex justify-between text-gray-600">
          <span className="flex items-center gap-1">
            <HiOutlineSparkles className="w-4 h-4" />
            Items:
          </span>
          <span>{items.length}</span>
        </div>
        <div className="flex justify-between text-lg font-bold">
          <span className="text-gray-700">Total:</span>
          <span className="text-primary-700">{formatPKR(subtotal)}</span>
        </div>
      </div>

      {/* Payment Status */}
      <div className="mb-4">
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Payment Status
        </label>
        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={() => handleStatusChange('paid')}
            className={`py-3 rounded-lg font-medium text-sm transition-colors flex items-center justify-center gap-2 ${
              status === 'paid'
                ? 'bg-green-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <HiOutlineCheckCircle className="w-4 h-4" />
            Paid
          </button>
          <button
            onClick={() => handleStatusChange('partial')}
            className={`py-3 rounded-lg font-medium text-sm transition-colors flex items-center justify-center gap-2 ${
              status === 'partial'
                ? 'bg-yellow-500 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <HiOutlineCreditCard className="w-4 h-4" />
            Partial
          </button>
          <button
            onClick={() => handleStatusChange('udhaar')}
            className={`py-3 rounded-lg font-medium text-sm transition-colors flex items-center justify-center gap-2 ${
              status === 'udhaar'
                ? 'bg-orange-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <HiOutlineClipboardDocumentList className="w-4 h-4" />
            Udhaar
          </button>
        </div>
      </div>

      {/* Paid Amount (for partial) */}
      {status === 'partial' && (
        <div className="mb-4">
          <label className="block text-sm font-semibold text-gray-700 mb-1">
            Amount Paid
          </label>
          <input
            type="number"
            min="0"
            max={subtotal}
            step="0.01"
            value={paidAmount}
            onChange={(e) => handlePaidChange(e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 text-lg"
            placeholder="0"
          />
        </div>
      )}

      {/* Due Amount */}
      {due > 0 && (
        <div className="mb-4 bg-orange-50 border border-orange-200 rounded-lg p-3">
          <div className="flex justify-between items-center">
            <span className="text-orange-800 font-medium">Due Amount:</span>
            <span className="text-xl font-bold text-orange-700">{formatPKR(due)}</span>
          </div>
        </div>
      )}

      {/* Warnings */}
      {hasOverStock && (
        <div className="mb-4 bg-yellow-50 border border-yellow-300 rounded-lg p-3 text-sm text-yellow-800 flex items-start gap-2">
          <HiOutlineExclamationTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <span>Some items exceed available stock. Sale will still proceed.</span>
        </div>
      )}

      {/* Action Buttons */}
      <div className="space-y-2">
        <button
          onClick={handleSave}
          disabled={!canSave || items.length === 0 || saving}
          className="w-full py-4 bg-primary-600 hover:bg-primary-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-lg font-bold text-lg transition-colors flex items-center justify-center gap-2"
        >
          {saving ? (
            <>
              <HiOutlineArrowPath className="w-5 h-5 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <HiOutlineCheckCircle className="w-5 h-5" />
              Save Bill
            </>
          )}
        </button>
        <button
          onClick={onReset}
          disabled={saving}
          className="w-full py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium flex items-center justify-center gap-2"
        >
          <HiOutlineArrowPath className="w-4 h-4" />
          Clear / New Bill
        </button>
      </div>
    </div>
  );
}