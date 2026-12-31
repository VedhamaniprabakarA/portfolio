import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Moon, Sun, Menu, X, Lock } from 'lucide-react';
import { PROFILE } from '../data/portfolioData';

const NAV_LINKS = [
  { id: 'projects', label: 'Projects' },
  { id: 'experience', label: 'Experience' },
  { id: 'skills', label: 'Skills' },
  { id: 'contact', label: 'Contact' },
];

export default function Navbar({ theme, onToggleTheme }) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeId, setActiveId] = useState('');

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const sections = NAV_LINKS.map((l) => document.getElementById(l.id)).filter(
      Boolean
    );
    if (!sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (window.scrollY < 160) {
          setActiveId('');
          return;
        }
        const visible = entries.find((e) => e.isIntersecting);
        if (visible) {
          setActiveId(visible.target.id);
        }
      },
      { rootMargin: '-35% 0px -50% 0px' }
    );

    const handleTopReset = () => {
      if (window.scrollY < 160) setActiveId('');
    };

    sections.forEach((sec) => observer.observe(sec));
    window.addEventListener('scroll', handleTopReset, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', handleTopReset);
    };
  }, []);

  return (
    <header className={`navbar ${scrolled ? 'navbar--scrolled' : ''}`}>
      <div className="container navbar__inner">
        <a href="#top" className="brand" aria-label="Go to top">
          <span className="brand__icon">
            <img src="/logo.jpg" alt="Vedhamani logo" className="brand__logo" />
          </span>
          <span className="brand__text">
            {PROFILE.shortName.toLowerCase()}
            <span className="brand__accent">.dev</span>
          </span>
        </a>

        <nav className="nav-links" aria-label="Primary">
          {NAV_LINKS.map((link) => (
            <a
              key={link.id}
              href={`#${link.id}`}
              className={`nav-links__item ${
                activeId === link.id ? 'nav-links__item--active' : ''
              }`}
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="navbar__actions">
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          <a href="#contact" className="btn btn--sm btn--primary desktop-only">
            Hire / Connect
          </a>

          <Link
            to="/admin/login"
            className="icon-btn desktop-only"
            aria-label="Owner Sign In"
            title="Owner Sign In"
          >
            <Lock size={16} />
          </Link>

          <button
            type="button"
            className="icon-btn mobile-only"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="mobile-menu">
          {NAV_LINKS.map((link) => (
            <a
              key={link.id}
              href={`#${link.id}`}
              className="mobile-menu__link"
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </a>
          ))}
          <a
            href="#contact"
            className="btn btn--primary mobile-menu__cta"
            onClick={() => setMenuOpen(false)}
          >
            Hire / Connect
          </a>
          <Link
            to="/admin/login"
            className="btn btn--ghost mobile-menu__cta"
            onClick={() => setMenuOpen(false)}
          >
            <Lock size={15} />
            Owner Sign In
          </Link>
        </div>
      )}
    </header>
  );
}
