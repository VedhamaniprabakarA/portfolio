import { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import ProjectsSection from './components/ProjectsSection';
import ExperienceSection from './components/ExperienceSection';
import SkillsSection from './components/SkillsSection';
import ContactSection from './components/ContactSection';
import Footer from './components/Footer';
import JarvisParticleIntro from './components/JarvisParticleIntro';

const AdminLogin = lazy(() => import('./pages/AdminLogin'));
const AdminPlanner = lazy(() => import('./pages/AdminPlanner'));

function PublicPortfolio({ theme, toggleTheme }) {
  return (
    <div className="app-shell">
      <div className="bg-grid" aria-hidden="true" />
      <div className="bg-glow bg-glow--1" aria-hidden="true" />
      <div className="bg-glow bg-glow--2" aria-hidden="true" />

      <JarvisParticleIntro />
      <Navbar theme={theme} onToggleTheme={toggleTheme} />
      <main>
        <Hero />
        <ProjectsSection />
        <ExperienceSection />
        <SkillsSection />
        <ContactSection />
      </main>
      <Footer />
    </div>
  );
}

function RouteFallback() {
  return (
    <div
      className="app-shell"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--text-muted)',
      }}
    >
      Loading...
    </div>
  );
}

export default function App() {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('vp-theme') || 'dark';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('vp-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={<PublicPortfolio theme={theme} toggleTheme={toggleTheme} />}
        />
        <Route
          path="/admin/login"
          element={
            <Suspense fallback={<RouteFallback />}>
              <AdminLogin theme={theme} onToggleTheme={toggleTheme} />
            </Suspense>
          }
        />
        <Route
          path="/admin/planner"
          element={
            <Suspense fallback={<RouteFallback />}>
              <AdminPlanner theme={theme} onToggleTheme={toggleTheme} />
            </Suspense>
          }
        />
        <Route path="/admin" element={<Navigate to="/admin/planner" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
