/**
 * =========================================================================
 * Parked Sales / Hold & Recall Engine (F6 / F7)
 * =========================================================================
 * 100% Offline-First SQLite Architecture.
 * Guarantees zero stock mutations while ticket is held.
 * Stock decrements ONLY upon final checkout (SCF & Accounting Integrity).
 */
import { getDatabase } from '../db/database';

export interface ParkedSaleDto {
  id: number;
  parkName: string;
  customerId: number | null;
  customerName?: string;
  cartJson: string;
  itemCount: number;
  totalAmount: number;
  cashierId: number;
  cashierName?: string;
  parkedAt: string;
}

export interface ParkSaleInput {
  parkName?: string;
  customerId?: number | null;
  cartJson: string;
  cashierId: number;
}

/**
 * Saves active cart lines into parked_sales with is_active = 1.
 * IMPORTANT: No stock deductions occur here.
 */
export function parkSale(input: ParkSaleInput): { success: boolean; parkId?: number; error?: string } {
  try {
    const db = getDatabase();

    // Parse cartJson to validate and compute total amount
    let items: any[] = [];
    try {
      items = JSON.parse(input.cartJson);
    } catch {
      return { success: false, error: 'صيغة بيانات السلة غير صالحة' };
    }

    if (!Array.isArray(items) || items.length === 0) {
      return { success: false, error: 'سلة المبيعات فارغة، لا يمكن تعليق فاتورة بلا مواد' };
    }

    const defaultName = `فاتورة معلقة #${Date.now() % 10000} (${items.length} مواد)`;
    const parkName = input.parkName?.trim() || defaultName;

    const stmt = db.prepare(`
      INSERT INTO parked_sales (park_name, customer_id, cart_json, cashier_id, parked_at, is_active)
      VALUES (?, ?, ?, ?, datetime('now'), 1)
    `);

    const result = stmt.run(
      parkName,
      input.customerId || null,
      input.cartJson,
      input.cashierId || 1
    );

    return {
      success: true,
      parkId: Number(result.lastInsertRowid)
    };
  } catch (err: any) {
    console.error('[ParkedSalesService] Failed to park sale:', err);
    return { success: false, error: err?.message || 'فشل تعليق الفاتورة' };
  }
}

/**
 * Returns all active parked sales
 */
export function getParkedSales(): ParkedSaleDto[] {
  try {
    const db = getDatabase();
    const rows = db.prepare(`
      SELECT 
        ps.id,
        ps.park_name,
        ps.customer_id,
        c.name as customer_name,
        ps.cart_json,
        ps.cashier_id,
        u.display_name as cashier_name,
        ps.parked_at
      FROM parked_sales ps
      LEFT JOIN customers c ON c.id = ps.customer_id
      LEFT JOIN users u ON u.id = ps.cashier_id
      WHERE ps.is_active = 1
      ORDER BY ps.id DESC
    `).all() as any[];

    return rows.map((r) => {
      let count = 0;
      let total = 0;
      try {
        const items = JSON.parse(r.cart_json);
        if (Array.isArray(items)) {
          count = items.reduce((acc: number, item: any) => acc + (item.quantity || 1), 0);
          total = items.reduce((acc: number, item: any) => acc + (item.lineTotal || (item.unitPrice * item.quantity) || 0), 0);
        }
      } catch {}

      return {
        id: r.id,
        parkName: r.park_name,
        customerId: r.customer_id,
        customerName: r.customer_name || 'زبون عام (ممر)',
        cartJson: r.cart_json,
        itemCount: count,
        totalAmount: total,
        cashierId: r.cashier_id,
        cashierName: r.cashier_name || 'المدير العام',
        parkedAt: r.parked_at
      };
    });
  } catch (err) {
    console.error('[ParkedSalesService] Failed to fetch parked sales:', err);
    return [];
  }
}

/**
 * Recalls a parked sale: marks is_active = 0 and returns the serialized cart
 */
export function recallParkedSale(parkId: number): { success: boolean; cart?: any[]; customerId?: number | null; parkName?: string; error?: string } {
  try {
    const db = getDatabase();
    const row = db.prepare(`SELECT * FROM parked_sales WHERE id = ? AND is_active = 1`).get(parkId) as any;

    if (!row) {
      return { success: false, error: 'الفاتورة المعلقة غير موجودة أو تم استرجاعها مسبقاً' };
    }

    let cart: any[] = [];
    try {
      cart = JSON.parse(row.cart_json);
    } catch {
      return { success: false, error: 'تعذر فك تشفير بيانات السلة المعلقة' };
    }

    // Mark as inactive / recalled
    db.prepare(`UPDATE parked_sales SET is_active = 0 WHERE id = ?`).run(parkId);

    return {
      success: true,
      cart,
      customerId: row.customer_id,
      parkName: row.park_name
    };
  } catch (err: any) {
    console.error('[ParkedSalesService] Failed to recall parked sale:', err);
    return { success: false, error: err?.message || 'فشل استرجاع الفاتورة المعلقة' };
  }
}

/**
 * Deletes or cancels a parked sale
 */
export function deleteParkedSale(parkId: number): { success: boolean; error?: string } {
  try {
    const db = getDatabase();
    db.prepare(`UPDATE parked_sales SET is_active = 0 WHERE id = ?`).run(parkId);
    return { success: true };
  } catch (err: any) {
    console.error('[ParkedSalesService] Failed to delete parked sale:', err);
    return { success: false, error: err?.message || 'فشل إلغاء الفاتورة المعلقة' };
  }
}
