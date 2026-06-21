// ============================================================
// New Bill - Main billing page
// Orchestrates customer selection, product search, and saving
// ============================================================

import { useState, useEffect } from 'react';
import { db, getNextBillNumber } from '@/db';
import { useToast } from '@/hooks/useToast';
import { round2 } from '@/utils/currency';
import { nowISO } from '@/utils/date';
import { generatePDF, printInvoice } from '@/utils/pdf';
import {
  HiOutlineDocumentText,
  HiOutlineCheckCircle,
  HiOutlinePrinter,
  HiOutlineArrowDownTray,
  HiOutlineXMark
} from 'react-icons/hi2';
import type { Customer, Product, Bill, BillItem, PaymentStatus, ShopSettings } from '@/types';

import CustomerSelector from '@/components/bill/CustomerSelector';
import ProductSearch from '@/components/bill/ProductSearch';
import BillItemsTable, { type BillItemDraft } from '@/components/bill/BillItemsTable';
import BillSummary from '@/components/bill/BillSummary';
import InvoiceView from '@/components/bill/InvoiceView';

export default function NewBill() {
  const { showToast } = useToast();

  // Bill state
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [items, setItems] = useState<BillItemDraft[]>([]);
  const [saving, setSaving] = useState(false);

  // Completed bill state (for invoice modal)
  const [completedBill, setCompletedBill] = useState<{
    bill: Bill;
    items: BillItem[];
    customer: Customer | null;
    settings: ShopSettings;
  } | null>(null);

  const [settings, setSettings] = useState<ShopSettings | null>(null);

  // Load shop settings
  useEffect(() => {
    db.settings.toCollection().first().then((s) => {
      if (s) setSettings(s);
    });
  }, []);

  // Add product to bill
  const handleAddProduct = (product: Product) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        return prev.map((i) =>
          i.productId === product.id
            ? {
                ...i,
                quantity: i.quantity + 1,
                totalPrice: round2((i.quantity + 1) * i.unitPrice)
              }
            : i
        );
      }
      const newItem: BillItemDraft = {
        tempId: `temp-${Date.now()}-${Math.random()}`,
        productId: product.id!,
        productName: product.name,
        purchasePrice: product.purchasePrice,
        quantity: 1,
        unitPrice: product.salePrice,
        totalPrice: product.salePrice,
        stockAvailable: product.stockQuantity
      };
      return [...prev, newItem];
    });
  };

  // Update item quantity or price
  const handleUpdateItem = (
    tempId: string,
    field: 'quantity' | 'unitPrice',
    value: number
  ) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.tempId !== tempId) return item;
        const updated = { ...item, [field]: value };
        updated.totalPrice = round2(updated.quantity * updated.unitPrice);
        return updated;
      })
    );
  };

  // Remove item
  const handleRemoveItem = (tempId: string) => {
    setItems((prev) => prev.filter((i) => i.tempId !== tempId));
  };

  // Check if any item exceeds stock
  const hasOverStock = items.some((i) => i.quantity > i.stockAvailable);

  // Save bill
  const handleSave = async (status: PaymentStatus, paidAmount: number) => {
    if (items.length === 0) {
      showToast('warning', 'Add at least one item to the bill');
      return;
    }

    setSaving(true);
    try {
      const totalAmount = round2(items.reduce((sum, i) => sum + i.totalPrice, 0));
      const paid = status === 'paid' ? totalAmount : round2(paidAmount);
      const due = round2(totalAmount - paid);

      const billNumber = await getNextBillNumber();

      const billId = await db.transaction('rw', db.tables, async () => {
        // 1. Create bill
        const bId = await db.bills.add({
          billNumber,
          customerId: customer?.id ?? null,
          customerName: customer?.name ?? 'Walk-in Customer',
          customerPhone: customer?.phone ?? '',
          totalAmount,
          paidAmount: paid,
          dueAmount: due,
          paymentStatus: status,
          createdAt: nowISO()
        });

        // 2. Create bill items
        const billItems: BillItem[] = items.map((item) => ({
          billId: bId,
          productId: item.productId,
          productName: item.productName,
          purchasePrice: item.purchasePrice,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: item.totalPrice
        }));
        await db.billItems.bulkAdd(billItems);

        // 3. Deduct stock & create stock movements
        for (const item of items) {
          const product = await db.products.get(item.productId);
          if (product) {
            await db.products.update(item.productId, {
              stockQuantity: product.stockQuantity - item.quantity
            });
            await db.stockMovements.add({
              productId: item.productId,
              type: 'out',
              quantity: item.quantity,
              reason: `Sold in bill ${billNumber}`,
              createdAt: nowISO()
            });
          }
        }

        // 4. Update customer's udhaar if there's a due amount
        if (due > 0 && customer?.id) {
          await db.customers.update(customer.id, {
            totalUdhaar: round2((customer.totalUdhaar || 0) + due)
          });
        }

        return bId;
      });

      // Fetch the saved bill + items for invoice
      const savedBill = await db.bills.get(billId);
      const savedItems = await db.billItems.where('billId').equals(billId).toArray();
      const currentSettings = await db.settings.toCollection().first();

      if (savedBill && currentSettings) {
        setCompletedBill({
          bill: savedBill,
          items: savedItems,
          customer,
          settings: currentSettings
        });
      }

      showToast('success', `Bill ${billNumber} saved successfully!`);

      // Reset form
      setItems([]);
    } catch (err) {
      console.error('Error saving bill:', err);
      showToast('error', 'Failed to save bill. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  // Reset everything
  const handleReset = () => {
    setCustomer(null);
    setItems([]);
  };

  // Close invoice modal
  const handleCloseInvoice = () => {
    setCompletedBill(null);
    handleReset();
  };

  // Print invoice
  const handlePrint = () => {
    printInvoice();
  };

  // Download PDF
  const handleDownloadPDF = async () => {
  if (!completedBill) return;
  
  try {
    // Show loading state
    showToast('info', 'Generating PDF...');
    
    // Small delay to ensure DOM is ready
    await new Promise(resolve => setTimeout(resolve, 100));
    
    await generatePDF('print-area', completedBill.bill.billNumber);
    showToast('success', 'PDF downloaded!');
  } catch (err) {
    console.error('PDF error:', err);
    showToast('error', err instanceof Error ? err.message : 'Failed to generate PDF');
  }
};

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
          <HiOutlineDocumentText className="w-8 h-8 text-primary-600" />
          New Bill
        </h1>
        <p className="text-gray-500 mt-1">Create a new sales invoice</p>
      </div>

      {/* Customer Selector */}
      <CustomerSelector selectedCustomer={customer} onSelect={setCustomer} />

      {/* Main billing area - two columns on large screens */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left: Product search + items */}
        <div className="lg:col-span-2 space-y-4">
          <ProductSearch onAddProduct={handleAddProduct} />
          <BillItemsTable
            items={items}
            onUpdate={handleUpdateItem}
            onRemove={handleRemoveItem}
          />
        </div>

        {/* Right: Summary */}
        <div className="lg:col-span-1">
          <BillSummary
            items={items}
            hasOverStock={hasOverStock}
            canSave={true}
            onSave={handleSave}
            onReset={handleReset}
            saving={saving}
          />
        </div>
      </div>

      {/* Invoice Modal */}
      {completedBill && settings && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl max-w-3xl w-full my-8">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200 no-print">
              <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                <HiOutlineCheckCircle className="w-6 h-6 text-green-600" />
                Bill Saved!
              </h2>
              <div className="flex gap-2">
                <button
                  onClick={handlePrint}
                  className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium flex items-center gap-2"
                >
                  <HiOutlinePrinter className="w-5 h-5" />
                  Print
                </button>
                <button
                  onClick={handleDownloadPDF}
                  className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium flex items-center gap-2"
                >
                  <HiOutlineArrowDownTray className="w-5 h-5" />
                  PDF
                </button>
                <button
                  onClick={handleCloseInvoice}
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
                settings={completedBill.settings}
                bill={completedBill.bill}
                items={completedBill.items}
                customer={completedBill.customer}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}