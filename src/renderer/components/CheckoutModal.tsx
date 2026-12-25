import React, { useState, useEffect } from 'react';
import { CreditCard, Banknote, Users, CheckCircle2, X, AlertCircle } from 'lucide-react';
import { 
  PosCustomerItem, 
  SaleLinePayload, 
  ExecuteSalePayload,
  ExecuteSaleResponse 
} from '../../preload/electron-api';

interface CheckoutModalProps {
  total: number;
  cartLines: SaleLinePayload[];
  selectedCustomer: PosCustomerItem | null;
  cashierId: number;
  initialMethod?: 'CASH' | 'CIB' | 'CREDIT';
  onClose: () => void;
  onSuccess: (res: ExecuteSaleResponse, printReceipt: boolean) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  total,
  cartLines,
  selectedCustomer,
  cashierId,
  initialMethod = 'CASH',
  onClose,
  onSuccess,
}) => {
  const [method, setMethod] = useState<'CASH' | 'CIB' | 'CREDIT'>(initialMethod);
  const [receivedInput, setReceivedInput] = useState<string>(total.toFixed(2));
  const [printReceipt, setPrintReceipt] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const receivedAmount = parseFloat(receivedInput) || 0;
  const changeDue = receivedAmount - total;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'F9') {
        e.preventDefault();
        setMethod('CASH');
      } else if (e.key === 'F10') {
        e.preventDefault();
        setMethod('CIB');
      } else if (e.key === 'F11') {
        e.preventDefault();
        setMethod('CREDIT');
      } else if (e.key === 'F12' || (e.ctrlKey && e.key === 'Enter')) {
        e.preventDefault();
        handleConfirm();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [method, receivedInput, printReceipt, total, cartLines]);

  const handleConfirm = async () => {
    if (loading) return;
    setError(null);

    if (method === 'CREDIT' && (!selectedCustomer || selectedCustomer.id <= 1)) {
      setError('لا يمكن البيع بالدين للزبون العابر! يرجى اختيار زبون مسجل في النظام.');
      return;
    }

    if (method === 'CASH' && receivedAmount < total) {
      setError(`المبلغ المستلم ناقص بمقدار ${(total - receivedAmount).toFixed(2)} د.ج.`);
      return;
    }

    setLoading(true);
    try {
      const payload: ExecuteSalePayload = {
        customerId: selectedCustomer?.id || 1,
        customerName: selectedCustomer?.name || 'زبون نقدي عابر / Client Comptoir',
        cashierId,
        paymentMethod: method,
        amountReceived: method === 'CASH' ? receivedAmount : total,
        lines: cartLines,
      };

      const res = await window.electronAPI.posExecuteSale(payload);
      if (res.success) {
        onSuccess(res, printReceipt);
      } else {
        setError(res.error || 'فشل تسجيل عملية البيع.');
      }
    } catch (err: any) {
      setError('حدث خطأ أثناء معالجة المعاملة المالية.');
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
        width: '520px',
        backgroundColor: 'var(--color-bg-surface)',
        border: '1px solid var(--color-border)',
        borderRadius: '16px',
        padding: '24px',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.6)'
      }}>
        {/* Title */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: 'var(--color-text-main)' }}>
              إتمام عملية البيع والتحصيل / Validation Caisse
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: '12px', color: 'var(--color-text-muted)' }}>
              الزبون الحالي: <strong>{selectedCustomer?.name || 'زبون نقدي عابر'}</strong>
            </p>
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

        {/* Glowing Banner for Total Net */}
        <div style={{
          backgroundColor: 'rgba(245, 158, 11, 0.08)',
          border: '1px solid rgba(245, 158, 11, 0.3)',
          borderRadius: '12px',
          padding: '16px',
          textAlign: 'center',
          marginBottom: '20px'
        }}>
          <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-text-muted)', letterSpacing: '0.5px' }}>
            TOTAL NET À PAYER / المبلغ الصافي المستحق
          </div>
          <div style={{
            fontSize: '32px',
            fontWeight: 800,
            color: 'var(--color-accent)',
            marginTop: '4px'
          }}>
            {total.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} د.ج
          </div>
        </div>

        {/* Payment Method Selector */}
        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)', marginBottom: '8px' }}>
            طريقة الدفع (Mode de Règlement):
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
            <button
              type="button"
              onClick={() => setMethod('CASH')}
              style={{
                padding: '10px 8px',
                borderRadius: '8px',
                border: method === 'CASH' ? '2px solid var(--color-accent)' : '1px solid var(--color-border)',
                backgroundColor: method === 'CASH' ? 'rgba(245, 158, 11, 0.15)' : 'var(--color-bg-surface)',
                color: method === 'CASH' ? 'var(--color-accent)' : 'var(--color-text-main)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <Banknote size={18} />
              <span>نقداً [F9]</span>
            </button>

            <button
              type="button"
              onClick={() => setMethod('CIB')}
              style={{
                padding: '10px 8px',
                borderRadius: '8px',
                border: method === 'CIB' ? '2px solid var(--color-primary)' : '1px solid var(--color-border)',
                backgroundColor: method === 'CIB' ? 'rgba(37, 99, 235, 0.15)' : 'var(--color-bg-surface)',
                color: method === 'CIB' ? 'var(--color-primary-lighter)' : 'var(--color-text-main)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <CreditCard size={18} />
              <span>بطاقة CIB [F10]</span>
            </button>

            <button
              type="button"
              onClick={() => setMethod('CREDIT')}
              style={{
                padding: '10px 8px',
                borderRadius: '8px',
                border: method === 'CREDIT' ? '2px solid var(--color-accent)' : '1px solid var(--color-border)',
                backgroundColor: method === 'CREDIT' ? 'rgba(236, 72, 153, 0.15)' : 'var(--color-bg-surface)',
                color: method === 'CREDIT' ? 'var(--color-accent-light)' : 'var(--color-text-main)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <Users size={18} />
              <span>على الحساب [F11]</span>
            </button>
          </div>
        </div>

        {/* Amount Received / Change Calculator (when CASH) */}
        {method === 'CASH' && (
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--color-text-main)', marginBottom: '6px' }}>
              المبلغ المستلم نقداً من الزبون (Montant Reçu):
            </label>
            <input
              type="number"
              step="any"
              value={receivedInput}
              onChange={(e) => setReceivedInput(e.target.value)}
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
              marginTop: '10px',
              padding: '10px 14px',
              borderRadius: '8px',
              backgroundColor: changeDue >= 0 ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
              border: `1px solid ${changeDue >= 0 ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <span style={{ fontSize: '12px', fontWeight: 700, color: changeDue >= 0 ? 'var(--color-success)' : 'var(--color-danger)' }}>
                {changeDue >= 0 ? 'الصرف المتبقي للزبون:' : 'المبلغ ناقص بمقدار:'}
              </span>
              <span style={{ fontSize: '16px', fontWeight: 800, color: changeDue >= 0 ? 'var(--color-success)' : 'var(--color-danger)' }}>
                {Math.abs(changeDue).toLocaleString('fr-FR', { minimumFractionDigits: 2 })} د.ج
              </span>
            </div>
          </div>
        )}

        {/* Credit warning when CREDIT */}
        {method === 'CREDIT' && (
          <div style={{
            marginBottom: '16px',
            padding: '12px',
            borderRadius: '8px',
            backgroundColor: 'rgba(236, 72, 153, 0.1)',
            border: '1px solid rgba(236, 72, 153, 0.3)',
            fontSize: '12px',
            color: 'var(--color-accent-light)'
          }}>
            <div style={{ fontWeight: 700, marginBottom: '4px' }}>تنبيه البيع الآجل (SCF Ledger):</div>
            <div>رصيد ديون الزبون الحالي: <strong>{(selectedCustomer?.balance || 0).toLocaleString('fr-FR')} د.ج</strong></div>
            <div>سيتم إضافة <strong>{total.toLocaleString('fr-FR')} د.ج</strong> إلى سجل الأستاذ للزبون تلقائياً.</div>
          </div>
        )}

        {/* Print Receipt Checkbox */}
        <div style={{ marginBottom: '20px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '12px', color: 'var(--color-text-main)' }}>
            <input
              type="checkbox"
              checked={printReceipt}
              onChange={(e) => setPrintReceipt(e.target.checked)}
              style={{ accentColor: 'var(--color-primary)', width: '16px', height: '16px' }}
            />
            طباعة وصل حراري 80مم فورياً (Impression Ticket 80mm)
          </label>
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
              padding: '10px 18px',
              borderRadius: '8px',
              border: '1px solid var(--color-border)',
              backgroundColor: 'transparent',
              color: 'var(--color-text-muted)',
              fontFamily: 'Almarai, sans-serif',
              fontSize: '13px',
              cursor: 'pointer'
            }}
          >
            إلغاء / Annuler
          </button>

          <button
            type="button"
            onClick={handleConfirm}
            disabled={loading}
            style={{
              padding: '10px 24px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: 'var(--color-primary)',
              color: 'var(--color-text-main)',
              fontFamily: 'Almarai, sans-serif',
              fontSize: '13px',
              fontWeight: 800,
              cursor: loading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <CheckCircle2 size={18} />
            {loading ? 'جارٍ تسجيل الفاتورة...' : '✓ تأكيد البيع والتحصيل [F12]'}
          </button>
        </div>
      </div>
    </div>
  );
};
