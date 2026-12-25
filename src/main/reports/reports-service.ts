/**
 * =========================================================================
 * QuincailleriePro — Reports, Z-Report, and Zakat Service
 * =========================================================================
 * 100% Offline-First (node:sqlite).
 * Parity with QuincailleriePro-2026 (CashDao / ReportService / SaleDao).
 * Append-Only SCF Accounting & Maliki Fiqh Zakat Assessment.
 */
import { getDatabase } from '../db/database';

export interface SupplierTvaAdjustmentInput {
  supplierId: number;
  receiptNumber: string;
  tvaAmount: number;
  notes?: string;
  cashierId: number;
}

export interface SupplierTvaAdjustmentResult {
  success: boolean;
  previousBalance?: number;
  adjustedAmount?: number;
  newBalance?: number;
  ledgerEntryId?: number;
  error?: string;
}

export interface CloseCashSessionInput {
  sessionId: number;
  actualClosing: number;
  varianceReason?: string;
  cashierId: number;
}

export interface CloseCashSessionResult {
  success: boolean;
  sessionId?: number;
  openingBalance?: number;
  totalSalesCash?: number;
  totalExpensesCash?: number;
  expectedClosing?: number;
  actualClosing?: number;
  variance?: number;
  varianceReason?: string;
  closedAt?: string;
  zReportHex?: string;
  error?: string;
}

export interface ZReportPayload {
  storeName: string;
  storeSubtitle: string;
  address: string;
  phone: string;
  rc: string;
  nif: string;
  sessionId: number;
  cashierName: string;
  openedAt: string;
  closedAt: string;
  openingBalance: number;
  salesCount: number;
  totalSalesCash: number;
  expensesCount: number;
  totalExpensesCash: number;
  expectedClosing: number;
  actualClosing: number;
  variance: number;
  varianceReason: string;
}

export interface ZakatReportPayload {
  inventoryCostValuation: number;
  availableCashLiquidity: number;
  customerGoodDebts: number;
  grossAssets: number;
  supplierDueDebts: number;
  netZakatBase: number;
  nisabGoldDzd: number;
  isEligibleForZakat: boolean;
  zakatRatePercent: number;
  zakatDueAmount: number;
  calculationDate: string;
}

export interface AccountingSummaryPayload {
  grossSalesRevenue: number;
  costOfGoodsSold: number;
  grossCommercialMargin: number;
  operatingExpenses: number;
  netOperatingProfit: number;
  customerDebtsBalance: number;
  supplierPayablesBalance: number;
  salesCount: number;
  averageTicket: number;
}

/**
 * 1. Supplier TVA Adjustment:
 * Corrects receipt payable from HT (71,500) to TTC (85,085) by adding the 19% TVA (13,585 DZD)
 * via an immutable append-only ADJUSTMENT record in supplier_ledger.
 */
export function performSupplierTvaAdjustment(input: SupplierTvaAdjustmentInput): SupplierTvaAdjustmentResult {
  const db = getDatabase();

  const supplier = db.prepare(`SELECT * FROM suppliers WHERE id = ?`).get(input.supplierId) as any;
  if (!supplier) {
    return { success: false, error: 'المورد المحدد غير موجود' };
  }

  // Idempotency check: don't double-apply the same adjustment
  const existingAdj = db.prepare(`
    SELECT id, running_balance FROM supplier_ledger 
    WHERE supplier_id = ? AND reference_number = ? AND entry_type = 'ADJUSTMENT'
  `).get(input.supplierId, input.receiptNumber) as any;
  if (existingAdj) {
    return {
      success: true,
      previousBalance: parseFloat(supplier.balance || '0'),
      adjustedAmount: Math.abs(input.tvaAmount),
      newBalance: parseFloat(supplier.balance || '0'),
      ledgerEntryId: existingAdj.id,
    };
  }

  const prevBalance = parseFloat(supplier.balance || '0');
  const tvaAmount = Math.abs(input.tvaAmount);
  const newBalance = prevBalance + tvaAmount;
  const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 19);

  db.exec('BEGIN IMMEDIATE;');
  try {
    // 1. Insert append-only ADJUSTMENT entry in supplier_ledger
    const insLedger = db.prepare(`
      INSERT INTO supplier_ledger (
        supplier_id, entry_type, amount, running_balance,
        reference_type, reference_number, notes, user_id, created_at
      )
      VALUES (?, 'ADJUSTMENT', ?, ?, 'PURCHASE_RECEIPT', ?, ?, ?, ?)
    `).run(
      input.supplierId,
      tvaAmount.toFixed(2),
      newBalance.toFixed(2),
      input.receiptNumber,
      input.notes || `تسوية محاسبية معتمدة: إضافة رسم القيمة المضافة TVA 19% المستحق (${tvaAmount.toLocaleString('fr-FR')} د.ج) لسند ${input.receiptNumber}`,
      input.cashierId || 1,
      nowStr
    );
    const ledgerEntryId = Number(insLedger.lastInsertRowid);

    // 2. Update supplier balance
    db.prepare(`
      UPDATE suppliers
      SET balance = ?,
          updated_at = ?
      WHERE id = ?
    `).run(newBalance.toFixed(2), nowStr, input.supplierId);

    // 3. Update purchase_receipts total_amount to TTC (85,085.00)
    db.prepare(`
      UPDATE purchase_receipts
      SET total_amount = (CAST(total_amount AS REAL) + ?),
          notes = notes || ' [تمت تسوية رسم TVA 19% بقيد الأستاذ #' || ? || ']'
      WHERE receipt_number = ?
    `).run(tvaAmount.toFixed(2), ledgerEntryId, input.receiptNumber);

    db.exec('COMMIT;');

    return {
      success: true,
      previousBalance: prevBalance,
      adjustedAmount: tvaAmount,
      newBalance: newBalance,
      ledgerEntryId,
    };
  } catch (err: any) {
    db.exec('ROLLBACK;');
    console.error('[ReportsService] TVA adjustment error:', err);
    return { success: false, error: err?.message || 'فشل تسجيل تسوية الـ TVA' };
  }
}

/**
 * 2. Close Cash Session & Z-Report generation
 */
export function closeCashSession(input: CloseCashSessionInput): CloseCashSessionResult {
  const db = getDatabase();

  const session = db.prepare(`
    SELECT * FROM cash_sessions WHERE id = ?
  `).get(input.sessionId) as any;

  if (!session) {
    return { success: false, error: 'جلسة الصندوق المحددة غير موجودة' };
  }
  if (session.status === 'CLOSED') {
    return { success: false, error: 'هذه الجلسة مقفلة مسبقاً' };
  }

  const openingBalance = parseFloat(session.opening_balance || '0');

  // Total cash sales in this session
  const salesRow = db.prepare(`
    SELECT COALESCE(SUM(CAST(amount AS REAL)), 0) as total, COUNT(*) as count
    FROM cash_movements
    WHERE session_id = ? AND movement_type = 'SALE_CASH'
  `).get(session.id) as any;
  const totalSalesCash = parseFloat(salesRow?.total || '0');

  // Total cash expenses in this session
  const expensesRow = db.prepare(`
    SELECT COALESCE(SUM(CAST(ABS(CAST(amount AS REAL)) AS REAL)), 0) as total, COUNT(*) as count
    FROM cash_movements
    WHERE session_id = ? AND movement_type = 'EXPENSE'
  `).get(session.id) as any;
  const totalExpensesCash = parseFloat(expensesRow?.total || '0');

  // Expected Closing Balance
  const expectedClosing = openingBalance + totalSalesCash - totalExpensesCash;
  const actualClosing = input.actualClosing;
  const variance = actualClosing - expectedClosing; // Can be 0, negative (deficit), or positive (surplus)
  const varianceReason = input.varianceReason || (variance === 0 ? 'تطابق تام' : 'فارق فكة وكسور نقدية أثناء العمل');
  const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 19);

  db.exec('BEGIN IMMEDIATE;');
  try {
    // Update cash_sessions to CLOSED
    db.prepare(`
      UPDATE cash_sessions
      SET expected_closing = ?,
          actual_closing = ?,
          variance = ?,
          variance_reason = ?,
          status = 'CLOSED',
          closed_at = ?
      WHERE id = ?
    `).run(
      expectedClosing.toFixed(2),
      actualClosing.toFixed(2),
      variance.toFixed(2),
      varianceReason,
      nowStr,
      session.id
    );

    // If variance exists, record an adjustment entry in cash_movements
    if (Math.abs(variance) > 0.001) {
      db.prepare(`
        INSERT INTO cash_movements (
          session_id, movement_type, amount, running_balance,
          reference_type, reference_id, description, user_id, created_at
        )
        VALUES (?, 'ADJUSTMENT', ?, ?, 'Z_REPORT', ?, ?, ?, ?)
      `).run(
        session.id,
        variance.toFixed(2),
        actualClosing.toFixed(2),
        session.id,
        `تسوية فارق إغلاق الصندوق (Z-Report): ${varianceReason}`,
        input.cashierId || 1,
        nowStr
      );
    }

    db.exec('COMMIT;');

    // Build Z-Report Payload
    const zPayload: ZReportPayload = {
      storeName: 'QUINCAILLERIE PRO',
      storeSubtitle: 'مخزن النور للخردوات ومواد البناء',
      address: 'شارع فلسطين، غرداية / وادي ميزاب - الجزائر',
      phone: '029.88.12.34 / 0550.12.34.56',
      rc: '16/00-0987654B26',
      nif: '002616010987654',
      sessionId: session.id,
      cashierName: 'المدير العام',
      openedAt: session.opened_at,
      closedAt: nowStr,
      openingBalance,
      salesCount: salesRow?.count || 0,
      totalSalesCash,
      expensesCount: expensesRow?.count || 0,
      totalExpensesCash,
      expectedClosing,
      actualClosing,
      variance,
      varianceReason,
    };

    const zReportHex = generateEscposZReport(zPayload);

    return {
      success: true,
      sessionId: session.id,
      openingBalance,
      totalSalesCash,
      totalExpensesCash,
      expectedClosing,
      actualClosing,
      variance,
      varianceReason,
      closedAt: nowStr,
      zReportHex,
    };
  } catch (err: any) {
    db.exec('ROLLBACK;');
    console.error('[ReportsService] Close session error:', err);
    return { success: false, error: err?.message || 'فشل إغلاق جلسة الصندوق' };
  }
}

/**
 * 3. Returns Zakat Report based on live database
 */
export function getZakatReport(): ZakatReportPayload {
  const db = getDatabase();

  // 1. Inventory valuation at Weighted Average Cost (CUMP)
  const stockRow = db.prepare(`
    SELECT COALESCE(SUM(CAST(quantity AS REAL) * CAST(avg_cost AS REAL)), 0) as total_cost
    FROM stock
    WHERE CAST(quantity AS REAL) > 0
  `).get() as any;
  const inventoryCostValuation = parseFloat(stockRow?.total_cost || '0');

  // 2. Available Cash (from active session or latest movement)
  const cashRow = db.prepare(`
    SELECT running_balance FROM cash_movements ORDER BY id DESC LIMIT 1
  `).get() as any;
  const availableCashLiquidity = parseFloat(cashRow?.running_balance || '0');

  // 3. Customer Good Receivables (Good debts)
  const custRow = db.prepare(`
    SELECT COALESCE(SUM(CAST(balance AS REAL)), 0) as total
    FROM customers
    WHERE CAST(balance AS REAL) > 0
  `).get() as any;
  const customerGoodDebts = parseFloat(custRow?.total || '0');

  // 4. Gross Assets (العروض النامية والحاضرة)
  const grossAssets = inventoryCostValuation + availableCashLiquidity + customerGoodDebts;

  // 5. Supplier Due Debts (ديون الموردين الحالّة الواجبة الخصم)
  const suppRow = db.prepare(`
    SELECT COALESCE(SUM(CAST(balance AS REAL)), 0) as total
    FROM suppliers
    WHERE CAST(balance AS REAL) > 0
  `).get() as any;
  const supplierDueDebts = parseFloat(suppRow?.total || '0');

  // 6. Net Zakat Base (وعاء الزكاة الصافي)
  const netZakatBase = Math.max(0, grossAssets - supplierDueDebts);

  // Algerian National Gold Nisab for 2026 (~85g of 18k/24k gold = 1,000,000 DZD reference)
  const nisabGoldDzd = 1000000.0;
  const isEligibleForZakat = netZakatBase >= nisabGoldDzd;
  const zakatRatePercent = 2.5; // 2.5% = 1/40
  const zakatDueAmount = isEligibleForZakat ? (netZakatBase * 0.025) : 0;

  return {
    inventoryCostValuation,
    availableCashLiquidity,
    customerGoodDebts,
    grossAssets,
    supplierDueDebts,
    netZakatBase,
    nisabGoldDzd,
    isEligibleForZakat,
    zakatRatePercent,
    zakatDueAmount,
    calculationDate: new Date().toISOString().substring(0, 10),
  };
}

/**
 * 4. General Accounting & Income Summary (Compte de Résultat)
 */
export function getAccountingSummary(): AccountingSummaryPayload {
  const db = getDatabase();

  // Gross sales and estimated cost
  const salesRow = db.prepare(`
    SELECT 
      COALESCE(SUM(CAST(total_amount AS REAL)), 0) as gross_sales,
      COUNT(*) as count
    FROM sales
    WHERE status IN ('PAID', 'CONFIRMED')
  `).get() as any;
  const grossSalesRevenue = parseFloat(salesRow?.gross_sales || '0');
  const salesCount = salesRow?.count || 0;

  // Cost of goods sold (COGS) from sale_lines
  const cogsRow = db.prepare(`
    SELECT COALESCE(SUM(CAST(quantity AS REAL) * CAST(cost_price AS REAL)), 0) as total_cogs
    FROM sale_lines
  `).get() as any;
  const costOfGoodsSold = parseFloat(cogsRow?.total_cogs || '0');

  // Gross margin
  const grossCommercialMargin = grossSalesRevenue - costOfGoodsSold;

  // Operating Expenses
  const expRow = db.prepare(`
    SELECT COALESCE(SUM(CAST(amount AS REAL)), 0) as total_expenses
    FROM expenses
  `).get() as any;
  const operatingExpenses = parseFloat(expRow?.total_expenses || '0');

  // Net Profit
  const netOperatingProfit = grossCommercialMargin - operatingExpenses;

  // Debts
  const custRow = db.prepare(`
    SELECT COALESCE(SUM(CAST(balance AS REAL)), 0) as total
    FROM customers WHERE CAST(balance AS REAL) > 0
  `).get() as any;
  const customerDebtsBalance = parseFloat(custRow?.total || '0');

  const suppRow = db.prepare(`
    SELECT COALESCE(SUM(CAST(balance AS REAL)), 0) as total
    FROM suppliers WHERE CAST(balance AS REAL) > 0
  `).get() as any;
  const supplierPayablesBalance = parseFloat(suppRow?.total || '0');

  const averageTicket = salesCount > 0 ? (grossSalesRevenue / salesCount) : 0;

  return {
    grossSalesRevenue,
    costOfGoodsSold,
    grossCommercialMargin,
    operatingExpenses,
    netOperatingProfit,
    customerDebtsBalance,
    supplierPayablesBalance,
    salesCount,
    averageTicket,
  };
}

/**
 * 5. Generates 80mm ESC/POS Binary hex string for Z-Report
 */
function generateEscposZReport(p: ZReportPayload): string {
  const bytes: number[] = [];
  const pushStr = (str: string) => {
    for (let i = 0; i < str.length; i++) {
      bytes.push(str.charCodeAt(i) & 0xff);
    }
  };

  // ESC @: Initialize
  bytes.push(0x1b, 0x40);

  // Center align
  bytes.push(0x1b, 0x61, 0x01);
  pushStr(`${p.storeName}\n`);
  pushStr(`${p.storeSubtitle}\n`);
  pushStr(`------------------------------------------------\n`);
  pushStr(`*** RAPPORT DE CLOTURE Z / تقرير الإغلاق Z ***\n`);
  pushStr(`SESSION N°: #${p.sessionId}\n`);
  pushStr(`DATE CLOTURE: ${p.closedAt}\n`);
  pushStr(`CAISSIER: ${p.cashierName}\n`);
  pushStr(`------------------------------------------------\n`);

  // Left align
  bytes.push(0x1b, 0x61, 0x00);
  pushStr(`Ouverture / رصيد الافتتاح:        ${p.openingBalance.toFixed(2)} DZD\n`);
  pushStr(`Ventes Especes / مبيعات نقدية (${p.salesCount}): +${p.totalSalesCash.toFixed(2)} DZD\n`);
  pushStr(`Depenses / مصاريف تشغيل (${p.expensesCount}):   -${p.totalExpensesCash.toFixed(2)} DZD\n`);
  pushStr(`------------------------------------------------\n`);
  pushStr(`THEORIQUE ATTENDU / المتوقع بالصندوق: ${p.expectedClosing.toFixed(2)} DZD\n`);
  pushStr(`COMPTE REEL / المبلغ المعدود فعلياً:   ${p.actualClosing.toFixed(2)} DZD\n`);
  pushStr(`ECART / الفارق:                       ${p.variance.toFixed(2)} DZD\n`);
  pushStr(`MOTIF / سبب الفارق: ${p.varianceReason}\n`);
  pushStr(`================================================\n`);

  // Center align footer
  bytes.push(0x1b, 0x61, 0x01);
  pushStr(`CLOTURE DEFINITIVE VALIDEE PAR LE CAISSIER\n`);
  pushStr(`QUINCAILLERIE PRO DESKTOP (ELECTRON 2026)\n\n\n`);

  // GS V 66 0: Cut Paper
  bytes.push(0x1d, 0x56, 0x42, 0x00);

  return Buffer.from(bytes).toString('hex');
}
