/**
 * =========================================================================
 * Database & App Data IPC Handlers
 * =========================================================================
 */
import { ipcMain } from 'electron';
import { getDatabase } from '../db/database';

export function registerDbIpc(): void {
  ipcMain.handle('app:business-profile', async () => {
    try {
      const db = getDatabase();
      return db.prepare('SELECT * FROM business_profile WHERE id = 1').get() || null;
    } catch (e) {
      console.error('[db-ipc] business-profile error:', e);
      return null;
    }
  });

  ipcMain.handle('app:cash-status', async () => {
    try {
      const db = getDatabase();
      // Return latest open cash session if any
      const session = db.prepare(`
        SELECT * FROM cash_sessions WHERE status = 'OPEN' ORDER BY id DESC LIMIT 1
      `).get() as { id: number; opening_balance: string; cashier_id: number } | undefined;

      if (!session) {
        return {
          isOpen: false,
          sessionId: null,
          openingAmount: 0,
          currentBalance: 0
        };
      }

      // Latest movement running balance or opening balance
      const latestMov = db.prepare(`
        SELECT running_balance FROM cash_movements WHERE session_id = ? ORDER BY id DESC LIMIT 1
      `).get(session.id) as { running_balance: string } | undefined;

      const currentBalance = latestMov 
        ? parseFloat(latestMov.running_balance || '0') 
        : parseFloat(session.opening_balance || '0');

      return {
        isOpen: true,
        sessionId: session.id,
        openingAmount: parseFloat(session.opening_balance || '0'),
        currentBalance
      };
    } catch (e) {
      console.error('[db-ipc] cash-status error:', e);
      return { isOpen: false, sessionId: null, openingAmount: 0, currentBalance: 0 };
    }
  });

  ipcMain.handle('app:dashboard-kpis', async () => {
    try {
      const db = getDatabase();

      // Today sales: CAST total_amount AS REAL
      const todaySales = db.prepare(`
        SELECT COUNT(*) as count, COALESCE(SUM(CAST(total_amount AS REAL)), 0) as total
        FROM sales
        WHERE date(sale_date) = date('now')
      `).get() as { count: number; total: number };

      // Low stock: sum quantity per product in stock <= products.min_stock
      const lowStock = db.prepare(`
        SELECT COUNT(*) as count
        FROM products p
        LEFT JOIN (
          SELECT product_id, SUM(CAST(quantity AS REAL)) as total_qty
          FROM stock
          GROUP BY product_id
        ) s ON s.product_id = p.id
        WHERE p.is_active = 1
          AND CAST(p.min_stock AS REAL) > 0
          AND COALESCE(s.total_qty, 0) <= CAST(p.min_stock AS REAL)
      `).get() as { count: number };

      // Customers & debt: balance > 0 means debt owed to us
      const customers = db.prepare(`
        SELECT COUNT(*) as count, COALESCE(SUM(CAST(balance AS REAL)), 0) as totalDebt
        FROM customers
        WHERE is_active = 1
      `).get() as { count: number; totalDebt: number };

      return {
        todaySalesCount: todaySales?.count || 0,
        todaySalesTotal: todaySales?.total || 0,
        lowStockCount: lowStock?.count || 0,
        totalCustomers: customers?.count || 0,
        totalDebt: customers?.totalDebt || 0
      };
    } catch (e) {
      console.error('[db-ipc] dashboard-kpis error:', e);
      return {
        todaySalesCount: 0,
        todaySalesTotal: 0,
        lowStockCount: 0,
        totalCustomers: 0,
        totalDebt: 0
      };
    }
  });

  ipcMain.handle('app:dashboard-recent-sales', async () => {
    try {
      const db = getDatabase();
      const rows = db.prepare(`
        SELECT s.id, s.invoice_number, s.sale_date, CAST(s.total_amount AS REAL) as total_amount,
               COALESCE(sp.payment_method, CASE WHEN CAST(s.amount_due AS REAL) > 0 THEN 'CREDIT' ELSE 'CASH' END) as payment_method,
               COALESCE(s.customer_name_snapshot, c.name, 'زبون عادي') as customer_name,
               COALESCE(u.display_name, u.username, 'كاشير') as cashier_name
        FROM sales s
        LEFT JOIN (
          SELECT sale_id, payment_method FROM sale_payments GROUP BY sale_id
        ) sp ON sp.sale_id = s.id
        LEFT JOIN customers c ON c.id = s.customer_id
        LEFT JOIN users u ON u.id = s.cashier_id
        ORDER BY s.id DESC
        LIMIT 6
      `).all();
      return rows || [];
    } catch (e) {
      console.error('[db-ipc] dashboard-recent-sales error:', e);
      return [];
    }
  });

  ipcMain.handle('app:dashboard-low-stock-items', async () => {
    try {
      const db = getDatabase();
      const rows = db.prepare(`
        SELECT p.id, p.name_ar, p.internal_ref, COALESCE(pb.barcode, '') as barcode,
               CAST(p.min_stock AS REAL) as min_stock,
               COALESCE(un.symbol, 'قطعة') as unit_symbol,
               COALESCE(s.total_qty, 0) as current_stock,
               CAST(p.selling_price AS REAL) as selling_price
        FROM products p
        LEFT JOIN product_barcodes pb ON pb.product_id = p.id AND pb.is_primary = 1
        LEFT JOIN units un ON un.id = p.base_unit_id
        LEFT JOIN (
          SELECT product_id, SUM(CAST(quantity AS REAL)) as total_qty
          FROM stock
          GROUP BY product_id
        ) s ON s.product_id = p.id
        WHERE p.is_active = 1
          AND CAST(p.min_stock AS REAL) > 0
          AND COALESCE(s.total_qty, 0) <= CAST(p.min_stock AS REAL)
        ORDER BY COALESCE(s.total_qty, 0) ASC
        LIMIT 6
      `).all();
      return rows || [];
    } catch (e) {
      console.error('[db-ipc] dashboard-low-stock-items error:', e);
      return [];
    }
  });
}
