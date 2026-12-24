import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useMemo, useRef } from 'react';
import { fogVertex, fogFragment } from './shaders';
import { scrollState, fx } from '../lib/scroll';
import { isLow, reducedMotion } from '../lib/device';

function Smoke() {
  const mat = useRef();
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uBurst: { value: 0 },
      uScroll: { value: 0 },
      uStrength: { value: 1 },
      uResolution: { value: new THREE.Vector2(1, 1) },
    }),
    [],
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    fx.burst = Math.max(0, fx.burst - dt * 0.75);
    const velBurst = Math.min(1, Math.abs(scrollState.velocity || 0) / 40);
    const m = mat.current;
    if (!m) return;
    const u = m.uniforms;
    u.uTime.value = state.clock.elapsedTime;
    const target = Math.max(fx.burst, velBurst);
    u.uBurst.value += (target - u.uBurst.value) * Math.min(1, dt * 5);
    u.uScroll.value += (scrollState.progress - u.uScroll.value) * Math.min(1, dt * 4);
    u.uResolution.value.set(state.size.width, state.size.height);
  });

  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={mat}
        vertexShader={fogVertex}
        fragmentShader={fogFragment}
        uniforms={uniforms}
        transparent
        depthTest={false}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}

export default function SmokeScene() {
  if (reducedMotion) return null;

  return (
    <div className="smoke-scene" aria-hidden="true">
      <Canvas
        dpr={isLow ? [0.4, 0.5] : [0.5, 0.8]}
        gl={{
          alpha: true,
          antialias: false,
          powerPreference: isLow ? 'default' : 'high-performance',
        }}
        camera={{ position: [0, 0, 1], near: 0.1, far: 10 }}
      >
        <Smoke />
      </Canvas>
    </div>
  );
}
