import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { scrollState, pointer, fx } from '../lib/scroll';
import { isLow, reducedMotion } from '../lib/device';
import { AutoModel, Lights, MODEL_URLS } from './models';

function damp(current, target, lambda, dt) {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

/* Stage layout per screen size (world units; camera at z=5, fov 42). */
const HALF_H = 5 * Math.tan((21 * Math.PI) / 180); // half visible height at z=0
const LAPTOP_TOP = 0.3; // visible top above the group origin at s=0.57 (tilt + bob)
const LAPTOP_BOTTOM = 0.6; // visible bottom below the group origin at s=0.57
const LAPTOP_SCALE = 0.57;
const PERSPECTIVE = 1.06; // near parts of the laptop look larger (camera at z=5)
const FLOAT_TRAVEL = 0.06; // pointer parallax margin

/*
 * Desktop: keep the laptop inside the band between the fixed nav and the
 * hero title. Both are in CSS pixels, so this needs the real canvas height
 * and the measured DOM edges, not only the width.
 */
function heroMetrics(w, meas) {
  if (w > 900) {
    const id = { x: 1.05, y: 1.46, s: LAPTOP_SCALE };
    if (!meas) return id;
    const { safeTop, safeBottom, h } = meas;
    const worldPerPx = (2 * HALF_H) / h;
    const topWorld = (HALF_H - safeTop * worldPerPx) / PERSPECTIVE;
    const bottomWorld = (HALF_H - safeBottom * worldPerPx) / PERSPECTIVE;
    const avail = topWorld - bottomWorld;
    const k = Math.min(1, Math.max(0.3, (avail - 2 * FLOAT_TRAVEL) / (LAPTOP_TOP + LAPTOP_BOTTOM)));
    const yTop = topWorld - FLOAT_TRAVEL - LAPTOP_TOP * k;
    const yBottom = bottomWorld + FLOAT_TRAVEL + LAPTOP_BOTTOM * k;
    const y = Math.max(yBottom, Math.min(id.y, yTop));
    return { x: id.x, y, s: LAPTOP_SCALE * k };
  }
  if (w > 600) return { x: 0, y: 0.85, s: 0.62 };
  return { x: 0, y: 0.88, s: 0.44 };
}

/* Safe vertical band for the laptop in viewport pixels: nav bottom to title top. */
function measureHeroBand(h) {
  if (typeof document === 'undefined') return null;
  const title = document.querySelector('.hero-title');
  if (!title) return null;
  const nav = document.querySelector('.nav');
  const navBottom = nav ? nav.getBoundingClientRect().bottom : 64;
  const safeTop = Math.max(62, navBottom - 20);
  const titleTop = title.getBoundingClientRect().top + window.scrollY;
  const safeBottom = Math.max(safeTop + 60, titleTop - 8);
  return { safeTop, safeBottom, h };
}

/* ---------- Live-typing code drawn on the laptop screen ---------- */

const CODE_LINES = [
  [['// agent.ts — self-grading RAG', '#8a96a3']],
  [['import', '#f8fafc'], [' { StateGraph } ', '#f0f5fa'], ['from', '#f8fafc'], [' ', '#f0f5fa'], ['"langgraph"', '#b3bfcb'], [';', '#f0f5fa']],
  [],
  [['const', '#f8fafc'], [' agent = ', '#f0f5fa'], ['new', '#f8fafc'], [' StateGraph({', '#edf3f9']],
  [['  retrieve', '#dfe6ee'], [': vectorSearch(pinecone),', '#f0f5fa']],
  [['  grade', '#dfe6ee'], [': (doc) => llm.score(doc),', '#f0f5fa']],
  [['  answer', '#dfe6ee'], [': voiceStream(claude),', '#f0f5fa']],
  [['});', '#edf3f9']],
  [],
  [['agent.', '#f0f5fa'], ['on', '#edf3f9'], ['(', '#f0f5fa'], ['"token"', '#b3bfcb'], [', ui.stream);', '#f0f5fa']],
  [['await', '#f8fafc'], [' agent.', '#f0f5fa'], ['invoke', '#edf3f9'], ['({ query, trace: ', '#f0f5fa'], ['true', '#c5d0dc'], [' });', '#f0f5fa']],
  [['// faithful. cited. shipped.', '#8a96a3']],
];

const HW = 760;
const HH = 480;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCode(ctx, typed, cursorOn) {
  const W = HW;
  const H = HH;
  ctx.clearRect(0, 0, W, H);

  // IDE window: near-opaque dark glass so the code stays crisp over the glowing screen
  ctx.fillStyle = 'rgba(6, 8, 12, 0.94)';
  roundRect(ctx, 4, 4, W - 8, H - 8, 18);
  ctx.fill();

  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, 'rgba(238, 243, 249, 0.9)');
  grad.addColorStop(0.5, 'rgba(203, 212, 222, 0.5)');
  grad.addColorStop(1, 'rgba(158, 169, 181, 0.75)');
  ctx.strokeStyle = grad;
  ctx.lineWidth = 3;
  roundRect(ctx, 4, 4, W - 8, H - 8, 18);
  ctx.stroke();

  ['#b0bbc6', '#c5d0dc', '#d8e0e9'].forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(38 + i * 22, 36, 6.5, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.font = '600 17px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillStyle = '#ccd6e1';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('andrew@portfolio: ~/agent.ts', 112, 37);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.fillRect(22, 58, W - 44, 1.5);

  ctx.font = '500 20px "JetBrains Mono", ui-monospace, monospace';
  const startY = 88;
  const lh = 30;
  const xText = 66;
  let remaining = typed;
  let cursorX = xText;
  let cursorY = startY;

  for (let li = 0; li < CODE_LINES.length; li++) {
    const tokens = CODE_LINES[li];
    const line = tokens.map((t) => t[0]).join('');
    const y = startY + li * lh;

    ctx.fillStyle = 'rgba(244, 247, 250, 0.48)';
    ctx.textAlign = 'right';
    ctx.fillText(String(li + 1).padStart(2, '0'), 48, y);
    ctx.textAlign = 'left';

    if (remaining <= 0) {
      cursorX = xText;
      cursorY = y;
      break;
    }

    if (remaining >= line.length) {
      let x = xText;
      for (const [text, color] of tokens) {
        ctx.fillStyle = color;
        ctx.fillText(text, x, y);
        x += ctx.measureText(text).width;
      }
      remaining -= line.length + 1;
      cursorX = x;
      cursorY = y;
    } else {
      const part = line.slice(0, remaining);
      ctx.fillStyle = '#f0f5fa';
      ctx.fillText(part, xText, y);
      cursorX = xText + ctx.measureText(part).width;
      cursorY = y;
      remaining = 0;
      break;
    }
  }

  if (cursorOn) {
    ctx.fillStyle = '#edf3f9';
    ctx.fillRect(cursorX + 3, cursorY - 11, 11, 22);
  }
}

/** Canvas-textured plane that sits on the laptop's real screen mesh. */
function ScreenCode({ placement }) {
  const { ctx, texture, total } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = HW;
    c.height = HH;
    const context = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const chars = CODE_LINES.reduce((sum, line) => sum + line.map((t) => t[0]).join('').length + 1, 0);
    return { ctx: context, texture: tex, total: chars };
  }, []);

  const stateRef = useRef({ typed: 0, last: 0, holdUntil: 0 });

  useEffect(() => {
    drawCode(ctx, 0, true);
    texture.needsUpdate = true;
    return () => texture.dispose();
  }, [ctx, texture]);

  // Fit the 760×480 canvas inside the screen face, keeping its aspect ratio.
  const aspect = HW / HH;
  const h = Math.min(placement.height * 0.9, (placement.width * 0.92) / aspect);
  const w = h * aspect;

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const s = stateRef.current;
    if (t - s.last < (isLow ? 0.09 : 0.05)) return;
    s.last = t;

    if (s.holdUntil > 0) {
      if (t >= s.holdUntil) {
        s.holdUntil = 0;
        s.typed = 0;
      } else {
        drawCode(ctx, s.typed, Math.floor(t * 3) % 2 === 0);
        texture.needsUpdate = true;
        return;
      }
    }

    s.typed = Math.min(total, s.typed + 5);
    if (s.typed >= total) s.holdUntil = t + 3;
    drawCode(ctx, s.typed, true);
    texture.needsUpdate = true;
  });

  return (
    <mesh renderOrder={2}>
      <planeGeometry args={[w, h]} />
      <meshBasicMaterial
        map={texture}
        transparent
        toneMapped={false}
        depthWrite={false}
        polygonOffset
        polygonOffsetFactor={-4}
        polygonOffsetUnits={-4}
      />
    </mesh>
  );
}

/* ---------- Floating code glyphs ---------- */

const glyphCache = new Map();

function makeGlyphTexture(text, color) {
  const key = `${text}-${color}`;
  if (glyphCache.has(key)) return glyphCache.get(key);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d');
  g.font = '700 74px "JetBrains Mono", ui-monospace, monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.shadowColor = color;
  g.shadowBlur = 22;
  g.fillStyle = color;
  g.fillText(text, 128, 66);
  g.fillText(text, 128, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  glyphCache.set(key, tex);
  return tex;
}

function CodeGlyph({ text, color, radius, speed, phase, tilt, size }) {
  const orbit = useRef();
  const tex = useMemo(() => makeGlyphTexture(text, color), [text, color]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const o = orbit.current;
    if (!o) return;
    const a = t * speed + phase + scrollState.hero * 2.2;
    // Low vertical orbit: the glyphs circle the laptop base and never rise
    // into the fixed top nav or the hero meta line on short windows.
    o.position.set(
      Math.cos(a) * radius,
      Math.sin(a * 1.4 + tilt) * radius * 0.07 - 0.24,
      Math.sin(a) * radius,
    );
  });

  return (
    <group ref={orbit}>
      <sprite scale={[size, size * 0.5, 1]}>
        <spriteMaterial map={tex} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.92} />
      </sprite>
    </group>
  );
}

const GLYPHS = [
  { text: '</>', color: '#edf3f9', radius: 2.2, speed: 0.38, phase: 0.2, tilt: 0.4, size: 0.54 },
  { text: '{ }', color: '#ccd6e1', radius: 2.05, speed: -0.42, phase: 2.2, tilt: 1.3, size: 0.5 },
  { text: '=>', color: '#9faab6', radius: 2.35, speed: 0.3, phase: 4.0, tilt: 2.1, size: 0.46 },
  { text: 'const', color: '#c5d0dc', radius: 2.15, speed: -0.28, phase: 5.2, tilt: 0.9, size: 0.64 },
  { text: '01', color: '#e8eef5', radius: 1.95, speed: 0.5, phase: 3.1, tilt: 1.8, size: 0.4 },
];

function Glyphs() {
  const glyphs = isLow ? GLYPHS.slice(0, 3) : GLYPHS;
  return (
    <group>
      {glyphs.map((glyph) => (
        <CodeGlyph key={glyph.text} {...glyph} />
      ))}
    </group>
  );
}

/* ---------- Soft smoke puffs drifting across the scene ---------- */

function makePuffTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,0.85)');
  grad.addColorStop(0.4, 'rgba(255,255,255,0.32)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function SmokePuffs() {
  const tex = useMemo(makePuffTexture, []);
  const refs = useRef([]);

  const puffs = useMemo(
    () =>
      Array.from({ length: isLow ? 8 : 18 }, (_, i) => ({
        x: (Math.random() - 0.5) * 7.5,
        y0: Math.random() * 5,
        speed: 0.12 + Math.random() * 0.2,
        scale: 1.8 + Math.random() * 2.8,
        phase: Math.random() * 6.28,
        color: ['#e8eef5', '#a3aeb9', '#8a96a3'][i % 3],
        opacity: 0.05 + Math.random() * 0.07,
        z: -1.3 - (i % 4) * 0.6,
      })),
    [],
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    puffs.forEach((p, i) => {
      const m = refs.current[i];
      if (!m) return;
      const y = ((p.y0 + t * p.speed) % 5.4) - 1.8;
      m.position.set(p.x + Math.sin(t * 0.3 + p.phase) * 0.5, y, p.z);
      m.material.opacity = p.opacity * (0.6 + 0.4 * Math.sin(t * 0.6 + p.phase));
    });
  });

  return (
    <group>
      {puffs.map((p, i) => (
        <sprite
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          position={[p.x, 0, p.z]}
          scale={[p.scale, p.scale, 1]}
        >
          <spriteMaterial
            map={tex}
            color={p.color}
            transparent
            opacity={p.opacity}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            rotation={p.phase}
          />
        </sprite>
      ))}
    </group>
  );
}

/* ---------- Starfield ---------- */

function Particles() {
  const ref = useRef();

  const { positions, colors } = useMemo(() => {
    const count = isLow ? 420 : 1200;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const r = 3.2 + Math.random() * 8;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.8;
      pos[i * 3 + 2] = r * Math.cos(phi) * 0.6 - 1.8;
      const mix = Math.random();
      c.set(mix < 0.45 ? '#c5d0dc' : mix < 0.8 ? '#edf3f9' : '#ffffff');
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    return { positions: pos, colors: col };
  }, []);

  useFrame((state, delta) => {
    if (!ref.current) return;
    ref.current.rotation.y += Math.min(delta, 0.05) * 0.02;
    ref.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.1) * 0.08;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.026}
        sizeAttenuation
        vertexColors
        transparent
        opacity={0.7}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

/* ---------- Hero stage: floating laptop with live code on its screen ---------- */

const LAPTOP_YAW = -0.3;

/** Tells the preloader that the laptop model is on screen (first drawn frame). */
function ReadySignal() {
  const fired = useRef(false);
  useFrame(() => {
    if (fired.current) return;
    fired.current = true;
    fx.heroReady = true;
    window.dispatchEvent(new Event('hero-ready'));
  });
  return null;
}

function HeroStage() {
  const group = useRef();
  const stage = useRef();
  const rings = useRef();
  const layoutRef = useRef({ key: '', meas: null });

  /* Re-measure the nav and title band when fonts load or the window resizes. */
  useEffect(() => {
    let alive = true;
    const reset = () => {
      layoutRef.current = { key: '', meas: null };
    };
    reset();
    window.addEventListener('resize', reset);
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (alive) reset();
      });
    }
    return () => {
      alive = false;
      window.removeEventListener('resize', reset);
    };
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const h = scrollState.hero;
    const g = group.current;
    if (!g) return;

    const key = `${state.size.width}x${state.size.height}`;
    if (layoutRef.current.key !== key) {
      layoutRef.current = { key, meas: measureHeroBand(state.size.height) };
    }
    const layout = heroMetrics(state.size.width, layoutRef.current.meas);

    g.visible = h < 0.98;
    g.rotation.y = pointer.x * 0.2 + t * 0.03 + h * Math.PI * 0.9;
    g.rotation.x = pointer.y * 0.1 + h * 0.35;
    g.position.x = damp(g.position.x, layout.x + pointer.x * 0.3, 3, dt);
    g.position.y = damp(g.position.y, layout.y - pointer.y * 0.04 + h * 1.5, 3, dt);
    const s = layout.s * (1 - h * 0.15);
    g.scale.set(s, s, s);

    if (stage.current) {
      stage.current.position.y = Math.sin(t * 1.1) * 0.04;
      stage.current.rotation.y = LAPTOP_YAW + Math.sin(t * 0.35) * 0.1;
      stage.current.rotation.x = 0.04 + Math.sin(t * 0.5) * 0.02;
    }
    if (rings.current) {
      rings.current.rotation.z = t * 0.08;
      rings.current.rotation.x = Math.PI * 0.42 + Math.sin(t * 0.3) * 0.1;
    }

    const cam = state.camera;
    cam.position.x = damp(cam.position.x, pointer.x * 0.35, 2, dt);
    cam.position.y = damp(cam.position.y, -pointer.y * 0.07 - h * 0.2, 2, dt);
    cam.position.z = damp(cam.position.z, 5 + h * 0.8, 2, dt);
    cam.lookAt(0, 0, 0);
  });

  return (
    <group ref={group} position={[1.3, -0.12, 0]}>
      <Suspense fallback={null}>
        <group ref={stage}>
          <AutoModel
            url={MODEL_URLS.laptop}
            size={2.5}
            emissiveScreen="#bdc9d5"
            screenContent={(placement) => <ScreenCode placement={placement} />}
          />
          <ReadySignal />
        </group>
      </Suspense>

      <group ref={rings}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.5, 0.008, 8, 180]} />
          <meshBasicMaterial color="#edf3f9" transparent opacity={0.32} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0.4, 0]}>
          <torusGeometry args={[3.05, 0.005, 8, 180]} />
          <meshBasicMaterial color="#98a4b0" transparent opacity={0.2} />
        </mesh>
      </group>

      <Glyphs />
    </group>
  );
}

export default function Scene() {
  const [active, setActive] = useState(true);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;
    const hero = document.querySelector('.hero');
    if (!hero) return undefined;
    const io = new IntersectionObserver(
      ([entry]) => setActive(entry.isIntersecting),
      { rootMargin: '60px' },
    );
    io.observe(hero);
    return () => io.disconnect();
  }, []);

  if (reducedMotion) return null;

  return (
    <div className="scene" aria-hidden="true">
      <Canvas
        dpr={isLow ? [0.75, 1] : [1, 1.75]}
        frameloop={active ? 'always' : 'never'}
        camera={{ position: [0, 0, 5], fov: 42 }}
        gl={{
          alpha: true,
          antialias: !isLow,
          powerPreference: isLow ? 'default' : 'high-performance',
        }}
      >
        <Lights simple={isLow} />
        <Suspense fallback={null}>
          <HeroStage />
        </Suspense>
        <SmokePuffs />
        <Particles />
      </Canvas>
    </div>
  );
}
