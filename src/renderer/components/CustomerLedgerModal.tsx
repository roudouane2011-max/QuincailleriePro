import React, { useState, useEffect } from 'react';
import { BookOpen, X, ArrowDownRight, ArrowUpRight, Calendar, User, FileText } from 'lucide-react';
import { CustomerDetail, CustomerLedgerEntry } from '../../preload/electron-api';

interface CustomerLedgerModalProps {
  customer: CustomerDetail;
  onClose: () => void;
  onOpenSettleDebt: () => void;
}

export const CustomerLedgerModal: React.FC<CustomerLedgerModalProps> = ({
  customer,
  onClose,
  onOpenSettleDebt,
}) => {
  const [entries, setEntries] = useState<CustomerLedgerEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    if (window.electronAPI) {
      window.electronAPI.customersGetLedger(customer.id).then((data) => {
        setEntries(data);
        setLoading(false);
      }).catch((err) => {
        console.error(err);
        setLoading(false);
      });
    }
  }, [customer.id]);

  return (
    <div style={{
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
      fontFamily: 'Almarai, sans-serif'
    }}>
      <div style={{
        width: '780px',
        maxHeight: '90vh',
        backgroundColor: 'var(--color-bg-surface)',
        border: '1px solid var(--color-border)',
        borderRadius: '16px',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.6)',
        overflow: 'hidden'
      }}>
        {/* Header */}
        <div style={{
          padding: '18px 24px',
          borderBottom: '1px solid var(--color-border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          backgroundColor: 'var(--color-bg-surface)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '10px',
              backgroundColor: 'rgba(37, 99, 235, 0.15)',
              color: 'var(--color-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <BookOpen size={22} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                سجل الأستاذ وكشف الحساب — {customer.name}
              </h3>
              <p style={{ margin: '4px 0 0', fontSize: '11px', color: 'var(--color-text-muted)' }}>
                توثيق محاسبي غير قابل للتعديل المباشر (SCF Ledger Immutability)
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--color-text-muted)',
              cursor: 'pointer',
              padding: '6px'
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Customer Balance Banner */}
        <div style={{
          padding: '16px 24px',
          backgroundColor: 'rgba(255, 255, 255, 0.02)',
          borderBottom: '1px solid var(--color-border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div style={{ display: 'flex', gap: '20px' }}>
            <div>
              <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>الدين الحالي المستحق:</div>
              <div style={{
                fontSize: '22px',
                fontWeight: 900,
                color: customer.balance > 0 ? 'var(--color-danger-light)' : 'var(--color-success)',
                marginTop: '2px'
              }}>
                {customer.balance.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} د.ج
              </div>
            </div>

            <div style={{ borderRight: '1px solid var(--color-border)', paddingRight: '20px' }}>
              <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>سقف الائتمان المسموح:</div>
              <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--color-text-main)', marginTop: '4px' }}>
                {customer.creditLimit.toLocaleString('fr-FR')} د.ج
              </div>
            </div>

            <div style={{ borderRight: '1px solid var(--color-border)', paddingRight: '20px' }}>
              <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>إجمالي المشتريات / المدفوعات:</div>
              <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginTop: '4px' }}>
                شراء: <strong>{customer.totalPurchases.toLocaleString('fr-FR')} د.ج</strong> | سداد: <strong>{customer.totalPayments.toLocaleString('fr-FR')} د.ج</strong>
              </div>
            </div>
          </div>

          {customer.balance > 0 && (
            <button
              onClick={() => {
                onClose();
                onOpenSettleDebt();
              }}
              style={{
                padding: '8px 16px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: 'var(--color-accent)',
                color: 'var(--color-text-inverse)',
                fontWeight: 800,
                fontSize: '12px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              تسديد دين / سند قبض [F5]
            </button>
          )}
        </div>

        {/* Ledger Entries Table */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 24px' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '30px', color: 'var(--color-text-muted)' }}>
              جارٍ تحميل قيود سجل الأستاذ...
            </div>
          ) : entries.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '30px', color: 'var(--color-text-muted)' }}>
              لا توجد قيود مسجلة في حساب هذا الزبون حتى الآن.
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'right' }}>
              <thead>
                <tr style={{ borderBottom: '1.5px solid var(--color-border)', color: 'var(--color-text-muted)' }}>
                  <th style={{ padding: '10px 8px' }}>التاريخ والوقت</th>
                  <th style={{ padding: '10px 8px' }}>نوع العملية</th>
                  <th style={{ padding: '10px 8px' }}>رقم السند / الفاتورة</th>
                  <th style={{ padding: '10px 8px', textAlign: 'left' }}>المبلغ (د.ج)</th>
                  <th style={{ padding: '10px 8px', textAlign: 'left' }}>الرصيد الجاري</th>
                  <th style={{ padding: '10px 8px' }}>البيان / الملاحظات</th>
                  <th style={{ padding: '10px 8px' }}>المسؤول</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => {
                  const isPayment = entry.entryType === 'PAYMENT';
                  return (
                    <tr key={entry.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                      <td style={{ padding: '10px 8px', color: 'var(--color-text-muted)', whiteSpace: 'nowrap' }}>
                        {entry.createdAt.substring(0, 16)}
                      </td>
                      <td style={{ padding: '10px 8px' }}>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '2px 8px',
                          borderRadius: '4px',
                          fontSize: '11px',
                          fontWeight: 700,
                          backgroundColor: isPayment ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                          color: isPayment ? 'var(--color-success)' : 'var(--color-danger-light)'
                        }}>
                          {isPayment ? <ArrowDownRight size={12} /> : <ArrowUpRight size={12} />}
                          {isPayment ? 'سند قبض / تسديد' : 'فاتورة بيع آجل'}
                        </span>
                      </td>
                      <td style={{ padding: '10px 8px', fontWeight: 700, color: 'var(--color-text-main)' }}>
                        {entry.referenceNumber}
                      </td>
                      <td style={{
                        padding: '10px 8px',
                        textAlign: 'left',
                        fontWeight: 800,
                        color: isPayment ? 'var(--color-success)' : 'var(--color-danger-light)'
                      }}>
                        {isPayment ? '-' : '+'}{Math.abs(entry.amount).toLocaleString('fr-FR', { minimumFractionDigits: 2 })}
                      </td>
                      <td style={{ padding: '10px 8px', textAlign: 'left', fontWeight: 800, color: 'var(--color-accent)' }}>
                        {entry.runningBalance.toLocaleString('fr-FR', { minimumFractionDigits: 2 })}
                      </td>
                      <td style={{ padding: '10px 8px', color: 'var(--color-text-main)' }}>
                        {entry.notes}
                      </td>
                      <td style={{ padding: '10px 8px', color: 'var(--color-text-muted)', fontSize: '11px' }}>
                        {entry.cashierName}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer */}
        <div style={{
          padding: '14px 24px',
          borderTop: '1px solid var(--color-border)',
          display: 'flex',
          justifyContent: 'flex-end',
          backgroundColor: 'var(--color-bg-surface)'
        }}>
          <button
            onClick={onClose}
            style={{
              padding: '8px 20px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: 'var(--color-primary)',
              color: 'var(--color-text-main)',
              fontWeight: 700,
              fontSize: '13px',
              cursor: 'pointer'
            }}
          >
            إغلاق [Esc]
          </button>
        </div>
      </div>
    </div>
  );
};
