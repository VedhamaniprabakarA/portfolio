import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import PlannerDashboard from '../components/planner/PlannerDashboard';
import { plannerApi, setUnauthorizedHandler } from '../services/plannerApi';
import '../styles/planner.css';

export default function AdminPlanner({ theme, onToggleTheme }) {
  const navigate = useNavigate();
  const [authState, setAuthState] = useState({
    loading: true,
    authenticated: false,
    user: null,
  });

  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow, noarchive';
    document.head.appendChild(meta);
    const prevTitle = document.title;
    document.title = 'Personal Planner 2027 — Private';

    return () => {
      document.title = prevTitle;
      meta.remove();
    };
  }, []);

  useEffect(() => {
    let active = true;

    setUnauthorizedHandler(() => {
      if (active) {
        navigate('/admin/login?error=session_expired', { replace: true });
      }
    });

    plannerApi
      .getSession()
      .then((res) => {
        if (!active) return;
        if (!res.authenticated) {
          navigate('/admin/login', { replace: true });
          return;
        }
        setAuthState({
          loading: false,
          authenticated: true,
          user: res.user,
        });
      })
      .catch(() => {
        if (active) {
          navigate('/admin/login', { replace: true });
        }
      });

    return () => {
      active = false;
      setUnauthorizedHandler(null);
    };
  }, [navigate]);

  const handleLogout = async () => {
    try {
      await plannerApi.logout();
    } finally {
      navigate('/admin/login', { replace: true });
    }
  };

  if (authState.loading) {
    return (
      <div className="app-shell">
        <div className="bg-grid" aria-hidden="true" />
        <div className="planner-loading-screen">
          <Loader2 size={28} className="planner-spin" style={{ color: 'var(--accent)' }} />
          <span>Verifying private session...</span>
        </div>
      </div>
    );
  }

  if (!authState.authenticated) {
    return null;
  }

  return (
    <div className="app-shell">
      <div className="bg-grid" aria-hidden="true" />
      <PlannerDashboard
        user={authState.user}
        theme={theme}
        onToggleTheme={onToggleTheme}
        onLogout={handleLogout}
      />
    </div>
  );
}
