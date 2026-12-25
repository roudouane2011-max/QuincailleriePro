import React, { useState, useEffect } from 'react';
import { Building2, Search, Plus, FileText, Phone, MapPin, RefreshCw, ArrowRight, Trash2 } from 'lucide-react';
import { SupplierDetail, CheckDeleteResult } from '../../preload/electron-api';
import { SupplierEditModal } from './SupplierEditModal';
import { SupplierLedgerModal } from './SupplierLedgerModal';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

interface SuppliersViewProps {
  onBackToDashboard: () => void;
  cashierId: number;
}

export const SuppliersView: React.FC<SuppliersViewProps> = ({ onBackToDashboard, cashierId }) => {
  const [suppliers, setSuppliers] = useState<SupplierDetail[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // Modals state
  const [editingSupplier, setEditingSupplier] = useState<{ isOpen: boolean; supplier: SupplierDetail | null }>({
    isOpen: false,
    supplier: null,
  });
  const [ledgerSupplier, setLedgerSupplier] = useState<SupplierDetail | null>(null);
  const [deleteModalState, setDeleteModalState] = useState<{
    isOpen: boolean;
    supplier: SupplierDetail | null;
    checkResult: CheckDeleteResult | null;
  }>({
    isOpen: false,
    supplier: null,
    checkResult: null
  });

  const handleInitiateDelete = async (s: SupplierDetail) => {
    if (!window.electronAPI) return;
    try {
      const check = await window.electronAPI.purchasesCheckDeleteSupplier(s.id);
      setDeleteModalState({
        isOpen: true,
        supplier: s,
        checkResult: check
      });
    } catch (err) {
      console.error('Failed to check supplier delete eligibility:', err);
    }
  };

  const handleConfirmDelete = async (forceArchive: boolean) => {
    if (!window.electronAPI || !deleteModalState.supplier) return;
    try {
      await window.electronAPI.purchasesDeleteSupplier({
        supplierId: deleteModalState.supplier.id,
        forceArchive
      });
      setDeleteModalState({ isOpen: false, supplier: null, checkResult: null });
      loadSuppliers();
    } catch (err) {
      console.error('Failed to delete/archive supplier:', err);
    }
  };

  const loadSuppliers = async () => {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const list = await window.electronAPI.purchasesGetSuppliers(searchQuery);
        setSuppliers(list);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSuppliers();
  }, [searchQuery]);

  const totalPayables = suppliers.reduce((acc, s) => acc + (s.balance > 0 ? s.balance : 0), 0);
  const totalPurchasesSum = suppliers.reduce((acc, s) => acc + s.totalPurchases, 0);

  const formatMoney = (val: number | undefined | null) => {
    return (val ?? 0).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' د.ج';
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
      {/* Top Header */}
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <button
              onClick={onBackToDashboard}
              style={{
                padding: '6px 12px',
                borderRadius: '8px',
                border: '1px solid var(--color-border)',
                backgroundColor: 'var(--color-bg-surface)',
                color: 'var(--color-text-main)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '12px',
                fontWeight: 600,
              }}
            >
              <ArrowRight size={16} />
              <span>الرئيسية</span>
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(59, 130, 246, 0.15)',
                  color: 'var(--color-primary-light)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Building2 size={22} />
              </div>
              <div>
                <h1 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                  إدارة الموردين والشركات (Suppliers Directory)
                </h1>
                <p style={{ margin: 0, fontSize: '12px', color: 'var(--color-text-muted)' }}>
                  بطاقات الموردين، متابعة الديون المستحقة، وسجلات الأستاذ الموثقة
                </p>
              </div>
            </div>
          </div>

          <button
            id="btn-add-supplier"
            onClick={() => setEditingSupplier({ isOpen: true, supplier: null })}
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
            إضافة مورد جديد
          </button>
        </div>

        {/* Summary KPI Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px' }}>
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
                width: '38px',
                height: '38px',
                borderRadius: '6px',
                backgroundColor: 'rgba(59, 130, 246, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--color-primary-light)',
              }}
            >
              <Building2 size={20} />
            </div>
            <div>
              <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>إجمالي الموردين والشركات</div>
              <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                {suppliers.length} مورد معتمد
              </div>
            </div>
          </div>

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
                width: '38px',
                height: '38px',
                borderRadius: '6px',
                backgroundColor: 'rgba(239, 68, 68, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--color-danger)',
              }}
            >
              <Building2 size={20} />
            </div>
            <div>
              <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>إجمالي مستحقات الموردين (ديون علينا)</div>
              <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--color-danger)' }}>
                {formatMoney(totalPayables)}
              </div>
            </div>
          </div>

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
                width: '38px',
                height: '38px',
                borderRadius: '6px',
                backgroundColor: 'rgba(16, 185, 129, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--color-success)',
              }}
            >
              <FileText size={20} />
            </div>
            <div>
              <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>إجمالي المشتريات التراكمية</div>
              <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--color-success)' }}>
                {formatMoney(totalPurchasesSum)}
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
        }}
      >
        <div style={{ position: 'relative', width: '380px' }}>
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
            type="text"
            placeholder="البحث باسم المورد، الهاتف، أو الشخص المسؤول..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '9px 38px 9px 12px',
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

        <button
          onClick={loadSuppliers}
          title="تحديث"
          style={{
            padding: '8px 12px',
            borderRadius: '6px',
            border: '1px solid var(--color-border)',
            backgroundColor: 'var(--color-bg-surface)',
            color: 'var(--color-text-muted)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '12px',
          }}
        >
          <RefreshCw size={14} />
          تحديث
        </button>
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
              <th style={{ padding: '12px 14px', width: '60px' }}>#</th>
              <th style={{ padding: '12px 14px' }}>اسم المورد / الشركة</th>
              <th style={{ padding: '12px 14px' }}>الشخص المسؤول</th>
              <th style={{ padding: '12px 14px' }}>الهاتف</th>
              <th style={{ padding: '12px 14px' }}>العنوان</th>
              <th style={{ padding: '12px 14px', textAlign: 'left' }}>الرصيد المستحق (د.ج)</th>
              <th style={{ padding: '12px 14px', textAlign: 'center', width: '180px' }}>الإجراءات</th>
            </tr>
          </thead>
          <tbody>
            {suppliers.map((s, idx) => (
              <tr
                key={s.id}
                id={`row-supplier-${s.id}`}
                style={{
                  borderBottom: '1px solid var(--color-border)',
                  backgroundColor: idx % 2 === 0 ? 'transparent' : 'var(--color-table-row-alt)',
                }}
              >
                <td style={{ padding: '12px 14px', color: 'var(--color-text-muted)', fontFamily: 'monospace' }}>
                  {s.id}
                </td>
                <td style={{ padding: '12px 14px', fontWeight: 700, color: 'var(--color-text-main)' }}>
                  {s.name}
                </td>
                <td style={{ padding: '12px 14px', color: 'var(--color-text-muted)' }}>
                  {s.contactPerson || '—'}
                </td>
                <td style={{ padding: '12px 14px', color: 'var(--color-text-muted)', direction: 'ltr', textAlign: 'right' }}>
                  {s.phone || '—'}
                </td>
                <td style={{ padding: '12px 14px', color: 'var(--color-text-muted)' }}>
                  {s.address || '—'}
                </td>
                <td style={{ padding: '12px 14px', textAlign: 'left', fontWeight: 800, color: s.balance > 0 ? 'var(--color-danger)' : 'var(--color-success)', direction: 'ltr' }}>
                  {formatMoney(s.balance)}
                </td>
                <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                    <button
                      id={`btn-ledger-supplier-${s.id}`}
                      onClick={() => setLedgerSupplier(s)}
                      title="سجل الأستاذ وكشف حساب المورد"
                      style={{
                        padding: '6px 12px',
                        borderRadius: '4px',
                        backgroundColor: 'rgba(59, 130, 246, 0.15)',
                        border: '1px solid rgba(59, 130, 246, 0.3)',
                        color: 'var(--color-primary-lighter)',
                        fontSize: '11px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      <FileText size={13} />
                      كشف الحساب
                    </button>

                    <button
                      id={`btn-edit-supplier-${s.id}`}
                      onClick={() => setEditingSupplier({ isOpen: true, supplier: s })}
                      style={{
                        padding: '6px 10px',
                        borderRadius: '4px',
                        backgroundColor: 'var(--color-bg-surface)',
                        border: '1px solid var(--color-border)',
                        color: 'var(--color-text-muted)',
                        fontSize: '11px',
                        cursor: 'pointer',
                      }}
                    >
                      تعديل
                    </button>

                    <button
                      id={`btn-delete-supplier-${s.id}`}
                      onClick={() => handleInitiateDelete(s)}
                      title="حذف أو أرشفة المورد"
                      style={{
                        padding: '6px 8px',
                        borderRadius: '4px',
                        backgroundColor: 'var(--color-danger-subtle)',
                        border: '1px solid var(--color-danger-border)',
                        color: 'var(--color-danger)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {suppliers.length === 0 && !loading && (
          <div style={{ padding: '50px 0', textAlign: 'center', color: 'var(--color-text-muted)' }}>
            لم يتم العثور على أي موردين مطابقين للبحث
          </div>
        )}
      </div>

      {/* Edit/Create Modal */}
      {editingSupplier.isOpen && (
        <SupplierEditModal
          supplier={editingSupplier.supplier}
          onClose={() => setEditingSupplier({ isOpen: false, supplier: null })}
          onSuccess={() => {
            setEditingSupplier({ isOpen: false, supplier: null });
            loadSuppliers();
          }}
        />
      )}

      {/* Ledger Modal */}
      {ledgerSupplier && (
        <SupplierLedgerModal
          supplier={ledgerSupplier}
          onClose={() => setLedgerSupplier(null)}
        />
      )}

      {/* Delete / Archive Confirmation Modal */}
      {deleteModalState.isOpen && deleteModalState.supplier && deleteModalState.checkResult && (
        <ConfirmDeleteModal
          entityType="مورد"
          entityName={deleteModalState.supplier.name}
          entityRef={`SUP-${deleteModalState.supplier.id}`}
          checkResult={deleteModalState.checkResult}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteModalState({ isOpen: false, supplier: null, checkResult: null })}
        />
      )}
    </div>
  );
};
