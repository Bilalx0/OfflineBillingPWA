// ============================================================
// Customer Detail Modal - Full history for a customer
// Shows bills + udhaar payments + actions
// ============================================================

import { useState, useEffect } from 'react';
import { db } from '@/db';
import { useToast } from '@/hooks/useToast';
import { formatPKR } from '@/utils/currency';
import { formatDateTime } from '@/utils/date';
import {
  HiOutlineXMark,
  HiOutlineBanknotes,
  HiOutlineDocumentText,
  HiOutlinePencilSquare,
  HiOutlineTrash,
  HiOutlineChatBubbleLeftRight,
  HiOutlineExclamationTriangle,
  HiOutlineCheckCircle,
  HiOutlineCreditCard,
  HiOutlineClipboardDocumentCheck
} from 'react-icons/hi2';
import type { Customer, Bill, UdhaarPayment } from '@/types';
import CustomerFormModal from './CustomerFormModal';
import RecordPaymentModal from './RecordPaymentModal';

interface Props {
  customerId: number;
  onClose: () => void;
  onUpdated: () => void;
}

export default function CustomerDetailModal({ customerId, onClose, onUpdated }: Props) {
  const { showToast } = useToast();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [bills, setBills] = useState<Bill[]>([]);
  const [payments, setPayments] = useState<UdhaarPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'bills' | 'payments'>('bills');

  // Sub-modals
  const [showEdit, setShowEdit] = useState(false);
  const [showPayment, setShowPayment] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const c = await db.customers.get(customerId);
      if (!c) {
        showToast('error', 'Customer not found');
        onClose();
        return;
      }
      setCustomer(c);

      const customerBills = await db.bills
        .where('customerId')
        .equals(customerId)
        .reverse()
        .sortBy('createdAt');
      setBills(customerBills);

      const customerPayments = await db.udhaarPayments
        .where('customerId')
        .equals(customerId)
        .reverse()
        .sortBy('paymentDate');
      setPayments(customerPayments);
    } catch (err) {
      console.error(err);
      showToast('error', 'Failed to load customer');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [customerId]);

  const handleDelete = async () => {
    if (!customer) return;
    if (customer.totalUdhaar > 0) {
      showToast(
        'warning',
        `Cannot delete — customer has outstanding udhaar of ${formatPKR(customer.totalUdhaar)}`
      );
      return;
    }
    const confirmed = window.confirm(
      `Delete customer "${customer.name}"?\n\nThis will also delete all their bills and payment records.`
    );
    if (!confirmed) return;

    try {
      await db.transaction('rw', db.customers, db.bills, db.billItems, db.udhaarPayments, async () => {
        const customerBills = await db.bills
          .where('customerId')
          .equals(customerId)
          .toArray();
        for (const bill of customerBills) {
          await db.billItems.where('billId').equals(bill.id!).delete();
        }
        await db.bills.where('customerId').equals(customerId).delete();
        await db.udhaarPayments.where('customerId').equals(customerId).delete();
        await db.customers.delete(customerId);
      });
      showToast('success', 'Customer deleted');
      onUpdated();
      onClose();
    } catch (err) {
      console.error(err);
      showToast('error', 'Failed to delete customer');
    }
  };

  // WhatsApp share
  const handleWhatsAppShare = () => {
    if (!customer) return;
    if (!customer.phone) {
      showToast('warning', 'Customer has no phone number');
      return;
    }

    let phone = customer.phone.replace(/\D/g, '');
    if (phone.startsWith('0')) phone = '92' + phone.substring(1);

    const message =
      `Assalam-o-Alaikum ${customer.name},\n\n` +
      `Your account statement from our shop:\n` +
      `━━━━━━━━━━━━━━━\n` +
      `Total Outstanding (Udhaar): ${formatPKR(customer.totalUdhaar)}\n` +
      `Total Bills: ${bills.length}\n` +
      `━━━━━━━━━━━━━━━\n\n` +
      `Please clear your balance at your earliest convenience.\n` +
      `JazakAllah!`;

    const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  if (loading || !customer) {
    return (
      <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl p-8 text-center">
          <div className="animate-spin text-4xl mb-2">⏳</div>
          <p className="text-gray-500">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl max-w-3xl w-full my-8">
        {/* Header */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-gray-800">{customer.name}</h2>
              <div className="text-sm text-gray-600 mt-1 space-y-0.5">
                {customer.phone && <p>📞 {customer.phone}</p>}
                {customer.address && <p>📍 {customer.address}</p>}
              </div>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
              <HiOutlineXMark className="w-5 h-5" />
            </button>
          </div>

          {/* Udhaar balance */}
          <div
            className={`mt-4 p-4 rounded-lg ${
              customer.totalUdhaar > 0
                ? 'bg-orange-50 border border-orange-200'
                : 'bg-green-50 border border-green-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Outstanding Udhaar</p>
                <p
                  className={`text-3xl font-bold ${
                    customer.totalUdhaar > 0 ? 'text-orange-700' : 'text-green-700'
                  }`}
                >
                  {formatPKR(customer.totalUdhaar)}
                </p>
              </div>
              <div className="flex gap-2">
                {customer.totalUdhaar > 0 && (
                  <button
                    onClick={() => setShowPayment(true)}
                    className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium flex items-center gap-2"
                  >
                    <HiOutlineBanknotes className="w-5 h-5" />
                    Record Payment
                  </button>
                )}
                <button
                  onClick={handleWhatsAppShare}
                  className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg font-medium flex items-center gap-2"
                  title="Send via WhatsApp"
                >
                  <HiOutlineChatBubbleLeftRight className="w-5 h-5" />
                  WhatsApp
                </button>
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2 mt-3">
            <button
              onClick={() => setShowEdit(true)}
              className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm font-medium flex items-center gap-1"
            >
              <HiOutlinePencilSquare className="w-4 h-4" />
              Edit
            </button>
            <button
              onClick={handleDelete}
              className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-sm font-medium flex items-center gap-1"
            >
              <HiOutlineTrash className="w-4 h-4" />
              Delete
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200">
          <button
            onClick={() => setActiveTab('bills')}
            className={`flex-1 px-4 py-3 font-medium text-sm flex items-center justify-center gap-2 ${
              activeTab === 'bills'
                ? 'text-primary-700 border-b-2 border-primary-700'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <HiOutlineDocumentText className="w-4 h-4" />
            Bills ({bills.length})
          </button>
          <button
            onClick={() => setActiveTab('payments')}
            className={`flex-1 px-4 py-3 font-medium text-sm flex items-center justify-center gap-2 ${
              activeTab === 'payments'
                ? 'text-primary-700 border-b-2 border-primary-700'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <HiOutlineBanknotes className="w-4 h-4" />
            Payments ({payments.length})
          </button>
        </div>

        {/* Tab content */}
        <div className="p-4 max-h-[50vh] overflow-y-auto">
          {activeTab === 'bills' ? (
            bills.length === 0 ? (
              <p className="text-center text-gray-500 py-8">No bills yet</p>
            ) : (
              <div className="space-y-2">
                {bills.map((bill) => {
                  const statusIcon =
                    bill.paymentStatus === 'paid' ? (
                      <HiOutlineCheckCircle className="w-4 h-4 text-green-600" />
                    ) : bill.paymentStatus === 'partial' ? (
                      <HiOutlineCreditCard className="w-4 h-4 text-yellow-600" />
                    ) : (
                      <HiOutlineClipboardDocumentCheck className="w-4 h-4 text-orange-600" />
                    );
                  return (
                    <div
                      key={bill.id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                    >
                      <div>
                        <p className="font-mono font-semibold text-primary-700">
                          {bill.billNumber}
                        </p>
                        <p className="text-xs text-gray-500">
                          {formatDateTime(bill.createdAt)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-gray-800">
                          {formatPKR(bill.totalAmount)}
                        </p>
                        <div className="flex items-center gap-1 justify-end">
                          {statusIcon}
                          <span className="text-xs text-gray-600">
                            {bill.dueAmount > 0
                              ? `Due: ${formatPKR(bill.dueAmount)}`
                              : 'Paid'}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : payments.length === 0 ? (
            <p className="text-center text-gray-500 py-8">No payments recorded yet</p>
          ) : (
            <div className="space-y-2">
              {payments.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between p-3 bg-green-50 rounded-lg"
                >
                  <div>
                    <p className="font-semibold text-green-800">
                      {formatPKR(p.amountPaid)}
                    </p>
                    <p className="text-xs text-gray-600">
                      {formatDateTime(p.paymentDate)}
                    </p>
                    {p.notes && (
                      <p className="text-xs text-gray-500 italic mt-0.5">{p.notes}</p>
                    )}
                  </div>
                  {p.billId && (
                    <span className="text-xs bg-white px-2 py-1 rounded font-mono">
                      Bill #{p.billId}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Sub-modals */}
      {showEdit && (
        <CustomerFormModal
          customerId={customerId}
          onClose={() => setShowEdit(false)}
          onSaved={() => {
            loadData();
            onUpdated();
          }}
        />
      )}
      {showPayment && (
        <RecordPaymentModal
          customerId={customerId}
          onClose={() => setShowPayment(false)}
          onPaid={() => {
            loadData();
            onUpdated();
          }}
        />
      )}
    </div>
  );
}