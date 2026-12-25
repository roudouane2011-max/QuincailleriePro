import React, { useState } from 'react';
import { Printer, Check, Copy, X, FileText, Code2 } from 'lucide-react';
import { VoucherReceiptPayload } from '../../preload/electron-api';

interface VoucherPreviewModalProps {
  voucher: VoucherReceiptPayload;
  rawHex?: string;
  onClose: () => void;
}

export const VoucherPreviewModal: React.FC<VoucherPreviewModalProps> = ({
  voucher,
  rawHex,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'preview' | 'escpos'>('preview');
  const [copied, setCopied] = useState(false);

  const handleCopyHex = () => {
    if (rawHex) {
      navigator.clipboard.writeText(rawHex);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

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
        width: '460px',
        maxHeight: '90vh',
        backgroundColor: 'var(--color-bg-surface)',
        border: '1px solid var(--color-border)',
        borderRadius: '16px',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.6)'
      }}>
        {/* Header */}
        <div style={{
          padding: '16px 20px',
          borderBottom: '1px solid var(--color-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              backgroundColor: 'rgba(245, 158, 11, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--color-accent)'
            }}>
              <Printer size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                سند قبض نقدي رسمي — {voucher.voucherNumber}
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '11px', color: 'var(--color-text-muted)' }}>
                محاكاة بروتوكول ESC/POS وإيصال الخزينة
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
            <X size={18} />
          </button>
        </div>

        {/* Tab switcher */}
        <div style={{
          display: 'flex',
          padding: '8px 20px',
          gap: '8px',
          borderBottom: '1px solid var(--color-border)',
          backgroundColor: 'var(--color-bg-surface)'
        }}>
          <button
            onClick={() => setActiveTab('preview')}
            style={{
              padding: '6px 14px',
              borderRadius: '6px',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              border: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: activeTab === 'preview' ? 'var(--color-accent)' : 'transparent',
              color: activeTab === 'preview' ? 'var(--color-text-inverse)' : 'var(--color-text-muted)'
            }}
          >
            <FileText size={14} />
            معاينة سند القبض الحراري (80mm)
          </button>
          <button
            onClick={() => setActiveTab('escpos')}
            style={{
              padding: '6px 14px',
              borderRadius: '6px',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              border: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: activeTab === 'escpos' ? 'var(--color-accent)' : 'transparent',
              color: activeTab === 'escpos' ? 'var(--color-text-inverse)' : 'var(--color-text-muted)'
            }}
          >
            <Code2 size={14} />
            أوامر ESC/POS الثنائية
          </button>
        </div>

        {/* Body content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
          {activeTab === 'preview' ? (
            <div style={{
              width: '320px',
              margin: '0 auto',
              backgroundColor: 'var(--color-text-main)',
              color: 'var(--color-text-main)',
              padding: '18px 16px',
              borderRadius: '6px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.25)',
              fontSize: '11px',
              lineHeight: 1.4
            }}>
              <div style={{ textAlign: 'center', marginBottom: '8px' }}>
                <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--color-text-inverse)' }}>
                  {voucher.storeNameAr}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', fontWeight: 600 }}>
                  {voucher.storeNameFr}
                </div>
                <div style={{ fontSize: '10px', color: 'var(--color-text-muted)', marginTop: '2px' }}>
                  الهاتف: {voucher.phone} | RC: {voucher.rc}
                </div>
                <div style={{
                  display: 'inline-block',
                  backgroundColor: 'var(--color-text-main)',
                  color: 'var(--color-text-main)',
                  padding: '3px 10px',
                  borderRadius: '4px',
                  fontWeight: 800,
                  fontSize: '11px',
                  marginTop: '6px'
                }}>
                  سند قبض نقدي / REÇU DE PAIEMENT
                </div>
              </div>

              <div style={{ borderBottom: '1px dashed var(--color-text-muted)', margin: '8px 0' }} />

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: 'var(--color-text-secondary)' }}>
                <span>سند رقم: <strong>{voucher.voucherNumber}</strong></span>
                <span>{voucher.dateTime.substring(0, 16)}</span>
              </div>
              <div style={{ fontSize: '10px', color: 'var(--color-text-secondary)', marginTop: '3px' }}>
                الزبون: <strong>{voucher.customerName}</strong>
              </div>
              <div style={{ fontSize: '10px', color: 'var(--color-text-secondary)' }}>
                أمين الصندوق: <strong>{voucher.cashierName}</strong>
              </div>

              <div style={{ borderBottom: '1px dashed var(--color-text-muted)', margin: '8px 0' }} />

              {/* Settlement Accounting Breakdown */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '11px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-text-muted)' }}>
                  <span>الدين السابق المستحق:</span>
                  <span>{voucher.previousBalance.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} د.ج</span>
                </div>

                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '6px 8px',
                  backgroundColor: 'var(--color-success-subtle)',
                  borderRadius: '4px',
                  border: '1px solid var(--color-success-subtle)',
                  color: 'var(--color-success-border)',
                  fontWeight: 800,
                  fontSize: '13px'
                }}>
                  <span>المبلغ المقبوض نقداً:</span>
                  <span>{voucher.amountPaid.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} د.ج</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, color: 'var(--color-text-main)', marginTop: '2px' }}>
                  <span>الدين المتبقي الحالي:</span>
                  <span>{voucher.newBalance.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} د.ج</span>
                </div>

                <div style={{ fontSize: '10px', color: 'var(--color-text-muted)', marginTop: '2px' }}>
                  طريقة الدفع: <strong>{voucher.paymentMethod}</strong>
                </div>
              </div>

              <div style={{ borderBottom: '1px dashed var(--color-text-muted)', margin: '10px 0' }} />

              <div style={{ textAlign: 'center', fontSize: '9px', color: 'var(--color-text-muted)', lineHeight: 1.3 }}>
                تم قيد هذا السند في سجل الأستاذ للزبون وحساب الصندوق بنظام SCF غير القابل للتعديل
              </div>
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                  حجم بيانات ESC/POS: <strong>{rawHex ? rawHex.length / 2 : 0} بايت</strong>
                </span>
                <button
                  onClick={handleCopyHex}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '6px',
                    border: '1px solid var(--color-border)',
                    backgroundColor: 'var(--color-bg-surface)',
                    color: 'var(--color-text-main)',
                    fontSize: '11px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  {copied ? <Check size={12} color='var(--color-success)' /> : <Copy size={12} />}
                  {copied ? 'تم النسخ' : 'نسخ Hex'}
                </button>
              </div>
              <textarea
                readOnly
                value={rawHex || ''}
                rows={12}
                style={{
                  width: '100%',
                  backgroundColor: 'var(--color-bg-base)',
                  border: '1px solid var(--color-border)',
                  borderRadius: '8px',
                  color: 'var(--color-accent)',
                  fontFamily: 'Consolas, monospace',
                  fontSize: '11px',
                  padding: '10px',
                  boxSizing: 'border-box',
                  resize: 'none'
                }}
              />
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{
          padding: '14px 20px',
          borderTop: '1px solid var(--color-border)',
          display: 'flex',
          justifyContent: 'flex-end',
          backgroundColor: 'var(--color-bg-surface)'
        }}>
          <button
            onClick={onClose}
            style={{
              padding: '8px 18px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: 'var(--color-primary)',
              color: 'var(--color-text-main)',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            إغلاق ومتابعة العمل [Esc]
          </button>
        </div>
      </div>
    </div>
  );
};
