'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useProgress } from '@react-three/drei';
import { slides } from '@/lib/slides';
import SlidePanel from './SlidePanel';
import Controls from './Controls';

const Scene = dynamic(() => import('./Scene'), { ssr: false });

const LOCK_MS = 1700; // пауза между переходами, пока летит камера

export default function Presentation() {
  const [index, setIndex] = useState(0);
  const [started, setStarted] = useState(false);
  const lock = useRef(0);
  const { progress, active } = useProgress();
  const ready = !active && progress >= 100;

  // ?s=3 — открыть сразу нужный слайд (удобно для отладки)
  useEffect(() => {
    const s = Number(new URLSearchParams(window.location.search).get('s'));
    if (s >= 1 && s <= slides.length) setIndex(s - 1);
  }, []);

  useEffect(() => {
    if (ready) {
      const t = setTimeout(() => setStarted(true), 400);
      return () => clearTimeout(t);
    }
  }, [ready]);

  const go = useCallback((next: number) => {
    const now = performance.now();
    if (now - lock.current < LOCK_MS) return;
    setIndex((cur) => {
      const n = Math.max(0, Math.min(slides.length - 1, next));
      if (n !== cur) lock.current = now;
      return n;
    });
  }, []);

  const step = useCallback(
    (d: number) => {
      setIndex((cur) => {
        const n = Math.max(0, Math.min(slides.length - 1, cur + d));
        if (n !== cur) {
          const now = performance.now();
          if (now - lock.current < LOCK_MS) return cur;
          lock.current = now;
        }
        return n;
      });
    },
    []
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) {
        e.preventDefault();
        step(1);
      }
      if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) {
        e.preventDefault();
        step(-1);
      }
      if (e.key === 'Home') go(0);
      if (e.key === 'End') go(slides.length - 1);
    };
    let wheelAcc = 0;
    const onWheel = (e: WheelEvent) => {
      wheelAcc += e.deltaY;
      if (Math.abs(wheelAcc) > 60) {
        step(wheelAcc > 0 ? 1 : -1);
        wheelAcc = 0;
      }
    };
    let sy = 0;
    let sx = 0;
    const onStart = (e: TouchEvent) => {
      sy = e.touches[0].clientY;
      sx = e.touches[0].clientX;
    };
    const onEnd = (e: TouchEvent) => {
      const dy = sy - e.changedTouches[0].clientY;
      const dx = sx - e.changedTouches[0].clientX;
      const d = Math.abs(dy) > Math.abs(dx) ? dy : dx;
      if (Math.abs(d) > 50) step(d > 0 ? 1 : -1);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchstart', onStart, { passive: true });
    window.addEventListener('touchend', onEnd, { passive: true });
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onStart);
      window.removeEventListener('touchend', onEnd);
    };
  }, [step, go]);

  return (
    <main className="stage">
      <div className="canvas-wrap">
        <Scene index={index} />
      </div>

      <div className="vignette" aria-hidden />
      <div className="grain" aria-hidden />

      <div className={`loader ${started ? 'loader--done' : ''}`}>
        <div className="loader__logo">click</div>
        <div className="loader__bar">
          <span style={{ transform: `scaleX(${Math.min(progress, 100) / 100})` }} />
        </div>
        <div className="loader__pct">{Math.round(progress)}%</div>
      </div>

      {started && <SlidePanel slide={slides[index]} key={slides[index].id} total={slides.length} />}
      {started && <Controls index={index} total={slides.length} onStep={step} onGo={go} />}
    </main>
  );
}
