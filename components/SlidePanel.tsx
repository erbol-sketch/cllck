'use client';

import type { CSSProperties } from 'react';
import type { Slide } from '@/lib/slides';

export default function SlidePanel({ slide, total }: { slide: Slide; total: number }) {
  const words = slide.title.split(' ');
  let d = 0.55; // задержка анимации, растёт по ходу текста
  const next = (step = 0.09) => {
    d += step;
    return { '--d': `${d.toFixed(2)}s` } as CSSProperties;
  };

  return (
    <section className={`panel ${slide.side === 1 ? 'panel--left' : 'panel--right'}`}>
      <span className="panel__sweep" aria-hidden />
      <div className="panel__meta" style={next(0)}>
        <span className="panel__count">
          {String(slide.id).padStart(2, '0')}
          <i>/{String(total).padStart(2, '0')}</i>
        </span>
        <span className="panel__object">{slide.object}</span>
      </div>

      <h1 className="panel__title">
        {words.map((w, i) => (
          <span className="word" key={i} style={next(0.07)}>
            <span>{w}&nbsp;</span>
          </span>
        ))}
      </h1>

      {slide.bullets && (
        <ul className="list">
          {slide.bullets.map((b, i) => (
            <li key={i} style={next()}>
              {b}
            </li>
          ))}
        </ul>
      )}

      {slide.steps && (
        <ol className="list list--steps">
          {slide.steps.map((b, i) => (
            <li key={i} style={next()}>
              <b>{i + 1}</b>
              <span>{b}</span>
            </li>
          ))}
        </ol>
      )}

      {slide.note && (
        <p className="panel__note" style={next(0.12)}>
          {slide.note}
        </p>
      )}
      {slide.source && (
        <p className="panel__source" style={next(0.1)}>
          {slide.source}
        </p>
      )}
    </section>
  );
}
