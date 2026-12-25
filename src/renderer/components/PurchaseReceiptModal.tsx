import React, { useState, useEffect } from 'react';
import { Truck, X, Plus, Trash2, AlertCircle, TrendingUp, CheckCircle2 } from 'lucide-react';
import { SupplierDetail, InventoryProductDetail, ExecutePurchaseReceiptResult } from '../../preload/electron-api';

interface PurchaseReceiptModalProps {
  cashierId: number;
  onClose: () => void;
  onSuccess: (res: ExecutePurchaseReceiptResult) => void;
}

interface LineItem {
  productId: number;
  quantity: number;
  unitCost: number;
  product?: InventoryProductDetail;
}

export const PurchaseReceiptModal: React.FC<PurchaseReceiptModalProps> = ({ cashierId, onClose, onSuccess }) => {
  const [suppliers, setSuppliers] = useState<SupplierDetail[]>([]);
  const [products, setProducts] = useState<InventoryProductDetail[]>([]);
  const [selectedSupplierId, setSelectedSupplierId] = useState<number | null>(null);
  const [receiptNumber, setReceiptNumber] = useState(`REC-2026-${String(Date.now() % 1000000).padStart(6, '0')}`);
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState<LineItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (window.electronAPI) {
      window.electronAPI.purchasesGetSuppliers().then((sups) => {
        setSuppliers(sups);
        if (sups.length > 0) setSelectedSupplierId(sups[0].id);
      }).catch(console.error);

      window.electronAPI.inventoryGetProducts().then((prods) => {
        setProducts(prods);
        if (prods.length > 0) {
          // Initialize with 1 default line
          setLines([
            {
              productId: prods[0].id,
              quantity: 10,
              unitCost: prods[0].purchasePrice,
              product: prods[0],
            },
          ]);
        }
      }).catch(console.error);
    }
  }, []);

  const addLine = () => {
    if (products.length === 0) return;
    const first = products[0];
    setLines((prev) => [
      ...prev,
      {
        productId: first.id,
        quantity: 10,
        unitCost: first.purchasePrice,
        product: first,
      },
    ]);
  };

  const removeLine = (idx: number) => {
    setLines((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateLineProduct = (idx: number, pId: number) => {
    const prod = products.find((p) => p.id === pId);
    if (!prod) return;
    setLines((prev) =>
      prev.map((l, i) => (i === idx ? { ...l, productId: pId, unitCost: prod.purchasePrice, product: prod } : l))
    );
  };

  const updateLineQty = (idx: number, qty: number) => {
    setLines((prev) =>
      prev.map((l, i) => (i === idx ? { ...l, quantity: Math.max(1, qty) } : l))
    );
  };

  const updateLineCost = (idx: number, cost: number) => {
    setLines((prev) =>
      prev.map((l, i) => (i === idx ? { ...l, unitCost: Math.max(0, cost) } : l))
    );
  };

  const grandTotal = lines.reduce((acc, l) => acc + l.quantity * l.unitCost, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSupplierId) {
      setError('يرجى اختيار المورد.');
      return;
    }
    if (lines.length === 0) {
      setError('يرجى إضافة مادة واحدة على الأقل في سند التوريد.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      if (window.electronAPI) {
        const res = await window.electronAPI.purchasesExecuteReceipt({
          supplierId: selectedSupplierId,
          receiptNumber: receiptNumber.trim(),
          lines: lines.map((l) => ({
            productId: l.productId,
            quantity: l.quantity,
            unitCost: l.unitCost,
          })),
          notes: notes.trim(),
          cashierId,
        });

        if (res.success) {
          onSuccess(res);
        } else {
          setError(res.error || 'فشل تسجيل سند التوريد.');
        }
      }
    } catch (err: any) {
      setError(err?.message || 'حدث خطأ أثناء معالجة التوريد.');
    } finally {
      setLoading(false);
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
          width: '840px',
          maxHeight: '90vh',
          backgroundColor: 'var(--color-bg-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: '16px',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.6)',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 24px',
            backgroundColor: 'var(--color-bg-surface)',
            borderBottom: '1px solid var(--color-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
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
              <Truck size={22} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                تسجيل سند استلام وتوريد مواد (Purchase Receipt)
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '11px', color: 'var(--color-text-muted)' }}>
                زيادة المخزون الفعلي، إعادة حساب التكلفة المرجحة (CUMP)، وقيد الالتزام في حساب المورد
              </p>
            </div>
          </div>

          <button
            id="btn-close-receipt-modal"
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

        {/* Content Body */}
        <div style={{ padding: '20px 24px', flex: 1, overflowY: 'auto' }}>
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
                marginBottom: '16px',
              }}
            >
              <AlertCircle size={16} />
              {error}
            </div>
          )}

          {/* Form Top Row: Supplier & Receipt No */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '14px', marginBottom: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--color-text-main)', marginBottom: '4px' }}>
                المورد / شركة التوريد *:
              </label>
              <select
                id="select-purchase-supplier"
                value={selectedSupplierId || ''}
                onChange={(e) => setSelectedSupplierId(Number(e.target.value))}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '6px',
                  backgroundColor: 'var(--color-bg-surface)',
                  border: '1px solid var(--color-border)',
                  color: 'var(--color-text-main)',
                  fontSize: '13px',
                  fontFamily: 'Almarai, sans-serif',
                  outline: 'none',
                }}
              >
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} (الرصيد: {formatMoney(s.balance)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--color-text-main)', marginBottom: '4px' }}>
                رقم سند الاستلام (N° Bon) *:
              </label>
              <input
                id="input-receipt-number"
                type="text"
                value={receiptNumber}
                onChange={(e) => setReceiptNumber(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '6px',
                  backgroundColor: 'var(--color-bg-surface)',
                  border: '1px solid var(--color-border)',
                  color: 'var(--color-text-main)',
                  fontSize: '13px',
                  fontFamily: 'Almarai, sans-serif',
                  outline: 'none',
                }}
              />
            </div>
          </div>

          {/* Lines Table */}
          <div style={{ marginBottom: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-text-main)' }}>
                قائمة المواد المستلمة والمشتراة:
              </span>
              <button
                type="button"
                id="btn-add-receipt-line"
                onClick={addLine}
                style={{
                  padding: '5px 12px',
                  borderRadius: '4px',
                  backgroundColor: 'rgba(245, 158, 11, 0.15)',
                  border: '1px solid rgba(245, 158, 11, 0.3)',
                  color: 'var(--color-accent)',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <Plus size={14} />
                إضافة سطر
              </button>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
              <thead>
                <tr
                  style={{
                    backgroundColor: 'var(--color-bg-surface)',
                    borderBottom: '1px solid var(--color-border)',
                    color: 'var(--color-text-muted)',
                    textAlign: 'right',
                  }}
                >
                  <th style={{ padding: '8px 10px' }}>السلعة / المادة</th>
                  <th style={{ padding: '8px 10px', width: '100px', textAlign: 'center' }}>الكمية المستلمة</th>
                  <th style={{ padding: '8px 10px', width: '130px', textAlign: 'left' }}>سعر الشراء الفردي (د.ج)</th>
                  <th style={{ padding: '8px 10px', width: '130px', textAlign: 'left' }}>المجموع (د.ج)</th>
                  <th style={{ padding: '8px 10px', width: '40px' }}></th>
                </tr>
              </thead>
              <tbody>
                {lines.map((line, idx) => {
                  const lineTotal = line.quantity * line.unitCost;
                  return (
                    <tr key={idx} style={{ borderBottom: '1px solid var(--color-border)' }}>
                      <td style={{ padding: '8px 10px' }}>
                        <select
                          id={`select-line-product-${idx}`}
                          value={line.productId}
                          onChange={(e) => updateLineProduct(idx, Number(e.target.value))}
                          style={{
                            width: '100%',
                            padding: '6px 8px',
                            borderRadius: '4px',
                            backgroundColor: 'var(--color-bg-surface)',
                            border: '1px solid var(--color-border)',
                            color: 'var(--color-text-main)',
                            fontSize: '12px',
                            fontFamily: 'Almarai, sans-serif',
                            outline: 'none',
                          }}
                        >
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.internalRef} — {p.nameAr} (مخزون حالي: {p.currentStock})
                            </option>
                          ))}
                        </select>
                      </td>

                      <td style={{ padding: '8px 10px' }}>
                        <input
                          id={`input-line-qty-${idx}`}
                          type="number"
                          min="1"
                          value={line.quantity}
                          onChange={(e) => updateLineQty(idx, parseFloat(e.target.value) || 1)}
                          style={{
                            width: '100%',
                            padding: '6px 8px',
                            borderRadius: '4px',
                            backgroundColor: 'var(--color-bg-surface)',
                            border: '1px solid var(--color-border)',
                            color: 'var(--color-text-main)',
                            fontSize: '12px',
                            textAlign: 'center',
                            fontFamily: 'Almarai, sans-serif',
                            outline: 'none',
                          }}
                        />
                      </td>

                      <td style={{ padding: '8px 10px' }}>
                        <input
                          id={`input-line-cost-${idx}`}
                          type="number"
                          min="0"
                          step="0.01"
                          value={line.unitCost}
                          onChange={(e) => updateLineCost(idx, parseFloat(e.target.value) || 0)}
                          style={{
                            width: '100%',
                            padding: '6px 8px',
                            borderRadius: '4px',
                            backgroundColor: 'var(--color-bg-surface)',
                            border: '1px solid var(--color-border)',
                            color: 'var(--color-text-main)',
                            fontSize: '12px',
                            direction: 'ltr',
                            fontFamily: 'Almarai, sans-serif',
                            outline: 'none',
                          }}
                        />
                      </td>

                      <td style={{ padding: '8px 10px', textAlign: 'left', fontWeight: 700, color: 'var(--color-accent)', direction: 'ltr' }}>
                        {formatMoney(lineTotal)}
                      </td>

                      <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                        {lines.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeLine(idx)}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: 'var(--color-danger)',
                              cursor: 'pointer',
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Notes Input */}
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--color-text-main)', marginBottom: '4px' }}>
              ملاحظات أو بيان إضافي:
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="مثال: استلام شحنة مستودع الورشة المركزية"
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: '6px',
                backgroundColor: 'var(--color-bg-surface)',
                border: '1px solid var(--color-border)',
                color: 'var(--color-text-main)',
                fontSize: '12px',
                fontFamily: 'Almarai, sans-serif',
                outline: 'none',
              }}
            />
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '16px 24px',
            backgroundColor: 'var(--color-bg-surface)',
            borderTop: '1px solid var(--color-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>الإجمالي الصافي لسند التوريد:</div>
            <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--color-accent)' }}>
              {formatMoney(grandTotal)}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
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
              id="btn-confirm-purchase-receipt"
              onClick={handleSubmit}
              disabled={loading}
              style={{
                padding: '9px 24px',
                borderRadius: '6px',
                border: 'none',
                backgroundColor: 'var(--color-accent)',
                color: 'var(--color-text-inverse)',
                fontSize: '13px',
                fontWeight: 800,
                cursor: loading ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <CheckCircle2 size={16} />
              {loading ? 'جاري الترحيل...' : 'تأكيد الشراء وإدخال المخزون'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
