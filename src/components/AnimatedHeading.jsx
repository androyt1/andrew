import { Fragment, useEffect, useRef } from 'react';
import { gsap } from '../lib/gsap';
import { reducedMotion } from '../lib/device';

/**
 * GSAP split-word heading reveal.
 * parts: [{ text: 'plain words' }, { em: true, text: 'italic words' }, { br: true }]
 */
export default function AnimatedHeading({
  parts,
  className = 'display',
  start = 'top 85%',
  stagger = 0.055,
  delay = 0,
}) {
  const ref = useRef(null);

  useEffect(() => {
    if (reducedMotion) return undefined;
    const ctx = gsap.context(() => {
      const words = ref.current.querySelectorAll('.word-inner');
      gsap.from(words, {
        yPercent: 120,
        rotate: 4,
        duration: 1.1,
        delay,
        stagger,
        ease: 'power4.out',
        scrollTrigger: { trigger: ref.current, start },
      });
    }, ref);
    return () => ctx.revert();
  }, [start, stagger, delay]);

  const words = [];
  parts.forEach((part) => {
    if (part.br) {
      words.push({ br: true });
      return;
    }
    part.text.split(' ').forEach((text) => words.push({ text, em: part.em }));
  });

  return (
    <h2 className={className} ref={ref}>
      {words.map((w, i) => {
        if (w.br) return <br key={`br-${i}`} />;
        const prev = words[i - 1];
        const needSpace = i > 0 && prev && !prev.br;
        return (
          <Fragment key={`${w.text}-${i}`}>
            {needSpace ? ' ' : null}
            <span className="word">
              <span className="word-inner">{w.em ? <em>{w.text}</em> : w.text}</span>
            </span>
          </Fragment>
        );
      })}
    </h2>
  );
}
