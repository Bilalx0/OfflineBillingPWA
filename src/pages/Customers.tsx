// ============================================================
// Customers - Manage customers and udhaar
// ============================================================

import { useState, useEffect } from 'react';
import { db } from '@/db';
import { useToast } from '@/hooks/useToast';
import { formatPKR } from '@/utils/currency';
import {
  HiOutlineUsers,
  HiOutlinePlusCircle,
  HiOutlineMagnifyingGlass,
  HiOutlineBanknotes,
  HiOutlineEye
} from 'react-icons/hi2';
import type { Customer } from '@/types';
import CustomerFormModal from './CustomerFormModal';
import CustomerDetailModal from './CustomerDetailModal';

export default function Customers() {
  const { showToast } = useToast();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);

  const loadCustomers = async () => {
    setLoading(true);
    try {
      // Sort by highest udhaar first
      const all = await db.customers.toArray();
      const sorted = all.sort((a, b) => b.totalUdhaar - a.totalUdhaar);
      setCustomers(sorted);
    } catch (err) {
      console.error(err);
      showToast('error', 'Failed to load customers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const filteredCustomers = customers.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.phone.includes(q) ||
      c.address.toLowerCase().includes(q)
    );
  });

  const totalUdhaar = customers.reduce((sum, c) => sum + c.totalUdhaar, 0);
  const customersWithUdhaar = customers.filter((c) => c.totalUdhaar > 0).length;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
            <HiOutlineUsers className="w-8 h-8 text-primary-600" />
            Customers & Udhaar
          </h1>
          <p className="text-gray-500 mt-1">
            {customers.length} customers • {customersWithUdhaar} with udhaar
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium flex items-center gap-2"
        >
          <HiOutlinePlusCircle className="w-5 h-5" />
          Add Customer
        </button>
      </div>

      {/* Total Udhaar Card */}
      <div className="bg-gradient-to-r from-orange-500 to-orange-600 rounded-xl shadow-sm p-6 text-white">
        <div className="flex items-center gap-4">
          <div className="bg-white/20 p-3 rounded-lg">
            <HiOutlineBanknotes className="w-8 h-8" />
          </div>
          <div>
            <p className="text-orange-100 text-sm">Total Outstanding Udhaar</p>
            <p className="text-4xl font-bold">{formatPKR(totalUdhaar)}</p>
            <p className="text-orange-100 text-sm mt-1">
              Across {customersWithUdhaar} customer(s)
            </p>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white rounded-xl shadow-sm p-4">
        <div className="relative">
          <HiOutlineMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, phone, or address..."
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
          />
        </div>
      </div>

      {/* Customers List */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <div className="text-4xl mb-2 animate-pulse">⏳</div>
            <p className="text-gray-500">Loading customers...</p>
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div className="p-12 text-center">
            <HiOutlineUsers className="w-16 h-16 mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500 text-lg">
              {searchQuery ? 'No customers match your search' : 'No customers yet'}
            </p>
            <p className="text-gray-400 text-sm mt-1">
              {searchQuery
                ? 'Try a different search term'
                : 'Add your first customer to get started'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-4 py-3 text-sm font-semibold text-gray-700">
                    Customer
                  </th>
                  <th className="text-left px-4 py-3 text-sm font-semibold text-gray-700">
                    Phone
                  </th>
                  <th className="text-right px-4 py-3 text-sm font-semibold text-gray-700">
                    Udhaar Balance
                  </th>
                  <th className="text-center px-4 py-3 text-sm font-semibold text-gray-700">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredCustomers.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => setSelectedCustomerId(c.id!)}
                    className={`border-b border-gray-100 hover:bg-primary-50 cursor-pointer transition-colors ${
                      c.totalUdhaar > 0 ? 'bg-orange-50/50' : ''
                    }`}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary-100 text-primary-700 rounded-full flex items-center justify-center font-bold">
                          {c.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-gray-800">{c.name}</p>
                          {c.address && (
                            <p className="text-xs text-gray-500 truncate max-w-xs">
                              {c.address}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {c.phone || <span className="text-gray-400">—</span>}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {c.totalUdhaar > 0 ? (
                        <span className="font-bold text-orange-700 text-lg">
                          {formatPKR(c.totalUdhaar)}
                        </span>
                      ) : (
                        <span className="text-green-600 font-medium">Clear</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        {c.totalUdhaar > 0 && (
                          <span className="px-2 py-1 bg-orange-100 text-orange-700 text-xs rounded-full font-semibold">
                            Udhaar
                          </span>
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedCustomerId(c.id!);
                          }}
                          className="p-2 text-primary-600 hover:bg-primary-100 rounded-lg"
                          title="View Details"
                        >
                          <HiOutlineEye className="w-5 h-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Customer Modal */}
      {showAddModal && (
        <CustomerFormModal
          customerId={null}
          onClose={() => setShowAddModal(false)}
          onSaved={loadCustomers}
        />
      )}

      {/* Customer Detail Modal */}
      {selectedCustomerId !== null && (
        <CustomerDetailModal
          customerId={selectedCustomerId}
          onClose={() => setSelectedCustomerId(null)}
          onUpdated={loadCustomers}
        />
      )}
    </div>
  );
}