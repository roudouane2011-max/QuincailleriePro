import React, { useState, useEffect } from 'react';
import { ReceiptText, X, AlertCircle, Wallet, CheckCircle2 } from 'lucide-react';
import { ExpenseCategoryDetail, RecordExpenseResult, CashStatus } from '../../preload/electron-api';

interface ExpenseModalProps {
  cashierId: number;
  onClose: () => void;
  onSuccess: (result: RecordExpenseResult) => void;
}

export const ExpenseModal: React.FC<ExpenseModalProps> = ({ cashierId, onClose, onSuccess }) => {
  const [categories, setCategories] = useState<ExpenseCategoryDetail[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'BANK'>('CASH');
  const [reference, setReference] = useState('');
  const [cashStatus, setCashStatus] = useState<CashStatus>({
    isOpen: false,
    sessionId: null,
    openingAmount: 0,
    currentBalance: 0,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (window.electronAPI) {
      window.electronAPI.expensesGetCategories().then((cats) => {
        setCategories(cats);
        if (cats.length > 0) setSelectedCategoryId(cats[0].id);
      }).catch(console.error);

      window.electronAPI.getCashStatus().then(setCashStatus).catch(console.error);
    }

    const handleTestFill = (e: any) => {
      if (e.detail) {
        if (e.detail.categoryId) setSelectedCategoryId(e.detail.categoryId);
        if (e.detail.amount) setAmount(String(e.detail.amount));
        if (e.detail.description) setDescription(e.detail.description);
        if (e.detail.reference) setReference(e.detail.reference);
        if (e.detail.paymentMethod) setPaymentMethod(e.detail.paymentMethod);
      }
    };
    window.addEventListener('test:fill-expense', handleTestFill);
    return () => window.removeEventListener('test:fill-expense', handleTestFill);
  }, []);

  const numAmount = parseFloat(amount) || 0;
  const remainingCash = cashStatus.currentBalance - numAmount;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCategoryId) {
      setError('يرجى اختيار تصنيف المصروف');
      return;
    }
    if (numAmount <= 0) {
      setError('مبلغ المصروف يجب أن يكون أكبر من الصفر');
      return;
    }
    if (!description.trim()) {
      setError('يرجى كتابة بيان ووصف دقيق للمصروف');
      return;
    }
    if (paymentMethod === 'CASH') {
      if (!cashStatus.isOpen) {
        setError('لا يمكن الصرف نقداً: جلسة الصندوق مقفلة');
        return;
      }
      if (numAmount > cashStatus.currentBalance) {
        setError(`المبلغ المدخل (${numAmount.toLocaleString('fr-FR')} د.ج) أكبر من رصيد الدرج المتوفر (${cashStatus.currentBalance.toLocaleString('fr-FR')} د.ج)`);
        return;
      }
    }

    setSubmitting(true);
    setError(null);

    try {
      if (window.electronAPI) {
        const res = await window.electronAPI.expensesRecord({
          categoryId: selectedCategoryId,
          description: description.trim(),
          amount: numAmount,
          paymentMethod,
          reference: reference.trim() || undefined,
          cashierId,
        });

        if (res.success) {
          onSuccess(res);
        } else {
          setError(res.error || 'فشل تسجيل المصروف');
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
        zIndex: 1000,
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
              <ReceiptText size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                صرف وتسجيل مصروف تشغيلي (Expense Voucher)
              </h3>
              <p style={{ margin: 0, fontSize: '11px', color: 'var(--color-text-muted)' }}>
                قيد فوري في سجل المصاريف وخصم مباشر من درج الصندوق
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
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          {/* Cash Status Indicator Banner */}
          <div
            style={{
              padding: '12px 14px',
              borderRadius: '8px',
              backgroundColor: cashStatus.isOpen ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
              border: `1px solid ${cashStatus.isOpen ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Wallet size={16} color={cashStatus.isOpen ? 'var(--color-success)' : 'var(--color-danger)'} />
              <span style={{ fontWeight: 700, color: cashStatus.isOpen ? 'var(--color-success)' : 'var(--color-danger)' }}>
                {cashStatus.isOpen ? 'جلسة الصندوق مفتوحة' : 'الصندوق مقفل (لا يمكن الصرف نقداً)'}
              </span>
            </div>
            <div>
              <span style={{ color: 'var(--color-text-muted)', marginLeft: '6px' }}>الرصيد المتوفر بالدرج:</span>
              <strong style={{ color: 'var(--color-text-main)', fontSize: '13px' }}>
                {formatMoney(cashStatus.currentBalance)}
              </strong>
            </div>
          </div>

          {/* Category Selection */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-text-main)' }}>
              تصنيف وبند المصروف <span style={{ color: 'var(--color-danger)' }}>*</span>
            </label>
            <select
              id="select-expense-category"
              value={selectedCategoryId || ''}
              onChange={(e) => setSelectedCategoryId(Number(e.target.value))}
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
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.nameAr} {cat.nameFr ? `(${cat.nameFr})` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Amount and Payment Method in 2 columns */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            {/* Amount */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-text-main)' }}>
                مبلغ المصروف (د.ج) <span style={{ color: 'var(--color-danger)' }}>*</span>
              </label>
              <input
                id="input-expense-amount"
                type="number"
                step="0.01"
                min="1"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                style={{
                  padding: '10px 12px',
                  backgroundColor: 'var(--color-bg-base)',
                  border: '1px solid var(--color-border)',
                  borderRadius: '6px',
                  color: 'var(--color-accent)',
                  fontFamily: 'monospace',
                  fontSize: '16px',
                  fontWeight: 800,
                  outline: 'none',
                  direction: 'ltr',
                  textAlign: 'right',
                }}
              />
            </div>

            {/* Payment Method Toggle */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-text-main)' }}>
                طريقة الدفع / الصرف <span style={{ color: 'var(--color-danger)' }}>*</span>
              </label>
              <div style={{ display: 'flex', gap: '8px', height: '42px' }}>
                <button
                  type="button"
                  id="btn-expense-method-cash"
                  onClick={() => setPaymentMethod('CASH')}
                  style={{
                    flex: 1,
                    backgroundColor: paymentMethod === 'CASH' ? 'rgba(16, 185, 129, 0.2)' : 'var(--color-bg-base)',
                    border: `1.5px solid ${paymentMethod === 'CASH' ? 'var(--color-success)' : 'var(--color-border)'}`,
                    borderRadius: '6px',
                    color: paymentMethod === 'CASH' ? 'var(--color-success)' : 'var(--color-text-muted)',
                    fontWeight: 700,
                    fontSize: '12px',
                    cursor: 'pointer',
                  }}
                >
                  💵 نقداً (درج الصندوق)
                </button>
                <button
                  type="button"
                  id="btn-expense-method-bank"
                  onClick={() => setPaymentMethod('BANK')}
                  style={{
                    flex: 1,
                    backgroundColor: paymentMethod === 'BANK' ? 'rgba(59, 130, 246, 0.2)' : 'var(--color-bg-base)',
                    border: `1.5px solid ${paymentMethod === 'BANK' ? 'var(--color-primary-light)' : 'var(--color-border)'}`,
                    borderRadius: '6px',
                    color: paymentMethod === 'BANK' ? 'var(--color-primary-light)' : 'var(--color-text-muted)',
                    fontWeight: 700,
                    fontSize: '12px',
                    cursor: 'pointer',
                  }}
                >
                  🏦 بنكي / شيك
                </button>
              </div>
            </div>
          </div>

          {/* Real-time Cash Balance Impact Preview */}
          {paymentMethod === 'CASH' && numAmount > 0 && (
            <div
              style={{
                backgroundColor: 'var(--color-bg-base)',
                borderRadius: '8px',
                padding: '12px',
                border: '1px solid var(--color-border)',
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '8px',
                fontSize: '11px',
                textAlign: 'center',
              }}
            >
              <div>
                <span style={{ color: 'var(--color-text-muted)' }}>الرصيد قبل الصرف</span>
                <div style={{ fontWeight: 800, color: 'var(--color-text-main)', marginTop: '2px' }}>
                  {formatMoney(cashStatus.currentBalance)}
                </div>
              </div>
              <div>
                <span style={{ color: 'var(--color-danger)' }}>قيمة المصروف</span>
                <div style={{ fontWeight: 800, color: 'var(--color-danger)', marginTop: '2px' }}>
                  -{formatMoney(numAmount)}
                </div>
              </div>
              <div>
                <span style={{ color: remainingCash >= 0 ? 'var(--color-success)' : 'var(--color-danger)' }}>الرصيد المتبقي بالدرج</span>
                <div
                  id="preview-remaining-cash"
                  style={{
                    fontWeight: 800,
                    color: remainingCash >= 0 ? 'var(--color-success)' : 'var(--color-danger)',
                    marginTop: '2px',
                  }}
                >
                  {formatMoney(remainingCash)}
                </div>
              </div>
            </div>
          )}

          {/* Description / Bayan */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-text-main)' }}>
              البيان والسبب التفصيلي للمصروف <span style={{ color: 'var(--color-danger)' }}>*</span>
            </label>
            <input
              id="input-expense-description"
              type="text"
              placeholder="مثال: شحن ونقل طلبيات مواد بناء وزبائن بالمركبة النفعية..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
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

          {/* Reference Document No */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-text-main)' }}>
              رقم الوصل أو الفاتورة المرجعية (اختياري)
            </label>
            <input
              id="input-expense-reference"
              type="text"
              placeholder="مثال: BL-2026-89 / وصل تسليم #42"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              style={{
                padding: '8px 12px',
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

          {/* Modal Actions */}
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
              id="btn-submit-expense"
              disabled={submitting}
              style={{
                padding: '9px 24px',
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
              <CheckCircle2 size={16} />
              {submitting ? 'جاري القيد والتسجيل...' : 'تأكيد وصرف المصروف من الصندوق'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
