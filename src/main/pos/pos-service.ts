/**
 * =========================================================================
 * POS Service (Point of Sale Engine — Parity with PosController & SaleDao)
 * =========================================================================
 * 100% Offline-First SQLite Transaction Engine
 * Enforces atomic SCF immutability, stock movement logs, and customer ledger.
 */
import { getDatabase } from '../db/database';

export interface PosProduct {
  id: number;
  nameAr: string;
  nameFr: string;
  internalRef: string;
  categoryId: number;
  sellingPrice: number;
  purchasePrice: number;
  minStock: number;
  unitSymbol: string;
  barcode: string;
  currentStock: number;
  isLowStock: boolean;
  isOutOfStock: boolean;
}

export interface PosCategory {
  id: number;
  nameAr: string;
  nameFr: string;
  icon: string | null;
}

export interface PosCustomer {
  id: number;
  name: string;
  phone: string;
  balance: number;
  creditLimit: number;
}

export interface SaleLineInput {
  productId: number;
  productName: string;
  barcode: string;
  unitId?: number;
  unitSymbol: string;
  quantity: number;
  unitPrice: number;
  costPrice: number;
  discountAmount?: number;
  lineTotal: number;
}

export interface ExecuteSaleInput {
  customerId: number;
  customerName: string;
  cashierId: number;
  paymentMethod: 'CASH' | 'CIB' | 'CREDIT';
  amountReceived: number;
  notes?: string;
  lines: SaleLineInput[];
}

export interface ExecuteSaleResult {
  success: boolean;
  invoiceNumber?: string;
  totalAmount?: number;
  amountPaid?: number;
  changeDue?: number;
  saleId?: number;
  error?: string;
}

export function getPosCategories(): PosCategory[] {
  const db = getDatabase();
  const rows = db.prepare(`
    SELECT id, name_ar, name_fr, icon 
    FROM categories 
    WHERE is_active = 1 
    ORDER BY sort_order ASC, id ASC
  `).all() as Array<{ id: number; name_ar: string; name_fr: string; icon: string | null }>;

  return rows.map((r) => ({
    id: r.id,
    nameAr: r.name_ar,
    nameFr: r.name_fr,
    icon: r.icon
  }));
}

export function getPosCustomers(): PosCustomer[] {
  const db = getDatabase();
  const rows = db.prepare(`
    SELECT id, name, phone, balance, credit_limit 
    FROM customers 
    WHERE is_active = 1 
    ORDER BY id ASC
  `).all() as Array<{ id: number; name: string; phone: string; balance: string; credit_limit: string }>;

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    phone: r.phone || '',
    balance: parseFloat(r.balance || '0'),
    creditLimit: parseFloat(r.credit_limit || '0')
  }));
}

export function searchPosProducts(query: string = '', categoryId?: number | null): PosProduct[] {
  const db = getDatabase();
  const trimmed = query.trim();

  let sql = `
    SELECT 
      p.id, 
      p.name_ar, 
      p.name_fr, 
      p.internal_ref, 
      p.category_id, 
      p.purchase_price, 
      p.selling_price, 
      p.min_stock,
      COALESCE(u.symbol, 'قطعة') as unit_symbol,
      COALESCE(b.barcode, '') as barcode,
      COALESCE(s.quantity, '0') as current_stock
    FROM products p
    LEFT JOIN units u ON u.id = p.base_unit_id
    LEFT JOIN product_barcodes b ON b.product_id = p.id AND b.is_primary = 1
    LEFT JOIN stock s ON s.product_id = p.id AND s.warehouse_id = 1
    WHERE p.is_active = 1
  `;

  const params: any[] = [];

  if (categoryId) {
    sql += ` AND p.category_id = ?`;
    params.push(categoryId);
  }

  if (trimmed) {
    sql += ` AND (
      b.barcode = ? 
      OR p.internal_ref LIKE ?
      OR p.name_ar LIKE ? 
      OR p.name_fr LIKE ?
    )`;
    params.push(trimmed, `%${trimmed}%`, `%${trimmed}%`, `%${trimmed}%`);
  }

  sql += ` ORDER BY p.id ASC LIMIT 100`;

  const rows = db.prepare(sql).all(...params) as Array<{
    id: number;
    name_ar: string;
    name_fr: string;
    internal_ref: string;
    category_id: number;
    purchase_price: string;
    selling_price: string;
    min_stock: string;
    unit_symbol: string;
    barcode: string;
    current_stock: string;
  }>;

  return rows.map((r) => {
    const stockQty = parseFloat(r.current_stock || '0');
    const minStk = parseFloat(r.min_stock || '0');
    return {
      id: r.id,
      nameAr: r.name_ar,
      nameFr: r.name_fr || '',
      internalRef: r.internal_ref || `REF-${r.id}`,
      categoryId: r.category_id,
      sellingPrice: parseFloat(r.selling_price || '0'),
      purchasePrice: parseFloat(r.purchase_price || '0'),
      minStock: minStk,
      unitSymbol: r.unit_symbol,
      barcode: r.barcode,
      currentStock: stockQty,
      isLowStock: minStk > 0 && stockQty <= minStk && stockQty > 0,
      isOutOfStock: stockQty <= 0
    };
  });
}

export function lookupProductByBarcode(barcode: string): PosProduct | null {
  const products = searchPosProducts(barcode);
  return products.length > 0 ? products[0] : null;
}

export function executeSaleTransaction(input: ExecuteSaleInput): ExecuteSaleResult {
  const db = getDatabase();

  if (!input.lines || input.lines.length === 0) {
    return { success: false, error: 'سلة المبيعات فارغة!' };
  }

  // Calculate totals
  let subtotal = 0;
  for (const line of input.lines) {
    subtotal += line.lineTotal;
  }
  const totalAmount = subtotal;

  let amountPaid = 0;
  let amountDue = 0;
  let changeDue = 0;

  if (input.paymentMethod === 'CASH') {
    amountPaid = totalAmount;
    changeDue = Math.max(0, input.amountReceived - totalAmount);
  } else if (input.paymentMethod === 'CIB') {
    amountPaid = totalAmount;
    changeDue = 0;
  } else if (input.paymentMethod === 'CREDIT') {
    amountPaid = 0;
    amountDue = totalAmount;
    changeDue = 0;
  }

  const currentYear = new Date().getFullYear();
  const prefix = 'FAC';

  // Atomic SQLite transaction
  try {
    db.exec('BEGIN TRANSACTION;');

    // 1. Generate sequential invoice number
    const seqRow = db.prepare(`
      SELECT last_number FROM invoice_sequences WHERE prefix = ? AND year = ?
    `).get(prefix, currentYear) as { last_number: number } | undefined;

    const nextNumber = (seqRow ? seqRow.last_number : 0) + 1;

    db.prepare(`
      INSERT INTO invoice_sequences (prefix, last_number, year)
      VALUES (?, ?, ?)
      ON CONFLICT(prefix) DO UPDATE SET last_number = ?, year = ?
    `).run(prefix, nextNumber, currentYear, nextNumber, currentYear);

    const invoiceNumber = `${prefix}-${currentYear}-${String(nextNumber).padStart(4, '0')}`;

    // 2. Insert Sale Header
    const status = amountDue === 0 ? 'PAID' : (amountPaid > 0 ? 'PARTIAL' : 'CONFIRMED');
    const saleInsert = db.prepare(`
      INSERT INTO sales (
        invoice_number, customer_id, customer_name_snapshot, status,
        subtotal, discount_amount, discount_percent, tax_amount, total_amount,
        amount_paid, amount_due, notes, cashier_id, workstation_id
      ) VALUES (?, ?, ?, ?, ?, '0', '0', '0', ?, ?, ?, ?, ?, 1)
    `).run(
      invoiceNumber,
      input.customerId || 1,
      input.customerName || 'زبون نقدي عابر / Client Comptoir',
      status,
      subtotal.toFixed(2),
      totalAmount.toFixed(2),
      amountPaid.toFixed(2),
      amountDue.toFixed(2),
      input.notes || null,
      input.cashierId || 1
    );

    const saleId = Number(saleInsert.lastInsertRowid);

    // 3. Insert Sale Lines & Deduct Stock
    const insertLine = db.prepare(`
      INSERT INTO sale_lines (
        sale_id, product_id, product_name_snapshot, barcode_snapshot,
        unit_id, quantity, unit_price, cost_price, discount_percent,
        discount_amount, tax_rate, tax_amount, line_total, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '0', '0', '0', '0', ?, ?)
    `);

    const updateStock = db.prepare(`
      UPDATE stock 
      SET quantity = CAST(CAST(quantity AS REAL) - ? AS TEXT),
          last_updated = datetime('now')
      WHERE product_id = ? AND warehouse_id = 1
    `);

    const insertMovement = db.prepare(`
      INSERT INTO stock_movements (
        movement_type, product_id, warehouse_id, unit_id,
        quantity, quantity_before, quantity_after, unit_cost, total_cost,
        reference_type, reference_id, notes, user_id
      ) VALUES ('SALE', ?, 1, ?, ?, ?, ?, ?, ?, 'SALE', ?, ?, ?)
    `);

    let order = 1;
    for (const line of input.lines) {
      insertLine.run(
        saleId,
        line.productId,
        line.productName,
        line.barcode || '',
        line.unitId || 1,
        line.quantity.toString(),
        line.unitPrice.toFixed(2),
        line.costPrice.toFixed(2),
        line.lineTotal.toFixed(2),
        order++
      );

      // Check current quantity before
      const stockRow = db.prepare(`
        SELECT quantity FROM stock WHERE product_id = ? AND warehouse_id = 1
      `).get(line.productId) as { quantity: string } | undefined;

      const qtyBefore = stockRow ? parseFloat(stockRow.quantity) : 0;
      const qtyAfter = qtyBefore - line.quantity;

      updateStock.run(line.quantity, line.productId);

      insertMovement.run(
        line.productId,
        line.unitId || 1,
        `-${line.quantity}`,
        qtyBefore.toString(),
        qtyAfter.toString(),
        line.costPrice.toFixed(2),
        (line.costPrice * line.quantity).toFixed(2),
        saleId,
        `بيع فاتورة ${invoiceNumber}`,
        input.cashierId || 1
      );
    }

    // 4. Payments
    db.prepare(`
      INSERT INTO sale_payments (sale_id, payment_method, amount, notes)
      VALUES (?, ?, ?, ?)
    `).run(
      saleId,
      input.paymentMethod,
      amountPaid.toFixed(2),
      input.paymentMethod === 'CREDIT' ? 'بيع على الحساب (آجل)' : 'دفع عند الصندوق'
    );

    // 5. Update Customer Debt & Ledger if CREDIT
    if (input.customerId && input.customerId > 1 && amountDue > 0) {
      db.prepare(`
        UPDATE customers 
        SET balance = CAST(CAST(balance AS REAL) + ? AS TEXT),
            total_purchases = CAST(CAST(total_purchases AS REAL) + ? AS TEXT),
            updated_at = datetime('now')
        WHERE id = ?
      `).run(amountDue, totalAmount, input.customerId);

      db.prepare(`
        INSERT INTO customer_ledger (
          customer_id, entry_type, amount, running_balance,
          reference_type, reference_id, reference_number, notes, user_id
        ) VALUES (
          ?, 'SALE', ?, (SELECT balance FROM customers WHERE id = ?),
          'SALE', ?, ?, 'فاتورة بيع آجل', ?
        )
      `).run(
        input.customerId,
        amountDue.toFixed(2),
        input.customerId,
        saleId,
        invoiceNumber,
        input.cashierId || 1
      );
    }

    // 6. Record Cash Movement if CASH
    if (input.paymentMethod === 'CASH' && amountPaid > 0) {
      const activeSession = db.prepare(`
        SELECT id, opening_balance FROM cash_sessions WHERE status = 'OPEN' ORDER BY id DESC LIMIT 1
      `).get() as { id: number; opening_balance: string } | undefined;

      if (activeSession) {
        const lastMov = db.prepare(`
          SELECT running_balance FROM cash_movements WHERE session_id = ? ORDER BY id DESC LIMIT 1
        `).get(activeSession.id) as { running_balance: string } | undefined;

        const currentBal = lastMov ? parseFloat(lastMov.running_balance) : parseFloat(activeSession.opening_balance || '0');
        const newBal = currentBal + amountPaid;

        db.prepare(`
          INSERT INTO cash_movements (
            session_id, movement_type, amount, running_balance,
            reference_type, reference_id, description, user_id
          ) VALUES (?, 'SALE_CASH', ?, ?, 'SALE', ?, ?, ?)
        `).run(
          activeSession.id,
          amountPaid.toFixed(2),
          newBal.toFixed(2),
          saleId,
          `متحصلات بيع فاتورة ${invoiceNumber}`,
          input.cashierId || 1
        );
      }
    }

    db.exec('COMMIT;');

    return {
      success: true,
      invoiceNumber,
      totalAmount,
      amountPaid,
      changeDue,
      saleId
    };
  } catch (err: any) {
    db.exec('ROLLBACK;');
    console.error('[PosService] Sale execution failed:', err);
    return {
      success: false,
      error: `فشل تسجيل عملية البيع: ${err?.message || 'خطأ في قاعدة البيانات'}`
    };
  }
}
