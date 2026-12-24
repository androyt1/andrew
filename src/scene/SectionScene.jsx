import { Canvas, useFrame, useLoader } from '@react-three/fiber';
import { Suspense, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { pointer, scrollState } from '../lib/scroll';
import { isLow, reducedMotion } from '../lib/device';
import { AutoModel, Lights, MODEL_URLS } from './models';

/* First ten items of the desk kit form one complete workstation. */
const DESK_SET = ['000-', '001-', '002-', '003-', '004-', '005-', '006-', '007-', '008-', '009-'];

function Desk() {
  const group = useRef();

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const g = group.current;
    if (!g) return;
    g.rotation.y = -0.5 + Math.sin(t * 0.25) * 0.2 + pointer.x * 0.35 + scrollState.progress * 1.8;
    g.rotation.x = 0.12 + Math.sin(t * 0.35) * 0.05 + pointer.y * 0.12;
    g.position.y = Math.sin(t * 0.7) * 0.09;
  });

  return (
    <group ref={group}>
      <AutoModel url={MODEL_URLS.desk} size={3.4} include={DESK_SET} emissiveScreen="#b8c4d0" />
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -1.15, 0]}>
        <torusGeometry args={[1.7, 0.008, 8, 160]} />
        <meshBasicMaterial color="#edf3f9" transparent opacity={0.45} />
      </mesh>
      <mesh rotation={[Math.PI / 2, -0.35, 0]} position={[0, -1.15, 0]}>
        <torusGeometry args={[2.1, 0.006, 8, 160]} />
        <meshBasicMaterial color="#98a4b0" transparent opacity={0.3} />
      </mesh>
    </group>
  );
}

function Robot() {
  const gltf = useLoader(GLTFLoader, MODEL_URLS.robot);
  const group = useRef();
  const mixerRef = useRef(null);

  useEffect(() => {
    const mixer = new THREE.AnimationMixer(gltf.scene);
    const clip =
      THREE.AnimationClip.findByName(gltf.animations, 'Wave') || gltf.animations[0];
    if (clip) {
      const action = mixer.clipAction(clip);
      action.play();
    }
    mixerRef.current = mixer;
    return () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(gltf.scene);
      mixerRef.current = null;
    };
  }, [gltf]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (mixerRef.current) mixerRef.current.update(dt);
    const t = state.clock.elapsedTime;
    const g = group.current;
    if (!g) return;
    g.rotation.y = -0.3 + Math.sin(t * 0.4) * 0.22 + pointer.x * 0.45 + scrollState.progress * 1.2;
    g.position.y = -0.12 + Math.sin(t * 0.9) * 0.06;
  });

  return (
    <group ref={group}>
      <AutoModel url={MODEL_URLS.robot} size={2.15} />
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -1.06, 0]}>
        <ringGeometry args={[0.85, 0.88, 64]} />
        <meshBasicMaterial color="#98a4b0" transparent opacity={0.55} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -1.06, 0]}>
        <ringGeometry args={[1.15, 1.165, 64]} />
        <meshBasicMaterial color="#edf3f9" transparent opacity={0.35} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

export default function SectionScene({ variant = 'desk', className = '' }) {
  const isRobot = variant === 'robot';
  const wrapRef = useRef(null);
  const [mounted, setMounted] = useState(false);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      setMounted(true);
      setActive(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        setActive(entry.isIntersecting);
        if (entry.isIntersecting) setMounted(true);
      },
      { rootMargin: '180px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  if (reducedMotion) return null;

  return (
    <div ref={wrapRef} className={`section-scene ${className}`} aria-hidden="true">
      {mounted && (
        <Canvas
          dpr={isLow ? [0.75, 1] : [1, 1.75]}
          frameloop={active ? 'always' : 'never'}
          camera={{ position: [0, 0, isRobot ? 5.4 : 6.0], fov: isRobot ? 38 : 36 }}
          gl={{
            alpha: true,
            antialias: !isLow,
            powerPreference: isLow ? 'default' : 'high-performance',
          }}
        >
          <Lights simple={isLow} />
          <Suspense fallback={null}>{isRobot ? <Robot /> : <Desk />}</Suspense>
        </Canvas>
      )}
    </div>
  );
}
