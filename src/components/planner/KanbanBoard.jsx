import { useState } from 'react';
import { CheckCircle2, Pencil, Plus } from 'lucide-react';
import { TASK_STATUSES } from '../../hooks/usePlanner';
import {
  formatShortDate,
  getTodayStr,
  isTaskOverdue,
  priorityBadgeClass,
} from './plannerUtils';

export default function KanbanBoard({
  tasks,
  onMoveStatus,
  onEditTask,
  onCompleteTask,
  onNewTask,
  mutating,
}) {
  const [draggingId, setDraggingId] = useState(null);
  const [overCol, setOverCol] = useState(null);
  const today = getTodayStr();

  const handleDrop = async (targetStatus) => {
    setOverCol(null);
    if (!draggingId) return;
    const task = tasks.find((t) => t.Task_ID === draggingId);
    setDraggingId(null);
    if (!task || task.Status === targetStatus) return;
    await onMoveStatus(task.Task_ID, targetStatus);
  };

  return (
    <section className="planner-panel">
      <div className="planner-panel__header">
        <h2 className="planner-panel__title">Kanban Board (Drag &amp; Drop)</h2>
        <button
          type="button"
          className="btn btn--xs btn--primary"
          onClick={() => onNewTask()}
        >
          <Plus size={14} />
          New Task
        </button>
      </div>

      <div className="planner-kanban">
        {TASK_STATUSES.map((status) => {
          const items = tasks.filter((t) => t.Status === status);
          return (
            <div
              key={status}
              className={`planner-kanban__col ${
                overCol === status ? 'planner-kanban__col--over' : ''
              }`}
              onDragOver={(e) => {
                e.preventDefault();
                setOverCol(status);
              }}
              onDragLeave={() => setOverCol((prev) => (prev === status ? null : prev))}
              onDrop={(e) => {
                e.preventDefault();
                handleDrop(status);
              }}
            >
              <div className="planner-kanban__head">
                <span>{status}</span>
                <span className="planner-nav__badge">{items.length}</span>
              </div>

              {items.length === 0 ? (
                <div
                  style={{
                    fontSize: '0.78rem',
                    color: 'var(--text-soft)',
                    padding: '18px 8px',
                    textAlign: 'center',
                  }}
                >
                  Drop tasks here
                </div>
              ) : (
                items.map((task) => {
                  const overdue = isTaskOverdue(task, today);
                  return (
                    <div
                      key={task.Task_ID}
                      className={`planner-kanban__card ${
                        overdue ? 'planner-kanban__card--overdue' : ''
                      }`}
                      draggable={!mutating}
                      onDragStart={() => setDraggingId(task.Task_ID)}
                      onDragEnd={() => {
                        setDraggingId(null);
                        setOverCol(null);
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                        <span className={priorityBadgeClass(task.Priority)}>
                          {task.Priority}
                        </span>
                        {overdue && <span className="p-badge p-badge--overdue">Overdue</span>}
                      </div>

                      <div style={{ fontWeight: 600, fontSize: '0.86rem', lineHeight: 1.35 }}>
                        {task.Title}
                      </div>

                      <div style={{ fontSize: '0.72rem', color: 'var(--text-soft)', fontFamily: 'var(--font-mono)' }}>
                        {task.Category} • {formatShortDate(task.Due_Date)}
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

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                        <select
                          className="planner-select"
                          style={{ padding: '4px 6px', fontSize: '0.72rem', flex: 1 }}
                          value={task.Status}
                          disabled={mutating}
                          aria-label={`Change status for ${task.Title}`}
                          onChange={(e) => onMoveStatus(task.Task_ID, e.target.value)}
                        >
                          {TASK_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>

                        <div className="planner-actions-cell">
                          {task.Status !== 'Completed' && (
                            <button
                              type="button"
                              className="planner-icon-action planner-icon-action--ok"
                              onClick={() => onCompleteTask(task.Task_ID)}
                              disabled={mutating}
                              title="Mark Completed"
                            >
                              <CheckCircle2 size={13} />
                            </button>
                          )}
                          <button
                            type="button"
                            className="planner-icon-action"
                            onClick={() => onEditTask(task)}
                            title="Edit task"
                          >
                            <Pencil size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
