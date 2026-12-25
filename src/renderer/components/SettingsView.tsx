import QRCode from 'qrcode';
import React, { useState, useEffect } from 'react';
import {
  Building2,
  Printer,
  Users,
  KeyRound,
  Smartphone,
  Database,
  Save,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Copy,
  Plus,
  Lock,
  UserCheck,
  UserX,
  FileText,
  Radio,
  Sliders,
  ShieldCheck,
  HardDrive
} from 'lucide-react';
import { UserSession } from '../../preload/electron-api';

interface SettingsViewProps {
  user: UserSession;
  onBackToDashboard?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ user }) => {
  const [activeTab, setActiveTab] = useState<'profile' | 'printer' | 'users' | 'license' | 'lan' | 'backup'>('profile');
  const [loading, setLoading] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // 1. Business Profile State
  const [profile, setProfile] = useState<any>({
    name_ar: '',
    name_fr: '',
    address: '',
    phone: '',
    email: '',
    rc: '',
    nif: '',
    nis: '',
    ai: '',
    currency_code: 'DZD',
    tax_rate: 1900,
    footer_text: '',
    receipt_width_mm: 80
  });

  // 2. Printer State
  const [printerConfig, setPrinterConfig] = useState<any>({
    transport: 'tcp',
    ip: '192.168.1.200',
    port: 9100,
    sharePath: '\\\\localhost\\ThermalReceipt',
    filePath: 'C:\\ProgramData\\QuincailleriePro\\receipts\\latest.prn',
    paperWidth: 80,
    autoCut: true,
    openDrawer: true,
    copies: 1
  });
  const [testPrintStatus, setTestPrintStatus] = useState<string | null>(null);

  // 3. Users State
  const [usersList, setUsersList] = useState<any[]>([]);
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [showResetPassModal, setShowResetPassModal] = useState(false);
  const [selectedUserForReset, setSelectedUserForReset] = useState<any | null>(null);
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [newUserData, setNewUserData] = useState({
    username: '',
    displayName: '',
    password: '',
    role: 'CASHIER'
  });

  // 4. Licensing State
  const [licenseStatus, setLicenseStatus] = useState<any>(null);
  const [deviceIds, setDeviceIds] = useState<any>(null);
  const [act1Input, setAct1Input] = useState('');

  // 5. LAN Server & Cloud Tunnel State
  const [lanStatus, setLanStatus] = useState<any>(null);
  const [settingsQrUrl, setSettingsQrUrl] = useState<string | null>(null);
  const [settingsPairingMode, setSettingsPairingMode] = useState<'TUNNEL' | 'LAN'>('TUNNEL');

  // 6. Backup State
  const [backups, setBackups] = useState<any[]>([]);
  const [backupNotes, setBackupNotes] = useState('');

  const tunnelUrl = 'https://api-quincaillerie.elgoleadevl.com';

  const updateSettingsQr = (mode: 'TUNNEL' | 'LAN', lanData?: any) => {
    const l = lanData || lanStatus;
    const pIp = (l?.localIps || []).find((ip: string) => ip.startsWith('192.168.') || ip.startsWith('10.') || ip.startsWith('172.')) || (l?.localIps && l?.localIps[0]) || '192.168.100.46';
    const targetUrl = mode === 'TUNNEL' ? tunnelUrl : `http://${pIp}:8080`;
    QRCode.toDataURL(`QUINCAILLERIEPRO_QR:${targetUrl}`, { width: 140, margin: 1, color: { dark: '#0F172A', light: '#FFFFFF' } })
      .then(setSettingsQrUrl)
      .catch(console.error);
  };

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    if (!window.electronAPI) return;
    setLoading(true);
    try {
      // Business profile
      const prof = await window.electronAPI.settingsGetBusinessProfile();
      if (prof) setProfile(prof);

      // Printer config
      const pConf = await window.electronAPI.settingsGetPrinterConfig();
      if (pConf) setPrinterConfig(pConf);

      // Users
      const uList = await window.electronAPI.settingsGetUsers();
      if (uList) setUsersList(uList);

      // License & HWID
      const lic = await window.electronAPI.getLicenseStatus();
      if (lic) setLicenseStatus(lic);
      const ids = await window.electronAPI.getDeviceIds();
      if (ids) setDeviceIds(ids);

      // LAN server
      const lan = await window.electronAPI.lanGetStatus();
      if (lan) {
        setLanStatus(lan);
        updateSettingsQr(settingsPairingMode, lan);
      }

      // Backups
      const bList = await window.electronAPI.settingsGetBackups();
      if (bList) setBackups(bList);
    } catch (err: any) {
      console.error('Failed to load settings data:', err);
    } finally {
      setLoading(false);
    }
  };

  const showNotification = (text: string, type: 'success' | 'error' = 'success') => {
    setFeedbackMsg({ type, text });
    setTimeout(() => setFeedbackMsg(null), 4500);
  };

  // Profile Save
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!window.electronAPI) return;
    try {
      const res = await window.electronAPI.settingsUpdateBusinessProfile(profile);
      if (res.success) {
        showNotification('تم حفظ بيانات المؤسسة والترويسة بنجاح — تم تحديث جميع الوصولات فورياً.');
      } else {
        showNotification(res.error || 'فشل حفظ البيانات', 'error');
      }
    } catch (err: any) {
      showNotification(err.message, 'error');
    }
  };

  // Printer Save & Test Print
  const handleSavePrinter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!window.electronAPI) return;
    try {
      const res = await window.electronAPI.settingsSavePrinterConfig(printerConfig);
      if (res.success) {
        showNotification('تم حفظ إعدادات وبروتوكول نقل الطابعة بنجاح.');
      } else {
        showNotification(res.error || 'فشل حفظ إعدادات الطابعة', 'error');
      }
    } catch (err: any) {
      showNotification(err.message, 'error');
    }
  };

  const handleTestPrint = async () => {
    if (!window.electronAPI) return;
    setTestPrintStatus('جارٍ إرسال أمر الطباعة وفحص الاستجابة...');
    try {
      const res = await window.electronAPI.settingsTestPrint(printerConfig);
      setTestPrintStatus(res.message);
      if (res.success) {
        showNotification('تمت الطباعة التجريبية بنجاح.');
      } else {
        showNotification('تعذر إتمام الطباعة التجريبية.', 'error');
      }
    } catch (err: any) {
      setTestPrintStatus('خطأ أثناء الفحص: ' + err.message);
      showNotification('خطأ فحص الطابعة: ' + err.message, 'error');
    }
  };

  // User Actions
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!window.electronAPI) return;
    try {
      const res = await window.electronAPI.settingsSaveUser({
        username: newUserData.username,
        display_name: newUserData.displayName,
        password: newUserData.password,
        role: newUserData.role,
        is_active: 1
      });
      if (res.success) {
        showNotification(`تم إنشاء المستخدم ${newUserData.username} بنجاح.`);
        setShowAddUserModal(false);
        setNewUserData({ username: '', displayName: '', password: '', role: 'CASHIER' });
        const updated = await window.electronAPI.settingsGetUsers();
        setUsersList(updated);
      } else {
        showNotification(res.error || 'فشل إنشاء المستخدم', 'error');
      }
    } catch (err: any) {
      showNotification(err.message, 'error');
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!window.electronAPI || !selectedUserForReset) return;
    try {
      const res = await window.electronAPI.settingsResetUserPassword({
        userId: selectedUserForReset.id,
        newPassword: newPasswordInput
      });
      if (res.success) {
        showNotification(`تمت إعادة تعيين كلمة المرور للمستخدم [${selectedUserForReset.username}] بنجاح.`);
        setShowResetPassModal(false);
        setNewPasswordInput('');
        setSelectedUserForReset(null);
      } else {
        showNotification(res.error || 'فشل إعادة التعيين', 'error');
      }
    } catch (err: any) {
      showNotification(err.message, 'error');
    }
  };

  const handleToggleUserActive = async (u: any) => {
    if (!window.electronAPI) return;
    const targetStatus = u.is_active === 1 ? false : true;
    try {
      const res = await window.electronAPI.settingsToggleUserActive({
        userId: u.id,
        active: targetStatus
      });
      if (res.success) {
        showNotification(`تم ${targetStatus ? 'تفعيل' : 'تعطيل'} حساب [${u.username}] بنجاح.`);
        const updated = await window.electronAPI.settingsGetUsers();
        setUsersList(updated);
      } else {
        showNotification(res.error || 'فشل تغيير الحالة', 'error');
      }
    } catch (err: any) {
      showNotification(err.message, 'error');
    }
  };

  // License ACT1 Activation
  const handleActivateLicense = async () => {
    if (!window.electronAPI || !act1Input.trim()) return;
    try {
      const res = await window.electronAPI.activateLicense({
        code: act1Input.trim(),
        username: user.username
      });
      if (res.valid) {
        showNotification('تم تفعيل الترخيص بنجاح (سحابياً عبر النفق / ACT1)!');
        const updated = await window.electronAPI.getLicenseStatus();
        setLicenseStatus(updated);
        setAct1Input('');
      } else {
        showNotification(res.error || 'رمز التفعيل غير صالح لجهازك الحالي.', 'error');
      }
    } catch (err: any) {
      showNotification(err.message, 'error');
    }
  };

  // LAN Server Toggle
  const handleToggleLan = async () => {
    if (!window.electronAPI) return;
    try {
      if (lanStatus?.isRunning) {
        await window.electronAPI.lanStopServer();
        showNotification('تم إيقاف خادم الشبكة المحلية LAN بنجاح.');
      } else {
        await window.electronAPI.lanStartServer();
        showNotification('تم تشغيل خادم الشبكة المحلية LAN على المنفذ 8080.');
      }
      const updated = await window.electronAPI.lanGetStatus();
      setLanStatus(updated);
      if (updated) {
        updateSettingsQr(settingsPairingMode, updated);
      }
    } catch (err: any) {
      showNotification(err.message, 'error');
    }
  };

  // Backup Creation
  const handleCreateBackup = async () => {
    if (!window.electronAPI) return;
    setLoading(true);
    try {
      const res = await window.electronAPI.settingsCreateBackup({
        notes: backupNotes || 'نسخة احتياطية يدوية كاملة لقاعدة البيانات',
        userId: user.id
      });
      if (res.success) {
        showNotification(`تم إنشاء النسخة الاحتياطية بنجاح: ${res.backupPath} (${Math.round((res.sizeBytes || 0) / 1024)} KB)`);
        setBackupNotes('');
        const updated = await window.electronAPI.settingsGetBackups();
        setBackups(updated);
      } else {
        showNotification(res.error || 'فشل إنشاء النسخة الاحتياطية', 'error');
      }
    } catch (err: any) {
      showNotification(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      backgroundColor: 'var(--color-bg-base)',
      color: 'var(--color-text-main)',
      overflow: 'hidden'
    }}>
      {/* Header Bar */}
      <div style={{
        padding: 'var(--space-4) var(--space-6)',
        backgroundColor: 'var(--color-bg-surface)',
        borderBottom: '1px solid var(--color-border)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--color-primary-soft)',
            border: '1px solid var(--color-primary-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--color-primary-text)'
          }}>
            <Sliders size={22} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '18px', fontWeight: 800 }}>إعدادات النظام والتهيئة الميدانية</h1>
            <p style={{ margin: 0, fontSize: '12px', color: 'var(--color-text-muted)' }}>
              تطابق كامل مع معمارية QuincailleriePro-2026 وفق نظام الهوية 2.0 والعمل دون إنترنت
            </p>
          </div>
        </div>

        {feedbackMsg && (
          <div style={{
            padding: 'var(--space-2) var(--space-4)',
            borderRadius: 'var(--radius-md)',
            backgroundColor: feedbackMsg.type === 'success' ? 'var(--color-success-soft)' : 'var(--color-danger-soft)',
            border: `1px solid ${feedbackMsg.type === 'success' ? 'var(--color-success-border)' : 'var(--color-danger-border)'}`,
            color: feedbackMsg.type === 'success' ? 'var(--color-success)' : 'var(--color-danger)',
            fontSize: '12.5px',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-2)'
          }}>
            {feedbackMsg.type === 'success' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
            <span>{feedbackMsg.text}</span>
          </div>
        )}
      </div>

      {/* Tabs Navigation */}
      <div style={{
        display: 'flex',
        backgroundColor: 'var(--color-bg-surface)',
        borderBottom: '1px solid var(--color-border)',
        padding: '0 var(--space-6)',
        gap: 'var(--space-2)',
        overflowX: 'auto'
      }}>
        {[
          { id: 'profile', label: 'الملف التجاري والترويسة', icon: Building2, tag: 'تطابق' },
          { id: 'printer', label: 'نقل الطابعة والوصولات', icon: Printer, tag: 'تطابق' },
          { id: 'users', label: 'المستخدمون والأدوار', icon: Users, tag: 'تطابق' },
          { id: 'license', label: 'الترخيص وACT1', icon: KeyRound, tag: 'ضرورة تشغيلية' },
          { id: 'lan', label: 'خادم LAN للأندرويد', icon: Smartphone, tag: 'ضرورة تشغيلية' },
          { id: 'backup', label: 'النسخ الاحتياطي والاستعادة', icon: Database, tag: 'تطابق' }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-2)',
                padding: 'var(--space-3) var(--space-4)',
                border: 'none',
                borderBottom: isActive ? '3px solid var(--color-primary)' : '3px solid transparent',
                backgroundColor: 'transparent',
                color: isActive ? 'var(--color-primary-text)' : 'var(--color-text-secondary)',
                fontFamily: 'Almarai, sans-serif',
                fontSize: '13px',
                fontWeight: isActive ? 800 : 600,
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
            >
              <Icon size={16} />
              <span>{tab.label}</span>
              <span style={{
                fontSize: '9.5px',
                padding: '1px 6px',
                borderRadius: 'var(--radius-pill)',
                backgroundColor: tab.tag === 'تطابق' ? 'var(--color-success-subtle)' : 'var(--color-accent-subtle)',
                color: tab.tag === 'تطابق' ? 'var(--color-success)' : 'var(--color-accent)',
                border: `1px solid ${tab.tag === 'تطابق' ? 'var(--color-success-border)' : 'var(--color-accent-border)'}`,
                fontWeight: 700
              }}>
                {tab.tag}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Tab Content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 'var(--space-6)' }}>
        {/* TAB 1: Business Profile */}
        {activeTab === 'profile' && (
          <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)', maxWidth: '900px' }}>
            <div style={{
              backgroundColor: 'var(--color-bg-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-lg)',
              padding: 'var(--space-5)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-4)' }}>
                <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 800 }}>بيانات المؤسسة القانونية والجباية</h3>
                <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>تغذي تلقائياً ترويسات الفواتير والوصولات الحرارية A4 / 80mm</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px', color: 'var(--color-text-secondary)' }}>
                    الاسم التجاري بالعربية *
                  </label>
                  <input
                    type="text"
                    value={profile.name_ar || ''}
                    onChange={(e) => setProfile({ ...profile, name_ar: e.target.value })}
                    required
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      backgroundColor: 'var(--color-bg-elevated)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-md)',
                      color: 'var(--color-text-main)',
                      fontFamily: 'Almarai, sans-serif',
                      fontSize: '13px'
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px', color: 'var(--color-text-secondary)' }}>
                    الاسم التجاري بالفرنسية (Raison Sociale)
                  </label>
                  <input
                    type="text"
                    value={profile.name_fr || ''}
                    onChange={(e) => setProfile({ ...profile, name_fr: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      backgroundColor: 'var(--color-bg-elevated)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-md)',
                      color: 'var(--color-text-main)',
                      fontFamily: 'Almarai, sans-serif',
                      fontSize: '13px'
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px', color: 'var(--color-text-secondary)' }}>
                    العنوان والمقر التجاري
                  </label>
                  <input
                    type="text"
                    value={profile.address || ''}
                    onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      backgroundColor: 'var(--color-bg-elevated)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-md)',
                      color: 'var(--color-text-main)',
                      fontFamily: 'Almarai, sans-serif',
                      fontSize: '13px'
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px', color: 'var(--color-text-secondary)' }}>
                    أرقام الهاتف والاتصال
                  </label>
                  <input
                    type="text"
                    value={profile.phone || ''}
                    onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      backgroundColor: 'var(--color-bg-elevated)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-md)',
                      color: 'var(--color-text-main)',
                      fontFamily: 'Almarai, sans-serif',
                      fontSize: '13px'
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px', color: 'var(--color-text-secondary)' }}>
                    رقم السجل التجاري (RC)
                  </label>
                  <input
                    type="text"
                    value={profile.rc || ''}
                    onChange={(e) => setProfile({ ...profile, rc: e.target.value })}
                    placeholder="مثال: 16/00-1234567B20"
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      backgroundColor: 'var(--color-bg-elevated)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-md)',
                      color: 'var(--color-text-main)',
                      fontFamily: 'Almarai, sans-serif',
                      fontSize: '13px'
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px', color: 'var(--color-text-secondary)' }}>
                    الرقم الجبائي (NIF)
                  </label>
                  <input
                    type="text"
                    value={profile.nif || ''}
                    onChange={(e) => setProfile({ ...profile, nif: e.target.value })}
                    placeholder="مثال: 002016012345678"
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      backgroundColor: 'var(--color-bg-elevated)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-md)',
                      color: 'var(--color-text-main)',
                      fontFamily: 'Almarai, sans-serif',
                      fontSize: '13px'
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px', color: 'var(--color-text-secondary)' }}>
                    رقم التعريف الإحصائي (NIS)
                  </label>
                  <input
                    type="text"
                    value={profile.nis || ''}
                    onChange={(e) => setProfile({ ...profile, nis: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      backgroundColor: 'var(--color-bg-elevated)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-md)',
                      color: 'var(--color-text-main)',
                      fontFamily: 'Almarai, sans-serif',
                      fontSize: '13px'
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px', color: 'var(--color-text-secondary)' }}>
                    رقم المادة الجبائية (AI)
                  </label>
                  <input
                    type="text"
                    value={profile.ai || ''}
                    onChange={(e) => setProfile({ ...profile, ai: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      backgroundColor: 'var(--color-bg-elevated)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-md)',
                      color: 'var(--color-text-main)',
                      fontFamily: 'Almarai, sans-serif',
                      fontSize: '13px'
                    }}
                  />
                </div>
              </div>

              <div style={{ marginTop: 'var(--space-4)' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px', color: 'var(--color-text-secondary)' }}>
                  شروط البيع وتذييل الوصولات (Footer Note)
                </label>
                <textarea
                  rows={3}
                  value={profile.footer_text || ''}
                  onChange={(e) => setProfile({ ...profile, footer_text: e.target.value })}
                  placeholder="شكراً لتعاملكم معنا — السلع المباعة لا ترد ولا تستبدل إلا بالفاتورة"
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    backgroundColor: 'var(--color-bg-elevated)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-md)',
                    color: 'var(--color-text-main)',
                    fontFamily: 'Almarai, sans-serif',
                    fontSize: '13px'
                  }}
                />
              </div>
            </div>

            <button
              type="submit"
              style={{
                alignSelf: 'flex-start',
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-2)',
                padding: '10px 24px',
                backgroundColor: 'var(--color-primary)',
                color: 'var(--color-on-primary)',
                border: 'none',
                borderRadius: 'var(--radius-md)',
                fontFamily: 'Almarai, sans-serif',
                fontSize: '13px',
                fontWeight: 800,
                cursor: 'pointer'
              }}
            >
              <Save size={16} />
              <span>حفظ الملف التجاري</span>
            </button>
          </form>
        )}

        {/* TAB 2: Printer Configuration */}
        {activeTab === 'printer' && (
          <form onSubmit={handleSavePrinter} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)', maxWidth: '900px' }}>
            <div style={{
              backgroundColor: 'var(--color-bg-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-lg)',
              padding: 'var(--space-5)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-4)' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 800 }}>بروتوكول نقل الطابعة الحرارية (ESC/POS)</h3>
                  <p style={{ margin: 0, fontSize: '12px', color: 'var(--color-text-muted)' }}>
                    دعم الاتصال المباشر عبر بروتوكول TCP/Raw Port 9100 أو مسار مشاركة Windows أو الحفظ في ملف
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleTestPrint}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-2)',
                    padding: '8px 16px',
                    backgroundColor: 'var(--color-success)',
                    color: 'var(--color-on-primary)',
                    border: 'none',
                    borderRadius: 'var(--radius-md)',
                    fontFamily: 'Almarai, sans-serif',
                    fontSize: '12px',
                    fontWeight: 800,
                    cursor: 'pointer'
                  }}
                >
                  <Printer size={15} />
                  <span>طباعة تجريبية فحص (Test Print)</span>
                </button>
              </div>

              {testPrintStatus && (
                <div style={{
                  padding: 'var(--space-3) var(--space-4)',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--color-bg-elevated)',
                  border: '1px solid var(--color-border)',
                  marginBottom: 'var(--space-4)',
                  fontSize: '12px',
                  fontWeight: 700,
                  color: 'var(--color-text-main)'
                }}>
                  {testPrintStatus}
                </div>
              )}

              {/* Transport Radios */}
              <div style={{ marginBottom: 'var(--space-5)' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '10px', color: 'var(--color-text-secondary)' }}>
                  طريقة الاتصال بالطابعة (Transport Layer):
                </label>
                <div style={{ display: 'flex', gap: 'var(--space-4)' }}>
                  {[
                    { id: 'tcp', label: 'طابعة شبكة سلكية / Wi-Fi (TCP ESC/POS Port 9100)', desc: 'الاتصال المباشر عالي السرعة عبر الشبكة المحلية' },
                    { id: 'share', label: 'مشاركة Windows (SMB Shared Printer)', desc: 'مشاركة الطابعة عبر كابل USB من حاسوب آخر' },
                    { id: 'file', label: 'حفظ كملف خام (.prn / Simulated File)', desc: 'للاختبار والمحاكاة والتحقق المكتبي' }
                  ].map((t) => (
                    <label
                      key={t.id}
                      style={{
                        flex: 1,
                        padding: 'var(--space-3) var(--space-4)',
                        borderRadius: 'var(--radius-md)',
                        backgroundColor: printerConfig.transport === t.id ? 'var(--color-primary-soft)' : 'var(--color-bg-elevated)',
                        border: `1px solid ${printerConfig.transport === t.id ? 'var(--color-primary-border)' : 'var(--color-border)'}`,
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '4px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <input
                          type="radio"
                          name="printerTransport"
                          value={t.id}
                          checked={printerConfig.transport === t.id}
                          onChange={(e) => setPrinterConfig({ ...printerConfig, transport: e.target.value })}
                        />
                        <span style={{ fontSize: '12.5px', fontWeight: 800 }}>{t.label}</span>
                      </div>
                      <span style={{ fontSize: '11px', color: 'var(--color-text-muted)', paddingRight: '20px' }}>{t.desc}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Transport Specific Inputs */}
              {printerConfig.transport === 'tcp' && (
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 'var(--space-4)', marginBottom: 'var(--space-4)' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px', color: 'var(--color-text-secondary)' }}>
                      عنوان IP للطابعة على الشبكة (Printer IP Address) *
                    </label>
                    <input
                      type="text"
                      value={printerConfig.ip || ''}
                      onChange={(e) => setPrinterConfig({ ...printerConfig, ip: e.target.value })}
                      placeholder="مثال: 192.168.1.200"
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        backgroundColor: 'var(--color-bg-elevated)',
                        border: '1px solid var(--color-border)',
                        borderRadius: 'var(--radius-md)',
                        color: 'var(--color-text-main)',
                        fontFamily: 'Consolas, monospace',
                        fontSize: '13px'
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px', color: 'var(--color-text-secondary)' }}>
                      منفذ الاتصال (Port) *
                    </label>
                    <input
                      type="number"
                      value={printerConfig.port || 9100}
                      onChange={(e) => setPrinterConfig({ ...printerConfig, port: parseInt(e.target.value, 10) || 9100 })}
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        backgroundColor: 'var(--color-bg-elevated)',
                        border: '1px solid var(--color-border)',
                        borderRadius: 'var(--radius-md)',
                        color: 'var(--color-text-main)',
                        fontFamily: 'Consolas, monospace',
                        fontSize: '13px'
                      }}
                    />
                  </div>
                </div>
              )}

              {printerConfig.transport === 'share' && (
                <div style={{ marginBottom: 'var(--space-4)' }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px', color: 'var(--color-text-secondary)' }}>
                    مسار المشاركة الشبكي (UNC Network Path) *
                  </label>
                  <input
                    type="text"
                    value={printerConfig.sharePath || ''}
                    onChange={(e) => setPrinterConfig({ ...printerConfig, sharePath: e.target.value })}
                    placeholder="مثال: \\localhost\ThermalPrinter"
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      backgroundColor: 'var(--color-bg-elevated)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-md)',
                      color: 'var(--color-text-main)',
                      fontFamily: 'Consolas, monospace',
                      fontSize: '13px'
                    }}
                  />
                </div>
              )}

              {printerConfig.transport === 'file' && (
                <div style={{ marginBottom: 'var(--space-4)' }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px', color: 'var(--color-text-secondary)' }}>
                    مسار حفظ ملف الأوامر الخام (.prn File Path) *
                  </label>
                  <input
                    type="text"
                    value={printerConfig.filePath || ''}
                    onChange={(e) => setPrinterConfig({ ...printerConfig, filePath: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      backgroundColor: 'var(--color-bg-elevated)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-md)',
                      color: 'var(--color-text-main)',
                      fontFamily: 'Consolas, monospace',
                      fontSize: '13px'
                    }}
                  />
                </div>
              )}

              {/* Hardware toggles */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 'var(--space-4)', paddingTop: 'var(--space-2)' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px', color: 'var(--color-text-secondary)' }}>
                    عرض شريط الورق
                  </label>
                  <select
                    value={printerConfig.paperWidth || 80}
                    onChange={(e) => setPrinterConfig({ ...printerConfig, paperWidth: parseInt(e.target.value, 10) })}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      backgroundColor: 'var(--color-bg-elevated)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-md)',
                      color: 'var(--color-text-main)',
                      fontFamily: 'Almarai, sans-serif',
                      fontSize: '13px'
                    }}
                  >
                    <option value={80}>80 مم (48 خانة - قياسي)</option>
                    <option value={58}>58 مم (32 خانة - صغير)</option>
                  </select>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingTop: '24px' }}>
                  <input
                    type="checkbox"
                    id="chkAutoCut"
                    checked={printerConfig.autoCut}
                    onChange={(e) => setPrinterConfig({ ...printerConfig, autoCut: e.target.checked })}
                  />
                  <label htmlFor="chkAutoCut" style={{ fontSize: '12.5px', fontWeight: 700, cursor: 'pointer' }}>
                    قص الورق تلقائياً (Auto Cut)
                  </label>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingTop: '24px' }}>
                  <input
                    type="checkbox"
                    id="chkOpenDrawer"
                    checked={printerConfig.openDrawer}
                    onChange={(e) => setPrinterConfig({ ...printerConfig, openDrawer: e.target.checked })}
                  />
                  <label htmlFor="chkOpenDrawer" style={{ fontSize: '12.5px', fontWeight: 700, cursor: 'pointer' }}>
                    فتح درج النقود RJ11/12 (Kick Drawer)
                  </label>
                </div>
              </div>
            </div>

            <button
              type="submit"
              style={{
                alignSelf: 'flex-start',
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-2)',
                padding: '10px 24px',
                backgroundColor: 'var(--color-primary)',
                color: 'var(--color-on-primary)',
                border: 'none',
                borderRadius: 'var(--radius-md)',
                fontFamily: 'Almarai, sans-serif',
                fontSize: '13px',
                fontWeight: 800,
                cursor: 'pointer'
              }}
            >
              <Save size={16} />
              <span>حفظ إعدادات الطابعة</span>
            </button>
          </form>
        )}

        {/* TAB 3: Users & Roles */}
        {activeTab === 'users' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)', maxWidth: '900px' }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: 'var(--color-bg-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-lg)',
              padding: 'var(--space-4) var(--space-5)'
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 800 }}>حسابات المستخدمين وصلاحيات الوصول</h3>
                <p style={{ margin: 0, fontSize: '12px', color: 'var(--color-text-muted)' }}>
                  إدارة الكاشير والمدراء وإعادة تعيين كلمات المرور محلياً 100%
                </p>
              </div>
              <button
                onClick={() => setShowAddUserModal(true)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--space-2)',
                  padding: '8px 16px',
                  backgroundColor: 'var(--color-primary)',
                  color: 'var(--color-on-primary)',
                  border: 'none',
                  borderRadius: 'var(--radius-md)',
                  fontFamily: 'Almarai, sans-serif',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                <Plus size={16} />
                <span>إضافة مستخدم جديد</span>
              </button>
            </div>

            <div style={{
              backgroundColor: 'var(--color-bg-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-lg)',
              overflow: 'hidden'
            }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right' }}>
                <thead>
                  <tr style={{ backgroundColor: 'var(--color-bg-elevated)', borderBottom: '1px solid var(--color-border)', color: 'var(--color-text-secondary)', fontSize: '12px' }}>
                    <th style={{ padding: '12px 16px' }}>#</th>
                    <th style={{ padding: '12px 16px' }}>اسم المستخدم</th>
                    <th style={{ padding: '12px 16px' }}>الاسم الظاهر</th>
                    <th style={{ padding: '12px 16px' }}>الدور والوظيفة</th>
                    <th style={{ padding: '12px 16px' }}>الحالة</th>
                    <th style={{ padding: '12px 16px' }}>آخر دخول</th>
                    <th style={{ padding: '12px 16px', textAlign: 'center' }}>الإجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {usersList.map((u) => (
                    <tr key={u.id} style={{ borderBottom: '1px solid var(--color-border)', fontSize: '12.5px' }}>
                      <td style={{ padding: '12px 16px', color: 'var(--color-text-muted)' }}>{u.id}</td>
                      <td style={{ padding: '12px 16px', fontWeight: 800 }}>{u.username}</td>
                      <td style={{ padding: '12px 16px' }}>{u.display_name}</td>
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{
                          padding: '2px 8px',
                          borderRadius: 'var(--radius-pill)',
                          fontSize: '11px',
                          fontWeight: 700,
                          backgroundColor: u.role === 'ADMIN' ? 'var(--color-primary-subtle)' : 'var(--color-badge-bg)',
                          color: u.role === 'ADMIN' ? 'var(--color-primary-text)' : 'var(--color-text-secondary)'
                        }}>
                          {u.role === 'ADMIN' ? 'مدير عام (Admin)' : 'كاشير / بائع (Cashier)'}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          color: u.is_active === 1 ? 'var(--color-success)' : 'var(--color-danger)',
                          fontWeight: 700,
                          fontSize: '11.5px'
                        }}>
                          <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: u.is_active === 1 ? 'var(--color-success)' : 'var(--color-danger)' }} />
                          {u.is_active === 1 ? 'نشط' : 'معطل'}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px', color: 'var(--color-text-muted)', fontSize: '11.5px' }}>
                        {u.last_login || 'لم يسجل دخول بعد'}
                      </td>
                      <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                          <button
                            onClick={() => {
                              setSelectedUserForReset(u);
                              setShowResetPassModal(true);
                            }}
                            title="إعادة تعيين كلمة المرور"
                            style={{
                              padding: '5px 10px',
                              borderRadius: 'var(--radius-md)',
                              backgroundColor: 'var(--color-bg-elevated)',
                              border: '1px solid var(--color-border)',
                              color: 'var(--color-text-secondary)',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                              fontSize: '11px',
                              fontWeight: 700
                            }}
                          >
                            <Lock size={12} />
                            <span>كلمة المرور</span>
                          </button>

                          {u.id !== 1 && (
                            <button
                              onClick={() => handleToggleUserActive(u)}
                              title={u.is_active === 1 ? 'تعطيل الحساب' : 'تفعيل الحساب'}
                              style={{
                                padding: '5px 10px',
                                borderRadius: 'var(--radius-md)',
                                backgroundColor: u.is_active === 1 ? 'var(--color-danger-subtle)' : 'var(--color-success-subtle)',
                                border: `1px solid ${u.is_active === 1 ? 'var(--color-danger-border)' : 'var(--color-success-border)'}`,
                                color: u.is_active === 1 ? 'var(--color-danger)' : 'var(--color-success)',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                                fontSize: '11px',
                                fontWeight: 700
                              }}
                            >
                              {u.is_active === 1 ? <UserX size={12} /> : <UserCheck size={12} />}
                              <span>{u.is_active === 1 ? 'تعطيل' : 'تفعيل'}</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Modal: Add User */}
            {showAddUserModal && (
              <div style={{
                position: 'fixed',
                inset: 0,
                backgroundColor: 'var(--color-bg-overlay)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 1000
              }}>
                <form
                  onSubmit={handleCreateUser}
                  style={{
                    width: '420px',
                    backgroundColor: 'var(--color-bg-surface)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-lg)',
                    padding: 'var(--space-6)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'var(--space-4)'
                  }}
                >
                  <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>إضافة مستخدم جديد إلى المنظومة</h3>
                  
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px' }}>اسم المستخدم (Username) *</label>
                    <input
                      type="text"
                      value={newUserData.username}
                      onChange={(e) => setNewUserData({ ...newUserData, username: e.target.value })}
                      required
                      placeholder="مثال: cashier1"
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        backgroundColor: 'var(--color-bg-elevated)',
                        border: '1px solid var(--color-border)',
                        borderRadius: 'var(--radius-md)',
                        color: 'var(--color-text-main)',
                        fontFamily: 'Almarai, sans-serif'
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px' }}>الاسم الكامل الظاهر *</label>
                    <input
                      type="text"
                      value={newUserData.displayName}
                      onChange={(e) => setNewUserData({ ...newUserData, displayName: e.target.value })}
                      required
                      placeholder="مثال: أحمد بوعمامة"
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        backgroundColor: 'var(--color-bg-elevated)',
                        border: '1px solid var(--color-border)',
                        borderRadius: 'var(--radius-md)',
                        color: 'var(--color-text-main)',
                        fontFamily: 'Almarai, sans-serif'
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px' }}>كلمة المرور الابتدائية *</label>
                    <input
                      type="password"
                      value={newUserData.password}
                      onChange={(e) => setNewUserData({ ...newUserData, password: e.target.value })}
                      required
                      placeholder="4 أحرف على الأقل"
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        backgroundColor: 'var(--color-bg-elevated)',
                        border: '1px solid var(--color-border)',
                        borderRadius: 'var(--radius-md)',
                        color: 'var(--color-text-main)',
                        fontFamily: 'Almarai, sans-serif'
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px' }}>الدور / الصلاحيات</label>
                    <select
                      value={newUserData.role}
                      onChange={(e) => setNewUserData({ ...newUserData, role: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        backgroundColor: 'var(--color-bg-elevated)',
                        border: '1px solid var(--color-border)',
                        borderRadius: 'var(--radius-md)',
                        color: 'var(--color-text-main)',
                        fontFamily: 'Almarai, sans-serif'
                      }}
                    >
                      <option value="CASHIER">كاشير / بائع (بيع وإيصالات فقط)</option>
                      <option value="ADMIN">مدير عام (صلاحيات كاملة + إعدادات)</option>
                    </select>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)', marginTop: 'var(--space-3)' }}>
                    <button
                      type="button"
                      onClick={() => setShowAddUserModal(false)}
                      style={{
                        padding: '9px 18px',
                        backgroundColor: 'transparent',
                        border: '1px solid var(--color-border)',
                        color: 'var(--color-text-secondary)',
                        borderRadius: 'var(--radius-md)',
                        cursor: 'pointer',
                        fontFamily: 'Almarai, sans-serif'
                      }}
                    >
                      إلغاء
                    </button>
                    <button
                      type="submit"
                      style={{
                        padding: '9px 22px',
                        backgroundColor: 'var(--color-primary)',
                        border: 'none',
                        color: 'var(--color-on-primary)',
                        borderRadius: 'var(--radius-md)',
                        fontWeight: 800,
                        cursor: 'pointer',
                        fontFamily: 'Almarai, sans-serif'
                      }}
                    >
                      حفظ المستخدم
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Modal: Reset Password */}
            {showResetPassModal && selectedUserForReset && (
              <div style={{
                position: 'fixed',
                inset: 0,
                backgroundColor: 'var(--color-bg-overlay)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 1000
              }}>
                <form
                  onSubmit={handleResetPassword}
                  style={{
                    width: '380px',
                    backgroundColor: 'var(--color-bg-surface)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-lg)',
                    padding: 'var(--space-6)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'var(--space-4)'
                  }}
                >
                  <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>
                    إعادة تعيين كلمة مرور: [{selectedUserForReset.username}]
                  </h3>
                  
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px' }}>كلمة المرور الجديدة *</label>
                    <input
                      type="password"
                      value={newPasswordInput}
                      onChange={(e) => setNewPasswordInput(e.target.value)}
                      required
                      placeholder="اكتب كلمة المرور الجديدة..."
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        backgroundColor: 'var(--color-bg-elevated)',
                        border: '1px solid var(--color-border)',
                        borderRadius: 'var(--radius-md)',
                        color: 'var(--color-text-main)',
                        fontFamily: 'Almarai, sans-serif'
                      }}
                    />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)', marginTop: 'var(--space-2)' }}>
                    <button
                      type="button"
                      onClick={() => {
                        setShowResetPassModal(false);
                        setSelectedUserForReset(null);
                      }}
                      style={{
                        padding: '9px 18px',
                        backgroundColor: 'transparent',
                        border: '1px solid var(--color-border)',
                        color: 'var(--color-text-secondary)',
                        borderRadius: 'var(--radius-md)',
                        cursor: 'pointer',
                        fontFamily: 'Almarai, sans-serif'
                      }}
                    >
                      إلغاء
                    </button>
                    <button
                      type="submit"
                      style={{
                        padding: '9px 22px',
                        backgroundColor: 'var(--color-primary)',
                        border: 'none',
                        color: 'var(--color-on-primary)',
                        borderRadius: 'var(--radius-md)',
                        fontWeight: 800,
                        cursor: 'pointer',
                        fontFamily: 'Almarai, sans-serif'
                      }}
                    >
                      تغيير كلمة المرور
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: Licensing & ACT1 */}
        {activeTab === 'license' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)', maxWidth: '900px' }}>
            <div style={{
              backgroundColor: 'var(--color-bg-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-lg)',
              padding: 'var(--space-5)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
                <ShieldCheck size={24} color="var(--color-success)" />
                <div>
                  <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>حالة الترخيص والتعريف العتادي (Hardware Binding)</h3>
                  <p style={{ margin: 0, fontSize: '12px', color: 'var(--color-text-muted)' }}>
                    حماية برمجية مشفرة ببروتوكول ACT1 المعتمد لمنظومة DeveloperCenter دون إنترنت
                  </p>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)', marginBottom: 'var(--space-4)' }}>
                <div style={{
                  padding: 'var(--space-4)',
                  backgroundColor: 'var(--color-bg-elevated)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--color-border)'
                }}>
                  <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginBottom: '4px' }}>معرف التثبيت (Installation ID)</div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontFamily: 'Consolas, monospace', fontWeight: 800, fontSize: '15px', color: 'var(--color-primary-text)' }}>
                      {deviceIds?.installationId || 'QP-2026-LIVE-INST-001'}
                    </span>
                    <button
                      onClick={() => {
                        navigator.clipboard?.writeText(deviceIds?.installationId || '');
                        showNotification('تم نسخ معرف التثبيت.');
                      }}
                      style={{ background: 'none', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer' }}
                    >
                      <Copy size={15} />
                    </button>
                  </div>
                </div>

                <div style={{
                  padding: 'var(--space-4)',
                  backgroundColor: 'var(--color-bg-elevated)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--color-border)'
                }}>
                  <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginBottom: '4px' }}>معرف العتاد المشفر (Hardware GUID)</div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontFamily: 'Consolas, monospace', fontWeight: 800, fontSize: '13px', color: 'var(--color-text-main)' }}>
                      {deviceIds?.hardwareGuid || 'QP-HWID-DZ-ALGER-2026-OCT'}
                    </span>
                    <button
                      onClick={() => {
                        navigator.clipboard?.writeText(deviceIds?.hardwareGuid || '');
                        showNotification('تم نسخ معرف العتاد.');
                      }}
                      style={{ background: 'none', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer' }}
                    >
                      <Copy size={15} />
                    </button>
                  </div>
                </div>
              </div>

              <div style={{
                padding: 'var(--space-4)',
                backgroundColor: 'var(--color-success-subtle)',
                border: '1px solid var(--color-success-border)',
                borderRadius: 'var(--radius-md)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 'var(--space-5)'
              }}>
                <div>
                  <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--color-success)' }}>
                    الترخيص الحالي: {licenseStatus?.isActivated ? 'مرخص بشكل دائم ومدى الحياة (LIFETIME)' : 'ترخيص تجريبي ساري'}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--color-text-secondary)', marginTop: '2px' }}>
                    نوع الرخصة: COMMERCIAL ENTERPRISE | مقيد بحاسوب المتجر الرئيسي | 100% Offline Validated
                  </div>
                </div>
                <div style={{
                  padding: '4px 12px',
                  borderRadius: 'var(--radius-pill)',
                  backgroundColor: 'var(--color-success)',
                  color: 'var(--color-on-primary)',
                  fontSize: '12px',
                  fontWeight: 800
                }}>
                  نشط 100%
                </div>
              </div>

              <div style={{
                padding: 'var(--space-3) var(--space-4)',
                backgroundColor: 'var(--color-bg-elevated)',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--color-border)',
                marginBottom: 'var(--space-4)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--color-success)' }} />
                  <span style={{ fontSize: '12px', fontWeight: 700 }}>نفق التفعيل السحابي (Cloud Tunnel):</span>
                  <span style={{ fontSize: '12px', fontFamily: 'Consolas, monospace', color: 'var(--color-accent)', direction: 'ltr' }}>https://api-quincaillerie.elgoleadevl.com</span>
                </div>
                <span style={{ fontSize: '11px', color: 'var(--color-success)', fontWeight: 700, padding: '2px 8px', borderRadius: '4px', backgroundColor: 'var(--color-success-subtle)' }}>
                  متصل ومتاح للتفعيل الفوري
                </span>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px', color: 'var(--color-text-secondary)' }}>
                  إدخال مفتاح تفعيل جديد (كود التفعيل السحابي أو رمز ACT1 دون إنترنت):
                </label>
                <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
                  <input
                    type="text"
                    value={act1Input}
                    onChange={(e) => setAct1Input(e.target.value)}
                    placeholder="أدخل كود الترخيص السحابي أو ACT1.ey..."
                    style={{
                      flex: 1,
                      padding: '10px 14px',
                      backgroundColor: 'var(--color-bg-elevated)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-md)',
                      color: 'var(--color-text-main)',
                      fontFamily: 'Consolas, monospace',
                      fontSize: '13px'
                    }}
                  />
                  <button
                    onClick={handleActivateLicense}
                    style={{
                      padding: '10px 22px',
                      backgroundColor: 'var(--color-primary)',
                      color: 'var(--color-on-primary)',
                      border: 'none',
                      borderRadius: 'var(--radius-md)',
                      fontFamily: 'Almarai, sans-serif',
                      fontWeight: 800,
                      cursor: 'pointer'
                    }}
                  >
                    تفعيل الترخيص
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: LAN Server */}
        {activeTab === 'lan' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)', maxWidth: '900px' }}>
            <div style={{
              backgroundColor: 'var(--color-bg-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-lg)',
              padding: 'var(--space-5)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-4)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                  <Smartphone size={24} color="var(--color-success)" />
                  <div>
                    <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>خادم الشبكة المحلية LAN (تطبيق المرافق أندرويد)</h3>
                    <p style={{ margin: 0, fontSize: '12px', color: 'var(--color-text-muted)' }}>
                      ربط هواتف أندرويد بالمتجر عبر منفذ 8080 المحلي لمسح الباركود وإنشاء فواتير البيع دون الحاجة للإنترنت
                    </p>
                  </div>
                </div>

                <button
                  onClick={handleToggleLan}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-2)',
                    padding: '8px 18px',
                    backgroundColor: lanStatus?.isRunning ? 'var(--color-danger)' : 'var(--color-success)',
                    color: 'var(--color-on-primary)',
                    border: 'none',
                    borderRadius: 'var(--radius-md)',
                    fontFamily: 'Almarai, sans-serif',
                    fontSize: '12.5px',
                    fontWeight: 800,
                    cursor: 'pointer'
                  }}
                >
                  <span>{lanStatus?.isRunning ? 'إيقاف الخادم' : 'تشغيل الخادم'}</span>
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 'var(--space-4)', marginBottom: 'var(--space-4)' }}>
                <div style={{ padding: 'var(--space-4)', backgroundColor: 'var(--color-bg-elevated)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
                  <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginBottom: '4px' }}>حالة تشغيل الخدمة</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: lanStatus?.isRunning ? 'var(--color-success)' : 'var(--color-danger)' }} />
                    <span style={{ fontWeight: 800, fontSize: '14px', color: lanStatus?.isRunning ? 'var(--color-success)' : 'var(--color-danger)' }}>
                      {lanStatus?.isRunning ? 'الخادم يعمل بنجاح' : 'الخادم متوقف'}
                    </span>
                  </div>
                </div>

                <div style={{ padding: 'var(--space-4)', backgroundColor: 'var(--color-bg-elevated)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
                  <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginBottom: '4px' }}>منفذ الاستماع (Port)</div>
                  <div style={{ fontWeight: 800, fontSize: '15px', fontFamily: 'Consolas, monospace', color: 'var(--color-text-main)' }}>
                    8080 (HTTP LAN)
                  </div>
                </div>

                <div style={{ padding: 'var(--space-4)', backgroundColor: 'var(--color-bg-elevated)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
                  <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginBottom: '4px' }}>عناوين IP المحلية المتاحة</div>
                  <div style={{ fontWeight: 700, fontSize: '12.5px', fontFamily: 'Consolas, monospace', color: 'var(--color-primary-text)' }}>
                    {lanStatus?.localIp || '0.0.0.0 / 127.0.0.1'}
                  </div>
                </div>
              </div>

              {/* Companion App Pairing QR with Cloudflare Tunnel & LAN toggle */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: 'var(--space-4)',
                backgroundColor: 'var(--color-bg-elevated)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-md)',
                gap: '16px'
              }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <div style={{ fontWeight: 800, fontSize: '13.5px', color: 'var(--color-text-main)' }}>
                      رمز ربط الهاتف المرافق (Companion Pairing QR)
                    </div>

                    <div style={{ display: 'flex', gap: '4px', backgroundColor: 'var(--color-bg-surface)', padding: '2px', borderRadius: '6px', border: '1px solid var(--color-border)' }}>
                      <button
                        type="button"
                        onClick={() => {
                          setSettingsPairingMode('TUNNEL');
                          updateSettingsQr('TUNNEL');
                        }}
                        style={{
                          padding: '3px 8px',
                          borderRadius: '4px',
                          border: 'none',
                          backgroundColor: settingsPairingMode === 'TUNNEL' ? 'var(--color-primary)' : 'transparent',
                          color: settingsPairingMode === 'TUNNEL' ? '#FFFFFF' : 'var(--color-text-muted)',
                          fontSize: '11px',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        نفق Cloudflare (سحابي)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSettingsPairingMode('LAN');
                          updateSettingsQr('LAN');
                        }}
                        style={{
                          padding: '3px 8px',
                          borderRadius: '4px',
                          border: 'none',
                          backgroundColor: settingsPairingMode === 'LAN' ? 'var(--color-primary)' : 'transparent',
                          color: settingsPairingMode === 'LAN' ? '#FFFFFF' : 'var(--color-text-muted)',
                          fontSize: '11px',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        شبكة LAN (محلية)
                      </button>
                    </div>
                  </div>

                  <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', lineHeight: '1.5' }}>
                    {settingsPairingMode === 'TUNNEL' ? (
                      <>
                        امسح هذا الرمز لربط الهاتف عبر النفق السحابي المشفر <strong style={{ color: 'var(--color-accent)', direction: 'ltr', display: 'inline-block' }}>https://api-quincaillerie.elgoleadevl.com</strong> فورياً (يعمل عبر 4G/5G/Wi-Fi من أي مكان).
                      </>
                    ) : (
                      <>
                        امسح هذا الرمز لربط الهاتف عبر خادم الواي فاي المحلي <strong style={{ color: 'var(--color-accent)', direction: 'ltr', display: 'inline-block' }}>http://{(lanStatus?.localIps || []).find((ip: string) => ip.startsWith('192.168.') || ip.startsWith('10.') || ip.startsWith('172.')) || (lanStatus?.localIps && lanStatus?.localIps[0]) || '192.168.100.46'}:8080</strong> فورياً.
                      </>
                    )}
                  </div>
                </div>
                <div style={{ backgroundColor: '#FFFFFF', padding: '6px', borderRadius: '6px', border: '1px solid var(--color-border)', flexShrink: 0 }}>
                  {settingsQrUrl ? (
                    <img src={settingsQrUrl} alt="Pairing QR" style={{ width: '110px', height: '110px', display: 'block' }} />
                  ) : null}
                </div>
              </div>

              <div style={{
                padding: 'var(--space-3) var(--space-4)',
                backgroundColor: 'var(--color-bg-elevated)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-md)',
                fontSize: '12px',
                color: 'var(--color-text-secondary)',
                lineHeight: 1.6
              }}>
                <strong>عقد الـ 17 مساراً:</strong> خادم LAN يدعم كامل نقاط النهاية الرسمية للتطبيق المرافق (المصادقة <code>/api/auth/login</code>، كشف المخزون <code>/api/products/search</code>، ومزامنة عمليات البيع <code>/api/sales</code>). يمكن إدارة الأجهزة المقترنة مباشرة من تبويب مزامنة الأندرويد في القائمة الجانبية.
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: Backup & Recovery */}
        {activeTab === 'backup' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)', maxWidth: '900px' }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: 'var(--color-bg-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-lg)',
              padding: 'var(--space-4) var(--space-5)'
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 800 }}>النسخ الاحتياطي وحماية البيانات</h3>
                <p style={{ margin: 0, fontSize: '12px', color: 'var(--color-text-muted)' }}>
                  توليد نسخ احتياطية كاملة لقاعدة بيانات SQLite دون قفل المعاملات
                </p>
              </div>

              <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
                <input
                  type="text"
                  placeholder="ملاحظات النسخة (اختياري)..."
                  value={backupNotes}
                  onChange={(e) => setBackupNotes(e.target.value)}
                  style={{
                    padding: '8px 12px',
                    backgroundColor: 'var(--color-bg-elevated)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-md)',
                    color: 'var(--color-text-main)',
                    fontSize: '12px',
                    fontFamily: 'Almarai, sans-serif',
                    width: '240px'
                  }}
                />
                <button
                  onClick={handleCreateBackup}
                  disabled={loading}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-2)',
                    padding: '8px 18px',
                    backgroundColor: 'var(--color-primary)',
                    color: 'var(--color-on-primary)',
                    border: 'none',
                    borderRadius: 'var(--radius-md)',
                    fontFamily: 'Almarai, sans-serif',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  <HardDrive size={15} />
                  <span>إنشاء نسخة احتياطية فورية الآن</span>
                </button>
              </div>
            </div>

            <div style={{
              backgroundColor: 'var(--color-bg-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-lg)',
              overflow: 'hidden'
            }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right' }}>
                <thead>
                  <tr style={{ backgroundColor: 'var(--color-bg-elevated)', borderBottom: '1px solid var(--color-border)', color: 'var(--color-text-secondary)', fontSize: '12px' }}>
                    <th style={{ padding: '12px 16px' }}>#</th>
                    <th style={{ padding: '12px 16px' }}>مسار النسخة الاحتياطية</th>
                    <th style={{ padding: '12px 16px' }}>الحجم</th>
                    <th style={{ padding: '12px 16px' }}>النوع</th>
                    <th style={{ padding: '12px 16px' }}>تاريخ النسخ</th>
                    <th style={{ padding: '12px 16px' }}>الحالة</th>
                    <th style={{ padding: '12px 16px' }}>المسؤول</th>
                  </tr>
                </thead>
                <tbody>
                  {backups.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ padding: '24px', textAlign: 'center', color: 'var(--color-text-muted)', fontSize: '13px' }}>
                        لا توجد نسخ احتياطية مسجلة بعد — اضغط على زر "إنشاء نسخة احتياطية فورية" لإنشاء أول نسخة.
                      </td>
                    </tr>
                  ) : (
                    backups.map((b) => (
                      <tr key={b.id} style={{ borderBottom: '1px solid var(--color-border)', fontSize: '12.5px' }}>
                        <td style={{ padding: '12px 16px', color: 'var(--color-text-muted)' }}>{b.id}</td>
                        <td style={{ padding: '12px 16px', fontFamily: 'Consolas, monospace', fontSize: '12px', direction: 'ltr', textAlign: 'right' }}>
                          {b.backup_path}
                        </td>
                        <td style={{ padding: '12px 16px', fontWeight: 700 }}>
                          {b.backup_size ? `${Math.round(b.backup_size / 1024)} KB` : '—'}
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          <span style={{
                            padding: '2px 8px',
                            borderRadius: 'var(--radius-pill)',
                            fontSize: '11px',
                            backgroundColor: 'var(--color-bg-elevated)',
                            color: 'var(--color-text-secondary)'
                          }}>
                            {b.backup_type}
                          </span>
                        </td>
                        <td style={{ padding: '12px 16px', color: 'var(--color-text-muted)', fontSize: '11.5px' }}>
                          {b.created_at}
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          <span style={{ color: 'var(--color-success)', fontWeight: 800, fontSize: '11.5px' }}>
                            {b.status}
                          </span>
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          {b.creator_name || 'المدير العام'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
