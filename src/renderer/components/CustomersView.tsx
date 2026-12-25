import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  UserPlus,
  BookOpen,
  DollarSign,
  AlertCircle,
  Trash2,
  Phone,
  MapPin,
  ShieldAlert,
  ArrowRight
} from 'lucide-react';
import { CustomerDetail, SettleDebtResult, VoucherReceiptPayload, CheckDeleteResult } from '../../preload/electron-api';
import { CustomerLedgerModal } from './CustomerLedgerModal';
import { DebtSettlementModal } from './DebtSettlementModal';
import { VoucherPreviewModal } from './VoucherPreviewModal';
import { CustomerEditModal } from './CustomerEditModal';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

interface CustomersViewProps {
  onBackToDashboard: () => void;
  cashierId: number;
}

export const CustomersView: React.FC<CustomersViewProps> = ({ onBackToDashboard, cashierId }) => {
  const [customers, setCustomers] = useState<CustomerDetail[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyDebtors, setOnlyDebtors] = useState(false);
  const [loading, setLoading] = useState(true);

  // Modals state
  const [selectedCustomerForLedger, setSelectedCustomerForLedger] = useState<CustomerDetail | null>(null);
  const [selectedCustomerForSettle, setSelectedCustomerForSettle] = useState<CustomerDetail | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<CustomerDetail | null | 'NEW'>(null);
  const [voucherModalData, setVoucherModalData] = useState<{ voucher: VoucherReceiptPayload; rawHex?: string } | null>(null);
  const [deleteModalState, setDeleteModalState] = useState<{
    isOpen: boolean;
    customer: CustomerDetail | null;
    checkResult: CheckDeleteResult | null;
  }>({
    isOpen: false,
    customer: null,
    checkResult: null
  });

  const handleInitiateDelete = async (c: CustomerDetail) => {
    if (!window.electronAPI) return;
    try {
      const check = await window.electronAPI.customersCheckDelete(c.id);
      setDeleteModalState({
        isOpen: true,
        customer: c,
        checkResult: check
      });
    } catch (err) {
      console.error('Failed to check customer delete eligibility:', err);
    }
  };

  const handleConfirmDelete = async (forceArchive: boolean) => {
    if (!window.electronAPI || !deleteModalState.customer) return;
    try {
      await window.electronAPI.customersDelete({
        customerId: deleteModalState.customer.id,
        forceArchive
      });
      setDeleteModalState({ isOpen: false, customer: null, checkResult: null });
      loadData();
    } catch (err) {
      console.error('Failed to delete/archive customer:', err);
    }
  };
  const [notification, setNotification] = useState<{ msg: string; type: 'success' | 'warning' } | null>(null);

  const loadData = () => {
    setLoading(true);
    if (window.electronAPI) {
      window.electronAPI.customersGetAll(searchQuery).then((data) => {
        setCustomers(data);
        setLoading(false);
      }).catch((err) => {
        console.error(err);
        setLoading(false);
      });
    }
  };

  useEffect(() => {
    loadData();

    // Event listeners for screenshot testing
    const handleTestOpenLedger = () => {
      // Find customer #2
      if (window.electronAPI) {
        window.electronAPI.customersGetAll().then((custs) => {
          const c2 = custs.find((c) => c.id === 2);
          if (c2) setSelectedCustomerForLedger(c2);
        });
      }
    };

    const handleTestOpenSettle = () => {
      setSelectedCustomerForLedger(null);
      if (window.electronAPI) {
        window.electronAPI.customersGetAll().then((custs) => {
          const c2 = custs.find((c) => c.id === 2);
          if (c2) setSelectedCustomerForSettle(c2);
        });
      }
    };

    const handleTestConfirmSettle = async () => {
      setSelectedCustomerForSettle(null);
      if (window.electronAPI) {
        // Execute settlement of 10,200 DZD for customer #2
        const res = await window.electronAPI.customersSettleDebt({
          customerId: 2,
          amount: 10200,
          paymentMethod: 'CASH',
          notes: 'تسديد دفعة حساب نقداً عند الصندوق',
          cashierId: 1
        });
        if (res.success && res.receiptNumber) {
          const vRes = await window.electronAPI.customersGetVoucherData(res.receiptNumber);
          if (vRes) {
            setVoucherModalData({ voucher: vRes.data, rawHex: vRes.rawHex });
          }
        }
        loadData();
      }
    };

    window.addEventListener('test:open-customer-ledger', handleTestOpenLedger);
    window.addEventListener('test:open-debt-settle', handleTestOpenSettle);
    window.addEventListener('test:confirm-debt-settle', handleTestConfirmSettle);

    return () => {
      window.removeEventListener('test:open-customer-ledger', handleTestOpenLedger);
      window.removeEventListener('test:open-debt-settle', handleTestOpenSettle);
      window.removeEventListener('test:confirm-debt-settle', handleTestConfirmSettle);
    };
  }, [searchQuery]);

  const showToast = (msg: string, type: 'success' | 'warning' = 'success') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const filteredCustomers = customers.filter((c) => {
    if (onlyDebtors && c.balance <= 0) return false;
    return true;
  });

  const totalDebts = customers.reduce((acc, c) => acc + (c.balance > 0 ? c.balance : 0), 0);
  const debtorCount = customers.filter((c) => c.balance > 0).length;

  const handleSettleSuccess = async (res: SettleDebtResult, printReceipt: boolean) => {
    setSelectedCustomerForSettle(null);
    showToast(`تم تسديد الدين بنجاح! سند رقم: ${res.receiptNumber}`, 'success');
    loadData();

    if (printReceipt && res.receiptNumber && window.electronAPI) {
      const vRes = await window.electronAPI.customersGetVoucherData(res.receiptNumber);
      if (vRes) {
        setVoucherModalData({ voucher: vRes.data, rawHex: vRes.rawHex });
      }
    }
  };

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      backgroundColor: 'var(--color-bg-surface)',
      color: 'var(--color-text-main)',
      direction: 'rtl',
      fontFamily: 'Almarai, sans-serif'
    }}>
      {/* Top Header */}
      <div style={{
        height: '56px',
        backgroundColor: 'var(--color-bg-surface)',
        borderBottom: '1px solid var(--color-border)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 20px',
        flexShrink: 0
      }}>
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
              fontWeight: 600
            }}
          >
            <ArrowRight size={16} />
            <span>لوحة التحكم الرئيسية</span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 10px',
              borderRadius: '6px',
              backgroundColor: 'rgba(236, 72, 153, 0.15)',
              color: 'var(--color-accent-light)',
              fontSize: '11px',
              fontWeight: 700
            }}>
              <Users size={14} />
              دفتر الزبائن وسجل الأستاذ (SCF Customer Accounts)
            </span>
          </div>
        </div>

        {notification && (
          <div style={{
            padding: '6px 14px',
            borderRadius: '6px',
            backgroundColor: notification.type === 'success' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(245, 158, 11, 0.2)',
            border: `1px solid ${notification.type === 'success' ? 'var(--color-success)' : 'var(--color-accent)'}`,
            color: notification.type === 'success' ? 'var(--color-success-light)' : 'var(--color-accent-light)',
            fontSize: '12px',
            fontWeight: 700
          }}>
            {notification.msg}
          </div>
        )}

        <button
          onClick={() => setEditingCustomer('NEW')}
          style={{
            padding: '8px 16px',
            borderRadius: '8px',
            border: 'none',
            backgroundColor: 'var(--color-primary)',
            color: 'var(--color-text-main)',
            fontSize: '12px',
            fontWeight: 800,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          <UserPlus size={16} />
          إضافة زبون جديد
        </button>
      </div>

      {/* KPI Cards Banner */}
      <div style={{
        padding: '16px 20px',
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: '14px',
        backgroundColor: 'var(--color-bg-surface)',
        borderBottom: '1px solid var(--color-border)'
      }}>
        {/* Total Debts */}
        <div style={{
          backgroundColor: 'var(--color-bg-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: '12px',
          padding: '14px 18px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-text-muted)' }}>
              إجمالي ديون الزبائن المستحقة (Total Créances)
            </div>
            <div style={{ fontSize: '24px', fontWeight: 900, color: 'var(--color-danger-light)', marginTop: '4px' }}>
              {totalDebts.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} د.ج
            </div>
          </div>
          <div style={{
            width: '42px',
            height: '42px',
            borderRadius: '10px',
            backgroundColor: 'rgba(239, 68, 68, 0.15)',
            color: 'var(--color-danger-light)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <ShieldAlert size={22} />
          </div>
        </div>

        {/* Debtor Count */}
        <div style={{
          backgroundColor: 'var(--color-bg-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: '12px',
          padding: '14px 18px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-text-muted)' }}>
              الزبائن والمقاولين المدينين حالياً
            </div>
            <div style={{ fontSize: '24px', fontWeight: 900, color: 'var(--color-accent)', marginTop: '4px' }}>
              {debtorCount} زبون مدين
            </div>
          </div>
          <div style={{
            width: '42px',
            height: '42px',
            borderRadius: '10px',
            backgroundColor: 'rgba(245, 158, 11, 0.15)',
            color: 'var(--color-accent)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <DollarSign size={22} />
          </div>
        </div>

        {/* Total Registered */}
        <div style={{
          backgroundColor: 'var(--color-bg-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: '12px',
          padding: '14px 18px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-text-muted)' }}>
              إجمالي الزبائن المسجلين في النظام
            </div>
            <div style={{ fontSize: '24px', fontWeight: 900, color: 'var(--color-text-main)', marginTop: '4px' }}>
              {customers.length} زبون
            </div>
          </div>
          <div style={{
            width: '42px',
            height: '42px',
            borderRadius: '10px',
            backgroundColor: 'rgba(37, 99, 235, 0.15)',
            color: 'var(--color-primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <Users size={22} />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div style={{
        padding: '12px 20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: '1px solid var(--color-border)'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          backgroundColor: 'var(--color-bg-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: '8px',
          padding: '0 12px',
          width: '340px'
        }}>
          <Search size={16} color="var(--color-text-muted)" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث بالاسم أو رقم الهاتف..."
            style={{
              flex: 1,
              height: '36px',
              background: 'none',
              border: 'none',
              outline: 'none',
              color: 'var(--color-text-main)',
              fontFamily: 'Almarai, sans-serif',
              fontSize: '12px',
              paddingRight: '8px'
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={() => setOnlyDebtors(false)}
            style={{
              padding: '6px 14px',
              borderRadius: '6px',
              border: !onlyDebtors ? '1px solid var(--color-primary)' : '1px solid var(--color-border)',
              backgroundColor: !onlyDebtors ? 'var(--color-primary)' : 'var(--color-bg-surface)',
              color: !onlyDebtors ? 'var(--color-text-main)' : 'var(--color-text-muted)',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            كافة الزبائن ({customers.length})
          </button>

          <button
            onClick={() => setOnlyDebtors(true)}
            style={{
              padding: '6px 14px',
              borderRadius: '6px',
              border: onlyDebtors ? '1px solid var(--color-danger-light)' : '1px solid var(--color-border)',
              backgroundColor: onlyDebtors ? 'rgba(244, 63, 94, 0.2)' : 'var(--color-bg-surface)',
              color: onlyDebtors ? 'var(--color-danger-light)' : 'var(--color-text-muted)',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            الزبائن المدينون فقط ({debtorCount})
          </button>
        </div>
      </div>

      {/* Main Customers Table */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-text-muted)' }}>
            جارٍ تحميل بيانات الزبائن...
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-text-muted)' }}>
            لا يوجد أي زبون مطابق لمعايير البحث الحالية.
          </div>
        ) : (
          <div style={{
            backgroundColor: 'var(--color-bg-surface)',
            border: '1px solid var(--color-border)',
            borderRadius: '12px',
            overflow: 'hidden'
          }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px', textAlign: 'right' }}>
              <thead>
                <tr style={{
                  backgroundColor: 'var(--color-bg-surface)',
                  borderBottom: '1.5px solid var(--color-border)',
                  color: 'var(--color-text-muted)'
                }}>
                  <th style={{ padding: '12px 14px' }}>#</th>
                  <th style={{ padding: '12px 14px' }}>اسم الزبون / المؤسسة</th>
                  <th style={{ padding: '12px 14px' }}>الهاتف</th>
                  <th style={{ padding: '12px 14px' }}>العنوان / المقر</th>
                  <th style={{ padding: '12px 14px', textAlign: 'left' }}>سقف الائتمان</th>
                  <th style={{ padding: '12px 14px', textAlign: 'left' }}>الرصيد الحالي (الدين)</th>
                  <th style={{ padding: '12px 14px', textAlign: 'center' }}>الإجراءات المحاسبية</th>
                </tr>
              </thead>
              <tbody>
                {filteredCustomers.map((c) => {
                  const hasDebt = c.balance > 0;
                  return (
                    <tr key={c.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                      <td style={{ padding: '12px 14px', color: 'var(--color-text-muted)', fontWeight: 700 }}>
                        {c.id}
                      </td>
                      <td style={{ padding: '12px 14px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                        {c.name}
                      </td>
                      <td style={{ padding: '12px 14px', color: 'var(--color-text-muted)' }}>
                        {c.phone || '—'}
                      </td>
                      <td style={{ padding: '12px 14px', color: 'var(--color-text-muted)' }}>
                        {c.address || '—'}
                      </td>
                      <td style={{ padding: '12px 14px', textAlign: 'left', fontWeight: 600 }}>
                        {c.creditLimit > 0 ? `${c.creditLimit.toLocaleString('fr-FR')} د.ج` : 'نقدي فقط'}
                      </td>
                      <td style={{ padding: '12px 14px', textAlign: 'left' }}>
                        <span style={{
                          display: 'inline-block',
                          padding: '3px 10px',
                          borderRadius: '6px',
                          fontWeight: 800,
                          fontSize: '13px',
                          backgroundColor: hasDebt ? 'rgba(244, 63, 94, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                          color: hasDebt ? 'var(--color-danger-light)' : 'var(--color-success)'
                        }}>
                          {c.balance.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} د.ج
                        </span>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                          <button
                            onClick={() => setSelectedCustomerForLedger(c)}
                            title="عرض كشف الحساب وسجل الأستاذ"
                            style={{
                              padding: '5px 10px',
                              borderRadius: '6px',
                              border: '1px solid var(--color-border)',
                              backgroundColor: 'var(--color-bg-surface)',
                              color: 'var(--color-primary)',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                              fontSize: '11px',
                              fontWeight: 700
                            }}
                          >
                            <BookOpen size={13} />
                            سجل الأستاذ
                          </button>

                          {hasDebt && (
                            <button
                              onClick={() => setSelectedCustomerForSettle(c)}
                              title="تسديد دين وإصدار سند قبض"
                              style={{
                                padding: '5px 10px',
                                borderRadius: '6px',
                                border: 'none',
                                backgroundColor: 'var(--color-accent)',
                                color: 'var(--color-text-inverse)',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                                fontSize: '11px',
                                fontWeight: 800
                              }}
                            >
                              <DollarSign size={13} />
                              تسديد دين [F5]
                            </button>
                          )}

                          <button
                            onClick={() => setEditingCustomer(c)}
                            title="تعديل بيانات الزبون"
                            style={{
                              padding: '5px 8px',
                              borderRadius: '6px',
                              border: '1px solid var(--color-border)',
                              backgroundColor: 'transparent',
                              color: 'var(--color-text-muted)',
                              cursor: 'pointer',
                              fontSize: '11px'
                            }}
                          >
                            تعديل
                          </button>

                          <button
                            id={`btn-delete-cust-${c.id}`}
                            onClick={() => handleInitiateDelete(c)}
                            title="حذف أو أرشفة الزبون"
                            style={{
                              padding: '5px 8px',
                              borderRadius: '6px',
                              border: '1px solid var(--color-danger-border)',
                              backgroundColor: 'var(--color-danger-subtle)',
                              color: 'var(--color-danger)',
                              cursor: 'pointer',
                              fontSize: '11px',
                              display: 'flex',
                              alignItems: 'center'
                            }}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Customer Ledger Modal */}
      {selectedCustomerForLedger && (
        <CustomerLedgerModal
          customer={selectedCustomerForLedger}
          onClose={() => setSelectedCustomerForLedger(null)}
          onOpenSettleDebt={() => setSelectedCustomerForSettle(selectedCustomerForLedger)}
        />
      )}

      {/* Debt Settlement Modal */}
      {selectedCustomerForSettle && (
        <DebtSettlementModal
          customer={selectedCustomerForSettle}
          cashierId={cashierId}
          onClose={() => setSelectedCustomerForSettle(null)}
          onSuccess={handleSettleSuccess}
        />
      )}

      {/* 80mm Voucher Preview Modal */}
      {voucherModalData && (
        <VoucherPreviewModal
          voucher={voucherModalData.voucher}
          rawHex={voucherModalData.rawHex}
          onClose={() => setVoucherModalData(null)}
        />
      )}

      {/* Customer Edit/Add Modal */}
      {editingCustomer && (
        <CustomerEditModal
          customer={editingCustomer === 'NEW' ? null : editingCustomer}
          onClose={() => setEditingCustomer(null)}
          onSuccess={() => {
            setEditingCustomer(null);
            showToast('تم حفظ بطاقة الزبون بنجاح!');
            loadData();
          }}
        />
      )}

      {/* Delete / Archive Confirmation Modal */}
      {deleteModalState.isOpen && deleteModalState.customer && deleteModalState.checkResult && (
        <ConfirmDeleteModal
          entityType="زبون"
          entityName={deleteModalState.customer.name}
          entityRef={`CUST-${deleteModalState.customer.id}`}
          checkResult={deleteModalState.checkResult}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteModalState({ isOpen: false, customer: null, checkResult: null })}
        />
      )}
    </div>
  );
};
