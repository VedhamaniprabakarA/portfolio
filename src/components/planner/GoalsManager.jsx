import { useState } from 'react';
import { Loader2, Pencil, Plus, Save, Target, Trash2, X } from 'lucide-react';
import { GOAL_STATUSES } from '../../hooks/usePlanner';
import { formatShortDate, statusBadgeClass } from './plannerUtils';

const EMPTY_GOAL = {
  Goal_Title: '',
  Description: '',
  Category: 'Long-Term Goals',
  Target_Date: '',
  Status: 'Not Started',
  Progress: 0,
  Notes: '',
};

export default function GoalsManager({
  goals,
  categories,
  onCreateGoal,
  onUpdateGoal,
  onDeleteGoal,
  mutating,
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_GOAL);
  const [error, setError] = useState('');

  const openNew = () => {
    setEditing(null);
    setForm({
      ...EMPTY_GOAL,
      Category: categories.includes('Long-Term Goals')
        ? 'Long-Term Goals'
        : categories[0] || 'Long-Term Goals',
    });
    setError('');
    setModalOpen(true);
  };

  const openEdit = (goal) => {
    setEditing(goal);
    setForm({
      Goal_Title: goal.Goal_Title || '',
      Description: goal.Description || '',
      Category: goal.Category || 'Long-Term Goals',
      Target_Date: goal.Target_Date || '',
      Status: goal.Status || 'Not Started',
      Progress: goal.Progress ?? 0,
      Notes: goal.Notes || '',
    });
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.Goal_Title.trim()) {
      setError('Goal title is required.');
      return;
    }
    try {
      if (editing) {
        await onUpdateGoal(editing.Goal_ID, form);
      } else {
        await onCreateGoal(form);
      }
      setModalOpen(false);
    } catch (err) {
      setError(err.message || 'Failed to save goal.');
    }
  };

  return (
    <section className="planner-panel">
      <div className="planner-panel__header">
        <h2 className="planner-panel__title">
          <Target size={18} />
          2027 Goals ({goals.length})
        </h2>
        <button type="button" className="btn btn--sm btn--primary" onClick={openNew}>
          <Plus size={15} />
          New Goal
        </button>
      </div>

      {goals.length === 0 ? (
        <div className="planner-empty">
          No goals yet. Define your career, AI/ML, financial, health, and personal goals here.
        </div>
      ) : (
        <div className="planner-cards-grid">
          {goals.map((goal) => (
            <article key={goal.Goal_ID} className="planner-task-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--text-soft)' }}>
                  {goal.Goal_ID}
                </span>
                <span className={statusBadgeClass(goal.Status)}>{goal.Status}</span>
              </div>

              <h3 className="planner-task-card__title">{goal.Goal_Title}</h3>
              {goal.Description && (
                <p className="planner-task-card__desc">{goal.Description}</p>
              )}

              <div className="planner-task-card__meta">
                <span className="p-badge p-badge--cat">{goal.Category}</span>
                <span style={{ fontSize: '0.73rem', fontFamily: 'var(--font-mono)', color: 'var(--text-soft)' }}>
                  Target: {formatShortDate(goal.Target_Date)}
                </span>
              </div>

              <div className="planner-progress">
                <div className="planner-progress__track">
                  <div
                    className="planner-progress__fill"
                    style={{ width: `${Math.min(100, Number(goal.Progress || 0))}%` }}
                  />
                </div>
                <span className="planner-progress__label">{goal.Progress || 0}%</span>
              </div>

              <div className="planner-task-card__footer">
                <span style={{ fontSize: '0.74rem', color: 'var(--text-soft)' }}>
                  {goal.Notes ? goal.Notes.slice(0, 38) : 'Synced with Goals sheet'}
                </span>
                <div className="planner-actions-cell">
                  <button
                    type="button"
                    className="planner-icon-action"
                    onClick={() => openEdit(goal)}
                    title="Edit goal"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    className="planner-icon-action planner-icon-action--danger"
                    onClick={() => onDeleteGoal(goal)}
                    title="Delete goal"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {modalOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget && !mutating) setModalOpen(false);
          }}
        >
          <div className="modal-panel" style={{ maxWidth: 580 }}>
            <div className="modal-panel__header">
              <h2 className="modal-panel__title" style={{ marginTop: 0 }}>
                {editing ? 'Edit Goal' : 'Create New Goal'}
              </h2>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setModalOpen(false)}
                disabled={mutating}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            {error && <div className="planner-alert planner-alert--error">{error}</div>}

            <form onSubmit={handleSubmit} className="planner-form-grid">
              <label className="field planner-form-full">
                Goal Title *
                <input
                  type="text"
                  value={form.Goal_Title}
                  onChange={(e) => setForm((p) => ({ ...p, Goal_Title: e.target.value }))}
                  placeholder="e.g., Land Senior AI/ML Engineer Role"
                  required
                />
              </label>

              <label className="field planner-form-full">
                Description
                <textarea
                  rows={2}
                  value={form.Description}
                  onChange={(e) => setForm((p) => ({ ...p, Description: e.target.value }))}
                />
              </label>

              <label className="field">
                Category
                <select
                  className="planner-select"
                  value={form.Category}
                  onChange={(e) => setForm((p) => ({ ...p, Category: e.target.value }))}
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                Target Date
                <input
                  type="date"
                  value={form.Target_Date}
                  onChange={(e) => setForm((p) => ({ ...p, Target_Date: e.target.value }))}
                />
              </label>

              <label className="field">
                Status
                <select
                  className="planner-select"
                  value={form.Status}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      Status: e.target.value,
                      Progress: e.target.value === 'Completed' ? 100 : p.Progress,
                    }))
                  }
                >
                  {GOAL_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                Progress ({form.Progress}%)
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={form.Progress}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, Progress: Number(e.target.value) }))
                  }
                />
              </label>

              <label className="field planner-form-full">
                Notes
                <textarea
                  rows={2}
                  value={form.Notes}
                  onChange={(e) => setForm((p) => ({ ...p, Notes: e.target.value }))}
                />
              </label>

              <div
                className="modal-panel__footer planner-form-full"
                style={{ justifyContent: 'flex-end' }}
              >
                <button
                  type="button"
                  className="btn btn--sm btn--ghost"
                  onClick={() => setModalOpen(false)}
                  disabled={mutating}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn--sm btn--primary" disabled={mutating}>
                  {mutating ? <Loader2 size={14} className="planner-spin" /> : <Save size={14} />}
                  Save Goal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
