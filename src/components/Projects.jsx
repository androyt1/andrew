import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import SectionLabel from './SectionLabel';
import AnimatedHeading from './AnimatedHeading';
import { gsap } from '../lib/gsap';
import { isLow, reducedMotion } from '../lib/device';
import { reveal } from '../lib/reveal';
import { scrollTo } from '../lib/scroll';
import { projects } from '../data/resume';

const VISUAL_LABELS = {
  devlens: 'GitHub API · Claude analysis · README drafts',
  voice: 'Voice · Pinecone retrieval · LangSmith traces',
  studyai: 'Multimodal PDF analysis · cited answers',
  board: 'Live cursors · threaded comments · autosave',
};

function ProjectVisual({ project }) {
  return (
    <div className={`visual visual-${project.variant}`}>
      <img
        className="v-img"
        src={project.image}
        alt=""
        loading="lazy"
        decoding="async"
        draggable="false"
      />
      <div className="v-shade" />
      <span className="v-label mono">{VISUAL_LABELS[project.variant]}</span>
    </div>
  );
}

function ProjectCard({ project, index }) {
  const cardRef = useRef(null);

  const handleMove = (e) => {
    const el = cardRef.current;
    if (!el || isLow) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.setProperty('--rx', `${(0.5 - py) * 8}deg`);
    el.style.setProperty('--ry', `${(px - 0.5) * 10}deg`);
    el.style.setProperty('--mx', `${(px - 0.5) * 2}`);
    el.style.setProperty('--my', `${(py - 0.5) * 2}`);
    el.style.setProperty('--gx', `${px * 100}%`);
    el.style.setProperty('--gy', `${py * 100}%`);
  };

  const handleLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--mx', '0');
    el.style.setProperty('--my', '0');
  };

  return (
    <motion.article
      ref={cardRef}
      className={`project-card ${index % 2 === 1 ? 'is-reverse' : ''}`}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      {...reveal(
        { opacity: 0, y: 70 },
        { opacity: 1, y: 0 },
        { once: true, margin: '-10%' },
        { duration: 1, ease: [0.16, 1, 0.3, 1] },
      )}
    >
      {project.url ? (
        <a
          className="project-visual is-link"
          href={project.url}
          target="_blank"
          rel="noreferrer"
          data-hover
          aria-label={`Open ${project.title} — ${project.tagline}`}
        >
          <ProjectVisual project={project} />
        </a>
      ) : (
        <div className="project-visual">
          <ProjectVisual project={project} />
        </div>
      )}

      <div className="project-info">
        <div className="project-top mono">
          <span>({project.index})</span>
          <span>{project.year}</span>
        </div>
        <h3 className="project-title">{project.title}</h3>
        <div className="project-tagline serif">{project.tagline}</div>
        <p className="project-desc">{project.description}</p>
        {project.result && <p className="project-result mono">{project.result}</p>}
        <div className="project-stack">
          {project.stack.map((tech) => (
            <span className="tag mono" key={tech}>
              {tech}
            </span>
          ))}
        </div>
        {(project.url || project.repo) && (
          <div className="project-links">
            {project.url && (
              <a className="cta cta-ghost project-link" href={project.url} target="_blank" rel="noreferrer" data-hover>
                <span>Live site</span>
                <span className="cta-arrow">↗</span>
              </a>
            )}
            {project.repo && (
              <a className="cta cta-ghost project-link" href={project.repo} target="_blank" rel="noreferrer" data-hover>
                <span>Code</span>
                <span className="cta-arrow">↗</span>
              </a>
            )}
          </div>
        )}
      </div>
    </motion.article>
  );
}

export default function Projects() {
  const sectionRef = useRef(null);
  const trackRef = useRef(null);
  const progressRef = useRef(null);

  useEffect(() => {
    // Reduced motion: the gallery stays a normal vertical stack (see the CSS rule).
    if (reducedMotion) return undefined;
    const mm = gsap.matchMedia();

    mm.add('(min-width: 1024px)', () => {
      const section = sectionRef.current;
      const track = trackRef.current;
      if (!section || !track) return;

      const amount = () => {
        const style = getComputedStyle(section);
        const inner = section.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
        return Math.max(0, track.scrollWidth - inner);
      };

      const tween = gsap.to(track, {
        x: () => -amount(),
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: () => `+=${amount() + 160}`,
          pin: true,
          scrub: 1,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            if (progressRef.current) progressRef.current.style.transform = `scaleX(${self.progress})`;
          },
        },
      });

      return () => {
        tween.scrollTrigger?.kill();
        tween.kill();
      };
    });

    return () => mm.revert();
  }, []);

  return (
    <section className="section work" id="work" ref={sectionRef}>
      <SectionLabel index="03">Selected Work</SectionLabel>

      <div className="work-head">
        <AnimatedHeading
          parts={[{ text: 'Products that' }, { em: true, text: 'think' }, { text: 'back.' }]}
        />
        <motion.p
          {...reveal(
            { opacity: 0, y: 30 },
            { opacity: 1, y: 0 },
            { once: true, margin: '-12%' },
            { duration: 0.9, delay: 0.12, ease: [0.16, 1, 0.3, 1] },
          )}
        >
          Four AI products built end to end — retrieval, agents, evaluation and the interfaces
          that make them feel effortless.
        </motion.p>
      </div>

      <div className="projects" ref={trackRef}>
        {projects.map((project, i) => (
          <ProjectCard project={project} index={i} key={project.title} />
        ))}
        <article className="project-card project-cta">
          <div className="project-cta-in">
            <span className="mono">More on request</span>
            <p className="project-cta-line">
              Case studies, code walkthroughs and references — <em>just ask.</em>
            </p>
            <button className="cta" onClick={() => scrollTo('#contact')} data-hover>
              <span>Let’s talk</span>
              <span className="cta-arrow">→</span>
            </button>
          </div>
        </article>
      </div>

      <div className="work-progress mono" aria-hidden="true">
        <span>Scroll to explore</span>
        <div className="bar">
          <i ref={progressRef} />
        </div>
        <span>{String(projects.length).padStart(2, '0')} projects</span>
      </div>
    </section>
  );
}
