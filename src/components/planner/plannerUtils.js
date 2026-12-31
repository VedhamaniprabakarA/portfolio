export function getTodayStr() {
  return new Date().toISOString().slice(0, 10);
}

export function isTaskOverdue(task, todayStr = getTodayStr()) {
  if (!task || task.Status === 'Completed') return false;
  return Boolean(task.Due_Date) && task.Due_Date < todayStr;
}

export function isTaskDueToday(task, todayStr = getTodayStr()) {
  if (!task || task.Status === 'Completed') return false;
  return task.Due_Date === todayStr;
}

export function priorityBadgeClass(priority) {
  const key = String(priority || 'medium').toLowerCase();
  if (key === 'critical') return 'p-badge p-badge--critical';
  if (key === 'high') return 'p-badge p-badge--high';
  if (key === 'low') return 'p-badge p-badge--low';
  return 'p-badge p-badge--medium';
}

export function statusBadgeClass(status) {
  const key = String(status || 'not-started').toLowerCase().replace(/\s+/g, '-');
  return `p-badge p-badge--${key}`;
}

export function formatShortDate(dateStr) {
  if (!dateStr) return 'No date';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatTimestamp(isoStr) {
  if (!isoStr) return '—';
  const parsed = new Date(isoStr);
  if (Number.isNaN(parsed.getTime())) return isoStr;
  return parsed.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatMonthLabel(monthKey) {
  if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) return monthKey || 'Unscheduled';
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1, 1));
  return d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}
