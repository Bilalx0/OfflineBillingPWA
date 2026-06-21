// ============================================================
// Product Search - Fast product lookup with live stock display
// Supports barcode scanner (Enter to add first match)
// ============================================================

import { useState, useEffect, useRef } from 'react';
import { db } from '@/db';
import type { Product } from '@/types';
import { HiOutlineMagnifyingGlass } from 'react-icons/hi2';

interface Props {
  onAddProduct: (product: Product) => void;
}

export default function ProductSearch({ onAddProduct }: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (query.trim().length === 0) {
      setResults([]);
      return;
    }
    const q = query.toLowerCase();
    db.products
      .filter((p) => p.name.toLowerCase().includes(q))
      .limit(10)
      .toArray()
      .then((products) => {
        setResults(products);
        setSelectedIndex(0);
      });
  }, [query]);

  const handleAdd = (product: Product) => {
    onAddProduct(product);
    setQuery('');
    setResults([]);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (results.length > 0) {
        handleAdd(results[selectedIndex]);
      }
    } else if (e.key === 'Escape') {
      setShowDropdown(false);
    }
  };

  // Get stock badge color
  const getStockBadge = (product: Product) => {
    if (product.stockQuantity <= 0) {
      return <span className="px-2 py-0.5 bg-red-100 text-red-700 text-xs rounded-full">Out of stock</span>;
    }
    if (product.stockQuantity <= product.lowStockAlert) {
      return <span className="px-2 py-0.5 bg-orange-100 text-orange-700 text-xs rounded-full">Low: {product.stockQuantity}</span>;
    }
    return <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded-full">Stock: {product.stockQuantity}</span>;
  };

  return (
    <div className="relative">
      <div className="relative">
         <HiOutlineMagnifyingGlass className="absolute left-4 top-1/2 -translate-y-1/2 w-6 h-6 text-gray-400" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setShowDropdown(true);
          }}
          onFocus={() => setShowDropdown(true)}
          onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
          onKeyDown={handleKeyDown}
          placeholder="Search product name or scan barcode... (Enter to add)"
          className="w-full pl-12 pr-4 py-4 text-lg border-2 border-primary-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
        />
      </div>

      {showDropdown && results.length > 0 && (
        <div className="absolute z-20 w-full mt-1 bg-white border border-gray-200 rounded-xl shadow-xl max-h-80 overflow-y-auto">
          {results.map((p, idx) => (
            <button
              key={p.id}
              onMouseDown={() => handleAdd(p)}
              onMouseEnter={() => setSelectedIndex(idx)}
              className={`w-full text-left px-4 py-3 border-b border-gray-100 last:border-0 flex items-center justify-between gap-3 ${
                idx === selectedIndex ? 'bg-primary-50' : 'hover:bg-gray-50'
              }`}
            >
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-800 truncate">{p.name}</p>
                <p className="text-xs text-gray-500 capitalize">
                  {p.category} • Sale: ₨ {p.salePrice.toLocaleString()}
                </p>
              </div>
              {getStockBadge(p)}
            </button>
          ))}
        </div>
      )}

      {showDropdown && query && results.length === 0 && (
        <div className="absolute z-20 w-full mt-1 bg-white border border-gray-200 rounded-xl shadow-xl p-4 text-center text-gray-500">
          No products found. Add it in Inventory first.
        </div>
      )}
    </div>
  );
}