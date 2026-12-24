import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import SectionLabel from './SectionLabel';
import AnimatedHeading from './AnimatedHeading';
import SectionScene from '../scene/SectionScene';
import { profile, stats, education } from '../data/resume';
import { gsap } from '../lib/gsap';
import { reducedMotion } from '../lib/device';
import { reveal } from '../lib/reveal';

function CountUp({ value }) {
  const ref = useRef(null);

  useEffect(() => {
    if (reducedMotion) return undefined;
    const el = ref.current;
    const match = value.match(/^(\D*)(\d+)(\D*)$/);
    if (!el || !match) return;
    const [, prefix, num, suffix] = match;
    const target = Number(num);
    el.textContent = `${prefix}0${suffix}`;

    const obj = { val: 0 };
    const ctx = gsap.context(() => {
      gsap.to(obj, {
        val: target,
        duration: 1.8,
        ease: 'power2.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        onUpdate: () => {
          el.textContent = `${prefix}${Math.round(obj.val)}${suffix}`;
        },
      });
    });
    return () => ctx.revert();
  }, [value]);

  return (
    <div className="stat-value" ref={ref}>
      {value}
    </div>
  );
}

const fadeUp = (delay = 0) =>
  reveal(
    { opacity: 0, y: 44 },
    { opacity: 1, y: 0 },
    { once: true, margin: '-12%' },
    { duration: 0.9, delay, ease: [0.16, 1, 0.3, 1] },
  );

export default function About() {
  return (
    <section className="section about" id="about">
      <SectionScene variant="desk" className="about-scene" />
      <SectionLabel index="01">About</SectionLabel>

      <div className="about-head">
        <div className="about-lead">
          <AnimatedHeading
            parts={[{ text: 'Ten years of building interfaces that feel' }, { em: true, text: 'alive.' }]}
          />
          <motion.figure className="about-portrait" {...fadeUp(0.15)}>
            <img
              src={`${import.meta.env.BASE_URL}images/andrew.jpg`}
              alt="Portrait of Andrew Aghoghovwia wearing glasses and a denim jacket"
              width="720"
              height="900"
              loading="lazy"
              decoding="async"
              draggable="false"
            />
            <figcaption>
              <span className="p-name">Andrew Aghoghovwia</span>
              <span className="p-loc mono">Carshalton, London, UK</span>
            </figcaption>
          </motion.figure>
        </div>

        <motion.div className="about-right" {...fadeUp(0.1)}>
          <p>{profile.summary}</p>
          <p>
            From HSBC’s banking platforms to voice-enabled RAG assistants, I care about the whole
            experience: architecture, motion, accessibility and the milliseconds between a question
            and its answer.
          </p>
        </motion.div>
      </div>

      <div className="about-stats">
        {stats.map((stat) => (
          <div className="stat" key={stat.label}>
            <CountUp value={stat.value} />
            <div className="stat-label">{stat.label}</div>
          </div>
        ))}
      </div>

      <motion.div className="about-edu" {...fadeUp(0.1)}>
        {education.map((item) => (
          <div className="edu-item" key={item.title}>
            <div className="edu-title">{item.title}</div>
            <div className="edu-place">{item.place}</div>
          </div>
        ))}
      </motion.div>
    </section>
  );
}
