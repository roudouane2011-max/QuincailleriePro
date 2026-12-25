import React, { useEffect, useState } from 'react';
import {
  ShoppingCart,
  AlertCircle,
  Users,
  Wallet,
  ArrowUpRight,
  Plus,
  Box,
  Package,
  Search,
  ReceiptText,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  Server
} from 'lucide-react';
import {
  DashboardKpis,
  DashboardRecentSale,
  DashboardLowStockItem,
  CashStatus,
  UserSession
} from '../../preload/electron-api';

interface DashboardViewProps {
  user: UserSession;
  onNavigate: (view: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ user, onNavigate }) => {
  const [kpis, setKpis] = useState<DashboardKpis>({
    todaySalesCount: 0,
    todaySalesTotal: 0,
    lowStockCount: 0,
    totalCustomers: 0,
    totalDebt: 0
  });

  const [cashStatus, setCashStatus] = useState<CashStatus>({
    isOpen: false,
    sessionId: null,
    openingAmount: 0,
    currentBalance: 0
  });

  const [recentSales, setRecentSales] = useState<DashboardRecentSale[]>([]);
  const [lowStockItems, setLowStockItems] = useState<DashboardLowStockItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    if (!window.electronAPI) return;
    try {
      setLoading(true);
      const [kpiRes, cashRes, salesRes, stockRes] = await Promise.all([
        window.electronAPI.getDashboardKpis().catch(() => ({
          todaySalesCount: 0,
          todaySalesTotal: 0,
          lowStockCount: 0,
          totalCustomers: 0,
          totalDebt: 0
        })),
        window.electronAPI.getCashStatus().catch(() => ({
          isOpen: false,
          sessionId: null,
          openingAmount: 0,
          currentBalance: 0
        })),
        window.electronAPI.getDashboardRecentSales ? window.electronAPI.getDashboardRecentSales().catch(() => []) : Promise.resolve([]),
        window.electronAPI.getDashboardLowStockItems ? window.electronAPI.getDashboardLowStockItems().catch(() => []) : Promise.resolve([])
      ]);

      setKpis(kpiRes);
      setCashStatus(cashRes);
      setRecentSales(salesRes || []);
      setLowStockItems(stockRes || []);
    } catch (err) {
      console.error('Error loading dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 15000); // 15s refresh
    return () => clearInterval(interval);
  }, []);

  const formatMoney = (val: number) => {
    return (val || 0).toLocaleString('fr-DZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' د.ج';
  };

  const formatTime = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr.split(' ')[1] || dateStr;
      return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return dateStr;
    }
  };

  return (
    <div style={{
      flex: 1,
      height: '100%',
      padding: 'var(--space-5)',
      display: 'flex',
      flexDirection: 'column',
      gap: 'var(--space-4)',
      color: 'var(--color-text-main)',
      direction: 'rtl',
      overflowY: 'auto',
      boxSizing: 'border-box'
    }}>
      {/* Top Row: Executive Welcome Banner & Quick Action Buttons */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: 'var(--color-bg-surface)',
        padding: 'var(--space-4) var(--space-5)',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--color-border)',
        boxShadow: 'var(--shadow-card)',
        flexShrink: 0
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
          <div style={{
            width: '46px',
            height: '46px',
            borderRadius: 'var(--radius-md)',
            background: 'linear-gradient(135deg, var(--color-primary), var(--color-primary-dark))',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 900,
            fontSize: '18px',
            boxShadow: '0 4px 12px rgba(37, 99, 235, 0.35)',
            flexShrink: 0
          }}>
            QP
          </div>
          <div>
            <h2 style={{ margin: '0 0 4px 0', fontSize: '18px', fontWeight: 900, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>مرحباً بك، {user.displayName || user.username}</span>
              <span style={{
                fontSize: '11px',
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: 'var(--radius-pill)',
                backgroundColor: 'var(--color-primary-soft)',
                color: 'var(--color-primary)',
                border: '1px solid var(--color-primary-border)'
              }}>
                نسخة تنفيذية VIP
              </span>
            </h2>
            <p style={{ margin: 0, fontSize: '12px', color: 'var(--color-text-secondary)' }}>
              {user.shopNameAr || 'مخزن النور لمواد البناء والخردوات'} — {user.role === 'ADMIN' ? 'لوحة القيادة الإدارية' : 'محطة الكاشير الميدانية'}
            </p>
          </div>
        </div>

        {/* Quick Action Shortcuts */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <button
            onClick={() => onNavigate('pos')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: 'var(--color-accent)',
              color: 'var(--color-on-accent)',
              border: 'none',
              borderRadius: 'var(--radius-md)',
              padding: '0 16px',
              height: '38px',
              fontSize: '13px',
              fontWeight: 800,
              cursor: 'pointer',
              boxShadow: 'var(--shadow-accent)',
              transition: 'all 0.15s'
            }}
          >
            <ShoppingCart size={16} />
            <span>نقطة البيع السريعة [F1]</span>
          </button>

          <button
            onClick={() => onNavigate('products')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: 'var(--color-bg-elevated)',
              color: 'var(--color-text-main)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              padding: '0 12px',
              height: '38px',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            <Box size={15} color="var(--color-primary)" />
            <span>المخزون [F2]</span>
          </button>

          <button
            onClick={() => onNavigate('customers')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: 'var(--color-bg-elevated)',
              color: 'var(--color-text-main)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              padding: '0 12px',
              height: '38px',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            <Users size={15} color="var(--color-accent)" />
            <span>الزبائن والديون</span>
          </button>

          <button
            onClick={() => onNavigate('expenses')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: 'var(--color-bg-elevated)',
              color: 'var(--color-text-main)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              padding: '0 12px',
              height: '38px',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            <ReceiptText size={15} color="var(--color-danger)" />
            <span>مصروف جديد</span>
          </button>
        </div>
      </div>

      {/* Row 2: 4 VIP KPI Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: 'var(--space-3)',
        flexShrink: 0
      }}>
        {/* Card 1: Today's Sales */}
        <div style={{
          backgroundColor: 'var(--color-bg-surface)',
          padding: 'var(--space-4)',
          borderRadius: 'var(--radius-base)',
          border: '1px solid var(--color-border)',
          boxShadow: 'var(--shadow-card)',
          position: 'relative',
          overflow: 'hidden'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--color-text-secondary)' }}>مبيعات اليوم الصافية</span>
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--color-primary-soft)',
              color: 'var(--color-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <ShoppingCart size={16} />
            </div>
          </div>
          <div style={{ fontSize: '20px', fontWeight: 900, color: 'var(--color-accent)', marginBottom: '4px' }}>
            {formatMoney(kpis.todaySalesTotal)}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', display: 'flex', justifyContent: 'space-between' }}>
            <span>عدد الفواتير المنفذة:</span>
            <strong style={{ color: 'var(--color-text-main)' }}>{kpis.todaySalesCount}</strong>
          </div>
        </div>

        {/* Card 2: Cash Drawer Balance */}
        <div style={{
          backgroundColor: 'var(--color-bg-surface)',
          padding: 'var(--space-4)',
          borderRadius: 'var(--radius-base)',
          border: '1px solid var(--color-border)',
          boxShadow: 'var(--shadow-card)',
          position: 'relative',
          overflow: 'hidden'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--color-text-secondary)' }}>السيولة النقدية بالصندوق</span>
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--color-success-soft)',
              color: 'var(--color-success)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Wallet size={16} />
            </div>
          </div>
          <div style={{ fontSize: '20px', fontWeight: 900, color: 'var(--color-success)', marginBottom: '4px' }}>
            {formatMoney(cashStatus.currentBalance)}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', display: 'flex', justifyContent: 'space-between' }}>
            <span>حالة الجلسة:</span>
            <strong style={{ color: cashStatus.isOpen ? 'var(--color-success)' : 'var(--color-warning)' }}>
              {cashStatus.isOpen ? 'مفتوحة وجاهزة' : 'مغلقة'}
            </strong>
          </div>
        </div>

        {/* Card 3: Critical Stock Alerts */}
        <div style={{
          backgroundColor: 'var(--color-bg-surface)',
          padding: 'var(--space-4)',
          borderRadius: 'var(--radius-base)',
          border: '1px solid var(--color-border)',
          boxShadow: 'var(--shadow-card)',
          position: 'relative',
          overflow: 'hidden'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--color-text-secondary)' }}>تنبيهات المخزون الحرج</span>
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: 'var(--radius-md)',
              backgroundColor: kpis.lowStockCount > 0 ? 'var(--color-warning-soft)' : 'var(--color-primary-soft)',
              color: kpis.lowStockCount > 0 ? 'var(--color-warning)' : 'var(--color-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <AlertCircle size={16} />
            </div>
          </div>
          <div style={{
            fontSize: '20px',
            fontWeight: 900,
            color: kpis.lowStockCount > 0 ? 'var(--color-warning)' : 'var(--color-text-main)',
            marginBottom: '4px'
          }}>
            {kpis.lowStockCount} مواد
          </div>
          <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', display: 'flex', justifyContent: 'space-between' }}>
            <span>مواد بلغت حد الطلب:</span>
            <strong style={{ color: kpis.lowStockCount > 0 ? 'var(--color-warning)' : 'var(--color-success)' }}>
              {kpis.lowStockCount > 0 ? 'بحاجة لتوريد' : 'مخزون سليم'}
            </strong>
          </div>
        </div>

        {/* Card 4: Customer Debt */}
        <div style={{
          backgroundColor: 'var(--color-bg-surface)',
          padding: 'var(--space-4)',
          borderRadius: 'var(--radius-base)',
          border: '1px solid var(--color-border)',
          boxShadow: 'var(--shadow-card)',
          position: 'relative',
          overflow: 'hidden'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--color-text-secondary)' }}>ديون الزبائن المستحقة</span>
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--color-danger-soft)',
              color: 'var(--color-danger)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Users size={16} />
            </div>
          </div>
          <div style={{ fontSize: '20px', fontWeight: 900, color: 'var(--color-danger)', marginBottom: '4px' }}>
            {formatMoney(kpis.totalDebt)}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', display: 'flex', justifyContent: 'space-between' }}>
            <span>إجمالي الزبائن المسجلين:</span>
            <strong style={{ color: 'var(--color-text-main)' }}>{kpis.totalCustomers} زبون</strong>
          </div>
        </div>
      </div>

      {/* Row 3: Active Operations Dual Feeds (Fills remaining space completely!) */}
      <div style={{
        flex: 1,
        minHeight: '280px',
        display: 'grid',
        gridTemplateColumns: '1.2fr 0.8fr',
        gap: 'var(--space-4)'
      }}>
        {/* Right Feed: Recent Sales Transactions */}
        <div style={{
          backgroundColor: 'var(--color-bg-surface)',
          borderRadius: 'var(--radius-base)',
          border: '1px solid var(--color-border)',
          boxShadow: 'var(--shadow-card)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}>
          <div style={{
            padding: 'var(--space-3) var(--space-4)',
            borderBottom: '1px solid var(--color-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            backgroundColor: 'var(--color-bg-elevated)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShoppingCart size={16} color="var(--color-primary)" />
              <span style={{ fontSize: '13px', fontWeight: 800 }}>آخر عمليات البيع المنفذة اليوم</span>
            </div>
            <button
              onClick={() => onNavigate('pos')}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--color-primary-text)',
                fontSize: '11.5px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <span>فتح نقطة البيع</span>
              <ArrowRight size={13} style={{ transform: 'rotate(180deg)' }} />
            </button>
          </div>

          <div style={{ flex: 1, overflowY: 'auto' }}>
            {recentSales.length === 0 ? (
              <div style={{ padding: 'var(--space-6)', textAlign: 'center', color: 'var(--color-text-muted)', fontSize: '12px' }}>
                لا توجد مبيعات مسجلة في هذه الجلسة بعد.
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'right' }}>
                <thead>
                  <tr style={{
                    borderBottom: '1px solid var(--color-border)',
                    backgroundColor: 'var(--color-bg-surface)',
                    color: 'var(--color-text-muted)',
                    fontSize: '11px'
                  }}>
                    <th style={{ padding: '8px 12px' }}>رقم الفاتورة</th>
                    <th style={{ padding: '8px 12px' }}>الوقت</th>
                    <th style={{ padding: '8px 12px' }}>الزبون</th>
                    <th style={{ padding: '8px 12px' }}>الدفع</th>
                    <th style={{ padding: '8px 12px', textAlign: 'left' }}>المبلغ</th>
                  </tr>
                </thead>
                <tbody>
                  {recentSales.map((sale, idx) => (
                    <tr
                      key={sale.id || idx}
                      style={{
                        borderBottom: '1px solid var(--color-border-subtle)',
                        backgroundColor: idx % 2 === 0 ? 'transparent' : 'var(--color-table-row-alt)',
                        transition: 'background-color 0.15s'
                      }}
                    >
                      <td style={{ padding: '8px 12px', fontWeight: 800, color: 'var(--color-primary-text)', fontFamily: 'var(--font-family-mono)' }}>
                        {sale.invoice_number}
                      </td>
                      <td style={{ padding: '8px 12px', color: 'var(--color-text-muted)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Clock size={11} />
                          <span>{formatTime(sale.sale_date)}</span>
                        </div>
                      </td>
                      <td style={{ padding: '8px 12px', fontWeight: 700 }}>
                        {sale.customer_name || 'زبون عادي'}
                      </td>
                      <td style={{ padding: '8px 12px' }}>
                        <span style={{
                          fontSize: '10.5px',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: 'var(--radius-pill)',
                          backgroundColor: sale.payment_method === 'CASH'
                            ? 'var(--color-success-soft)'
                            : sale.payment_method === 'CIB'
                              ? 'var(--color-primary-soft)'
                              : 'var(--color-danger-soft)',
                          color: sale.payment_method === 'CASH'
                            ? 'var(--color-success)'
                            : sale.payment_method === 'CIB'
                              ? 'var(--color-primary)'
                              : 'var(--color-danger)'
                        }}>
                          {sale.payment_method === 'CASH' ? 'نقداً' : sale.payment_method === 'CIB' ? 'CIB' : 'على الحساب'}
                        </span>
                      </td>
                      <td style={{ padding: '8px 12px', textAlign: 'left', fontWeight: 900, color: 'var(--color-text-main)' }}>
                        {formatMoney(sale.total_amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Left Feed: Critical Stock Alerts */}
        <div style={{
          backgroundColor: 'var(--color-bg-surface)',
          borderRadius: 'var(--radius-base)',
          border: '1px solid var(--color-border)',
          boxShadow: 'var(--shadow-card)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}>
          <div style={{
            padding: 'var(--space-3) var(--space-4)',
            borderBottom: '1px solid var(--color-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            backgroundColor: 'var(--color-bg-elevated)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertTriangle size={16} color="var(--color-warning)" />
              <span style={{ fontSize: '13px', fontWeight: 800 }}>تنبيهات المخزون الحرج</span>
            </div>
            <button
              onClick={() => onNavigate('products')}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--color-warning)',
                fontSize: '11.5px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <span>إدارة المخزون</span>
              <ArrowRight size={13} style={{ transform: 'rotate(180deg)' }} />
            </button>
          </div>

          <div style={{ flex: 1, overflowY: 'auto' }}>
            {lowStockItems.length === 0 ? (
              <div style={{ padding: 'var(--space-6)', textAlign: 'center', color: 'var(--color-success)', fontSize: '12px' }}>
                <CheckCircle2 size={24} style={{ margin: '0 auto 6px auto', display: 'block' }} />
                <span>المخزون سليم — لا توجد مواد تحت حد الطلب حالياً.</span>
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'right' }}>
                <thead>
                  <tr style={{
                    borderBottom: '1px solid var(--color-border)',
                    backgroundColor: 'var(--color-bg-surface)',
                    color: 'var(--color-text-muted)',
                    fontSize: '11px'
                  }}>
                    <th style={{ padding: '8px 12px' }}>المادة</th>
                    <th style={{ padding: '8px 12px' }}>المتبقي</th>
                    <th style={{ padding: '8px 12px' }}>الحد الأدنى</th>
                    <th style={{ padding: '8px 12px', textAlign: 'left' }}>الإجراء</th>
                  </tr>
                </thead>
                <tbody>
                  {lowStockItems.map((item, idx) => (
                    <tr
                      key={item.id || idx}
                      style={{
                        borderBottom: '1px solid var(--color-border-subtle)',
                        backgroundColor: idx % 2 === 0 ? 'transparent' : 'var(--color-table-row-alt)'
                      }}
                    >
                      <td style={{ padding: '8px 12px' }}>
                        <div style={{ fontWeight: 800, color: 'var(--color-text-main)' }}>{item.name_ar}</div>
                        <div style={{ fontSize: '10.5px', color: 'var(--color-text-muted)', fontFamily: 'var(--font-family-mono)' }}>
                          {item.internal_ref || item.barcode}
                        </div>
                      </td>
                      <td style={{ padding: '8px 12px' }}>
                        <span style={{
                          fontWeight: 800,
                          color: item.current_stock <= 0 ? 'var(--color-danger)' : 'var(--color-warning)'
                        }}>
                          {item.current_stock} {item.unit_symbol}
                        </span>
                      </td>
                      <td style={{ padding: '8px 12px', color: 'var(--color-text-muted)' }}>
                        {item.min_stock} {item.unit_symbol}
                      </td>
                      <td style={{ padding: '8px 12px', textAlign: 'left' }}>
                        <button
                          onClick={() => onNavigate('purchases')}
                          style={{
                            backgroundColor: 'var(--color-primary-soft)',
                            color: 'var(--color-primary)',
                            border: '1px solid var(--color-primary-border)',
                            borderRadius: 'var(--radius-sm)',
                            padding: '3px 8px',
                            fontSize: '11px',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          طلب توريد
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* Row 4: Executive System Footer Ribbon */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: 'var(--color-bg-surface)',
        padding: '8px var(--space-4)',
        borderRadius: 'var(--radius-md)',
        border: '1px solid var(--color-border)',
        fontSize: '11px',
        color: 'var(--color-text-muted)',
        flexShrink: 0
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: 'var(--color-success)', display: 'inline-block' }} />
            <span style={{ fontWeight: 700, color: 'var(--color-text-secondary)' }}>محرك node:sqlite المدمج يعمل محلياً بنسبة 100% (Offline-First)</span>
          </div>
          <span>•</span>
          <span>حماية القيود المالية SCF Immutability مفعّلة</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
          <span>خادم LAN للأندرويد: <strong style={{ color: 'var(--color-success)' }}>8080 TCP</strong></span>
          <span>•</span>
          <span>إصدار المنظومة: <strong style={{ color: 'var(--color-accent)' }}>1.0.2 VIP</strong></span>
        </div>
      </div>
    </div>
  );
};
