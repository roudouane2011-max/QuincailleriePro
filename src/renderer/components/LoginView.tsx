import React, { useState, useEffect, useRef } from 'react';
import {
  Lock,
  User,
  Eye,
  EyeOff,
  AlertTriangle,
  KeyRound,
  Sun,
  Moon,
  Shield,
  QrCode as QrCodeIcon,
  Smartphone,
  RefreshCw,
  CheckCircle2
} from 'lucide-react';
import QRCode from 'qrcode';
import { UserSession, LicenseStatus } from '../../preload/electron-api';
import { LicenseModal } from './LicenseModal';

interface LoginViewProps {
  onLoginSuccess: (user: UserSession) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onLoginSuccess, theme, onToggleTheme }) => {
  const [authMode, setAuthMode] = useState<'PASSWORD' | 'QR'>('PASSWORD');
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('Admin@2026');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockActive, setCapsLockActive] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [licenseStatus, setLicenseStatus] = useState<LicenseStatus | null>(null);
  const [showLicenseModal, setShowLicenseModal] = useState(false);

  // QR Login State
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [qrToken, setQrToken] = useState<string | null>(null);
  const [lanUrl, setLanUrl] = useState<string>('http://192.168.100.46:8080');
  const [qrApproved, setQrApproved] = useState(false);
  const [qrLoading, setQrLoading] = useState(false);
  const pollTimerRef = useRef<any>(null);

  useEffect(() => {
    if (window.electronAPI) {
      window.electronAPI.getLicenseStatus().then(setLicenseStatus).catch(console.error);
    }
  }, []);

  const generateQrSession = async () => {
    setQrLoading(true);
    setQrApproved(false);
    try {
      if (window.electronAPI && window.electronAPI.lanCreateQrSession) {
        const session = await window.electronAPI.lanCreateQrSession();
        setQrToken(session.token);
        setLanUrl(session.lanUrl);
        const url = await QRCode.toDataURL(session.qrPayload, {
          width: 220,
          margin: 1,
          color: {
            dark: '#0F172A',
            light: '#FFFFFF',
          },
        });
        setQrDataUrl(url);
      }
    } catch (err: any) {
      console.error('Failed to create QR session:', err);
    } finally {
      setQrLoading(false);
    }
  };

  // Start polling when in QR mode
  useEffect(() => {
    if (authMode === 'QR') {
      generateQrSession();
    } else {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    }
    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    };
  }, [authMode]);

  // Poll for QR status
  useEffect(() => {
    if (authMode !== 'QR' || !qrToken || qrApproved) return;

    pollTimerRef.current = setInterval(async () => {
      try {
        if (window.electronAPI && window.electronAPI.lanCheckQrStatus) {
          const res = await window.electronAPI.lanCheckQrStatus(qrToken);
          if (res.status === 'APPROVED') {
            setQrApproved(true);
            if (pollTimerRef.current) clearInterval(pollTimerRef.current);
            setTimeout(() => {
              onLoginSuccess({
                id: 1,
                username: res.username || 'admin',
                displayName: res.fullName || 'المدير العام',
                role: (res.role as any) || 'ADMIN',
                permissions: ['ALL'],
                shopNameAr: 'مؤسسة الخردوات ومواد البناء',
                shopNameFr: 'Quincaillerie Pro SARL',
              });
            }, 800);
          }
        }
      } catch (e) {
        console.error('Error polling QR status:', e);
      }
    }, 1500);

    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    };
  }, [authMode, qrToken, qrApproved, onLoginSuccess]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    setCapsLockActive(e.getModifierState('CapsLock'));
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setLoading(true);

    try {
      const res = await window.electronAPI.login({ username, password });
      if (res.success && res.user) {
        onLoginSuccess(res.user);
      } else {
        setErrorMessage(res.error || 'فشل تسجيل الدخول — تأكد من صحة البيانات.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'حدث خطأ في الاتصال بالنظام المحلي.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      width: '100vw',
      height: '100vh',
      backgroundColor: 'var(--color-bg-base)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      direction: 'rtl',
      userSelect: 'none',
      position: 'relative'
    }}>
      {/* Top Utility Bar */}
      <div style={{
        position: 'absolute',
        top: 'var(--space-4)',
        right: 'var(--space-5)',
        left: 'var(--space-5)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        {/* Licensing Pill */}
        <div
          onClick={() => setShowLicenseModal(true)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-2)',
            backgroundColor: licenseStatus?.isTrial ? 'var(--color-warning-soft)' : 'var(--color-bg-surface)',
            border: `1px solid ${licenseStatus?.isTrial ? 'var(--color-warning-border)' : 'var(--color-border)'}`,
            color: licenseStatus?.isTrial ? 'var(--color-warning)' : 'var(--color-text-secondary)',
            padding: '6px 14px',
            borderRadius: 'var(--radius-pill)',
            fontSize: '11.5px',
            fontWeight: 800,
            cursor: 'pointer',
            transition: 'all 0.2s'
          }}
          title="انقر لتفعيل الرخصة أو إدارة الجهاز"
        >
          <Shield size={15} />
          {licenseStatus?.isTrial ? (
            <span>نسخة تجريبية ({licenseStatus.trialDaysRemaining} أيام متبقية) — تفعيل الآن</span>
          ) : (
            <span>الرخصة مفعلة ({licenseStatus?.plan || 'PRO'})</span>
          )}
        </div>

        {/* Theme Controls */}
        <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
          <button
            onClick={onToggleTheme}
            style={{
              backgroundColor: 'var(--color-bg-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              color: 'var(--color-text-secondary)',
              padding: '6px 12px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '12px',
              fontWeight: 700
            }}
          >
            {theme === 'dark' ? <Sun size={15} color="var(--color-accent)" /> : <Moon size={15} color="var(--color-primary)" />}
            {theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'}
          </button>
        </div>
      </div>

      {/* Central Auth Card */}
      <div style={{
        width: '440px',
        backgroundColor: 'var(--color-bg-surface)',
        borderRadius: 'var(--radius-xl)',
        border: '1px solid var(--color-border)',
        boxShadow: 'var(--shadow-lg)',
        padding: '32px 32px',
        boxSizing: 'border-box'
      }}>
        {/* Brand Header */}
        <div style={{ textAlign: 'center', marginBottom: 'var(--space-4)' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '52px',
            height: '52px',
            borderRadius: 'var(--radius-base)',
            background: 'linear-gradient(135deg, var(--color-accent), var(--color-accent-dark))',
            color: 'var(--color-text-main)',
            fontWeight: 900,
            fontSize: '20px',
            boxShadow: 'var(--shadow-accent)',
            marginBottom: 'var(--space-2)'
          }}>
            QP
          </div>
          <h1 style={{
            margin: '0 0 4px 0',
            fontSize: '20px',
            fontWeight: 900,
            color: 'var(--color-text-main)',
            letterSpacing: '-0.3px'
          }}>
            QUINCAILLERIE PRO
          </h1>
          <p style={{
            margin: 0,
            fontSize: '12px',
            color: 'var(--color-text-muted)',
            fontWeight: 600
          }}>
            نظام إدارة الخردوات ومواد البناء والنجارة
          </p>
        </div>

        {/* Auth Mode Tabs (Password vs QR) */}
        <div style={{
          display: 'flex',
          backgroundColor: 'var(--color-bg-base)',
          borderRadius: 'var(--radius-md)',
          padding: '4px',
          marginBottom: 'var(--space-5)',
          gap: '4px'
        }}>
          <button
            type="button"
            onClick={() => setAuthMode('PASSWORD')}
            style={{
              flex: 1,
              padding: '8px 12px',
              borderRadius: 'var(--radius-sm)',
              border: 'none',
              backgroundColor: authMode === 'PASSWORD' ? 'var(--color-bg-surface)' : 'transparent',
              color: authMode === 'PASSWORD' ? 'var(--color-primary)' : 'var(--color-text-muted)',
              fontSize: '12.5px',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              boxShadow: authMode === 'PASSWORD' ? 'var(--shadow-sm)' : 'none',
              transition: 'all 0.15s'
            }}
          >
            <KeyRound size={15} />
            <span>كلمة المرور</span>
          </button>

          <button
            type="button"
            onClick={() => setAuthMode('QR')}
            style={{
              flex: 1,
              padding: '8px 12px',
              borderRadius: 'var(--radius-sm)',
              border: 'none',
              backgroundColor: authMode === 'QR' ? 'var(--color-bg-surface)' : 'transparent',
              color: authMode === 'QR' ? 'var(--color-accent)' : 'var(--color-text-muted)',
              fontSize: '12.5px',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              boxShadow: authMode === 'QR' ? 'var(--shadow-sm)' : 'none',
              transition: 'all 0.15s'
            }}
          >
            <QrCodeIcon size={15} />
            <span>الدخول برمز QR</span>
          </button>
        </div>

        {/* Error banner */}
        {errorMessage && (
          <div style={{
            backgroundColor: 'var(--color-danger-soft)',
            border: '1px solid var(--color-danger-border)',
            color: 'var(--color-danger)',
            padding: '10px 14px',
            borderRadius: 'var(--radius-md)',
            fontSize: '12px',
            fontWeight: 700,
            marginBottom: 'var(--space-4)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <AlertTriangle size={16} />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* TAB 1: Password Login Form */}
        {authMode === 'PASSWORD' && (
          <form onSubmit={handleLogin} onKeyDown={handleKeyDown}>
            {/* Username */}
            <div style={{ marginBottom: 'var(--space-4)' }}>
              <label style={{
                display: 'block',
                fontSize: '12px',
                fontWeight: 800,
                color: 'var(--color-text-secondary)',
                marginBottom: '6px'
              }}>
                اسم المستخدم
              </label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  placeholder="أدخل اسم المستخدم..."
                  style={{
                    width: '100%',
                    height: 'var(--control-input-height)',
                    backgroundColor: 'var(--color-bg-input)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-md)',
                    color: 'var(--color-text-main)',
                    padding: '0 40px 0 var(--space-3)',
                    boxSizing: 'border-box',
                    fontSize: '13.5px',
                    fontWeight: 600,
                    outline: 'none'
                  }}
                />
                <User size={18} color="var(--color-text-muted)" style={{ position: 'absolute', right: '12px' }} />
              </div>
            </div>

            {/* Password */}
            <div style={{ marginBottom: 'var(--space-4)' }}>
              <label style={{
                display: 'block',
                fontSize: '12px',
                fontWeight: 800,
                color: 'var(--color-text-secondary)',
                marginBottom: '6px'
              }}>
                كلمة المرور
              </label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="أدخل كلمة المرور..."
                  style={{
                    width: '100%',
                    height: 'var(--control-input-height)',
                    backgroundColor: 'var(--color-bg-input)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-md)',
                    color: 'var(--color-text-main)',
                    padding: '0 40px 0 40px',
                    boxSizing: 'border-box',
                    fontSize: '13.5px',
                    fontWeight: 600,
                    outline: 'none'
                  }}
                />
                <Lock size={18} color="var(--color-text-muted)" style={{ position: 'absolute', right: '12px' }} />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute',
                    left: '10px',
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--color-text-muted)',
                    cursor: 'pointer',
                    padding: '4px'
                  }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {/* CapsLock Warning */}
              {capsLockActive && (
                <div style={{
                  fontSize: '11px',
                  color: 'var(--color-warning)',
                  fontWeight: 700,
                  marginTop: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}>
                  <AlertTriangle size={13} />
                  <span>زر الحروف الكبيرة (Caps Lock) مفعّل</span>
                </div>
              )}
            </div>

            {/* Remember Me */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 'var(--space-5)'
            }}>
              <label style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '12px',
                color: 'var(--color-text-secondary)',
                cursor: 'pointer'
              }}>
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  style={{ accentColor: 'var(--color-primary)', cursor: 'pointer' }}
                />
                <span>تذكر هذا الحساب على الجهاز</span>
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%',
                height: 'var(--control-btn-lg)',
                backgroundColor: 'var(--color-primary)',
                color: 'var(--color-on-primary)',
                border: 'none',
                borderRadius: 'var(--radius-base)',
                fontSize: '14.5px',
                fontWeight: 800,
                cursor: loading ? 'wait' : 'pointer',
                opacity: loading ? 0.7 : 1,
                boxShadow: 'var(--shadow-md)',
                transition: 'background-color 0.2s'
              }}
            >
              {loading ? 'جارٍ تسجيل الدخول...' : 'دخول إلى النظام'}
            </button>
          </form>
        )}

        {/* TAB 2: QR Code Login */}
        {authMode === 'QR' && (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            padding: '8px 0'
          }}>
            {/* QR Card Container */}
            <div style={{
              position: 'relative',
              backgroundColor: '#FFFFFF',
              padding: '16px',
              borderRadius: 'var(--radius-lg)',
              border: qrApproved ? '3px solid var(--color-success)' : '1px solid var(--color-border)',
              boxShadow: 'var(--shadow-md)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: '230px',
              minWidth: '230px',
              marginBottom: '16px',
              transition: 'all 0.3s'
            }}>
              {qrLoading ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', color: '#64748B' }}>
                  <RefreshCw size={24} className="animate-spin" />
                  <span style={{ fontSize: '12px', fontWeight: 600 }}>جاري توليد رمز الجلسة...</span>
                </div>
              ) : qrApproved ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', color: 'var(--color-success)' }}>
                  <CheckCircle2 size={54} color="#16A34A" />
                  <span style={{ fontSize: '15px', fontWeight: 900, color: '#16A34A' }}>تم الاعتماد بنجاح!</span>
                  <span style={{ fontSize: '12px', color: '#475569' }}>جاري الدخول إلى لوحة التحكم...</span>
                </div>
              ) : qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="QR Code Login"
                  style={{ width: '210px', height: '210px', display: 'block', borderRadius: '4px' }}
                />
              ) : null}
            </div>

            {/* Instruction */}
            <div style={{ marginBottom: '14px' }}>
              <div style={{
                fontSize: '13px',
                fontWeight: 800,
                color: 'var(--color-text-main)',
                marginBottom: '4px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px'
              }}>
                <Smartphone size={16} color="var(--color-primary)" />
                <span>امسح الرمز بواسطة تطبيق الهاتف المرافق</span>
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--color-text-muted)' }}>
                يتم ربط الهاتف تلقائياً واعتماد دخول الحاسوب فوراً
              </div>
            </div>

            {/* Live LAN Server Info Badge */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
              backgroundColor: 'var(--color-bg-base)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              padding: '8px 12px',
              fontSize: '11.5px',
              boxSizing: 'border-box'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--color-success)',
                  display: 'inline-block'
                }} />
                <span style={{ color: 'var(--color-text-secondary)', fontWeight: 600 }}>الخادم الحي:</span>
                <span style={{ color: 'var(--color-accent)', fontWeight: 800, direction: 'ltr' }}>{lanUrl}</span>
              </div>

              <button
                type="button"
                onClick={generateQrSession}
                title="تحديث رمز الـ QR"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--color-text-muted)',
                  cursor: 'pointer',
                  padding: '4px',
                  display: 'flex',
                  alignItems: 'center'
                }}
              >
                <RefreshCw size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Footer Info */}
      <div style={{
        position: 'absolute',
        bottom: 'var(--space-4)',
        textAlign: 'center',
        fontSize: '11px',
        color: 'var(--color-text-muted)',
        fontWeight: 600
      }}>
        منظومة EL GOLEA DEV 2026 — ترخيص محلي مشفر RSA بدون إنترنت بنسبة 100%
      </div>

      {/* License Modal */}
      <LicenseModal
        isOpen={showLicenseModal}
        onClose={() => setShowLicenseModal(false)}
        onActivated={(st) => setLicenseStatus(st)}
      />
    </div>
  );
};
