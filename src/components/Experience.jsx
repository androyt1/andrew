import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import SectionLabel from './SectionLabel';
import AnimatedHeading from './AnimatedHeading';
import { experience } from '../data/resume';
import { gsap } from '../lib/gsap';

export default function Experience() {
  const [open, setOpen] = useState(0);
  const rootRef = useRef(null);

  useEffect(() => {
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
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-12%' }}
            transition={{ duration: 0.9, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          >
            Banks, commerce, and now AI products. Each role added a new layer: scale, security,
            performance, and finally intelligence. Open a role to see the detail.
          </motion.p>
        </div>

        <div className="jobs">
          {experience.map((job, i) => {
            const isOpen = open === i;
            return (
              <motion.article
                className={`job ${isOpen ? 'is-open' : ''}`}
                key={job.company}
                initial={{ opacity: 0, y: 36 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-8%' }}
                transition={{ duration: 0.8, delay: i * 0.06, ease: [0.16, 1, 0.3, 1] }}
              >
                <button
                  className="job-head"
                  data-hover
                  onClick={() => setOpen(isOpen ? -1 : i)}
                  aria-expanded={isOpen}
                >
                  <span className="job-num mono">0{i + 1}</span>
                  <span className="job-title">
                    <h3>{job.company}</h3>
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

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      className="job-body"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.6, ease: [0.76, 0, 0.24, 1] }}
                    >
                      <ul className="job-body-inner">
                        {job.bullets.map((bullet) => (
                          <li key={bullet}>{bullet}</li>
                        ))}
                      </ul>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
