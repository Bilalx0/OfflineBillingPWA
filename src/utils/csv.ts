// ============================================================
// CSV Import/Export Utility
// For bulk product upload/download
// ============================================================

import type { Product, ProductCategory } from '@/types';

/**
 * Export products to CSV format
 */
export function exportProductsToCSV(products: Product[]): string {
  const headers = ['name', 'category', 'purchasePrice', 'salePrice', 'stockQuantity', 'lowStockAlert'];
  const rows = products.map((p) => [
    `"${p.name.replace(/"/g, '""')}"`, // Escape quotes
    p.category,
    p.purchasePrice,
    p.salePrice,
    p.stockQuantity,
    p.lowStockAlert
  ]);

  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  return csv;
}

/**
 * Download CSV file
 */
export function downloadCSV(csv: string, filename: string): void {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Parse CSV string into products array
 */
export function parseCSV(csv: string): Partial<Product>[] {
  const lines = csv.trim().split('\n');
  if (lines.length < 2) return []; // Need at least header + 1 row

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const products: Partial<Product>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = parseCSVLine(lines[i]);
    if (values.length < headers.length) continue;

    const product: Partial<Product> = {};

    headers.forEach((header, idx) => {
      const value = values[idx]?.trim();
      if (!value) return;

      switch (header) {
        case 'name':
          product.name = value.replace(/^"|"$/g, ''); // Remove quotes
          break;
        case 'category':
          if (['motorcycle', 'rickshaw', 'both'].includes(value.toLowerCase())) {
            product.category = value.toLowerCase() as ProductCategory;
          }
          break;
        case 'purchaseprice':
          product.purchasePrice = parseFloat(value) || 0;
          break;
        case 'saleprice':
          product.salePrice = parseFloat(value) || 0;
          break;
        case 'stockquantity':
          product.stockQuantity = parseInt(value) || 0;
          break;
        case 'lowstockalert':
          product.lowStockAlert = parseInt(value) || 5;
          break;
      }
    });

    // Only add if name exists
    if (product.name) {
      product.createdAt = new Date().toISOString();
      products.push(product);
    }
  }

  return products;
}

/**
 * Parse a single CSV line (handles quoted values)
 */
function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);

  return result;
}