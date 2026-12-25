/**
 * =========================================================================
 * Inventory & Stock Management Engine (SCF Immutability & Audit Trails)
 * =========================================================================
 * 100% Offline-First SQLite Architecture.
 * Strictly adheres to audited min_stock thresholds and append-only stock_movements.
 */
import { getDatabase } from '../db/database';

export interface InventoryProductDto {
  id: number;
  nameAr: string;
  nameFr: string;
  internalRef: string;
  barcode: string;
  categoryId: number;
  categoryName: string;
  baseUnitId: number;
  unitSymbol: string;
  purchasePrice: number;
  sellingPrice: number;
  wholesalePrice: number;
  currentStock: number;
  minStock: number;
  stockStatus: 'AVAILABLE' | 'LOW' | 'OUT';
  isActive: boolean;
}

export interface StockMovementDto {
  id: number;
  productId: number;
  productName: string;
  productRef: string;
  unitSymbol: string;
  movementType: string;
  quantity: number;
  quantityBefore: number;
  quantityAfter: number;
  unitCost: number;
  totalCost: number;
  referenceType: string;
  referenceId?: number;
  notes: string;
  cashierName: string;
  createdAt: string;
}

export interface AdjustStockInput {
  productId: number;
  newQuantity: number;
  reason: string;
  cashierId: number;
}

export interface AdjustStockResult {
  success: boolean;
  productId?: number;
  productName?: string;
  quantityBefore?: number;
  quantityAfter?: number;
  delta?: number;
  movementId?: number;
  error?: string;
}

export function getInventoryProducts(
  query: string = '',
  categoryId?: number | null,
  statusFilter: 'ALL' | 'LOW' | 'OUT' | 'AVAILABLE' = 'ALL'
): InventoryProductDto[] {
  const db = getDatabase();
  const trimmed = query.trim();

  let sql = `
    SELECT 
      p.id, 
      p.name_ar, 
      p.name_fr, 
      p.internal_ref, 
      COALESCE(b.barcode, '') as barcode,
      p.category_id, 
      COALESCE(c.name_ar, 'عام') as category_name,
      p.base_unit_id,
      COALESCE(u.symbol, 'قطعة') as unit_symbol,
      p.purchase_price, 
      p.selling_price, 
      p.wholesale_price,
      p.min_stock,
      COALESCE(s.quantity, '0') as current_stock,
      p.is_active
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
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
      b.barcode LIKE ? 
      OR p.internal_ref LIKE ? 
      OR p.name_ar LIKE ? 
      OR p.name_fr LIKE ?
    )`;
    params.push(`%${trimmed}%`, `%${trimmed}%`, `%${trimmed}%`, `%${trimmed}%`);
  }

  sql += ` ORDER BY p.id ASC`;

  const rows = db.prepare(sql).all(...params) as any[];

  const list: InventoryProductDto[] = rows.map((r) => {
    const qty = parseFloat(r.current_stock || '0');
    const minStk = parseFloat(r.min_stock || '0');

    let status: 'AVAILABLE' | 'LOW' | 'OUT' = 'AVAILABLE';
    if (qty <= 0) {
      status = 'OUT';
    } else if (minStk > 0 && qty <= minStk) {
      status = 'LOW';
    }

    return {
      id: r.id,
      nameAr: r.name_ar,
      nameFr: r.name_fr || '',
      internalRef: r.internal_ref || `REF-${r.id}`,
      barcode: r.barcode,
      categoryId: r.category_id || 1,
      categoryName: r.category_name,
      baseUnitId: r.base_unit_id || 1,
      unitSymbol: r.unit_symbol,
      purchasePrice: parseFloat(r.purchase_price || '0'),
      sellingPrice: parseFloat(r.selling_price || '0'),
      wholesalePrice: parseFloat(r.wholesale_price || '0'),
      currentStock: qty,
      minStock: minStk,
      stockStatus: status,
      isActive: r.is_active === 1
    };
  });

  if (statusFilter === 'LOW') {
    return list.filter((p) => p.stockStatus === 'LOW');
  } else if (statusFilter === 'OUT') {
    return list.filter((p) => p.stockStatus === 'OUT');
  } else if (statusFilter === 'AVAILABLE') {
    return list.filter((p) => p.stockStatus === 'AVAILABLE');
  }

  return list;
}

export function saveProductCard(p: Partial<InventoryProductDto>): { success: boolean; id?: number; error?: string } {
  const db = getDatabase();

  if (!p.nameAr || !p.nameAr.trim()) {
    return { success: false, error: 'يرجى إدخال اسم السلعة بالعربية.' };
  }

  try {
    if (p.id && p.id > 0) {
      // Update existing product
      db.prepare(`
        UPDATE products 
        SET name_ar = ?, name_fr = ?, internal_ref = ?, category_id = ?,
            purchase_price = ?, selling_price = ?, wholesale_price = ?, min_stock = ?,
            updated_at = datetime('now')
        WHERE id = ?
      `).run(
        p.nameAr.trim(),
        p.nameFr || null,
        p.internalRef || `REF-${p.id}`,
        p.categoryId || 1,
        (p.purchasePrice || 0).toFixed(2),
        (p.sellingPrice || 0).toFixed(2),
        (p.wholesalePrice || 0).toFixed(2),
        (p.minStock || 0).toFixed(2),
        p.id
      );

      // Update primary barcode
      if (p.barcode) {
        db.prepare(`
          INSERT INTO product_barcodes (product_id, barcode, is_primary)
          VALUES (?, ?, 1)
          ON CONFLICT(barcode) DO UPDATE SET is_primary = 1
        `).run(p.id, p.barcode.trim());
      }

      return { success: true, id: p.id };
    } else {
      // Insert new product
      const res = db.prepare(`
        INSERT INTO products (
          name_ar, name_fr, internal_ref, category_id, base_unit_id,
          purchase_price, selling_price, wholesale_price, min_stock, is_active
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
      `).run(
        p.nameAr.trim(),
        p.nameFr || null,
        p.internalRef || `REF-${Date.now() % 100000}`,
        p.categoryId || 1,
        p.baseUnitId || 1,
        (p.purchasePrice || 0).toFixed(2),
        (p.sellingPrice || 0).toFixed(2),
        (p.wholesalePrice || 0).toFixed(2),
        (p.minStock || 0).toFixed(2)
      );

      const newId = Number(res.lastInsertRowid);

      // Seed initial stock record
      db.prepare(`
        INSERT INTO stock (product_id, warehouse_id, quantity, avg_cost)
        VALUES (?, 1, ?, ?)
        ON CONFLICT(product_id, warehouse_id) DO UPDATE SET quantity = ?
      `).run(newId, (p.currentStock || 0).toFixed(2), (p.purchasePrice || 0).toFixed(2), (p.currentStock || 0).toFixed(2));

      // Barcode
      if (p.barcode) {
        db.prepare(`
          INSERT INTO product_barcodes (product_id, barcode, is_primary)
          VALUES (?, ?, 1)
        `).run(newId, p.barcode.trim());
      }

      return { success: true, id: newId };
    }
  } catch (err: any) {
    console.error('[InventoryService] saveProductCard failed:', err);
    return { success: false, error: err?.message || 'فشل حفظ بيانات السلعة' };
  }
}

/**
 * Atomic Stock Adjustment (تسوية جرد)
 * Updates stock quantity and writes an immutable record to stock_movements
 */
export function executeStockAdjustment(input: AdjustStockInput): AdjustStockResult {
  const db = getDatabase();

  const product = db.prepare(`
    SELECT p.*, COALESCE(s.quantity, '0') as current_stock, u.id as unit_id
    FROM products p
    LEFT JOIN stock s ON s.product_id = p.id AND s.warehouse_id = 1
    LEFT JOIN units u ON u.id = p.base_unit_id
    WHERE p.id = ? AND p.is_active = 1
  `).get(input.productId) as any;

  if (!product) {
    return { success: false, error: 'السلعة غير موجودة أو معطلة.' };
  }

  const qtyBefore = parseFloat(product.current_stock || '0');
  const qtyAfter = input.newQuantity;
  const delta = qtyAfter - qtyBefore;

  if (delta === 0) {
    return { success: false, error: 'الكمية الجديدة المدخلة مطابقة تماماً للمخزون الفعلي الحالي.' };
  }

  const unitCost = parseFloat(product.purchase_price || '0');
  const totalCost = Math.abs(delta) * unitCost;

  try {
    db.exec('BEGIN TRANSACTION;');

    // 1. Update stock quantity
    db.prepare(`
      INSERT INTO stock (product_id, warehouse_id, quantity, avg_cost, last_updated)
      VALUES (?, 1, ?, ?, datetime('now'))
      ON CONFLICT(product_id, warehouse_id) DO UPDATE SET 
        quantity = ?, 
        last_updated = datetime('now')
    `).run(input.productId, qtyAfter.toFixed(2), unitCost.toFixed(2), qtyAfter.toFixed(2));

    // 2. Insert into append-only stock_movements
    const movInsert = db.prepare(`
      INSERT INTO stock_movements (
        movement_type, product_id, warehouse_id, unit_id,
        quantity, quantity_before, quantity_after, unit_cost, total_cost,
        reference_type, notes, user_id
      ) VALUES ('ADJUSTMENT', ?, 1, ?, ?, ?, ?, ?, ?, 'STOCKTAKE', ?, ?)
    `).run(
      input.productId,
      product.unit_id || 1,
      delta.toFixed(2),
      qtyBefore.toFixed(2),
      qtyAfter.toFixed(2),
      unitCost.toFixed(2),
      totalCost.toFixed(2),
      input.reason || 'تسوية جرد دوري ومطابقة الرفوف',
      input.cashierId || 1
    );

    db.exec('COMMIT;');

    return {
      success: true,
      productId: input.productId,
      productName: product.name_ar,
      quantityBefore: qtyBefore,
      quantityAfter: qtyAfter,
      delta,
      movementId: Number(movInsert.lastInsertRowid)
    };
  } catch (err: any) {
    db.exec('ROLLBACK;');
    console.error('[InventoryService] Stock adjustment failed:', err);
    return { success: false, error: err?.message || 'فشل تسجيل تسوية الجرد' };
  }
}

export function getStockMovements(productId?: number, limit: number = 50): StockMovementDto[] {
  const db = getDatabase();

  let sql = `
    SELECT 
      sm.*, 
      p.name_ar as product_name, 
      p.internal_ref as product_ref,
      COALESCE(u.symbol, 'قطعة') as unit_symbol,
      COALESCE(usr.display_name, 'المدير العام') as cashier_name
    FROM stock_movements sm
    JOIN products p ON p.id = sm.product_id
    LEFT JOIN units u ON u.id = sm.unit_id
    LEFT JOIN users usr ON usr.id = sm.user_id
  `;
  const params: any[] = [];

  if (productId) {
    sql += ` WHERE sm.product_id = ?`;
    params.push(productId);
  }

  sql += ` ORDER BY sm.id DESC LIMIT ?`;
  params.push(limit);

  const rows = db.prepare(sql).all(...params) as any[];

  return rows.map((r) => ({
    id: r.id,
    productId: r.product_id,
    productName: r.product_name,
    productRef: r.product_ref || `REF-${r.product_id}`,
    unitSymbol: r.unit_symbol,
    movementType: r.movement_type,
    quantity: parseFloat(r.quantity || '0'),
    quantityBefore: parseFloat(r.quantity_before || '0'),
    quantityAfter: parseFloat(r.quantity_after || '0'),
    unitCost: parseFloat(r.unit_cost || '0'),
    totalCost: parseFloat(r.total_cost || '0'),
    referenceType: r.reference_type || '',
    referenceId: r.reference_id,
    notes: r.notes || '',
    cashierName: r.cashier_name,
    createdAt: r.created_at
  }));
}

/**
 * Ensures a cash session is active, or opens one with an initial fund
 */
export function openCashSessionIfClosed(cashierId: number, openingFund: number = 0): { success: boolean; sessionId?: number } {
  const db = getDatabase();
  const existing = db.prepare(`SELECT id FROM cash_sessions WHERE status = 'OPEN' ORDER BY id DESC LIMIT 1`).get() as any;

  if (existing) {
    return { success: true, sessionId: existing.id };
  }

  const res = db.prepare(`
    INSERT INTO cash_sessions (register_id, cashier_id, opening_balance, status, opened_at)
    VALUES (1, ?, ?, 'OPEN', datetime('now'))
  `).run(cashierId || 1, openingFund.toFixed(2));

  return { success: true, sessionId: Number(res.lastInsertRowid) };
}

export interface EntityDeleteCheckResult {
  canHardDelete: boolean;
  traces: {
    salesCount: number;
    purchasesCount: number;
    movementsCount: number;
    currentStock: number;
  };
  reason?: string;
}

export interface EntityDeleteResult {
  success: boolean;
  actionTaken: 'HARD_DELETED' | 'ARCHIVED';
  canHardDelete: boolean;
  reason?: string;
  error?: string;
}

export function checkProductDeleteEligibility(productId: number): EntityDeleteCheckResult {
  const db = getDatabase();
  const salesCount = (db.prepare('SELECT COUNT(*) as c FROM sale_lines WHERE product_id = ?').get(productId) as any)?.c || 0;
  const purchasesCount = (db.prepare('SELECT COUNT(*) as c FROM purchase_receipt_lines WHERE product_id = ?').get(productId) as any)?.c || 0;
  const movementsCount = (db.prepare('SELECT COUNT(*) as c FROM stock_movements WHERE product_id = ?').get(productId) as any)?.c || 0;
  const stockRow = db.prepare('SELECT COALESCE(SUM(CAST(quantity AS REAL)), 0) as s FROM stock WHERE product_id = ?').get(productId) as any;
  const currentStock = stockRow ? parseFloat(stockRow.s || '0') : 0;

  const hasTraces = salesCount > 0 || purchasesCount > 0 || movementsCount > 0 || currentStock > 0;
  if (!hasTraces) {
    return {
      canHardDelete: true,
      traces: { salesCount, purchasesCount, movementsCount, currentStock }
    };
  } else {
    return {
      canHardDelete: false,
      traces: { salesCount, purchasesCount, movementsCount, currentStock },
      reason: `المنتج مرتبط بسجلات تاريخية (${salesCount} مبيعات، ${purchasesCount} مشتريات، ${movementsCount} حركة مخزون، رصيد حالي: ${currentStock}). الحذف النهائي ممنوع بموجب قواعد SCF والـ Append-Only لمنع اختلال التوازن المحاسبي.`
    };
  }
}

export function deleteOrArchiveProduct(productId: number, forceArchive: boolean = false): EntityDeleteResult {
  const db = getDatabase();
  const check = checkProductDeleteEligibility(productId);

  if (check.canHardDelete && !forceArchive) {
    db.prepare('DELETE FROM product_barcodes WHERE product_id = ?').run(productId);
    db.prepare('DELETE FROM product_prices WHERE product_id = ?').run(productId);
    db.prepare('DELETE FROM stock WHERE product_id = ?').run(productId);
    db.prepare('DELETE FROM products WHERE id = ?').run(productId);
    return {
      success: true,
      canHardDelete: true,
      actionTaken: 'HARD_DELETED'
    };
  } else {
    db.prepare('UPDATE products SET is_active = 0, updated_at = datetime(\'now\') WHERE id = ?').run(productId);
    return {
      success: true,
      canHardDelete: false,
      actionTaken: 'ARCHIVED',
      reason: check.reason
    };
  }
}
