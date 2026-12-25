import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  ShoppingCart,
  Boxes,
  Truck,
  Users,
  Building2,
  Wallet,
  BarChart3,
  Settings,
  LogOut,
  Sun,
  Moon,
  Search,
  Database,
  ReceiptText,
  Smartphone
} from 'lucide-react';
import { UserSession, CashStatus } from '../../preload/electron-api';
import { DashboardView } from './DashboardView';
import { PosView } from './PosView';
import { CustomersView } from './CustomersView';
import { InventoryView } from './InventoryView';
import PurchasesView from './PurchasesView';
import { SuppliersView } from './SuppliersView';
import { ExpensesView } from './ExpensesView';
import { ReportsView } from './ReportsView';
import { LanSyncView } from './LanSyncView';
import { SettingsView } from './SettingsView';
import { CashView } from './CashView';

interface MainShellProps {
  user: UserSession;
  onLogout: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

export const MainShell: React.FC<MainShellProps> = ({ user, onLogout, theme, onToggleTheme }) => {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [cashStatus, setCashStatus] = useState<CashStatus>({
    isOpen: false,
    sessionId: null,
    openingAmount: 0,
    currentBalance: 0
  });

  useEffect(() => {
    if (window.electronAPI) {
      window.electronAPI.getCashStatus().then(setCashStatus).catch(console.error);
    }

    const handleNavigate = (e: any) => {
      if (e.detail) setActiveTab(e.detail);
    };
    const handleCashUpdate = (e: any) => {
      if (e.detail) setCashStatus(e.detail);
    };
    window.addEventListener('test:navigate', handleNavigate);
    window.addEventListener('test:cash-status-updated', handleCashUpdate);
    return () => {
      window.removeEventListener('test:navigate', handleNavigate);
      window.removeEventListener('test:cash-status-updated', handleCashUpdate);
    };
  }, []);

  const navItems = [
    { id: 'dashboard', label: 'لوحة التحكم العامة', icon: LayoutDashboard },
    { id: 'pos', label: 'نقطة البيع (POS)', icon: ShoppingCart },
    { id: 'products', label: 'المخزون والمواد', icon: Boxes },
    { id: 'purchases', label: 'المشتريات والتوريد', icon: Truck },
    { id: 'customers', label: 'الزبائن والديون', icon: Users },
    { id: 'suppliers', label: 'الموردون والشركات', icon: Building2 },
    { id: 'expenses', label: 'المصاريف التشغيلية', icon: ReceiptText },
    { id: 'cash', label: 'الصندوق والخزينة', icon: Wallet },
    { id: 'reports', label: 'التقارير والإحصائيات', icon: BarChart3 },
    { id: 'lan', label: 'مزامنة الأندرويد LAN', icon: Smartphone },
    { id: 'settings', label: 'إعدادات النظام', icon: Settings },
  ];

  return (
    <div style={{
      width: '100vw',
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      backgroundColor: 'var(--color-bg-base)',
      color: 'var(--color-text-main)',
      direction: 'rtl',
      fontFamily: 'Almarai, sans-serif',
      overflow: 'hidden'
    }}>
      {/* Top Application Header Bar */}
      <header style={{
        height: '56px',
        backgroundColor: 'var(--color-bg-surface)',
        borderBottom: '1px solid var(--color-border)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 var(--space-4)',
        zIndex: 50,
        flexShrink: 0
      }}>
        {/* Right Section: Brand & Global Fast Search */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            backgroundColor: 'var(--color-bg-base)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-md)',
            padding: 'var(--space-1) var(--space-3)',
            width: '320px',
            gap: 'var(--space-2)'
          }}>
            <Search size={16} color="var(--color-text-muted)" />
            <input
              type="text"
              placeholder="امسح الباركود أو ابحث عن سلعة... [F2]"
              onFocus={() => setActiveTab('pos')}
              style={{
                background: 'none',
                border: 'none',
                outline: 'none',
                color: 'var(--color-text-main)',
                fontFamily: 'Almarai, sans-serif',
                fontSize: '12px',
                width: '100%'
              }}
            />
            <span style={{
              fontSize: '10px',
              color: 'var(--color-text-muted)',
              backgroundColor: 'var(--color-bg-surface)',
              padding: '2px 6px',
              borderRadius: '4px',
              border: '1px solid var(--color-border)'
            }}>
              Ctrl+K
            </span>
          </div>
        </div>

        {/* Left Section: Cash Status, Theme Toggle, User Profile */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
          {/* Cash Status Pill */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-2)',
            padding: 'var(--space-1) var(--space-3)',
            borderRadius: 'var(--radius-md)',
            backgroundColor: cashStatus.isOpen ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)',
            border: `1px solid ${cashStatus.isOpen ? 'rgba(16, 185, 129, 0.3)' : 'rgba(245, 158, 11, 0.3)'}`,
            fontSize: '12px',
            color: cashStatus.isOpen ? 'var(--color-success)' : 'var(--color-accent)'
          }}>
            <Wallet size={15} />
            <span style={{ fontWeight: 600 }}>
              {cashStatus.isOpen ? 'الصندوق مفتوح:' : 'الصندوق مقفل'}
            </span>
            <span style={{ fontWeight: 800 }}>
              {cashStatus.currentBalance.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} د.ج
            </span>
          </div>

          {/* Theme switcher */}
          <button
            onClick={onToggleTheme}
            style={{
              background: 'none',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              padding: 'var(--space-2)',
              cursor: 'pointer',
              color: 'var(--color-text-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
            title={theme === 'dark' ? 'تبديل للوضع الفاتح' : 'تبديل للوضع الداكن'}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          {/* User Info Capsule */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-2)',
            padding: 'var(--space-1) var(--space-2)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--color-border)',
            backgroundColor: 'var(--color-bg-base)'
          }}>
            <div style={{
              width: '28px',
              height: '28px',
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--color-primary)',
              color: 'var(--color-text-main)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: '13px'
            }}>
              {(user?.displayName || user?.username || 'A').charAt(0)}
            </div>
            <div style={{ lineHeight: 1.2 }}>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                {user?.displayName || user?.username || 'المدير العام'}
              </div>
              <div style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>
                {user.role === 'ADMIN' ? 'المدير العام' : 'كاشير'}
              </div>
            </div>
          </div>

          {/* Logout button */}
          <button
            onClick={onLogout}
            style={{
              background: 'none',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              padding: 'var(--space-2)',
              cursor: 'pointer',
              color: 'var(--color-danger)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
            title="تسجيل الخروج"
          >
            <LogOut size={16} />
          </button>
        </div>
      </header>

      {/* Main Workspace (Sidebar + Content) */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {/* Sidebar Navigation */}
        <aside style={{
          width: '220px',
          backgroundColor: 'var(--color-bg-surface)',
          borderLeft: '1px solid var(--color-border)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          flexShrink: 0
        }}>
          {/* Logo & Section Header */}
          <div>
            <div style={{
              padding: 'var(--space-4)',
              borderBottom: '1px solid var(--color-border)',
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-3)'
            }}>
              <div style={{
                width: '36px',
                height: '36px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--color-accent)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 900,
                color: 'var(--color-text-inverse)',
                fontSize: '15px'
              }}>
                QP
              </div>
              <div>
                <div style={{ fontSize: '13px', fontWeight: 900, color: 'var(--color-text-main)' }}>
                  QUINCAILLERIE <span style={{ color: 'var(--color-accent)' }}>PRO</span>
                </div>
                <div style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>
                  مخزن النور للخردوات ومواد البناء
                </div>
              </div>
            </div>

            {/* Nav items list */}
            <nav style={{ padding: 'var(--space-2) var(--space-2)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 'var(--space-3)',
                      padding: 'var(--space-2) var(--space-3)',
                      borderRadius: 'var(--radius-md)',
                      border: 'none',
                      backgroundColor: isActive ? 'var(--color-primary-subtle)' : 'transparent',
                      color: isActive ? 'var(--color-primary-text)' : 'var(--color-text-secondary)',
                      cursor: 'pointer',
                      fontFamily: 'Almarai, sans-serif',
                      fontSize: '12.5px',
                      fontWeight: isActive ? 700 : 500,
                      textAlign: 'right',
                      transition: 'background-color 0.15s ease'
                    }}
                  >
                    <Icon size={16} color={isActive ? 'var(--color-primary)' : 'inherit'} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Bottom LAN & SQLite Offline Indicators */}
          <div style={{
            padding: 'var(--space-2) var(--space-4)',
            borderTop: '1px solid var(--color-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '11px',
            backgroundColor: 'rgba(16, 185, 129, 0.04)',
            color: 'var(--color-text-muted)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Smartphone size={13} color="var(--color-success)" />
              <span style={{ fontWeight: 700, color: 'var(--color-text-secondary)' }}>خادم LAN للأندرويد</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 800, color: 'var(--color-success)' }}>
              <span>منفذ 8080</span>
            </div>
          </div>

          <div style={{
            padding: 'var(--space-2) var(--space-4)',
            borderTop: '1px solid var(--color-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '11px',
            color: 'var(--color-text-muted)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--color-success)', display: 'inline-block' }} />
              <span style={{ fontWeight: 700, color: 'var(--color-text-secondary)' }}>محلي (Offline-First)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 800 }}>
              <Database size={13} />
              <span>node:sqlite</span>
            </div>
          </div>
        </aside>

        {/* Center Content Workspace */}
        <main style={{ flex: 1, backgroundColor: 'var(--color-bg-base)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          {activeTab === 'dashboard' && <DashboardView user={user} onNavigate={(tab) => setActiveTab(tab)} />}
          {activeTab === 'pos' && (
            <PosView 
              onBackToDashboard={() => setActiveTab('dashboard')} 
              cashierId={user.id} 
            />
          )}
          {activeTab === 'customers' && (
            <CustomersView 
              onBackToDashboard={() => setActiveTab('dashboard')} 
              cashierId={user.id} 
            />
          )}
          {activeTab === 'products' && (
            <InventoryView cashierId={user.id} />
          )}
          {activeTab === 'purchases' && (
            <PurchasesView />
          )}
          {activeTab === 'suppliers' && (
            <SuppliersView
              onBackToDashboard={() => setActiveTab('dashboard')}
              cashierId={user.id}
            />
          )}
          {activeTab === 'expenses' && (
            <ExpensesView cashierId={user.id} />
          )}
          {activeTab === 'cash' && (
            <CashView user={user} onBackToDashboard={() => setActiveTab('dashboard')} />
          )}
          {activeTab === 'reports' && (
            <ReportsView cashierId={user.id} />
          )}
          {activeTab === 'lan' && (
            <LanSyncView cashierId={user.id} />
          )}
          {activeTab === 'settings' && (
            <SettingsView user={user} onBackToDashboard={() => setActiveTab('dashboard')} />
          )}
          {activeTab !== 'dashboard' && activeTab !== 'pos' && activeTab !== 'customers' && activeTab !== 'products' && activeTab !== 'purchases' && activeTab !== 'suppliers' && activeTab !== 'expenses' && activeTab !== 'cash' && activeTab !== 'reports' && activeTab !== 'lan' && activeTab !== 'settings' && (
            <div style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--color-text-muted)',
              gap: 'var(--space-3)'
            }}>
              <Boxes size={48} color="var(--color-accent)" style={{ opacity: 0.6 }} />
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                شاشة {navItems.find((n) => n.id === activeTab)?.label}
              </h3>
              <p style={{ margin: 0, fontSize: '13px' }}>
                مجدولة للبناء وفق خريطة الحزم القادمة
              </p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
