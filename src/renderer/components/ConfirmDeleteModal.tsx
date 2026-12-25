import React, { useState } from 'react';
import { Trash2, Archive, AlertTriangle, ShieldAlert, CheckCircle2, X } from 'lucide-react';
import { CheckDeleteResult } from '../../preload/electron-api';

interface ConfirmDeleteModalProps {
  entityType: 'منتج' | 'زبون' | 'مورد';
  entityName: string;
  entityRef?: string;
  checkResult: CheckDeleteResult;
  onConfirm: (forceArchive: boolean) => Promise<void>;
  onCancel: () => void;
}

export const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({
  entityType,
  entityName,
  entityRef,
  checkResult,
  onConfirm,
  onCancel,
}) => {
  const [submitting, setSubmitting] = useState(false);

  const handleAction = async (forceArchive: boolean) => {
    setSubmitting(true);
    try {
      await onConfirm(forceArchive);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'var(--color-bg-overlay)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: 'var(--space-4)',
        direction: 'rtl',
        fontFamily: 'Almarai, sans-serif'
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '520px',
          backgroundColor: 'var(--color-bg-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-lg)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: 'var(--space-4) var(--space-5)',
            borderBottom: '1px solid var(--color-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: checkResult.canHardDelete ? 'var(--color-danger-subtle)' : 'var(--color-warning-subtle)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
            {checkResult.canHardDelete ? (
              <Trash2 size={22} color="var(--color-danger)" />
            ) : (
              <ShieldAlert size={22} color="var(--color-warning)" />
            )}
            <div>
              <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: 800, color: 'var(--color-text-main)' }}>
                {checkResult.canHardDelete ? `حذف ${entityType} نهائياً (صفر أثر)` : `منع الحذف النهائي وأرشفة ${entityType}`}
              </h3>
              <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>
                قواعد حوكمة البيانات ودستور SCF المحاسبي المالي
              </span>
            </div>
          </div>
          <button
            onClick={onCancel}
            disabled={submitting}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--color-text-muted)',
              cursor: 'pointer',
              padding: '4px',
              display: 'flex',
              alignItems: 'center'
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div style={{ padding: 'var(--space-5)', display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          {/* Target Entity Card */}
          <div
            style={{
              padding: 'var(--space-3) var(--space-4)',
              backgroundColor: 'var(--color-bg-elevated)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}
          >
            <div>
              <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>{entityType} المستهدف:</div>
              <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--color-text-main)' }}>{entityName}</div>
            </div>
            {entityRef && (
              <span
                style={{
                  fontFamily: 'Consolas, monospace',
                  padding: '3px 8px',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--color-badge-bg)',
                  border: '1px solid var(--color-border)',
                  fontSize: '11.5px',
                  fontWeight: 700
                }}
              >
                {entityRef}
              </span>
            )}
          </div>

          {/* Condition 1: Zero Traces -> Eligible for Hard Delete */}
          {checkResult.canHardDelete ? (
            <div
              style={{
                padding: 'var(--space-3) var(--space-4)',
                backgroundColor: 'var(--color-success-subtle)',
                border: '1px solid var(--color-success-border)',
                borderRadius: 'var(--radius-md)',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--color-success)', fontWeight: 800, fontSize: '13px' }}>
                <CheckCircle2 size={16} />
                <span>التحقق البرمجي: صفر أثر مسجل في المنظومة</span>
              </div>
              <p style={{ margin: 0, fontSize: '12px', color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>
                لا توجد أي فواتير بيع، أو سندات توريد، أو قيود في دفتر الأستاذ، أو حركات مخزون/صندوق مسجلة لهذا ال{entityType}. يُسمح بحذفه نهائياً من قاعدة البيانات دون الإخلال بالسجلات.
              </p>
            </div>
          ) : (
            /* Condition 2: Traces Exist -> Hard Delete Forbidden by SCF rules */
            <div
              style={{
                padding: 'var(--space-3) var(--space-4)',
                backgroundColor: 'var(--color-warning-subtle)',
                border: '1px solid var(--color-warning-border)',
                borderRadius: 'var(--radius-md)',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--color-warning)', fontWeight: 800, fontSize: '13px' }}>
                <AlertTriangle size={16} />
                <span>السبب المحاسبي لمنع الحذف النهائي:</span>
              </div>
              <p style={{ margin: 0, fontSize: '12.5px', color: 'var(--color-text-main)', lineHeight: 1.5, fontWeight: 600 }}>
                {checkResult.reason}
              </p>
              <div
                style={{
                  fontSize: '11.5px',
                  color: 'var(--color-text-secondary)',
                  lineHeight: 1.5,
                  paddingTop: '4px',
                  borderTop: '1px solid var(--color-border)'
                }}
              >
                <strong>البديل المالي المعتمد:</strong> سيتم تعطيل/أرشفة ال{entityType} فوراً. سيختفي من شاشات الكاشير (POS) وقوائم الاختيار للعمليات الجديدة، مع بقاء كافة الوثائق التاريخية وكشوف الحساب سليمة ومطابقة للقانون.
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Buttons */}
        <div
          style={{
            padding: 'var(--space-4) var(--space-5)',
            borderTop: '1px solid var(--color-border)',
            backgroundColor: 'var(--color-bg-elevated)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: 'var(--space-3)'
          }}
        >
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            style={{
              padding: '9px 18px',
              backgroundColor: 'transparent',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              color: 'var(--color-text-secondary)',
              cursor: 'pointer',
              fontFamily: 'Almarai, sans-serif',
              fontSize: '12.5px',
              fontWeight: 700
            }}
          >
            إلغاء الأمر
          </button>

          {checkResult.canHardDelete ? (
            <button
              type="button"
              id="btn-confirm-hard-delete"
              onClick={() => handleAction(false)}
              disabled={submitting}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-2)',
                padding: '9px 20px',
                backgroundColor: 'var(--color-danger)',
                border: 'none',
                borderRadius: 'var(--radius-md)',
                color: 'var(--color-on-primary)',
                cursor: 'pointer',
                fontFamily: 'Almarai, sans-serif',
                fontSize: '12.5px',
                fontWeight: 800
              }}
            >
              <Trash2 size={15} />
              <span>{submitting ? 'جارٍ الحذف...' : 'حذف نهائي من النظام (Hard Delete)'}</span>
            </button>
          ) : (
            <button
              type="button"
              id="btn-confirm-archive"
              onClick={() => handleAction(true)}
              disabled={submitting}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-2)',
                padding: '9px 20px',
                backgroundColor: 'var(--color-warning)',
                border: 'none',
                borderRadius: 'var(--radius-md)',
                color: 'var(--color-on-accent)',
                cursor: 'pointer',
                fontFamily: 'Almarai, sans-serif',
                fontSize: '12.5px',
                fontWeight: 800
              }}
            >
              <Archive size={15} />
              <span>{submitting ? 'جارٍ التعطيل...' : 'أرشفة وتعطيل (Soft Delete)'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
