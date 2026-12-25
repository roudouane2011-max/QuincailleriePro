import React, { useState, useEffect } from 'react';
import { History, X, FileText, ArrowDownRight, ArrowUpRight, AlertCircle, RefreshCw } from 'lucide-react';
import { SupplierDetail, SupplierLedgerEntry } from '../../preload/electron-api';

interface SupplierLedgerModalProps {
  supplier: SupplierDetail;
  onClose: () => void;
}

export const SupplierLedgerModal: React.FC<SupplierLedgerModalProps> = ({ supplier, onClose }) => {
  const [entries, setEntries] = useState<SupplierLedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const loadLedger = async () => {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const list = await window.electronAPI.purchasesGetSupplierLedger(supplier.id);
        setEntries(list);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLedger();
  }, [supplier.id]);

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
        backgroundColor: 'rgba(6, 10, 20, 0.85)',
        backdropFilter: 'blur(8px)',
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
          width: '840px',
          maxHeight: '90vh',
          backgroundColor: 'var(--color-bg-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: '16px',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.6)',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '18px 24px',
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
                backgroundColor: 'rgba(59, 130, 246, 0.15)',
                color: 'var(--color-primary-light)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <FileText size={22} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                سجل الأستاذ وكشف حساب المورد (Supplier Ledger)
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--color-text-muted)' }}>
                {supplier.name} • الرصيد الحالي المستحق: <strong style={{ color: 'var(--color-accent)' }}>{formatMoney(supplier.balance)}</strong>
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              onClick={loadLedger}
              title="تحديث"
              style={{
                background: 'none',
                border: '1px solid var(--color-border)',
                borderRadius: '6px',
                padding: '6px',
                color: 'var(--color-text-muted)',
                cursor: 'pointer',
              }}
            >
              <RefreshCw size={15} />
            </button>
            <button
              id="btn-close-supplier-ledger"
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
        </div>

        {/* Table Content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 24px' }}>
          {loading ? (
            <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--color-text-muted)' }}>
              جاري تحميل قيود الأستاذ...
            </div>
          ) : entries.length === 0 ? (
            <div
              style={{
                padding: '40px 20px',
                textAlign: 'center',
                backgroundColor: 'var(--color-bg-surface)',
                borderRadius: '8px',
                color: 'var(--color-text-muted)',
              }}
            >
              لا توجد أي قيود أستاذ مسجلة لهذا المورد حتى الآن
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr
                  style={{
                    backgroundColor: 'var(--color-bg-surface)',
                    borderBottom: '1px solid var(--color-border)',
                    color: 'var(--color-text-muted)',
                    textAlign: 'right',
                  }}
                >
                  <th style={{ padding: '10px 12px' }}>التاريخ والوقت</th>
                  <th style={{ padding: '10px 12px' }}>نوع القيد</th>
                  <th style={{ padding: '10px 12px' }}>المرجع</th>
                  <th style={{ padding: '10px 12px' }}>البيان / الملاحظات</th>
                  <th style={{ padding: '10px 12px', textAlign: 'left' }}>المبلغ</th>
                  <th style={{ padding: '10px 12px', textAlign: 'left' }}>الرصيد التراكمي</th>
                  <th style={{ padding: '10px 12px', textAlign: 'center' }}>المسؤول</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e, idx) => {
                  const isPurchase = e.entryType === 'PURCHASE';
                  const isAdjustment = e.entryType === 'ADJUSTMENT';
                  
                  let badgeBg = 'rgba(16, 185, 129, 0.15)';
                  let badgeColor = 'var(--color-success)';
                  let badgeLabel = 'تسديد دفعة (سداد)';
                  let amountPrefix = '-';
                  let amountColor = 'var(--color-success)';

                  if (isPurchase) {
                    badgeBg = 'rgba(239, 68, 68, 0.15)';
                    badgeColor = 'var(--color-danger)';
                    badgeLabel = 'فاتورة شراء (استحقاق)';
                    amountPrefix = '+';
                    amountColor = 'var(--color-danger)';
                  } else if (isAdjustment) {
                    badgeBg = 'rgba(168, 85, 247, 0.15)';
                    badgeColor = 'var(--color-primary-lighter)';
                    badgeLabel = 'تسوية رسم TVA 19%';
                    amountPrefix = '+';
                    amountColor = 'var(--color-primary-lighter)';
                  }

                  return (
                    <tr
                      key={e.id}
                      style={{
                        borderBottom: '1px solid var(--color-border)',
                        backgroundColor: idx % 2 === 0 ? 'transparent' : 'var(--color-table-row-alt)',
                      }}
                    >
                      <td style={{ padding: '10px 12px', color: 'var(--color-text-muted)' }}>{e.createdAt}</td>
                      <td style={{ padding: '10px 12px' }}>
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: '4px',
                            fontSize: '11px',
                            fontWeight: 700,
                            backgroundColor: badgeBg,
                            color: badgeColor,
                          }}
                        >
                          {badgeLabel}
                        </span>
                      </td>
                      <td style={{ padding: '10px 12px', fontFamily: 'monospace', fontWeight: 600, color: 'var(--color-text-main)' }}>
                        {e.referenceNumber || `#${e.id}`}
                      </td>
                      <td style={{ padding: '10px 12px', color: 'var(--color-text-main)' }}>{e.notes}</td>
                      <td style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 700, color: amountColor, direction: 'ltr' }}>
                        {amountPrefix}{formatMoney(e.amount)}
                      </td>
                      <td style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 800, color: 'var(--color-accent)', direction: 'ltr' }}>
                        {formatMoney(e.runningBalance)}
                      </td>
                      <td style={{ padding: '10px 12px', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                        {e.cashierName}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '12px 24px',
            backgroundColor: 'var(--color-bg-surface)',
            borderTop: '1px solid var(--color-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '12px',
          }}
        >
          <span style={{ color: 'var(--color-text-muted)' }}>
            نظام SCF: سجل الأستاذ غير قابل للتعديل أو الحذف (Append-only Ledger).
          </span>
          <button
            onClick={onClose}
            style={{
              padding: '6px 16px',
              borderRadius: '6px',
              border: '1px solid var(--color-border)',
              backgroundColor: 'var(--color-bg-surface)',
              color: 'var(--color-text-main)',
              cursor: 'pointer',
            }}
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
