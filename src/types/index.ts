// ============================================================
// ShopBilling - Core Type Definitions
// All monetary values are stored as numbers rounded to 2 decimals
// ============================================================

// ---------- Customer ----------
export interface Customer {
  id?: number;
  name: string;
  phone: string;
  address: string;
  totalUdhaar: number; // Running udhaar balance (PKR)
  createdAt: string;   // ISO date string
}

// ---------- Product ----------
export type ProductCategory = 'motorcycle' | 'rickshaw' | 'both';

export interface Product {
  id?: number;
  name: string;
  category: ProductCategory;
  purchasePrice: number;
  salePrice: number;
  stockQuantity: number;
  lowStockAlert: number; // Threshold for low stock warning
  createdAt: string;
}

// ---------- Bill ----------
export type PaymentStatus = 'paid' | 'partial' | 'udhaar';

export interface Bill {
  id?: number;
  billNumber: string;    // Human-readable, e.g. "INV-0001"
  customerId: number | null; // null = walk-in
  customerName: string;  // Snapshot for historical records
  customerPhone: string; // Snapshot
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  paymentStatus: PaymentStatus;
  createdAt: string;
}

// ---------- Bill Item ----------
export interface BillItem {
  id?: number;
  billId: number;
  productId: number;
  productName: string;   // Snapshot (in case product is renamed later)
  purchasePrice: number; // ← 
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

// ---------- Udhaar Payment ----------
export interface UdhaarPayment {
  id?: number;
  customerId: number;
  billId: number | null; // Optional: can be against a specific bill or general
  amountPaid: number;
  paymentDate: string;
  notes: string;
}

// ---------- Stock Movement ----------
export type StockMovementType = 'in' | 'out' | 'adjustment';

export interface StockMovement {
  id?: number;
  productId: number;
  type: StockMovementType;
  quantity: number;
  reason: string;
  createdAt: string;
}

// ---------- Shop Settings ----------
export interface ShopSettings {
  id?: number; // Always 1 (singleton)
  shopName: string;
  address: string;
  phone: string;
  logo: string; // Base64 data URL
}

// ---------- UI Types ----------
export interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
}

// ---------- Dashboard Stats ----------
export interface DashboardStats {
  todaySales: number;
  monthSales: number;
  monthProfit: number;
  totalUdhaar: number;
  lowStockCount: number;
}