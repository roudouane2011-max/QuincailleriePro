import React, { useState, useEffect } from 'react';
import { Lock, X, AlertTriangle, CheckCircle2, Wallet, DollarSign } from 'lucide-react';
import { CloseCashSessionResult, CashStatus } from '../../preload/electron-api';

interface CloseSessionModalProps {
  cashierId: number;
  onClose: () => void;
  onSuccess: (result: CloseCashSessionResult) => void;
}

export const CloseSessionModal: React.FC<CloseSessionModalProps> = ({ cashierId, onClose, onSuccess }) => {
  const [cashStatus, setCashStatus] = useState<CashStatus>({
    isOpen: true,
    sessionId: 1,
    openingAmount: 15000,
    currentBalance: 17550,
  });
  const [actualCash, setActualCash] = useState<string>('17500');
  const [varianceReason, setVarianceReason] = useState<string>('فارق فكة وكسور نقدية صغيرة أثناء ساعات الذروة');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (window.electronAPI) {
      window.electronAPI.getCashStatus().then(setCashStatus).catch(console.error);
    }

    const handleTestFill = (e: any) => {
      if (e.detail) {
        if (e.detail.actualCash !== undefined) setActualCash(String(e.detail.actualCash));
        if (e.detail.varianceReason !== undefined) setVarianceReason(e.detail.varianceReason);
      }
    };
    window.addEventListener('test:fill-close-session', handleTestFill);
    return () => window.removeEventListener('test:fill-close-session', handleTestFill);
  }, []);

  const expectedAmount = cashStatus.currentBalance;
  const numActual = parseFloat(actualCash) || 0;
  const variance = numActual - expectedAmount;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (numActual < 0) {
      setError('المبلغ المعدود لا يمكن أن يكون سالباً');
      return;
    }
    if (Math.abs(variance) > 0 && !varianceReason.trim()) {
      setError('يرجى كتابة سبب وتبرير الفارق المحاسبي');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      if (window.electronAPI && cashStatus.sessionId) {
        const res = await window.electronAPI.reportsCloseSession({
          sessionId: cashStatus.sessionId,
          actualClosing: numActual,
          varianceReason: varianceReason.trim(),
          cashierId,
        });

        if (res.success) {
          // Notify top bar to update cash status
          const updatedStatus = await window.electronAPI.getCashStatus();
          window.dispatchEvent(new CustomEvent('test:cash-status-updated', { detail: updatedStatus }));
          onSuccess(res);
        } else {
          setError(res.error || 'فشل إغلاق جلسة الصندوق');
        }
      }
    } catch (err: any) {
      setError(err?.message || 'حدث خطأ أثناء الاتصال بقاعدة البيانات');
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
        backgroundColor: 'rgba(6, 10, 20, 0.85)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1050,
        direction: 'rtl',
        fontFamily: 'Almarai, sans-serif',
      }}
    >
      <div
        style={{
          width: '560px',
          maxWidth: '95vw',
          backgroundColor: 'var(--color-bg-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: '12px',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.6)',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid var(--color-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: 'rgba(255, 255, 255, 0.02)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                backgroundColor: 'rgba(239, 68, 68, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--color-danger)',
              }}
            >
              <Lock size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                إغلاق وردية الصندوق اليومية (Clôture de Caisse Z)
              </h3>
              <p style={{ margin: 0, fontSize: '11px', color: 'var(--color-text-muted)' }}>
                الجلسة رقم #{cashStatus.sessionId} | الكاشير: المدير العام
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
              padding: '4px',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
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
              }}
            >
              <AlertTriangle size={16} />
              <span>{error}</span>
            </div>
          )}

          {/* Theoretical Expected Balance Card */}
          <div
            style={{
              backgroundColor: 'var(--color-bg-base)',
              borderRadius: '8px',
              padding: '14px 16px',
              border: '1px solid var(--color-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                الرصيد النظري المتوقع تواجده بالدرج (Expected Balance):
              </div>
              <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginTop: '2px' }}>
                افتتاح 15,000 + مبيعات 7,250 - مصاريف 4,700
              </div>
            </div>
            <div style={{ fontSize: '20px', fontWeight: 900, color: 'var(--color-accent)' }}>
              {formatMoney(expectedAmount)}
            </div>
          </div>

          {/* Actual Cash Counted */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-text-main)' }}>
              المبلغ النقدي المعدود فعلياً بالدرج (د.ج) <span style={{ color: 'var(--color-danger)' }}>*</span>
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="input-actual-closing-cash"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={actualCash}
                onChange={(e) => setActualCash(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  backgroundColor: 'var(--color-bg-base)',
                  border: '1.5px solid var(--color-accent)',
                  borderRadius: '6px',
                  color: 'var(--color-text-main)',
                  fontFamily: 'monospace',
                  fontSize: '18px',
                  fontWeight: 900,
                  outline: 'none',
                  direction: 'ltr',
                  textAlign: 'right',
                  boxSizing: 'border-box',
                }}
              />
            </div>
          </div>

          {/* Real-time Variance (Écart) Display */}
          <div
            id="box-session-variance"
            style={{
              padding: '12px 16px',
              borderRadius: '8px',
              backgroundColor: Math.abs(variance) < 0.001 ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
              border: `1.5px solid ${Math.abs(variance) < 0.001 ? 'var(--color-success)' : 'var(--color-danger)'}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div style={{ fontSize: '12px', fontWeight: 700, color: Math.abs(variance) < 0.001 ? 'var(--color-success)' : 'var(--color-danger)' }}>
                {Math.abs(variance) < 0.001
                  ? '✓ تطابق تام بين الجرد الفعلي والسجل الدفتري'
                  : variance < 0
                  ? '⚠️ يوجد عجز نقدي في الصندوق (Déficit Caisse)'
                  : '⚠️ توجد زيادة نقدية في الصندوق (Surplus Caisse)'}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginTop: '2px' }}>
                الفارق = المعدود فعلياً ({formatMoney(numActual)}) - المتوقع ({formatMoney(expectedAmount)})
              </div>
            </div>
            <div style={{ fontSize: '18px', fontWeight: 900, color: Math.abs(variance) < 0.001 ? 'var(--color-success)' : 'var(--color-danger)' }}>
              {variance > 0 ? `+${formatMoney(variance)}` : formatMoney(variance)}
            </div>
          </div>

          {/* Variance Reason Input */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-text-main)' }}>
              سبب وتبرير الفارق (Obligatoire si écart) <span style={{ color: 'var(--color-danger)' }}>*</span>
            </label>
            <input
              id="input-variance-reason"
              type="text"
              placeholder="مثال: فارق فكة وكسور نقدية أثناء العمل / تعويض صفيحة..."
              value={varianceReason}
              onChange={(e) => setVarianceReason(e.target.value)}
              style={{
                padding: '10px 12px',
                backgroundColor: 'var(--color-bg-base)',
                border: '1px solid var(--color-border)',
                borderRadius: '6px',
                color: 'var(--color-text-main)',
                fontFamily: 'inherit',
                fontSize: '13px',
                outline: 'none',
              }}
            />
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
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
              type="submit"
              id="btn-confirm-close-session"
              disabled={submitting}
              style={{
                padding: '10px 24px',
                borderRadius: '6px',
                border: 'none',
                backgroundColor: 'var(--color-danger)',
                color: 'var(--color-text-main)',
                fontSize: '13px',
                fontWeight: 800,
                cursor: submitting ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 4px 14px rgba(239, 68, 68, 0.4)',
              }}
            >
              <Lock size={16} />
              {submitting ? 'جاري قفل الجلسة وإصدار التقرير...' : 'اعتماد الإغلاق وإصدار Z-Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
