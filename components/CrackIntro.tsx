'use client';

import { useEffect, useRef, useState } from 'react';

const IMAGE = '/intro.jpg';
const MIN_MS = 4200; // минимум времени «растрескивания», даже если модель загрузилась мгновенно

type Props = { progress: number; ready: boolean; onShatter: () => void };
type Crack = { pts: [number, number][]; t0: number; dur: number; w: number };
type Shard = { p: number[]; cx: number; cy: number; delay: number; vx: number; vy: number; vr: number; zs: number };

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export default function CrackIntro({ progress, ready, onShatter }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pctRef = useRef<HTMLDivElement>(null);
  const live = useRef({ progress, ready });
  live.current = { progress, ready };
  const cb = useRef(onShatter);
  cb.current = onShatter;
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const wrap = wrapRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    const r = rng(11);

    let W = 0, H = 0, dpr = 1, cx = 0, cy = 0;
    let off: HTMLCanvasElement | null = null;
    let cracks: Crack[] = [];
    let shards: Shard[] = [];
    let phase: 'load' | 'shatter' = 'load';
    let shown = 0, hold = 0, shT = 0, called = false;
    const t0 = performance.now();
    let last = t0;
    let raf = 0;

    const img = new Image();

    // ---------- трещины ----------
    const makeCracks = () => {
      const out: Crack[] = [];
      const maxD = Math.hypot(W, H);
      const grow = (x: number, y: number, ang: number, len: number, depth: number, s0: number, dur: number) => {
        const pts: [number, number][] = [[x, y]];
        const step = 16 + r() * 14;
        const n = Math.max(2, Math.floor(len / step));
        let a = ang;
        for (let i = 1; i <= n; i++) {
          a += (r() - 0.5) * 0.7;
          x += Math.cos(a) * step;
          y += Math.sin(a) * step;
          pts.push([x, y]);
          if (depth < 3 && r() < 0.16) {
            const side = r() < 0.5 ? -1 : 1;
            grow(x, y, a + side * (0.5 + r() * 0.8), len * (0.25 + r() * 0.3), depth + 1, s0 + dur * (i / n), dur * 0.7);
          }
        }
        out.push({ pts, t0: s0, dur, w: 2.4 - depth * 0.55 });
      };
      const main = 16;
      for (let k = 0; k < main; k++) {
        grow(cx, cy, (k / main) * Math.PI * 2 + (r() - 0.5) * 0.5, maxD * (0.3 + r() * 0.35), 0, r() * 0.25, 0.45);
      }
      return out;
    };

    const drawCracks = (p: number) => {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const c of cracks) {
        const f = Math.min(1, Math.max(0, (p - c.t0) / c.dur));
        if (f <= 0) continue;
        const total = (c.pts.length - 1) * f;
        const full = Math.floor(total);
        const frac = total - full;
        const path = () => {
          ctx.beginPath();
          ctx.moveTo(c.pts[0][0], c.pts[0][1]);
          for (let i = 1; i <= full; i++) ctx.lineTo(c.pts[i][0], c.pts[i][1]);
          if (full < c.pts.length - 1) {
            const a = c.pts[full], b = c.pts[full + 1];
            ctx.lineTo(a[0] + (b[0] - a[0]) * frac, a[1] + (b[1] - a[1]) * frac);
          }
        };
        path();
        ctx.strokeStyle = 'rgba(0,0,0,.55)';
        ctx.lineWidth = c.w + 2.5;
        ctx.stroke();
        path();
        ctx.strokeStyle = 'rgba(255,255,255,.9)';
        ctx.lineWidth = c.w * 0.6;
        ctx.shadowColor = 'rgba(120,190,255,.9)';
        ctx.shadowBlur = 8;
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
    };

    // ---------- осколки ----------
    const makeShards = () => {
      const cell = Math.max(70, Math.round(Math.max(W, H) / 15));
      const cols = Math.ceil(W / cell), rows = Math.ceil(H / cell);
      const cw = W / cols, ch = H / rows;
      const P: [number, number][][] = [];
      for (let j = 0; j <= rows; j++) {
        P[j] = [];
        for (let i = 0; i <= cols; i++) {
          let x = i * cw, y = j * ch;
          if (i > 0 && i < cols) x += (r() - 0.5) * cw * 0.6;
          if (j > 0 && j < rows) y += (r() - 0.5) * ch * 0.6;
          P[j][i] = [x, y];
        }
      }
      const tris: number[][] = [];
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const a = P[j][i], b = P[j][i + 1], c = P[j + 1][i + 1], d = P[j + 1][i];
          if (r() < 0.5) {
            tris.push([...a, ...b, ...c]);
            tris.push([...a, ...c, ...d]);
          } else {
            tris.push([...a, ...b, ...d]);
            tris.push([...b, ...c, ...d]);
          }
        }
      }
      const maxDist = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy));
      return tris.map((p): Shard => {
        const sx = (p[0] + p[2] + p[4]) / 3, sy = (p[1] + p[3] + p[5]) / 3;
        let dx = sx - cx, dy = sy - cy;
        const d = Math.hypot(dx, dy) || 1;
        dx /= d; dy /= d;
        const sp = 380 + r() * 800;
        return {
          p, cx: sx, cy: sy,
          delay: (d / maxDist) * 0.35,
          vx: dx * sp,
          vy: dy * sp - (150 + r() * 350),
          vr: (r() - 0.5) * 9,
          zs: r() * 0.9 - 0.2,
        };
      });
    };

    const drawShard = (s: Shard, t: number) => {
      let ox = 0, oy = 0, rot = 0, sc = 1, al = 1;
      if (t > 0) {
        ox = s.vx * t;
        oy = s.vy * t + 0.5 * 1900 * t * t;
        rot = s.vr * t;
        sc = Math.max(0.2, 1 + s.zs * t);
        al = 1 - Math.min(1, Math.max(0, (t - 0.8) / 0.9));
      }
      if (al <= 0) return;
      ctx.save();
      ctx.globalAlpha = al;
      ctx.translate(s.cx + ox, s.cy + oy);
      ctx.rotate(rot);
      ctx.scale(sc, sc);
      ctx.beginPath();
      for (let k = 0; k < 3; k++) {
        const x = (s.p[k * 2] - s.cx) * 1.03, y = (s.p[k * 2 + 1] - s.cy) * 1.03;
        if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(off!, -s.cx, -s.cy, W, H);
      if (t > 0) {
        ctx.strokeStyle = 'rgba(255,255,255,.5)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.restore();
    };

    // ---------- подготовка ----------
    const build = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      off = document.createElement('canvas');
      off.width = canvas.width;
      off.height = canvas.height;
      const o = off.getContext('2d')!;
      const sc = Math.max(off.width / img.width, off.height / img.height); // «cover»
      const dw = img.width * sc, dh = img.height * sc;
      o.drawImage(img, (off.width - dw) / 2, (off.height - dh) / 2, dw, dh);
      cx = W * 0.5;
      cy = H * 0.46;
      cracks = makeCracks();
      shards = makeShards();
    };

    img.onload = build;
    img.src = IMAGE;
    const onResize = () => { if (phase === 'load' && img.complete) build(); };
    window.addEventListener('resize', onResize);

    // ---------- цикл ----------
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!off) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      if (phase === 'load') {
        const { progress: pr, ready: rd } = live.current;
        const real = rd ? 1 : Math.min(pr, 99) / 100;
        const target = Math.min(real, (now - t0) / MIN_MS, 1);
        shown += (target - shown) * Math.min(1, dt * 5);
        if (target >= 1 && shown > 0.994) shown = 1;
        if (pctRef.current) pctRef.current.textContent = Math.round(shown * 100) + '%';

        ctx.save();
        if (shown >= 1) {
          hold += dt;
          const k = Math.min(1, hold / 0.5) * 6; // дрожь перед взрывом
          ctx.translate((Math.random() - 0.5) * k, (Math.random() - 0.5) * k);
        }
        ctx.drawImage(off, 0, 0, W, H);
        drawCracks(shown * 1.05);
        ctx.restore();

        if (hold > 0.55) {
          phase = 'shatter';
          wrap.style.background = 'transparent';
          if (pctRef.current) pctRef.current.style.opacity = '0';
        }
      } else {
        shT += dt;
        ctx.save();
        if (shT < 0.3) {
          const k = (1 - shT / 0.3) * 14;
          ctx.translate((Math.random() - 0.5) * k, (Math.random() - 0.5) * k);
        }
        for (const s of shards) drawShard(s, shT - s.delay);
        ctx.restore();
        if (shT < 0.18) {
          ctx.fillStyle = `rgba(255,255,255,${0.55 * (1 - shT / 0.18)})`;
          ctx.fillRect(0, 0, W, H);
        }
        if (!called && shT > 0.5) {
          called = true;
          cb.current(); // запускаем презентацию
        }
        if (shT > 2.8) {
          cancelAnimationFrame(raf);
          setGone(true);
        }
      }
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  if (gone) return null;
  return (
    <div className="intro" ref={wrapRef}>
      <canvas ref={canvasRef} />
      <div className="intro__pct" ref={pctRef}>0%</div>
    </div>
  );
}