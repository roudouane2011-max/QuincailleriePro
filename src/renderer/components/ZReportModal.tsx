import React from 'react';
import { Printer, X, CheckCircle2, AlertTriangle, FileText } from 'lucide-react';
import { CloseCashSessionResult } from '../../preload/electron-api';

interface ZReportModalProps {
  data: CloseCashSessionResult;
  onClose: () => void;
}

export const ZReportModal: React.FC<ZReportModalProps> = ({ data, onClose }) => {
  const formatMoney = (val: number | undefined | null) => {
    return (val ?? 0).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' د.ج';
  };

  return (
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
        zIndex: 1100,
        direction: 'rtl',
        fontFamily: 'Almarai, sans-serif',
      }}
    >
      <div
        style={{
          width: '540px',
          maxHeight: '92vh',
          backgroundColor: 'var(--color-bg-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: '12px',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 25px 50px rgba(0, 0, 0, 0.7)',
          overflow: 'hidden',
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid var(--color-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: 'rgba(255, 255, 255, 0.02)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                backgroundColor: 'rgba(245, 158, 11, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--color-accent)',
              }}
            >
              <FileText size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                معاينة تقرير الإغلاق اليومي Z-Report (80mm)
              </h3>
              <p style={{ margin: 0, fontSize: '11px', color: 'var(--color-text-muted)' }}>
                سند رسمي معتمد لإغلاق جلسة الصندوق رقم #{data.sessionId}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--color-text-muted)',
              cursor: 'pointer',
              padding: '4px',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Receipt Body (Simulated 80mm thermal receipt) */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px', display: 'flex', justifyContent: 'center' }}>
          <div
            id="thermal-z-report-paper"
            style={{
              width: '380px',
              backgroundColor: 'var(--color-text-main)',
              color: 'var(--color-text-main)',
              borderRadius: '6px',
              padding: '24px 20px',
              fontFamily: 'monospace',
              fontSize: '11px',
              lineHeight: 1.5,
              boxShadow: '0 4px 15px rgba(0, 0, 0, 0.3)',
              direction: 'ltr',
            }}
          >
            {/* Header */}
            <div style={{ textAlign: 'center', borderBottom: '1px dashed var(--color-text-secondary)', paddingBottom: '10px', marginBottom: '10px' }}>
              <div style={{ fontSize: '15px', fontWeight: 900, letterSpacing: '1px' }}>QUINCAILLERIE PRO</div>
              <div style={{ fontSize: '11px', fontWeight: 700 }}>مخزن النور للخردوات ومواد البناء</div>
              <div style={{ fontSize: '9px', color: 'var(--color-text-muted)', marginTop: '2px' }}>
                Zone Commerciale - Ghardaia, Algérie<br />
                Tél: 029.88.12.34 | NIF: 002616010987654
              </div>
            </div>

            {/* Document Title */}
            <div style={{ textAlign: 'center', borderBottom: '2px solid var(--color-text-main)', paddingBottom: '8px', marginBottom: '10px' }}>
              <div style={{ fontSize: '13px', fontWeight: 900, color: 'var(--color-primary-dark)' }}>
                *** RAPPORT DE CLOTURE Z ***
              </div>
              <div style={{ fontSize: '11px', fontWeight: 700 }}>
                تقرير الإغلاق اليومي Z-REPORT
              </div>
            </div>

            {/* Session Info */}
            <div style={{ fontSize: '10px', marginBottom: '10px', borderBottom: '1px dashed var(--color-border)', paddingBottom: '8px' }}>
              <div><strong>SESSION N° :</strong> #{data.sessionId}</div>
              <div><strong>DATE CLOTURE :</strong> {data.closedAt}</div>
              <div><strong>CAISSIER :</strong> المدير العام (Admin)</div>
              <div><strong>REGISTRE :</strong> Caisse Centrale #01</div>
            </div>

            {/* Financial Details */}
            <div style={{ marginBottom: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 0' }}>
                <span>Fond Initial / رصيد الافتتاح:</span>
                <strong>{formatMoney(data.openingBalance)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 0', color: 'var(--color-success-border)' }}>
                <span>(+) Ventes Espèces / مبيعات نقدية:</span>
                <strong>+{formatMoney(data.totalSalesCash)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 0', color: 'var(--color-danger-border)' }}>
                <span>(-) Dépenses / مصاريف تشغيل:</span>
                <strong>-{formatMoney(data.totalExpensesCash)}</strong>
              </div>
            </div>

            {/* Summary Line */}
            <div style={{ borderTop: '2px solid var(--color-text-main)', borderBottom: '2px solid var(--color-text-main)', padding: '8px 0', marginBottom: '12px', fontSize: '11px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                <span>ATTENDU / المتوقع بالصندوق:</span>
                <span>{formatMoney(data.expectedClosing)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 900, fontSize: '12px', color: 'var(--color-primary-dark)', marginTop: '4px' }}>
                <span>REEL COMPTE / الفعلي بالدرج:</span>
                <span>{formatMoney(data.actualClosing)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, marginTop: '4px', color: (data.variance || 0) < 0 ? 'var(--color-danger)' : 'var(--color-success)' }}>
                <span>ECART / الفارق:</span>
                <span>{formatMoney(data.variance)}</span>
              </div>
            </div>

            {/* Variance Motif */}
            <div style={{ fontSize: '10px', backgroundColor: 'var(--color-bg-elevated)', padding: '6px 8px', borderRadius: '4px', marginBottom: '14px' }}>
              <strong>MOTIF / سبب الفارق والتبرير:</strong><br />
              <span style={{ color: 'var(--color-text-secondary)' }}>{data.varianceReason || 'لا يوجد فارق'}</span>
            </div>

            {/* Footer Signatures */}
            <div style={{ borderTop: '1px dashed var(--color-text-muted)', paddingTop: '8px', fontSize: '9px', textAlign: 'center', color: 'var(--color-text-muted)' }}>
              CLOTURE DEFINITIVE DU REGISTRE DE CAISSE<br />
              CERTIFIEE CONFORME AUX REGISTRES SCF<br />
              QUINCAILLERIE PRO DESKTOP (OFFLINE 2026)
            </div>
          </div>
        </div>

        {/* Modal Actions */}
        <div
          style={{
            padding: '16px 20px',
            borderTop: '1px solid var(--color-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: 'rgba(255, 255, 255, 0.02)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: 'var(--color-success)' }}>
            <CheckCircle2 size={16} />
            <span>تم قفل الجلسة وترحيل التقرير بنجاح</span>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              id="btn-close-zreport"
              onClick={onClose}
              style={{
                padding: '8px 18px',
                borderRadius: '6px',
                border: '1px solid var(--color-border)',
                backgroundColor: 'transparent',
                color: 'var(--color-text-muted)',
                cursor: 'pointer',
                fontSize: '13px',
              }}
            >
              إغلاق
            </button>
            <button
              onClick={() => window.print()}
              style={{
                padding: '8px 20px',
                borderRadius: '6px',
                border: 'none',
                backgroundColor: 'var(--color-accent)',
                color: 'var(--color-text-inverse)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontWeight: 700,
                fontSize: '13px',
              }}
            >
              <Printer size={16} />
              <span>طباعة تقرير Z (حراري 80مم)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
