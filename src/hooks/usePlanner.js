import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { plannerApi } from '../services/plannerApi';

export const DEFAULT_CATEGORIES = [
  'Career & Job Search',
  'Technical Learning',
  'AI/ML Projects',
  'Personal Projects',
  'Financial Planning',
  'Family',
  'Health & Fitness',
  'Business & Entrepreneurship',
  'Daily Tasks',
  'Long-Term Goals',
];

export const TASK_PRIORITIES = ['Critical', 'High', 'Medium', 'Low'];
export const TASK_STATUSES = ['Not Started', 'In Progress', 'Completed', 'On Hold'];
export const GOAL_STATUSES = ['Not Started', 'In Progress', 'Completed', 'On Hold', 'At Risk'];

export function usePlanner() {
  const [tasks, setTasks] = useState([]);
  const [goals, setGoals] = useState([]);
  const [activities, setActivities] = useState([]);
  const [categories, setCategories] = useState(
    DEFAULT_CATEGORIES.map((name) => ({ name, isDefault: true }))
  );
  const [summary, setSummary] = useState(null);
  const [syncStatus, setSyncStatus] = useState({
    connected: false,
    state: 'idle', // idle | syncing | synced | error
    lastSyncedAt: null,
    spreadsheetName: 'Vedhamani_2027_Personal_Planner',
    error: '',
  });

  const [loading, setLoading] = useState(true);
  const [mutating, setMutating] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [filters, setFilters] = useState({
    search: '',
    category: 'All',
    priority: 'All',
    status: 'All',
    from: '',
    to: '',
    sort: 'due_asc',
  });

  const toastSeq = useRef(0);

  const pushToast = useCallback((message, type = 'success') => {
    toastSeq.current += 1;
    const id = toastSeq.current;
    setToasts((prev) => [...prev.slice(-4), { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshSummary = useCallback(async () => {
    const res = await plannerApi.getSummary();
    setSummary(res);
    setSyncStatus({
      connected: Boolean(res.syncStatus?.connected),
      state: res.syncStatus?.connected ? 'synced' : 'error',
      lastSyncedAt: res.syncedAt || new Date().toISOString(),
      spreadsheetName: res.syncStatus?.spreadsheetName || 'Vedhamani_2027_Personal_Planner',
      error: res.syncStatus?.connected ? '' : res.syncStatus?.message || 'Sheets disconnected',
    });
    return res;
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setSyncStatus((prev) => ({ ...prev, state: 'syncing', error: '' }));
    try {
      const [tasksRes, goalsRes, actRes, catRes, sumRes] = await Promise.all([
        plannerApi.listTasks(),
        plannerApi.listGoals(),
        plannerApi.listActivities(),
        plannerApi.listCategories(),
        plannerApi.getSummary(),
      ]);

      setTasks(tasksRes.tasks || []);
      setGoals(goalsRes.goals || []);
      setActivities(actRes.activities || []);
      setCategories(catRes.categories || DEFAULT_CATEGORIES.map((name) => ({ name, isDefault: true })));
      setSummary(sumRes);
      setSyncStatus({
        connected: Boolean(sumRes.syncStatus?.connected),
        state: 'synced',
        lastSyncedAt: sumRes.syncedAt || new Date().toISOString(),
        spreadsheetName: sumRes.syncStatus?.spreadsheetName || 'Vedhamani_2027_Personal_Planner',
        error: '',
      });
    } catch (err) {
      setSyncStatus((prev) => ({
        ...prev,
        connected: false,
        state: 'error',
        error: err.message || 'Failed to sync with Google Sheets.',
      }));
      pushToast(err.message || 'Could not load planner data from Google Sheets.', 'error');
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const manualSync = useCallback(async () => {
    setSyncStatus((prev) => ({ ...prev, state: 'syncing', error: '' }));
    try {
      const sumRes = await plannerApi.forceSync();
      const [tasksRes, goalsRes, actRes, catRes] = await Promise.all([
        plannerApi.listTasks(),
        plannerApi.listGoals(),
        plannerApi.listActivities(),
        plannerApi.listCategories(),
      ]);
      setTasks(tasksRes.tasks || []);
      setGoals(goalsRes.goals || []);
      setActivities(actRes.activities || []);
      setCategories(catRes.categories || []);
      setSummary(sumRes);
      setSyncStatus({
        connected: Boolean(sumRes.syncStatus?.connected),
        state: 'synced',
        lastSyncedAt: sumRes.syncedAt || new Date().toISOString(),
        spreadsheetName: sumRes.syncStatus?.spreadsheetName || 'Vedhamani_2027_Personal_Planner',
        error: '',
      });
      pushToast('Synchronized with Google Sheets successfully.', 'success');
    } catch (err) {
      setSyncStatus((prev) => ({
        ...prev,
        connected: false,
        state: 'error',
        error: err.message || 'Sync failed.',
      }));
      pushToast(err.message || 'Google Sheets sync failed.', 'error');
    }
  }, [pushToast]);

  const createTask = useCallback(
    async (payload) => {
      if (mutating) return null;
      setMutating(true);
      setSyncStatus((prev) => ({ ...prev, state: 'syncing' }));
      try {
        const res = await plannerApi.createTask(payload);
        setTasks((prev) => [...prev, res.task]);
        await refreshSummary();
        pushToast(res.message || 'Task saved to Google Sheets.', 'success');
        return res.task;
      } catch (err) {
        setSyncStatus((prev) => ({ ...prev, state: 'error', error: err.message }));
        pushToast(err.message || 'Failed to create task.', 'error');
        throw err;
      } finally {
        setMutating(false);
      }
    },
    [mutating, pushToast, refreshSummary]
  );

  const updateTask = useCallback(
    async (taskId, payload) => {
      if (mutating) return null;
      setMutating(true);
      setSyncStatus((prev) => ({ ...prev, state: 'syncing' }));
      try {
        const res = await plannerApi.updateTask(taskId, payload);
        setTasks((prev) => prev.map((t) => (t.Task_ID === taskId ? res.task : t)));
        await refreshSummary();
        pushToast(res.message || 'Task updated in Google Sheets.', 'success');
        return res.task;
      } catch (err) {
        setSyncStatus((prev) => ({ ...prev, state: 'error', error: err.message }));
        pushToast(err.message || 'Failed to update task.', 'error');
        throw err;
      } finally {
        setMutating(false);
      }
    },
    [mutating, pushToast, refreshSummary]
  );

  const completeTask = useCallback(
    async (taskId) => {
      if (mutating) return null;
      setMutating(true);
      setSyncStatus((prev) => ({ ...prev, state: 'syncing' }));
      try {
        const res = await plannerApi.completeTask(taskId);
        setTasks((prev) => prev.map((t) => (t.Task_ID === taskId ? res.task : t)));
        await refreshSummary();
        pushToast('Task marked Completed (100%) in Google Sheets.', 'success');
        return res.task;
      } catch (err) {
        setSyncStatus((prev) => ({ ...prev, state: 'error', error: err.message }));
        pushToast(err.message || 'Failed to complete task.', 'error');
        throw err;
      } finally {
        setMutating(false);
      }
    },
    [mutating, pushToast, refreshSummary]
  );

  const deleteTask = useCallback(
    async (taskId) => {
      if (mutating) return false;
      setMutating(true);
      setSyncStatus((prev) => ({ ...prev, state: 'syncing' }));
      try {
        await plannerApi.deleteTask(taskId);
        setTasks((prev) => prev.filter((t) => t.Task_ID !== taskId));
        await refreshSummary();
        pushToast('Task deleted from Google Sheets.', 'success');
        return true;
      } catch (err) {
        setSyncStatus((prev) => ({ ...prev, state: 'error', error: err.message }));
        pushToast(err.message || 'Failed to delete task.', 'error');
        throw err;
      } finally {
        setMutating(false);
      }
    },
    [mutating, pushToast, refreshSummary]
  );

  const createGoal = useCallback(
    async (payload) => {
      if (mutating) return null;
      setMutating(true);
      try {
        const res = await plannerApi.createGoal(payload);
        setGoals((prev) => [...prev, res.goal]);
        pushToast('Goal created in Google Sheets.', 'success');
        return res.goal;
      } catch (err) {
        pushToast(err.message || 'Failed to create goal.', 'error');
        throw err;
      } finally {
        setMutating(false);
      }
    },
    [mutating, pushToast]
  );

  const updateGoal = useCallback(
    async (goalId, payload) => {
      if (mutating) return null;
      setMutating(true);
      try {
        const res = await plannerApi.updateGoal(goalId, payload);
        setGoals((prev) => prev.map((g) => (g.Goal_ID === goalId ? res.goal : g)));
        pushToast('Goal updated in Google Sheets.', 'success');
        return res.goal;
      } catch (err) {
        pushToast(err.message || 'Failed to update goal.', 'error');
        throw err;
      } finally {
        setMutating(false);
      }
    },
    [mutating, pushToast]
  );

  const deleteGoal = useCallback(
    async (goalId) => {
      if (mutating) return false;
      setMutating(true);
      try {
        await plannerApi.deleteGoal(goalId);
        setGoals((prev) => prev.filter((g) => g.Goal_ID !== goalId));
        pushToast('Goal deleted from Google Sheets.', 'success');
        return true;
      } catch (err) {
        pushToast(err.message || 'Failed to delete goal.', 'error');
        throw err;
      } finally {
        setMutating(false);
      }
    },
    [mutating, pushToast]
  );

  const createActivity = useCallback(
    async (payload) => {
      if (mutating) return null;
      setMutating(true);
      try {
        const res = await plannerApi.createActivity(payload);
        setActivities((prev) => [res.activity, ...prev]);
        pushToast('Daily activity saved to Google Sheets.', 'success');
        return res.activity;
      } catch (err) {
        pushToast(err.message || 'Failed to log activity.', 'error');
        throw err;
      } finally {
        setMutating(false);
      }
    },
    [mutating, pushToast]
  );

  const deleteActivity = useCallback(
    async (activityId) => {
      if (mutating) return false;
      setMutating(true);
      try {
        await plannerApi.deleteActivity(activityId);
        setActivities((prev) => prev.filter((a) => a.Activity_ID !== activityId));
        pushToast('Activity deleted from Google Sheets.', 'success');
        return true;
      } catch (err) {
        pushToast(err.message || 'Failed to delete activity.', 'error');
        throw err;
      } finally {
        setMutating(false);
      }
    },
    [mutating, pushToast]
  );

  const addCategory = useCallback(
    async (name) => {
      try {
        const res = await plannerApi.addCategory(name);
        setCategories((prev) => [...prev, res.category]);
        pushToast(`Category "${res.category.name}" saved.`, 'success');
        return res.category;
      } catch (err) {
        pushToast(err.message || 'Failed to add category.', 'error');
        throw err;
      }
    },
    [pushToast]
  );

  const deleteCategory = useCallback(
    async (name) => {
      try {
        await plannerApi.deleteCategory(name);
        setCategories((prev) => prev.filter((c) => c.name !== name));
        pushToast(`Category "${name}" removed.`, 'success');
      } catch (err) {
        pushToast(err.message || 'Failed to delete category.', 'error');
      }
    },
    [pushToast]
  );

  const filteredTasks = useMemo(() => {
    const search = filters.search.trim().toLowerCase();
    const list = tasks.filter((t) => {
      if (filters.category !== 'All' && t.Category !== filters.category) return false;
      if (filters.priority !== 'All' && t.Priority !== filters.priority) return false;
      if (filters.status !== 'All' && t.Status !== filters.status) return false;
      if (filters.from && (!t.Due_Date || t.Due_Date < filters.from)) return false;
      if (filters.to && (!t.Due_Date || t.Due_Date > filters.to)) return false;
      if (search) {
        const hay = `${t.Task_ID} ${t.Title} ${t.Description} ${t.Category} ${t.Notes}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    const pRank = { Critical: 0, High: 1, Medium: 2, Low: 3 };
    return [...list].sort((a, b) => {
      switch (filters.sort) {
        case 'due_desc':
          return (b.Due_Date || '').localeCompare(a.Due_Date || '');
        case 'priority_asc':
          return (pRank[a.Priority] ?? 9) - (pRank[b.Priority] ?? 9);
        case 'priority_desc':
          return (pRank[b.Priority] ?? 9) - (pRank[a.Priority] ?? 9);
        case 'progress_desc':
          return Number(b.Progress || 0) - Number(a.Progress || 0);
        case 'updated_desc':
          return (b.Updated_At || '').localeCompare(a.Updated_At || '');
        case 'due_asc':
        default: {
          const ad = a.Due_Date || '9999-12-31';
          const bd = b.Due_Date || '9999-12-31';
          if (ad !== bd) return ad.localeCompare(bd);
          return (pRank[a.Priority] ?? 9) - (pRank[b.Priority] ?? 9);
        }
      }
    });
  }, [tasks, filters]);

  const categoryNames = useMemo(() => categories.map((c) => c.name), [categories]);

  return {
    tasks,
    filteredTasks,
    goals,
    activities,
    categories,
    categoryNames,
    summary,
    syncStatus,
    loading,
    mutating,
    filters,
    setFilters,
    toasts,
    dismissToast,
    pushToast,
    manualSync,
    createTask,
    updateTask,
    completeTask,
    deleteTask,
    createGoal,
    updateGoal,
    deleteGoal,
    createActivity,
    deleteActivity,
    addCategory,
    deleteCategory,
  };
}
