import React, { useState, useEffect } from 'react';
import { Clock, X, ShoppingCart, Trash2, ArrowRight, AlertCircle, RefreshCw, CheckCircle2 } from 'lucide-react';
import { ParkedSaleDetail } from '../../preload/electron-api';

interface ParkedSalesModalProps {
  onClose: () => void;
  onRecall: (parkId: number) => void;
}

export const ParkedSalesModal: React.FC<ParkedSalesModalProps> = ({ onClose, onRecall }) => {
  const [parkedSales, setParkedSales] = useState<ParkedSaleDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSales = async () => {
    setLoading(true);
    setError(null);
    try {
      if (window.electronAPI) {
        const list = await window.electronAPI.posGetParkedSales();
        setParkedSales(list);
      }
    } catch (err: any) {
      setError(err?.message || 'تعذر جلب الفواتير المعلقة');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSales();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`هل أنت متأكد من إلغاء وحذف الفاتورة المعلقة: "${name}"؟`)) {
      return;
    }
    try {
      if (window.electronAPI) {
        const res = await window.electronAPI.posDeleteParkedSale(id);
        if (res.success) {
          loadSales();
        } else {
          setError(res.error || 'فشل حذف الفاتورة المعلقة');
        }
      }
    } catch (err: any) {
      setError(err?.message || 'حدث خطأ أثناء الحذف');
    }
  };

  const formatMoney = (val: number) => {
    return val.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' د.ج';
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
          width: '780px',
          maxHeight: '85vh',
          backgroundColor: 'var(--color-bg-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: '16px',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.6)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '18px 24px',
            backgroundColor: 'var(--color-bg-surface)',
            borderBottom: '1px solid var(--color-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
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
              <Clock size={22} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                الفواتير المعلقة في قائمة الانتظار [F7]
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--color-text-muted)' }}>
                استرجاع أو إدارة التذاكر المحفوظة مؤقتاً دون التأثير على حركة المخزون
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              onClick={loadSales}
              title="تحديث القائمة"
              style={{
                background: 'none',
                border: '1px solid var(--color-border)',
                borderRadius: '6px',
                padding: '6px',
                color: 'var(--color-text-muted)',
                cursor: 'pointer',
              }}
            >
              <RefreshCw size={16} />
            </button>
            <button
              id="btn-close-parked-modal"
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

        {/* Content Body */}
        <div style={{ padding: '20px 24px', flex: 1, overflowY: 'auto' }}>
          {error && (
            <div
              style={{
                padding: '12px 16px',
                marginBottom: '16px',
                borderRadius: '8px',
                backgroundColor: 'rgba(239, 68, 68, 0.15)',
                border: '1px solid var(--color-danger)',
                color: 'var(--color-danger)',
                fontSize: '13px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <AlertCircle size={16} />
              {error}
            </div>
          )}

          {loading ? (
            <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--color-text-muted)' }}>
              جاري تحميل الفواتير المعلقة...
            </div>
          ) : parkedSales.length === 0 ? (
            <div
              style={{
                padding: '50px 20px',
                textAlign: 'center',
                backgroundColor: 'var(--color-bg-surface)',
                borderRadius: '12px',
                border: '1px dashed var(--color-border)',
                color: 'var(--color-text-muted)',
              }}
            >
              <Clock size={48} style={{ opacity: 0.3, marginBottom: '12px' }} />
              <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--color-text-main)' }}>
                لا توجد أي فواتير معلقة حالياً
              </div>
              <p style={{ margin: '6px 0 0', fontSize: '12px' }}>
                يمكنك تعليق أي سلة نشطة في نقطة البيع بالضغط على المفتاح <strong>[F6]</strong> لتفريغ الشاشة لزبون آخر.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {parkedSales.map((sale) => {
                let itemsList: any[] = [];
                try {
                  itemsList = JSON.parse(sale.cartJson);
                } catch {}

                return (
                  <div
                    key={sale.id}
                    id={`parked-ticket-${sale.id}`}
                    style={{
                      padding: '16px',
                      borderRadius: '10px',
                      backgroundColor: 'var(--color-bg-surface)',
                      border: '1px solid var(--color-border)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span
                            style={{
                              fontSize: '15px',
                              fontWeight: 800,
                              color: 'var(--color-text-main)',
                            }}
                          >
                            {sale.parkName}
                          </span>
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: '4px',
                              fontSize: '11px',
                              fontWeight: 700,
                              backgroundColor: 'rgba(245, 158, 11, 0.15)',
                              color: 'var(--color-accent)',
                            }}
                          >
                            معلقة
                          </span>
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginTop: '4px' }}>
                          الزبون: <strong style={{ color: 'var(--color-text-main)' }}>{sale.customerName}</strong> • وقت التعليق: {sale.parkedAt} • الكاشير: {sale.cashierName}
                        </div>
                      </div>

                      <div style={{ textAlign: 'left' }}>
                        <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--color-accent)' }}>
                          {formatMoney(sale.totalAmount)}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                          {sale.itemCount} مواد بالسلة
                        </div>
                      </div>
                    </div>

                    {/* Preview of Cart Items */}
                    <div
                      style={{
                        padding: '8px 12px',
                        borderRadius: '6px',
                        backgroundColor: 'var(--color-bg-surface)',
                        border: '1px solid var(--color-border)',
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '6px',
                        fontSize: '11px',
                      }}
                    >
                      {itemsList.map((item: any, idx: number) => (
                        <span
                          key={idx}
                          style={{
                            padding: '3px 8px',
                            borderRadius: '4px',
                            backgroundColor: 'var(--color-bg-surface)',
                            border: '1px solid var(--color-border)',
                            color: 'var(--color-text-muted)',
                          }}
                        >
                          {item.quantity}x {item.productName}
                        </span>
                      ))}
                    </div>

                    {/* Actions */}
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '4px' }}>
                      <button
                        onClick={() => handleDelete(sale.id, sale.parkName)}
                        style={{
                          padding: '7px 12px',
                          borderRadius: '6px',
                          border: '1px solid rgba(239, 68, 68, 0.3)',
                          backgroundColor: 'rgba(239, 68, 68, 0.1)',
                          color: 'var(--color-danger)',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                      >
                        <Trash2 size={14} />
                        إلغاء التذكرة
                      </button>

                      <button
                        id={`btn-recall-ticket-${sale.id}`}
                        onClick={() => onRecall(sale.id)}
                        style={{
                          padding: '7px 18px',
                          borderRadius: '6px',
                          border: 'none',
                          backgroundColor: 'var(--color-accent)',
                          color: 'var(--color-text-inverse)',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                      >
                        <ShoppingCart size={15} />
                        استرجاع إلى السلة وتفعيل البيع [Enter]
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '12px 24px',
            backgroundColor: 'var(--color-bg-surface)',
            borderTop: '1px solid var(--color-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '12px',
            color: 'var(--color-text-muted)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <CheckCircle2 size={14} color='var(--color-success)' />
            <span>نظام SCF: تعليق الفواتير لا يقتطع المخزون ولا ينشئ قيوداً مالية حتى إتمام الدفع.</span>
          </div>

          <button
            onClick={onClose}
            style={{
              padding: '6px 16px',
              borderRadius: '6px',
              border: '1px solid var(--color-border)',
              backgroundColor: 'var(--color-bg-surface)',
              color: 'var(--color-text-main)',
              cursor: 'pointer',
              fontSize: '12px',
            }}
          >
            إغلاق [Esc]
          </button>
        </div>
      </div>
    </div>
  );
};
