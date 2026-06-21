// ============================================================
// Bill Items Table - Editable list of items in current bill
// ============================================================

import { formatPKR } from '@/utils/currency';
import { round2 } from '@/utils/currency';
import { HiOutlineShoppingCart, HiOutlineTrash } from 'react-icons/hi2';

export interface BillItemDraft {
  tempId: string;
  productId: number;
  productName: string;
  purchasePrice: number;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  stockAvailable: number;
}

interface Props {
  items: BillItemDraft[];
  onUpdate: (tempId: string, field: 'quantity' | 'unitPrice', value: number) => void;
  onRemove: (tempId: string) => void;
}

export default function BillItemsTable({ items, onUpdate, onRemove }: Props) {
  if (items.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-12 text-center">
  <HiOutlineShoppingCart className="w-16 h-16 mx-auto text-gray-300 mb-3" />
  <p className="text-gray-500 text-lg">No items yet</p>
  <p className="text-gray-400 text-sm mt-1">Search and add products above</p>
</div>
    );
  }

  const subtotal = items.reduce((sum, i) => sum + i.totalPrice, 0);

  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="text-left px-4 py-3 text-sm font-semibold text-gray-700">#</th>
              <th className="text-left px-4 py-3 text-sm font-semibold text-gray-700">Product</th>
              <th className="text-center px-4 py-3 text-sm font-semibold text-gray-700 w-28">Qty</th>
              <th className="text-center px-4 py-3 text-sm font-semibold text-gray-700 w-36">Price</th>
              <th className="text-right px-4 py-3 text-sm font-semibold text-gray-700 w-32">Total</th>
              <th className="w-12"></th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, idx) => {
              const overStock = item.quantity > item.stockAvailable;
              return (
                <tr
                  key={item.tempId}
                  className={`border-b border-gray-100 ${overStock ? 'bg-red-50' : ''}`}
                >
                  <td className="px-4 py-3 text-gray-500">{idx + 1}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-800">{item.productName}</p>
                    {overStock && (
                      <p className="text-xs text-red-600 mt-0.5">
                        ⚠ Only {item.stockAvailable} in stock
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={(e) =>
                        onUpdate(item.tempId, 'quantity', Math.max(1, parseInt(e.target.value) || 1))
                      }
                      className="w-full px-2 py-1 text-center border border-gray-300 rounded focus:ring-2 focus:ring-primary-500"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.unitPrice}
                      onChange={(e) =>
                        onUpdate(item.tempId, 'unitPrice', round2(parseFloat(e.target.value) || 0))
                      }
                      className="w-full px-2 py-1 text-center border border-gray-300 rounded focus:ring-2 focus:ring-primary-500"
                    />
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-gray-800">
                    {formatPKR(item.totalPrice)}
                  </td>
                  <td className="px-2 py-3">
                    <button
                      onClick={() => onRemove(item.tempId)}
                      className="text-red-500 hover:bg-red-50 p-1 rounded"
                      title="Remove"
                    >
                      <HiOutlineTrash className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot className="bg-gray-50">
            <tr>
              <td colSpan={4} className="px-4 py-3 text-right font-semibold text-gray-700">
                Subtotal ({items.length} items):
              </td>
              <td className="px-4 py-3 text-right text-xl font-bold text-primary-700">
                {formatPKR(subtotal)}
              </td>
              <td></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}