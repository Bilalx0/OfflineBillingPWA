// ============================================================
// Invoice View - Printable invoice layout
// Used for both screen display, window.print(), and PDF export
// ============================================================

import type { Bill, BillItem, ShopSettings, Customer } from '@/types';
import { formatPKR } from '@/utils/currency';
import { formatDateTime } from '@/utils/date';

interface Props {
  settings: ShopSettings;
  bill: Bill;
  items: BillItem[];
  customer: Customer | null;
}

export default function InvoiceView({ settings, bill, items, customer }: Props) {
  const subtotal = items.reduce((sum, i) => sum + i.totalPrice, 0);

  return (
    <div id="print-area" className="bg-white p-8 max-w-3xl mx-auto font-sans">
      {/* Header */}
      <div className="flex items-start justify-between border-b-2 border-gray-800 pb-4 mb-6">
        <div className="flex items-center gap-4">
          {settings.logo && (
            <img src={settings.logo} alt="Logo" className="w-16 h-16 object-contain" />
          )}
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{settings.shopName}</h1>
            {settings.address && (
              <p className="text-sm text-gray-600">{settings.address}</p>
            )}
            {settings.phone && (
              <p className="text-sm text-gray-600">📞 {settings.phone}</p>
            )}
          </div>
        </div>
        <div className="text-right">
          <h2 className="text-xl font-bold text-gray-900">INVOICE</h2>
          <p className="text-sm text-gray-600 mt-1">
            <strong>{bill.billNumber}</strong>
          </p>
          <p className="text-sm text-gray-600">{formatDateTime(bill.createdAt)}</p>
        </div>
      </div>

      {/* Customer Info */}
      <div className="mb-6 bg-gray-50 p-3 rounded">
        <p className="text-sm text-gray-600">
          <strong>Customer:</strong>{' '}
          {customer ? customer.name : 'Walk-in Customer'}
        </p>
        {customer?.phone && (
          <p className="text-sm text-gray-600">
            <strong>Phone:</strong> {customer.phone}
          </p>
        )}
      </div>

      {/* Items Table */}
      <table className="w-full mb-6 text-sm">
        <thead>
          <tr className="bg-gray-800 text-white">
            <th className="text-left px-3 py-2">#</th>
            <th className="text-left px-3 py-2">Item</th>
            <th className="text-center px-3 py-2">Qty</th>
            <th className="text-right px-3 py-2">Price</th>
            <th className="text-right px-3 py-2">Total</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, idx) => (
            <tr key={item.id} className="border-b border-gray-200">
              <td className="px-3 py-2">{idx + 1}</td>
              <td className="px-3 py-2">{item.productName}</td>
              <td className="px-3 py-2 text-center">{item.quantity}</td>
              <td className="px-3 py-2 text-right">{formatPKR(item.unitPrice)}</td>
              <td className="px-3 py-2 text-right font-medium">
                {formatPKR(item.totalPrice)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Totals */}
      <div className="flex justify-end mb-6">
        <div className="w-72 space-y-1 text-sm">
          <div className="flex justify-between py-1 border-b border-gray-200">
            <span>Subtotal:</span>
            <span className="font-medium">{formatPKR(subtotal)}</span>
          </div>
          <div className="flex justify-between py-1 text-lg font-bold border-b-2 border-gray-800">
            <span>Grand Total:</span>
            <span>{formatPKR(bill.totalAmount)}</span>
          </div>
          <div className="flex justify-between py-1 text-green-700">
            <span>Paid:</span>
            <span className="font-medium">{formatPKR(bill.paidAmount)}</span>
          </div>
          {bill.dueAmount > 0 && (
            <div className="flex justify-between py-1 text-orange-700 font-bold">
              <span>Due (Udhaar):</span>
              <span>{formatPKR(bill.dueAmount)}</span>
            </div>
          )}
          <div className="pt-2 text-center text-xs text-gray-500">
            Status:{' '}
            <span className="font-semibold uppercase">
              {bill.paymentStatus === 'paid'
                ? 'Paid'
                : bill.paymentStatus === 'partial'
                ? 'Partial'
                : 'Udhaar'}
            </span>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-gray-300 pt-4 text-center text-sm text-gray-600">
        <p className="font-semibold">Thank you for your business!</p>
        <p className="text-xs mt-1">This is a computer-generated invoice.</p>
      </div>
    </div>
  );
}