import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { scrollTo } from '../lib/scroll';
import { profile } from '../data/resume';
import useMagnetic from '../lib/useMagnetic';

const links = [
  { label: 'About', href: '#about' },
  { label: 'Experience', href: '#experience' },
  { label: 'Work', href: '#work' },
  { label: 'Contact', href: '#contact' },
];

export default function Nav({ ready }) {
  const ctaRef = useMagnetic(0.25);
  const [open, setOpen] = useState(false);
  const toggleRef = useRef(null);
  const firstLinkRef = useRef(null);

  const go = (e, href) => {
    e.preventDefault();
    setOpen(false);
    scrollTo(href);
  };

  // Lock page scroll while the mobile menu is open.
  useEffect(() => {
    if (!open) return undefined;
    document.body.classList.add('is-locked');
    return () => document.body.classList.remove('is-locked');
  }, [open]);

  // Close the menu with Escape, or when the viewport grows past phone width.
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    const mq = window.matchMedia('(min-width: 721px)');
    const onResize = () => {
      if (mq.matches) setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    mq.addEventListener('change', onResize);
    firstLinkRef.current?.focus();
    return () => {
      window.removeEventListener('keydown', onKey);
      mq.removeEventListener('change', onResize);
    };
  }, [open]);

  return (
    <>
      <motion.header
        className="nav"
        initial={{ y: -24, opacity: 0 }}
        animate={ready ? { y: 0, opacity: 1 } : { y: -24, opacity: 0 }}
        transition={{ duration: 0.9, delay: 0.9, ease: [0.16, 1, 0.3, 1] }}
      >
        <a className="nav-brand" href="#top" data-hover onClick={(e) => go(e, '#top')} aria-label="Back to top">
          AA<span>©</span>
        </a>
        <nav className="nav-links" aria-label="Main">
          {links.map((link) => (
            <a key={link.href} href={link.href} data-hover onClick={(e) => go(e, link.href)}>
              {link.label}
            </a>
          ))}
        </nav>
        <a className="nav-cta" ref={ctaRef} href="#contact" data-hover onClick={(e) => go(e, '#contact')}>
          <span className="dot" /> Let’s talk
        </a>
        <button
          ref={toggleRef}
          type="button"
          className="nav-toggle"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((v) => !v)}
        >
          <span />
          <span />
          <span />
        </button>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            className="nav-menu"
            initial={{ opacity: 0, y: -14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          >
            <nav className="nav-menu-links" aria-label="Mobile">
              {links.map((link, i) => (
                <a
                  key={link.href}
                  ref={i === 0 ? firstLinkRef : undefined}
                  href={link.href}
                  onClick={(e) => go(e, link.href)}
                >
                  <span className="idx" aria-hidden="true">
                    0{i + 1}
                  </span>
                  {link.label}
                </a>
              ))}
            </nav>
            <div className="nav-menu-foot mono">
              <a href={`mailto:${profile.email}`}>{profile.email}</a>
              <span>{profile.location}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
