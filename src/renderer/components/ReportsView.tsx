import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  Lock,
  Wallet,
  ReceiptText,
  TrendingUp,
  Percent,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Printer,
  Scale,
  RefreshCw,
  FileSpreadsheet
} from 'lucide-react';
import {
  CashStatus,
  CloseCashSessionResult,
  ZakatReportPayload,
  AccountingSummaryPayload,
} from '../../preload/electron-api';
import { CloseSessionModal } from './CloseSessionModal';
import { ZReportModal } from './ZReportModal';

interface ReportsViewProps {
  cashierId: number;
}

export const ReportsView: React.FC<ReportsViewProps> = ({ cashierId }) => {
  const [activeSubTab, setActiveSubTab] = useState<'zreport' | 'accounting' | 'zakat'>('zreport');
  const [cashStatus, setCashStatus] = useState<CashStatus>({
    isOpen: true,
    sessionId: 1,
    openingAmount: 15000,
    currentBalance: 17550,
  });
  const [zakatData, setZakatData] = useState<ZakatReportPayload | null>(null);
  const [accountingData, setAccountingData] = useState<AccountingSummaryPayload | null>(null);
  const [lastZReport, setLastZReport] = useState<CloseCashSessionResult | null>(null);
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [showZReportModal, setShowZReportModal] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      if (window.electronAPI) {
        const [status, zakat, acc] = await Promise.all([
          window.electronAPI.getCashStatus(),
          window.electronAPI.reportsGetZakat(),
          window.electronAPI.reportsGetAccounting(),
        ]);
        setCashStatus(status);
        setZakatData(zakat);
        setAccountingData(acc);
      }
    } catch (err) {
      console.error('Failed to load reports:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();

    const handleNavigateSubTab = (e: any) => {
      if (e.detail) setActiveSubTab(e.detail);
    };
    window.addEventListener('test:reports-subtab', handleNavigateSubTab);
    return () => window.removeEventListener('test:reports-subtab', handleNavigateSubTab);
  }, []);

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
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '8px',
              backgroundColor: 'rgba(245, 158, 11, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--color-accent)',
            }}
          >
            <BarChart3 size={22} />
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: 'var(--color-text-main)' }}>
              التقارير المالية والمحاسبية وإغلاق الصندوق Z (Financial & Tax Reports)
            </h2>
            <p style={{ margin: 0, fontSize: '12px', color: 'var(--color-text-muted)' }}>
              سجلات الإغلاق اليومي، قائمة الدخل SCF، وتقارير الزكاة الشرعية المطابقة للفقه المالكي
            </p>
          </div>
        </div>

        {/* 3 Sub-tabs Switcher */}
        <div
          style={{
            display: 'flex',
            backgroundColor: 'var(--color-bg-base)',
            borderRadius: '8px',
            padding: '4px',
            border: '1px solid var(--color-border)',
            gap: '4px',
          }}
        >
          <button
            id="tab-btn-zreport"
            onClick={() => setActiveSubTab('zreport')}
            style={{
              padding: '8px 16px',
              borderRadius: '6px',
              border: 'none',
              backgroundColor: activeSubTab === 'zreport' ? 'var(--color-accent)' : 'transparent',
              color: activeSubTab === 'zreport' ? 'var(--color-text-inverse)' : 'var(--color-text-muted)',
              fontWeight: 800,
              fontSize: '12px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <Lock size={14} />
            <span>إغلاق الصندوق Z-Report</span>
          </button>

          <button
            id="tab-btn-accounting"
            onClick={() => setActiveSubTab('accounting')}
            style={{
              padding: '8px 16px',
              borderRadius: '6px',
              border: 'none',
              backgroundColor: activeSubTab === 'accounting' ? 'var(--color-accent)' : 'transparent',
              color: activeSubTab === 'accounting' ? 'var(--color-text-inverse)' : 'var(--color-text-muted)',
              fontWeight: 800,
              fontSize: '12px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <TrendingUp size={14} />
            <span>قائمة الدخل والأرباح SCF</span>
          </button>

          <button
            id="tab-btn-zakat"
            onClick={() => setActiveSubTab('zakat')}
            style={{
              padding: '8px 16px',
              borderRadius: '6px',
              border: 'none',
              backgroundColor: activeSubTab === 'zakat' ? 'var(--color-accent)' : 'transparent',
              color: activeSubTab === 'zakat' ? 'var(--color-text-inverse)' : 'var(--color-text-muted)',
              fontWeight: 800,
              fontSize: '12px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <Scale size={14} />
            <span>حاسبة الزكاة الشرعية</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
        {/* ======================================================== */}
        {/* SUBTAB 1: Z-REPORT & CASH SESSIONS                       */}
        {/* ======================================================== */}
        {activeSubTab === 'zreport' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '1000px', margin: '0 auto' }}>
            {/* Live Session Status Banner Card */}
            <div
              style={{
                backgroundColor: 'var(--color-bg-surface)',
                borderRadius: '12px',
                border: `1.5px solid ${cashStatus.isOpen ? 'var(--color-success)' : 'var(--color-accent)'}`,
                padding: '24px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
                boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div
                    style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '10px',
                      backgroundColor: cashStatus.isOpen ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: cashStatus.isOpen ? 'var(--color-success)' : 'var(--color-accent)',
                    }}
                  >
                    <Wallet size={24} />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                      {cashStatus.isOpen
                        ? `جلسة الصندوق الحالية رقم #${cashStatus.sessionId} (مفتوحة نشطة)`
                        : 'الصندوق مقفل (لا توجد جلسة نشطة حالياً)'}
                    </h3>
                    <p style={{ margin: 0, fontSize: '12px', color: 'var(--color-text-muted)' }}>
                      الكاشير المسجل: المدير العام | نقطة بيع Caisse Centrale #01
                    </p>
                  </div>
                </div>

                {cashStatus.isOpen ? (
                  <button
                    id="btn-open-close-session-modal"
                    onClick={() => setShowCloseModal(true)}
                    style={{
                      padding: '12px 24px',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: 'var(--color-danger)',
                      color: 'var(--color-text-main)',
                      fontSize: '14px',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      boxShadow: '0 4px 14px rgba(239, 68, 68, 0.4)',
                    }}
                  >
                    <Lock size={18} />
                    <span>إغلاق وردية الصندوق وإصدار تقرير Z</span>
                  </button>
                ) : (
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <span
                      style={{
                        padding: '8px 16px',
                        borderRadius: '6px',
                        backgroundColor: 'rgba(245, 158, 11, 0.15)',
                        color: 'var(--color-accent)',
                        fontWeight: 800,
                        fontSize: '13px',
                      }}
                    >
                      ✓ الجلسة مقفلة بتقرير Z
                    </span>
                    {lastZReport && (
                      <button
                        id="btn-preview-last-zreport"
                        onClick={() => setShowZReportModal(true)}
                        style={{
                          padding: '8px 16px',
                          borderRadius: '6px',
                          border: '1px solid var(--color-border)',
                          backgroundColor: 'var(--color-bg-base)',
                          color: 'var(--color-text-main)',
                          cursor: 'pointer',
                          fontWeight: 700,
                          fontSize: '12px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                      >
                        <Printer size={14} />
                        <span>معاينة وصل Z-Report</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Financial Metrics in Active/Closed Session */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(4, 1fr)',
                  gap: '12px',
                  backgroundColor: 'var(--color-bg-base)',
                  padding: '16px',
                  borderRadius: '8px',
                  border: '1px solid var(--color-border)',
                }}
              >
                <div>
                  <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>الرصيد الافتتاحي بالدرج:</span>
                  <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--color-text-main)', marginTop: '2px' }}>
                    {formatMoney(cashStatus.openingAmount)}
                  </div>
                </div>
                <div>
                  <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>مبيعات نقدية بالجلسة:</span>
                  <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--color-success)', marginTop: '2px' }}>
                    +7,250.00 د.ج
                  </div>
                </div>
                <div>
                  <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>مصاريف تشغيلية نقدية:</span>
                  <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--color-danger)', marginTop: '2px' }}>
                    -4,700.00 د.ج
                  </div>
                </div>
                <div>
                  <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                    {cashStatus.isOpen ? 'الرصيد المتوقع حالياً:' : 'الرصيد عند الإغلاق:'}
                  </span>
                  <div id="live-session-balance-indicator" style={{ fontSize: '18px', fontWeight: 900, color: 'var(--color-accent)', marginTop: '2px' }}>
                    {cashStatus.isOpen ? formatMoney(cashStatus.currentBalance) : formatMoney(lastZReport?.actualClosing || 17500)}
                  </div>
                </div>
              </div>
            </div>

            {/* Last Closed Z-Report Details Card (If Closed) */}
            {lastZReport && (
              <div
                style={{
                  backgroundColor: 'var(--color-bg-surface)',
                  borderRadius: '12px',
                  border: '1px solid var(--color-border)',
                  padding: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--color-border)', paddingBottom: '10px' }}>
                  <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                    تفاصيل إغلاق الوردية Z-Report (Session #{lastZReport.sessionId})
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                    وقت القفل: {lastZReport.closedAt}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', fontSize: '12px' }}>
                  <div><strong>المتوقع دفترياً:</strong> {formatMoney(lastZReport.expectedClosing)}</div>
                  <div><strong>المعدود فعلياً بالدرج:</strong> {formatMoney(lastZReport.actualClosing)}</div>
                  <div style={{ color: (lastZReport.variance || 0) < 0 ? 'var(--color-danger)' : 'var(--color-success)' }}>
                    <strong>الفارق (Écart):</strong> {formatMoney(lastZReport.variance)}
                  </div>
                </div>

                <div style={{ fontSize: '12px', backgroundColor: 'var(--color-bg-base)', padding: '10px 14px', borderRadius: '6px' }}>
                  <strong>سبب وتبرير الفارق:</strong> {lastZReport.varianceReason}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* SUBTAB 2: SCF INCOME STATEMENT & OPERATING MARGINS       */}
        {/* ======================================================== */}
        {activeSubTab === 'accounting' && accountingData && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '1000px', margin: '0 auto' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px' }}>
              <div style={{ padding: '16px', borderRadius: '8px', backgroundColor: 'var(--color-bg-surface)', border: '1px solid var(--color-border)' }}>
                <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>إجمالي إيرادات المبيعات</span>
                <div style={{ fontSize: '20px', fontWeight: 900, color: 'var(--color-accent)', marginTop: '4px' }}>
                  {formatMoney(accountingData.grossSalesRevenue)}
                </div>
                <span style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>Chiffre d'Affaires Brut</span>
              </div>

              <div style={{ padding: '16px', borderRadius: '8px', backgroundColor: 'var(--color-bg-surface)', border: '1px solid var(--color-border)' }}>
                <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>تكلفة البضاعة المباعة (COGS)</span>
                <div style={{ fontSize: '20px', fontWeight: 900, color: 'var(--color-text-muted)', marginTop: '4px' }}>
                  {formatMoney(accountingData.costOfGoodsSold)}
                </div>
                <span style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>Coût d'Achat des Marchandises</span>
              </div>

              <div style={{ padding: '16px', borderRadius: '8px', backgroundColor: 'var(--color-bg-surface)', border: '1px solid var(--color-border)' }}>
                <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>الهامش التجاري الإجمالي</span>
                <div style={{ fontSize: '20px', fontWeight: 900, color: 'var(--color-success)', marginTop: '4px' }}>
                  {formatMoney(accountingData.grossCommercialMargin)}
                </div>
                <span style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>Marge Commerciale Brute</span>
              </div>

              <div style={{ padding: '16px', borderRadius: '8px', backgroundColor: 'var(--color-bg-surface)', border: '1px solid var(--color-border)' }}>
                <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>صافي ربح التشغيل (Résultat)</span>
                <div style={{ fontSize: '20px', fontWeight: 900, color: accountingData.netOperatingProfit >= 0 ? 'var(--color-success)' : 'var(--color-danger)', marginTop: '4px' }}>
                  {formatMoney(accountingData.netOperatingProfit)}
                </div>
                <span style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>بعد طرح المصاريف التشغيلية</span>
              </div>
            </div>

            {/* Income Statement Table */}
            <div
              style={{
                backgroundColor: 'var(--color-bg-surface)',
                borderRadius: '8px',
                border: '1px solid var(--color-border)',
                overflow: 'hidden',
              }}
            >
              <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--color-border)', fontWeight: 800, fontSize: '14px', color: 'var(--color-text-main)' }}>
                جدول حساب النتائج والمؤشرات المالية العامة (Compte de Résultat SCF)
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', textAlign: 'right' }}>
                <tbody>
                  <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: '12px 18px' }}>إجمالي المبيعات المحققة (Chiffre d'Affaires)</td>
                    <td style={{ padding: '12px 18px', fontWeight: 800, color: 'var(--color-text-main)' }}>{formatMoney(accountingData.grossSalesRevenue)}</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--color-border)', color: 'var(--color-danger)' }}>
                    <td style={{ padding: '12px 18px' }}>(-) تكلفة السلع المقتناة والمباعة (Coût d'Achat)</td>
                    <td style={{ padding: '12px 18px', fontWeight: 800 }}>-{formatMoney(accountingData.costOfGoodsSold)}</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--color-border)', backgroundColor: 'rgba(16, 185, 129, 0.05)' }}>
                    <td style={{ padding: '12px 18px', fontWeight: 800, color: 'var(--color-success)' }}>(=) الهامش التجاري الإجمالي (Marge Brute)</td>
                    <td style={{ padding: '12px 18px', fontWeight: 900, color: 'var(--color-success)' }}>{formatMoney(accountingData.grossCommercialMargin)}</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--color-border)', color: 'var(--color-danger)' }}>
                    <td style={{ padding: '12px 18px' }}>(-) المصاريف التشغيلية ونفقات التسيير (Charges d'Exploitation)</td>
                    <td style={{ padding: '12px 18px', fontWeight: 800 }}>-{formatMoney(accountingData.operatingExpenses)}</td>
                  </tr>
                  <tr style={{ backgroundColor: 'rgba(245, 158, 11, 0.08)' }}>
                    <td style={{ padding: '14px 18px', fontWeight: 900, fontSize: '14px', color: 'var(--color-accent)' }}>(=) نتيجة التشغيل الصافية (Résultat Net d'Exploitation)</td>
                    <td style={{ padding: '14px 18px', fontWeight: 900, fontSize: '15px', color: 'var(--color-accent)' }}>{formatMoney(accountingData.netOperatingProfit)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* SUBTAB 3: ZAKAT REPORT & MALIKI FIQH ASSESSMENT          */}
        {/* ======================================================== */}
        {activeSubTab === 'zakat' && zakatData && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '1000px', margin: '0 auto' }}>
            {/* Equation Charter Banner */}
            <div
              style={{
                backgroundColor: 'var(--color-bg-surface)',
                borderRadius: '12px',
                border: '1.5px solid var(--color-accent)',
                padding: '20px 24px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--color-accent)', fontWeight: 800, fontSize: '14px' }}>
                <Scale size={20} />
                <span>معادلة حساب وعاء الزكاة الشرعي المعتمدة لعروض التجارة (المذهب المالكي واللجنة الوزارية للفتوى):</span>
              </div>
              <div
                style={{
                  backgroundColor: 'var(--color-bg-base)',
                  padding: '12px 16px',
                  borderRadius: '8px',
                  border: '1px solid var(--color-border)',
                  fontFamily: 'monospace',
                  fontSize: '13px',
                  color: 'var(--color-text-main)',
                  direction: 'rtl',
                  lineHeight: 1.6,
                }}
              >
                وعاء الزكاة الصافي = [تقييم المخزون بسعر الشراء/التكلفة CUMP] + [السيولة النقدية المتوفرة] + [ديون الزبائن المرجوة] - [ديون الموردين الحالّة المستحقة]
              </div>
            </div>

            {/* Zakat Components Table */}
            <div
              style={{
                backgroundColor: 'var(--color-bg-surface)',
                borderRadius: '8px',
                border: '1px solid var(--color-border)',
                overflow: 'hidden',
              }}
            >
              <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--color-border)', fontWeight: 800, fontSize: '14px', color: 'var(--color-text-main)' }}>
                جدول عناصر وعاء الزكاة المستخرجة آلياً من قاعدة البيانات الحية
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', textAlign: 'right' }}>
                <tbody>
                  <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: '12px 18px' }}>1. تقييم المخزون السلعي بتكلفة الشراء المرجحة (CUMP):</td>
                    <td style={{ padding: '12px 18px', fontWeight: 800, color: 'var(--color-text-main)' }}>{formatMoney(zakatData.inventoryCostValuation)}</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: '12px 18px' }}>2. السيولة النقدية الحاضرة بالصندوق والخزينة:</td>
                    <td style={{ padding: '12px 18px', fontWeight: 800, color: 'var(--color-success)' }}>+{formatMoney(zakatData.availableCashLiquidity)}</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: '12px 18px' }}>3. ديون الزبائن المرجوة التحصيل (Créances Clients):</td>
                    <td style={{ padding: '12px 18px', fontWeight: 800, color: 'var(--color-info-light)' }}>+{formatMoney(zakatData.customerGoodDebts)}</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--color-border)', backgroundColor: 'rgba(255, 255, 255, 0.02)' }}>
                    <td style={{ padding: '12px 18px', fontWeight: 800 }}>مجموع الأصول الزكوية الإجمالية (Total Actifs):</td>
                    <td style={{ padding: '12px 18px', fontWeight: 900 }}>{formatMoney(zakatData.grossAssets)}</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid var(--color-border)', color: 'var(--color-danger)' }}>
                    <td style={{ padding: '12px 18px' }}>4. (-) ديون الموردين والشركات الحالّة الواجبة الأداء (Dettes Fournisseurs):</td>
                    <td style={{ padding: '12px 18px', fontWeight: 800 }}>-{formatMoney(zakatData.supplierDueDebts)}</td>
                  </tr>
                  <tr style={{ backgroundColor: 'rgba(245, 158, 11, 0.1)', borderTop: '2px solid var(--color-border)' }}>
                    <td style={{ padding: '14px 18px', fontWeight: 900, fontSize: '15px', color: 'var(--color-accent)' }}>(=) وعاء الزكاة الصافي الخاضع للحول (Assiette Nette):</td>
                    <td id="zakat-net-base-figure" style={{ padding: '14px 18px', fontWeight: 900, fontSize: '16px', color: 'var(--color-accent)' }}>
                      {formatMoney(zakatData.netZakatBase)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Nisab Comparison & Final Zakat Due */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '16px',
              }}
            >
              <div
                style={{
                  padding: '16px',
                  borderRadius: '8px',
                  backgroundColor: 'var(--color-bg-surface)',
                  border: '1px solid var(--color-border)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                }}
              >
                <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                  نصاب الذهب الوطني المعتمد (85 غرام ذهب عيار 18/24ك):
                </span>
                <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                  {formatMoney(zakatData.nisabGoldDzd)}
                </div>
                <div style={{ fontSize: '11px', color: zakatData.isEligibleForZakat ? 'var(--color-success)' : 'var(--color-accent)', marginTop: '4px' }}>
                  {zakatData.isEligibleForZakat
                    ? '✓ وعاء الزكاة تجاوز النصاب الشرعي، تجب الزكاة عند تمام الحول.'
                    : 'ℹ وعاء الزكاة الصافي لم يبلغ حد النصاب الشرعي المقدر بـ 1,000,000 د.ج.'}
                </div>
              </div>

              <div
                style={{
                  padding: '16px',
                  borderRadius: '8px',
                  backgroundColor: 'var(--color-bg-surface)',
                  border: '1px solid var(--color-border)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                }}
              >
                <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>
                  قيمة الزكاة الواجبة الإخراج (الربع عشر - 2.5%):
                </span>
                <div id="zakat-due-amount-figure" style={{ fontSize: '22px', fontWeight: 900, color: 'var(--color-success)' }}>
                  {formatMoney(zakatData.zakatDueAmount)}
                </div>
                <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                  تُخرج لمصارف الزكاة الشرعية الثمانية بعد مرور حول قمري كامل.
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Close Cash Session Modal */}
      {showCloseModal && (
        <CloseSessionModal
          cashierId={cashierId}
          onClose={() => setShowCloseModal(false)}
          onSuccess={(res) => {
            setShowCloseModal(false);
            setLastZReport(res);
            setCashStatus({
              isOpen: false,
              sessionId: null,
              openingAmount: 0,
              currentBalance: 0,
            });
            setShowZReportModal(true);
            loadData();
          }}
        />
      )}

      {/* Z-Report Thermal Preview Modal */}
      {showZReportModal && lastZReport && (
        <ZReportModal
          data={lastZReport}
          onClose={() => setShowZReportModal(false)}
        />
      )}
    </div>
  );
};
