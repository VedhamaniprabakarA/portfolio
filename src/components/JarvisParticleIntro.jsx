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

  // Canvas nano-particle engine — tuned for locked 120+ FPS (Uint32Array rasterizer + LUT trig + SoA typed arrays)
  useEffect(() => {
    if (!open) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d', {
      alpha: true,
      desynchronized: true,
    });
    if (!ctx) return undefined;

    // Reusable 1x particle buffer canvas (composited via GPU drawImage)
    const pCanvas = document.createElement('canvas');
    const pCtx = pCanvas.getContext('2d', { alpha: true });
    if (!pCtx) return undefined;

    let cancelled = false;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let pImgData = null;
    let pBuf32 = null;

    // Fast trig lookup tables (zero Math.sin/cos per particle)
    const LUT_SIZE = 4096;
    const LUT_MASK = LUT_SIZE - 1;
    const TWO_PI = Math.PI * 2;
    const LUT_SCALE = LUT_SIZE / TWO_PI;
    const SIN_LUT = new Float32Array(LUT_SIZE);
    const COS_LUT = new Float32Array(LUT_SIZE);
    for (let i = 0; i < LUT_SIZE; i += 1) {
      const a = (i / LUT_SIZE) * TWO_PI;
      SIN_LUT[i] = Math.sin(a);
      COS_LUT[i] = Math.cos(a);
    }

    // Little-endian ABGR pixel packer for Uint32Array ImageData
    const isLittleEndian = (() => {
      const test = new Uint32Array(1);
      new Uint8Array(test.buffer)[0] = 1;
      return test[0] === 1;
    })();

    const packPixel = (r, g, b, a) =>
      isLittleEndian
        ? ((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255)
        : ((r & 255) << 24) | ((g & 255) << 16) | ((b & 255) << 8) | (a & 255);

    const resize = () => {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      pCanvas.width = width;
      pCanvas.height = height;
      pImgData = pCtx.createImageData(width, height);
      pBuf32 = new Uint32Array(pImgData.data.buffer);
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

      // Cache radial vignette gradient (zero per-frame allocation)
      const vignetteGrad = ctx.createRadialGradient(
        cx,
        cy,
        Math.min(drawW, drawH) * 0.26,
        cx,
        cy,
        Math.max(drawW, drawH) * 0.54
      );
      vignetteGrad.addColorStop(0, 'rgba(3, 8, 18, 0)');
      vignetteGrad.addColorStop(1, 'rgba(3, 8, 18, 0.85)');

      // Sample pixel colors from offscreen canvas
      const sampleW = isMobile ? 128 : 184;
      const sampleH = Math.round(sampleW / imgAspect);
      const off = document.createElement('canvas');
      off.width = sampleW;
      off.height = sampleH;
      const octx = off.getContext('2d');
      octx.drawImage(img, 0, 0, sampleW, sampleH);
      const data = octx.getImageData(0, 0, sampleW, sampleH).data;

      const step = 2;
      const tmp = [];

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

          if (brightness < 14 && distFromCenter > 0.72) continue;
          if (distFromCenter > 1.08) continue;
          if (brightness < 24 && Math.random() < 0.62) continue;

          const tx = drawX + (px / sampleW) * drawW;
          const ty = drawY + (py / sampleH) * drawH;

          const angle = Math.random() * TWO_PI;
          const radius = Math.max(width, height) * (0.42 + Math.random() * 0.55);
          const sx = cx + Math.cos(angle) * radius;
          const sy = cy + Math.sin(angle) * radius;

          const dx = tx - cx;
          const dy = ty - cy;
          const dist = Math.max(20, Math.hypot(dx, dy));
          const ux = dx / dist;
          const uy = dy / dist;
          const blast = 260 + Math.random() * 580;
          const swirl = (Math.random() - 0.5) * 220;

          const edgeAlpha = distFromCenter > 0.85 ? Math.max(0.15, (1.08 - distFromCenter) / 0.23) : 1;
          const rr = Math.min(255, Math.round(r * 1.12 + 8));
          const gg = Math.min(255, Math.round(g * 1.14 + 10));
          const bb = Math.min(255, Math.round(b * 1.18 + 18));
          const isWhite = Math.random() <= 0.28;
          const er = isWhite ? 255 : Math.min(255, Math.round(rr * 0.4 + 40));
          const eg = isWhite ? 255 : Math.min(255, Math.round(gg * 0.5 + 165));
          const eb = 255;

          tmp.push(
            tx,
            ty,
            sx - cx,
            sy - cy,
            ux * blast - uy * swirl,
            uy * blast + ux * swirl - Math.random() * 140,
            Math.random() * 900,
            (dist / Math.max(drawW, drawH)) * 220 + Math.random() * 140,
            Math.random() > 0.4 ? 2 : 1,
            edgeAlpha,
            rr,
            gg,
            bb,
            er,
            eg,
            eb
          );
        }
      }

      // Pack into Structure-of-Arrays typed arrays for L1-cache-speed 120 FPS iteration
      const count = tmp.length / 16;
      const txs = new Float32Array(count);
      const tys = new Float32Array(count);
      const oxs = new Float32Array(count);
      const oys = new Float32Array(count);
      const vxs = new Float32Array(count);
      const vys = new Float32Array(count);
      const delays = new Float32Array(count);
      const invDurations = new Float32Array(count);
      const eDelays = new Float32Array(count);
      const sizes = new Uint8Array(count);
      const edgeAlphas = new Float32Array(count);
      const cR = new Uint8Array(count);
      const cG = new Uint8Array(count);
      const cB = new Uint8Array(count);
      const eR = new Uint8Array(count);
      const eG = new Uint8Array(count);
      const eB = new Uint8Array(count);

      for (let i = 0; i < count; i += 1) {
        const o = i * 16;
        txs[i] = tmp[o];
        tys[i] = tmp[o + 1];
        oxs[i] = tmp[o + 2];
        oys[i] = tmp[o + 3];
        vxs[i] = tmp[o + 4];
        vys[i] = tmp[o + 5];
        delays[i] = tmp[o + 6];
        invDurations[i] = 1 / (T_ASSEMBLE_END - tmp[o + 6]);
        eDelays[i] = tmp[o + 7];
        sizes[i] = tmp[o + 8];
        edgeAlphas[i] = tmp[o + 9];
        cR[i] = tmp[o + 10];
        cG[i] = tmp[o + 11];
        cB[i] = tmp[o + 12];
        eR[i] = tmp[o + 13];
        eG[i] = tmp[o + 14];
        eB[i] = tmp[o + 15];
      }

      // Ambient drifting dust motes (batched single path render)
      const moteCount = isMobile ? 45 : 90;
      const mX = new Float32Array(moteCount);
      const mY = new Float32Array(moteCount);
      const mR = new Float32Array(moteCount);
      const mVX = new Float32Array(moteCount);
      const mVY = new Float32Array(moteCount);
      for (let i = 0; i < moteCount; i += 1) {
        mX[i] = Math.random() * width;
        mY[i] = Math.random() * height;
        mR[i] = 0.9 + Math.random() * 1.6;
        mVX[i] = (Math.random() - 0.5) * 18;
        mVY[i] = -10 - Math.random() * 24;
      }

      // Fast direct pixel blot into Uint32Array buffer
      const blot = (x, y, sz, r, g, b, alpha, w, h, buf) => {
        const ix = x | 0;
        const iy = y | 0;
        if (ix < 0 || iy < 0 || ix + sz > w || iy + sz > h) return;
        const a = (alpha * 255) | 0;
        if (a <= 4) return;
        const px = packPixel(r, g, b, a);
        const row = iy * w + ix;
        buf[row] = px;
        if (sz > 1) {
          buf[row + 1] = px;
          buf[row + w] = px;
          buf[row + w + 1] = px;
          if (sz > 2 && ix + 2 < w && iy + 2 < h) {
            buf[row + 2] = px;
            buf[row + w + 2] = px;
            buf[row + w * 2] = px;
            buf[row + w * 2 + 1] = px;
            buf[row + w * 2 + 2] = px;
          }
        }
      };

      const drawHudRings = (elapsed, intensity) => {
        if (intensity <= 0.01) return;
        const baseR = Math.min(drawW, drawH) * 0.56;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.globalAlpha = intensity;

        ctx.save();
        ctx.rotate(elapsed * 0.00028);
        ctx.strokeStyle = 'rgba(0, 212, 255, 0.32)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([18, 12, 4, 12]);
        ctx.beginPath();
        ctx.arc(0, 0, baseR * 1.08, 0, TWO_PI);
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.rotate(-elapsed * 0.00045);
        ctx.strokeStyle = 'rgba(43, 140, 255, 0.4)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([6, 10]);
        ctx.beginPath();
        ctx.arc(0, 0, baseR * 0.9, 0, TWO_PI);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(142, 245, 30, 0.38)';
        ctx.beginPath();
        for (let i = 0; i < 12; i += 1) {
          const a = (i / 12) * TWO_PI;
          const ca = Math.cos(a);
          const sa = Math.sin(a);
          ctx.moveTo(ca * baseR * 1.01, sa * baseR * 1.01);
          ctx.lineTo(ca * baseR * 1.07, sa * baseR * 1.07);
        }
        ctx.stroke();
        ctx.restore();

        ctx.strokeStyle = 'rgba(0, 212, 255, 0.55)';
        ctx.lineWidth = 2.5;
        const seg = elapsed * 0.001;
        ctx.beginPath();
        ctx.arc(0, 0, baseR * 1.15, seg, seg + 1.1);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, baseR * 1.15, seg + Math.PI, seg + Math.PI + 0.9);
        ctx.stroke();

        ctx.restore();
      };

      const startTime = performance.now();
      let lastNow = startTime;
      let lastUiUpdate = 0;
      let bioTriggered = false;
      let autoCloseTriggered = false;
      let lastLabel = '';
      let lastPct = -1;

      const tick = (now) => {
        if (cancelled) return;
        const elapsed = now - startTime;
        const frameDt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
        lastNow = now;

        ctx.clearRect(0, 0, width, height);

        // Delta-time scaled ambient dust motes (identical speed on 60/120/144/240Hz)
        ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
        ctx.beginPath();
        for (let i = 0; i < moteCount; i += 1) {
          let mx = mX[i] + mVX[i] * frameDt;
          let my = mY[i] + mVY[i] * frameDt;
          if (my < -10) {
            my = height + 10;
            mx = Math.random() * width;
          }
          mX[i] = mx;
          mY[i] = my;
          const mr = mR[i];
          ctx.moveTo(mx + mr, my);
          ctx.arc(mx, my, mr, 0, TWO_PI);
        }
        ctx.fill();

        // Throttle React UI state updates to ~10 Hz so 120 FPS canvas never stalls
        if (now - lastUiUpdate > 95 || elapsed >= T_AUTO_CLOSE) {
          lastUiUpdate = now;
          const pct = Math.min(100, Math.round((elapsed / T_AUTO_CLOSE) * 100));
          if (pct !== lastPct) {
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

        // Phase 2 crisp portrait blend-in behind particles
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
            ctx.ellipse(cx, cy, drawW * 0.49, drawH * 0.49, 0, 0, TWO_PI);
            ctx.clip();
            ctx.globalAlpha = imgAlpha;
            ctx.drawImage(img, drawX, drawY, drawW, drawH);
            ctx.fillStyle = vignetteGrad;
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
          ctx.arc(cx, cy, shockR, 0, TWO_PI);
          ctx.stroke();

          ctx.strokeStyle = `rgba(142, 245, 30, ${(1 - st) * 0.45})`;
          ctx.lineWidth = Math.max(1, (1 - st) * 4);
          ctx.beginPath();
          ctx.arc(cx, cy, shockR * 0.82, 0, TWO_PI);
          ctx.stroke();
          ctx.restore();
        }

        // Ultra-fast direct Uint32Array particle rasterization (<0.5ms per frame @ 120 FPS)
        if (elapsed < T_EXPLODE_END + 600 && pBuf32) {
          pBuf32.fill(0);
          const w = width;
          const h = height;
          const buf = pBuf32;

          if (elapsed < T_ASSEMBLE_END) {
            for (let i = 0; i < count; i += 1) {
              const rawT = (elapsed - delays[i]) * invDurations[i];
              const localT = rawT <= 0 ? 0 : rawT >= 1 ? 1 : rawT;
              const e = localT >= 1 ? 1 : 1 - Math.pow(2, -10 * localT);
              const lutIdx = (((1 - e) * 1.45 * LUT_SCALE) | 0) & LUT_MASK;
              const cs = COS_LUT[lutIdx];
              const sn = SIN_LUT[lutIdx];
              const ox = oxs[i];
              const oy = oys[i];
              const rx = cx + ox * cs - oy * sn;
              const ry = cy + ox * sn + oy * cs;
              const x = rx + (txs[i] - rx) * e;
              const y = ry + (tys[i] - ry) * e;
              const sz = e < 0.45 ? sizes[i] + 1 : sizes[i];
              const alpha = (0.25 + e * 0.75) * edgeAlphas[i];
              if (localT < 0.7) {
                blot(x, y, sz, eR[i], eG[i], eB[i], alpha, w, h, buf);
              } else {
                blot(x, y, sz, cR[i], cG[i], cB[i], alpha, w, h, buf);
              }
            }
          } else if (elapsed < T_HOLD_END) {
            const phase = elapsed * 0.006;
            for (let i = 0; i < count; i += 1) {
              const shimIdx = (((phase + i * 0.37) * LUT_SCALE) | 0) & LUT_MASK;
              const shimmer = SIN_LUT[shimIdx] * 0.65;
              blot(
                txs[i] + shimmer,
                tys[i],
                sizes[i],
                cR[i],
                cG[i],
                cB[i],
                0.42 * edgeAlphas[i],
                w,
                h,
                buf
              );
            }
          } else {
            const sinceExplode = elapsed - T_HOLD_END;
            for (let i = 0; i < count; i += 1) {
              const dt = (sinceExplode - eDelays[i]) * 0.001;
              if (dt <= 0) {
                blot(txs[i], tys[i], sizes[i] + 1, eR[i], eG[i], eB[i], 0.9 * edgeAlphas[i], w, h, buf);
              } else {
                const drag = 1 - Math.exp(-1.15 * dt);
                const x = txs[i] + vxs[i] * drag * 1.25;
                const y = tys[i] + vys[i] * drag * 1.25 + 48 * dt * dt;
                const alpha = (1 - dt / 1.85) * edgeAlphas[i];
                if (alpha > 0.03) {
                  const sz = alpha < 0.45 ? Math.min(3, sizes[i] + 1) : sizes[i];
                  if (dt < 0.32) {
                    blot(x, y, sz, eR[i], eG[i], eB[i], alpha, w, h, buf);
                  } else {
                    blot(x, y, sz, cR[i], cG[i], cB[i], alpha, w, h, buf);
                  }
                }
              }
            }
          }

          pCtx.putImageData(pImgData, 0, 0);
          ctx.drawImage(pCanvas, 0, 0, width, height);
        }

        // Phase 2 Holographic Cyan Scanline
        if (elapsed >= T_ASSEMBLE_END - 200 && elapsed <= T_HOLD_END) {
          const st = (elapsed - (T_ASSEMBLE_END - 200)) / (T_HOLD_END - T_ASSEMBLE_END + 200);
          const scanY = drawY + st * drawH;
          const grad = ctx.createLinearGradient(0, scanY - 34, 0, scanY + 6);
          grad.addColorStop(0, 'rgba(0, 212, 255, 0)');
          grad.addColorStop(0.82, 'rgba(0, 212, 255, 0.36)');
          grad.addColorStop(1, 'rgba(255, 255, 255, 0.95)');
          ctx.fillStyle = grad;
          ctx.fillRect(drawX - 18, scanY - 34, drawW + 36, 40);
        }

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
