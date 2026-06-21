// ============================================================
// ShopBilling - IndexedDB Database (via Dexie.js)
// This is the single source of truth for all app data.
// All operations are offline-first and persistent.
// ============================================================

import Dexie, { type Table } from 'dexie';
import type {
    Customer,
    Product,
    Bill,
    BillItem,
    UdhaarPayment,
    StockMovement,
    ShopSettings
} from '@/types';

export class ShopBillingDB extends Dexie {
    customers!: Table<Customer, number>;
    products!: Table<Product, number>;
    bills!: Table<Bill, number>;
    billItems!: Table<BillItem, number>;
    udhaarPayments!: Table<UdhaarPayment, number>;
    stockMovements!: Table<StockMovement, number>;
    settings!: Table<ShopSettings, number>;

    constructor() {
        super('ShopBillingDB');

        // ---------------------------------------------------------
        // Schema versioning:
        // - Version 1 is the initial schema
        // - Future changes go in version 2, 3, etc. with .stores() calls
        // - Dexie handles migrations automatically
        // ---------------------------------------------------------
        this.version(1).stores({
            // Primary keys (++id = auto-increment)
            // &billNumber = unique index on billNumber
            customers: '++id, name, phone, totalUdhaar, createdAt',
            products: '++id, name, category, stockQuantity, createdAt',
            bills: '++id, &billNumber, customerId, paymentStatus, createdAt',
            billItems: '++id, billId, productId',
            udhaarPayments: '++id, customerId, billId, paymentDate',
            stockMovements: '++id, productId, type, createdAt',
            settings: '++id'
        });
        // Version 2: add purchasePrice to billItems for accurate profit tracking
        // Dexie handles migration automatically (existing rows get purchasePrice = 0)
        this.version(2).stores({
            // No index changes, just schema evolution
        });
    }

}

// Singleton database instance
export const db = new ShopBillingDB();

// ============================================================
// Helper: Generate next bill number (INV-0001, INV-0002, ...)
// ============================================================
export async function getNextBillNumber(): Promise<string> {
    const count = await db.bills.count();
    const next = count + 1;
    return `INV-${String(next).padStart(4, '0')}`;
}

// ============================================================
// Helper: Initialize default shop settings if not present
// ============================================================
export async function ensureDefaultSettings(): Promise<void> {
    const existing = await db.settings.count();
    if (existing === 0) {
        await db.settings.add({
            shopName: 'Ahmed Autos',
            address: '',
            phone: '',
            logo: ''
        });
    }
}

// ============================================================
// Helper: Export entire database as JSON (for backup)
// ============================================================
export async function exportDatabase(): Promise<string> {
    const data = {
        exportedAt: new Date().toISOString(),
        version: 1,
        customers: await db.customers.toArray(),
        products: await db.products.toArray(),
        bills: await db.bills.toArray(),
        billItems: await db.billItems.toArray(),
        udhaarPayments: await db.udhaarPayments.toArray(),
        stockMovements: await db.stockMovements.toArray(),
        settings: await db.settings.toArray()
    };
    return JSON.stringify(data, null, 2);
}

// ============================================================
// Helper: Import database from JSON (for restore)
// ============================================================
export async function importDatabase(jsonString: string): Promise<void> {
    const data = JSON.parse(jsonString);

    // Clear all tables first
    await db.transaction('rw', db.tables, async () => {
        for (const table of db.tables) {
            await table.clear();
        }

        // Bulk add data from backup
        if (data.customers) await db.customers.bulkAdd(data.customers);
        if (data.products) await db.products.bulkAdd(data.products);
        if (data.bills) await db.bills.bulkAdd(data.bills);
        if (data.billItems) await db.billItems.bulkAdd(data.billItems);
        if (data.udhaarPayments) await db.udhaarPayments.bulkAdd(data.udhaarPayments);
        if (data.stockMovements) await db.stockMovements.bulkAdd(data.stockMovements);
        if (data.settings) await db.settings.bulkAdd(data.settings);
    });
}

// ============================================================
// Helper: Clear all data (with care!)
// ============================================================
export async function clearAllData(): Promise<void> {
    await db.transaction('rw', db.tables, async () => {
        for (const table of db.tables) {
            await table.clear();
        }
    });
    // Re-add default settings
    await ensureDefaultSettings();
}