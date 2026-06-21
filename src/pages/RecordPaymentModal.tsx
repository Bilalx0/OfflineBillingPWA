// ============================================================
// Record Payment Modal - Log udhaar payment for a customer
// ============================================================

import { useState, useEffect } from 'react';
import { db } from '@/db';
import { useToast } from '@/hooks/useToast';
import { formatPKR, round2 } from '@/utils/currency';
import { nowISO } from '@/utils/date';
import {
  HiOutlineXMark,
  HiOutlineCheckCircle,
  HiOutlineBanknotes
} from 'react-icons/hi2';
import type { Customer, Bill } from '@/types';

interface Props {
  customerId: number;
  onClose: () => void;
  onPaid: () => void;
}

export default function RecordPaymentModal({ customerId, onClose, onPaid }: Props) {
  const { showToast } = useToast();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [bills, setBills] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [amount, setAmount] = useState('');
  const [selectedBillId, setSelectedBillId] = useState<number | null>(null);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    const load = async () => {
      const c = await db.customers.get(customerId);
      if (c) setCustomer(c);

      const customerBills = await db.bills
        .where('customerId')
        .equals(customerId)
        .filter((b) => b.dueAmount > 0)
        .reverse()
        .sortBy('createdAt');
      setBills(customerBills);
      setLoading(false);
    };
    load();
  }, [customerId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!customer) return;

    const paidAmount = round2(parseFloat(amount) || 0);
    if (paidAmount <= 0) {
      showToast('warning', 'Amount must be greater than 0');
      return;
    }
    if (paidAmount > customer.totalUdhaar) {
      showToast('warning', `Amount exceeds total udhaar (${formatPKR(customer.totalUdhaar)})`);
      return;
    }

    setSaving(true);
    try {
      await db.transaction('rw', db.customers, db.bills, db.udhaarPayments, async () => {
        // 1. Record the payment
        await db.udhaarPayments.add({
          customerId,
          billId: selectedBillId,
          amountPaid: paidAmount,
          paymentDate: nowISO(),
          notes: notes.trim()
        });

        // 2. Reduce customer's totalUdhaar
        const newTotal = round2(customer.totalUdhaar - paidAmount);
        await db.customers.update(customerId, { totalUdhaar: newTotal });

        // 3. If payment is against a specific bill, reduce that bill's due
        if (selectedBillId) {
          const bill = await db.bills.get(selectedBillId);
          if (bill) {
            const newDue = round2(Math.max(0, bill.dueAmount - paidAmount));
            const newPaid = round2(bill.paidAmount + paidAmount);
            const newStatus = newDue === 0 ? 'paid' : 'partial';
            await db.bills.update(selectedBillId, {
              dueAmount: newDue,
              paidAmount: newPaid,
              paymentStatus: newStatus
            });
          }
        } else {
          // Distribute payment across unpaid bills (oldest first)
          let remaining = paidAmount;
          const unpaidBills = [...bills].sort(
            (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
          );

          for (const bill of unpaidBills) {
            if (remaining <= 0) break;
            const applyAmount = Math.min(remaining, bill.dueAmount);
            const newDue = round2(bill.dueAmount - applyAmount);
            const newPaid = round2(bill.paidAmount + applyAmount);
            const newStatus = newDue === 0 ? 'paid' : 'partial';
            await db.bills.update(bill.id!, {
              dueAmount: newDue,
              paidAmount: newPaid,
              paymentStatus: newStatus
            });
            remaining = round2(remaining - applyAmount);
          }
        }
      });

      showToast('success', `Payment of ${formatPKR(paidAmount)} recorded!`);
      onPaid();
      onClose();
    } catch (err) {
      console.error(err);
      showToast('error', 'Failed to record payment');
    } finally {
      setSaving(false);
    }
  };

  const quickAmounts = customer
    ? [500, 1000, 2000, 5000, customer.totalUdhaar].filter(
        (v, i, arr) => arr.indexOf(v) === i && v > 0
      )
    : [];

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

  if (!customer) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full my-8">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <HiOutlineBanknotes className="w-6 h-6 text-green-600" />
            Record Payment
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <HiOutlineXMark className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {/* Customer Info */}
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
            <p className="font-semibold text-orange-900">{customer.name}</p>
            <p className="text-sm text-orange-700 mt-1">
              Total Udhaar:{' '}
              <span className="font-bold text-lg">{formatPKR(customer.totalUdhaar)}</span>
            </p>
          </div>

          {/* Amount */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Payment Amount (₨) *
            </label>
            <input
              type="number"
              min="1"
              max={customer.totalUdhaar}
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 text-lg font-semibold"
              placeholder="0"
              autoFocus
            />
            {quickAmounts.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {quickAmounts.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setAmount(amt.toString())}
                    className="px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg"
                  >
                    {amt === customer.totalUdhaar ? 'Full' : `₨ ${amt.toLocaleString()}`}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Against which bill? */}
          {bills.length > 0 && (
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Against Bill (optional)
              </label>
              <select
                value={selectedBillId ?? ''}
                onChange={(e) =>
                  setSelectedBillId(e.target.value ? parseInt(e.target.value) : null)
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Distribute across unpaid bills (oldest first)</option>
                {bills.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.billNumber} — Due: {formatPKR(b.dueAmount)}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Notes */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Notes (optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Cash received, Bank transfer"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            />
          </div>

          {/* Remaining preview */}
          {amount && parseFloat(amount) > 0 && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
              <div className="flex justify-between text-sm">
                <span className="text-green-700">Remaining udhaar:</span>
                <span className="font-bold text-green-900 text-lg">
                  {formatPKR(round2(customer.totalUdhaar - (parseFloat(amount) || 0)))}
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
              className="flex-1 px-4 py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-300 text-white rounded-lg font-medium flex items-center justify-center gap-2"
            >
              {saving ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Recording...
                </>
              ) : (
                <>
                  <HiOutlineCheckCircle className="w-5 h-5" />
                  Record Payment
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}