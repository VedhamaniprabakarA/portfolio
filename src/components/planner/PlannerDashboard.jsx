import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Menu,
  Moon,
  Plus,
  RefreshCw,
  Sun,
  X,
} from 'lucide-react';
import { usePlanner } from '../../hooks/usePlanner';
import ActivityTracker from './ActivityTracker';
import CalendarView from './CalendarView';
import ConfirmDialog from './ConfirmDialog';
import GoalsManager from './GoalsManager';
import KanbanBoard from './KanbanBoard';
import PlannerCharts from './PlannerCharts';
import PlannerOverview from './PlannerOverview';
import PlannerSidebar from './PlannerSidebar';
import TaskManager from './TaskManager';
import TaskModal from './TaskModal';
import { formatTimestamp, getTodayStr, isTaskOverdue } from './plannerUtils';

const TAB_TITLES = {
  overview: 'Dashboard Overview',
  tasks: 'Task Manager',
  calendar: 'Calendar View',
  kanban: 'Kanban Board',
  goals: 'Goals Manager',
  activity: 'Daily Activity Tracker',
  analytics: 'Analytics & Monthly Summary',
};

export default function PlannerDashboard({ user, theme, onToggleTheme, onLogout }) {
  const planner = usePlanner();
  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [taskPreset, setTaskPreset] = useState(null);

  const [confirmState, setConfirmState] = useState(null);

  const overdueCount = planner.tasks.filter((t) =>
    isTaskOverdue(t, getTodayStr())
  ).length;

  const openNewTask = (preset = null) => {
    setEditingTask(null);
    setTaskPreset(preset);
    setTaskModalOpen(true);
  };

  const openEditTask = (task) => {
    setEditingTask(task);
    setTaskPreset(null);
    setTaskModalOpen(true);
  };

  const handleSaveTask = async (formData, existingId) => {
    if (existingId) {
      await planner.updateTask(existingId, formData);
    } else {
      await planner.createTask(formData);
    }
  };

  const handleMoveStatus = async (taskId, newStatus) => {
    const payload =
      newStatus === 'Completed'
        ? { Status: 'Completed', Progress: 100 }
        : { Status: newStatus };
    await planner.updateTask(taskId, payload);
  };

  const requestDeleteTask = (task) => {
    setConfirmState({
      title: 'Delete Task from Google Sheets?',
      message: `Are you sure you want to permanently delete "${task.Title}" (${task.Task_ID})? The matching row will be removed from Google Sheets.`,
      confirmLabel: 'Delete Task',
      action: async () => {
        await planner.deleteTask(task.Task_ID);
      },
    });
  };

  const requestDeleteGoal = (goal) => {
    setConfirmState({
      title: 'Delete Goal from Google Sheets?',
      message: `Permanently delete "${goal.Goal_Title}" (${goal.Goal_ID})?`,
      confirmLabel: 'Delete Goal',
      action: async () => {
        await planner.deleteGoal(goal.Goal_ID);
      },
    });
  };

  const requestDeleteActivity = (act) => {
    setConfirmState({
      title: 'Delete Activity Entry?',
      message: `Permanently remove "${act.Activity}" from Daily_Activity?`,
      confirmLabel: 'Delete Entry',
      action: async () => {
        await planner.deleteActivity(act.Activity_ID);
      },
    });
  };

  const runConfirm = async () => {
    if (!confirmState) return;
    try {
      await confirmState.action();
    } finally {
      setConfirmState(null);
    }
  };

  const syncLabel =
    planner.syncStatus.state === 'syncing'
      ? 'Syncing...'
      : planner.syncStatus.state === 'error'
      ? 'Sync Error'
      : planner.syncStatus.lastSyncedAt
      ? `Synced ${formatTimestamp(planner.syncStatus.lastSyncedAt)}`
      : 'Google Sheets';

  return (
    <div className="planner-shell">
      <PlannerSidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        user={user}
        overdueCount={overdueCount}
        onLogout={onLogout}
      />

      <div className="planner-main">
        <header className="planner-topbar">
          <div className="planner-topbar__left">
            <button
              type="button"
              className="icon-btn planner-mobile-toggle"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>
            <div>
              <h1 className="planner-topbar__title">{TAB_TITLES[activeTab]}</h1>
            </div>
          </div>

          <div className="planner-topbar__actions">
            <button
              type="button"
              className="planner-sync-pill"
              onClick={planner.manualSync}
              disabled={planner.syncStatus.state === 'syncing'}
              title={`Click to force sync ${planner.syncStatus.spreadsheetName}`}
            >
              <span
                className={`planner-sync-dot planner-sync-dot--${planner.syncStatus.state}`}
              />
              {planner.syncStatus.state === 'syncing' && (
                <RefreshCw size={12} className="planner-spin" />
              )}
              <span>{syncLabel}</span>
            </button>

            <button
              type="button"
              className="icon-btn"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            <button
              type="button"
              className="btn btn--sm btn--primary"
              onClick={() => openNewTask()}
            >
              <Plus size={15} />
              New Task
            </button>
          </div>
        </header>

        <main className="planner-content">
          {planner.syncStatus.state === 'error' && planner.syncStatus.error && (
            <div className="planner-alert planner-alert--error">
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ flex: 1 }}>
                <strong>Google Sheets Sync Issue:</strong> {planner.syncStatus.error}
              </div>
              <button
                type="button"
                className="btn btn--xs btn--ghost"
                onClick={planner.manualSync}
              >
                Retry
              </button>
            </div>
          )}

          {planner.loading ? (
            <div className="planner-panel" style={{ padding: 64, textAlign: 'center' }}>
              <Loader2
                size={28}
                className="planner-spin"
                style={{ color: 'var(--accent)', marginBottom: 12 }}
              />
              <div style={{ color: 'var(--text-muted)' }}>
                Loading your private planner from Google Sheets...
              </div>
            </div>
          ) : activeTab === 'overview' ? (
            <PlannerOverview
              summary={planner.summary}
              tasks={planner.tasks}
              goals={planner.goals}
              onNewTask={openNewTask}
              onEditTask={openEditTask}
              onCompleteTask={planner.completeTask}
              onOpenTab={setActiveTab}
              mutating={planner.mutating}
            />
          ) : activeTab === 'tasks' ? (
            <TaskManager
              tasks={planner.filteredTasks}
              categories={planner.categoryNames}
              filters={planner.filters}
              setFilters={planner.setFilters}
              onNewTask={openNewTask}
              onEditTask={openEditTask}
              onCompleteTask={planner.completeTask}
              onDeleteTask={requestDeleteTask}
              mutating={planner.mutating}
            />
          ) : activeTab === 'calendar' ? (
            <CalendarView
              tasks={planner.tasks}
              onEditTask={openEditTask}
              onNewTask={openNewTask}
            />
          ) : activeTab === 'kanban' ? (
            <KanbanBoard
              tasks={planner.filteredTasks}
              onMoveStatus={handleMoveStatus}
              onEditTask={openEditTask}
              onCompleteTask={planner.completeTask}
              onNewTask={openNewTask}
              mutating={planner.mutating}
            />
          ) : activeTab === 'goals' ? (
            <GoalsManager
              goals={planner.goals}
              categories={planner.categoryNames}
              onCreateGoal={planner.createGoal}
              onUpdateGoal={planner.updateGoal}
              onDeleteGoal={requestDeleteGoal}
              mutating={planner.mutating}
            />
          ) : activeTab === 'activity' ? (
            <ActivityTracker
              activities={planner.activities}
              tasks={planner.tasks}
              onCreateActivity={planner.createActivity}
              onDeleteActivity={requestDeleteActivity}
              mutating={planner.mutating}
            />
          ) : (
            <PlannerCharts
              summary={planner.summary}
              tasks={planner.tasks}
              goals={planner.goals}
            />
          )}
        </main>
      </div>

      <TaskModal
        open={taskModalOpen}
        task={editingTask}
        preset={taskPreset}
        categories={planner.categoryNames}
        onAddCategory={planner.addCategory}
        onClose={() => setTaskModalOpen(false)}
        onSave={handleSaveTask}
        mutating={planner.mutating}
      />

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title}
        message={confirmState?.message}
        confirmLabel={confirmState?.confirmLabel}
        onConfirm={runConfirm}
        onCancel={() => setConfirmState(null)}
        loading={planner.mutating}
      />

      {planner.toasts.length > 0 && (
        <div className="planner-toast-stack" role="status" aria-live="polite">
          {planner.toasts.map((toast) => (
            <div
              key={toast.id}
              className={`planner-toast planner-toast--${toast.type}`}
            >
              {toast.type === 'error' ? (
                <AlertCircle size={16} style={{ color: '#f87171', flexShrink: 0 }} />
              ) : (
                <CheckCircle2 size={16} style={{ color: 'var(--accent-2)', flexShrink: 0 }} />
              )}
              <span style={{ flex: 1 }}>{toast.message}</span>
              <button
                type="button"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-soft)',
                  cursor: 'pointer',
                  padding: 0,
                }}
                onClick={() => planner.dismissToast(toast.id)}
                aria-label="Dismiss notification"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
