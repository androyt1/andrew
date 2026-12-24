import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import SectionLabel from './SectionLabel';
import AnimatedHeading from './AnimatedHeading';
import { experience } from '../data/resume';
import { gsap } from '../lib/gsap';
import { reducedMotion } from '../lib/device';
import { reveal } from '../lib/reveal';

export default function Experience() {
  const [open, setOpen] = useState(0);
  const rootRef = useRef(null);

  useEffect(() => {
    if (reducedMotion) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.exp-bg img',
        { yPercent: -8 },
        {
          yPercent: 8,
          ease: 'none',
          scrollTrigger: {
            trigger: rootRef.current,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        },
      );
    }, rootRef);
    return () => ctx.revert();
  }, []);

  return (
    <section className="section experience" id="experience" ref={rootRef}>
      <div className="exp-bg" aria-hidden="true">
        <img src={`${import.meta.env.BASE_URL}images/studio.jpg`} alt="" loading="lazy" decoding="async" draggable="false" />
      </div>
      <SectionLabel index="02">Experience</SectionLabel>

      <div className="exp-grid">
        <div className="exp-left">
          <AnimatedHeading parts={[{ text: 'A decade of' }, { em: true, text: 'shipping.' }]} />
          <motion.p
            {...reveal(
              { opacity: 0, y: 24 },
              { opacity: 1, y: 0 },
              { once: true, margin: '-12%' },
              { duration: 0.9, delay: 0.15, ease: [0.16, 1, 0.3, 1] },
            )}
          >
            Banks, commerce, and now AI products. Each role added a new layer: scale, security,
            performance, and finally intelligence. Open a role to see the detail.
          </motion.p>
        </div>

        <div className="jobs">
          {experience.map((job, i) => {
            const isOpen = open === i;
            const headId = `job-head-${i}`;
            const bodyId = `job-body-${i}`;
            return (
              <motion.article
                className={`job ${isOpen ? 'is-open' : ''}`}
                key={job.company}
                {...reveal(
                  { opacity: 0, y: 36 },
                  { opacity: 1, y: 0 },
                  { once: true, margin: '-8%' },
                  { duration: 0.8, delay: i * 0.06, ease: [0.16, 1, 0.3, 1] },
                )}
              >
                <h3 className="job-heading">
                  <button
                    type="button"
                    id={headId}
                    className="job-head"
                    data-hover
                    onClick={() => setOpen(isOpen ? -1 : i)}
                    aria-expanded={isOpen}
                    aria-controls={bodyId}
                  >
                    <span className="job-num mono">0{i + 1}</span>
                    <span className="job-title">
                      <span className="job-company">{job.company}</span>
                      <span className="job-role serif">{job.role}</span>
                    </span>
                    <span className="job-meta mono">
                      <span>{job.period}</span>
                      <span>{job.location}</span>
                    </span>
                    <span className="job-plus" aria-hidden="true">
                      +
                    </span>
                  </button>
                </h3>

                <div id={bodyId} className="job-panel">
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        className="job-body"
                        initial={reducedMotion ? false : { height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: reducedMotion ? 0 : 0.6, ease: [0.76, 0, 0.24, 1] }}
                      >
                        <ul className="job-body-inner">
                          {job.context && <li className="job-context">{job.context}</li>}
                          {job.bullets.map((bullet) => (
                            <li key={bullet}>{bullet}</li>
                          ))}
                        </ul>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
