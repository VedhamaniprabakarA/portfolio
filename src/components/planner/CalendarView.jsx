import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { getTodayStr, isTaskOverdue } from './plannerUtils';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function CalendarView({ tasks, onEditTask, onNewTask }) {
  const todayStr = getTodayStr();
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });

  const tasksByDate = useMemo(() => {
    const map = new Map();
    for (const task of tasks) {
      const dateKey = task.Due_Date || task.Start_Date;
      if (!dateKey) continue;
      if (!map.has(dateKey)) map.set(dateKey, []);
      map.get(dateKey).push(task);
    }
    return map;
  }, [tasks]);

  const cells = useMemo(() => {
    const first = new Date(cursor.year, cursor.month, 1);
    const startOffset = first.getDay();
    const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();
    const daysInPrev = new Date(cursor.year, cursor.month, 0).getDate();

    const list = [];
    for (let i = startOffset - 1; i >= 0; i -= 1) {
      const d = daysInPrev - i;
      const dt = new Date(cursor.year, cursor.month - 1, d);
      list.push({
        dateStr: toLocalIso(dt),
        day: d,
        inMonth: false,
      });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const dt = new Date(cursor.year, cursor.month, d);
      list.push({
        dateStr: toLocalIso(dt),
        day: d,
        inMonth: true,
      });
    }
    while (list.length % 7 !== 0) {
      const d = list.length - (startOffset + daysInMonth) + 1;
      const dt = new Date(cursor.year, cursor.month + 1, d);
      list.push({
        dateStr: toLocalIso(dt),
        day: d,
        inMonth: false,
      });
    }
    return list;
  }, [cursor]);

  const monthTitle = new Date(cursor.year, cursor.month, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  const shiftMonth = (delta) => {
    setCursor((prev) => {
      const dt = new Date(prev.year, prev.month + delta, 1);
      return { year: dt.getFullYear(), month: dt.getMonth() };
    });
  };

  const goToday = () => {
    const d = new Date();
    setCursor({ year: d.getFullYear(), month: d.getMonth() });
  };

  return (
    <section className="planner-panel">
      <div className="planner-panel__header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            className="icon-btn"
            onClick={() => shiftMonth(-1)}
            aria-label="Previous month"
          >
            <ChevronLeft size={16} />
          </button>
          <h2 className="planner-panel__title" style={{ minWidth: 160, justifyContent: 'center' }}>
            {monthTitle}
          </h2>
          <button
            type="button"
            className="icon-btn"
            onClick={() => shiftMonth(1)}
            aria-label="Next month"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn btn--xs btn--ghost" onClick={goToday}>
            Today
          </button>
          <button
            type="button"
            className="btn btn--xs btn--primary"
            onClick={() => onNewTask({ Due_Date: todayStr, Start_Date: todayStr })}
          >
            <Plus size={14} />
            Add Task
          </button>
        </div>
      </div>

      <div className="planner-cal-grid">
        {WEEKDAYS.map((day) => (
          <div key={day} className="planner-cal-weekday">
            {day}
          </div>
        ))}

        {cells.map((cell) => {
          const items = tasksByDate.get(cell.dateStr) || [];
          const isToday = cell.dateStr === todayStr;
          return (
            <div
              key={cell.dateStr}
              className={`planner-cal-cell ${
                cell.inMonth ? '' : 'planner-cal-cell--muted'
              } ${isToday ? 'planner-cal-cell--today' : ''}`}
            >
              <div className="planner-cal-day">
                <span style={{ color: isToday ? 'var(--accent)' : undefined }}>
                  {cell.day}
                </span>
                <button
                  type="button"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-soft)',
                    cursor: 'pointer',
                    padding: 0,
                  }}
                  onClick={() =>
                    onNewTask({ Due_Date: cell.dateStr, Start_Date: cell.dateStr })
                  }
                  title={`Add task due ${cell.dateStr}`}
                  aria-label={`Add task for ${cell.dateStr}`}
                >
                  <Plus size={12} />
                </button>
              </div>

              {items.slice(0, 3).map((t) => {
                const overdue = isTaskOverdue(t, todayStr);
                const done = t.Status === 'Completed';
                return (
                  <button
                    key={t.Task_ID}
                    type="button"
                    className={`planner-cal-event ${
                      done
                        ? 'planner-cal-event--done'
                        : overdue
                        ? 'planner-cal-event--overdue'
                        : ''
                    }`}
                    onClick={() => onEditTask(t)}
                    title={`${t.Title} (${t.Priority} • ${t.Status})`}
                  >
                    {t.Title}
                  </button>
                );
              })}

              {items.length > 3 && (
                <span
                  style={{
                    fontSize: '0.68rem',
                    fontFamily: 'var(--font-mono)',
                    color: 'var(--text-soft)',
                  }}
                >
                  +{items.length - 3} more
                </span>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function toLocalIso(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
