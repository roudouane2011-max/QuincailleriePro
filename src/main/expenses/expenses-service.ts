/**
 * =========================================================================
 * QuincailleriePro — Expenses & Charges Service
 * =========================================================================
 * Parity with QuincailleriePro-2026 (ExpenseDao / CashDao).
 * 100% Offline-First (node:sqlite).
 * Atomic integration with Cash Drawer Sessions (cash_movements).
 */
import { getDatabase } from '../db/database';

export interface ExpenseCategoryDto {
  id: number;
  nameAr: string;
  nameFr?: string;
  isActive: boolean;
}

export interface ExpenseRecordDto {
  id: number;
  expenseDate: string;
  categoryId: number;
  categoryName: string;
  description: string;
  amount: number;
  paymentMethod: string;
  sessionId?: number;
  reference?: string;
  userId?: number;
  cashierName?: string;
  createdAt: string;
}

export interface RecordExpenseInput {
  categoryId: number;
  description: string;
  amount: number;
  paymentMethod?: 'CASH' | 'BANK' | 'CHECK' | 'OTHER';
  reference?: string;
  cashierId: number;
}

export interface RecordExpenseResult {
  success: boolean;
  expenseId?: number;
  newCashBalance?: number;
  cashMovementId?: number;
  error?: string;
}

export interface ExpenseKpis {
  totalMonth: number;
  totalToday: number;
  countMonth: number;
  topCategoryName?: string;
  topCategoryAmount?: number;
}

/**
 * Returns all active expense categories
 */
export function getExpenseCategories(): ExpenseCategoryDto[] {
  try {
    const db = getDatabase();
    const rows = db.prepare(`
      SELECT id, name_ar, name_fr, is_active
      FROM expense_categories
      WHERE is_active = 1
      ORDER BY id ASC
    `).all() as any[];

    return rows.map((r) => ({
      id: r.id,
      nameAr: r.name_ar,
      nameFr: r.name_fr,
      isActive: r.is_active === 1,
    }));
  } catch (err) {
    console.error('[ExpensesService] Failed to get expense categories:', err);
    return [];
  }
}

/**
 * Returns expenses list with optional filters
 */
export function getExpenses(filter?: { categoryId?: number; query?: string; limit?: number }): ExpenseRecordDto[] {
  try {
    const db = getDatabase();
    let sql = `
      SELECT e.id, e.expense_date, e.category_id, ec.name_ar as category_name,
             e.description, e.amount, e.payment_method, e.session_id, e.reference,
             e.user_id, COALESCE(u.display_name, 'المدير العام') as cashier_name,
             e.created_at
      FROM expenses e
      LEFT JOIN expense_categories ec ON ec.id = e.category_id
      LEFT JOIN users u ON u.id = e.user_id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (filter?.categoryId) {
      sql += ` AND e.category_id = ?`;
      params.push(filter.categoryId);
    }
    if (filter?.query && filter.query.trim()) {
      sql += ` AND (e.description LIKE ? OR ec.name_ar LIKE ? OR e.reference LIKE ?)`;
      const q = `%${filter.query.trim()}%`;
      params.push(q, q, q);
    }

    sql += ` ORDER BY e.id DESC LIMIT ?`;
    params.push(filter?.limit || 100);

    const rows = db.prepare(sql).all(...params) as any[];

    return rows.map((r) => ({
      id: r.id,
      expenseDate: r.expense_date,
      categoryId: r.category_id,
      categoryName: r.category_name || 'مصاريف متنوعة',
      description: r.description,
      amount: parseFloat(r.amount || '0'),
      paymentMethod: r.payment_method || 'CASH',
      sessionId: r.session_id,
      reference: r.reference,
      userId: r.user_id,
      cashierName: r.cashier_name,
      createdAt: r.created_at,
    }));
  } catch (err) {
    console.error('[ExpensesService] Failed to get expenses:', err);
    return [];
  }
}

/**
 * Records an operational expense and atomically deducts from cash drawer if CASH
 */
export function recordExpense(input: RecordExpenseInput): RecordExpenseResult {
  const db = getDatabase();

  if (!input.amount || input.amount <= 0) {
    return { success: false, error: 'مبلغ المصروف يجب أن يكون أكبر من الصفر' };
  }
  if (!input.description || !input.description.trim()) {
    return { success: false, error: 'بيان ووصف المصروف مطلوب' };
  }
  if (!input.categoryId) {
    return { success: false, error: 'تصنيف المصروف مطلوب' };
  }

  const paymentMethod = input.paymentMethod || 'CASH';
  const now = new Date();
  const dateStr = now.toISOString().substring(0, 10);
  const nowStr = now.toISOString().replace('T', ' ').substring(0, 19);

  let activeSessionId: number | null = null;
  let currentCashBalance = 0;

  if (paymentMethod === 'CASH') {
    // 1. Must have an active open cash session
    const activeSession = db.prepare(`
      SELECT id, opening_balance FROM cash_sessions WHERE status = 'OPEN' ORDER BY id DESC LIMIT 1
    `).get() as { id: number; opening_balance: string } | undefined;

    if (!activeSession) {
      return {
        success: false,
        error: 'لا يمكن صرف مصروف نقدي من الدرج لعدم وجود جلسة صندوق مفتوحة حالياً',
      };
    }
    activeSessionId = activeSession.id;

    // 2. Calculate current cash balance from latest movement running_balance or opening_balance
    const latestMov = db.prepare(`
      SELECT running_balance FROM cash_movements WHERE session_id = ? ORDER BY id DESC LIMIT 1
    `).get(activeSessionId) as { running_balance: string } | undefined;

    currentCashBalance = latestMov
      ? parseFloat(latestMov.running_balance || '0')
      : parseFloat(activeSession.opening_balance || '0');

    if (input.amount > currentCashBalance) {
      return {
        success: false,
        error: `رصيد الصندوق الحالي (${currentCashBalance.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} د.ج) لا يكفي لتغطية مبلغ المصروف (${input.amount.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} د.ج)`,
      };
    }
  }

  db.exec('BEGIN IMMEDIATE;');
  try {
    // 1. Insert into expenses table
    const insExpense = db.prepare(`
      INSERT INTO expenses (expense_date, category_id, description, amount, payment_method, session_id, reference, user_id, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      dateStr,
      input.categoryId,
      input.description.trim(),
      input.amount.toFixed(2),
      paymentMethod,
      activeSessionId,
      input.reference || null,
      input.cashierId || 1,
      nowStr
    );
    const expenseId = Number(insExpense.lastInsertRowid);

    let cashMovementId: number | undefined;
    let newCashBalance = currentCashBalance;

    // 2. If CASH: Record negative movement in cash_movements
    if (paymentMethod === 'CASH' && activeSessionId) {
      newCashBalance = currentCashBalance - input.amount;
      const insMov = db.prepare(`
        INSERT INTO cash_movements (
          session_id, movement_type, amount, running_balance,
          reference_type, reference_id, description, user_id, created_at
        )
        VALUES (?, 'EXPENSE', ?, ?, 'EXPENSE', ?, ?, ?, ?)
      `).run(
        activeSessionId,
        (-input.amount).toFixed(2), // Negative cash movement (-1500.00)
        newCashBalance.toFixed(2),
        expenseId,
        `مصروف: ${input.description.trim()}`,
        input.cashierId || 1,
        nowStr
      );
      cashMovementId = Number(insMov.lastInsertRowid);
    }

    db.exec('COMMIT;');

    return {
      success: true,
      expenseId,
      cashMovementId,
      newCashBalance,
    };
  } catch (err: any) {
    db.exec('ROLLBACK;');
    console.error('[ExpensesService] Failed to record expense:', err);
    return { success: false, error: err?.message || 'فشل تسجيل المصروف في قاعدة البيانات' };
  }
}

/**
 * Returns KPI statistics for expenses
 */
export function getExpenseKpis(): ExpenseKpis {
  try {
    const db = getDatabase();

    const monthRow = db.prepare(`
      SELECT COALESCE(SUM(CAST(amount AS REAL)), 0) as total, COUNT(*) as count
      FROM expenses
      WHERE strftime('%Y-%m', expense_date) = strftime('%Y-%m', 'now', 'localtime')
    `).get() as any;

    const todayRow = db.prepare(`
      SELECT COALESCE(SUM(CAST(amount AS REAL)), 0) as total
      FROM expenses
      WHERE expense_date = date('now', 'localtime')
    `).get() as any;

    const topCatRow = db.prepare(`
      SELECT ec.name_ar, SUM(CAST(e.amount AS REAL)) as total
      FROM expenses e
      JOIN expense_categories ec ON ec.id = e.category_id
      WHERE strftime('%Y-%m', e.expense_date) = strftime('%Y-%m', 'now', 'localtime')
      GROUP BY ec.id
      ORDER BY total DESC
      LIMIT 1
    `).get() as any;

    return {
      totalMonth: parseFloat(monthRow?.total || '0'),
      totalToday: parseFloat(todayRow?.total || '0'),
      countMonth: monthRow?.count || 0,
      topCategoryName: topCatRow?.name_ar || '—',
      topCategoryAmount: parseFloat(topCatRow?.total || '0'),
    };
  } catch (err) {
    console.error('[ExpensesService] Failed to get expense KPIs:', err);
    return {
      totalMonth: 0,
      totalToday: 0,
      countMonth: 0,
    };
  }
}
