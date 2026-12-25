import React, { useState } from 'react';
import { Banknote, CreditCard, FileCheck, CheckCircle2, X, AlertCircle } from 'lucide-react';
import { CustomerDetail, SettleDebtResult } from '../../preload/electron-api';

interface DebtSettlementModalProps {
  customer: CustomerDetail;
  cashierId: number;
  onClose: () => void;
  onSuccess: (res: SettleDebtResult, printReceipt: boolean) => void;
}

export const DebtSettlementModal: React.FC<DebtSettlementModalProps> = ({
  customer,
  cashierId,
  onClose,
  onSuccess,
}) => {
  const [amountInput, setAmountInput] = useState<string>(customer.balance.toString());
  const [method, setMethod] = useState<'CASH' | 'CIB' | 'CHECK'>('CASH');
  const [notes, setNotes] = useState<string>('تسديد دين نقداً عند الصندوق');
  const [printReceipt, setPrintReceipt] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const amount = parseFloat(amountInput) || 0;
  const newBalance = Math.max(0, customer.balance - amount);

  const handleConfirm = async () => {
    if (loading) return;
    setError(null);

    if (amount <= 0) {
      setError('يرجى إدخال مبلغ صحيح أكبر من الصفر.');
      return;
    }

    if (amount > customer.balance) {
      setError(`المبلغ المدخل (${amount.toLocaleString('fr-FR')} د.ج) أكبر من إجمالي الدين المستحق (${customer.balance.toLocaleString('fr-FR')} د.ج).`);
      return;
    }

    setLoading(true);
    try {
      const res = await window.electronAPI.customersSettleDebt({
        customerId: customer.id,
        amount,
        paymentMethod: method,
        notes,
        cashierId,
      });

      if (res.success) {
        onSuccess(res, printReceipt);
      } else {
        setError(res.error || 'فشل تسجيل عملية تسديد الدين.');
      }
    } catch (err: any) {
      setError('حدث خطأ أثناء الاتصال بالنظام المحلي.');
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
          <div>
            <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: 'var(--color-text-main)' }}>
              تسديد دين الزبون / Règlement Créance
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: '12px', color: 'var(--color-text-muted)' }}>
              حساب الزبون: <strong>{customer.name}</strong>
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

        {/* Current Debt Banner */}
        <div style={{
          backgroundColor: 'rgba(239, 68, 68, 0.08)',
          border: '1px solid rgba(239, 68, 68, 0.3)',
          borderRadius: '12px',
          padding: '16px',
          textAlign: 'center',
          marginBottom: '20px'
        }}>
          <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-text-muted)' }}>
            إجمالي الدين المستحق حالياً (Solde Dû)
          </div>
          <div style={{
            fontSize: '28px',
            fontWeight: 800,
            color: 'var(--color-danger-light)',
            marginTop: '4px'
          }}>
            {customer.balance.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} د.ج
          </div>
        </div>

        {/* Amount Input */}
        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--color-text-main)', marginBottom: '6px' }}>
            المبلغ المراد تسديده نقداً (Montant à régler):
          </label>
          <input
            type="number"
            step="any"
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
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

          {/* Preset Buttons */}
          <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
            <button
              type="button"
              onClick={() => setAmountInput(customer.balance.toString())}
              style={{
                padding: '4px 8px',
                borderRadius: '6px',
                border: '1px solid var(--color-border)',
                backgroundColor: 'var(--color-bg-surface)',
                color: 'var(--color-accent)',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              كامل الدين ({customer.balance.toLocaleString('fr-FR')})
            </button>
            <button
              type="button"
              onClick={() => setAmountInput((customer.balance / 2).toFixed(2))}
              style={{
                padding: '4px 8px',
                borderRadius: '6px',
                border: '1px solid var(--color-border)',
                backgroundColor: 'var(--color-bg-surface)',
                color: 'var(--color-text-muted)',
                fontSize: '11px',
                cursor: 'pointer'
              }}
            >
              النصف 50%
            </button>
            <button
              type="button"
              onClick={() => setAmountInput('10000')}
              style={{
                padding: '4px 8px',
                borderRadius: '6px',
                border: '1px solid var(--color-border)',
                backgroundColor: 'var(--color-bg-surface)',
                color: 'var(--color-text-muted)',
                fontSize: '11px',
                cursor: 'pointer'
              }}
            >
              10,000 د.ج
            </button>
          </div>
        </div>

        {/* Live Remaining Balance Calculation */}
        <div style={{
          padding: '12px 16px',
          borderRadius: '8px',
          backgroundColor: 'rgba(16, 185, 129, 0.08)',
          border: '1px solid rgba(16, 185, 129, 0.25)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '16px'
        }}>
          <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-success)' }}>
            الدين المتبقي بعد التسديد:
          </span>
          <span style={{ fontSize: '18px', fontWeight: 900, color: 'var(--color-success)' }}>
            {newBalance.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} د.ج
          </span>
        </div>

        {/* Payment Method */}
        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--color-text-muted)', marginBottom: '8px' }}>
            طريقة استلام المبلغ:
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
            <button
              type="button"
              onClick={() => setMethod('CASH')}
              style={{
                padding: '8px',
                borderRadius: '8px',
                border: method === 'CASH' ? '2px solid var(--color-accent)' : '1px solid var(--color-border)',
                backgroundColor: method === 'CASH' ? 'rgba(245, 158, 11, 0.15)' : 'var(--color-bg-surface)',
                color: method === 'CASH' ? 'var(--color-accent)' : 'var(--color-text-main)',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px'
              }}
            >
              <Banknote size={15} />
              <span>نقداً (الصندوق)</span>
            </button>

            <button
              type="button"
              onClick={() => setMethod('CIB')}
              style={{
                padding: '8px',
                borderRadius: '8px',
                border: method === 'CIB' ? '2px solid var(--color-primary)' : '1px solid var(--color-border)',
                backgroundColor: method === 'CIB' ? 'rgba(37, 99, 235, 0.15)' : 'var(--color-bg-surface)',
                color: method === 'CIB' ? 'var(--color-primary-lighter)' : 'var(--color-text-main)',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px'
              }}
            >
              <CreditCard size={15} />
              <span>بطاقة CIB</span>
            </button>

            <button
              type="button"
              onClick={() => setMethod('CHECK')}
              style={{
                padding: '8px',
                borderRadius: '8px',
                border: method === 'CHECK' ? '2px solid var(--color-primary-light)' : '1px solid var(--color-border)',
                backgroundColor: method === 'CHECK' ? 'rgba(139, 92, 246, 0.15)' : 'var(--color-bg-surface)',
                color: method === 'CHECK' ? 'var(--color-primary-lighter)' : 'var(--color-text-main)',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px'
              }}
            >
              <FileCheck size={15} />
              <span>شيك بنكي</span>
            </button>
          </div>
        </div>

        {/* Print Voucher Checkbox */}
        <div style={{ marginBottom: '20px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '12px', color: 'var(--color-text-main)' }}>
            <input
              type="checkbox"
              checked={printReceipt}
              onChange={(e) => setPrintReceipt(e.target.checked)}
              style={{ accentColor: 'var(--color-primary)', width: '16px', height: '16px' }}
            />
            طباعة سند قبض حراري 80مم فورياً (Reçu de Paiement)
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
            إلغاء
          </button>

          <button
            type="button"
            onClick={handleConfirm}
            disabled={loading}
            style={{
              padding: '10px 24px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: 'var(--color-accent)',
              color: 'var(--color-text-inverse)',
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
            {loading ? 'جارٍ تسجيل السند في الصندوق...' : '✓ اعتماد وقبض المبلغ في الصندوق'}
          </button>
        </div>
      </div>
    </div>
  );
};
