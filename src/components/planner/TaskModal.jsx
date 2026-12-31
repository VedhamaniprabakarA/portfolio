import { useEffect, useState } from 'react';
import { Loader2, Plus, Save, X } from 'lucide-react';
import { TASK_PRIORITIES, TASK_STATUSES } from '../../hooks/usePlanner';
import { formatTimestamp, getTodayStr } from './plannerUtils';

const EMPTY_FORM = {
  Title: '',
  Description: '',
  Category: 'Daily Tasks',
  Priority: 'Medium',
  Status: 'Not Started',
  Start_Date: getTodayStr(),
  Due_Date: getTodayStr(),
  Estimated_Hours: 0,
  Actual_Hours: 0,
  Progress: 0,
  Notes: '',
};

export default function TaskModal({
  open,
  task,
  preset,
  categories,
  onAddCategory,
  onClose,
  onSave,
  mutating,
}) {
  const isEditing = Boolean(task?.Task_ID);
  const [form, setForm] = useState(EMPTY_FORM);
  const [newCategory, setNewCategory] = useState('');
  const [addingCat, setAddingCat] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (task?.Task_ID) {
      setForm({
        Title: task.Title || '',
        Description: task.Description || '',
        Category: task.Category || categories[0] || 'Daily Tasks',
        Priority: task.Priority || 'Medium',
        Status: task.Status || 'Not Started',
        Start_Date: task.Start_Date || '',
        Due_Date: task.Due_Date || '',
        Estimated_Hours: task.Estimated_Hours ?? 0,
        Actual_Hours: task.Actual_Hours ?? 0,
        Progress: task.Progress ?? 0,
        Notes: task.Notes || '',
      });
    } else {
      setForm({
        ...EMPTY_FORM,
        Category: categories[0] || 'Daily Tasks',
        ...(preset || {}),
      });
    }
    setNewCategory('');
  }, [open, task, preset, categories]);

  if (!open) return null;

  const handleChange = (field, value) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'Status' && value === 'Completed') {
        next.Progress = 100;
      }
      return next;
    });
  };

  const handleCreateCategory = async () => {
    const trimmed = newCategory.trim();
    if (!trimmed) return;
    setAddingCat(true);
    try {
      await onAddCategory(trimmed);
      handleChange('Category', trimmed);
      setNewCategory('');
    } catch (err) {
      setError(err.message || 'Could not add category.');
    } finally {
      setAddingCat(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.Title.trim()) {
      setError('Task title is required.');
      return;
    }
    if (form.Start_Date && form.Due_Date && form.Due_Date < form.Start_Date) {
      setError('Due date cannot be earlier than start date.');
      return;
    }
    try {
      await onSave(form, task?.Task_ID || null);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save task to Google Sheets.');
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !mutating) onClose();
      }}
    >
      <div className="modal-panel" style={{ maxWidth: 700 }}>
        <div className="modal-panel__header">
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.73rem', color: 'var(--accent)' }}>
              {isEditing ? task.Task_ID : 'AUTO-GENERATED TASK ID'}
            </div>
            <h2 id="task-modal-title" className="modal-panel__title" style={{ marginTop: 4 }}>
              {isEditing ? 'Edit Task' : 'Create New Task'}
            </h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            disabled={mutating}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {error && <div className="planner-alert planner-alert--error">{error}</div>}

        <form onSubmit={handleSubmit} className="planner-form-grid">
          <label className="field planner-form-full">
            Task Title *
            <input
              type="text"
              value={form.Title}
              onChange={(e) => handleChange('Title', e.target.value)}
              placeholder="e.g., Prepare RAG architecture system design notes"
              maxLength={200}
              required
            />
          </label>

          <label className="field planner-form-full">
            Description
            <textarea
              rows={2}
              value={form.Description}
              onChange={(e) => handleChange('Description', e.target.value)}
              placeholder="Detailed scope or deliverables..."
              maxLength={2500}
            />
          </label>

          <label className="field">
            Category
            <select
              className="planner-select"
              value={form.Category}
              onChange={(e) => handleChange('Category', e.target.value)}
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>

          <div className="field">
            Add Custom Category
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                type="text"
                className="planner-input"
                style={{ flex: 1 }}
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="New category name"
                maxLength={60}
              />
              <button
                type="button"
                className="btn btn--sm btn--surface"
                onClick={handleCreateCategory}
                disabled={addingCat || !newCategory.trim()}
              >
                <Plus size={15} />
              </button>
            </div>
          </div>

          <label className="field">
            Priority
            <select
              className="planner-select"
              value={form.Priority}
              onChange={(e) => handleChange('Priority', e.target.value)}
            >
              {TASK_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            Status
            <select
              className="planner-select"
              value={form.Status}
              onChange={(e) => handleChange('Status', e.target.value)}
            >
              {TASK_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            Start Date
            <input
              type="date"
              value={form.Start_Date}
              onChange={(e) => handleChange('Start_Date', e.target.value)}
            />
          </label>

          <label className="field">
            Due Date
            <input
              type="date"
              value={form.Due_Date}
              onChange={(e) => handleChange('Due_Date', e.target.value)}
            />
          </label>

          <label className="field">
            Estimated Hours
            <input
              type="number"
              min="0"
              max="5000"
              step="0.5"
              value={form.Estimated_Hours}
              onChange={(e) => handleChange('Estimated_Hours', e.target.value)}
            />
          </label>

          <label className="field">
            Actual Hours
            <input
              type="number"
              min="0"
              max="5000"
              step="0.5"
              value={form.Actual_Hours}
              onChange={(e) => handleChange('Actual_Hours', e.target.value)}
            />
          </label>

          <label className="field planner-form-full">
            Progress ({form.Progress}%)
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={form.Progress}
              onChange={(e) => handleChange('Progress', Number(e.target.value))}
            />
          </label>

          <label className="field planner-form-full">
            Notes
            <textarea
              rows={2}
              value={form.Notes}
              onChange={(e) => handleChange('Notes', e.target.value)}
              placeholder="Links, blockers, next steps..."
              maxLength={3000}
            />
          </label>

          {isEditing && (
            <div
              className="planner-form-full"
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 16,
                fontSize: '0.74rem',
                fontFamily: 'var(--font-mono)',
                color: 'var(--text-soft)',
              }}
            >
              <span>Created: {formatTimestamp(task.Created_At)}</span>
              <span>Updated: {formatTimestamp(task.Updated_At)}</span>
            </div>
          )}

          <div
            className="modal-panel__footer planner-form-full"
            style={{ justifyContent: 'flex-end', marginTop: 4 }}
          >
            <button
              type="button"
              className="btn btn--sm btn--ghost"
              onClick={onClose}
              disabled={mutating}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn--sm btn--primary"
              disabled={mutating}
            >
              {mutating ? <Loader2 size={15} className="planner-spin" /> : <Save size={15} />}
              {mutating
                ? 'Syncing to Sheets...'
                : isEditing
                ? 'Save Changes'
                : 'Create & Sync Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
