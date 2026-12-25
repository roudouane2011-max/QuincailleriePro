import React, { useState, useEffect } from 'react';
import { History, X, ArrowDownRight, ArrowUpRight, SlidersHorizontal } from 'lucide-react';
import { StockMovementDetail } from '../../preload/electron-api';

interface StockMovementsModalProps {
  productId?: number;
  productName?: string;
  onClose: () => void;
}

export const StockMovementsModal: React.FC<StockMovementsModalProps> = ({
  productId,
  productName,
  onClose,
}) => {
  const [movements, setMovements] = useState<StockMovementDetail[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (window.electronAPI) {
      window.electronAPI.inventoryGetMovements({ productId, limit: 100 }).then((data) => {
        setMovements(data);
        setLoading(false);
      }).catch((err) => {
        console.error(err);
        setLoading(false);
      });
    }
  }, [productId]);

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
        width: '820px',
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
          padding: '16px 24px',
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
              <History size={22} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                سجل حركات المخزون والمواد (Stock Movements Audit)
              </h3>
              <p style={{ margin: '4px 0 0', fontSize: '11px', color: 'var(--color-text-muted)' }}>
                {productName ? `تتبع حركات السلعة: ${productName}` : 'توثيق الحركات غير القابلة للحذف لجميع المواد'}
              </p>
            </div>
          </div>

          <button
            id="btn-close-movements-modal"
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

        {/* Movements Table */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 24px' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '30px', color: 'var(--color-text-muted)' }}>
              جارٍ تحميل سجل الحركات...
            </div>
          ) : movements.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '30px', color: 'var(--color-text-muted)' }}>
              لا توجد حركات مخزون مسجلة بعد.
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'right' }}>
              <thead>
                <tr style={{ borderBottom: '1.5px solid var(--color-border)', color: 'var(--color-text-muted)' }}>
                  <th style={{ padding: '10px 8px' }}>التاريخ والوقت</th>
                  <th style={{ padding: '10px 8px' }}>السلعة</th>
                  <th style={{ padding: '10px 8px' }}>نوع الحركة</th>
                  <th style={{ padding: '10px 8px', textAlign: 'left' }}>الكمية</th>
                  <th style={{ padding: '10px 8px', textAlign: 'center' }}>المخزون (قبل ← بعد)</th>
                  <th style={{ padding: '10px 8px' }}>السبب / الملاحظات</th>
                  <th style={{ padding: '10px 8px' }}>المسؤول</th>
                </tr>
              </thead>
              <tbody>
                {movements.map((m) => {
                  const isSale = m.movementType === 'SALE';
                  const isAdjustment = m.movementType === 'ADJUSTMENT';
                  const isPositive = m.quantity > 0;

                  return (
                    <tr key={m.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                      <td style={{ padding: '10px 8px', color: 'var(--color-text-muted)', whiteSpace: 'nowrap' }}>
                        {m.createdAt.substring(0, 16)}
                      </td>
                      <td style={{ padding: '10px 8px', fontWeight: 700, color: 'var(--color-text-main)' }}>
                        <div>{m.productName}</div>
                        <span style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>{m.productRef}</span>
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
                          backgroundColor: isSale 
                            ? 'rgba(239, 68, 68, 0.15)' 
                            : (isAdjustment ? 'rgba(245, 158, 11, 0.15)' : 'rgba(16, 185, 129, 0.15)'),
                          color: isSale ? 'var(--color-danger-light)' : (isAdjustment ? 'var(--color-accent)' : 'var(--color-success)')
                        }}>
                          {isSale && <ArrowDownRight size={12} />}
                          {isAdjustment && <SlidersHorizontal size={12} />}
                          {!isSale && !isAdjustment && <ArrowUpRight size={12} />}
                          {isSale ? 'بيع فاتورة' : (isAdjustment ? 'تسوية جرد' : 'توريد مخزون')}
                        </span>
                      </td>
                      <td style={{
                        padding: '10px 8px',
                        textAlign: 'left',
                        fontWeight: 800,
                        color: isPositive ? 'var(--color-success)' : 'var(--color-danger-light)'
                      }}>
                        {isPositive ? `+${m.quantity}` : m.quantity} {m.unitSymbol}
                      </td>
                      <td style={{ padding: '10px 8px', textAlign: 'center', color: 'var(--color-accent)', fontWeight: 700 }}>
                        {m.quantityBefore} ← <strong>{m.quantityAfter}</strong>
                      </td>
                      <td style={{ padding: '10px 8px', color: 'var(--color-text-main)' }}>
                        {m.notes}
                      </td>
                      <td style={{ padding: '10px 8px', color: 'var(--color-text-muted)', fontSize: '11px' }}>
                        {m.cashierName}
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
            id="btn-close-movements-modal"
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
