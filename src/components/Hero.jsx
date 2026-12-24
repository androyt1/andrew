import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { profile } from '../data/resume';
import { scrollTo } from '../lib/scroll';
import { gsap } from '../lib/gsap';
import useMagnetic from '../lib/useMagnetic';
import { isLow, reducedMotion } from '../lib/device';

function Letters({ text, className, delay = 0, ready }) {
  return (
    <span className={`line ${className}`} aria-label={text}>
      {text.split('').map((ch, i) => (
        <span className="char-wrap" key={`${ch}-${i}`} aria-hidden="true">
          {reducedMotion ? (
            <span className="char">{ch}</span>
          ) : (
            <motion.span
              className="char"
              initial={{ y: '115%', rotate: 6 }}
              animate={ready ? { y: '0%', rotate: 0 } : { y: '115%', rotate: 6 }}
              transition={{ duration: 1.15, ease: [0.16, 1, 0.3, 1], delay: delay + i * 0.035 }}
            >
              {ch}
            </motion.span>
          )}
        </span>
      ))}
    </span>
  );
}

export default function Hero({ ready }) {
  const rootRef = useRef(null);
  const titleRef = useRef(null);
  const ctaRef = useMagnetic(0.3);

  useEffect(() => {
    if (!ready || reducedMotion) return;
    const ctx = gsap.context(() => {
      gsap.to('.hero-main', {
        yPercent: -12,
        opacity: 0.12,
        ease: 'none',
        scrollTrigger: { trigger: rootRef.current, start: 'top top', end: 'bottom top', scrub: true },
      });
      gsap.to('.hero-top', {
        y: -36,
        opacity: 0,
        ease: 'none',
        scrollTrigger: { trigger: rootRef.current, start: 'top top', end: '55% top', scrub: true },
      });
      gsap.to('.hero-bottom', {
        opacity: 0,
        ease: 'none',
        scrollTrigger: { trigger: rootRef.current, start: '25% top', end: '75% top', scrub: true },
      });
    }, rootRef);
    return () => ctx.revert();
  }, [ready]);

  useEffect(() => {
    if (!ready || reducedMotion) return;
    const el = titleRef.current;
    if (!el || isLow || window.matchMedia('(pointer: coarse)').matches) return;

    const xTo = gsap.quickTo(el, 'x', { duration: 0.9, ease: 'power3.out' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.9, ease: 'power3.out' });

    const move = (e) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      xTo(nx * -14);
      yTo(ny * -10);
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      window.removeEventListener('pointermove', move);
      gsap.killTweensOf(el);
    };
  }, [ready]);

  return (
    <section className="hero" id="top" ref={rootRef}>
      <div className="hero-top mono">
        {['Portfolio — 2026', 'Senior Frontend & AI Engineer'].map((item, i) => (
          <motion.span
            key={item}
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
            transition={{ duration: reducedMotion ? 0 : 0.8, delay: reducedMotion ? 0 : 0.5 + i * 0.1 }}
          >
            {item}
          </motion.span>
        ))}
        <motion.span
          className="hero-status"
          initial={reducedMotion ? false : { opacity: 0, y: 12 }}
          animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
          transition={{ duration: reducedMotion ? 0 : 0.8, delay: reducedMotion ? 0 : 0.7 }}
        >
          <i /> {profile.availability}
        </motion.span>
      </div>

      <div className="hero-main">
        <h1 className="hero-title" ref={titleRef}>
          <Letters text="ANDREW" className="title-sans" delay={0.2} ready={ready} />
          <Letters text="Aghoghovwia" className="title-serif" delay={0.42} ready={ready} />
        </h1>

        <motion.div
          className="hero-side"
          initial={reducedMotion ? false : { opacity: 0, y: 28 }}
          animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 28 }}
          transition={{ duration: reducedMotion ? 0 : 1, delay: reducedMotion ? 0 : 1.05, ease: [0.16, 1, 0.3, 1] }}
        >
          <p>
            I engineer the interface layer of AI products — fast, accessible and cinematic.
            Ten years of enterprise frontends, now paired with agentic AI, RAG and voice.
          </p>
          <div className="hero-actions">
            <button className="cta" ref={ctaRef} data-hover onClick={() => scrollTo('#work')}>
              <span>Explore selected work</span>
              <span className="cta-arrow">↘</span>
            </button>
            <a
              className="cta cta-ghost"
              href={`${import.meta.env.BASE_URL}andrew-cv.pdf`}
              download="Andrew-Aghoghovwia-CV.pdf"
              data-hover
            >
              <span>Download CV</span>
              <span className="cta-arrow">↓</span>
            </a>
          </div>
        </motion.div>
      </div>

      <motion.div
        className="hero-bottom mono"
        initial={reducedMotion ? false : { opacity: 0 }}
        animate={ready ? { opacity: 1 } : { opacity: 0 }}
        transition={{ duration: reducedMotion ? 0 : 1, delay: reducedMotion ? 0 : 1.35 }}
      >
        <button className="scroll-cue" data-hover onClick={() => scrollTo('#about')}>
          <span className="scroll-line" /> Scroll to explore
        </button>
        <div className="hero-meta">
          <a className="hero-mail" href={`mailto:${profile.email}`} data-hover>
            {profile.email}
          </a>
          <span className="hero-socials">
            {profile.socials.map((social) => (
              <a
                key={social.label}
                className="hero-social"
                href={social.url}
                target="_blank"
                rel="noreferrer"
                data-hover
              >
                {social.label} ↗
              </a>
            ))}
          </span>
          <span className="hero-loc">{profile.location}</span>
        </div>
        <span className="hero-pad" aria-hidden="true" />
      </motion.div>
    </section>
  );
}
