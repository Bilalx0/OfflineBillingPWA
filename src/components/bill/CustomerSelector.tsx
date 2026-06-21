// ============================================================
// Customer Selector - Search existing customers or create new
// Supports walk-in (no customer) mode
// ============================================================

import { useState, useEffect, useRef } from 'react';
import { db } from '@/db';
import type { Customer } from '@/types';
import { HiOutlineUser, HiOutlineUserPlus, HiOutlineUserCircle } from 'react-icons/hi2';

interface Props {
  selectedCustomer: Customer | null;
  onSelect: (customer: Customer | null) => void;
}

export default function CustomerSelector({ selectedCustomer, onSelect }: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Customer[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showNewForm, setShowNewForm] = useState(false);
  const [newCustomer, setNewCustomer] = useState({ name: '', phone: '', address: '' });
  const inputRef = useRef<HTMLInputElement>(null);

  // Search customers as user types
  useEffect(() => {
    if (query.trim().length === 0) {
      setResults([]);
      return;
    }
    const q = query.toLowerCase();
    db.customers
      .filter((c) => c.name.toLowerCase().includes(q) || c.phone.includes(q))
      .limit(10)
      .toArray()
      .then(setResults);
  }, [query]);

  const handleSelect = (customer: Customer) => {
    onSelect(customer);
    setQuery(customer.name);
    setShowDropdown(false);
  };

  const handleWalkIn = () => {
    onSelect(null);
    setQuery('');
    setShowDropdown(false);
  };

  const handleCreateCustomer = async () => {
    if (!newCustomer.name.trim()) return;
    const id = await db.customers.add({
      name: newCustomer.name.trim(),
      phone: newCustomer.phone.trim(),
      address: newCustomer.address.trim(),
      totalUdhaar: 0,
      createdAt: new Date().toISOString()
    });
    const created = await db.customers.get(id);
    if (created) {
      onSelect(created);
      setQuery(created.name);
    }
    setNewCustomer({ name: '', phone: '', address: '' });
    setShowNewForm(false);
  };

  const handleClear = () => {
    onSelect(null);
    setQuery('');
    inputRef.current?.focus();
  };

  return (
    <div className="bg-white rounded-xl shadow-sm p-4">
      <label className="block text-sm font-semibold text-gray-700 mb-2">
  <HiOutlineUser className="w-4 h-4 inline-block mr-1" />
  Customer
</label>


      {selectedCustomer ? (
        <div className="flex items-center justify-between bg-primary-50 border border-primary-200 rounded-lg p-3">
          <div>
            <p className="font-semibold text-primary-900">{selectedCustomer.name}</p>
            <p className="text-sm text-primary-700">
              {selectedCustomer.phone || 'No phone'}
              {selectedCustomer.totalUdhaar > 0 && (
                <span className="ml-2 text-orange-600">
                  • Udhaar: ₨ {selectedCustomer.totalUdhaar.toLocaleString()}
                </span>
              )}
            </p>
          </div>
          <button
            onClick={handleClear}
            className="px-3 py-1 text-sm text-red-600 hover:bg-red-50 rounded"
          >
            Change
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex gap-2">
            <div className="relative flex-1">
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
                placeholder="Search by name or phone..."
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                autoFocus
              />
              {showDropdown && results.length > 0 && (
                <div className="absolute z-20 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-64 overflow-y-auto">
                  {results.map((c) => (
                    <button
                      key={c.id}
                      onMouseDown={() => handleSelect(c)}
                      className="w-full text-left px-4 py-3 hover:bg-primary-50 border-b border-gray-100 last:border-0"
                    >
                      <p className="font-medium text-gray-800">{c.name}</p>
                      <p className="text-xs text-gray-500">
                        {c.phone || 'No phone'}
                        {c.totalUdhaar > 0 && (
                          <span className="text-orange-600 ml-2">
                            Udhaar: ₨ {c.totalUdhaar.toLocaleString()}
                          </span>
                        )}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
           <button
  onClick={handleWalkIn}
  className="px-4 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium whitespace-nowrap flex items-center gap-2"
>
  <HiOutlineUserCircle className="w-5 h-5" />
  Walk-in
</button>
            <button
  onClick={() => setShowNewForm(!showNewForm)}
  className="px-4 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium whitespace-nowrap flex items-center gap-2"
>
  <HiOutlineUserPlus className="w-5 h-5" />
  New
</button>
          </div>

          {showNewForm && (
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 space-y-2">
              <input
                type="text"
                placeholder="Customer name *"
                value={newCustomer.name}
                onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded"
                autoFocus
              />
              <input
                type="text"
                placeholder="Phone number"
                value={newCustomer.phone}
                onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded"
              />
              <input
                type="text"
                placeholder="Address"
                value={newCustomer.address}
                onChange={(e) => setNewCustomer({ ...newCustomer, address: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded"
              />
              <div className="flex gap-2">
                <button
                  onClick={handleCreateCustomer}
                  className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded font-medium"
                >
                  Save & Select
                </button>
                <button
                  onClick={() => setShowNewForm(false)}
                  className="px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}