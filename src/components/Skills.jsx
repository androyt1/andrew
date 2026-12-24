import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import SectionLabel from './SectionLabel';
import AnimatedHeading from './AnimatedHeading';
import { skillGroups } from '../data/resume';
import { gsap } from '../lib/gsap';
import { reducedMotion } from '../lib/device';
import { reveal } from '../lib/reveal';

export default function Skills() {
  const rootRef = useRef(null);

  useEffect(() => {
    if (reducedMotion) return undefined;
    const ctx = gsap.context(() => {
      gsap.from('.skill-group', {
        y: 36,
        opacity: 0,
        duration: 0.8,
        stagger: 0.08,
        ease: 'power3.out',
        scrollTrigger: { trigger: '.skills-right', start: 'top 78%' },
      });
      gsap.from('.skill-pill', {
        y: 14,
        opacity: 0,
        duration: 0.5,
        stagger: 0.012,
        ease: 'power2.out',
        scrollTrigger: { trigger: '.skills-right', start: 'top 78%' },
      });
    }, rootRef);
    return () => ctx.revert();
  }, []);

  return (
    <section className="section skills" id="skills" ref={rootRef}>
      <SectionLabel index="04">Capabilities</SectionLabel>

      <div className="skills-grid">
        <div className="skills-left">
          <AnimatedHeading
            parts={[{ text: 'Interface' }, { em: true, text: 'plus' }, { text: 'intelligence.' }]}
          />
          <motion.p
            {...reveal(
              { opacity: 0, y: 24 },
              { opacity: 1, y: 0 },
              { once: true, margin: '-12%' },
              { duration: 0.9, delay: 0.15, ease: [0.16, 1, 0.3, 1] },
            )}
          >
            A full frontend toolkit, paired with the AI stack that turns models into products:
            retrieval, orchestration, evaluation and secure delivery.
          </motion.p>
        </div>

        <div className="skills-right">
          {skillGroups.map((group, i) => (
            <div className="skill-group" key={group.title}>
              <h3>
                <span className="mono">0{i + 1}</span>
                {group.title}
              </h3>
              <div className="skill-body">
                <div className="skill-items">
                  {group.core.map((item) => (
                    <span className="skill-pill" key={item} data-hover>
                      {item}
                    </span>
                  ))}
                </div>
                {group.also.length > 0 && (
                  <div className="skill-more">
                    <span className="skill-also mono">Also used</span>
                    <div className="skill-items">
                      {group.also.map((item) => (
                        <span className="skill-pill is-extra" key={item}>
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
