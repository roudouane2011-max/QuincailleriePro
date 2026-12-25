import React, { useState } from 'react';
import { SlidersHorizontal, CheckCircle2, X, AlertCircle } from 'lucide-react';
import { InventoryProductDetail, AdjustStockResult } from '../../preload/electron-api';

interface StockAdjustmentModalProps {
  product: InventoryProductDetail;
  cashierId: number;
  onClose: () => void;
  onSuccess: (res: AdjustStockResult) => void;
}

export const StockAdjustmentModal: React.FC<StockAdjustmentModalProps> = ({
  product,
  cashierId,
  onClose,
  onSuccess,
}) => {
  const [newQtyInput, setNewQtyInput] = useState<string>(product.currentStock.toString());
  const [reason, setReason] = useState<string>('تلف أو كسر مواد أثناء التخزين');
  const [customNotes, setCustomNotes] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const newQty = parseFloat(newQtyInput) || 0;
  const delta = newQty - product.currentStock;

  const presetReasons = [
    'تلف أو كسر مواد أثناء التخزين',
    'فارق جرد ميداني في الرفوف',
    'فائض جرد غير مقيد سابقاً',
    'تصحيح خطأ إدخال سابق في الكمية',
    'عينة تجارية أو استهلاك داخلي'
  ];

  const handleConfirm = async () => {
    if (loading) return;
    setError(null);

    if (delta === 0) {
      setError('الكمية الجديدة المدخلة مطابقة للمخزون المسجل حالياً (لا يوجد فارق).');
      return;
    }

    if (newQty < 0) {
      setError('لا يمكن أن تكون كمية المخزون سالبة.');
      return;
    }

    setLoading(true);
    try {
      const fullReason = customNotes.trim() ? `${reason} — ${customNotes.trim()}` : reason;
      const res = await window.electronAPI.inventoryAdjustStock({
        productId: product.id,
        newQuantity: newQty,
        reason: fullReason,
        cashierId,
      });

      if (res.success) {
        onSuccess(res);
      } else {
        setError(res.error || 'فشل تسجيل تسوية الجرد.');
      }
    } catch (err: any) {
      setError('حدث خطأ أثناء معالجة تسوية المخزون.');
    } finally {
      setLoading(false);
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
        width: '500px',
        backgroundColor: 'var(--color-bg-surface)',
        border: '1px solid var(--color-border)',
        borderRadius: '16px',
        padding: '24px',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.6)'
      }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              backgroundColor: 'rgba(245, 158, 11, 0.15)',
              color: 'var(--color-accent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <SlidersHorizontal size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                تسوية جرد المخزون / Régularisation Stock
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '11px', color: 'var(--color-text-muted)' }}>
                قيد حركة تصحيحية غير قابلة للحذف (Append-only Audit)
              </p>
            </div>
          </div>

          <button
            id="btn-close-adjustment-modal"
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

        {/* Product Details Banner */}
        <div style={{
          backgroundColor: 'var(--color-bg-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: '10px',
          padding: '12px 16px',
          marginBottom: '16px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-text-main)' }}>
              {product.nameAr}
            </span>
            <span style={{
              fontSize: '11px',
              fontWeight: 700,
              color: 'var(--color-accent)',
              backgroundColor: 'rgba(245, 158, 11, 0.15)',
              padding: '2px 8px',
              borderRadius: '4px'
            }}>
              {product.internalRef}
            </span>
          </div>

          <div style={{ display: 'flex', gap: '20px', marginTop: '8px', fontSize: '11.5px', color: 'var(--color-text-muted)' }}>
            <div>المخزون المسجل بالنظام: <strong style={{ color: 'var(--color-bg-elevated)' }}>{product.currentStock} {product.unitSymbol}</strong></div>
            <div>حد التنبيه الأدنى: <strong style={{ color: 'var(--color-accent)' }}>{product.minStock} {product.unitSymbol}</strong></div>
          </div>
        </div>

        {/* New Quantity Input & Live Delta */}
        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--color-text-main)', marginBottom: '6px' }}>
            الكمية الفعلية المحصوبة في الرف / المستودع:
          </label>
          <input
            type="number"
            step="any"
            value={newQtyInput}
            onChange={(e) => setNewQtyInput(e.target.value)}
            style={{
              width: '100%',
              padding: '12px 14px',
              borderRadius: '8px',
              border: '1px solid var(--color-border)',
              backgroundColor: 'var(--color-bg-surface)',
              color: 'var(--color-accent)',
              fontSize: '18px',
              fontWeight: 800,
              outline: 'none',
              boxSizing: 'border-box'
            }}
          />

          <div style={{
            marginTop: '8px',
            padding: '10px 14px',
            borderRadius: '8px',
            backgroundColor: delta < 0 ? 'rgba(239, 68, 68, 0.1)' : (delta > 0 ? 'rgba(16, 185, 129, 0.1)' : 'transparent'),
            border: `1px solid ${delta < 0 ? 'rgba(239, 68, 68, 0.3)' : (delta > 0 ? 'rgba(16, 185, 129, 0.3)' : 'var(--color-border)')}`,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '12px'
          }}>
            <span style={{ fontWeight: 700, color: delta < 0 ? 'var(--color-danger)' : (delta > 0 ? 'var(--color-success)' : 'var(--color-text-muted)') }}>
              {delta < 0 ? 'فارق الجرد (عجز / نقص):' : (delta > 0 ? 'فارق الجرد (فائض / زيادة):' : 'المخزون مطابق')}
            </span>
            <span style={{ fontSize: '15px', fontWeight: 800, color: delta < 0 ? 'var(--color-danger)' : (delta > 0 ? 'var(--color-success)' : 'var(--color-text-muted)') }}>
              {delta > 0 ? `+${delta}` : delta} {product.unitSymbol}
            </span>
          </div>
        </div>

        {/* Reason Selector */}
        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)', marginBottom: '6px' }}>
            سبب التسوية الإلزامي (Justification):
          </label>
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            style={{
              width: '100%',
              padding: '10px',
              borderRadius: '8px',
              border: '1px solid var(--color-border)',
              backgroundColor: 'var(--color-bg-surface)',
              color: 'var(--color-text-main)',
              fontSize: '12px',
              fontFamily: 'Almarai, sans-serif',
              outline: 'none',
              boxSizing: 'border-box'
            }}
          >
            {presetReasons.map((r, i) => (
              <option key={i} value={r}>{r}</option>
            ))}
          </select>
        </div>

        {/* Additional Notes */}
        <div style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', fontSize: '11px', color: 'var(--color-text-muted)', marginBottom: '4px' }}>
            ملاحظات إضافية أو تفاصيل السلعة التالفة:
          </label>
          <input
            type="text"
            value={customNotes}
            onChange={(e) => setCustomNotes(e.target.value)}
            placeholder="مثال: كسر أثناء تنزيل الشحنة في المستودع 01"
            style={{
              width: '100%',
              padding: '8px 12px',
              borderRadius: '6px',
              border: '1px solid var(--color-border)',
              backgroundColor: 'var(--color-bg-surface)',
              color: 'var(--color-text-main)',
              fontSize: '12px',
              boxSizing: 'border-box'
            }}
          />
        </div>

        {error && (
          <div style={{
            padding: '10px 14px',
            borderRadius: '8px',
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            color: 'var(--color-danger)',
            fontSize: '12px',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        {/* Actions */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              border: '1px solid var(--color-border)',
              backgroundColor: 'transparent',
              color: 'var(--color-text-muted)',
              fontFamily: 'Almarai, sans-serif',
              fontSize: '12px',
              cursor: 'pointer'
            }}
          >
            إلغاء
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={loading}
            style={{
              padding: '8px 20px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: 'var(--color-primary)',
              color: 'var(--color-text-main)',
              fontFamily: 'Almarai, sans-serif',
              fontSize: '12.5px',
              fontWeight: 800,
              cursor: loading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <CheckCircle2 size={16} />
            {loading ? 'جارٍ تسجيل التسوية...' : '✓ اعتماد وتوثيق تسوية الجرد'}
          </button>
        </div>
      </div>
    </div>
  );
};
