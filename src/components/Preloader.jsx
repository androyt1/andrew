import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { isLow } from '../lib/device';

export default function Preloader({ onDone }) {
  const [count, setCount] = useState(0);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const start = performance.now();
    const duration = isLow ? 1300 : 2100;
    let raf;
    let timer;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setCount(Math.round(eased * 100));
      if (p < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        timer = setTimeout(() => setExiting(true), 220);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, []);

  return (
    <motion.div
      className="preloader"
      initial={false}
      animate={exiting ? { y: '-100%' } : { y: '0%' }}
      transition={{ duration: 1, ease: [0.76, 0, 0.24, 1] }}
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
