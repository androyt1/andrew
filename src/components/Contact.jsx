import { useEffect, useRef } from 'react';
import SectionLabel from './SectionLabel';
import AnimatedHeading from './AnimatedHeading';
import SectionScene from '../scene/SectionScene';
import LiveClock from './LiveClock';
import { profile } from '../data/resume';
import { scrollTo } from '../lib/scroll';
import { gsap } from '../lib/gsap';
import { reducedMotion } from '../lib/device';
import useMagnetic from '../lib/useMagnetic';

export default function Contact() {
  const rootRef = useRef(null);
  const mailRef = useMagnetic(0.22);

  useEffect(() => {
    if (reducedMotion) return undefined;
    const ctx = gsap.context(() => {
      gsap.from('.contact-kicker', {
        y: 20,
        opacity: 0,
        duration: 0.8,
        ease: 'power3.out',
        scrollTrigger: { trigger: rootRef.current, start: 'top 72%' },
      });
      gsap.from('.contact-mail-wrap', {
        y: 30,
        opacity: 0,
        duration: 0.9,
        delay: 0.1,
        ease: 'power3.out',
        scrollTrigger: { trigger: '.contact-mail-wrap', start: 'top 94%' },
      });
      gsap.from('.contact-meta > div', {
        y: 24,
        opacity: 0,
        duration: 0.7,
        stagger: 0.1,
        ease: 'power3.out',
        scrollTrigger: { trigger: '.contact-meta', start: 'top 94%' },
      });
    }, rootRef);
    return () => ctx.revert();
  }, []);

  return (
    <footer className="contact" id="contact" ref={rootRef}>
      <div className="contact-glow" aria-hidden="true" />
      <SectionScene variant="robot" className="contact-scene" />
      <SectionLabel index="05">Contact</SectionLabel>

      <div className="contact-main">
        <span className="contact-kicker mono">Have a product to bring to life?</span>

        <AnimatedHeading
          className="contact-title"
          parts={[
            { text: 'Let’s build' },
            { em: true, text: 'something' },
            { br: true },
            { text: 'extraordinary.' },
          ]}
          start="top 80%"
          stagger={0.07}
        />

        <div className="contact-mail-wrap">
          <a className="contact-mail" ref={mailRef} href={`mailto:${profile.email}`} data-hover>
            {profile.email}
            <span aria-hidden="true">↗</span>
          </a>
          <a
            className="cta cta-ghost contact-cv"
            href={`${import.meta.env.BASE_URL}andrew-cv.pdf`}
            download="Andrew-Aghoghovwia-CV.pdf"
            data-hover
          >
            <span>Download CV</span>
            <span className="cta-arrow">↓</span>
          </a>
        </div>
      </div>

      <div className="contact-meta">
        <div>
          <span className="mono">Phone</span>
          <a href={`tel:${profile.phone.replace(/\s/g, '')}`} data-hover>
            {profile.phone}
          </a>
        </div>
        <div>
          <span className="mono">Location</span>
          <span>{profile.location}</span>
        </div>
        <div>
          <span className="mono">Website</span>
          <a href={`https://${profile.website}`} target="_blank" rel="noreferrer" data-hover>
            {profile.website} ↗
          </a>
        </div>
        <div>
          <span className="mono">Elsewhere</span>
          <div className="meta-links">
            {profile.socials.map((social) => (
              <a key={social.label} href={social.url} target="_blank" rel="noreferrer" data-hover>
                {social.label} ↗
              </a>
            ))}
          </div>
        </div>
      </div>

      <div className="footer-bar mono">
        <span>© 2026 Andrew Aghoghovwia</span>
        <span className="footer-mid">Now: building agentic LLM workflows &amp; RAG pipelines</span>
        <LiveClock />
        <button onClick={() => scrollTo('#top')} data-hover>
          Back to top ↑
        </button>
      </div>
    </footer>
  );
}
