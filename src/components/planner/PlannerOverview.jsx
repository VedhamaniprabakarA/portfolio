import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  ListTodo,
  Pencil,
  Percent,
  Plus,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  formatShortDate,
  getTodayStr,
  isTaskOverdue,
  priorityBadgeClass,
  statusBadgeClass,
} from './plannerUtils';

export default function PlannerOverview({
  summary,
  tasks,
  goals,
  onNewTask,
  onEditTask,
  onCompleteTask,
  onOpenTab,
  mutating,
}) {
  const today = getTodayStr();
  const ov = summary?.overview || {
    totalTasks: tasks.length,
    pendingTasks: tasks.filter((t) => t.Status === 'Not Started' || t.Status === 'On Hold').length,
    inProgressTasks: tasks.filter((t) => t.Status === 'In Progress').length,
    completedTasks: tasks.filter((t) => t.Status === 'Completed').length,
    overdueTasks: tasks.filter((t) => isTaskOverdue(t, today)).length,
    dueTodayTasks: tasks.filter((t) => t.Status !== 'Completed' && t.Due_Date === today).length,
    monthlyCompletionPercentage: 0,
    currentMonth: today.slice(0, 7),
    totalEstimatedHours: 0,
    totalActualHours: 0,
  };

  const todaysTasks =
    summary?.todaysTasks ||
    tasks.filter((t) => t.Status !== 'Completed' && t.Due_Date === today);

  const upcomingDeadlines =
    summary?.upcomingDeadlines ||
    tasks
      .filter((t) => t.Status !== 'Completed' && t.Due_Date && t.Due_Date > today)
      .sort((a, b) => a.Due_Date.localeCompare(b.Due_Date))
      .slice(0, 8);

  const overdueList = tasks
    .filter((t) => isTaskOverdue(t, today))
    .sort((a, b) => a.Due_Date.localeCompare(b.Due_Date));

  const kpis = [
    {
      label: 'Total Tasks',
      value: ov.totalTasks,
      hint: `${ov.totalEstimatedHours || 0}h est. / ${ov.totalActualHours || 0}h logged`,
      icon: ListTodo,
      tone: '',
    },
    {
      label: 'Pending Tasks',
      value: ov.pendingTasks,
      hint: ov.onHoldTasks ? `${ov.onHoldTasks} on hold` : 'Not started',
      icon: Clock,
      tone: 'amber',
    },
    {
      label: 'In Progress',
      value: ov.inProgressTasks,
      hint: 'Active right now',
      icon: TrendingUp,
      tone: '',
    },
    {
      label: 'Completed',
      value: ov.completedTasks,
      hint: 'Synced to Sheets',
      icon: CheckCircle2,
      tone: 'lime',
    },
    {
      label: 'Overdue Tasks',
      value: ov.overdueTasks,
      hint: ov.overdueTasks > 0 ? 'Needs attention' : 'All clear!',
      icon: AlertTriangle,
      tone: ov.overdueTasks > 0 ? 'danger' : 'lime',
    },
    {
      label: 'Due Today',
      value: ov.dueTodayTasks,
      hint: formatShortDate(today),
      icon: CalendarClock,
      tone: 'amber',
    },
    {
      label: 'Monthly Completion',
      value: `${ov.monthlyCompletionPercentage}%`,
      hint: ov.currentMonth || today.slice(0, 7),
      icon: Percent,
      tone: 'lime',
    },
  ];

  const renderTaskRow = (task) => {
    const overdue = isTaskOverdue(task, today);
    return (
      <div
        key={task.Task_ID}
        className={`planner-task-row-mini ${
          overdue ? 'planner-task-row-mini--overdue' : ''
        }`}
      >
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ fontWeight: 600, fontSize: '0.88rem', marginBottom: 4 }}>
            {task.Title}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <span className={priorityBadgeClass(task.Priority)}>{task.Priority}</span>
            <span className={statusBadgeClass(task.Status)}>{task.Status}</span>
            <span className="p-badge p-badge--cat">{task.Category}</span>
            {overdue && <span className="p-badge p-badge--overdue">Overdue</span>}
            <span style={{ fontSize: '0.73rem', color: 'var(--text-soft)', fontFamily: 'var(--font-mono)' }}>
              Due {formatShortDate(task.Due_Date)}
            </span>
          </div>
        </div>
        <div className="planner-actions-cell">
          {task.Status !== 'Completed' && (
            <button
              type="button"
              className="planner-icon-action planner-icon-action--ok"
              onClick={() => onCompleteTask(task.Task_ID)}
              disabled={mutating}
              title="Mark completed"
              aria-label={`Complete ${task.Title}`}
            >
              <CheckCircle2 size={15} />
            </button>
          )}
          <button
            type="button"
            className="planner-icon-action"
            onClick={() => onEditTask(task)}
            title="Edit task"
            aria-label={`Edit ${task.Title}`}
          >
            <Pencil size={14} />
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      <div className="planner-kpi-grid">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="planner-kpi-card">
              <div className="planner-kpi-card__top">
                <span className="planner-kpi-card__label">{kpi.label}</span>
                <span
                  className={`planner-kpi-card__icon ${
                    kpi.tone ? `planner-kpi-card__icon--${kpi.tone}` : ''
                  }`}
                >
                  <Icon size={16} />
                </span>
              </div>
              <div className="planner-kpi-card__value">{kpi.value}</div>
              <div className="planner-kpi-card__hint">{kpi.hint}</div>
            </div>
          );
        })}
      </div>

      {overdueList.length > 0 && (
        <section className="planner-panel" style={{ borderColor: 'rgba(239, 68, 68, 0.4)' }}>
          <div className="planner-panel__header">
            <h2 className="planner-panel__title" style={{ color: '#f87171' }}>
              <AlertTriangle size={18} />
              Overdue Tasks ({overdueList.length})
            </h2>
            <button
              type="button"
              className="btn btn--xs btn--ghost"
              onClick={() => onOpenTab('tasks')}
            >
              View All
            </button>
          </div>
          <div className="planner-task-list">
            {overdueList.slice(0, 5).map(renderTaskRow)}
          </div>
        </section>
      )}

      <div className="planner-two-col">
        <section className="planner-panel">
          <div className="planner-panel__header">
            <h2 className="planner-panel__title">
              <CalendarClock size={18} />
              Today&apos;s Tasks ({todaysTasks.length})
            </h2>
            <button
              type="button"
              className="btn btn--xs btn--primary"
              onClick={() => onNewTask({ Due_Date: today, Start_Date: today })}
            >
              <Plus size={14} />
              Add Today
            </button>
          </div>
          {todaysTasks.length === 0 ? (
            <div className="planner-empty">
              No pending tasks due today. Stay ahead or schedule a focus block!
            </div>
          ) : (
            <div className="planner-task-list">{todaysTasks.map(renderTaskRow)}</div>
          )}
        </section>

        <section className="planner-panel">
          <div className="planner-panel__header">
            <h2 className="planner-panel__title">
              <Clock size={18} />
              Upcoming Deadlines (Next 14 Days)
            </h2>
            <button
              type="button"
              className="btn btn--xs btn--ghost"
              onClick={() => onOpenTab('calendar')}
            >
              Open Calendar
            </button>
          </div>
          {upcomingDeadlines.length === 0 ? (
            <div className="planner-empty">
              No upcoming deadlines in the next 14 days.
            </div>
          ) : (
            <div className="planner-task-list">
              {upcomingDeadlines.slice(0, 6).map(renderTaskRow)}
            </div>
          )}
        </section>
      </div>

      <section className="planner-panel">
        <div className="planner-panel__header">
          <h2 className="planner-panel__title">
            <Sparkles size={18} />
            Active Goals Snapshot ({goals.length})
          </h2>
          <button
            type="button"
            className="btn btn--xs btn--ghost"
            onClick={() => onOpenTab('goals')}
          >
            Manage Goals
          </button>
        </div>
        {goals.length === 0 ? (
          <div className="planner-empty">
            No goals logged yet. Create your 2027 goals in the Goals tab.
          </div>
        ) : (
          <div className="planner-cards-grid">
            {goals.slice(0, 4).map((g) => (
              <div key={g.Goal_ID} className="planner-task-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span className={statusBadgeClass(g.Status)}>{g.Status}</span>
                  <span className="p-badge p-badge--cat">{g.Category}</span>
                </div>
                <h3 className="planner-task-card__title">{g.Goal_Title}</h3>
                <div className="planner-progress">
                  <div className="planner-progress__track">
                    <div
                      className="planner-progress__fill"
                      style={{ width: `${Math.min(100, Number(g.Progress || 0))}%` }}
                    />
                  </div>
                  <span className="planner-progress__label">{g.Progress || 0}%</span>
                </div>
                <div style={{ fontSize: '0.73rem', color: 'var(--text-soft)', fontFamily: 'var(--font-mono)' }}>
                  Target: {formatShortDate(g.Target_Date)}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
