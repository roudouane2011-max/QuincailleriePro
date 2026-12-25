/**
 * =========================================================================
 * ESC/POS Thermal Printing & Simulation Engine
 * =========================================================================
 * Generates raw ESC/POS command buffers for 80mm thermal receipts (48 columns).
 * Provides structured thermal receipt preview data matching PrintEngine.java.
 */
import { getDatabase } from '../db/database';

export interface ThermalReceiptData {
  storeNameAr: string;
  storeNameFr: string;
  phone: string;
  address: string;
  rc: string;
  nif: string;
  invoiceNumber: string;
  dateTime: string;
  cashierName: string;
  customerName: string;
  items: Array<{
    name: string;
    qty: number;
    unit: string;
    price: number;
    total: number;
  }>;
  subtotal: number;
  discount: number;
  totalNet: number;
  amountPaid: number;
  changeDue: number;
  paymentMethod: string;
  footerText: string;
}

export function buildReceiptData(saleId: number): ThermalReceiptData | null {
  const db = getDatabase();

  const profile = db.prepare(`SELECT * FROM business_profile WHERE id = 1`).get() as any;
  const sale = db.prepare(`SELECT * FROM sales WHERE id = ?`).get(saleId) as any;
  if (!sale) return null;

  const lines = db.prepare(`
    SELECT sl.*, COALESCE(u.symbol, 'قطعة') as unit_symbol
    FROM sale_lines sl
    LEFT JOIN units u ON u.id = sl.unit_id
    WHERE sl.sale_id = ?
    ORDER BY sl.sort_order ASC
  `).all(saleId) as any[];

  const payment = db.prepare(`SELECT * FROM sale_payments WHERE sale_id = ? LIMIT 1`).get(saleId) as any;
  const cashier = db.prepare(`SELECT display_name FROM users WHERE id = ?`).get(sale.cashier_id) as any;

  let payLabel = 'نقداً (Espèces)';
  if (payment?.payment_method === 'CIB') payLabel = 'بطاقة بنكية (CIB)';
  else if (payment?.payment_method === 'CREDIT') payLabel = 'على الحساب / دين (Crédit)';

  const subtotal = parseFloat(sale.subtotal || '0');
  const totalNet = parseFloat(sale.total_amount || '0');
  const amountPaid = parseFloat(sale.amount_paid || '0');
  const changeDue = Math.max(0, amountPaid - totalNet);

  return {
    storeNameAr: profile?.name_ar || 'مخزن النور للخردوات ومواد البناء',
    storeNameFr: profile?.name_fr || 'Quincaillerie Pro',
    phone: profile?.phone || '0550 00 00 00',
    address: profile?.address || 'حي النور — طريق المنيعة، الجزائر',
    rc: profile?.rc || '16/00-1234567B20',
    nif: profile?.nif || '002016012345678',
    invoiceNumber: sale.invoice_number,
    dateTime: sale.sale_date || new Date().toISOString().replace('T', ' ').substring(0, 19),
    cashierName: cashier?.display_name || 'المدير العام',
    customerName: sale.customer_name_snapshot || 'زبون نقدي عابر',
    items: lines.map((l) => ({
      name: l.product_name_snapshot,
      qty: parseFloat(l.quantity || '1'),
      unit: l.unit_symbol || 'قطعة',
      price: parseFloat(l.unit_price || '0'),
      total: parseFloat(l.line_total || '0')
    })),
    subtotal,
    discount: parseFloat(sale.discount_amount || '0'),
    totalNet,
    amountPaid,
    changeDue,
    paymentMethod: payLabel,
    footerText: profile?.footer_text || 'شكراً لزيارتكم — السلع المباعة لا ترد ولا تستبدل إلا بالفاتورة وخلال 48 ساعة'
  };
}

/**
 * Generates an ESC/POS binary command buffer for 80mm thermal receipt
 */
export function generateEscPosBuffer(data: ThermalReceiptData): { rawHex: string; length: number } {
  const chunks: Buffer[] = [];

  // ESC @ : Initialize
  chunks.push(Buffer.from([0x1B, 0x40]));

  // ESC a 1 : Center
  chunks.push(Buffer.from([0x1B, 0x61, 0x01]));

  // Double height & bold for Store Title
  chunks.push(Buffer.from([0x1B, 0x45, 0x01])); // Bold ON
  chunks.push(Buffer.from([0x1D, 0x21, 0x11])); // Double size
  chunks.push(Buffer.from(data.storeNameAr + '\n', 'utf-8'));
  chunks.push(Buffer.from([0x1D, 0x21, 0x00])); // Normal size
  chunks.push(Buffer.from(data.storeNameFr + '\n', 'utf-8'));
  chunks.push(Buffer.from([0x1B, 0x45, 0x00])); // Bold OFF

  // Details
  chunks.push(Buffer.from(`الهاتف: ${data.phone}\n`, 'utf-8'));
  if (data.rc) chunks.push(Buffer.from(`RC: ${data.rc} | NIF: ${data.nif}\n`, 'utf-8'));
  chunks.push(Buffer.from('------------------------------------------------\n', 'ascii'));

  // ESC a 0 : Left align
  chunks.push(Buffer.from([0x1B, 0x61, 0x00]));
  chunks.push(Buffer.from(`فاتورة رقم: ${data.invoiceNumber}\n`, 'utf-8'));
  chunks.push(Buffer.from(`التاريخ: ${data.dateTime} | البائع: ${data.cashierName}\n`, 'utf-8'));
  chunks.push(Buffer.from(`الزبون: ${data.customerName}\n`, 'utf-8'));
  chunks.push(Buffer.from('------------------------------------------------\n', 'ascii'));

  // Items table header
  chunks.push(Buffer.from('المادة / السلعة            الكمية    السعر     المجموع\n', 'utf-8'));
  chunks.push(Buffer.from('------------------------------------------------\n', 'ascii'));

  for (const item of data.items) {
    const nameLine = item.name.length > 20 ? item.name.substring(0, 20) : item.name;
    const priceStr = item.price.toFixed(2);
    const totalStr = item.total.toFixed(2);
    const line = `${nameLine.padEnd(22)} ${item.qty.toString().padStart(4)} ${priceStr.padStart(8)} ${totalStr.padStart(9)}\n`;
    chunks.push(Buffer.from(line, 'utf-8'));
  }

  chunks.push(Buffer.from('================================================\n', 'ascii'));

  // Total Net
  chunks.push(Buffer.from([0x1B, 0x45, 0x01])); // Bold ON
  chunks.push(Buffer.from([0x1D, 0x21, 0x01])); // Double height
  chunks.push(Buffer.from(`المجموع الصافي: ${data.totalNet.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} DZD\n`, 'utf-8'));
  chunks.push(Buffer.from([0x1D, 0x21, 0x00])); // Normal size
  chunks.push(Buffer.from([0x1B, 0x45, 0x00])); // Bold OFF

  chunks.push(Buffer.from(`طريقة الدفع: ${data.paymentMethod}\n`, 'utf-8'));
  chunks.push(Buffer.from(`المبلغ المستلم: ${data.amountPaid.toFixed(2)} DZD\n`, 'utf-8'));
  if (data.changeDue > 0) {
    chunks.push(Buffer.from(`الصرف المتبقي: ${data.changeDue.toFixed(2)} DZD\n`, 'utf-8'));
  }

  chunks.push(Buffer.from('------------------------------------------------\n', 'ascii'));

  // ESC a 1 : Center
  chunks.push(Buffer.from([0x1B, 0x61, 0x01]));
  chunks.push(Buffer.from(`${data.footerText}\n\n`, 'utf-8'));

  // GS V 66 0 : Cut paper
  chunks.push(Buffer.from([0x1D, 0x56, 0x42, 0x00]));

  const finalBuf = Buffer.concat(chunks);
  return {
    rawHex: finalBuf.toString('hex'),
    length: finalBuf.length
  };
}
