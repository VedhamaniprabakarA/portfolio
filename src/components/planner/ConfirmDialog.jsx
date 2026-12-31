import { AlertTriangle, Loader2 } from 'lucide-react';

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  onConfirm,
  onCancel,
  loading = false,
}) {
  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="alertdialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onCancel();
      }}
    >
      <div className="modal-panel" style={{ maxWidth: 440 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
          <div className="planner-kpi-card__icon planner-kpi-card__icon--danger">
            <AlertTriangle size={18} />
          </div>
          <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.18rem' }}>
            {title || 'Confirm Deletion'}
          </h3>
        </div>
        <p style={{ margin: '0 0 22px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          {message}
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button
            type="button"
            className="btn btn--sm btn--ghost"
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn--sm"
            style={{
              background: '#dc2626',
              color: '#fff',
              borderColor: 'rgba(248, 113, 113, 0.5)',
            }}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading && <Loader2 size={14} className="planner-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
