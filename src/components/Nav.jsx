import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { scrollTo } from '../lib/scroll';
import { profile } from '../data/resume';
import { reducedMotion } from '../lib/device';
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
  const menuRef = useRef(null);
  const firstLinkRef = useRef(null);

  const go = (e, href) => {
    e.preventDefault();
    setOpen(false);
    scrollTo(href);
  };

  // While the phone menu is open: lock page scroll, make the page behind it
  // inert, keep Tab inside the menu (plus the close button), close on Escape,
  // and close when the viewport grows past phone width.
  useEffect(() => {
    if (!open) return undefined;
    document.body.classList.add('is-locked');

    const behind = [...document.querySelectorAll('main, .skip-link, .ai-fab, .ai-panel')];
    behind.forEach((el) => el.setAttribute('inert', ''));

    const toggle = toggleRef.current;
    const menu = menuRef.current;

    const focusables = () => {
      const inMenu = menu
        ? [...menu.querySelectorAll('a[href], button:not([disabled])')].filter((el) => el.getClientRects().length > 0)
        : [];
      return toggle ? [toggle, ...inMenu] : inMenu;
    };

    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        toggle?.focus();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = focusables();
      if (!items.length) {
        e.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (!items.includes(active)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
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
      behind.forEach((el) => el.removeAttribute('inert'));
      document.body.classList.remove('is-locked');
    };
  }, [open]);

  return (
    <>
      <motion.header
        className="nav"
        initial={reducedMotion ? false : { y: -24, opacity: 0 }}
        animate={ready ? { y: 0, opacity: 1 } : { y: -24, opacity: 0 }}
        transition={{ duration: reducedMotion ? 0 : 0.9, delay: reducedMotion ? 0 : 0.9, ease: [0.16, 1, 0.3, 1] }}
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
            ref={menuRef}
            className="nav-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Site menu"
            initial={reducedMotion ? false : { opacity: 0, y: -14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14 }}
            transition={{ duration: reducedMotion ? 0 : 0.3, ease: [0.16, 1, 0.3, 1] }}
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
