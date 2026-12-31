import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Lock,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { plannerApi } from '../services/plannerApi';
import '../styles/planner.css';

const ERROR_MESSAGES = {
  unauthorized:
    'Access denied. This Google account is not on the authorized owner allowlist.',
  invalid_state:
    'Security verification failed or expired. Please try signing in again.',
  oauth_cancelled: 'Google sign-in was cancelled.',
  oauth_failed:
    'Could not complete Google authentication. Verify your OAuth configuration and try again.',
  rate_limited:
    'Too many sign-in attempts. Please wait a few minutes and try again.',
  config_error:
    'Authentication is not yet configured on the server. Please complete the server environment setup and try again.',
  session_expired: 'Your private session has expired. Please sign in again.',
};

export default function AdminLogin({ theme, onToggleTheme }) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);
  const [serverConfigured, setServerConfigured] = useState(true);

  const errorCode = searchParams.get('error') || '';
  const errorMessage = ERROR_MESSAGES[errorCode] || '';

  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow, noarchive';
    document.head.appendChild(meta);
    const prevTitle = document.title;
    document.title = 'Private Access — Sign In';

    return () => {
      document.title = prevTitle;
      meta.remove();
    };
  }, []);

  useEffect(() => {
    let active = true;
    plannerApi
      .getSession()
      .then((res) => {
        if (!active) return;
        if (res.authenticated) {
          navigate('/admin/planner', { replace: true });
          return;
        }
        setServerConfigured(res.configured !== false);
        setChecking(false);
      })
      .catch(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [navigate]);

  const handleGoogleSignIn = () => {
    window.location.href = '/api/auth/login?returnTo=/admin/planner';
  };

  return (
    <div className="planner-auth-page">
      <div className="bg-grid" aria-hidden="true" />
      <div className="bg-glow bg-glow--1" aria-hidden="true" />
      <div className="bg-glow bg-glow--2" aria-hidden="true" />

      <div className="planner-auth-topbar">
        <Link to="/" className="btn btn--xs btn--ghost">
          <ArrowLeft size={14} />
          Portfolio
        </Link>

        <button
          type="button"
          className="icon-btn"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
        </button>
      </div>

      <div className="planner-auth-card">
        <div className="planner-auth-shield" aria-hidden="true">
          <ShieldCheck size={28} />
        </div>

        <h1 className="planner-auth-title">Private Planner Access</h1>
        <p className="planner-auth-subtitle">
          Restricted owner-only workspace. Authenticate with your authorized
          Google account (2-Step Verification enforced by Google).
        </p>

        {errorMessage && (
          <div className="planner-alert planner-alert--error" role="alert">
            <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{errorMessage}</span>
          </div>
        )}

        {!serverConfigured && !errorMessage && (
          <div className="planner-alert planner-alert--warn" role="status">
            <KeyRound size={17} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              Server OAuth environment variables are not configured yet. Add them
              in Vercel (or <code>.env.local</code>) to enable Google sign-in.
            </span>
          </div>
        )}

        <button
          type="button"
          className="planner-google-btn"
          onClick={handleGoogleSignIn}
          disabled={checking}
        >
          <GoogleIcon />
          <span>{checking ? 'Checking session...' : 'Continue with Google'}</span>
        </button>

        <div className="planner-auth-features">
          <div className="planner-auth-feature">
            <CheckCircle2 size={14} />
            <span>OAuth 2.0 + PKCE</span>
          </div>
          <div className="planner-auth-feature">
            <CheckCircle2 size={14} />
            <span>Google 2FA Account</span>
          </div>
          <div className="planner-auth-feature">
            <Lock size={14} />
            <span>HttpOnly Encrypted Cookie</span>
          </div>
          <div className="planner-auth-feature">
            <ShieldCheck size={14} />
            <span>Strict Email Allowlist</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}
