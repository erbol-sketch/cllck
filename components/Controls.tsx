'use client';

type Props = {
  index: number;
  total: number;
  onStep: (d: number) => void;
  onGo: (i: number) => void;
};

export default function Controls({ index, total, onStep, onGo }: Props) {
  return (
    <>
      <nav className="nav" aria-label="Навигация по слайдам">
        <button
          className="nav__btn"
          onClick={() => onStep(-1)}
          disabled={index === 0}
          aria-label="Назад"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>

        <ul className="dots">
          {Array.from({ length: total }).map((_, i) => (
            <li key={i}>
              <button
                className={`dot ${i === index ? 'dot--active' : ''} ${i < index ? 'dot--past' : ''}`}
                onClick={() => onGo(i)}
                aria-label={`Слайд ${i + 1}`}
              />
            </li>
          ))}
        </ul>

        <button
          className="nav__btn"
          onClick={() => onStep(1)}
          disabled={index === total - 1}
          aria-label="Вперёд"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </nav>
      <div className="hint">стрелки · колесо мыши · свайп</div>
    </>
  );
}
