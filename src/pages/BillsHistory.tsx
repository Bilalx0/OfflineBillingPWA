// ============================================================
// Bills History - List, search, filter, and manage all bills
// ============================================================

import { useState, useEffect } from 'react';
import { db } from '@/db';
import { useToast } from '@/hooks/useToast';
import { formatPKR } from '@/utils/currency';
import { formatDate, formatDateTime, todayISO, daysAgoISO } from '@/utils/date';
import {
  HiOutlineClipboardDocumentList,
  HiOutlineMagnifyingGlass,
  HiOutlineCalendarDays,
  HiOutlineFunnel,
  HiOutlineEye,
  HiOutlineXMark,
  HiOutlineDocumentText,
  HiOutlineCheckCircle,
  HiOutlineCreditCard,
  HiOutlineClipboardDocumentCheck
} from 'react-icons/hi2';
import type { Bill, PaymentStatus } from '@/types';
import BillDetailModal from './BillDetailModal';

// Status badge configuration
const statusConfig: Record<
  PaymentStatus,
  { label: string; color: string; icon: React.ElementType }
> = {
  paid: {
    label: 'Paid',
    color: 'bg-green-100 text-green-700 border-green-200',
    icon: HiOutlineCheckCircle
  },
  partial: {
    label: 'Partial',
    color: 'bg-yellow-100 text-yellow-700 border-yellow-200',
    icon: HiOutlineCreditCard
  },
  udhaar: {
    label: 'Udhaar',
    color: 'bg-orange-100 text-orange-700 border-orange-200',
    icon: HiOutlineClipboardDocumentCheck
  }
};

export default function BillsHistory() {
  const { showToast } = useToast();

  // Data
  const [bills, setBills] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<PaymentStatus | 'all'>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  // Modal
  const [selectedBillId, setSelectedBillId] = useState<number | null>(null);

  // Load bills
  const loadBills = async () => {
    setLoading(true);
    try {
      // Get all bills, newest first
      const allBills = await db.bills.orderBy('createdAt').reverse().toArray();
      setBills(allBills);
    } catch (err) {
      console.error(err);
      showToast('error', 'Failed to load bills');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBills();
  }, []);

  // Apply filters
  const filteredBills = bills.filter((bill) => {
    // Search filter (bill number or customer name)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchesBillNumber = bill.billNumber.toLowerCase().includes(q);
      const matchesCustomer =
        bill.customerName.toLowerCase().includes(q) ||
        bill.customerPhone.includes(q);
      if (!matchesBillNumber && !matchesCustomer) return false;
    }

    // Status filter
    if (statusFilter !== 'all' && bill.paymentStatus !== statusFilter) {
      return false;
    }

    // Date range filter
    const billDate = bill.createdAt.split('T')[0];
    if (dateFrom && billDate < dateFrom) return false;
    if (dateTo && billDate > dateTo) return false;

    return true;
  });

  // Clear all filters
  const clearFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setDateFrom('');
    setDateTo('');
  };

  const hasActiveFilters =
    searchQuery || statusFilter !== 'all' || dateFrom || dateTo;

  // Summary stats for filtered bills
  const totalSales = filteredBills.reduce((sum, b) => sum + b.totalAmount, 0);
  const totalPaid = filteredBills.reduce((sum, b) => sum + b.paidAmount, 0);
  const totalDue = filteredBills.reduce((sum, b) => sum + b.dueAmount, 0);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
            <HiOutlineClipboardDocumentList className="w-8 h-8 text-primary-600" />
            Bills History
          </h1>
          <p className="text-gray-500 mt-1">
            {bills.length} total bills • {filteredBills.length} shown
          </p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-white rounded-xl shadow-sm p-4 space-y-3">
        {/* Search row */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <HiOutlineMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by bill number, customer name, or phone..."
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <HiOutlineXMark className="w-5 h-5" />
              </button>
            )}
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`px-4 py-3 rounded-lg font-medium flex items-center gap-2 transition-colors ${
              showFilters || hasActiveFilters
                ? 'bg-primary-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <HiOutlineFunnel className="w-5 h-5" />
            <span className="hidden sm:inline">Filters</span>
            {hasActiveFilters && (
              <span className="bg-white/20 px-2 py-0.5 rounded-full text-xs">
                Active
              </span>
            )}
          </button>
        </div>

        {/* Expanded filters */}
        {showFilters && (
          <div className="pt-3 border-t border-gray-200 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Status filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Payment Status
                </label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as any)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                >
                  <option value="all">All Statuses</option>
                  <option value="paid">Paid</option>
                  <option value="partial">Partial</option>
                  <option value="udhaar">Udhaar</option>
                </select>
              </div>

              {/* Date from */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  From Date
                </label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>

              {/* Date to */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  To Date
                </label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>
            </div>

            {/* Quick date buttons */}
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => {
                  setDateFrom(todayISO());
                  setDateTo(todayISO());
                }}
                className="px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg"
              >
                Today
              </button>
              <button
                onClick={() => {
                  setDateFrom(daysAgoISO(6));
                  setDateTo(todayISO());
                }}
                className="px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg"
              >
                Last 7 Days
              </button>
              <button
                onClick={() => {
                  setDateFrom(daysAgoISO(29));
                  setDateTo(todayISO());
                }}
                className="px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg"
              >
                Last 30 Days
              </button>
              <button
                onClick={() => {
                  const now = new Date();
                  const firstDay = new Date(now.getFullYear(), now.getMonth(), 1)
                    .toISOString()
                    .split('T')[0];
                  setDateFrom(firstDay);
                  setDateTo(todayISO());
                }}
                className="px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg"
              >
                This Month
              </button>
              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className="px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 rounded-lg flex items-center gap-1"
                >
                  <HiOutlineXMark className="w-4 h-4" />
                  Clear All
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Summary Bar */}
      {filteredBills.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="bg-white rounded-lg shadow-sm p-3">
            <p className="text-xs text-gray-500">Bills</p>
            <p className="text-xl font-bold text-gray-800">{filteredBills.length}</p>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-3">
            <p className="text-xs text-gray-500">Total Sales</p>
            <p className="text-xl font-bold text-primary-700">{formatPKR(totalSales)}</p>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-3">
            <p className="text-xs text-gray-500">Collected</p>
            <p className="text-xl font-bold text-green-700">{formatPKR(totalPaid)}</p>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-3">
            <p className="text-xs text-gray-500">Pending</p>
            <p className="text-xl font-bold text-orange-700">{formatPKR(totalDue)}</p>
          </div>
        </div>
      )}

      {/* Bills List */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <div className="text-4xl mb-2 animate-pulse">⏳</div>
            <p className="text-gray-500">Loading bills...</p>
          </div>
        ) : filteredBills.length === 0 ? (
          <div className="p-12 text-center">
            <HiOutlineDocumentText className="w-16 h-16 mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500 text-lg">
              {hasActiveFilters ? 'No bills match your filters' : 'No bills yet'}
            </p>
            <p className="text-gray-400 text-sm mt-1">
              {hasActiveFilters
                ? 'Try changing your search or filters'
                : 'Create your first bill from the New Bill page'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-4 py-3 text-sm font-semibold text-gray-700">
                    Bill #
                  </th>
                  <th className="text-left px-4 py-3 text-sm font-semibold text-gray-700">
                    Customer
                  </th>
                  <th className="text-right px-4 py-3 text-sm font-semibold text-gray-700">
                    Amount
                  </th>
                  <th className="text-right px-4 py-3 text-sm font-semibold text-gray-700">
                    Paid
                  </th>
                  <th className="text-center px-4 py-3 text-sm font-semibold text-gray-700">
                    Status
                  </th>
                  <th className="text-left px-4 py-3 text-sm font-semibold text-gray-700">
                    Date
                  </th>
                  <th className="w-16"></th>
                </tr>
              </thead>
              <tbody>
                {filteredBills.map((bill) => {
                  const status = statusConfig[bill.paymentStatus];
                  const StatusIcon = status.icon;
                  return (
                    <tr
                      key={bill.id}
                      onClick={() => setSelectedBillId(bill.id!)}
                      className="border-b border-gray-100 hover:bg-primary-50 cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3">
                        <span className="font-mono font-semibold text-primary-700">
                          {bill.billNumber}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-800">
                          {bill.customerName}
                        </p>
                        {bill.customerPhone && (
                          <p className="text-xs text-gray-500">
                            {bill.customerPhone}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-gray-800">
                        {formatPKR(bill.totalAmount)}
                      </td>
                      <td className="px-4 py-3 text-right text-green-700 font-medium">
                        {formatPKR(bill.paidAmount)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${status.color}`}
                        >
                          <StatusIcon className="w-3.5 h-3.5" />
                          {status.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        <div>{formatDate(bill.createdAt)}</div>
                        <div className="text-xs text-gray-400">
                          {new Date(bill.createdAt).toLocaleTimeString('en-GB', {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedBillId(bill.id!);
                          }}
                          className="p-2 text-primary-600 hover:bg-primary-100 rounded-lg"
                          title="View Details"
                        >
                          <HiOutlineEye className="w-5 h-5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Bill Detail Modal */}
      {selectedBillId !== null && (
        <BillDetailModal
          billId={selectedBillId}
          onClose={() => setSelectedBillId(null)}
          onDeleted={loadBills}
        />
      )}
    </div>
  );
}