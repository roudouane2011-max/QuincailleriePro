/**
 * =========================================================================
 * QuincailleriePro — Cash & Treasury IPC Handlers (الصندوق والخزينة)
 * =========================================================================
 */
import { ipcMain } from 'electron';
import { getDatabase } from '../db/database';

export interface CashOverviewDto {
  activeSession: {
    id: number;
    registerId: number;
    registerName: string;
    cashierId: number;
    cashierName: string;
    openingBalance: number;
    openedAt: string;
    currentBalance: number;
    totalSalesCash: number;
    totalDebtPayments: number;
    totalExpensesCash: number;
    totalDeposits: number;
    totalWithdrawals: number;
    movementsCount: number;
  } | null;
  kpis: {
    cashDrawerBalance: number;
    todayCashIn: number;
    todayCashOut: number;
    todayNetFlow: number;
    treasurySafeTotal: number;
  };
}

export interface CashMovementDto {
  id: number;
  sessionId: number;
  movementType: string;
  amount: number;
  runningBalance: number;
  referenceType: string | null;
  referenceId: number | null;
  description: string;
  userId: number;
  userName: string;
  createdAt: string;
}

export interface CashSessionDto {
  id: number;
  registerId: number;
  registerName: string;
  cashierId: number;
  cashierName: string;
  openingBalance: number;
  expectedClosing: number | null;
  actualClosing: number | null;
  variance: number | null;
  varianceReason: string | null;
  status: 'OPEN' | 'CLOSED';
  openedAt: string;
  closedAt: string | null;
  notes: string | null;
}

export function registerCashIpc(): void {
  // 1. Get Cash & Treasury Overview (Active session, KPIs, net flows)
  ipcMain.handle('cash:get-overview', async (): Promise<CashOverviewDto> => {
    try {
      const db = getDatabase();

      const sessionRow = db.prepare(`
        SELECT cs.*, cr.name as register_name, COALESCE(u.display_name, u.username) as cashier_name
        FROM cash_sessions cs
        LEFT JOIN cash_registers cr ON cr.id = cs.register_id
        LEFT JOIN users u ON u.id = cs.cashier_id
        WHERE cs.status = 'OPEN'
        ORDER BY cs.id DESC
        LIMIT 1
      `).get() as any;

      let activeSession: CashOverviewDto['activeSession'] = null;
      let currentBal = 0;

      if (sessionRow) {
        const lastMov = db.prepare(`
          SELECT running_balance FROM cash_movements WHERE session_id = ? ORDER BY id DESC LIMIT 1
        `).get(sessionRow.id) as { running_balance: string } | undefined;

        currentBal = lastMov ? parseFloat(lastMov.running_balance || '0') : parseFloat(sessionRow.opening_balance || '0');

        const breakdown = db.prepare(`
          SELECT movement_type, COALESCE(SUM(CAST(amount AS REAL)), 0) as total, COUNT(*) as count
          FROM cash_movements
          WHERE session_id = ?
          GROUP BY movement_type
        `).all(sessionRow.id) as any[];

        let totalSales = 0;
        let totalDebt = 0;
        let totalExpenses = 0;
        let totalDeposits = 0;
        let totalWithdrawals = 0;
        let movCount = 0;

        for (const b of breakdown) {
          const t = parseFloat(b.total || '0');
          movCount += Number(b.count || 0);
          if (b.movement_type === 'SALE_CASH') totalSales += t;
          else if (b.movement_type === 'DEBT_PAYMENT') totalDebt += t;
          else if (b.movement_type === 'EXPENSE') totalExpenses += Math.abs(t);
          else if (b.movement_type === 'DEPOSIT') totalDeposits += t;
          else if (b.movement_type === 'WITHDRAWAL') totalWithdrawals += Math.abs(t);
        }

        activeSession = {
          id: sessionRow.id,
          registerId: sessionRow.register_id,
          registerName: sessionRow.register_name || 'الصندوق الرئيسي',
          cashierId: sessionRow.cashier_id,
          cashierName: sessionRow.cashier_name || 'الكاشير',
          openingBalance: parseFloat(sessionRow.opening_balance || '0'),
          openedAt: sessionRow.opened_at,
          currentBalance: currentBal,
          totalSalesCash: totalSales,
          totalDebtPayments: totalDebt,
          totalExpensesCash: totalExpenses,
          totalDeposits,
          totalWithdrawals,
          movementsCount: movCount,
        };
      }

      // Today's KPIs
      const todayInRow = db.prepare(`
        SELECT COALESCE(SUM(CAST(amount AS REAL)), 0) as s
        FROM cash_movements
        WHERE CAST(amount AS REAL) > 0 AND date(created_at) = date('now')
      `).get() as any;
      const todayIn = parseFloat(todayInRow?.s || '0');

      const todayOutRow = db.prepare(`
        SELECT COALESCE(SUM(ABS(CAST(amount AS REAL))), 0) as s
        FROM cash_movements
        WHERE CAST(amount AS REAL) < 0 AND date(created_at) = date('now')
      `).get() as any;
      const todayOut = parseFloat(todayOutRow?.s || '0');

      // Cumulative safe withdrawals
      const safeRow = db.prepare(`
        SELECT COALESCE(SUM(ABS(CAST(amount AS REAL))), 0) as s
        FROM cash_movements
        WHERE movement_type = 'WITHDRAWAL'
      `).get() as any;
      const treasurySafeTotal = parseFloat(safeRow?.s || '0');

      return {
        activeSession,
        kpis: {
          cashDrawerBalance: currentBal,
          todayCashIn: todayIn,
          todayCashOut: todayOut,
          todayNetFlow: todayIn - todayOut,
          treasurySafeTotal,
        },
      };
    } catch (err: any) {
      console.error('[cash-ipc] get-overview error:', err);
      return {
        activeSession: null,
        kpis: {
          cashDrawerBalance: 0,
          todayCashIn: 0,
          todayCashOut: 0,
          todayNetFlow: 0,
          treasurySafeTotal: 0,
        },
      };
    }
  });

  // 2. Get Cash Movements (Filtered by session, type, or query)
  ipcMain.handle(
    'cash:get-movements',
    async (
      _event,
      params?: { sessionId?: number; typeFilter?: string; limit?: number }
    ): Promise<CashMovementDto[]> => {
      try {
        const db = getDatabase();
        let sql = `
          SELECT cm.*, COALESCE(u.display_name, u.username) as user_name
          FROM cash_movements cm
          LEFT JOIN users u ON u.id = cm.user_id
          WHERE 1=1
        `;
        const args: any[] = [];

        if (params?.sessionId) {
          sql += ` AND cm.session_id = ?`;
          args.push(params.sessionId);
        }

        if (params?.typeFilter && params.typeFilter !== 'ALL') {
          sql += ` AND cm.movement_type = ?`;
          args.push(params.typeFilter);
        }

        sql += ` ORDER BY cm.id DESC LIMIT ?`;
        args.push(params?.limit || 200);

        const rows = db.prepare(sql).all(...args) as any[];

        return rows.map((r) => ({
          id: r.id,
          sessionId: r.session_id,
          movementType: r.movement_type,
          amount: parseFloat(r.amount || '0'),
          runningBalance: parseFloat(r.running_balance || '0'),
          referenceType: r.reference_type,
          referenceId: r.reference_id,
          description: r.description || '',
          userId: r.user_id,
          userName: r.user_name || 'المستخدم',
          createdAt: r.created_at,
        }));
      } catch (err: any) {
        console.error('[cash-ipc] get-movements error:', err);
        return [];
      }
    }
  );

  // 3. Get Cash Sessions List
  ipcMain.handle('cash:get-sessions', async (): Promise<CashSessionDto[]> => {
    try {
      const db = getDatabase();
      const rows = db.prepare(`
        SELECT cs.*, cr.name as register_name, COALESCE(u.display_name, u.username) as cashier_name
        FROM cash_sessions cs
        LEFT JOIN cash_registers cr ON cr.id = cs.register_id
        LEFT JOIN users u ON u.id = cs.cashier_id
        ORDER BY cs.id DESC
        LIMIT 100
      `).all() as any[];

      return rows.map((r) => ({
        id: r.id,
        registerId: r.register_id,
        registerName: r.register_name || 'الصندوق الرئيسي',
        cashierId: r.cashier_id,
        cashierName: r.cashier_name || 'كاشير',
        openingBalance: parseFloat(r.opening_balance || '0'),
        expectedClosing: r.expected_closing ? parseFloat(r.expected_closing) : null,
        actualClosing: r.actual_closing ? parseFloat(r.actual_closing) : null,
        variance: r.variance ? parseFloat(r.variance) : null,
        varianceReason: r.variance_reason || null,
        status: r.status,
        openedAt: r.opened_at,
        closedAt: r.closed_at || null,
        notes: r.notes || null,
      }));
    } catch (err: any) {
      console.error('[cash-ipc] get-sessions error:', err);
      return [];
    }
  });

  // 4. Record Cash Deposit (Manual cash in / petty cash injection)
  ipcMain.handle(
    'cash:record-deposit',
    async (
      _event,
      input: { amount: number; description: string; cashierId: number }
    ): Promise<{ success: boolean; newBalance?: number; error?: string }> => {
      const db = getDatabase();
      if (!input.amount || input.amount <= 0) {
        return { success: false, error: 'مبلغ الإيداع يجب أن يكون أكبر من الصفر' };
      }

      const session = db
        .prepare("SELECT id, opening_balance FROM cash_sessions WHERE status = 'OPEN' ORDER BY id DESC LIMIT 1")
        .get() as any;

      if (!session) {
        return { success: false, error: 'لا توجد جلسة صندوق مفتوحة حالياً لتسجيل الإيداع' };
      }

      db.exec('BEGIN TRANSACTION;');
      try {
        const lastMov = db
          .prepare('SELECT running_balance FROM cash_movements WHERE session_id = ? ORDER BY id DESC LIMIT 1')
          .get(session.id) as any;

        const currentBal = lastMov
          ? parseFloat(lastMov.running_balance || '0')
          : parseFloat(session.opening_balance || '0');
        const newBal = currentBal + input.amount;

        db.prepare(`
          INSERT INTO cash_movements (
            session_id, movement_type, amount, running_balance,
            reference_type, reference_id, description, user_id, created_at
          ) VALUES (?, 'DEPOSIT', ?, ?, 'MANUAL_DEPOSIT', NULL, ?, ?, datetime('now'))
        `).run(
          session.id,
          input.amount.toFixed(2),
          newBal.toFixed(2),
          input.description?.trim() || 'إيداع نقدي / تغذية رصيد الدرج',
          input.cashierId || 1
        );

        db.exec('COMMIT;');
        return { success: true, newBalance: newBal };
      } catch (err: any) {
        db.exec('ROLLBACK;');
        return { success: false, error: err.message };
      }
    }
  );

  // 5. Record Cash Withdrawal (Transfer to Safe / Versement Coffre-Fort)
  ipcMain.handle(
    'cash:record-withdrawal',
    async (
      _event,
      input: { amount: number; destination?: string; description: string; cashierId: number }
    ): Promise<{ success: boolean; newBalance?: number; error?: string }> => {
      const db = getDatabase();
      if (!input.amount || input.amount <= 0) {
        return { success: false, error: 'مبلغ السحب يجب أن يكون أكبر من الصفر' };
      }

      const session = db
        .prepare("SELECT id, opening_balance FROM cash_sessions WHERE status = 'OPEN' ORDER BY id DESC LIMIT 1")
        .get() as any;

      if (!session) {
        return { success: false, error: 'لا توجد جلسة صندوق مفتوحة حالياً لتسجيل السحب' };
      }

      db.exec('BEGIN TRANSACTION;');
      try {
        const lastMov = db
          .prepare('SELECT running_balance FROM cash_movements WHERE session_id = ? ORDER BY id DESC LIMIT 1')
          .get(session.id) as any;

        const currentBal = lastMov
          ? parseFloat(lastMov.running_balance || '0')
          : parseFloat(session.opening_balance || '0');

        if (input.amount > currentBal) {
          db.exec('ROLLBACK;');
          return {
            success: false,
            error: `الرصيد النقدي المتاح في الدرج (${currentBal.toFixed(2)} د.ج) لا يكفي لسحب بمبلغ ${input.amount.toFixed(2)} د.ج`,
          };
        }

        const newBal = currentBal - input.amount;
        const desc =
          input.description?.trim() ||
          `سحب نقدي وتحويل إلى: ${input.destination?.trim() || 'الخزينة المركزية'}`;

        db.prepare(`
          INSERT INTO cash_movements (
            session_id, movement_type, amount, running_balance,
            reference_type, reference_id, description, user_id, created_at
          ) VALUES (?, 'WITHDRAWAL', ?, ?, 'SAFE_TRANSFER', NULL, ?, ?, datetime('now'))
        `).run(
          session.id,
          (-input.amount).toFixed(2),
          newBal.toFixed(2),
          desc,
          input.cashierId || 1
        );

        db.exec('COMMIT;');
        return { success: true, newBalance: newBal };
      } catch (err: any) {
        db.exec('ROLLBACK;');
        return { success: false, error: err.message };
      }
    }
  );

  // 6. Open a New Cash Session
  ipcMain.handle(
    'cash:open-session',
    async (
      _event,
      input: { cashierId: number; openingFund: number; notes?: string }
    ): Promise<{ success: boolean; sessionId?: number; error?: string }> => {
      const db = getDatabase();
      const existing = db
        .prepare("SELECT id FROM cash_sessions WHERE status = 'OPEN' ORDER BY id DESC LIMIT 1")
        .get();

      if (existing) {
        return { success: false, error: 'توجد جلسة صندوق مفتوحة مسبقاً' };
      }

      db.exec('BEGIN TRANSACTION;');
      try {
        const openingFund = input.openingFund || 0;
        const res = db
          .prepare(`
            INSERT INTO cash_sessions (register_id, cashier_id, opening_balance, status, opened_at, notes)
            VALUES (1, ?, ?, 'OPEN', datetime('now'), ?)
          `)
          .run(input.cashierId || 1, openingFund.toFixed(2), input.notes?.trim() || 'افتتاح جلسة عمل');

        const sessionId = Number(res.lastInsertRowid);
        if (openingFund > 0) {
          db.prepare(`
            INSERT INTO cash_movements (
              session_id, movement_type, amount, running_balance,
              reference_type, reference_id, description, user_id, created_at
            ) VALUES (?, 'OPENING', ?, ?, 'OPENING', ?, 'رصيد افتتاحي (Fonds de caisse)', ?, datetime('now'))
          `).run(sessionId, openingFund.toFixed(2), openingFund.toFixed(2), sessionId, input.cashierId || 1);
        }

        db.exec('COMMIT;');
        return { success: true, sessionId };
      } catch (err: any) {
        db.exec('ROLLBACK;');
        return { success: false, error: err.message };
      }
    }
  );
}
