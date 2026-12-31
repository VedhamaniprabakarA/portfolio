import {
  Activity,
  BarChart3,
  Calendar,
  CheckSquare,
  Columns3,
  LayoutDashboard,
  Lock,
  LogOut,
  Target,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'kanban', label: 'Kanban Board', icon: Columns3 },
  { id: 'goals', label: 'Goals', icon: Target },
  { id: 'activity', label: 'Daily Activity', icon: Activity },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
];

export default function PlannerSidebar({
  activeTab,
  onSelectTab,
  open,
  onClose,
  user,
  overdueCount,
  onLogout,
}) {
  const initial = (user?.name || user?.email || 'V').charAt(0).toUpperCase();

  return (
    <>
      {open && (
        <div
          className="planner-mobile-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside className={`planner-sidebar ${open ? 'planner-sidebar--open' : ''}`}>
        <div className="planner-sidebar__brand">
          <div className="planner-sidebar__logo" aria-hidden="true">
            <Lock size={18} />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="planner-sidebar__brand-title">Personal Planner</div>
            <div className="planner-sidebar__brand-sub">PRIVATE • 2027</div>
          </div>
          <button
            type="button"
            className="icon-btn planner-mobile-toggle"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <X size={16} />
          </button>
        </div>

        <nav className="planner-nav" aria-label="Planner sections">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`planner-nav__item ${
                  active ? 'planner-nav__item--active' : ''
                }`}
                onClick={() => {
                  onSelectTab(item.id);
                  onClose();
                }}
              >
                <Icon size={17} />
                <span>{item.label}</span>
                {item.id === 'tasks' && overdueCount > 0 && (
                  <span className="planner-nav__badge planner-nav__badge--danger">
                    {overdueCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="planner-sidebar__footer">
          <div className="planner-user-chip">
            {user?.picture ? (
              <img src={user.picture} alt={user.name || 'User'} referrerPolicy="no-referrer" />
            ) : (
              <span className="planner-user-avatar">{initial}</span>
            )}
            <div className="planner-user-meta">
              <div className="planner-user-name">{user?.name || 'Authorized Owner'}</div>
              <div className="planner-user-email">{user?.email || ''}</div>
            </div>
          </div>

          <button
            type="button"
            className="btn btn--sm btn--ghost btn--full"
            onClick={onLogout}
          >
            <LogOut size={15} />
            Sign Out Securely
          </button>
        </div>
      </aside>
    </>
  );
}
