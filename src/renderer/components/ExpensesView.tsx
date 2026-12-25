import React, { useState, useEffect } from 'react';
import { ReceiptText, Plus, Search, Filter, RefreshCw, Wallet, Calendar, Tag, ArrowUpRight } from 'lucide-react';
import { ExpenseRecordDetail, ExpenseCategoryDetail, ExpenseKpisDetail } from '../../preload/electron-api';
import { ExpenseModal } from './ExpenseModal';

interface ExpensesViewProps {
  cashierId: number;
}

export const ExpensesView: React.FC<ExpensesViewProps> = ({ cashierId }) => {
  const [expenses, setExpenses] = useState<ExpenseRecordDetail[]>([]);
  const [categories, setCategories] = useState<ExpenseCategoryDetail[]>([]);
  const [kpis, setKpis] = useState<ExpenseKpisDetail>({
    totalMonth: 0,
    totalToday: 0,
    countMonth: 0,
    topCategoryName: '—',
    topCategoryAmount: 0,
  });
  const [selectedCategory, setSelectedCategory] = useState<number | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [showExpenseModal, setShowExpenseModal] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const [cats, kpiRes, expList] = await Promise.all([
          window.electronAPI.expensesGetCategories(),
          window.electronAPI.expensesGetKpis(),
          window.electronAPI.expensesGetList({
            categoryId: selectedCategory === 'ALL' ? undefined : selectedCategory,
            query: searchQuery,
            limit: 100,
          }),
        ]);
        setCategories(cats);
        setKpis(kpiRes);
        setExpenses(expList);
      }
    } catch (err) {
      console.error('Failed to load expenses:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedCategory, searchQuery]);

  const formatMoney = (val: number | undefined | null) => {
    return (val ?? 0).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' د.ج';
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        backgroundColor: 'var(--color-bg-base)',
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '8px',
                backgroundColor: 'rgba(239, 68, 68, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--color-danger)',
              }}
            >
              <ReceiptText size={22} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                إدارة المصاريف والتشغيل (Operating Expenses & Charges)
              </h2>
              <p style={{ margin: 0, fontSize: '12px', color: 'var(--color-text-muted)' }}>
                تتبع نفقات المحل والمستودع، ربط فوري بحركة درج الصندوق
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              onClick={loadData}
              title="تحديث البيانات"
              style={{
                padding: '9px 14px',
                borderRadius: '6px',
                border: '1px solid var(--color-border)',
                backgroundColor: 'var(--color-bg-base)',
                color: 'var(--color-text-muted)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '12px',
              }}
            >
              <RefreshCw size={14} />
              <span>تحديث</span>
            </button>

            <button
              id="btn-open-expense-modal"
              onClick={() => setShowExpenseModal(true)}
              style={{
                padding: '9px 18px',
                borderRadius: '6px',
                border: 'none',
                backgroundColor: 'var(--color-danger)',
                color: 'var(--color-text-main)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontWeight: 700,
                fontSize: '13px',
                boxShadow: '0 4px 12px rgba(239, 68, 68, 0.3)',
              }}
            >
              <Plus size={16} />
              <span>صرف مصروف تشغيلي جديد</span>
            </button>
          </div>
        </div>

        {/* KPI Summary Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
          {/* Month Total */}
          <div
            style={{
              padding: '14px 16px',
              borderRadius: '8px',
              backgroundColor: 'var(--color-bg-base)',
              border: '1px solid var(--color-border)',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--color-text-muted)', fontSize: '11px' }}>
              <span>إجمالي مصاريف الشهر</span>
              <Calendar size={14} />
            </div>
            <div id="kpi-expenses-month-total" style={{ fontSize: '20px', fontWeight: 800, color: 'var(--color-danger)' }}>
              {formatMoney(kpis.totalMonth)}
            </div>
            <span style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>
              منذ بداية الشهر الحالي
            </span>
          </div>

          {/* Today Total */}
          <div
            style={{
              padding: '14px 16px',
              borderRadius: '8px',
              backgroundColor: 'var(--color-bg-base)',
              border: '1px solid var(--color-border)',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--color-text-muted)', fontSize: '11px' }}>
              <span>مصاريف اليوم</span>
              <Wallet size={14} />
            </div>
            <div id="kpi-expenses-today-total" style={{ fontSize: '20px', fontWeight: 800, color: 'var(--color-accent)' }}>
              {formatMoney(kpis.totalToday)}
            </div>
            <span style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>
              خلال جلسة العمل الحالية
            </span>
          </div>

          {/* Month Count */}
          <div
            style={{
              padding: '14px 16px',
              borderRadius: '8px',
              backgroundColor: 'var(--color-bg-base)',
              border: '1px solid var(--color-border)',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--color-text-muted)', fontSize: '11px' }}>
              <span>عدد سندات الصرف</span>
              <ReceiptText size={14} />
            </div>
            <div id="kpi-expenses-count" style={{ fontSize: '20px', fontWeight: 800, color: 'var(--color-text-main)' }}>
              {kpis.countMonth}
            </div>
            <span style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>
              عملية صرف مقيدة
            </span>
          </div>

          {/* Top Category */}
          <div
            style={{
              padding: '14px 16px',
              borderRadius: '8px',
              backgroundColor: 'var(--color-bg-base)',
              border: '1px solid var(--color-border)',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--color-text-muted)', fontSize: '11px' }}>
              <span>البند الأعلى صرفاً</span>
              <Tag size={14} />
            </div>
            <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--color-info-light)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {kpis.topCategoryName || '—'}
            </div>
            <span style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>
              {formatMoney(kpis.topCategoryAmount)}
            </span>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div
        style={{
          padding: '12px 24px',
          borderBottom: '1px solid var(--color-border)',
          backgroundColor: 'var(--color-bg-surface)',
          display: 'flex',
          alignItems: 'center',
          gap: '14px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            backgroundColor: 'var(--color-bg-base)',
            border: '1px solid var(--color-border)',
            borderRadius: '6px',
            padding: '6px 12px',
            width: '320px',
            gap: '8px',
          }}
        >
          <Search size={14} color="var(--color-text-muted)" />
          <input
            id="expenses-search-input"
            type="text"
            placeholder="بحث في البيان، الوصف، أو المرجع..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              background: 'none',
              border: 'none',
              outline: 'none',
              color: 'var(--color-text-main)',
              fontFamily: 'inherit',
              fontSize: '12px',
              width: '100%',
            }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Filter size={14} color="var(--color-text-muted)" />
          <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>البند:</span>
          <select
            id="expenses-filter-category"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))}
            style={{
              padding: '6px 12px',
              backgroundColor: 'var(--color-bg-base)',
              border: '1px solid var(--color-border)',
              borderRadius: '6px',
              color: 'var(--color-text-main)',
              fontFamily: 'inherit',
              fontSize: '12px',
              outline: 'none',
            }}
          >
            <option value="ALL">كافة البنود والتصنيفات</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nameAr}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Expenses Table */}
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
                backgroundColor: 'rgba(255, 255, 255, 0.02)',
                borderBottom: '1px solid var(--color-border)',
                color: 'var(--color-text-muted)',
                textAlign: 'right',
              }}
            >
              <th style={{ padding: '12px 14px', width: '60px' }}>#</th>
              <th style={{ padding: '12px 14px', width: '150px' }}>التاريخ والوقت</th>
              <th style={{ padding: '12px 14px', width: '180px' }}>بند المصروف</th>
              <th style={{ padding: '12px 14px' }}>البيان والتفاصيل</th>
              <th style={{ padding: '12px 14px', width: '120px' }}>المرجع</th>
              <th style={{ padding: '12px 14px', width: '140px', textAlign: 'left' }}>المبلغ (د.ج)</th>
              <th style={{ padding: '12px 14px', width: '110px', textAlign: 'center' }}>طريقة الدفع</th>
              <th style={{ padding: '12px 14px', width: '90px', textAlign: 'center' }}>الجلسة</th>
              <th style={{ padding: '12px 14px', width: '130px' }}>المسؤول</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={9} style={{ textAlign: 'center', padding: '40px', color: 'var(--color-text-muted)' }}>
                  جاري تحميل سجل المصاريف...
                </td>
              </tr>
            ) : expenses.length === 0 ? (
              <tr>
                <td colSpan={9} style={{ textAlign: 'center', padding: '60px', color: 'var(--color-text-muted)' }}>
                  لا توجد مصاريف تشغيلية مقيدة حتى الآن.
                </td>
              </tr>
            ) : (
              expenses.map((exp, idx) => (
                <tr
                  key={exp.id}
                  id={`row-expense-${exp.id}`}
                  style={{
                    borderBottom: '1px solid var(--color-border)',
                    backgroundColor: idx % 2 === 0 ? 'transparent' : 'var(--color-table-row-alt)',
                  }}
                >
                  <td style={{ padding: '12px 14px', color: 'var(--color-text-muted)', fontFamily: 'monospace' }}>
                    {exp.id}
                  </td>
                  <td style={{ padding: '12px 14px', color: 'var(--color-text-muted)', fontSize: '12px' }}>
                    {exp.createdAt || exp.expenseDate}
                  </td>
                  <td style={{ padding: '12px 14px', fontWeight: 700, color: 'var(--color-text-main)' }}>
                    <span
                      style={{
                        padding: '3px 8px',
                        borderRadius: '4px',
                        backgroundColor: 'rgba(245, 158, 11, 0.12)',
                        color: 'var(--color-accent)',
                        fontSize: '11px',
                        fontWeight: 700,
                      }}
                    >
                      {exp.categoryName}
                    </span>
                  </td>
                  <td style={{ padding: '12px 14px', color: 'var(--color-text-main)' }}>
                    {exp.description}
                  </td>
                  <td style={{ padding: '12px 14px', color: 'var(--color-text-muted)', fontFamily: 'monospace', fontSize: '11px' }}>
                    {exp.reference || '—'}
                  </td>
                  <td style={{ padding: '12px 14px', textAlign: 'left', fontWeight: 800, color: 'var(--color-danger)', direction: 'ltr', fontSize: '14px' }}>
                    -{formatMoney(exp.amount)}
                  </td>
                  <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                    <span
                      style={{
                        padding: '3px 8px',
                        borderRadius: '4px',
                        fontSize: '11px',
                        fontWeight: 700,
                        backgroundColor: exp.paymentMethod === 'CASH' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(59, 130, 246, 0.15)',
                        color: exp.paymentMethod === 'CASH' ? 'var(--color-success)' : 'var(--color-primary-lighter)',
                      }}
                    >
                      {exp.paymentMethod === 'CASH' ? 'نقدي بالدرج' : 'بنكي'}
                    </span>
                  </td>
                  <td style={{ padding: '12px 14px', textAlign: 'center', fontFamily: 'monospace', color: 'var(--color-text-muted)' }}>
                    {exp.sessionId ? `#${exp.sessionId}` : '—'}
                  </td>
                  <td style={{ padding: '12px 14px', color: 'var(--color-text-muted)' }}>
                    {exp.cashierName || 'المدير العام'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Record Expense Modal */}
      {showExpenseModal && (
        <ExpenseModal
          cashierId={cashierId}
          onClose={() => setShowExpenseModal(false)}
          onSuccess={async (res) => {
            setShowExpenseModal(false);
            await loadData();
            // Dispatch event to refresh top-bar cash status pill
            if (window.electronAPI) {
              const status = await window.electronAPI.getCashStatus();
              window.dispatchEvent(new CustomEvent('test:cash-status-updated', { detail: status }));
            }
          }}
        />
      )}
    </div>
  );
};
