/**
 * =========================================================================
 * Customer Service & SCF Ledger Engine
 * =========================================================================
 * 100% Offline-First SQLite Ledger Architecture.
 * Strictly adheres to SCF double-entry immutability (No direct balance edits).
 */
import { getDatabase } from '../db/database';

export interface CustomerDto {
  id: number;
  name: string;
  phone: string;
  address: string;
  rc: string;
  nif: string;
  creditLimit: number;
  balance: number;
  totalPurchases: number;
  totalPayments: number;
  isActive: boolean;
  notes: string;
  createdAt: string;
}

export interface CustomerLedgerEntryDto {
  id: number;
  customerId: number;
  entryType: 'SALE' | 'PAYMENT' | 'CREDIT_NOTE' | 'ADJUSTMENT';
  amount: number;
  runningBalance: number;
  referenceType: string;
  referenceId?: number;
  referenceNumber: string;
  notes: string;
  cashierName: string;
  createdAt: string;
}

export interface SettleDebtInput {
  customerId: number;
  amount: number;
  paymentMethod: 'CASH' | 'CIB' | 'CHECK';
  notes?: string;
  cashierId: number;
}

export interface SettleDebtResult {
  success: boolean;
  receiptNumber?: string;
  customerId?: number;
  customerName?: string;
  previousBalance?: number;
  amountPaid?: number;
  newBalance?: number;
  error?: string;
}

export interface VoucherReceiptData {
  voucherNumber: string;
  dateTime: string;
  storeNameAr: string;
  storeNameFr: string;
  phone: string;
  rc: string;
  nif: string;
  customerName: string;
  customerPhone: string;
  previousBalance: number;
  amountPaid: number;
  newBalance: number;
  paymentMethod: string;
  cashierName: string;
  notes: string;
}

export function getAllCustomers(searchQuery: string = ''): CustomerDto[] {
  const db = getDatabase();
  const trimmed = searchQuery.trim();

  let sql = `
    SELECT * FROM customers 
    WHERE is_active = 1
  `;
  const params: any[] = [];

  if (trimmed) {
    sql += ` AND (name LIKE ? OR phone LIKE ? OR rc LIKE ?)`;
    params.push(`%${trimmed}%`, `%${trimmed}%`, `%${trimmed}%`);
  }

  sql += ` ORDER BY id ASC`;

  const rows = db.prepare(sql).all(...params) as any[];

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    phone: r.phone || '',
    address: r.address || '',
    rc: r.rc || '',
    nif: r.nif || '',
    creditLimit: parseFloat(r.credit_limit || '0'),
    balance: parseFloat(r.balance || '0'),
    totalPurchases: parseFloat(r.total_purchases || '0'),
    totalPayments: parseFloat(r.total_payments || '0'),
    isActive: r.is_active === 1,
    notes: r.notes || '',
    createdAt: r.created_at
  }));
}

export function getCustomerLedger(customerId: number): CustomerLedgerEntryDto[] {
  const db = getDatabase();
  const rows = db.prepare(`
    SELECT cl.*, COALESCE(u.display_name, 'المدير العام') as cashier_name
    FROM customer_ledger cl
    LEFT JOIN users u ON u.id = cl.user_id
    WHERE cl.customer_id = ?
    ORDER BY cl.id DESC
  `).all(customerId) as any[];

  return rows.map((r) => ({
    id: r.id,
    customerId: r.customer_id,
    entryType: r.entry_type,
    amount: parseFloat(r.amount || '0'),
    runningBalance: parseFloat(r.running_balance || '0'),
    referenceType: r.reference_type || '',
    referenceId: r.reference_id,
    referenceNumber: r.reference_number || '',
    notes: r.notes || '',
    cashierName: r.cashier_name,
    createdAt: r.created_at
  }));
}

export function saveCustomer(c: Partial<CustomerDto>): { success: boolean; id?: number; error?: string } {
  const db = getDatabase();

  if (!c.name || !c.name.trim()) {
    return { success: false, error: 'يرجى إدخال اسم الزبون.' };
  }

  try {
    if (c.id && c.id > 0) {
      // Update profile info only — NEVER allow updating balance directly!
      db.prepare(`
        UPDATE customers 
        SET name = ?, phone = ?, address = ?, rc = ?, nif = ?, 
            credit_limit = ?, notes = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(
        c.name.trim(),
        c.phone || '',
        c.address || '',
        c.rc || '',
        c.nif || '',
        (c.creditLimit || 0).toFixed(2),
        c.notes || '',
        c.id
      );
      return { success: true, id: c.id };
    } else {
      // Insert new customer
      const res = db.prepare(`
        INSERT INTO customers (
          name, phone, address, rc, nif, credit_limit, balance, is_active, notes
        ) VALUES (?, ?, ?, ?, ?, ?, '0', 1, ?)
      `).run(
        c.name.trim(),
        c.phone || '',
        c.address || '',
        c.rc || '',
        c.nif || '',
        (c.creditLimit || 0).toFixed(2),
        c.notes || ''
      );
      return { success: true, id: Number(res.lastInsertRowid) };
    }
  } catch (err: any) {
    return { success: false, error: err?.message || 'فشل حفظ بيانات الزبون' };
  }
}

/**
 * Executes atomic debt settlement with full SCF audit trail:
 * 1. Generates sequential receipt voucher number (REC-2026-XXXX)
 * 2. Updates customer balance and total_payments
 * 3. Records entry in customer_ledger
 * 4. Records cash movement in cash_movements (if CASH)
 */
export function settleCustomerDebt(input: SettleDebtInput): SettleDebtResult {
  const db = getDatabase();

  if (input.amount <= 0) {
    return { success: false, error: 'يجب أن يكون المبلغ المسدد أكبر من الصفر.' };
  }

  const customer = db.prepare(`SELECT * FROM customers WHERE id = ? AND is_active = 1`).get(input.customerId) as any;
  if (!customer) {
    return { success: false, error: 'الزبون غير موجود أو حسابه غير نشط.' };
  }

  const prevBalance = parseFloat(customer.balance || '0');
  if (prevBalance <= 0) {
    return { success: false, error: 'هذا الزبون لا توجد عليه أي ديون مستحقة للدفع.' };
  }

  const newBalance = Math.max(0, prevBalance - input.amount);
  const currentYear = new Date().getFullYear();
  const prefix = 'REC';

  try {
    db.exec('BEGIN TRANSACTION;');

    // 1. Generate sequential receipt voucher number
    const seqRow = db.prepare(`
      SELECT last_number FROM invoice_sequences WHERE prefix = ? AND year = ?
    `).get(prefix, currentYear) as { last_number: number } | undefined;

    const nextNumber = (seqRow ? seqRow.last_number : 0) + 1;

    db.prepare(`
      INSERT INTO invoice_sequences (prefix, last_number, year)
      VALUES (?, ?, ?)
      ON CONFLICT(prefix) DO UPDATE SET last_number = ?, year = ?
    `).run(prefix, nextNumber, currentYear, nextNumber, currentYear);

    const receiptNumber = `${prefix}-${currentYear}-${String(nextNumber).padStart(4, '0')}`;

    // 2. Update customer balance and total_payments
    db.prepare(`
      UPDATE customers 
      SET balance = ?, 
          total_payments = CAST(CAST(total_payments AS REAL) + ? AS TEXT),
          updated_at = datetime('now')
      WHERE id = ?
    `).run(newBalance.toFixed(2), input.amount.toFixed(2), input.customerId);

    // 3. Insert into customer_ledger (Negative amount = credit / debt reduction)
    db.prepare(`
      INSERT INTO customer_ledger (
        customer_id, entry_type, amount, running_balance,
        reference_type, reference_id, reference_number, notes, user_id
      ) VALUES (?, 'PAYMENT', ?, ?, 'RECEIPT', ?, ?, ?, ?)
    `).run(
      input.customerId,
      `-${input.amount.toFixed(2)}`,
      newBalance.toFixed(2),
      nextNumber,
      receiptNumber,
      input.notes || `تسديد دين نقداً — سند قبض رقم ${receiptNumber}`,
      input.cashierId || 1
    );

    // 4. Record Cash Movement if CASH
    if (input.paymentMethod === 'CASH') {
      const activeSession = db.prepare(`
        SELECT id, opening_balance FROM cash_sessions WHERE status = 'OPEN' ORDER BY id DESC LIMIT 1
      `).get() as { id: number; opening_balance: string } | undefined;

      if (activeSession) {
        const lastMov = db.prepare(`
          SELECT running_balance FROM cash_movements WHERE session_id = ? ORDER BY id DESC LIMIT 1
        `).get(activeSession.id) as { running_balance: string } | undefined;

        const currentBal = lastMov ? parseFloat(lastMov.running_balance) : parseFloat(activeSession.opening_balance || '0');
        const updatedBal = currentBal + input.amount;

        db.prepare(`
          INSERT INTO cash_movements (
            session_id, movement_type, amount, running_balance,
            reference_type, reference_id, description, user_id
          ) VALUES (?, 'DEBT_PAYMENT', ?, ?, 'RECEIPT', ?, ?, ?)
        `).run(
          activeSession.id,
          input.amount.toFixed(2),
          updatedBal.toFixed(2),
          nextNumber,
          `سند قبض رقم ${receiptNumber} — تسديد دين الزبون: ${customer.name}`,
          input.cashierId || 1
        );
      }
    }

    db.exec('COMMIT;');

    return {
      success: true,
      receiptNumber,
      customerId: input.customerId,
      customerName: customer.name,
      previousBalance: prevBalance,
      amountPaid: input.amount,
      newBalance
    };
  } catch (err: any) {
    db.exec('ROLLBACK;');
    console.error('[CustomerService] Settle debt failed:', err);
    return { success: false, error: err?.message || 'فشل تسجيل عملية تسديد الدين' };
  }
}

/**
 * Builds 80mm ESC/POS Voucher Data for printing
 */
export function buildVoucherData(receiptNumber: string): { data: VoucherReceiptData; rawHex: string } | null {
  const db = getDatabase();

  const ledger = db.prepare(`
    SELECT cl.*, c.name as customer_name, c.phone as customer_phone, u.display_name as cashier_name
    FROM customer_ledger cl
    JOIN customers c ON c.id = cl.customer_id
    LEFT JOIN users u ON u.id = cl.user_id
    WHERE cl.reference_number = ?
    LIMIT 1
  `).get(receiptNumber) as any;

  if (!ledger) return null;

  const profile = db.prepare(`SELECT * FROM business_profile WHERE id = 1`).get() as any;

  const amountPaid = Math.abs(parseFloat(ledger.amount || '0'));
  const newBal = parseFloat(ledger.running_balance || '0');
  const prevBal = newBal + amountPaid;

  const voucherData: VoucherReceiptData = {
    voucherNumber: receiptNumber,
    dateTime: ledger.created_at || new Date().toISOString().replace('T', ' ').substring(0, 19),
    storeNameAr: profile?.name_ar || 'مخزن النور للخردوات ومواد البناء',
    storeNameFr: profile?.name_fr || 'Quincaillerie Pro',
    phone: profile?.phone || '0550 00 00 00',
    rc: profile?.rc || '16/00-1234567B20',
    nif: profile?.nif || '002016012345678',
    customerName: ledger.customer_name,
    customerPhone: ledger.customer_phone || '',
    previousBalance: prevBal,
    amountPaid,
    newBalance: newBal,
    paymentMethod: 'نقداً عند الصندوق (Espèces)',
    cashierName: ledger.cashier_name || 'المدير العام',
    notes: ledger.notes || 'تسديد دين وحساب جاري'
  };

  // Generate binary ESC/POS
  const chunks: Buffer[] = [];
  chunks.push(Buffer.from([0x1B, 0x40])); // Init
  chunks.push(Buffer.from([0x1B, 0x61, 0x01])); // Center
  chunks.push(Buffer.from([0x1B, 0x45, 0x01])); // Bold
  chunks.push(Buffer.from(`${voucherData.storeNameAr}\n`, 'utf-8'));
  chunks.push(Buffer.from([0x1B, 0x45, 0x00]));
  chunks.push(Buffer.from(`سند قبض وتحصيل ديون — REÇU DE CAISSE\n`, 'utf-8'));
  chunks.push(Buffer.from(`------------------------------------------------\n`, 'ascii'));

  chunks.push(Buffer.from([0x1B, 0x61, 0x00])); // Left
  chunks.push(Buffer.from(`سند رقم: ${voucherData.voucherNumber}\n`, 'utf-8'));
  chunks.push(Buffer.from(`التاريخ: ${voucherData.dateTime}\n`, 'utf-8'));
  chunks.push(Buffer.from(`الزبون: ${voucherData.customerName}\n`, 'utf-8'));
  chunks.push(Buffer.from(`أمين الصندوق: ${voucherData.cashierName}\n`, 'utf-8'));
  chunks.push(Buffer.from(`------------------------------------------------\n`, 'ascii'));

  chunks.push(Buffer.from(`الدين السابق المستحق: ${voucherData.previousBalance.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} د.ج\n`, 'utf-8'));
  chunks.push(Buffer.from([0x1B, 0x45, 0x01])); // Bold
  chunks.push(Buffer.from(`المبلغ المسدد نقداً: ${voucherData.amountPaid.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} د.ج\n`, 'utf-8'));
  chunks.push(Buffer.from([0x1B, 0x45, 0x00]));
  chunks.push(Buffer.from(`الدين المتبقي الحالي: ${voucherData.newBalance.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} د.ج\n`, 'utf-8'));
  chunks.push(Buffer.from(`================================================\n`, 'ascii'));

  chunks.push(Buffer.from([0x1B, 0x61, 0x01])); // Center
  chunks.push(Buffer.from(`توقيع المستلم / الكاشير:\n\n\n`, 'utf-8'));
  chunks.push(Buffer.from(`تم تسجيل السند في حساب الزبون بنظام SCF غير القابل للتعديل\n`, 'utf-8'));
  chunks.push(Buffer.from([0x1D, 0x56, 0x42, 0x00])); // Cut

  return {
    data: voucherData,
    rawHex: Buffer.concat(chunks).toString('hex')
  };
}

export function checkCustomerDeleteEligibility(customerId: number) {
  const db = getDatabase();
  const salesCount = (db.prepare('SELECT COUNT(*) as c FROM sales WHERE customer_id = ?').get(customerId) as any)?.c || 0;
  const ledgerCount = (db.prepare('SELECT COUNT(*) as c FROM customer_ledger WHERE customer_id = ?').get(customerId) as any)?.c || 0;
  const cust = db.prepare('SELECT balance FROM customers WHERE id = ?').get(customerId) as any;
  const balance = cust ? parseFloat(cust.balance || '0') : 0;

  const hasTraces = salesCount > 0 || ledgerCount > 0 || Math.abs(balance) > 0.001;
  if (!hasTraces) {
    return {
      canHardDelete: true,
      traces: { salesCount, ledgerCount, balance }
    };
  } else {
    return {
      canHardDelete: false,
      traces: { salesCount, ledgerCount, balance },
      reason: `الزبون مسجل في القيود المحاسبية (${salesCount} فواتير بيع، ${ledgerCount} قيد أستاذ، رصيد ذمة: ${balance.toLocaleString('fr-FR')} د.ج). الحذف النهائي ممنوع للحفاظ على قيود التسوية SCF.`
    };
  }
}

export function deleteOrArchiveCustomer(customerId: number, forceArchive: boolean = false) {
  const db = getDatabase();
  const check = checkCustomerDeleteEligibility(customerId);

  if (check.canHardDelete && !forceArchive) {
    db.prepare('DELETE FROM customers WHERE id = ?').run(customerId);
    return {
      success: true,
      canHardDelete: true,
      actionTaken: 'HARD_DELETED'
    };
  } else {
    db.prepare('UPDATE customers SET is_active = 0, updated_at = datetime(\'now\') WHERE id = ?').run(customerId);
    return {
      success: true,
      canHardDelete: false,
      actionTaken: 'ARCHIVED',
      reason: check.reason
    };
  }
}
