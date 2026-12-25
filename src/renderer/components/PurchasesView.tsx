import React, { useState, useEffect } from 'react';
import { PurchaseReceiptModal } from './PurchaseReceiptModal';
import { InvoiceOcrModal } from './InvoiceOcrModal';
import { PurchaseReceiptDetail, SupplierDetail } from '../../preload/electron-api';

interface PurchasesViewProps {
  cashierId?: number;
}

export default function PurchasesView({ cashierId = 1 }: PurchasesViewProps) {
  const [receipts, setReceipts] = useState<PurchaseReceiptDetail[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierDetail[]>([]);
  const [search, setSearch] = useState('');
  const [selectedReceipt, setSelectedReceipt] = useState<PurchaseReceiptDetail | null>(null);
  const [showManualModal, setShowManualModal] = useState(false);
  const [showOcrModal, setShowOcrModal] = useState(false);
  const [loading, setLoading] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const [recs, sups] = await Promise.all([
          window.electronAPI.purchasesGetReceipts(100),
          window.electronAPI.purchasesGetSuppliers(),
        ]);
        setReceipts(recs);
        setSuppliers(sups);
      }
    } catch (err) {
      console.error('Failed to load purchases:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const totalPurchases = receipts.reduce((sum, r) => sum + (r.totalAmount || 0), 0);
  const totalPayables = suppliers.reduce((sum, s) => sum + (s.balance > 0 ? s.balance : 0), 0);

  const filtered = receipts.filter((r) =>
    r.receiptNumber.toLowerCase().includes(search.toLowerCase()) ||
    r.supplierName.toLowerCase().includes(search.toLowerCase()) ||
    (r.notes && r.notes.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '16px', padding: '16px', overflowY: 'auto' }}>
      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
        <div style={{
          backgroundColor: 'var(--color-bg-surface)',
          borderRadius: '8px',
          padding: '16px',
          border: '1px solid var(--color-border)',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}>
          <span style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>إجمالي المشتريات المسجلة</span>
          <span style={{ fontSize: '24px', fontWeight: 'bold', color: 'var(--color-accent)' }} id="kpi-total-purchases">
            {totalPurchases.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} د.ج
          </span>
          <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>مجموع سندات التوريد المعتمدة</span>
        </div>

        <div style={{
          backgroundColor: 'var(--color-bg-surface)',
          borderRadius: '8px',
          padding: '16px',
          border: '1px solid var(--color-border)',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}>
          <span style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>مستحقات وديون الموردين (Payables)</span>
          <span style={{ fontSize: '24px', fontWeight: 'bold', color: totalPayables > 0 ? 'var(--color-danger)' : 'var(--color-success)' }} id="kpi-total-payables">
            {totalPayables.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} د.ج
          </span>
          <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>أرصدة الموردين في سجل الأستاذ</span>
        </div>

        <div style={{
          backgroundColor: 'var(--color-bg-surface)',
          borderRadius: '8px',
          padding: '16px',
          border: '1px solid var(--color-border)',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}>
          <span style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>عدد سندات التوريد</span>
          <span style={{ fontSize: '24px', fontWeight: 'bold', color: 'var(--color-text-main)' }} id="kpi-receipts-count">
            {receipts.length}
          </span>
          <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>عمليات استلام مخزني مكتملة</span>
        </div>
      </div>

      {/* Action Bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: 'var(--color-bg-surface)',
        padding: '12px 16px',
        borderRadius: '8px',
        border: '1px solid var(--color-border)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, maxWidth: '400px' }}>
          <input
            id="purchases-search-input"
            type="text"
            placeholder="بحث برقم السند، اسم المورد، أو فاتورة الشراء..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: '100%',
              padding: '8px 12px',
              backgroundColor: 'var(--color-bg-base)',
              border: '1px solid var(--color-border)',
              borderRadius: '6px',
              color: 'var(--color-text-main)',
              fontSize: '13px',
              fontFamily: 'inherit'
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            id="btn-open-invoice-ocr"
            onClick={() => setShowOcrModal(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              backgroundColor: 'var(--color-primary-light)',
              color: 'var(--color-text-main)',
              border: 'none',
              borderRadius: '6px',
              fontWeight: 600,
              fontSize: '13px',
              cursor: 'pointer'
            }}
          >
            <span>🔍</span>
            <span>مساعد فحص فواتير الشراء OCR</span>
          </button>

          <button
            id="btn-open-manual-receipt"
            onClick={() => setShowManualModal(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              backgroundColor: 'var(--color-accent)',
              color: 'var(--color-text-inverse)',
              border: 'none',
              borderRadius: '6px',
              fontWeight: 600,
              fontSize: '13px',
              cursor: 'pointer'
            }}
          >
            <span>➕</span>
            <span>سند توريد يدوي جديد</span>
          </button>
        </div>
      </div>

      {/* Receipts Table */}
      <div style={{
        flex: 1,
        backgroundColor: 'var(--color-bg-surface)',
        borderRadius: '8px',
        border: '1px solid var(--color-border)',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column'
      }}>
        <div style={{
          padding: '12px 16px',
          borderBottom: '1px solid var(--color-border)',
          fontWeight: 'bold',
          fontSize: '14px',
          color: 'var(--color-text-main)'
        }}>
          سجل سندات التوريد والمشتريات (Append-Only)
        </div>

        <div style={{ flex: 1, overflowY: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', textAlign: 'right' }}>
            <thead>
              <tr style={{ backgroundColor: 'var(--color-bg-base)', borderBottom: '1px solid var(--color-border)', color: 'var(--color-text-muted)' }}>
                <th style={{ padding: '10px 14px' }}>رقم السند</th>
                <th style={{ padding: '10px 14px' }}>التاريخ والوقت</th>
                <th style={{ padding: '10px 14px' }}>المورد</th>
                <th style={{ padding: '10px 14px' }}>مرجع الفاتورة</th>
                <th style={{ padding: '10px 14px' }}>عدد المواد</th>
                <th style={{ padding: '10px 14px' }}>المبلغ الإجمالي (TTC)</th>
                <th style={{ padding: '10px 14px' }}>المدفوع</th>
                <th style={{ padding: '10px 14px' }}>طريقة الدفع</th>
                <th style={{ padding: '10px 14px', textAlign: 'center' }}>الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '30px', color: 'var(--color-text-muted)' }}>
                    جاري تحميل سجل المشتريات...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '40px', color: 'var(--color-text-muted)' }}>
                    لا توجد سندات توريد مسجلة حتى الآن.
                  </td>
                </tr>
              ) : (
                filtered.map((rec) => (
                  <tr
                    key={rec.id}
                    id={`receipt-row-${rec.id}`}
                    style={{
                      borderBottom: '1px solid var(--color-border)',
                      backgroundColor: 'transparent',
                      transition: 'background-color 0.15s'
                    }}
                  >
                    <td style={{ padding: '10px 14px', fontWeight: 'bold', color: 'var(--color-accent)' }}>
                      {rec.receiptNumber}
                    </td>
                    <td style={{ padding: '10px 14px', color: 'var(--color-text-muted)' }}>
                      {rec.receiptDate}
                    </td>
                    <td style={{ padding: '10px 14px', fontWeight: 600 }}>
                      {rec.supplierName}
                    </td>
                    <td style={{ padding: '10px 14px', color: 'var(--color-text-muted)' }}>
                      {rec.notes || '-'}
                    </td>
                    <td style={{ padding: '10px 14px', textAlign: 'center' }}>
                      <span style={{
                        padding: '2px 8px',
                        backgroundColor: 'var(--color-table-row-alt)',
                        borderRadius: '4px',
                        fontWeight: 600
                      }}>
                        {rec.itemsCount}
                      </span>
                    </td>
                    <td style={{ padding: '10px 14px', fontWeight: 'bold', color: 'var(--color-text-main)' }}>
                      {(rec.totalAmount || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2 })} د.ج
                    </td>
                    <td style={{ padding: '10px 14px', color: 'var(--color-success)' }}>
                      {(rec.totalAmount || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2 })} د.ج
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{
                        padding: '2px 8px',
                        borderRadius: '4px',
                        fontSize: '11px',
                        fontWeight: 600,
                        backgroundColor: 'rgba(245, 158, 11, 0.15)',
                        color: 'var(--color-accent)'
                      }}>
                        آجل (حساب المورد)
                      </span>
                    </td>
                    <td style={{ padding: '10px 14px', textAlign: 'center' }}>
                      <button
                        onClick={() => setSelectedReceipt(rec)}
                        style={{
                          padding: '4px 10px',
                          backgroundColor: 'var(--color-bg-hover)',
                          color: 'var(--color-text-main)',
                          border: '1px solid var(--color-border)',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '12px'
                        }}
                      >
                        تفاصيل
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manual Receipt Modal */}
      {showManualModal && (
        <PurchaseReceiptModal
          cashierId={cashierId}
          onClose={() => setShowManualModal(false)}
          onSuccess={() => {
            setShowManualModal(false);
            loadData();
          }}
        />
      )}

      {/* Invoice OCR Assistant Modal */}
      {showOcrModal && (
        <InvoiceOcrModal
          cashierId={cashierId}
          onClose={() => setShowOcrModal(false)}
          onSuccess={() => {
            setShowOcrModal(false);
            loadData();
          }}
        />
      )}

      {/* Selected Receipt Detail Modal */}
      {selectedReceipt && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.75)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '20px'
        }}>
          <div style={{
            backgroundColor: 'var(--color-bg-surface)',
            borderRadius: '8px',
            border: '1px solid var(--color-border)',
            width: '600px',
            maxWidth: '100%',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            padding: '20px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--color-border)', paddingBottom: '10px' }}>
              <h3 style={{ margin: 0, fontSize: '16px', color: 'var(--color-accent)' }}>
                تفاصيل سند التوريد {selectedReceipt.receiptNumber}
              </h3>
              <button
                onClick={() => setSelectedReceipt(null)}
                style={{ background: 'none', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer', fontSize: '16px' }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px', fontSize: '13px' }}>
              <div><strong>المورد:</strong> {selectedReceipt.supplierName}</div>
              <div><strong>التاريخ:</strong> {selectedReceipt.receiptDate}</div>
              <div><strong>إجمالي السند:</strong> {(selectedReceipt.totalAmount || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2 })} د.ج</div>
              <div><strong>أمين المخزن / الكاشير:</strong> {selectedReceipt.cashierName || 'المدير العام'}</div>
            </div>

            {selectedReceipt.notes && (
              <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', backgroundColor: 'var(--color-bg-base)', padding: '10px', borderRadius: '6px' }}>
                <strong>ملاحظات:</strong> {selectedReceipt.notes}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '10px' }}>
              <button
                onClick={() => setSelectedReceipt(null)}
                style={{
                  padding: '8px 20px',
                  backgroundColor: 'var(--color-accent)',
                  color: 'var(--color-text-inverse)',
                  border: 'none',
                  borderRadius: '6px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
