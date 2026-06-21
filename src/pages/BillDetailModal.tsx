// ============================================================
// Bill Detail Modal - Shows full bill with actions
// Reuses InvoiceView for consistent print/PDF output
// ============================================================

import { useState, useEffect } from 'react';
import { db } from '@/db';
import { useToast } from '@/hooks/useToast';
import { generatePDF, printInvoice } from '@/utils/pdf';
import { round2 } from '@/utils/currency';
import { formatDateTime } from '@/utils/date';
import {
  HiOutlinePrinter,
  HiOutlineArrowDownTray,
  HiOutlineXMark,
  HiOutlineTrash,
  HiOutlineExclamationTriangle
} from 'react-icons/hi2';
import type { Bill, BillItem, Customer, ShopSettings } from '@/types';
import InvoiceView from '@/components/bill/InvoiceView';

interface Props {
  billId: number;
  onClose: () => void;
  onDeleted: () => void; // Callback to refresh parent list
}

export default function BillDetailModal({ billId, onClose, onDeleted }: Props) {
  const { showToast } = useToast();
  const [bill, setBill] = useState<Bill | null>(null);
  const [items, setItems] = useState<BillItem[]>([]);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [loading, setLoading] = useState(true);

  // Load bill data
  useEffect(() => {
    const load = async () => {
      try {
        const b = await db.bills.get(billId);
        if (!b) {
          showToast('error', 'Bill not found');
          onClose();
          return;
        }
        setBill(b);

        const its = await db.billItems.where('billId').equals(billId).toArray();
        setItems(its);

        if (b.customerId) {
          const c = await db.customers.get(b.customerId);
          if (c) setCustomer(c);
        }

        const s = await db.settings.toCollection().first();
        if (s) setSettings(s);
      } catch (err) {
        console.error(err);
        showToast('error', 'Failed to load bill');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [billId]);

  const handlePrint = () => {
    // Small delay to ensure DOM is ready
    setTimeout(() => printInvoice(), 100);
  };

  const handleDownloadPDF = async () => {
  if (!bill) return;
  
  try {
    showToast('info', 'Generating PDF...');
    await new Promise(resolve => setTimeout(resolve, 100));
    await generatePDF('print-area', bill.billNumber);
    showToast('success', 'PDF downloaded!');
  } catch (err) {
    console.error('PDF error:', err);
    showToast('error', err instanceof Error ? err.message : 'Failed to generate PDF');
  }
};

  // Delete bill with full rollback (atomic transaction)
  const handleDelete = async () => {
    if (!bill) return;
    setDeleting(true);
    try {
      await db.transaction('rw', db.tables, async () => {
        // 1. Restore stock for each item
        for (const item of items) {
          const product = await db.products.get(item.productId);
          if (product) {
            await db.products.update(item.productId, {
              stockQuantity: product.stockQuantity + item.quantity
            });
            await db.stockMovements.add({
              productId: item.productId,
              type: 'adjustment',
              quantity: item.quantity,
              reason: `Rollback: deleted bill ${bill.billNumber}`,
              createdAt: new Date().toISOString()
            });
          }
        }

        // 2. Rollback customer's udhaar if there was a due amount
        if (bill.dueAmount > 0 && bill.customerId) {
          const c = await db.customers.get(bill.customerId);
          if (c) {
            await db.customers.update(bill.customerId, {
              totalUdhaar: round2(Math.max(0, c.totalUdhaar - bill.dueAmount))
            });
          }
        }

        // 3. Delete bill items
        await db.billItems.where('billId').equals(bill.id!).delete();

        // 4. Delete the bill
        await db.bills.delete(bill.id!);
      });

      showToast('success', `Bill ${bill.billNumber} deleted. Stock restored.`);
      onDeleted();
      onClose();
    } catch (err) {
      console.error('Error deleting bill:', err);
      showToast('error', 'Failed to delete bill');
    } finally {
      setDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl p-8 text-center">
          <div className="animate-spin text-4xl mb-2">⏳</div>
          <p className="text-gray-500">Loading bill...</p>
        </div>
      </div>
    );
  }

  if (!bill || !settings) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl max-w-3xl w-full my-8">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 no-print">
          <div>
            <h2 className="text-xl font-bold text-gray-800">
              Bill {bill.billNumber}
            </h2>
            <p className="text-sm text-gray-500">{formatDateTime(bill.createdAt)}</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium flex items-center gap-2"
              title="Print"
            >
              <HiOutlinePrinter className="w-5 h-5" />
              <span className="hidden sm:inline">Print</span>
            </button>
            <button
              onClick={handleDownloadPDF}
              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium flex items-center gap-2"
              title="Download PDF"
            >
              <HiOutlineArrowDownTray className="w-5 h-5" />
              <span className="hidden sm:inline">PDF</span>
            </button>
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="px-4 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg font-medium flex items-center gap-2"
              title="Delete Bill"
            >
              <HiOutlineTrash className="w-5 h-5" />
              <span className="hidden sm:inline">Delete</span>
            </button>
            <button
              onClick={onClose}
              className="px-3 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg"
              title="Close"
            >
              <HiOutlineXMark className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Invoice Content */}
        <div className="p-4 max-h-[80vh] overflow-y-auto">
          <InvoiceView
            settings={settings}
            bill={bill}
            items={items}
            customer={customer}
          />
        </div>

        {/* Delete Confirmation Dialog */}
        {showDeleteConfirm && (
          <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
              <div className="flex items-start gap-3 mb-4">
                <div className="bg-red-100 p-3 rounded-full">
                  <HiOutlineExclamationTriangle className="w-6 h-6 text-red-600" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-800">Delete this bill?</h3>
                  <p className="text-sm text-gray-600 mt-1">
                    This will permanently delete bill <strong>{bill.billNumber}</strong> and:
                  </p>
                  <ul className="text-sm text-gray-600 mt-2 list-disc list-inside space-y-1">
                    <li>Restore {items.length} product(s) stock</li>
                    {bill.dueAmount > 0 && (
                      <li>Reduce customer udhaar by ₨ {bill.dueAmount.toLocaleString()}</li>
                    )}
                  </ul>
                  <p className="text-sm text-red-600 font-medium mt-3">
                    This action cannot be undone.
                  </p>
                </div>
              </div>
              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={deleting}
                  className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium flex items-center gap-2"
                >
                  {deleting ? (
                    <>
                      <HiOutlineTrash className="w-5 h-5 animate-pulse" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <HiOutlineTrash className="w-5 h-5" />
                      Yes, Delete
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}