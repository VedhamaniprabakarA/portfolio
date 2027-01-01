import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  ExternalLink,
  Github,
  GraduationCap,
  MapPin,
  Orbit,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { EDUCATION, EXPERIENCE, PROFILE } from '../data/portfolioData';
import '../styles/jarvis-intro.css';

const PORTRAIT_URL = '/vedhamani-portrait.jpg';
const SESSION_KEY = 'vp-jarvis-intro-seen';

// Timeline in milliseconds
const T_ASSEMBLE_END = 3000;
const T_HOLD_END = 4700;
const T_BIO_SHOW = 5750;
const T_EXPLODE_END = 6950;
const T_AUTO_CLOSE = 9400; // Auto-close ~3.6s after bio reveal & dust flight

function easeOutExpo(t) {
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export default function JarvisParticleIntro() {
  const [open, setOpen] = useState(() => {
    try {
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        return false;
      }
      return sessionStorage.getItem(SESSION_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [closing, setClosing] = useState(false);
  const [runId, setRunId] = useState(0);
  const [phaseLabel, setPhaseLabel] = useState('INITIALIZING NANO-SWARM MATRIX...');
  const [progress, setProgress] = useState(0);
  const [showBio, setShowBio] = useState(false);

  const canvasRef = useRef(null);
  const rafRef = useRef(0);
  const imgRef = useRef(null);

  const closeOverlay = useCallback(() => {
    if (closing) return;
    try {
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      // Ignore storage errors
    }
    setClosing(true);
    window.setTimeout(() => {
      setOpen(false);
      setClosing(false);
      setShowBio(false);
      setProgress(0);
    }, 420);
  }, [closing]);

  const replaySequence = useCallback(() => {
    setClosing(false);
    setShowBio(false);
    setProgress(0);
    setPhaseLabel('INITIALIZING NANO-SWARM MATRIX...');
    setOpen(true);
    setRunId((n) => n + 1);
  }, []);

  // Keyboard Escape to dismiss
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') closeOverlay();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, closeOverlay]);

  // Canvas nano-particle engine
  useEffect(() => {
    if (!open) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return undefined;

    let cancelled = false;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const buildParticlesAndRun = (img) => {
      if (cancelled) return;

      const isMobile = width < 720;
      const maxH = Math.min(height * (isMobile ? 0.62 : 0.72), 620);
      const imgAspect = img.naturalWidth / img.naturalHeight || 0.67;
      let drawH = maxH;
      let drawW = drawH * imgAspect;
      if (drawW > width * 0.84) {
        drawW = width * 0.84;
        drawH = drawW / imgAspect;
      }

      const drawX = (width - drawW) / 2;
      const drawY = (height - drawH) / 2;
      const cx = width / 2;
      const cy = height / 2;

      // Sample pixel colors from offscreen canvas
      const sampleW = isMobile ? 128 : 184;
      const sampleH = Math.round(sampleW / imgAspect);
      const off = document.createElement('canvas');
      off.width = sampleW;
      off.height = sampleH;
      const octx = off.getContext('2d');
      octx.drawImage(img, 0, 0, sampleW, sampleH);
      const data = octx.getImageData(0, 0, sampleW, sampleH).data;

      const step = isMobile ? 2 : 2;
      const particles = [];

      for (let py = 0; py < sampleH; py += step) {
        for (let px = 0; px < sampleW; px += step) {
          const idx = (py * sampleW + px) * 4;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];

          const brightness = 0.299 * r + 0.587 * g + 0.114 * b;
          const nx = (px / sampleW - 0.5) * 2;
          const ny = (py / sampleH - 0.5) * 2;
          const distFromCenter = Math.hypot(nx * 0.95, ny * 0.9);

          // Skip pure black background outside elliptical hologram mask
          if (brightness < 14 && distFromCenter > 0.72) continue;
          if (distFromCenter > 1.08) continue;

          // Subtle probabilistic thinning in very dark outer smoke for speed
          if (brightness < 24 && Math.random() < 0.62) continue;

          const tx = drawX + (px / sampleW) * drawW;
          const ty = drawY + (py / sampleH) * drawH;

          // Scatter start position in a 3D ring / swarm around the viewport
          const angle = Math.random() * Math.PI * 2;
          const radius = Math.max(width, height) * (0.42 + Math.random() * 0.55);
          const sx = cx + Math.cos(angle) * radius;
          const sy = cy + Math.sin(angle) * radius;

          // Radial explosion velocity vector with swirl/turbulence
          const dx = tx - cx;
          const dy = ty - cy;
          const dist = Math.max(20, Math.hypot(dx, dy));
          const ux = dx / dist;
          const uy = dy / dist;
          const blast = 260 + Math.random() * 580;
          const swirl = (Math.random() - 0.5) * 220;

          // Slight edge fade alpha
          const edgeAlpha = distFromCenter > 0.85 ? Math.max(0.15, (1.08 - distFromCenter) / 0.23) : 1;

          // Brighten slightly so hologram pops on dark void
          const rr = Math.min(255, Math.round(r * 1.12 + 8));
          const gg = Math.min(255, Math.round(g * 1.14 + 10));
          const bb = Math.min(255, Math.round(b * 1.18 + 18));

          particles.push({
            tx,
            ty,
            sx,
            sy,
            x: sx,
            y: sy,
            vx: ux * blast - uy * swirl,
            vy: uy * blast + ux * swirl - Math.random() * 140,
            delay: Math.random() * 900, // staggered arrival
            explodeDelay: (dist / Math.max(drawW, drawH)) * 220 + Math.random() * 140,
            size: isMobile
              ? 1.55 + Math.random() * 1.25
              : 1.5 + Math.random() * 1.35,
            r: rr,
            g: gg,
            b: bb,
            edgeAlpha,
            color: `rgb(${rr},${gg},${bb})`,
            energyColor:
              Math.random() > 0.28
                ? `rgb(${Math.min(255, Math.round(rr * 0.4 + 40))},${Math.min(
                    255,
                    Math.round(gg * 0.5 + 165)
                  )},255)`
                : '#ffffff',
          });
        }
      }

      // Ambient drifting dust motes for depth
      const motes = Array.from({ length: isMobile ? 45 : 90 }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 0.8 + Math.random() * 1.8,
        vx: (Math.random() - 0.5) * 18,
        vy: -10 - Math.random() * 24,
        alpha: 0.2 + Math.random() * 0.5,
      }));

      const drawHudRings = (elapsed, intensity) => {
        if (intensity <= 0.01) return;
        const baseR = Math.min(drawW, drawH) * 0.56;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.globalAlpha = intensity;

        // Outer dashed arc-reactor ring
        ctx.save();
        ctx.rotate(elapsed * 0.00028);
        ctx.strokeStyle = 'rgba(0, 212, 255, 0.32)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([18, 12, 4, 12]);
        ctx.beginPath();
        ctx.arc(0, 0, baseR * 1.08, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Inner counter-rotating ring
        ctx.save();
        ctx.rotate(-elapsed * 0.00045);
        ctx.strokeStyle = 'rgba(43, 140, 255, 0.4)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([6, 10]);
        ctx.beginPath();
        ctx.arc(0, 0, baseR * 0.9, 0, Math.PI * 2);
        ctx.stroke();

        // Degree ticks
        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(142, 245, 30, 0.38)';
        for (let i = 0; i < 12; i += 1) {
          const a = (i / 12) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * baseR * 1.01, Math.sin(a) * baseR * 1.01);
          ctx.lineTo(Math.cos(a) * baseR * 1.07, Math.sin(a) * baseR * 1.07);
          ctx.stroke();
        }
        ctx.restore();

        // Arc segments
        ctx.strokeStyle = 'rgba(0, 212, 255, 0.55)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, baseR * 1.15, elapsed * 0.001, elapsed * 0.001 + 1.1);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, baseR * 1.15, elapsed * 0.001 + Math.PI, elapsed * 0.001 + Math.PI + 0.9);
        ctx.stroke();

        ctx.restore();
      };

      const startTime = performance.now();
      let bioTriggered = false;
      let autoCloseTriggered = false;
      let lastLabel = '';
      let lastPct = -1;

      const tick = (now) => {
        if (cancelled) return;
        const elapsed = now - startTime;

        ctx.clearRect(0, 0, width, height);

        // Ambient cosmic dust motes
        for (let i = 0; i < motes.length; i += 1) {
          const m = motes[i];
          m.x += m.vx * 0.016;
          m.y += m.vy * 0.016;
          if (m.y < -10) {
            m.y = height + 10;
            m.x = Math.random() * width;
          }
          ctx.fillStyle = `rgba(56, 189, 248, ${m.alpha * 0.5})`;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Update UI telemetry sparingly
        const pct = Math.min(100, Math.round((elapsed / T_AUTO_CLOSE) * 100));
        if (pct !== lastPct && pct % 2 === 0) {
          lastPct = pct;
          setProgress(pct);
        }

        let nextLabel = 'NANO-PARTICLES CONVERGING...';
        if (elapsed >= T_ASSEMBLE_END && elapsed < T_HOLD_END) {
          nextLabel = 'IDENTITY VERIFIED // VEDHAMANI PRABAKAR A';
        } else if (elapsed >= T_HOLD_END && elapsed < T_BIO_SHOW) {
          nextLabel = 'SHOCKWAVE COLLISION — DISPERSING NANO-DUST...';
        } else if (elapsed >= T_BIO_SHOW && elapsed < T_AUTO_CLOSE - 700) {
          nextLabel = 'BIO PROFILE DECRYPTED // READY';
        } else if (elapsed >= T_AUTO_CLOSE - 700) {
          nextLabel = 'ENTERING PORTFOLIO...';
        }
        if (nextLabel !== lastLabel) {
          lastLabel = nextLabel;
          setPhaseLabel(nextLabel);
        }

        if (elapsed >= T_BIO_SHOW && !bioTriggered) {
          bioTriggered = true;
          setShowBio(true);
        }

        if (elapsed >= T_AUTO_CLOSE && !autoCloseTriggered) {
          autoCloseTriggered = true;
          try {
            sessionStorage.setItem(SESSION_KEY, '1');
          } catch {
            // Ignore storage errors
          }
          setClosing(true);
          window.setTimeout(() => {
            setOpen(false);
            setClosing(false);
            setShowBio(false);
            setProgress(0);
          }, 420);
          return;
        }

        // HUD Arc Rings
        const hudIntensity =
          elapsed < T_HOLD_END
            ? 0.9
            : elapsed < T_EXPLODE_END
            ? Math.max(0.18, 0.9 - ((elapsed - T_HOLD_END) / 1400) * 0.72)
            : 0.22;
        drawHudRings(elapsed, hudIntensity);

        // Phase 2 crisp portrait blend-in behind particles so face looks ultra sharp
        if (elapsed > 2100 && elapsed < T_HOLD_END + 240) {
          let imgAlpha = 0;
          if (elapsed <= T_ASSEMBLE_END) {
            imgAlpha = easeInOutCubic((elapsed - 2100) / 900) * 0.9;
          } else if (elapsed <= T_HOLD_END) {
            imgAlpha = 0.92;
          } else {
            imgAlpha = Math.max(0, 0.92 * (1 - (elapsed - T_HOLD_END) / 240));
          }

          if (imgAlpha > 0.01) {
            ctx.save();
            ctx.beginPath();
            ctx.ellipse(cx, cy, drawW * 0.49, drawH * 0.49, 0, 0, Math.PI * 2);
            ctx.clip();
            ctx.globalAlpha = imgAlpha;
            ctx.drawImage(img, drawX, drawY, drawW, drawH);

            // Soft vignette rim so portrait blends seamlessly
            const vig = ctx.createRadialGradient(
              cx,
              cy,
              Math.min(drawW, drawH) * 0.26,
              cx,
              cy,
              Math.max(drawW, drawH) * 0.54
            );
            vig.addColorStop(0, 'rgba(3, 8, 18, 0)');
            vig.addColorStop(1, 'rgba(3, 8, 18, 0.85)');
            ctx.fillStyle = vig;
            ctx.fillRect(drawX, drawY, drawW, drawH);
            ctx.restore();
          }
        }

        // Phase 3 radial shockwave pulse
        if (elapsed >= T_HOLD_END && elapsed <= T_HOLD_END + 950) {
          const st = (elapsed - T_HOLD_END) / 950;
          const shockR = easeOutExpo(st) * Math.max(width, height) * 0.65;
          ctx.save();
          ctx.strokeStyle = `rgba(0, 212, 255, ${(1 - st) * 0.85})`;
          ctx.lineWidth = Math.max(1, (1 - st) * 14);
          ctx.beginPath();
          ctx.arc(cx, cy, shockR, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = `rgba(142, 245, 30, ${(1 - st) * 0.45})`;
          ctx.lineWidth = Math.max(1, (1 - st) * 4);
          ctx.beginPath();
          ctx.arc(cx, cy, shockR * 0.82, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Draw Nano-Particles
        for (let i = 0; i < particles.length; i += 1) {
          const p = particles[i];

          if (elapsed < T_ASSEMBLE_END) {
            const localT = Math.max(0, Math.min(1, (elapsed - p.delay) / (T_ASSEMBLE_END - p.delay)));
            const e = easeOutExpo(localT);
            // Subtle swirl spiral inward
            const swirlAng = (1 - e) * 1.45;
            const ox = p.sx - cx;
            const oy = p.sy - cy;
            const rx = cx + ox * Math.cos(swirlAng) - oy * Math.sin(swirlAng);
            const ry = cy + ox * Math.sin(swirlAng) + oy * Math.cos(swirlAng);

            const x = rx + (p.tx - rx) * e;
            const y = ry + (p.ty - ry) * e;
            const sz = p.size * (1 + (1 - e) * 0.9);
            ctx.globalAlpha = Math.min(1, 0.25 + e * 0.75) * p.edgeAlpha;
            ctx.fillStyle = localT < 0.7 ? p.energyColor : p.color;
            ctx.fillRect(x, y, sz, sz);
          } else if (elapsed < T_HOLD_END) {
            const shimmer = Math.sin(elapsed * 0.006 + i * 0.37) * 0.65;
            ctx.globalAlpha = 0.38 * p.edgeAlpha;
            ctx.fillStyle = p.color;
            ctx.fillRect(p.tx + shimmer, p.ty, p.size, p.size);
          } else if (elapsed < T_EXPLODE_END + 600) {
            const dt = Math.max(0, (elapsed - T_HOLD_END - p.explodeDelay) / 1000);
            if (dt <= 0) {
              ctx.globalAlpha = 0.9 * p.edgeAlpha;
              ctx.fillStyle = p.energyColor;
              ctx.fillRect(p.tx, p.ty, p.size * 1.2, p.size * 1.2);
            } else {
              // Dust collision flight with gentle drag and float
              const drag = 1 - Math.exp(-1.15 * dt);
              const x = p.tx + p.vx * drag * 1.25;
              const y = p.ty + p.vy * drag * 1.25 + 48 * dt * dt;
              const alpha = Math.max(0, (1 - dt / 1.85) * p.edgeAlpha);
              if (alpha > 0.02) {
                const sz = p.size * (0.7 + (1 - alpha) * 1.4);
                ctx.globalAlpha = alpha;
                ctx.fillStyle = dt < 0.32 ? p.energyColor : p.color;
                ctx.fillRect(x, y, sz, sz);
              }
            }
          }
        }
        ctx.globalAlpha = 1;

        // Phase 2 Holographic Cyan Scanline
        if (elapsed >= T_ASSEMBLE_END - 200 && elapsed <= T_HOLD_END) {
          const st = ((elapsed - (T_ASSEMBLE_END - 200)) / (T_HOLD_END - T_ASSEMBLE_END + 200));
          const scanY = drawY + st * drawH;
          const grad = ctx.createLinearGradient(0, scanY - 34, 0, scanY + 6);
          grad.addColorStop(0, 'rgba(0, 212, 255, 0)');
          grad.addColorStop(0.82, 'rgba(0, 212, 255, 0.36)');
          grad.addColorStop(1, 'rgba(255, 255, 255, 0.95)');
          ctx.fillStyle = grad;
          ctx.fillRect(drawX - 18, scanY - 34, drawW + 36, 40);
        }

        // Keep gently animating ambient dust even after bio is shown
        rafRef.current = window.requestAnimationFrame(tick);
      };

      rafRef.current = window.requestAnimationFrame(tick);
    };

    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      buildParticlesAndRun(imgRef.current);
    } else {
      const img = new Image();
      img.decoding = 'async';
      img.src = PORTRAIT_URL;
      img.onload = () => {
        imgRef.current = img;
        buildParticlesAndRun(img);
      };
      img.onerror = () => {
        setShowBio(true);
        setPhaseLabel('BIO PROFILE READY');
      };
    }

    window.addEventListener('resize', resize);
    return () => {
      cancelled = true;
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(rafRef.current);
    };
  }, [open, runId]);

  const currentRole = EXPERIENCE[0];

  return (
    <>
      {open && (
        <div
          className={`jarvis-overlay ${closing ? 'jarvis-overlay--closing' : ''}`}
          role="dialog"
          aria-modal="true"
          aria-label="J.A.R.V.I.S. Nano-Particle Bio Introduction"
        >
          <canvas ref={canvasRef} className="jarvis-canvas" aria-hidden="true" />
          <div className="jarvis-vignette" aria-hidden="true" />

          <div className="jarvis-hud-corner jarvis-hud-corner--tl" aria-hidden="true" />
          <div className="jarvis-hud-corner jarvis-hud-corner--tr" aria-hidden="true" />
          <div className="jarvis-hud-corner jarvis-hud-corner--bl" aria-hidden="true" />
          <div className="jarvis-hud-corner jarvis-hud-corner--br" aria-hidden="true" />

          <div className="jarvis-topbar">
            <div className="jarvis-telemetry">
              <span className="jarvis-pulse-dot" />
              <span>{PROFILE.name}</span>
            </div>
          </div>

          {showBio && (
            <div className="jarvis-bio-stage">
              <div className="jarvis-bio-header">
                <div className="jarvis-bio-avatar-ring">
                  <img
                    src={PORTRAIT_URL}
                    alt={PROFILE.name}
                    className="jarvis-bio-avatar"
                  />
                </div>
                <div>
                  <div className="jarvis-bio-kicker">
                    <ShieldCheck size={14} />
                    IDENTITY VERIFIED // BIO PROFILE
                  </div>
                  <h2 className="jarvis-bio-name">{PROFILE.name}</h2>
                  <p className="jarvis-bio-role">{PROFILE.role}</p>
                </div>
              </div>

              <div className="jarvis-bio-meta">
                <span className="jarvis-bio-chip">
                  <MapPin size={13} />
                  {PROFILE.location}
                </span>
                {currentRole && (
                  <span className="jarvis-bio-chip">
                    <Briefcase size={13} />
                    {currentRole.role} · {currentRole.company}
                  </span>
                )}
                <span className="jarvis-bio-chip">
                  <GraduationCap size={13} />
                  {EDUCATION.degree}
                </span>
              </div>

              <p className="jarvis-bio-summary">{PROFILE.summary}</p>

              <div className="jarvis-bio-stats">
                {PROFILE.highlights.map((item) => (
                  <div key={item.label} className="jarvis-bio-stat">
                    <div className="jarvis-bio-stat__val">{item.value}</div>
                    <div className="jarvis-bio-stat__label">{item.label}</div>
                  </div>
                ))}
              </div>

              <div className="jarvis-bio-actions">
                <button
                  type="button"
                  className="btn btn--sm btn--primary"
                  onClick={closeOverlay}
                >
                  Enter Portfolio
                  <ArrowRight size={15} />
                </button>
                <button
                  type="button"
                  className="btn btn--sm btn--ghost"
                  onClick={replaySequence}
                >
                  <RotateCcw size={14} />
                  Replay Particles
                </button>
                <a
                  href={PROFILE.github}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn--sm btn--ghost"
                >
                  <Github size={14} />
                  GitHub
                  <ExternalLink size={12} />
                </a>
                <a
                  href={PROFILE.huggingface}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn--sm btn--ghost"
                >
                  <Sparkles size={14} />
                  Hugging Face
                  <ExternalLink size={12} />
                </a>
              </div>
            </div>
          )}

          <div className="jarvis-bottombar">
            <div className="jarvis-phase-label">{phaseLabel}</div>
            <div className="jarvis-bar-track">
              <div
                className="jarvis-bar-fill"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {!open && (
        <button
          type="button"
          className="jarvis-launch-fab"
          onClick={replaySequence}
          title="Replay J.A.R.V.I.S. Nano-Particle Bio Intro"
          aria-label="Replay J.A.R.V.I.S. Nano-Particle Bio Intro"
        >
          <span className="jarvis-launch-fab__dot" />
          <Orbit size={15} style={{ color: '#00d4ff' }} />
          <span>Bio Holo</span>
        </button>
      )}
    </>
  );
}
