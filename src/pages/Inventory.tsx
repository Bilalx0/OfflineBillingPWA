// ============================================================
// Inventory - Manage products and stock
// ============================================================

import { useState, useEffect, useRef } from 'react';
import { db } from '@/db';
import { useToast } from '@/hooks/useToast';
import { formatPKR } from '@/utils/currency';
import {
  HiOutlineCube,
  HiOutlinePlusCircle,
  HiOutlinePencilSquare,
  HiOutlineTrash,
  HiOutlineArrowUpTray,
  HiOutlineArrowDownTray,
  HiOutlineMagnifyingGlass,
  HiOutlineFunnel,
  HiOutlineAdjustmentsHorizontal,
  HiOutlineXMark,
  HiOutlineExclamationTriangle
} from 'react-icons/hi2';
import type { Product, ProductCategory } from '@/types';
import { exportProductsToCSV, downloadCSV, parseCSV } from '@/utils/csv';
import ProductFormModal from './ProductFormModal';
import StockAdjustmentModal from './StockAdjustmentModal';

export default function Inventory() {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Data
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ProductCategory | 'all'>('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');

  // Modals
  const [editingProductId, setEditingProductId] = useState<number | null>(null);
  const [adjustingProductId, setAdjustingProductId] = useState<number | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // Load products
  const loadProducts = async () => {
    setLoading(true);
    try {
      const all = await db.products.orderBy('name').toArray();
      setProducts(all);
    } catch (err) {
      console.error(err);
      showToast('error', 'Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  // Apply filters
  const filteredProducts = products.filter((p) => {
    // Search
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      if (!p.name.toLowerCase().includes(q)) return false;
    }

    // Category
    if (categoryFilter !== 'all' && p.category !== categoryFilter) {
      return false;
    }

    // Stock status
    if (stockFilter === 'low' && p.stockQuantity > p.lowStockAlert) {
      return false;
    }
    if (stockFilter === 'out' && p.stockQuantity > 0) {
      return false;
    }

    return true;
  });

  // Delete product
  const handleDelete = async (product: Product) => {
    if (!product.id) return;

    const confirmed = window.confirm(
      `Delete "${product.name}"?\n\nThis will permanently remove the product.`
    );
    if (!confirmed) return;

    try {
      await db.products.delete(product.id);
      showToast('success', 'Product deleted');
      loadProducts();
    } catch (err) {
      console.error(err);
      showToast('error', 'Failed to delete product');
    }
  };

  // Export CSV
  const handleExportCSV = () => {
    if (products.length === 0) {
      showToast('warning', 'No products to export');
      return;
    }
    const csv = exportProductsToCSV(products);
    const filename = `inventory-${new Date().toISOString().split('T')[0]}.csv`;
    downloadCSV(csv, filename);
    showToast('success', 'CSV exported!');
  };

  // Import CSV
  const handleImportCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const csv = event.target?.result as string;
        const imported = parseCSV(csv);

        if (imported.length === 0) {
          showToast('warning', 'No valid products found in CSV');
          return;
        }

        const confirmed = window.confirm(
          `Import ${imported.length} product(s)?\n\nThis will add them to your inventory.`
        );
        if (!confirmed) return;

        await db.products.bulkAdd(
          imported.map((p) => ({
            ...p,
            createdAt: new Date().toISOString()
          })) as Product[]
        );

        showToast('success', `${imported.length} product(s) imported!`);
        loadProducts();
      } catch (err) {
        console.error(err);
        showToast('error', 'Failed to import CSV');
      }
    };
    reader.readAsText(file);

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Stats
  const totalProducts = products.length;
  const lowStockCount = products.filter((p) => p.stockQuantity <= p.lowStockAlert && p.stockQuantity > 0).length;
  const outOfStockCount = products.filter((p) => p.stockQuantity === 0).length;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
            <HiOutlineCube className="w-8 h-8 text-primary-600" />
            Inventory
          </h1>
          <p className="text-gray-500 mt-1">
            {totalProducts} products • {lowStockCount} low stock • {outOfStockCount} out of stock
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium flex items-center gap-2"
          >
            <HiOutlinePlusCircle className="w-5 h-5" />
            Add Product
          </button>
        </div>
      </div>

      {/* Import/Export Buttons */}
      <div className="flex gap-2">
        <button
          onClick={handleExportCSV}
          className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium flex items-center gap-2"
        >
          <HiOutlineArrowDownTray className="w-5 h-5" />
          Export CSV
        </button>
        <button
          onClick={() => fileInputRef.current?.click()}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium flex items-center gap-2"
        >
          <HiOutlineArrowUpTray className="w-5 h-5" />
          Import CSV
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          onChange={handleImportCSV}
          className="hidden"
        />
      </div>

      {/* Search & Filters */}
      <div className="bg-white rounded-xl shadow-sm p-4 space-y-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <HiOutlineMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products..."
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Category filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Category
            </label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as any)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            >
              <option value="all">All Categories</option>
              <option value="motorcycle">Motorcycle</option>
              <option value="rickshaw">Rickshaw</option>
              <option value="both">Both</option>
            </select>
          </div>

          {/* Stock filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Stock Status
            </label>
            <select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value as any)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            >
              <option value="all">All Stock</option>
              <option value="low">Low Stock</option>
              <option value="out">Out of Stock</option>
            </select>
          </div>
        </div>
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <div className="text-4xl mb-2 animate-pulse">⏳</div>
            <p className="text-gray-500">Loading products...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="p-12 text-center">
            <HiOutlineCube className="w-16 h-16 mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500 text-lg">No products found</p>
            <p className="text-gray-400 text-sm mt-1">
              Add your first product or adjust filters
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
                            <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-4 py-3 text-sm font-semibold text-gray-700">
                    Product
                  </th>
                  <th className="text-center px-4 py-3 text-sm font-semibold text-gray-700">
                    Category
                  </th>
                  <th className="text-right px-4 py-3 text-sm font-semibold text-gray-700">
                    Purchase
                  </th>
                  <th className="text-right px-4 py-3 text-sm font-semibold text-gray-700">
                    Sale
                  </th>
                  <th className="text-right px-4 py-3 text-sm font-semibold text-gray-700">
                    Profit
                  </th>
                  <th className="text-center px-4 py-3 text-sm font-semibold text-gray-700">
                    Stock
                  </th>
                  <th className="text-center px-4 py-3 text-sm font-semibold text-gray-700">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((p) => {
                  const profit = p.salePrice - p.purchasePrice;
                  const profitMargin =
                    p.purchasePrice > 0
                      ? ((profit / p.purchasePrice) * 100).toFixed(1)
                      : '0';
                  const isLowStock =
                    p.stockQuantity > 0 && p.stockQuantity <= p.lowStockAlert;
                  const isOutOfStock = p.stockQuantity === 0;

                  return (
                    <tr
                      key={p.id}
                      className={`border-b border-gray-100 hover:bg-gray-50 ${
                        isOutOfStock
                          ? 'bg-red-50'
                          : isLowStock
                          ? 'bg-yellow-50'
                          : ''
                      }`}
                    >
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-800">{p.name}</p>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="inline-block px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs capitalize">
                          {p.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-gray-600">
                        {formatPKR(p.purchasePrice)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-gray-800">
                        {formatPKR(p.salePrice)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="text-green-700 font-medium">
                          {formatPKR(profit)}
                        </span>
                        <span className="text-xs text-gray-500 ml-1">
                          ({profitMargin}%)
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex flex-col items-center">
                          <span
                            className={`font-bold text-lg ${
                              isOutOfStock
                                ? 'text-red-600'
                                : isLowStock
                                ? 'text-yellow-700'
                                : 'text-gray-800'
                            }`}
                          >
                            {p.stockQuantity}
                          </span>
                          {isOutOfStock && (
                            <span className="text-xs text-red-600 flex items-center gap-1">
                              <HiOutlineExclamationTriangle className="w-3 h-3" />
                              Out
                            </span>
                          )}
                          {isLowStock && (
                            <span className="text-xs text-yellow-700 flex items-center gap-1">
                              <HiOutlineExclamationTriangle className="w-3 h-3" />
                              Low
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => setAdjustingProductId(p.id!)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                            title="Adjust Stock"
                          >
                            <HiOutlineAdjustmentsHorizontal className="w-5 h-5" />
                          </button>
                          <button
                            onClick={() => setEditingProductId(p.id!)}
                            className="p-2 text-primary-600 hover:bg-primary-50 rounded-lg"
                            title="Edit Product"
                          >
                            <HiOutlinePencilSquare className="w-5 h-5" />
                          </button>
                          <button
                            onClick={() => handleDelete(p)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                            title="Delete Product"
                          >
                            <HiOutlineTrash className="w-5 h-5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Product Modal */}
      {showAddModal && (
        <ProductFormModal
          productId={null}
          onClose={() => setShowAddModal(false)}
          onSaved={loadProducts}
        />
      )}

      {/* Edit Product Modal */}
      {editingProductId !== null && (
        <ProductFormModal
          productId={editingProductId}
          onClose={() => setEditingProductId(null)}
          onSaved={loadProducts}
        />
      )}

      {/* Stock Adjustment Modal */}
      {adjustingProductId !== null && (
        <StockAdjustmentModal
          productId={adjustingProductId}
          onClose={() => setAdjustingProductId(null)}
          onAdjusted={loadProducts}
        />
      )}
    </div>
  );
}