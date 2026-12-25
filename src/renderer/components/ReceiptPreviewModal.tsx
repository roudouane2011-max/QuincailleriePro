import React, { useState, useEffect } from 'react';
import { Printer, Check, Copy, X, FileText, Code2 } from 'lucide-react';
import QRCode from 'qrcode';
import { ThermalReceiptPayload } from '../../preload/electron-api';

interface ReceiptPreviewModalProps {
  receipt: ThermalReceiptPayload;
  escposHex?: string;
  onClose: () => void;
}

export const ReceiptPreviewModal: React.FC<ReceiptPreviewModalProps> = ({
  receipt,
  escposHex,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'preview' | 'escpos'>('preview');
  const [copied, setCopied] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    const qrPayload = `SSP-INV|${receipt.invoiceNumber}|${receipt.totalNet.toFixed(2)}DZD|${(receipt.dateTime || new Date().toISOString()).slice(0, 10)}|${receipt.storeNameAr || 'QuincailleriePro'}`;
    QRCode.toDataURL(qrPayload, {
      width: 110,
      margin: 1,
      color: { dark: '#0F172A', light: '#FFFFFF' }
    }).then(setQrDataUrl).catch(() => {});
  }, [receipt]);

  const handleCopyHex = () => {
    if (escposHex) {
      navigator.clipboard.writeText(escposHex);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handlePrintBrowser = () => {
    window.print();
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
        width: '480px',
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
              backgroundColor: 'rgba(37, 99, 235, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--color-primary)'
            }}>
              <Printer size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                وصل استلام حراري 80مم — {receipt.invoiceNumber}
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '11px', color: 'var(--color-text-muted)' }}>
                محاكاة بروتوكول ESC/POS والطباعة الميدانية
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
              padding: '6px',
              borderRadius: '6px'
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
              backgroundColor: activeTab === 'preview' ? 'var(--color-primary)' : 'transparent',
              color: activeTab === 'preview' ? 'var(--color-text-main)' : 'var(--color-text-muted)'
            }}
          >
            <FileText size={14} />
            معاينة الورقة الحرارية (Visual 80mm)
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
              backgroundColor: activeTab === 'escpos' ? 'var(--color-primary)' : 'transparent',
              color: activeTab === 'escpos' ? 'var(--color-text-main)' : 'var(--color-text-muted)'
            }}
          >
            <Code2 size={14} />
            أوامر ESC/POS الثنائية (Raw Commands)
          </button>
        </div>

        {/* Body content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
          {activeTab === 'preview' ? (
            /* Standard 80mm Thermal Paper conforming to Retail Master Law */
            <div id="thermal-receipt" style={{
              width: '320px',
              margin: '0 auto',
              backgroundColor: '#FFFFFF',
              color: '#0F172A',
              padding: '18px 16px',
              borderRadius: '8px',
              boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
              fontSize: '11px',
              lineHeight: 1.45,
              direction: 'rtl',
              fontFamily: 'Almarai, system-ui, sans-serif'
            }}>
              <div style={{ textAlign: 'center', marginBottom: '8px' }}>
                <div style={{ fontSize: '16px', fontWeight: 800, color: '#0F172A' }}>
                  {receipt.storeNameAr || 'عقاقير ومواد بناء'}
                </div>
                {receipt.storeNameFr && (
                  <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 600 }}>
                    {receipt.storeNameFr}
                  </div>
                )}
                {receipt.phone && (
                  <div style={{ fontSize: '10px', color: '#475569', marginTop: '2px' }}>
                    الهاتف: {receipt.phone}
                  </div>
                )}
                {(receipt.rc || receipt.nif) && (
                  <div style={{ fontSize: '9px', color: '#64748B' }}>
                    RC: {receipt.rc || '—'} | NIF: {receipt.nif || '—'}
                  </div>
                )}
              </div>

              <div style={{ borderBottom: '1.5px dashed #CBD5E1', margin: '8px 0' }} />

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#334155' }}>
                <span>فاتورة: <strong style={{ color: '#0F172A' }}>{receipt.invoiceNumber}</strong></span>
                <span>{receipt.dateTime}</span>
              </div>
              {receipt.customerName && (
                <div style={{ fontSize: '10px', color: '#334155', marginTop: '2px' }}>
                  الزبون: <strong style={{ color: '#0F172A' }}>{receipt.customerName}</strong>
                </div>
              )}
              <div style={{ fontSize: '10px', color: '#334155' }}>
                البائع: <strong style={{ color: '#0F172A' }}>{receipt.cashierName}</strong>
              </div>

              <div style={{ borderBottom: '1.5px dashed #CBD5E1', margin: '8px 0' }} />

              {/* Items List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {receipt.items.map((item, idx) => (
                  <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ flex: 1, paddingLeft: '8px' }}>
                      <div style={{ fontWeight: 700, color: '#0F172A' }}>{item.name}</div>
                      <div style={{ fontSize: '10px', color: '#64748B' }}>
                        {item.qty} {item.unit} × {item.price.toFixed(2)} د.ج
                      </div>
                    </div>
                    <div style={{ fontWeight: 800, color: '#0F172A', whiteSpace: 'nowrap' }}>
                      {item.total.toFixed(2)} د.ج
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ borderBottom: '1.5px solid #0F172A', margin: '10px 0 6px' }} />

              {/* Totals */}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', fontWeight: 800, color: '#0F172A' }}>
                <span>المجموع الصافي:</span>
                <span>{receipt.totalNet.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} د.ج</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#475569', marginTop: '4px' }}>
                <span>طريقة الدفع:</span>
                <span style={{ fontWeight: 700, color: '#0F172A' }}>{receipt.paymentMethod}</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#475569' }}>
                <span>المبلغ المستلم:</span>
                <span>{receipt.amountPaid.toFixed(2)} د.ج</span>
              </div>

              {receipt.changeDue > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#059669', fontWeight: 800 }}>
                  <span>الصرف المتبقي:</span>
                  <span>{receipt.changeDue.toFixed(2)} د.ج</span>
                </div>
              )}

              {/* QR Code Verification Box */}
              {qrDataUrl && (
                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginTop: '12px',
                  paddingTop: '8px',
                  borderTop: '1.5px dashed #CBD5E1'
                }}>
                  <img src={qrDataUrl} alt="QR Code" style={{ width: '95px', height: '95px', display: 'block' }} />
                  <span style={{ fontSize: '9px', color: '#64748B', marginTop: '3px', fontWeight: 700 }}>
                    امسح الرمز للتحقق من الفاتورة
                  </span>
                </div>
              )}

              <div style={{ borderBottom: '1px dashed #CBD5E1', margin: '10px 0' }} />

              <div style={{ textAlign: 'center', fontSize: '9.5px', color: '#64748B', lineHeight: 1.3 }}>
                {receipt.footerText || 'شكراً لتعاملكم معنا — مرحباً بكم دائماً'}
              </div>
            </div>
          ) : (
            /* ESC/POS Raw buffer view */
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                  حجم بيانات ESC/POS الثنائية: <strong>{escposHex ? escposHex.length / 2 : 0} بايت</strong>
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
                value={escposHex || ''}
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
              <p style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginTop: '8px' }}>
                * يتضمن الرتل أوامر تهيئة الطابعة <code>ESC @</code>، والمحاذاة <code>ESC a</code>، وتضخيم الخط <code>GS !</code>، وأمر قطع الورق <code>GS V 66 0</code>.
              </p>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div style={{
          padding: '14px 20px',
          borderTop: '1px solid var(--color-border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px',
          backgroundColor: 'var(--color-bg-surface)'
        }}>
          <button
            onClick={handlePrintBrowser}
            style={{
              padding: '8px 18px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: '#059669',
              color: '#FFFFFF',
              fontFamily: 'Almarai, sans-serif',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <Printer size={16} />
            طباعة الإيصال عبر الطابعة [Ctrl+P]
          </button>
          <button
            onClick={onClose}
            style={{
              padding: '8px 18px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: 'var(--color-primary)',
              color: 'var(--color-text-main)',
              fontFamily: 'Almarai, sans-serif',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            إغلاق ومتابعة البيع [Esc]
          </button>
        </div>
      </div>
    </div>
  );
};
