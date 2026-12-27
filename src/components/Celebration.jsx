import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';

/** Divide el mensaje en palabras y letras para animarlas una por una. */
function SplitText({ text }) {
  return text.split(/(\s+)/).map((word, wi) =>
    /^\s+$/.test(word) ? (
      ' '
    ) : (
      <span className="cel-word" key={wi}>
        {Array.from(word).map((ch, ci) => (
          <span className="cel-char" key={ci}>
            {ch}
          </span>
        ))}
      </span>
    ),
  );
}

export default function Celebration({ message, year }) {
  const root = useRef(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline();
      tl.fromTo('.cel-flash', { opacity: 0.9 }, { opacity: 0, duration: 1.4, ease: 'power2.out' })
        .from(
          '.cel-char',
          { yPercent: 70, opacity: 0, rotateX: -80, filter: 'blur(14px)', duration: 1.2, ease: 'expo.out', stagger: 0.055 },
          0.15,
        )
        .from('.cel-rule', { scaleX: 0, duration: 1.4, ease: 'expo.inOut' }, '-=0.8')
        .from('.cel-year', { opacity: 0, y: 20, letterSpacing: '0.1em', duration: 1.8, ease: 'power3.out' }, '-=1');

      // Destello dorado que recorre las letras una y otra vez (se crea dentro del contexto para limpiarlo).
      gsap.to('.cel-char', {
        color: '#fffaf0',
        textShadow: '0 0 0.35em rgba(255, 221, 150, 0.95)',
        duration: 0.45,
        ease: 'sine.inOut',
        delay: tl.duration(),
        stagger: { each: 0.06, repeat: -1, yoyo: true, repeatDelay: 2.6 },
      });
    }, root);
    return () => ctx.revert();
  }, [message, year]);

  return (
    <div className="celebration" ref={root} aria-live="assertive">
      <div className="cel-flash" />
      <h1 className="cel-message">
        <SplitText text={message} />
      </h1>
      <span className="cel-rule" />
      <p className="cel-year">{year}</p>
    </div>
  );
}
