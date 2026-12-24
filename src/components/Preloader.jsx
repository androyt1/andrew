import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { isLow } from '../lib/device';
import { fx } from '../lib/scroll';

// Short intro: counts to 100, then leaves as soon as the hero 3D model has
// drawn its first frame. If the model is slow or WebGL is unavailable, a cap
// lets the page go anyway.
const COUNT_MS = isLow ? 600 : 900;
const MAX_WAIT_MS = 3000;

export default function Preloader({ onDone }) {
  const [count, setCount] = useState(0);
  const [counted, setCounted] = useState(false);
  const [ready, setReady] = useState(() => Boolean(fx.heroReady));
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const start = performance.now();
    let raf;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / COUNT_MS);
      const eased = 1 - Math.pow(1 - p, 3);
      setCount(Math.round(eased * 100));
      if (p < 1) raf = requestAnimationFrame(tick);
      else setCounted(true);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (fx.heroReady) {
      setReady(true);
      return undefined;
    }
    const onReady = () => setReady(true);
    const cap = setTimeout(onReady, MAX_WAIT_MS);
    window.addEventListener('hero-ready', onReady);
    return () => {
      clearTimeout(cap);
      window.removeEventListener('hero-ready', onReady);
    };
  }, []);

  useEffect(() => {
    if (!counted || !ready || exiting) return undefined;
    const t = setTimeout(() => setExiting(true), 120);
    return () => clearTimeout(t);
  }, [counted, ready, exiting]);

  return (
    <motion.div
      className="preloader"
      initial={false}
      animate={exiting ? { y: '-100%' } : { y: '0%' }}
      transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
      onAnimationComplete={() => {
        if (exiting) onDone();
      }}
    >
      <div className="preloader-top mono">
        <span>Andrew Aghoghovwia</span>
        <span>Portfolio — 2026</span>
      </div>

      <motion.div
        className="preloader-center"
        animate={exiting ? { opacity: 0, y: -40 } : { opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.76, 0, 0.24, 1] }}
      >
        <span className="preloader-kicker mono">Loading the experience</span>
        <h2 className="preloader-title">
          Frontend <em>meets</em> intelligence
        </h2>
      </motion.div>

      <div className="preloader-bottom">
        <div className="preloader-bar">
          <motion.span
            className="preloader-bar-fill"
            animate={{ scaleX: count / 100 }}
            transition={{ duration: 0.1, ease: 'linear' }}
          />
        </div>
        <span className="preloader-count">{String(count).padStart(3, '0')}</span>
      </div>
    </motion.div>
  );
}
