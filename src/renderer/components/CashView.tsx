import React, { useState, useEffect, useMemo } from 'react';
import {
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  Lock,
  Unlock,
  RefreshCw,
  Search,
  SlidersHorizontal,
  History,
  ShieldCheck,
  TrendingUp,
  TrendingDown,
  Building2,
  FileText,
  DollarSign,
  AlertCircle,
  CheckCircle2,
  Calendar,
  User,
  PlusCircle,
  Eye,
  Printer,
  ChevronLeft,
  X
} from 'lucide-react';
import {
  UserSession,
  CashOverviewPayload,
  CashMovementItem,
  CashSessionItem,
  CloseCashSessionResult
} from '../../preload/electron-api';
import { CloseSessionModal } from './CloseSessionModal';
import { ZReportModal } from './ZReportModal';

interface CashViewProps {
  user: UserSession;
  onBackToDashboard?: () => void;
}

export const CashView: React.FC<CashViewProps> = ({ user, onBackToDashboard }) => {
  const [activeTab, setActiveTab] = useState<'movements' | 'sessions' | 'treasury'>('movements');
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<CashOverviewPayload | null>(null);
  const [movements, setMovements] = useState<CashMovementItem[]>([]);
  const [sessions, setSessions] = useState<CashSessionItem[]>([]);
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [showOpenModal, setShowOpenModal] = useState(false);
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [zReportData, setZReportData] = useState<CloseCashSessionResult | null>(null);

  // Forms state
  const [openFundInput, setOpenFundInput] = useState<string>('15000');
  const [openNotesInput, setOpenNotesInput] = useState<string>('افتتاح جلسة عمل عادية');
  const [depositAmount, setDepositAmount] = useState<string>('');
  const [depositDesc, setDepositDesc] = useState<string>('تغذية سيولة إضافية / فكة');
  const [withdrawAmount, setWithdrawAmount] = useState<string>('');
  const [withdrawDest, setWithdrawDest] = useState<string>('الخزينة المركزية (Coffre-Fort)');
  const [withdrawDesc, setWithdrawDesc] = useState<string>('تحويل فائض السيولة النقدية');
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSubmitting, setActionSubmitting] = useState(false);

  // Load all cash data
  const loadData = async () => {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const [ov, movs, sess] = await Promise.all([
          window.electronAPI.cashGetOverview(),
          window.electronAPI.cashGetMovements({ typeFilter }),
          window.electronAPI.cashGetSessions(),
        ]);
        setOverview(ov);
        setMovements(movs);
        setSessions(sess);

        // Also update cash status pill in shell
        const cashSt = await window.electronAPI.getCashStatus();
        window.dispatchEvent(new CustomEvent('test:cash-status-updated', { detail: cashSt }));
      }
    } catch (err) {
      console.error('[CashView] Failed to load cash data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [typeFilter]);

  // Keyboard shortcut listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F10') {
        e.preventDefault();
        if (overview?.activeSession) setShowCloseModal(true);
        else setShowOpenModal(true);
      } else if (e.key === 'F7') {
        e.preventDefault();
        if (overview?.activeSession) setShowDepositModal(true);
      } else if (e.key === 'F8') {
        e.preventDefault();
        if (overview?.activeSession) setShowWithdrawModal(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [overview]);

  const formatMoney = (val: number | undefined | null) => {
    return (val ?? 0).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' د.ج';
  };

  const getMovementLabel = (type: string) => {
    switch (type) {
      case 'SALE_CASH':
        return { label: 'مبيعات نقدية (POS)', color: 'var(--color-success)', bg: 'rgba(16, 185, 129, 0.12)', isPositive: true };
      case 'DEBT_PAYMENT':
        return { label: 'تحصيل دين زبون', color: '#0ea5e9', bg: 'rgba(14, 165, 233, 0.12)', isPositive: true };
      case 'DEPOSIT':
        return { label: 'إيداع نقدي بالدرج', color: '#10b981', bg: 'rgba(16, 185, 129, 0.15)', isPositive: true };
      case 'EXPENSE':
        return { label: 'مصروف تشغيلي', color: 'var(--color-danger)', bg: 'rgba(239, 68, 68, 0.12)', isPositive: false };
      case 'WITHDRAWAL':
        return { label: 'سحب وتحويل للخزينة', color: 'var(--color-accent)', bg: 'rgba(245, 158, 11, 0.12)', isPositive: false };
      case 'OPENING':
        return { label: 'رصيد افتتاحي', color: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.12)', isPositive: true };
      case 'CLOSING':
        return { label: 'إغلاق وترحيل جلسة', color: 'var(--color-text-muted)', bg: 'rgba(100, 116, 139, 0.12)', isPositive: false };
      default:
        return { label: type, color: 'var(--color-text-muted)', bg: 'rgba(100, 116, 139, 0.12)', isPositive: false };
    }
  };

  // Filtered movements based on search
  const filteredMovements = useMemo(() => {
    if (!searchQuery.trim()) return movements;
    const q = searchQuery.toLowerCase();
    return movements.filter(
      (m) =>
        m.description.toLowerCase().includes(q) ||
        (m.referenceType && m.referenceType.toLowerCase().includes(q)) ||
        (m.referenceId && String(m.referenceId).includes(q)) ||
        m.userName.toLowerCase().includes(q) ||
        String(m.amount).includes(q)
    );
  }, [movements, searchQuery]);

  // Handle open session
  const handleOpenSessionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    setActionSubmitting(true);
    try {
      const fund = parseFloat(openFundInput) || 0;
      if (fund < 0) {
        setActionError('رصيد الفتح لا يمكن أن يكون سالباً');
        setActionSubmitting(false);
        return;
      }
      const res = await window.electronAPI.cashOpenSession({
        cashierId: user.id,
        openingFund: fund,
        notes: openNotesInput,
      });
      if (res.success) {
        setShowOpenModal(false);
        await loadData();
      } else {
        setActionError(res.error || 'فشل فتح جلسة الصندوق');
      }
    } catch (err: any) {
      setActionError(err.message || 'حدث خطأ في النظام');
    } finally {
      setActionSubmitting(false);
    }
  };

  // Handle manual deposit
  const handleDepositSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    setActionSubmitting(true);
    try {
      const amt = parseFloat(depositAmount) || 0;
      if (amt <= 0) {
        setActionError('يرجى إدخال مبلغ إيداع صحيح أكبر من الصفر');
        setActionSubmitting(false);
        return;
      }
      const res = await window.electronAPI.cashRecordDeposit({
        amount: amt,
        description: depositDesc,
        cashierId: user.id,
      });
      if (res.success) {
        setShowDepositModal(false);
        setDepositAmount('');
        await loadData();
      } else {
        setActionError(res.error || 'فشل تسجيل الإيداع النقدي');
      }
    } catch (err: any) {
      setActionError(err.message || 'حدث خطأ في النظام');
    } finally {
      setActionSubmitting(false);
    }
  };

  // Handle safe withdrawal
  const handleWithdrawSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    setActionSubmitting(true);
    try {
      const amt = parseFloat(withdrawAmount) || 0;
      if (amt <= 0) {
        setActionError('يرجى إدخال مبلغ سحب صحيح أكبر من الصفر');
        setActionSubmitting(false);
        return;
      }
      const res = await window.electronAPI.cashRecordWithdrawal({
        amount: amt,
        destination: withdrawDest,
        description: withdrawDesc,
        cashierId: user.id,
      });
      if (res.success) {
        setShowWithdrawModal(false);
        setWithdrawAmount('');
        await loadData();
      } else {
        setActionError(res.error || 'فشل تسجيل السحب النقدي');
      }
    } catch (err: any) {
      setActionError(err.message || 'حدث خطأ في النظام');
    } finally {
      setActionSubmitting(false);
    }
  };

  const activeSession = overview?.activeSession;
  const kpis = overview?.kpis || {
    cashDrawerBalance: 0,
    todayCashIn: 0,
    todayCashOut: 0,
    todayNetFlow: 0,
    treasurySafeTotal: 0,
  };

  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--color-bg-base)',
        color: 'var(--color-text-main)',
        fontFamily: 'Almarai, sans-serif',
        overflow: 'hidden',
        direction: 'rtl',
      }}
    >
      {/* 1. Executive Top Header */}
      <div
        style={{
          padding: '16px 24px',
          backgroundColor: 'var(--color-bg-surface)',
          borderBottom: '1px solid var(--color-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          {onBackToDashboard && (
            <button
              onClick={onBackToDashboard}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                borderRadius: '8px',
                border: '1px solid var(--color-border)',
                backgroundColor: 'var(--color-bg-base)',
                color: 'var(--color-text-main)',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <ChevronLeft size={16} />
              <span>لوحة التحكم الرئيسية</span>
            </button>
          )}

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(245, 158, 11, 0.15)',
                  color: 'var(--color-accent)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Wallet size={18} />
              </div>
              <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 800 }}>
                إدارة الصندوق والخزينة النقدية (Caisse & Trésorerie)
              </h2>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: '12px',
                  backgroundColor: activeSession ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                  color: activeSession ? 'var(--color-success)' : 'var(--color-danger)',
                  border: `1px solid ${activeSession ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
                }}
              >
                {activeSession ? `جلسة نشطة #${activeSession.id} — مفتوحة` : 'الصندوق مغلق'}
              </span>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  padding: '2px 8px',
                  borderRadius: '6px',
                  backgroundColor: 'var(--color-bg-base)',
                  border: '1px solid var(--color-border)',
                  color: 'var(--color-text-muted)',
                }}
              >
                حماية القيود SCF Immutability
              </span>
            </div>
            <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginTop: '4px' }}>
              متابعة التدفقات النقدية اللحظية، فتح وإغلاق الجلسات، وتسوية سحوبات الخزينة المركزية
            </div>
          </div>
        </div>

        {/* Quick Cash Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {activeSession ? (
            <>
              <button
                onClick={() => setShowCloseModal(true)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 14px',
                  borderRadius: '8px',
                  backgroundColor: 'var(--color-danger)',
                  color: '#FFFFFF',
                  border: 'none',
                  fontSize: '13px',
                  fontWeight: 800,
                  cursor: 'pointer',
                  boxShadow: '0 2px 4px rgba(239, 68, 68, 0.25)',
                }}
                title="إغلاق جلسة الصندوق وحساب الفارق وطباعة Z-Report"
              >
                <Lock size={15} />
                <span>إغلاق الجلسة [F10]</span>
              </button>

              <button
                onClick={() => {
                  setActionError(null);
                  setShowDepositModal(true);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 14px',
                  borderRadius: '8px',
                  backgroundColor: 'var(--color-bg-base)',
                  color: 'var(--color-success)',
                  border: '1px solid var(--color-border)',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
                title="إيداع نقدي بالدرج (فكة أو رصيد إضافي)"
              >
                <ArrowDownLeft size={15} />
                <span>إيداع بالدرج [F7]</span>
              </button>

              <button
                onClick={() => {
                  setActionError(null);
                  setShowWithdrawModal(true);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 14px',
                  borderRadius: '8px',
                  backgroundColor: 'var(--color-bg-base)',
                  color: 'var(--color-accent)',
                  border: '1px solid var(--color-border)',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
                title="سحب نقدي وتحويل للخزينة المركزية أو البنك"
              >
                <ArrowUpRight size={15} />
                <span>سحب للخزينة [F8]</span>
              </button>
            </>
          ) : (
            <button
              onClick={() => {
                setActionError(null);
                setShowOpenModal(true);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 18px',
                borderRadius: '8px',
                backgroundColor: 'var(--color-success)',
                color: '#FFFFFF',
                border: 'none',
                fontSize: '13px',
                fontWeight: 800,
                cursor: 'pointer',
                boxShadow: '0 2px 6px rgba(16, 185, 129, 0.3)',
              }}
            >
              <Unlock size={16} />
              <span>افتتاح جلسة عمل جديدة [F10]</span>
            </button>
          )}

          <button
            onClick={loadData}
            style={{
              padding: '8px',
              borderRadius: '8px',
              border: '1px solid var(--color-border)',
              backgroundColor: 'var(--color-bg-base)',
              color: 'var(--color-text-muted)',
              cursor: 'pointer',
            }}
            title="تحديث البيانات"
          >
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {/* 2. Scrollable Body */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {/* VIP 4 KPI Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
          {/* KPI 1: Live Cash in Drawer */}
          <div
            style={{
              backgroundColor: 'var(--color-bg-surface)',
              borderRadius: '12px',
              padding: '16px 20px',
              border: '1px solid var(--color-border)',
              boxShadow: 'var(--shadow-card)',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-text-muted)' }}>
                السيولة الحالية بدرج الصندوق
              </span>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(16, 185, 129, 0.12)',
                  color: 'var(--color-success)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Wallet size={16} />
              </div>
            </div>
            <div style={{ fontSize: '22px', fontWeight: 900, color: 'var(--color-success)' }}>
              {formatMoney(kpis.cashDrawerBalance)}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '8px', fontSize: '11px', color: 'var(--color-text-muted)' }}>
              <span>رصيد الفتح: {formatMoney(activeSession?.openingBalance || 0)}</span>
              <span>{activeSession ? `${activeSession.movementsCount} حركة مسجلة` : 'مغلق'}</span>
            </div>
          </div>

          {/* KPI 2: Total Cash In Today */}
          <div
            style={{
              backgroundColor: 'var(--color-bg-surface)',
              borderRadius: '12px',
              padding: '16px 20px',
              border: '1px solid var(--color-border)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-text-muted)' }}>
                مقبوضات اليوم النقدية (Inflow)
              </span>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(14, 165, 233, 0.12)',
                  color: '#0ea5e9',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <TrendingUp size={16} />
              </div>
            </div>
            <div style={{ fontSize: '22px', fontWeight: 900, color: '#0ea5e9' }}>
              +{formatMoney(kpis.todayCashIn)}
            </div>
            <div style={{ marginTop: '8px', fontSize: '11px', color: 'var(--color-text-muted)' }}>
              مبيعات نقدية + تحصيل ديون زبائن + إيداعات
            </div>
          </div>

          {/* KPI 3: Total Cash Out Today */}
          <div
            style={{
              backgroundColor: 'var(--color-bg-surface)',
              borderRadius: '12px',
              padding: '16px 20px',
              border: '1px solid var(--color-border)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-text-muted)' }}>
                مدفوعات ومصاريف اليوم (Outflow)
              </span>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(239, 68, 68, 0.12)',
                  color: 'var(--color-danger)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <TrendingDown size={16} />
              </div>
            </div>
            <div style={{ fontSize: '22px', fontWeight: 900, color: 'var(--color-danger)' }}>
              -{formatMoney(kpis.todayCashOut)}
            </div>
            <div style={{ marginTop: '8px', fontSize: '11px', color: 'var(--color-text-muted)' }}>
              مصاريف تشغيلية + تحويلات للخزينة
            </div>
          </div>

          {/* KPI 4: Net Cash Flow & Safe Total */}
          <div
            style={{
              backgroundColor: 'var(--color-bg-surface)',
              borderRadius: '12px',
              padding: '16px 20px',
              border: '1px solid var(--color-border)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-text-muted)' }}>
                صافي التدفق اليومي (Net Flow)
              </span>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(245, 158, 11, 0.12)',
                  color: 'var(--color-accent)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Building2 size={16} />
              </div>
            </div>
            <div
              style={{
                fontSize: '22px',
                fontWeight: 900,
                color: kpis.todayNetFlow >= 0 ? 'var(--color-success)' : 'var(--color-danger)',
              }}
            >
              {kpis.todayNetFlow >= 0 ? '+' : ''}{formatMoney(kpis.todayNetFlow)}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '8px', fontSize: '11px', color: 'var(--color-text-muted)' }}>
              <span>محوّل للخزينة:</span>
              <span style={{ fontWeight: 700, color: 'var(--color-accent)' }}>
                {formatMoney(kpis.treasurySafeTotal)}
              </span>
            </div>
          </div>
        </div>

        {/* 3. Main Workspace with Navigation Tabs */}
        <div
          style={{
            flex: 1,
            backgroundColor: 'var(--color-bg-surface)',
            borderRadius: '12px',
            border: '1px solid var(--color-border)',
            boxShadow: 'var(--shadow-card)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          {/* Tab Selection Bar & Search */}
          <div
            style={{
              padding: '12px 20px',
              borderBottom: '1px solid var(--color-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '16px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button
                onClick={() => setActiveTab('movements')}
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: activeTab === 'movements' ? 'var(--color-accent)' : 'transparent',
                  color: activeTab === 'movements' ? 'var(--color-text-inverse)' : 'var(--color-text-main)',
                  fontSize: '13px',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <Wallet size={15} />
                <span>سجل حركات الصندوق اللحظية ({filteredMovements.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('sessions')}
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: activeTab === 'sessions' ? 'var(--color-accent)' : 'transparent',
                  color: activeTab === 'sessions' ? 'var(--color-text-inverse)' : 'var(--color-text-main)',
                  fontSize: '13px',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <History size={15} />
                <span>أرشيف جلسات الصندوق ({sessions.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('treasury')}
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: activeTab === 'treasury' ? 'var(--color-accent)' : 'transparent',
                  color: activeTab === 'treasury' ? 'var(--color-text-inverse)' : 'var(--color-text-main)',
                  fontSize: '13px',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <Building2 size={15} />
                <span>الخزينة المركزية والتحويلات</span>
              </button>
            </div>

            {/* Quick Filter Buttons when on movements tab */}
            {activeTab === 'movements' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 10px',
                    borderRadius: '8px',
                    border: '1px solid var(--color-border)',
                    backgroundColor: 'var(--color-bg-base)',
                    width: '240px',
                  }}
                >
                  <Search size={14} color="var(--color-text-muted)" />
                  <input
                    type="text"
                    placeholder="بحث في الحركات، البيان، المرجع..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{
                      background: 'none',
                      border: 'none',
                      outline: 'none',
                      color: 'var(--color-text-main)',
                      fontSize: '12px',
                      fontFamily: 'Almarai, sans-serif',
                      width: '100%',
                    }}
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: 'var(--color-text-muted)' }}
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--color-border)',
                    backgroundColor: 'var(--color-bg-base)',
                    color: 'var(--color-text-main)',
                    fontSize: '12px',
                    fontWeight: 700,
                    fontFamily: 'Almarai, sans-serif',
                    outline: 'none',
                    cursor: 'pointer',
                  }}
                >
                  <option value="ALL">كافة أنواع الحركات</option>
                  <option value="SALE_CASH">مبيعات نقدية (POS)</option>
                  <option value="DEBT_PAYMENT">تحصيل ديون زبائن</option>
                  <option value="EXPENSE">مصاريف تشغيلية</option>
                  <option value="DEPOSIT">إيداعات نقدية بالدرج</option>
                  <option value="WITHDRAWAL">سحوبات للخزينة</option>
                  <option value="OPENING">أرصدة افتتاحية</option>
                </select>
              </div>
            )}
          </div>

          {/* TAB 1: MOVEMENTS TABLE */}
          {activeTab === 'movements' && (
            <div style={{ flex: 1, overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right', fontSize: '13px' }}>
                <thead>
                  <tr
                    style={{
                      backgroundColor: 'var(--color-bg-base)',
                      borderBottom: '1px solid var(--color-border)',
                      color: 'var(--color-text-muted)',
                      fontSize: '12px',
                      position: 'sticky',
                      top: 0,
                      zIndex: 10,
                    }}
                  >
                    <th style={{ padding: '12px 16px', width: '60px' }}>#</th>
                    <th style={{ padding: '12px 16px', width: '140px' }}>التاريخ والوقت</th>
                    <th style={{ padding: '12px 16px', width: '160px' }}>نوع الحركة</th>
                    <th style={{ padding: '12px 16px' }}>البيان والوصف</th>
                    <th style={{ padding: '12px 16px', width: '130px', textAlign: 'left' }}>المبلغ</th>
                    <th style={{ padding: '12px 16px', width: '140px', textAlign: 'left' }}>الرصيد التراكمي</th>
                    <th style={{ padding: '12px 16px', width: '120px' }}>المستخدم</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMovements.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: '48px 16px', color: 'var(--color-text-muted)' }}>
                        <Wallet size={36} color="var(--color-accent)" style={{ opacity: 0.5, marginBottom: '8px' }} />
                        <div style={{ fontSize: '14px', fontWeight: 700 }}>لا توجد حركات نقدية مسجلة في هذا النطاق</div>
                      </td>
                    </tr>
                  ) : (
                    filteredMovements.map((m, idx) => {
                      const typeInfo = getMovementLabel(m.movementType);
                      return (
                        <tr
                          key={m.id}
                          style={{
                            borderBottom: '1px solid var(--color-border-subtle)',
                            backgroundColor: idx % 2 === 1 ? 'var(--color-table-row-alt)' : 'transparent',
                            transition: 'background-color 0.15s ease',
                          }}
                        >
                          <td style={{ padding: '12px 16px', color: 'var(--color-text-muted)', fontWeight: 600 }}>
                            {m.id}
                          </td>
                          <td style={{ padding: '12px 16px', fontSize: '12px', color: 'var(--color-text-secondary)' }}>
                            {m.createdAt.substring(0, 16)}
                          </td>
                          <td style={{ padding: '12px 16px' }}>
                            <span
                              style={{
                                display: 'inline-block',
                                padding: '3px 8px',
                                borderRadius: '6px',
                                fontSize: '11px',
                                fontWeight: 700,
                                backgroundColor: typeInfo.bg,
                                color: typeInfo.color,
                              }}
                            >
                              {typeInfo.label}
                            </span>
                          </td>
                          <td style={{ padding: '12px 16px', fontWeight: 600, color: 'var(--color-text-main)' }}>
                            {m.description}
                          </td>
                          <td
                            style={{
                              padding: '12px 16px',
                              textAlign: 'left',
                              fontWeight: 800,
                              direction: 'ltr',
                              color: m.amount >= 0 ? 'var(--color-success)' : 'var(--color-danger)',
                            }}
                          >
                            {m.amount >= 0 ? `+${m.amount.toFixed(2)}` : m.amount.toFixed(2)} د.ج
                          </td>
                          <td
                            style={{
                              padding: '12px 16px',
                              textAlign: 'left',
                              fontWeight: 800,
                              direction: 'ltr',
                              color: 'var(--color-text-main)',
                            }}
                          >
                            {m.runningBalance.toFixed(2)} د.ج
                          </td>
                          <td style={{ padding: '12px 16px', fontSize: '12px', color: 'var(--color-text-muted)' }}>
                            {m.userName}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 2: SESSIONS HISTORY TABLE */}
          {activeTab === 'sessions' && (
            <div style={{ flex: 1, overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right', fontSize: '13px' }}>
                <thead>
                  <tr
                    style={{
                      backgroundColor: 'var(--color-bg-base)',
                      borderBottom: '1px solid var(--color-border)',
                      color: 'var(--color-text-muted)',
                      fontSize: '12px',
                      position: 'sticky',
                      top: 0,
                      zIndex: 10,
                    }}
                  >
                    <th style={{ padding: '12px 16px', width: '80px' }}>الجلسة</th>
                    <th style={{ padding: '12px 16px', width: '130px' }}>الكاشير</th>
                    <th style={{ padding: '12px 16px', width: '150px' }}>وقت الافتتاح</th>
                    <th style={{ padding: '12px 16px', width: '150px' }}>وقت الإغلاق</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left' }}>رصيد الفتح</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left' }}>المتوقع</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left' }}>الفعلي المقفول</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left' }}>الفارق المحاسبي</th>
                    <th style={{ padding: '12px 16px', width: '100px' }}>الحالة</th>
                    <th style={{ padding: '12px 16px', width: '100px', textAlign: 'center' }}>التقرير</th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.length === 0 ? (
                    <tr>
                      <td colSpan={10} style={{ textAlign: 'center', padding: '48px 16px', color: 'var(--color-text-muted)' }}>
                        <History size={36} color="var(--color-accent)" style={{ opacity: 0.5, marginBottom: '8px' }} />
                        <div style={{ fontSize: '14px', fontWeight: 700 }}>لا توجد جلسات عمل مؤرشفة حتى الآن</div>
                      </td>
                    </tr>
                  ) : (
                    sessions.map((s, idx) => {
                      const isOpen = s.status === 'OPEN';
                      const varVal = s.variance || 0;
                      return (
                        <tr
                          key={s.id}
                          style={{
                            borderBottom: '1px solid var(--color-border-subtle)',
                            backgroundColor: idx % 2 === 1 ? 'var(--color-table-row-alt)' : 'transparent',
                          }}
                        >
                          <td style={{ padding: '12px 16px', fontWeight: 800, color: 'var(--color-accent)' }}>
                            #{s.id}
                          </td>
                          <td style={{ padding: '12px 16px', fontWeight: 700 }}>
                            {s.cashierName}
                          </td>
                          <td style={{ padding: '12px 16px', fontSize: '12px', color: 'var(--color-text-secondary)' }}>
                            {s.openedAt.substring(0, 16)}
                          </td>
                          <td style={{ padding: '12px 16px', fontSize: '12px', color: 'var(--color-text-secondary)' }}>
                            {s.closedAt ? s.closedAt.substring(0, 16) : '— (نشطة حالياً)'}
                          </td>
                          <td style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 700, direction: 'ltr' }}>
                            {formatMoney(s.openingBalance)}
                          </td>
                          <td style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 700, direction: 'ltr' }}>
                            {s.expectedClosing !== null ? formatMoney(s.expectedClosing) : '—'}
                          </td>
                          <td style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 800, direction: 'ltr' }}>
                            {s.actualClosing !== null ? formatMoney(s.actualClosing) : '—'}
                          </td>
                          <td
                            style={{
                              padding: '12px 16px',
                              textAlign: 'left',
                              fontWeight: 800,
                              direction: 'ltr',
                              color: varVal === 0 ? 'var(--color-success)' : 'var(--color-danger)',
                            }}
                          >
                            {s.variance !== null ? `${varVal > 0 ? '+' : ''}${varVal.toFixed(2)} د.ج` : '—'}
                          </td>
                          <td style={{ padding: '12px 16px' }}>
                            <span
                              style={{
                                display: 'inline-block',
                                padding: '2px 8px',
                                borderRadius: '6px',
                                fontSize: '11px',
                                fontWeight: 700,
                                backgroundColor: isOpen ? 'rgba(16, 185, 129, 0.12)' : 'rgba(100, 116, 139, 0.12)',
                                color: isOpen ? 'var(--color-success)' : 'var(--color-text-muted)',
                              }}
                            >
                              {isOpen ? 'مفتوحة' : 'مقفلة'}
                            </span>
                          </td>
                          <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                            {!isOpen && (
                              <button
                                onClick={() => {
                                  setZReportData({
                                    success: true,
                                    sessionId: s.id,
                                    openingBalance: s.openingBalance,
                                    expectedClosing: s.expectedClosing || 0,
                                    actualClosing: s.actualClosing || 0,
                                    variance: s.variance || 0,
                                    varianceReason: s.varianceReason || '',
                                    closedAt: s.closedAt || '',
                                  });
                                }}
                                style={{
                                  padding: '4px 8px',
                                  borderRadius: '6px',
                                  border: '1px solid var(--color-border)',
                                  backgroundColor: 'var(--color-bg-base)',
                                  color: 'var(--color-accent)',
                                  fontSize: '11px',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                }}
                                title="استعراض تقرير الإغلاق Z-Report"
                              >
                                عرض Z
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 3: TREASURY & SAFE MANAGEMENT */}
          {activeTab === 'treasury' && (
            <div style={{ flex: 1, padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '20px',
                }}
              >
                {/* Safe Info Card */}
                <div
                  style={{
                    backgroundColor: 'var(--color-bg-base)',
                    borderRadius: '12px',
                    padding: '20px',
                    border: '1px solid var(--color-border)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                    <Building2 size={20} color="var(--color-accent)" />
                    <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 800 }}>
                      الخزينة المركزية وحسابات الإيداع (Coffre-Fort & Banques)
                    </h3>
                  </div>
                  <p style={{ fontSize: '12px', color: 'var(--color-text-muted)', lineHeight: 1.6, margin: 0 }}>
                    تُحفظ في الخزينة المركزية فوائض السيولة النقدية المستلمة من صناديق البيع بعد كل جلسة أو دورياً
                    أثناء ساعات الذروة لتأمين المبالغ النقدية وتفادي تراكم الأموال في أدراج الكاشير.
                  </p>
                  <div style={{ marginTop: '16px', padding: '12px', borderRadius: '8px', backgroundColor: 'var(--color-bg-surface)', border: '1px solid var(--color-border)' }}>
                    <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>إجمالي التحويلات المسحوبة للخزينة:</div>
                    <div style={{ fontSize: '24px', fontWeight: 900, color: 'var(--color-accent)', marginTop: '4px' }}>
                      {formatMoney(kpis.treasurySafeTotal)}
                    </div>
                  </div>
                </div>

                {/* Quick Safe Actions Card */}
                <div
                  style={{
                    backgroundColor: 'var(--color-bg-base)',
                    borderRadius: '12px',
                    padding: '20px',
                    border: '1px solid var(--color-border)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 800, marginBottom: '8px' }}>
                      التحويل اللحظي للخزينة المركزية (Versement Coffre)
                    </h3>
                    <p style={{ fontSize: '12px', color: 'var(--color-text-muted)', lineHeight: 1.6, margin: 0 }}>
                      يمكنك تحويل جزء من السيولة المتاحة في الدرج الحالي مباشرة دون إغلاق الجلسة لتخفيف عبء الدرج.
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                    <button
                      onClick={() => {
                        setActionError(null);
                        setShowWithdrawModal(true);
                      }}
                      disabled={!activeSession}
                      style={{
                        flex: 1,
                        padding: '10px 16px',
                        borderRadius: '8px',
                        backgroundColor: activeSession ? 'var(--color-accent)' : 'var(--color-bg-surface)',
                        color: activeSession ? 'var(--color-text-inverse)' : 'var(--color-text-muted)',
                        border: 'none',
                        fontSize: '13px',
                        fontWeight: 800,
                        cursor: activeSession ? 'pointer' : 'not-allowed',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                      }}
                    >
                      <ArrowUpRight size={16} />
                      <span>تحويل نقدي جديد إلى الخزينة</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Transfers list */}
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                <h4 style={{ margin: '0 0 10px 0', fontSize: '14px', fontWeight: 800 }}>
                  سجل سندات التحويل إلى الخزينة المركزية (Historique des Versements)
                </h4>
                <div style={{ flex: 1, border: '1px solid var(--color-border)', borderRadius: '8px', overflowY: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right', fontSize: '12px' }}>
                    <thead>
                      <tr style={{ backgroundColor: 'var(--color-bg-base)', borderBottom: '1px solid var(--color-border)', color: 'var(--color-text-muted)' }}>
                        <th style={{ padding: '10px 14px' }}>#</th>
                        <th style={{ padding: '10px 14px' }}>التاريخ والوقت</th>
                        <th style={{ padding: '10px 14px' }}>الوجهة / الحساب</th>
                        <th style={{ padding: '10px 14px' }}>البيان</th>
                        <th style={{ padding: '10px 14px', textAlign: 'left' }}>المبلغ المحول</th>
                        <th style={{ padding: '10px 14px' }}>المسؤول</th>
                      </tr>
                    </thead>
                    <tbody>
                      {movements.filter((m) => m.movementType === 'WITHDRAWAL').length === 0 ? (
                        <tr>
                          <td colSpan={6} style={{ textAlign: 'center', padding: '32px 14px', color: 'var(--color-text-muted)' }}>
                            لا توجد سندات تحويل للخزينة مسجلة حتى الآن
                          </td>
                        </tr>
                      ) : (
                        movements
                          .filter((m) => m.movementType === 'WITHDRAWAL')
                          .map((m, idx) => (
                            <tr key={m.id} style={{ borderBottom: '1px solid var(--color-border-subtle)', backgroundColor: idx % 2 === 1 ? 'var(--color-table-row-alt)' : 'transparent' }}>
                              <td style={{ padding: '10px 14px', color: 'var(--color-text-muted)' }}>{m.id}</td>
                              <td style={{ padding: '10px 14px' }}>{m.createdAt.substring(0, 16)}</td>
                              <td style={{ padding: '10px 14px', fontWeight: 700, color: 'var(--color-accent)' }}>الخزينة المركزية</td>
                              <td style={{ padding: '10px 14px' }}>{m.description}</td>
                              <td style={{ padding: '10px 14px', textAlign: 'left', fontWeight: 800, color: 'var(--color-accent)', direction: 'ltr' }}>
                                {formatMoney(Math.abs(m.amount))}
                              </td>
                              <td style={{ padding: '10px 14px', color: 'var(--color-text-muted)' }}>{m.userName}</td>
                            </tr>
                          ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* =========================================================================
          MODALS
         ========================================================================= */}

      {/* 1. Open Session Modal */}
      {showOpenModal && (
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
          }}
        >
          <div
            style={{
              width: '460px',
              backgroundColor: 'var(--color-bg-surface)',
              borderRadius: '12px',
              border: '1px solid var(--color-border)',
              boxShadow: '0 20px 40px rgba(0, 0, 0, 0.6)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                padding: '16px 20px',
                borderBottom: '1px solid var(--color-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Unlock size={18} color="var(--color-success)" />
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>افتتاح جلسة عمل جديدة بالصندوق</h3>
              </div>
              <button
                onClick={() => setShowOpenModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-muted)' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleOpenSessionSubmit} style={{ padding: '20px' }}>
              {actionError && (
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: '8px',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    border: '1px solid var(--color-danger)',
                    color: 'var(--color-danger)',
                    fontSize: '12px',
                    marginBottom: '16px',
                  }}
                >
                  {actionError}
                </div>
              )}

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px' }}>
                  رصيد الفتح الأولي للدرج — فكة (Fonds de caisse):
                </label>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    border: '1px solid var(--color-border)',
                    borderRadius: '8px',
                    padding: '8px 12px',
                    backgroundColor: 'var(--color-bg-base)',
                  }}
                >
                  <input
                    type="number"
                    step="any"
                    value={openFundInput}
                    onChange={(e) => setOpenFundInput(e.target.value)}
                    style={{
                      width: '100%',
                      background: 'none',
                      border: 'none',
                      outline: 'none',
                      color: 'var(--color-text-main)',
                      fontSize: '16px',
                      fontWeight: 800,
                      fontFamily: 'Almarai, sans-serif',
                      direction: 'ltr',
                    }}
                    autoFocus
                  />
                  <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-text-muted)', marginRight: '8px' }}>
                    د.ج
                  </span>
                </div>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px' }}>
                  ملاحظات أو تعيين الجلسة:
                </label>
                <input
                  type="text"
                  value={openNotesInput}
                  onChange={(e) => setOpenNotesInput(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--color-border)',
                    backgroundColor: 'var(--color-bg-base)',
                    color: 'var(--color-text-main)',
                    fontSize: '13px',
                    fontFamily: 'Almarai, sans-serif',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowOpenModal(false)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    border: '1px solid var(--color-border)',
                    backgroundColor: 'transparent',
                    color: 'var(--color-text-main)',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={actionSubmitting}
                  style={{
                    padding: '8px 20px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: 'var(--color-success)',
                    color: '#FFFFFF',
                    fontSize: '13px',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {actionSubmitting ? 'جاري الفتح...' : 'تأكيد افتتاح الجلسة'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Manual Deposit Modal */}
      {showDepositModal && (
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
          }}
        >
          <div
            style={{
              width: '460px',
              backgroundColor: 'var(--color-bg-surface)',
              borderRadius: '12px',
              border: '1px solid var(--color-border)',
              boxShadow: '0 20px 40px rgba(0, 0, 0, 0.6)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                padding: '16px 20px',
                borderBottom: '1px solid var(--color-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ArrowDownLeft size={18} color="var(--color-success)" />
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>تسجيل إيداع نقدي بالدرج (Petty Cash In)</h3>
              </div>
              <button
                onClick={() => setShowDepositModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-muted)' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleDepositSubmit} style={{ padding: '20px' }}>
              {actionError && (
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: '8px',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    border: '1px solid var(--color-danger)',
                    color: 'var(--color-danger)',
                    fontSize: '12px',
                    marginBottom: '16px',
                  }}
                >
                  {actionError}
                </div>
              )}

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px' }}>
                  مبلغ الإيداع:
                </label>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    border: '1px solid var(--color-border)',
                    borderRadius: '8px',
                    padding: '8px 12px',
                    backgroundColor: 'var(--color-bg-base)',
                  }}
                >
                  <input
                    type="number"
                    step="any"
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    placeholder="0.00"
                    style={{
                      width: '100%',
                      background: 'none',
                      border: 'none',
                      outline: 'none',
                      color: 'var(--color-text-main)',
                      fontSize: '18px',
                      fontWeight: 800,
                      fontFamily: 'Almarai, sans-serif',
                      direction: 'ltr',
                    }}
                    autoFocus
                  />
                  <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-text-muted)', marginRight: '8px' }}>
                    د.ج
                  </span>
                </div>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px' }}>
                  السبب والبيان:
                </label>
                <input
                  type="text"
                  value={depositDesc}
                  onChange={(e) => setDepositDesc(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--color-border)',
                    backgroundColor: 'var(--color-bg-base)',
                    color: 'var(--color-text-main)',
                    fontSize: '13px',
                    fontFamily: 'Almarai, sans-serif',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowDepositModal(false)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    border: '1px solid var(--color-border)',
                    backgroundColor: 'transparent',
                    color: 'var(--color-text-main)',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={actionSubmitting}
                  style={{
                    padding: '8px 20px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: 'var(--color-success)',
                    color: '#FFFFFF',
                    fontSize: '13px',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {actionSubmitting ? 'جاري التسجيل...' : 'تأكيد الإيداع'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Manual Withdrawal Modal */}
      {showWithdrawModal && (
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
          }}
        >
          <div
            style={{
              width: '460px',
              backgroundColor: 'var(--color-bg-surface)',
              borderRadius: '12px',
              border: '1px solid var(--color-border)',
              boxShadow: '0 20px 40px rgba(0, 0, 0, 0.6)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                padding: '16px 20px',
                borderBottom: '1px solid var(--color-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ArrowUpRight size={18} color="var(--color-accent)" />
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>سحب نقدي وتحويل للخزينة (Versement)</h3>
              </div>
              <button
                onClick={() => setShowWithdrawModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-muted)' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleWithdrawSubmit} style={{ padding: '20px' }}>
              {actionError && (
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: '8px',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    border: '1px solid var(--color-danger)',
                    color: 'var(--color-danger)',
                    fontSize: '12px',
                    marginBottom: '16px',
                  }}
                >
                  {actionError}
                </div>
              )}

              <div style={{ marginBottom: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <label style={{ fontSize: '13px', fontWeight: 700 }}>المبلغ المطلوب سحبه:</label>
                  <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                    المتاح بالدرج: {formatMoney(kpis.cashDrawerBalance)}
                  </span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    border: '1px solid var(--color-border)',
                    borderRadius: '8px',
                    padding: '8px 12px',
                    backgroundColor: 'var(--color-bg-base)',
                  }}
                >
                  <input
                    type="number"
                    step="any"
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    placeholder="0.00"
                    style={{
                      width: '100%',
                      background: 'none',
                      border: 'none',
                      outline: 'none',
                      color: 'var(--color-text-main)',
                      fontSize: '18px',
                      fontWeight: 800,
                      fontFamily: 'Almarai, sans-serif',
                      direction: 'ltr',
                    }}
                    autoFocus
                  />
                  <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-text-muted)', marginRight: '8px' }}>
                    د.ج
                  </span>
                </div>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px' }}>
                  الجهة المستلمة / الوجهة:
                </label>
                <select
                  value={withdrawDest}
                  onChange={(e) => setWithdrawDest(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--color-border)',
                    backgroundColor: 'var(--color-bg-base)',
                    color: 'var(--color-text-main)',
                    fontSize: '13px',
                    fontFamily: 'Almarai, sans-serif',
                    outline: 'none',
                    boxSizing: 'border-box',
                    cursor: 'pointer',
                  }}
                >
                  <option value="الخزينة المركزية (Coffre-Fort)">الخزينة المركزية بالمؤسسة (Coffre-Fort)</option>
                  <option value="حساب بنكي تجاري (BNA / BADR)">إيداع في حساب بنكي تجاري (BNA / BADR)</option>
                  <option value="حساب البريد الجاري (CCP)">إيداع في حساب البريد (CCP)</option>
                  <option value="سحب المالك / الإدارة">سحب شخصي للمالك / الإدارة</option>
                </select>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px' }}>
                  البيان والملاحظات:
                </label>
                <input
                  type="text"
                  value={withdrawDesc}
                  onChange={(e) => setWithdrawDesc(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--color-border)',
                    backgroundColor: 'var(--color-bg-base)',
                    color: 'var(--color-text-main)',
                    fontSize: '13px',
                    fontFamily: 'Almarai, sans-serif',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowWithdrawModal(false)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    border: '1px solid var(--color-border)',
                    backgroundColor: 'transparent',
                    color: 'var(--color-text-main)',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={actionSubmitting}
                  style={{
                    padding: '8px 20px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: 'var(--color-accent)',
                    color: '#FFFFFF',
                    fontSize: '13px',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {actionSubmitting ? 'جاري التحويل...' : 'تأكيد السحب والتحويل'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. Close Session Modal */}
      {showCloseModal && (
        <CloseSessionModal
          cashierId={user.id}
          onClose={() => setShowCloseModal(false)}
          onSuccess={(res) => {
            setShowCloseModal(false);
            setZReportData(res);
            loadData();
          }}
        />
      )}

      {/* 5. Z-Report Modal */}
      {zReportData && (
        <ZReportModal
          data={zReportData}
          onClose={() => setZReportData(null)}
        />
      )}
    </div>
  );
};
