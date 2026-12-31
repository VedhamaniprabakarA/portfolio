import { useMemo, useState } from 'react';
import {
  CalendarRange,
  CheckCircle2,
  Download,
  LayoutGrid,
  Pencil,
  Plus,
  Search,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import { TASK_PRIORITIES, TASK_STATUSES } from '../../hooks/usePlanner';
import { plannerApi } from '../../services/plannerApi';
import {
  formatMonthLabel,
  formatShortDate,
  getTodayStr,
  isTaskOverdue,
  priorityBadgeClass,
  statusBadgeClass,
} from './plannerUtils';

export default function TaskManager({
  tasks,
  categories,
  filters,
  setFilters,
  onNewTask,
  onEditTask,
  onCompleteTask,
  onDeleteTask,
  mutating,
}) {
  const [viewMode, setViewMode] = useState('cards'); // cards | table | monthly
  const today = getTodayStr();

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const resetFilters = () => {
    setFilters({
      search: '',
      category: 'All',
      priority: 'All',
      status: 'All',
      from: '',
      to: '',
      sort: 'due_asc',
    });
  };

  const hasActiveFilters =
    filters.search ||
    filters.category !== 'All' ||
    filters.priority !== 'All' ||
    filters.status !== 'All' ||
    filters.from ||
    filters.to;

  const monthlyGroups = useMemo(() => {
    const map = new Map();
    for (const t of tasks) {
      const key =
        (t.Due_Date && t.Due_Date.slice(0, 7)) ||
        (t.Start_Date && t.Start_Date.slice(0, 7)) ||
        'Unscheduled';
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(t);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [tasks]);

  const renderCard = (task) => {
    const overdue = isTaskOverdue(task, today);
    return (
      <article
        key={task.Task_ID}
        className={`planner-task-card ${overdue ? 'planner-task-card--overdue' : ''}`}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--text-soft)' }}>
            {task.Task_ID}
          </span>
          <span className={priorityBadgeClass(task.Priority)}>{task.Priority}</span>
        </div>

        <h3 className="planner-task-card__title">{task.Title}</h3>
        {task.Description && (
          <p className="planner-task-card__desc">{task.Description}</p>
        )}

        <div className="planner-task-card__meta">
          <span className={statusBadgeClass(task.Status)}>{task.Status}</span>
          <span className="p-badge p-badge--cat">{task.Category}</span>
          {overdue && <span className="p-badge p-badge--overdue">Overdue</span>}
        </div>

        <div className="planner-progress">
          <div className="planner-progress__track">
            <div
              className="planner-progress__fill"
              style={{ width: `${Math.min(100, Number(task.Progress || 0))}%` }}
            />
          </div>
          <span className="planner-progress__label">{task.Progress || 0}%</span>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '0.73rem',
            fontFamily: 'var(--font-mono)',
            color: overdue ? '#f87171' : 'var(--text-soft)',
          }}
        >
          <span>Due: {formatShortDate(task.Due_Date)}</span>
          <span>
            {task.Actual_Hours || 0}/{task.Estimated_Hours || 0}h
          </span>
        </div>

        <div className="planner-task-card__footer">
          {task.Status !== 'Completed' ? (
            <button
              type="button"
              className="btn btn--xs btn--surface"
              onClick={() => onCompleteTask(task.Task_ID)}
              disabled={mutating}
            >
              <CheckCircle2 size={13} />
              Complete
            </button>
          ) : (
            <span className="p-badge p-badge--completed">Done 100%</span>
          )}

          <div className="planner-actions-cell">
            <button
              type="button"
              className="planner-icon-action"
              onClick={() => onEditTask(task)}
              title="Edit task"
              aria-label={`Edit ${task.Title}`}
            >
              <Pencil size={14} />
            </button>
            <button
              type="button"
              className="planner-icon-action planner-icon-action--danger"
              onClick={() => onDeleteTask(task)}
              title="Delete task"
              aria-label={`Delete ${task.Title}`}
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <section className="planner-panel">
      <div className="planner-toolbar">
        <div className="planner-search-box">
          <Search size={15} />
          <input
            type="text"
            className="planner-input"
            value={filters.search}
            onChange={(e) => updateFilter('search', e.target.value)}
            placeholder="Search tasks by title, ID, notes, category..."
          />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <div className="planner-view-tabs" role="tablist" aria-label="Task view mode">
            <button
              type="button"
              className={`planner-view-tab ${viewMode === 'cards' ? 'planner-view-tab--active' : ''}`}
              onClick={() => setViewMode('cards')}
            >
              <LayoutGrid size={14} />
              Cards
            </button>
            <button
              type="button"
              className={`planner-view-tab ${viewMode === 'table' ? 'planner-view-tab--active' : ''}`}
              onClick={() => setViewMode('table')}
            >
              <Table2 size={14} />
              Table
            </button>
            <button
              type="button"
              className={`planner-view-tab ${viewMode === 'monthly' ? 'planner-view-tab--active' : ''}`}
              onClick={() => setViewMode('monthly')}
            >
              <CalendarRange size={14} />
              Monthly
            </button>
          </div>

          <a
            href={plannerApi.getExportUrl(filters)}
            className="btn btn--sm btn--ghost"
            download
          >
            <Download size={14} />
            CSV
          </a>

          <button
            type="button"
            className="btn btn--sm btn--primary"
            onClick={() => onNewTask()}
          >
            <Plus size={15} />
            New Task
          </button>
        </div>
      </div>

      <div className="planner-filter-row">
        <select
          className="planner-select"
          value={filters.category}
          onChange={(e) => updateFilter('category', e.target.value)}
          aria-label="Filter by category"
        >
          <option value="All">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          className="planner-select"
          value={filters.priority}
          onChange={(e) => updateFilter('priority', e.target.value)}
          aria-label="Filter by priority"
        >
          <option value="All">All Priorities</option>
          {TASK_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>

        <select
          className="planner-select"
          value={filters.status}
          onChange={(e) => updateFilter('status', e.target.value)}
          aria-label="Filter by status"
        >
          <option value="All">All Statuses</option>
          {TASK_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <input
          type="date"
          className="planner-input"
          value={filters.from}
          onChange={(e) => updateFilter('from', e.target.value)}
          aria-label="Due date from"
          title="Due date from"
        />
        <input
          type="date"
          className="planner-input"
          value={filters.to}
          onChange={(e) => updateFilter('to', e.target.value)}
          aria-label="Due date to"
          title="Due date to"
        />

        <select
          className="planner-select"
          value={filters.sort}
          onChange={(e) => updateFilter('sort', e.target.value)}
          aria-label="Sort tasks"
        >
          <option value="due_asc">Sort: Due Date (Soonest)</option>
          <option value="due_desc">Sort: Due Date (Latest)</option>
          <option value="priority_asc">Sort: Priority (High → Low)</option>
          <option value="priority_desc">Sort: Priority (Low → High)</option>
          <option value="progress_desc">Sort: Progress (High → Low)</option>
          <option value="updated_desc">Sort: Recently Updated</option>
        </select>

        {hasActiveFilters && (
          <button
            type="button"
            className="btn btn--xs btn--ghost"
            onClick={resetFilters}
          >
            <X size={13} />
            Clear
          </button>
        )}
      </div>

      {tasks.length === 0 ? (
        <div className="planner-empty">
          {hasActiveFilters
            ? 'No tasks match your current filters.'
            : 'Your planner is empty. Click "New Task" to add your first task to Google Sheets!'}
        </div>
      ) : viewMode === 'cards' ? (
        <div className="planner-cards-grid">{tasks.map(renderCard)}</div>
      ) : viewMode === 'table' ? (
        <div className="planner-table-wrap">
          <table className="planner-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Title</th>
                <th>Category</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Due Date</th>
                <th>Hours</th>
                <th>Progress</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((task) => {
                const overdue = isTaskOverdue(task, today);
                return (
                  <tr
                    key={task.Task_ID}
                    className={overdue ? 'planner-row--overdue' : ''}
                  >
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.73rem', color: 'var(--text-soft)' }}>
                      {task.Task_ID}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{task.Title}</div>
                      {overdue && (
                        <span className="p-badge p-badge--overdue" style={{ marginTop: 4 }}>
                          Overdue
                        </span>
                      )}
                    </td>
                    <td>
                      <span className="p-badge p-badge--cat">{task.Category}</span>
                    </td>
                    <td>
                      <span className={priorityBadgeClass(task.Priority)}>
                        {task.Priority}
                      </span>
                    </td>
                    <td>
                      <span className={statusBadgeClass(task.Status)}>{task.Status}</span>
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                      {formatShortDate(task.Due_Date)}
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                      {task.Actual_Hours || 0}/{task.Estimated_Hours || 0}h
                    </td>
                    <td style={{ minWidth: 110 }}>
                      <div className="planner-progress">
                        <div className="planner-progress__track">
                          <div
                            className="planner-progress__fill"
                            style={{ width: `${Math.min(100, Number(task.Progress || 0))}%` }}
                          />
                        </div>
                        <span className="planner-progress__label">{task.Progress || 0}%</span>
                      </div>
                    </td>
                    <td>
                      <div className="planner-actions-cell">
                        {task.Status !== 'Completed' && (
                          <button
                            type="button"
                            className="planner-icon-action planner-icon-action--ok"
                            onClick={() => onCompleteTask(task.Task_ID)}
                            disabled={mutating}
                            title="Complete task"
                          >
                            <CheckCircle2 size={14} />
                          </button>
                        )}
                        <button
                          type="button"
                          className="planner-icon-action"
                          onClick={() => onEditTask(task)}
                          title="Edit task"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="planner-icon-action planner-icon-action--danger"
                          onClick={() => onDeleteTask(task)}
                          title="Delete task"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="planner-month-group">
          {monthlyGroups.map(([monthKey, items]) => {
            const done = items.filter((t) => t.Status === 'Completed').length;
            const pct = items.length ? Math.round((done / items.length) * 100) : 0;
            return (
              <div
                key={monthKey}
                style={{
                  padding: 16,
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border)',
                  background: 'rgba(148, 163, 184, 0.03)',
                }}
              >
                <div className="planner-panel__header" style={{ marginBottom: 12 }}>
                  <h3 className="planner-panel__title">
                    {formatMonthLabel(monthKey)} ({items.length})
                  </h3>
                  <span className="p-badge p-badge--completed">
                    {done}/{items.length} Completed ({pct}%)
                  </span>
                </div>
                <div className="planner-cards-grid">{items.map(renderCard)}</div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
