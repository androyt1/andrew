import { useLoader } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { useLayoutEffect, useMemo } from 'react';
import * as THREE from 'three';
import { isLow } from '../lib/device';

// Public assets live under the site base: '/' locally, '/andrew/' on GitHub Pages.
const BASE = import.meta.env.BASE_URL;

export const MODEL_URLS = {
  laptop: `${BASE}models/laptop.glb`,
  desk: `${BASE}models/desk.glb`,
  robot: `${BASE}models/robot-expressive.glb`,
};

// Low-end devices only preload the hero model; the rest load as they scroll near.
if (isLow) {
  useLoader.preload(GLTFLoader, MODEL_URLS.laptop);
} else {
  Object.values(MODEL_URLS).forEach((url) => useLoader.preload(GLTFLoader, url));
}

export function Lights({ simple = false }) {
  return (
    <>
      <ambientLight intensity={1.05} />
      <directionalLight position={[3, 5, 4]} intensity={2.0} color="#f3f8fc" />
      {!simple && (
        <>
          <pointLight position={[-3, 1, 2.5]} intensity={22} color="#c3ced9" distance={16} />
          <pointLight position={[3, -2, 2.5]} intensity={18} color="#adb8c4" distance={16} />
          <pointLight position={[0, 2, -3]} intensity={16} color="#98a4b0" distance={16} />
        </>
      )}
    </>
  );
}

/**
 * Loads a GLB and fits it into a box of `size` units on its largest axis,
 * centered at the group origin.
 */
/** Removes every node whose name does not start with one of the given prefixes. */
function keepOnly(obj, include) {
  for (let i = obj.children.length - 1; i >= 0; i--) {
    const child = obj.children[i];
    if (include.some((p) => child.name.startsWith(p))) continue;
    if (child.children.length > 0) {
      keepOnly(child, include);
      if (child.children.length === 0) obj.remove(child);
    } else {
      obj.remove(child);
    }
  }
}

/** Pulls any saturated material colour toward neutral greyscale. */
function neutralize(m) {
  if (!m) return;
  if (Array.isArray(m)) {
    m.forEach(neutralize);
    return;
  }
  if (m.color && m.color.isColor) {
    const hsl = {};
    m.color.getHSL(hsl);
    if (hsl.s > 0.1) {
      m.color.setHSL(0, 0, Math.min(0.92, Math.max(0.04, hsl.l)));
    }
  }
  if (m.emissive && m.emissive.isColor) {
    const hsl = {};
    m.emissive.getHSL(hsl);
    if (hsl.s > 0.1) {
      m.emissive.setHSL(0, 0, hsl.l);
    }
  }
}

export function AutoModel({ url, size = 2, emissiveScreen, include, screenContent, ...props }) {
  const gltf = useLoader(GLTFLoader, url);

  const fit = useMemo(() => {
    if (include && include.length) keepOnly(gltf.scene, include);
    gltf.scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(gltf.scene);
    const center = box.getCenter(new THREE.Vector3());
    const dims = box.getSize(new THREE.Vector3());
    const max = Math.max(dims.x, dims.y, dims.z) || 1;
    return { scale: size / max, center };
  }, [gltf.scene, size, include]);

  // Finds the mesh whose material is called "screen", then locates its largest
  // front-facing flat face. The lid is tilted back, so the face is measured in
  // its own plane and the overlay is turned to lie flat on it. That keeps the
  // code on the display at every viewing angle.
  const placement = useMemo(() => {
    if (!screenContent) return null;
    const root = gltf.scene;
    root.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();

    let mesh = null;
    root.traverse((obj) => {
      if (mesh || !obj.isMesh) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      if (mats.some((m) => m && typeof m.name === 'string' && m.name.toLowerCase().includes('screen'))) mesh = obj;
    });
    if (!mesh || !mesh.geometry?.attributes?.position) return null;

    const toRoot = new THREE.Matrix4().multiplyMatrices(inv, mesh.matrixWorld);
    const pos = mesh.geometry.attributes.position;
    const idx = mesh.geometry.index;
    const triCount = idx ? idx.count / 3 : pos.count / 3;
    const cache = new Map();
    const getV = (i) => {
      if (!cache.has(i)) cache.set(i, new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(toRoot));
      return cache.get(i);
    };
    const ab = new THREE.Vector3();
    const ac = new THREE.Vector3();
    const n = new THREE.Vector3();
    const tris = [];
    for (let t = 0; t < triCount; t++) {
      const i0 = idx ? idx.getX(t * 3) : t * 3;
      const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
      const a = getV(i0);
      ab.subVectors(getV(i1), a);
      ac.subVectors(getV(i2), a);
      n.crossVectors(ab, ac);
      const area = n.length() / 2;
      if (area < 1e-9) continue;
      tris.push({ i0, i1, i2, n: n.clone().normalize(), area });
    }

    // Only faces that look toward the viewer (+Z) can be the display face.
    const front = tris.filter((t) => t.n.z > 0.25).sort((a, b) => b.area - a.area);
    if (!front.length) return null;

    // Biggest front face, plus any close-lying triangles on the same plane.
    const seed = front[0];
    const face = front.filter((t) => t.n.dot(seed.n) > 0.985);
    const normal = new THREE.Vector3();
    face.forEach((t) => normal.addScaledVector(t.n, t.area));
    normal.normalize();

    // Plane frame: x across the lid, y up along the lid, normal out of the screen.
    const xAxis = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), normal);
    if (xAxis.lengthSq() < 1e-6) xAxis.set(1, 0, 0);
    else xAxis.normalize();
    const yAxis = new THREE.Vector3().crossVectors(normal, xAxis).normalize();

    const ids = new Set();
    face.forEach((t) => {
      ids.add(t.i0);
      ids.add(t.i1);
      ids.add(t.i2);
    });
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let maxN = -Infinity;
    ids.forEach((id) => {
      const v = getV(id);
      const px = v.dot(xAxis);
      const py = v.dot(yAxis);
      const pn = v.dot(normal);
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
      if (pn > maxN) maxN = pn;
    });

    // Centre of the face, nudged 1.5 mm out so it never z-fights with the lid.
    const position = new THREE.Vector3()
      .addScaledVector(xAxis, (minX + maxX) / 2)
      .addScaledVector(yAxis, (minY + maxY) / 2)
      .addScaledVector(normal, maxN + 0.0015);
    const quaternion = new THREE.Quaternion().setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(xAxis, yAxis, normal),
    );

    return {
      position: position.toArray(),
      quaternion: quaternion.toArray(),
      width: maxX - minX,
      height: maxY - minY,
    };
  }, [gltf.scene, screenContent]);

  useLayoutEffect(() => {
    gltf.scene.traverse((obj) => {
      if (!obj.isMesh) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (!m) return;
        neutralize(m);
        if (emissiveScreen && m.name && m.name.toLowerCase().includes('screen') && 'emissive' in m) {
          m.emissive = new THREE.Color(emissiveScreen);
          m.emissiveIntensity = 0.6;
          m.needsUpdate = true;
        }
      });
    });
  }, [gltf.scene, emissiveScreen]);

  return (
    <group {...props}>
      <group scale={fit.scale}>
        <group position={[-fit.center.x, -fit.center.y, -fit.center.z]}>
          <primitive object={gltf.scene} />
          {placement && (
            <group position={placement.position} quaternion={placement.quaternion}>
              {typeof screenContent === 'function' ? screenContent(placement) : screenContent}
            </group>
          )}
        </group>
      </group>
    </group>
  );
}
