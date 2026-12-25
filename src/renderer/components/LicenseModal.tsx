import React, { useState, useEffect } from 'react';
import { KeyRound, Copy, Check, ShieldCheck, AlertCircle, X } from 'lucide-react';
import { LicenseStatus } from '../../preload/electron-api';

interface LicenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onActivated: (status: LicenseStatus) => void;
}

export const LicenseModal: React.FC<LicenseModalProps> = ({ isOpen, onClose, onActivated }) => {
  const [deviceIds, setDeviceIds] = useState<{ installationId: string; hardwareGuid: string }>({
    installationId: '...',
    hardwareGuid: '...'
  });
  const [code, setCode] = useState('');
  const [customerRef, setCustomerRef] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && window.electronAPI) {
      window.electronAPI.getDeviceIds().then(setDeviceIds).catch(console.error);
      window.electronAPI.getLicenseStatus()
        .then((st) => setCustomerRef(st?.customerRef ?? null))
        .catch(console.error);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(deviceIds.installationId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      const res = await window.electronAPI.activateLicense({ code, username: '' });
      if (res.valid && !res.isTrial) {
        setSuccess(`تم تفعيل النسخة بنجاح! الخطة: ${res.plan}`);
        setTimeout(() => {
          onActivated(res);
          onClose();
        }, 1500);
      } else {
        setError(res.error || 'كود التفعيل غير صالح أو غير مطابق لهذا الجهاز.');
      }
    } catch (err: any) {
      setError(err.message || 'حدث خطأ أثناء معالجة كود التفعيل.');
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
      backgroundColor: 'var(--color-bg-overlay)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      backdropFilter: 'blur(8px)',
      direction: 'rtl'
    }}>
      <div style={{
        width: '460px',
        backgroundColor: 'var(--color-bg-surface)',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--color-border)',
        boxShadow: 'var(--shadow-lg)',
        padding: 'var(--space-6)',
        color: 'var(--color-text-main)',
        boxSizing: 'border-box'
      }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <KeyRound size={22} color="var(--color-accent)" />
            <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 800 }}>تفعيل رخصة QuincailleriePro</h3>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--color-text-muted)',
              cursor: 'pointer',
              padding: 'var(--space-1)'
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Installation ID Box */}
        <div style={{
          backgroundColor: 'var(--color-bg-elevated)',
          padding: 'var(--space-3)',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--color-border)',
          marginBottom: 'var(--space-4)'
        }}>
          <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginBottom: '4px' }}>
            معرّف تثبيت الجهاز (Installation ID):
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '14px', fontWeight: 800, letterSpacing: '1px', color: 'var(--color-accent)' }}>
              {deviceIds.installationId}
            </span>
            <button
              onClick={handleCopy}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                backgroundColor: copied ? 'var(--color-success-soft)' : 'var(--color-bg-hover)',
                color: copied ? 'var(--color-success)' : 'var(--color-text-secondary)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-sm)',
                padding: '4px 10px',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? 'تم النسخ' : 'نسخ المعرف'}
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleActivate} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          {customerRef && (
            <div style={{
              backgroundColor: 'var(--color-bg-elevated)',
              padding: 'var(--space-2) var(--space-3)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--color-border)',
              fontSize: '12px',
              color: 'var(--color-text-secondary)'
            }}>
              الزبون المرخّص لهذا الجهاز:{' '}
              <span style={{ fontWeight: 800, color: 'var(--color-text-main)' }}>{customerRef}</span>
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px', color: 'var(--color-text-secondary)' }}>
              مفتاح الترخيص أو كود التفعيل (ACT1):
            </label>
            <textarea
              rows={3}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="ألصق مفتاح الترخيص (QP-PRO-...) أو كود ACT1 الممنوح من إدارة EL GOLEA DEV..."
              style={{
                width: '100%',
                backgroundColor: 'var(--color-bg-input)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-md)',
                color: 'var(--color-text-main)',
                padding: 'var(--space-2) var(--space-3)',
                boxSizing: 'border-box',
                fontSize: '12px',
                fontFamily: 'monospace',
                resize: 'none'
              }}
            />
          </div>

          {error && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-2)',
              backgroundColor: 'var(--color-danger-soft)',
              border: '1px solid var(--color-danger-border)',
              color: 'var(--color-danger)',
              padding: 'var(--space-2) var(--space-3)',
              borderRadius: 'var(--radius-md)',
              fontSize: '12px'
            }}>
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-2)',
              backgroundColor: 'var(--color-success-soft)',
              border: '1px solid var(--color-success-border)',
              color: 'var(--color-success)',
              padding: 'var(--space-2) var(--space-3)',
              borderRadius: 'var(--radius-md)',
              fontSize: '12px'
            }}>
              <ShieldCheck size={16} />
              <span>{success}</span>
            </div>
          )}

          <div style={{ display: 'flex', gap: 'var(--space-2)', marginTop: 'var(--space-2)' }}>
            <button
              type="submit"
              disabled={loading || !code.trim()}
              style={{
                flex: 1,
                height: 'var(--control-btn-height)',
                backgroundColor: 'var(--color-accent)',
                color: 'var(--color-on-accent)',
                border: 'none',
                borderRadius: 'var(--radius-md)',
                fontSize: '14px',
                fontWeight: 800,
                cursor: loading ? 'wait' : 'pointer',
                opacity: loading || !code.trim() ? 0.6 : 1,
                boxShadow: 'var(--shadow-accent)'
              }}
            >
              {loading ? 'جارٍ التحقق المشفر...' : 'تأكيد التفعيل الآن'}
            </button>
            <button
              type="button"
              onClick={onClose}
              style={{
                height: 'var(--control-btn-height)',
                padding: '0 var(--space-4)',
                backgroundColor: 'var(--color-bg-elevated)',
                color: 'var(--color-text-secondary)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-md)',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
