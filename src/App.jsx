import { useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import Lenis from 'lenis';
import { gsap, ScrollTrigger } from './lib/gsap';
import Scene from './scene/Scene';
import SmokeScene from './scene/SmokeScene';
import Preloader from './components/Preloader';
import Cursor from './components/Cursor';
import Nav from './components/Nav';
import Hero from './components/Hero';
import Marquee from './components/Marquee';
import About from './components/About';
import Experience from './components/Experience';
import Projects from './components/Projects';
import Skills from './components/Skills';
import Contact from './components/Contact';
import AskAI from './components/AskAI';
import { marqueeItems } from './data/resume';
import { scrollState, setLenis, fx } from './lib/scroll';
import { isLow, reducedMotion } from './lib/device';

const contactTicker = ['Open to senior roles', 'Frontend architecture', 'Agentic AI', 'Voice interfaces', 'Design systems', 'London · Remote'];
const POP_SECTIONS = ['#about', '#experience', '#work', '#skills', '#contact'];

export default function App() {
  // Skip the intro for reduced-motion users, and allow ?skipintro for quick previews.
  const [ready, setReady] = useState(
    () => reducedMotion || new URLSearchParams(window.location.search).has('skipintro'),
  );
  const lenisRef = useRef(null);
  const progressRef = useRef(null);
  const flashRef = useRef(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    ScrollTrigger.config({ ignoreMobileResize: true });
    const lenis = new Lenis({
      duration: isLow ? 0.9 : 1.15,
      smoothWheel: !isLow,
      wheelMultiplier: 1,
      touchMultiplier: 1.4,
    });
    lenisRef.current = lenis;
    setLenis(lenis);
    lenis.stop();

    const onScroll = (e) => {
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      scrollState.y = y;
      scrollState.progress = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      scrollState.hero = Math.min(1, y / window.innerHeight);
      if (e && typeof e.velocity === 'number') scrollState.velocity = e.velocity;
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${scrollState.progress})`;
      }
    };

    const tick = (time) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    lenis.on('scroll', onScroll);
    lenis.on('scroll', ScrollTrigger.update);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => ScrollTrigger.refresh());
    }
    ScrollTrigger.refresh();

    return () => {
      gsap.ticker.remove(tick);
      lenis.off('scroll', onScroll);
      lenis.off('scroll', ScrollTrigger.update);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      lenis.destroy();
      lenisRef.current = null;
      setLenis(null);
    };
  }, []);

  useEffect(() => {
    document.body.classList.toggle('is-locked', !ready);
    if (!ready) return undefined;

    lenisRef.current?.start();

    // Reduced motion: no reveal tweens and no section flashes.
    if (reducedMotion) return undefined;

    const ctx = gsap.context(() => {
      gsap.utils.toArray('.label-line').forEach((el) => {
        gsap.from(el, {
          scaleX: 0,
          transformOrigin: 'left center',
          duration: 1.2,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 92%' },
        });
      });
    });

    const flash = flashRef.current;
    const triggers = POP_SECTIONS.map((sel) =>
      ScrollTrigger.create({
        trigger: sel,
        start: 'top 65%',
        onEnter: () => {
          fx.burst = isLow ? 0.55 : 1;
          if (flash && !isLow) {
            gsap.fromTo(
              flash,
              { opacity: 0.75, scale: 0.72 },
              { opacity: 0, scale: 1.85, duration: 1.7, ease: 'power2.out', overwrite: true },
            );
          }
        },
      }),
    );

    const id = setTimeout(() => ScrollTrigger.refresh(), 350);
    return () => {
      clearTimeout(id);
      triggers.forEach((tr) => tr.kill());
      ctx.revert();
    };
  }, [ready]);

  // Deep link support: ?scroll=work / experience / about / skills / contact.
  useEffect(() => {
    if (!ready) return undefined;
    const slug = new URLSearchParams(window.location.search).get('scroll');
    if (!slug || !/^[a-z]+$/.test(slug)) return undefined;
    const id = setTimeout(() => {
      const el = document.getElementById(slug);
      if (!el) return;
      const extra = slug === 'work' ? 560 : 0;
      window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY + extra);
      ScrollTrigger.refresh();
    }, 500);
    return () => clearTimeout(id);
  }, [ready]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="app">
        <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Cursor />
      <div className="scroll-progress" aria-hidden="true">
        <span ref={progressRef} />
      </div>
      <div className="ambient" aria-hidden="true" />
      <Scene />
      <SmokeScene />
      <div className="scroll-flash" ref={flashRef} aria-hidden="true" />
      <div className="vignette" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />

      <Nav ready={ready} />

      <main id="main" tabIndex={-1}>
        <Hero ready={ready} />
        <Marquee items={marqueeItems} />
        <About />
        <Experience />
        <Projects />
        <Skills />
        <div className="ticker-wrap">
          <Marquee items={contactTicker} reverse speed={46} />
        </div>
        <Contact />
      </main>

      {ready && <AskAI />}

        {!ready && <Preloader onDone={() => setReady(true)} />}
      </div>
    </MotionConfig>
  );
}
