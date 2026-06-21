// ============================================================
// Dashboard Stats Hook
// Computes all dashboard metrics from IndexedDB
// ============================================================

import { useState, useEffect } from 'react';
import { db } from '@/db';
import { isToday, isThisMonth, daysAgoISO } from '@/utils/date';
import { round2 } from '@/utils/currency';
import type { DashboardStats } from '@/types';

export interface DailySales {
  date: string;      // YYYY-MM-DD
  label: string;     // "Mon", "Tue", etc.
  sales: number;
  profit: number;
}

export interface PeriodStats {
  sales: number;
  profit: number;
  billsCount: number;
}

export function useDashboardStats() {
  const [stats, setStats] = useState<DashboardStats>({
    todaySales: 0,
    monthSales: 0,
    monthProfit: 0,
    totalUdhaar: 0,
    lowStockCount: 0
  });
  const [last7Days, setLast7Days] = useState<DailySales[]>([]);
  const [loading, setLoading] = useState(true);

  const refreshStats = async () => {
    try {
      setLoading(true);

      // Run all queries in parallel
      const [bills, billItems, products, customers] = await Promise.all([
        db.bills.toArray(),
        db.billItems.toArray(),
        db.products.toArray(),
        db.customers.toArray()
      ]);

      // ---- Today's sales ----
      const todayBills = bills.filter((b) => isToday(b.createdAt));
      const todaySales = round2(
        todayBills.reduce((sum, b) => sum + b.totalAmount, 0)
      );

      // ---- This month's sales & profit ----
      const monthBills = bills.filter((b) => isThisMonth(b.createdAt));
      const monthBillIds = new Set(monthBills.map((b) => b.id));

      const monthItems = billItems.filter((item) => monthBillIds.has(item.billId));
      const monthSales = round2(
        monthItems.reduce((sum, i) => sum + i.totalPrice, 0)
      );
      const monthProfit = round2(
        monthItems.reduce(
          (sum, i) => sum + (i.unitPrice - i.purchasePrice) * i.quantity,
          0
        )
      );

      // ---- Total udhaar ----
      const totalUdhaar = round2(
        customers.reduce((sum, c) => sum + c.totalUdhaar, 0)
      );

      // ---- Low stock count ----
      const lowStockCount = products.filter(
        (p) => p.stockQuantity <= p.lowStockAlert
      ).length;

      setStats({
        todaySales,
        monthSales,
        monthProfit,
        totalUdhaar,
        lowStockCount
      });

      // ---- Last 7 days chart data ----
      const days: DailySales[] = [];
      for (let i = 6; i >= 0; i--) {
        const date = daysAgoISO(i);
        const dayBills = bills.filter((b) => b.createdAt.startsWith(date));
        const dayBillIds = new Set(dayBills.map((b) => b.id));
        const dayItems = billItems.filter((item) => dayBillIds.has(item.billId));

        const sales = round2(dayItems.reduce((sum, it) => sum + it.totalPrice, 0));
        const profit = round2(
          dayItems.reduce(
            (sum, it) => sum + (it.unitPrice - it.purchasePrice) * it.quantity,
            0
          )
        );

        const d = new Date(date);
        const label = d.toLocaleDateString('en-GB', { weekday: 'short' });

        days.push({ date, label, sales, profit });
      }
      setLast7Days(days);
    } catch (err) {
      console.error('Error loading dashboard stats:', err);
    } finally {
      setLoading(false);
    }
  };

  // Load stats on mount
  useEffect(() => {
    refreshStats();
  }, []);

  return { stats, last7Days, loading, refreshStats };
}

// ============================================================
// Custom date range stats (for the date picker feature)
// ============================================================
export async function getPeriodStats(
  fromDate: string, // YYYY-MM-DD
  toDate: string    // YYYY-MM-DD
): Promise<PeriodStats> {
  const bills = await db.bills
    .filter((b) => {
      const d = b.createdAt.split('T')[0];
      return d >= fromDate && d <= toDate;
    })
    .toArray();

  const billIds = new Set(bills.map((b) => b.id));
  const items = await db.billItems
    .filter((i) => billIds.has(i.billId))
    .toArray();

  const sales = round2(items.reduce((sum, i) => sum + i.totalPrice, 0));
  const profit = round2(
    items.reduce(
      (sum, i) => sum + (i.unitPrice - i.purchasePrice) * i.quantity,
      0
    )
  );

  return { sales, profit, billsCount: bills.length };
}