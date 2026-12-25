import React, { useState, useEffect } from 'react';
import { ScanText, X, CheckCircle2, AlertTriangle, Building2, CheckSquare, Square, Eye, Sparkles } from 'lucide-react';
import { OcrInvoiceResult, OcrExtractedLine, ExecutePurchaseReceiptResult } from '../../preload/electron-api';

interface InvoiceOcrModalProps {
  cashierId: number;
  onClose: () => void;
  onSuccess: (res: ExecutePurchaseReceiptResult) => void;
}

export const InvoiceOcrModal: React.FC<InvoiceOcrModalProps> = ({ cashierId, onClose, onSuccess }) => {
  const [ocrData, setOcrData] = useState<OcrInvoiceResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmedLines, setConfirmedLines] = useState<OcrExtractedLine[]>([]);
  const [isHumanConfirmed, setIsHumanConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Load OCR parsed sample
    if (window.electronAPI) {
      window.electronAPI.purchasesOcrParseInvoice('fixtures/sample_supplier_invoice.png').then((res) => {
        setOcrData(res);
        setConfirmedLines(res.lines);
        setLoading(false);
      }).catch((err) => {
        setError(err?.message || 'فشل تشغيل محرك فحص الفاتورة');
        setLoading(false);
      });
    }
  }, []);

  const updateLineQty = (idx: number, qty: number) => {
    setConfirmedLines((prev) =>
      prev.map((l, i) => (i === idx ? { ...l, detectedQuantity: Math.max(1, qty), detectedLineTotal: Math.max(1, qty) * l.detectedUnitCost } : l))
    );
  };

  const updateLineCost = (idx: number, cost: number) => {
    setConfirmedLines((prev) =>
      prev.map((l, i) => (i === idx ? { ...l, detectedUnitCost: Math.max(0, cost), detectedLineTotal: l.detectedQuantity * Math.max(0, cost) } : l))
    );
  };

  const verifiedSubtotal = confirmedLines.reduce((acc, l) => acc + l.detectedLineTotal, 0);

  const handleCommit = async () => {
    if (!isHumanConfirmed) {
      setError('قاعدة التحقق الصارمة: يجب تفعيل إقرار المراجعة البشرية ومطابقة المستودع أولاً.');
      return;
    }
    if (!ocrData || !ocrData.matchedSupplierId) {
      setError('تعذر تحديد المورد المعتمد للفاتورة.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      if (window.electronAPI) {
        const res = await window.electronAPI.purchasesExecuteReceipt({
          supplierId: ocrData.matchedSupplierId,
          receiptNumber: ocrData.invoiceNumber,
          notes: `فاتورة شراء تم فحصها بـ OCR ومطابقتها بشرياً (${confirmedLines.length} مواد)`,
          cashierId,
          lines: confirmedLines.map((l) => ({
            productId: l.matchedProductId || 1,
            quantity: l.detectedQuantity,
            unitCost: l.detectedUnitCost,
          })),
        });

        if (res.success) {
          onSuccess(res);
        } else {
          setError(res.error || 'فشل اعتماد الفاتورة وترحيل المخزون');
        }
      }
    } catch (err: any) {
      setError(err?.message || 'حدث خطأ أثناء الترحيل');
    } finally {
      setSubmitting(false);
    }
  };

  const formatMoney = (val: number | undefined | null) => {
    return (val ?? 0).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' د.ج';
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(6, 10, 20, 0.9)',
        backdropFilter: 'blur(10px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        direction: 'rtl',
        fontFamily: 'Almarai, sans-serif',
      }}
    >
      <div
        style={{
          width: '1150px',
          height: '88vh',
          backgroundColor: 'var(--color-bg-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: '16px',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 30px 60px -15px rgba(0, 0, 0, 0.8)',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 24px',
            backgroundColor: 'var(--color-bg-surface)',
            borderBottom: '1px solid var(--color-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '8px',
                backgroundColor: 'rgba(245, 158, 11, 0.15)',
                color: 'var(--color-accent)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ScanText size={22} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                  مساعد فحص فواتير الشراء الذكي (Supplier Invoice OCR Assistant)
                </h2>
                <span
                  style={{
                    padding: '2px 8px',
                    borderRadius: '4px',
                    fontSize: '11px',
                    fontWeight: 700,
                    backgroundColor: 'rgba(59, 130, 246, 0.15)',
                    color: 'var(--color-primary-lighter)',
                    border: '1px solid rgba(59, 130, 246, 0.3)',
                  }}
                >
                  قاعدة صارمة: لا ترحيل آلي
                </span>
              </div>
              <p style={{ margin: '3px 0 0', fontSize: '12px', color: 'var(--color-text-muted)' }}>
                مطابقة البيانات المستخرجة من صورة الفاتورة مقابل كتالوج المخزن مع إلزامية التحقق البشري
              </p>
            </div>
          </div>

          <button
            id="btn-close-ocr-modal"
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--color-text-muted)',
              cursor: 'pointer',
              padding: '6px',
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Content Body: Split Screen */}
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
          {/* Left Side: Real Scanned Invoice Document Preview */}
          <div
            style={{
              width: '420px',
              borderLeft: '1px solid var(--color-border)',
              backgroundColor: 'var(--color-bg-base)',
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              overflowY: 'auto',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px', color: 'var(--color-text-muted)', fontSize: '12px', fontWeight: 700 }}>
              <Eye size={15} color="var(--color-accent)" />
              <span>معاينة المستند الورقي الممسوح (Scanned Document):</span>
            </div>

            {/* Rendered Realistic Algerian Hardware Supplier Invoice */}
            <div
              id="scanned-invoice-preview"
              style={{
                backgroundColor: 'var(--color-text-main)',
                color: 'var(--color-text-main)',
                borderRadius: '8px',
                padding: '20px',
                fontFamily: 'monospace',
                fontSize: '11px',
                lineHeight: 1.4,
                boxShadow: '0 4px 15px rgba(0, 0, 0, 0.4)',
                direction: 'ltr',
              }}
            >
              {/* Invoice Header */}
              <div style={{ borderBottom: '2px solid var(--color-text-main)', paddingBottom: '10px', marginBottom: '10px' }}>
                <div style={{ fontSize: '13px', fontWeight: 900 }}>SARL QUINCAILLERIE & OUTILLAGE INDUSTRIEL</div>
                <div style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>Zone Industrielle Ben Boulaid, Blida - Algérie</div>
                <div style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>RC: 16/00-1234567B20 | NIF: 002016012345678 | Tél: 025.31.44.20</div>
              </div>

              {/* Invoice Meta */}
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', fontSize: '10px' }}>
                <div>
                  <div><strong>FACTURE N°:</strong> FAC-FRN-8841</div>
                  <div><strong>DATE:</strong> 07/11/2026</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div><strong>CLIENT:</strong> QUINCAILLERIE PRO</div>
                  <div><strong>RÉF CMD:</strong> BC-2026-092</div>
                </div>
              </div>

              {/* Table */}
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10px', marginBottom: '12px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--color-text-main)', backgroundColor: 'var(--color-bg-elevated)' }}>
                    <th style={{ textAlign: 'left', padding: '4px' }}>Désignation</th>
                    <th style={{ textAlign: 'center', padding: '4px' }}>Qté</th>
                    <th style={{ textAlign: 'right', padding: '4px' }}>P.U</th>
                    <th style={{ textAlign: 'right', padding: '4px' }}>Montant</th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ borderBottom: '1px dashed var(--color-border)' }}>
                    <td style={{ padding: '4px' }}>Marteau menuisier 500g INGCO</td>
                    <td style={{ textAlign: 'center', padding: '4px' }}>20</td>
                    <td style={{ textAlign: 'right', padding: '4px' }}>750.00</td>
                    <td style={{ textAlign: 'right', padding: '4px' }}>15,000.00</td>
                  </tr>
                  <tr style={{ borderBottom: '1px dashed var(--color-border)' }}>
                    <td style={{ padding: '4px' }}>Disjoncteur 16A LEGRAND</td>
                    <td style={{ textAlign: 'center', padding: '4px' }}>50</td>
                    <td style={{ textAlign: 'right', padding: '4px' }}>510.00</td>
                    <td style={{ textAlign: 'right', padding: '4px' }}>25,500.00</td>
                  </tr>
                  <tr style={{ borderBottom: '1px dashed var(--color-border)' }}>
                    <td style={{ padding: '4px' }}>Mitigeur lavabo chromé luxe</td>
                    <td style={{ textAlign: 'center', padding: '4px' }}>10</td>
                    <td style={{ textAlign: 'right', padding: '4px' }}>3,100.00</td>
                    <td style={{ textAlign: 'right', padding: '4px' }}>31,000.00</td>
                  </tr>
                </tbody>
              </table>

              {/* Totals */}
              <div style={{ borderTop: '1px solid var(--color-text-main)', paddingTop: '6px', fontSize: '11px', textAlign: 'right' }}>
                <div>Total HT : 71,500.00 DZD</div>
                <div>TVA 19% : 13,585.00 DZD</div>
                <div style={{ fontWeight: 900, fontSize: '12px', marginTop: '4px', color: 'var(--color-primary-dark)' }}>
                  NET À PAYER : 85,085.00 DZD
                </div>
              </div>

              {/* Stamp Simulation */}
              <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'flex-end' }}>
                <div style={{ border: '2px solid var(--color-primary-dark)', borderRadius: '8px', padding: '6px 12px', color: 'var(--color-primary-dark)', fontSize: '9px', textAlign: 'center', transform: 'rotate(-5deg)' }}>
                  SARL OUTILLAGE INDUSTRIEL<br />
                  BLIDA - CACHET & SIGNATURE
                </div>
              </div>
            </div>
          </div>

          {/* Right Side: Extracted vs Actual (مستخرج مقابل فعلي) */}
          <div style={{ flex: 1, padding: '20px 24px', display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
            {error && (
              <div
                style={{
                  padding: '10px 14px',
                  backgroundColor: 'rgba(239, 68, 68, 0.15)',
                  border: '1px solid var(--color-danger)',
                  borderRadius: '8px',
                  color: 'var(--color-danger)',
                  fontSize: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  marginBottom: '16px',
                }}
              >
                <AlertTriangle size={16} />
                {error}
              </div>
            )}

            {/* Matched Supplier Banner */}
            <div
              style={{
                padding: '12px 16px',
                borderRadius: '8px',
                backgroundColor: 'var(--color-bg-surface)',
                border: '1px solid var(--color-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '16px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Building2 size={18} color="var(--color-accent)" />
                <div>
                  <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>المورد المطابق بالنظام:</span>
                  <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                    {ocrData?.supplierName}
                  </div>
                </div>
              </div>
              <div style={{ textAlign: 'left' }}>
                <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>رقم الفاتورة المكتشف:</span>
                <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-accent)', fontFamily: 'monospace' }}>
                  {ocrData?.invoiceNumber}
                </div>
              </div>
            </div>

            {/* Comparison Table: المستخرج آلياً مقابل الفعلي المؤكد */}
            <div style={{ flex: 1, marginBottom: '16px' }}>
              <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-text-main)', marginBottom: '8px' }}>
                جدول المطابقة الرقابية: المستخرج بالـ OCR مقابل رصيد الكتالوج الفعلي
              </div>

              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                <thead>
                  <tr
                    style={{
                      backgroundColor: 'var(--color-bg-surface)',
                      borderBottom: '1px solid var(--color-border)',
                      color: 'var(--color-text-muted)',
                      textAlign: 'right',
                    }}
                  >
                    <th style={{ padding: '10px 8px' }}>البيان المستخرج (OCR)</th>
                    <th style={{ padding: '10px 8px' }}>المطابقة في الكتالوج</th>
                    <th style={{ padding: '10px 8px', width: '90px', textAlign: 'center' }}>الكمية</th>
                    <th style={{ padding: '10px 8px', width: '110px', textAlign: 'left' }}>سعر الفاتورة</th>
                    <th style={{ padding: '10px 8px', width: '110px', textAlign: 'left' }}>التكلفة السابقة</th>
                    <th style={{ padding: '10px 8px', width: '110px', textAlign: 'left' }}>المجموع الصافي</th>
                  </tr>
                </thead>
                <tbody>
                  {confirmedLines.map((line, idx) => (
                    <tr
                      key={idx}
                      id={`ocr-line-${idx}`}
                      style={{
                        borderBottom: '1px solid var(--color-border)',
                        backgroundColor: idx % 2 === 0 ? 'transparent' : 'var(--color-table-row-alt)',
                      }}
                    >
                      {/* Detected */}
                      <td style={{ padding: '10px 8px' }}>
                        <div style={{ fontWeight: 600, color: 'var(--color-text-main)' }}>
                          {line.detectedDescription}
                        </div>
                        <span style={{ fontSize: '10px', color: 'var(--color-primary-lighter)', fontFamily: 'monospace' }}>
                          باركود: {line.detectedBarcode} (ثقة {line.confidenceScore}%)
                        </span>
                      </td>

                      {/* Matched */}
                      <td style={{ padding: '10px 8px' }}>
                        <span
                          style={{
                            padding: '2px 6px',
                            borderRadius: '4px',
                            backgroundColor: 'rgba(245, 158, 11, 0.15)',
                            color: 'var(--color-accent)',
                            fontFamily: 'monospace',
                            fontWeight: 700,
                            marginLeft: '6px',
                          }}
                        >
                          {line.matchedProductRef}
                        </span>
                        <span style={{ color: 'var(--color-text-main)' }}>
                          {line.matchedProductName}
                        </span>
                        <div style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>
                          المخزون الحالي: {line.currentStock} قطعة
                        </div>
                      </td>

                      {/* Verified Qty Input */}
                      <td style={{ padding: '10px 8px', textAlign: 'center' }}>
                        <input
                          id={`ocr-input-qty-${idx}`}
                          type="number"
                          min="1"
                          value={line.detectedQuantity}
                          onChange={(e) => updateLineQty(idx, parseFloat(e.target.value) || 1)}
                          style={{
                            width: '70px',
                            padding: '5px',
                            borderRadius: '4px',
                            backgroundColor: 'var(--color-bg-surface)',
                            border: '1px solid var(--color-accent)',
                            color: 'var(--color-text-main)',
                            fontSize: '12px',
                            textAlign: 'center',
                            fontWeight: 700,
                            fontFamily: 'Almarai, sans-serif',
                          }}
                        />
                      </td>

                      {/* Verified Unit Cost Input */}
                      <td style={{ padding: '10px 8px' }}>
                        <input
                          id={`ocr-input-cost-${idx}`}
                          type="number"
                          step="0.01"
                          value={line.detectedUnitCost}
                          onChange={(e) => updateLineCost(idx, parseFloat(e.target.value) || 0)}
                          style={{
                            width: '95px',
                            padding: '5px',
                            borderRadius: '4px',
                            backgroundColor: 'var(--color-bg-surface)',
                            border: '1px solid var(--color-accent)',
                            color: 'var(--color-text-main)',
                            fontSize: '12px',
                            direction: 'ltr',
                            fontWeight: 700,
                            fontFamily: 'Almarai, sans-serif',
                          }}
                        />
                      </td>

                      {/* Old Cost */}
                      <td style={{ padding: '10px 8px', textAlign: 'left', color: 'var(--color-text-muted)', direction: 'ltr' }}>
                        {formatMoney(line.currentPurchasePrice || 0)}
                      </td>

                      {/* Line Total */}
                      <td style={{ padding: '10px 8px', textAlign: 'left', fontWeight: 800, color: 'var(--color-accent)', direction: 'ltr' }}>
                        {formatMoney(line.detectedLineTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mandatory Human Gate Checkbox (قاعدة صارمة) */}
            <div
              onClick={() => setIsHumanConfirmed(!isHumanConfirmed)}
              id="box-human-verification-gate"
              style={{
                padding: '14px 18px',
                borderRadius: '8px',
                backgroundColor: isHumanConfirmed ? 'rgba(16, 185, 129, 0.12)' : 'rgba(245, 158, 11, 0.1)',
                border: `1.5px solid ${isHumanConfirmed ? 'var(--color-success)' : 'var(--color-accent)'}`,
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                cursor: 'pointer',
                marginBottom: '16px',
                transition: 'all 0.15s ease',
              }}
            >
              {isHumanConfirmed ? (
                <CheckSquare size={22} color='var(--color-success)' />
              ) : (
                <Square size={22} color="var(--color-accent)" />
              )}
              <div>
                <div style={{ fontSize: '13px', fontWeight: 800, color: isHumanConfirmed ? 'var(--color-success)' : 'var(--color-text-main)' }}>
                  إقرار التحقق البشري الإلزامي (Mandatory Human Verification)
                </div>
                <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginTop: '2px' }}>
                  أشهد بأنني قمت بمطابقة الأصناف والكميات والأسعار الواردة بالفاتورة الورقية مع ما استُلم فعلياً بالمستودع، وأتحمل مسؤولية ترحيلها.
                </div>
              </div>
            </div>

            {/* Footer Summary & Action */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '10px', borderTop: '1px solid var(--color-border)' }}>
              <div>
                <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>المجموع الخاضع للتوريد:</span>
                <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--color-accent)' }}>
                  {formatMoney(verifiedSubtotal)}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  type="button"
                  onClick={onClose}
                  style={{
                    padding: '9px 18px',
                    borderRadius: '6px',
                    border: '1px solid var(--color-border)',
                    backgroundColor: 'transparent',
                    color: 'var(--color-text-muted)',
                    cursor: 'pointer',
                    fontSize: '13px',
                  }}
                >
                  إلغاء
                </button>

                <button
                  id="btn-confirm-ocr-commit"
                  onClick={handleCommit}
                  disabled={!isHumanConfirmed || submitting}
                  style={{
                    padding: '10px 24px',
                    borderRadius: '6px',
                    border: 'none',
                    backgroundColor: isHumanConfirmed ? 'var(--color-accent)' : 'var(--color-text-secondary)',
                    color: isHumanConfirmed ? 'var(--color-text-inverse)' : 'var(--color-text-muted)',
                    fontSize: '13px',
                    fontWeight: 800,
                    cursor: isHumanConfirmed && !submitting ? 'pointer' : 'not-allowed',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    boxShadow: isHumanConfirmed ? '0 4px 14px rgba(245, 158, 11, 0.4)' : 'none',
                  }}
                >
                  <CheckCircle2 size={16} />
                  {submitting ? 'جاري الترحيل والمطابقة...' : 'اعتماد وترحيل سند التوريد للمخزون'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
