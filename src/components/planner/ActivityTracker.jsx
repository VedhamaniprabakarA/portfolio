import { useMemo, useState } from 'react';
import { Activity, Clock, Loader2, Plus, Trash2 } from 'lucide-react';
import { formatShortDate, getTodayStr } from './plannerUtils';

export default function ActivityTracker({
  activities,
  tasks,
  onCreateActivity,
  onDeleteActivity,
  mutating,
}) {
  const today = getTodayStr();
  const [dateFilter, setDateFilter] = useState('');
  const [form, setForm] = useState({
    Date: today,
    Task_ID: '',
    Activity: '',
    Time_Spent: 1,
    Notes: '',
  });
  const [error, setError] = useState('');

  const taskMap = useMemo(() => {
    const map = new Map();
    tasks.forEach((t) => map.set(t.Task_ID, t));
    return map;
  }, [tasks]);

  const filtered = useMemo(() => {
    if (!dateFilter) return activities;
    return activities.filter((a) => a.Date === dateFilter);
  }, [activities, dateFilter]);

  const totalHours = useMemo(
    () =>
      Math.round(
        filtered.reduce((sum, a) => sum + Number(a.Time_Spent || 0), 0) * 10
      ) / 10,
    [filtered]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.Activity.trim()) {
      setError('Please describe the activity completed.');
      return;
    }
    try {
      await onCreateActivity(form);
      setForm((prev) => ({
        ...prev,
        Activity: '',
        Notes: '',
        Time_Spent: 1,
      }));
    } catch (err) {
      setError(err.message || 'Could not log activity.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <section className="planner-panel">
        <div className="planner-panel__header">
          <h2 className="planner-panel__title">
            <Plus size={18} />
            Log Daily Activity
          </h2>
          <span className="p-badge p-badge--cat">Syncs to Daily_Activity sheet</span>
        </div>

        {error && <div className="planner-alert planner-alert--error">{error}</div>}

        <form onSubmit={handleSubmit} className="planner-form-grid">
          <label className="field">
            Date *
            <input
              type="date"
              value={form.Date}
              onChange={(e) => setForm((p) => ({ ...p, Date: e.target.value }))}
              required
            />
          </label>

          <label className="field">
            Linked Task (optional)
            <select
              className="planner-select"
              value={form.Task_ID}
              onChange={(e) => setForm((p) => ({ ...p, Task_ID: e.target.value }))}
            >
              <option value="">— No linked task —</option>
              {tasks.map((t) => (
                <option key={t.Task_ID} value={t.Task_ID}>
                  {t.Task_ID} — {t.Title}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            Activity Summary *
            <input
              type="text"
              value={form.Activity}
              onChange={(e) => setForm((p) => ({ ...p, Activity: e.target.value }))}
              placeholder="e.g., Built FastAPI endpoint tests & reviewed PR"
              required
            />
          </label>

          <label className="field">
            Time Spent (hours)
            <input
              type="number"
              min="0"
              max="24"
              step="0.25"
              value={form.Time_Spent}
              onChange={(e) => setForm((p) => ({ ...p, Time_Spent: e.target.value }))}
            />
          </label>

          <label className="field planner-form-full">
            Notes
            <input
              type="text"
              value={form.Notes}
              onChange={(e) => setForm((p) => ({ ...p, Notes: e.target.value }))}
              placeholder="Key outcomes or follow-ups..."
            />
          </label>

          <div className="planner-form-full" style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn--sm btn--primary" disabled={mutating}>
              {mutating ? <Loader2 size={14} className="planner-spin" /> : <Plus size={14} />}
              Log Activity
            </button>
          </div>
        </form>
      </section>

      <section className="planner-panel">
        <div className="planner-panel__header">
          <h2 className="planner-panel__title">
            <Activity size={18} />
            Activity Log ({filtered.length})
          </h2>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span className="p-badge p-badge--in-progress">
              <Clock size={12} />
              {totalHours} hrs total
            </span>
            <input
              type="date"
              className="planner-input"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filter activities by date"
            />
            {dateFilter && (
              <button
                type="button"
                className="btn btn--xs btn--ghost"
                onClick={() => setDateFilter('')}
              >
                All Dates
              </button>
            )}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="planner-empty">No daily activities logged yet.</div>
        ) : (
          <div className="planner-table-wrap">
            <table className="planner-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Activity</th>
                  <th>Linked Task</th>
                  <th>Time Spent</th>
                  <th>Notes</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((act) => {
                  const linked = act.Task_ID ? taskMap.get(act.Task_ID) : null;
                  return (
                    <tr key={act.Activity_ID}>
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                        {formatShortDate(act.Date)}
                      </td>
                      <td style={{ fontWeight: 600 }}>{act.Activity}</td>
                      <td>
                        {act.Task_ID ? (
                          <span className="p-badge p-badge--cat" title={linked?.Title || act.Task_ID}>
                            {act.Task_ID}
                          </span>
                        ) : (
                          <span style={{ color: 'var(--text-soft)' }}>—</span>
                        )}
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)' }}>{act.Time_Spent}h</td>
                      <td style={{ color: 'var(--text-muted)' }}>{act.Notes || '—'}</td>
                      <td>
                        <button
                          type="button"
                          className="planner-icon-action planner-icon-action--danger"
                          onClick={() => onDeleteActivity(act)}
                          title="Delete activity"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
