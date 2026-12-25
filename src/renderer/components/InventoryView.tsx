import React, { useState, useEffect, useMemo } from 'react';
import {
  Boxes,
  Search,
  Plus,
  History,
  SlidersHorizontal,
  Edit,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  TrendingUp,
  Package,
  Layers,
  RefreshCw
} from 'lucide-react';
import { InventoryProductDetail, AdjustStockResult, CheckDeleteResult } from '../../preload/electron-api';
import { StockAdjustmentModal } from './StockAdjustmentModal';
import { StockMovementsModal } from './StockMovementsModal';
import { ProductEditModal } from './ProductEditModal';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

interface InventoryViewProps {
  cashierId: number;
}

export const InventoryView: React.FC<InventoryViewProps> = ({ cashierId }) => {
  const [products, setProducts] = useState<InventoryProductDetail[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [stockFilter, setStockFilter] = useState<'ALL' | 'ALERT' | 'OUT' | 'AVAILABLE'>('ALL');
  const [loading, setLoading] = useState(true);

  // Modals state
  const [adjustingProduct, setAdjustingProduct] = useState<InventoryProductDetail | null>(null);
  const [movementsTarget, setMovementsTarget] = useState<{ id?: number; name?: string } | null>(null);
  const [editingModalState, setEditingModalState] = useState<{ isOpen: boolean; product: InventoryProductDetail | null }>({
    isOpen: false,
    product: null,
  });
  const [deleteModalState, setDeleteModalState] = useState<{
    isOpen: boolean;
    product: InventoryProductDetail | null;
    checkResult: CheckDeleteResult | null;
  }>({
    isOpen: false,
    product: null,
    checkResult: null
  });

  const handleInitiateDelete = async (product: InventoryProductDetail) => {
    if (!window.electronAPI) return;
    try {
      const check = await window.electronAPI.inventoryCheckDeleteProduct(product.id);
      setDeleteModalState({
        isOpen: true,
        product,
        checkResult: check
      });
    } catch (err) {
      console.error('Failed to check product delete eligibility:', err);
    }
  };

  const handleConfirmDelete = async (forceArchive: boolean) => {
    if (!window.electronAPI || !deleteModalState.product) return;
    try {
      await window.electronAPI.inventoryDeleteProduct({
        productId: deleteModalState.product.id,
        forceArchive
      });
      setDeleteModalState({ isOpen: false, product: null, checkResult: null });
      loadProducts();
    } catch (err) {
      console.error('Failed to execute product delete/archive:', err);
    }
  };

  const loadProducts = async () => {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const list = await window.electronAPI.inventoryGetProducts();
        setProducts(list);
      }
    } catch (err) {
      console.error('Failed to load inventory products:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  // Filtered products
  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchesSearch =
        !q ||
        p.nameAr.toLowerCase().includes(q) ||
        (p.nameFr && p.nameFr.toLowerCase().includes(q)) ||
        p.internalRef.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q);

      if (!matchesSearch) return false;

      if (stockFilter === 'ALERT') {
        return p.currentStock > 0 && p.currentStock <= p.minStock;
      }
      if (stockFilter === 'OUT') {
        return p.currentStock <= 0;
      }
      if (stockFilter === 'AVAILABLE') {
        return p.currentStock > p.minStock;
      }
      return true;
    });
  }, [products, searchQuery, stockFilter]);

  // KPI calculations
  const totalProductsCount = products.length;
  const alertCount = products.filter((p) => p.currentStock > 0 && p.currentStock <= p.minStock).length;
  const outOfStockCount = products.filter((p) => p.currentStock <= 0).length;
  const totalValuationBuy = products.reduce((acc, p) => acc + (p.currentStock * p.purchasePrice), 0);
  const totalValuationSell = products.reduce((acc, p) => acc + (p.currentStock * p.sellingPrice), 0);

  const formatMoney = (val: number) => {
    return val.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' د.ج';
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        backgroundColor: 'var(--color-bg-surface)',
        direction: 'rtl',
        fontFamily: 'Almarai, sans-serif',
        overflow: 'hidden',
      }}
    >
      {/* Top Header / Stats Row */}
      <div
        style={{
          padding: '16px 24px',
          borderBottom: '1px solid var(--color-border)',
          backgroundColor: 'var(--color-bg-surface)',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '8px',
                backgroundColor: 'rgba(245, 158, 11, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--color-accent)',
              }}
            >
              <Boxes size={24} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                إدارة المخزون والمواد (Quincaillerie Stock)
              </h1>
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--color-text-muted)' }}>
                بطاقات السلع، تتبع الحركات التاريخية، وتعديلات الجرد المتوافقة محاسبياً مع نظام SCF
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              onClick={() => setMovementsTarget({})}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 16px',
                borderRadius: '6px',
                backgroundColor: 'var(--color-bg-surface)',
                border: '1px solid var(--color-border)',
                color: 'var(--color-text-main)',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <History size={16} color="var(--color-accent)" />
              سجل الحركات العام
            </button>

            <button
              id="btn-add-product"
              onClick={() => setEditingModalState({ isOpen: true, product: null })}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 18px',
                borderRadius: '6px',
                backgroundColor: 'var(--color-accent)',
                border: 'none',
                color: 'var(--color-text-inverse)',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Plus size={16} strokeWidth={3} />
              إضافة مادة جديدة
            </button>
          </div>
        </div>

        {/* KPI Summary Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px' }}>
          {/* Card 1: Total items */}
          <div
            style={{
              padding: '12px 16px',
              borderRadius: '8px',
              backgroundColor: 'var(--color-bg-surface)',
              border: '1px solid var(--color-border)',
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
            }}
          >
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '6px',
                backgroundColor: 'rgba(59, 130, 246, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--color-primary-light)',
              }}
            >
              <Package size={20} />
            </div>
            <div>
              <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>إجمالي المواد المسجلة</div>
              <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                {totalProductsCount} مادة
              </div>
            </div>
          </div>

          {/* Card 2: Alerts min stock */}
          <div
            id="kpi-low-stock"
            onClick={() => setStockFilter(stockFilter === 'ALERT' ? 'ALL' : 'ALERT')}
            style={{
              padding: '12px 16px',
              borderRadius: '8px',
              backgroundColor: alertCount > 0 ? 'rgba(245, 158, 11, 0.1)' : 'var(--color-bg-surface)',
              border: `1px solid ${alertCount > 0 ? 'var(--color-accent)' : 'var(--color-border)'}`,
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
              cursor: 'pointer',
            }}
          >
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '6px',
                backgroundColor: 'rgba(245, 158, 11, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--color-accent)',
              }}
            >
              <AlertTriangle size={20} />
            </div>
            <div>
              <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>تنبيهات نقص المخزون (Min)</div>
              <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--color-accent)' }}>
                {alertCount} مادة حرجة
              </div>
            </div>
          </div>

          {/* Card 3: Out of stock */}
          <div
            id="kpi-out-stock"
            onClick={() => setStockFilter(stockFilter === 'OUT' ? 'ALL' : 'OUT')}
            style={{
              padding: '12px 16px',
              borderRadius: '8px',
              backgroundColor: outOfStockCount > 0 ? 'rgba(239, 68, 68, 0.1)' : 'var(--color-bg-surface)',
              border: `1px solid ${outOfStockCount > 0 ? 'var(--color-danger)' : 'var(--color-border)'}`,
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
              cursor: 'pointer',
            }}
          >
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '6px',
                backgroundColor: 'rgba(239, 68, 68, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--color-danger)',
              }}
            >
              <XCircle size={20} />
            </div>
            <div>
              <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>مواد نفدت كلياً (0 أو أقل)</div>
              <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--color-danger)' }}>
                {outOfStockCount} مادة
              </div>
            </div>
          </div>

          {/* Card 4: Valuation */}
          <div
            style={{
              padding: '12px 16px',
              borderRadius: '8px',
              backgroundColor: 'var(--color-bg-surface)',
              border: '1px solid var(--color-border)',
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
            }}
          >
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '6px',
                backgroundColor: 'rgba(16, 185, 129, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--color-success)',
              }}
            >
              <TrendingUp size={20} />
            </div>
            <div>
              <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>قيمة المخزون بسعر الشراء</div>
              <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--color-success)' }}>
                {formatMoney(totalValuationBuy)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div
        style={{
          padding: '12px 24px',
          backgroundColor: 'var(--color-bg-surface)',
          borderBottom: '1px solid var(--color-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
        }}
      >
        {/* Search Input */}
        <div
          style={{
            position: 'relative',
            flex: '1',
            maxWidth: '460px',
          }}
        >
          <Search
            size={18}
            style={{
              position: 'absolute',
              right: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--color-text-muted)',
            }}
          />
          <input
            id="input-inventory-search"
            type="text"
            placeholder="البحث بالاسم العربي، الفرنسي، المرجع (REF)، أو الباركود..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '10px 40px 10px 14px',
              borderRadius: '6px',
              backgroundColor: 'var(--color-bg-surface)',
              border: '1px solid var(--color-border)',
              color: 'var(--color-text-main)',
              fontSize: '13px',
              outline: 'none',
              fontFamily: 'Almarai, sans-serif',
            }}
          />
        </div>

        {/* Filter Pills */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            onClick={() => setStockFilter('ALL')}
            style={{
              padding: '7px 14px',
              borderRadius: '6px',
              border: '1px solid',
              borderColor: stockFilter === 'ALL' ? 'var(--color-accent)' : 'var(--color-border)',
              backgroundColor: stockFilter === 'ALL' ? 'rgba(245, 158, 11, 0.15)' : 'transparent',
              color: stockFilter === 'ALL' ? 'var(--color-accent)' : 'var(--color-text-muted)',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            الكل ({products.length})
          </button>

          <button
            id="filter-available"
            onClick={() => setStockFilter('AVAILABLE')}
            style={{
              padding: '7px 14px',
              borderRadius: '6px',
              border: '1px solid',
              borderColor: stockFilter === 'AVAILABLE' ? 'var(--color-success)' : 'var(--color-border)',
              backgroundColor: stockFilter === 'AVAILABLE' ? 'rgba(16, 185, 129, 0.15)' : 'transparent',
              color: stockFilter === 'AVAILABLE' ? 'var(--color-success)' : 'var(--color-text-muted)',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            متوفر طبيعي
          </button>

          <button
            id="filter-alert"
            onClick={() => setStockFilter('ALERT')}
            style={{
              padding: '7px 14px',
              borderRadius: '6px',
              border: '1px solid',
              borderColor: stockFilter === 'ALERT' ? 'var(--color-accent)' : 'var(--color-border)',
              backgroundColor: stockFilter === 'ALERT' ? 'rgba(245, 158, 11, 0.15)' : 'transparent',
              color: stockFilter === 'ALERT' ? 'var(--color-accent)' : 'var(--color-text-muted)',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            نقص مخزون ({alertCount})
          </button>

          <button
            id="filter-out"
            onClick={() => setStockFilter('OUT')}
            style={{
              padding: '7px 14px',
              borderRadius: '6px',
              border: '1px solid',
              borderColor: stockFilter === 'OUT' ? 'var(--color-danger)' : 'var(--color-border)',
              backgroundColor: stockFilter === 'OUT' ? 'rgba(239, 68, 68, 0.15)' : 'transparent',
              color: stockFilter === 'OUT' ? 'var(--color-danger)' : 'var(--color-text-muted)',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            نافد ({outOfStockCount})
          </button>

          <button
            onClick={loadProducts}
            title="تحديث البيانات"
            style={{
              padding: '7px 10px',
              borderRadius: '6px',
              border: '1px solid var(--color-border)',
              backgroundColor: 'var(--color-bg-surface)',
              color: 'var(--color-text-muted)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {/* Main Table Content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 24px' }}>
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            fontSize: '13px',
            backgroundColor: 'var(--color-bg-surface)',
            borderRadius: '8px',
            overflow: 'hidden',
            border: '1px solid var(--color-border)',
          }}
        >
          <thead>
            <tr
              style={{
                backgroundColor: 'var(--color-bg-surface)',
                borderBottom: '1px solid var(--color-border)',
                color: 'var(--color-text-muted)',
                textAlign: 'right',
              }}
            >
              <th style={{ padding: '12px 14px', width: '100px' }}>المرجع</th>
              <th style={{ padding: '12px 14px', width: '130px' }}>الباركود</th>
              <th style={{ padding: '12px 14px' }}>تعيين المادة والبيان</th>
              <th style={{ padding: '12px 14px', width: '70px', textAlign: 'center' }}>الوحدة</th>
              <th style={{ padding: '12px 14px', width: '110px', textAlign: 'left' }}>سعر الشراء</th>
              <th style={{ padding: '12px 14px', width: '110px', textAlign: 'left' }}>سعر التجزئة</th>
              <th style={{ padding: '12px 14px', width: '110px', textAlign: 'left' }}>سعر الجملة</th>
              <th style={{ padding: '12px 14px', width: '100px', textAlign: 'center' }}>المخزون الحالي</th>
              <th style={{ padding: '12px 14px', width: '90px', textAlign: 'center' }}>الحد الأدنى</th>
              <th style={{ padding: '12px 14px', width: '120px', textAlign: 'center' }}>الحالة</th>
              <th style={{ padding: '12px 14px', width: '170px', textAlign: 'center' }}>الإجراءات</th>
            </tr>
          </thead>
          <tbody>
            {filteredProducts.map((p, idx) => {
              const isAlert = p.currentStock > 0 && p.currentStock <= p.minStock;
              const isOut = p.currentStock <= 0;

              return (
                <tr
                  key={p.id}
                  id={`row-product-${p.internalRef}`}
                  style={{
                    borderBottom: '1px solid var(--color-border)',
                    backgroundColor: idx % 2 === 0 ? 'transparent' : 'var(--color-table-row-alt)',
                    transition: 'background-color 0.15s ease',
                  }}
                >
                  {/* Ref */}
                  <td style={{ padding: '12px 14px', fontWeight: 700, color: 'var(--color-accent)', fontFamily: 'monospace' }}>
                    {p.internalRef}
                  </td>

                  {/* Barcode */}
                  <td style={{ padding: '12px 14px', color: 'var(--color-text-muted)', fontFamily: 'monospace', fontSize: '12px' }}>
                    {p.barcode}
                  </td>

                  {/* Name */}
                  <td style={{ padding: '12px 14px' }}>
                    <div style={{ fontWeight: 700, color: 'var(--color-text-main)' }}>{p.nameAr}</div>
                    {p.nameFr && (
                      <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', direction: 'ltr', textAlign: 'right' }}>
                        {p.nameFr}
                      </div>
                    )}
                  </td>

                  {/* Unit */}
                  <td style={{ padding: '12px 14px', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                    {p.unitSymbol}
                  </td>

                  {/* Buy Price */}
                  <td style={{ padding: '12px 14px', textAlign: 'left', color: 'var(--color-text-muted)', direction: 'ltr' }}>
                    {p.purchasePrice.toLocaleString('fr-FR', { minimumFractionDigits: 2 })}
                  </td>

                  {/* Sell Price */}
                  <td style={{ padding: '12px 14px', textAlign: 'left', fontWeight: 700, color: 'var(--color-text-main)', direction: 'ltr' }}>
                    {p.sellingPrice.toLocaleString('fr-FR', { minimumFractionDigits: 2 })}
                  </td>

                  {/* Wholesale Price */}
                  <td style={{ padding: '12px 14px', textAlign: 'left', color: 'var(--color-text-muted)', direction: 'ltr' }}>
                    {p.wholesalePrice.toLocaleString('fr-FR', { minimumFractionDigits: 2 })}
                  </td>

                  {/* Current Stock */}
                  <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                    <span
                      style={{
                        padding: '4px 10px',
                        borderRadius: '4px',
                        fontWeight: 800,
                        fontSize: '13px',
                        backgroundColor: isOut
                          ? 'rgba(239, 68, 68, 0.2)'
                          : isAlert
                          ? 'rgba(245, 158, 11, 0.2)'
                          : 'rgba(16, 185, 129, 0.15)',
                        color: isOut ? 'var(--color-danger)' : isAlert ? 'var(--color-accent)' : 'var(--color-success)',
                      }}
                    >
                      {p.currentStock} {p.unitSymbol}
                    </span>
                  </td>

                  {/* Min Stock */}
                  <td style={{ padding: '12px 14px', textAlign: 'center', color: 'var(--color-text-muted)', fontWeight: 600 }}>
                    {p.minStock}
                  </td>

                  {/* Status Pill */}
                  <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                    {isOut ? (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '3px 8px',
                          borderRadius: '12px',
                          fontSize: '11px',
                          fontWeight: 700,
                          backgroundColor: 'rgba(239, 68, 68, 0.15)',
                          color: 'var(--color-danger)',
                          border: '1px solid rgba(239, 68, 68, 0.3)',
                        }}
                      >
                        <XCircle size={12} /> نفد كلياً
                      </span>
                    ) : isAlert ? (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '3px 8px',
                          borderRadius: '12px',
                          fontSize: '11px',
                          fontWeight: 700,
                          backgroundColor: 'rgba(245, 158, 11, 0.15)',
                          color: 'var(--color-accent)',
                          border: '1px solid rgba(245, 158, 11, 0.3)',
                        }}
                      >
                        <AlertTriangle size={12} /> عتبة حرجة
                      </span>
                    ) : (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '3px 8px',
                          borderRadius: '12px',
                          fontSize: '11px',
                          fontWeight: 700,
                          backgroundColor: 'rgba(16, 185, 129, 0.12)',
                          color: 'var(--color-success)',
                          border: '1px solid rgba(16, 185, 129, 0.25)',
                        }}
                      >
                        <CheckCircle2 size={12} /> متوفر
                      </span>
                    )}
                  </td>

                  {/* Action Buttons */}
                  <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                      {/* Stock Adjustment Button */}
                      <button
                        id={`btn-adjust-${p.internalRef}`}
                        onClick={() => setAdjustingProduct(p)}
                        title="تسوية جرد أو تصحيح الكمية"
                        style={{
                          padding: '6px 10px',
                          borderRadius: '4px',
                          backgroundColor: 'rgba(245, 158, 11, 0.15)',
                          border: '1px solid rgba(245, 158, 11, 0.3)',
                          color: 'var(--color-accent)',
                          fontSize: '11px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        <SlidersHorizontal size={13} />
                        تسوية
                      </button>

                      {/* Stock Movements History Button */}
                      <button
                        id={`btn-movements-${p.internalRef}`}
                        onClick={() => setMovementsTarget({ id: p.id, name: p.nameAr })}
                        title="سجل الحركات التاريخية لهذه المادة"
                        style={{
                          padding: '6px',
                          borderRadius: '4px',
                          backgroundColor: 'var(--color-bg-surface)',
                          border: '1px solid var(--color-border)',
                          color: 'var(--color-text-muted)',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                        }}
                      >
                        <History size={14} />
                      </button>

                      {/* Edit Product Card Button */}
                      <button
                        id={`btn-edit-${p.internalRef}`}
                        onClick={() => setEditingModalState({ isOpen: true, product: p })}
                        title="تعديل بيانات بطاقة المادة"
                        style={{
                          padding: '6px',
                          borderRadius: '4px',
                          backgroundColor: 'var(--color-bg-surface)',
                          border: '1px solid var(--color-border)',
                          color: 'var(--color-text-muted)',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                        }}
                      >
                        <Edit size={14} />
                      </button>

                      {/* Delete / Archive Product Button */}
                      <button
                        id={`btn-delete-${p.internalRef}`}
                        onClick={() => handleInitiateDelete(p)}
                        title="حذف أو أرشفة المادة"
                        style={{
                          padding: '6px',
                          borderRadius: '4px',
                          backgroundColor: 'var(--color-danger-subtle)',
                          border: '1px solid var(--color-danger-border)',
                          color: 'var(--color-danger)',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {filteredProducts.length === 0 && !loading && (
          <div
            style={{
              padding: '60px 20px',
              textAlign: 'center',
              color: 'var(--color-text-muted)',
              backgroundColor: 'var(--color-bg-surface)',
              borderRadius: '8px',
              marginTop: '12px',
              border: '1px dashed var(--color-border)',
            }}
          >
            <Boxes size={48} style={{ opacity: 0.3, marginBottom: '12px' }} />
            <div style={{ fontSize: '15px', fontWeight: 600 }}>لم يتم العثور على أي مواد مطابقة للبحث أو الفلتر المختار</div>
          </div>
        )}
      </div>

      {/* Stock Adjustment Modal */}
      {adjustingProduct && (
        <StockAdjustmentModal
          product={adjustingProduct}
          cashierId={cashierId}
          onClose={() => setAdjustingProduct(null)}
          onSuccess={(res) => {
            setAdjustingProduct(null);
            loadProducts();
          }}
        />
      )}

      {/* Stock Movements Modal */}
      {movementsTarget && (
        <StockMovementsModal
          productId={movementsTarget.id}
          productName={movementsTarget.name}
          onClose={() => setMovementsTarget(null)}
        />
      )}

      {/* Product Edit / Create Modal */}
      {editingModalState.isOpen && (
        <ProductEditModal
          product={editingModalState.product}
          onClose={() => setEditingModalState({ isOpen: false, product: null })}
          onSuccess={() => {
            setEditingModalState({ isOpen: false, product: null });
            loadProducts();
          }}
        />
      )}

      {/* Delete / Archive Confirmation Modal */}
      {deleteModalState.isOpen && deleteModalState.product && deleteModalState.checkResult && (
        <ConfirmDeleteModal
          entityType="منتج"
          entityName={deleteModalState.product.nameAr}
          entityRef={deleteModalState.product.internalRef}
          checkResult={deleteModalState.checkResult}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteModalState({ isOpen: false, product: null, checkResult: null })}
        />
      )}
    </div>
  );
};
