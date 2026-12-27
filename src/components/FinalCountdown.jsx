import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';

const R = 46;
const CIRCUMFERENCE = 2 * Math.PI * R;

/** Últimos 10 segundos: cada número entra con zoom y desenfoque, y un anillo dorado se vacía. */
export default function FinalCountdown({ n }) {
  const root = useRef(null);

  useLayoutEffect(() => {
    const intense = n <= 3;
    const ctx = gsap.context(() => {
      gsap
        .timeline()
        .fromTo(
          '.final-number',
          { scale: intense ? 2.4 : 1.7, opacity: 0, filter: 'blur(20px)' },
          { scale: 1, opacity: 1, filter: 'blur(0px)', duration: 0.5, ease: 'expo.out' },
        )
        .to('.final-number', { scale: 0.82, opacity: 0, filter: 'blur(8px)', duration: 0.32, ease: 'power2.in' }, 0.64);

      gsap.fromTo(
        '.final-ring-progress',
        { strokeDashoffset: 0 },
        { strokeDashoffset: CIRCUMFERENCE, duration: 1, ease: 'none' },
      );
      gsap.fromTo(
        '.final-ring',
        { scale: intense ? 1.08 : 1.03, opacity: 1 },
        { scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.5)' },
      );
      gsap.fromTo('.final-flash', { opacity: intense ? 0.28 : 0.1 }, { opacity: 0, duration: 0.9, ease: 'power2.out' });
    }, root);
    return () => ctx.revert();
  }, [n]);

  return (
    <div className={`final ${n <= 3 ? 'is-intense' : ''}`} ref={root} aria-live="assertive">
      <div className="final-flash" />
      <svg className="final-ring" viewBox="0 0 100 100" aria-hidden="true">
        <circle className="final-ring-track" cx="50" cy="50" r={R} />
        <circle
          className="final-ring-progress"
          cx="50"
          cy="50"
          r={R}
          strokeDasharray={CIRCUMFERENCE}
          transform="rotate(-90 50 50)"
        />
      </svg>
      <span className="final-number">{n}</span>
    </div>
  );
}
