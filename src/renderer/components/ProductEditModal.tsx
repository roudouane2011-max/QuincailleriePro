import React, { useState } from 'react';
import { PackagePlus, PackageCheck, X, AlertCircle } from 'lucide-react';
import { InventoryProductDetail } from '../../preload/electron-api';

interface ProductEditModalProps {
  product?: InventoryProductDetail | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const ProductEditModal: React.FC<ProductEditModalProps> = ({
  product,
  onClose,
  onSuccess,
}) => {
  const [nameAr, setNameAr] = useState(product?.nameAr || '');
  const [nameFr, setNameFr] = useState(product?.nameFr || '');
  const [internalRef, setInternalRef] = useState(product?.internalRef || `REF-${Date.now() % 10000}`);
  const [barcode, setBarcode] = useState(product?.barcode || '');
  const [buyPrice, setBuyPrice] = useState(product ? product.purchasePrice.toString() : '0.00');
  const [sellPrice, setSellPrice] = useState(product ? product.sellingPrice.toString() : '0.00');
  const [wholesalePrice, setWholesalePrice] = useState(product ? product.wholesalePrice.toString() : '0.00');
  const [minStock, setMinStock] = useState(product ? product.minStock.toString() : '5');
  const [currentStock, setCurrentStock] = useState(product ? product.currentStock.toString() : '10');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameAr.trim()) {
      setError('يرجى إدخال اسم السلعة بالعربية.');
      return;
    }

    setLoading(true);
    try {
      const res = await window.electronAPI.inventorySaveProduct({
        id: product?.id,
        nameAr: nameAr.trim(),
        nameFr: nameFr.trim() || undefined,
        internalRef: internalRef.trim(),
        barcode: barcode.trim(),
        purchasePrice: parseFloat(buyPrice) || 0,
        sellingPrice: parseFloat(sellPrice) || 0,
        wholesalePrice: parseFloat(wholesalePrice) || 0,
        minStock: parseFloat(minStock) || 0,
        currentStock: parseFloat(currentStock) || 0,
      });

      if (res.success) {
        onSuccess();
      } else {
        setError(res.error || 'فشل حفظ بيانات السلعة.');
      }
    } catch (err: any) {
      setError('حدث خطأ أثناء حفظ البيانات.');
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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              backgroundColor: 'rgba(37, 99, 235, 0.15)',
              color: 'var(--color-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              {product ? <PackageCheck size={20} /> : <PackagePlus size={20} />}
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                {product ? 'تعديل بطاقة السلعة' : 'تسجيل سلعة / مادة جديدة'}
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '11px', color: 'var(--color-text-muted)' }}>
                {product ? `الرمز المرجعي: ${product.internalRef}` : 'إضافة إلى كتالوج المخزن'}
              </p>
            </div>
          </div>

          <button
            id="btn-close-product-edit-modal"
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

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: 'var(--color-text-main)', marginBottom: '4px' }}>
              الاسم بالعربية *:
            </label>
            <input
              type="text"
              required
              value={nameAr}
              onChange={(e) => setNameAr(e.target.value)}
              placeholder="مثال: قاطع تيار كهربائي آلي 16A LEGRAND"
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '8px',
                border: '1px solid var(--color-border)',
                backgroundColor: 'var(--color-bg-surface)',
                color: 'var(--color-text-main)',
                fontSize: '13px',
                fontFamily: 'Almarai, sans-serif',
                boxSizing: 'border-box'
              }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '11px', color: 'var(--color-text-muted)', marginBottom: '4px' }}>
                الرمز المرجعي (Référence):
              </label>
              <input
                type="text"
                value={internalRef}
                onChange={(e) => setInternalRef(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: '6px',
                  border: '1px solid var(--color-border)',
                  backgroundColor: 'var(--color-bg-surface)',
                  color: 'var(--color-accent)',
                  fontWeight: 700,
                  fontSize: '12px',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '11px', color: 'var(--color-text-muted)', marginBottom: '4px' }}>
                الباركود (Code-barres):
              </label>
              <input
                type="text"
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                placeholder="613..."
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: '6px',
                  border: '1px solid var(--color-border)',
                  backgroundColor: 'var(--color-bg-surface)',
                  color: 'var(--color-text-main)',
                  fontSize: '12px',
                  boxSizing: 'border-box'
                }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '11px', color: 'var(--color-text-muted)', marginBottom: '4px' }}>
                سعر الشراء (د.ج):
              </label>
              <input
                type="number"
                step="any"
                value={buyPrice}
                onChange={(e) => setBuyPrice(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: '6px',
                  border: '1px solid var(--color-border)',
                  backgroundColor: 'var(--color-bg-surface)',
                  color: 'var(--color-text-main)',
                  fontSize: '12px',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--color-accent)', marginBottom: '4px' }}>
                سعر البيع (د.ج) *:
              </label>
              <input
                type="number"
                step="any"
                required
                value={sellPrice}
                onChange={(e) => setSellPrice(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: '6px',
                  border: '1px solid var(--color-border)',
                  backgroundColor: 'var(--color-bg-surface)',
                  color: 'var(--color-accent)',
                  fontWeight: 800,
                  fontSize: '13px',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '11px', color: 'var(--color-text-muted)', marginBottom: '4px' }}>
                سعر الجملة (د.ج):
              </label>
              <input
                type="number"
                step="any"
                value={wholesalePrice}
                onChange={(e) => setWholesalePrice(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: '6px',
                  border: '1px solid var(--color-border)',
                  backgroundColor: 'var(--color-bg-surface)',
                  color: 'var(--color-text-main)',
                  fontSize: '12px',
                  boxSizing: 'border-box'
                }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            {!product && (
              <div>
                <label style={{ display: 'block', fontSize: '11px', color: 'var(--color-text-muted)', marginBottom: '4px' }}>
                  المخزون الافتتاحي:
                </label>
                <input
                  type="number"
                  step="any"
                  value={currentStock}
                  onChange={(e) => setCurrentStock(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: '6px',
                    border: '1px solid var(--color-border)',
                    backgroundColor: 'var(--color-bg-surface)',
                    color: 'var(--color-text-main)',
                    fontSize: '12px',
                    boxSizing: 'border-box'
                  }}
                />
              </div>
            )}

            <div>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--color-accent)', marginBottom: '4px' }}>
                حد الطلب الأدنى (Min Stock Alert):
              </label>
              <input
                type="number"
                step="any"
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: '6px',
                  border: '1px solid var(--color-border)',
                  backgroundColor: 'var(--color-bg-surface)',
                  color: 'var(--color-accent)',
                  fontWeight: 700,
                  fontSize: '12px',
                  boxSizing: 'border-box'
                }}
              />
            </div>
          </div>

          <div style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '10px',
            marginTop: '10px'
          }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '8px 16px',
                borderRadius: '8px',
                border: '1px solid var(--color-border)',
                backgroundColor: 'transparent',
                color: 'var(--color-text-muted)',
                cursor: 'pointer',
                fontSize: '12px'
              }}
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={loading}
              style={{
                padding: '8px 20px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: 'var(--color-primary)',
                color: 'var(--color-text-main)',
                fontWeight: 700,
                fontSize: '13px',
                cursor: loading ? 'not-allowed' : 'pointer'
              }}
            >
              {loading ? 'جارٍ الحفظ...' : 'حفظ بطاقة السلعة'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
