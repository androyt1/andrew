export const fogVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const fogFragment = /* glsl */ `
uniform float uTime;
uniform float uBurst;
uniform float uScroll;
uniform float uStrength;
uniform vec2 uResolution;
varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(17.0, 9.0);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = vec2(uv.x * aspect, uv.y);
  float t = uTime * 0.055;
  float sp = 1.0 + uBurst * 0.6;

  vec2 q = p * 1.45;
  float n1 = fbm(q + vec2(t * sp, -t * 1.1 * sp) + uScroll * 1.3);
  vec2 warp = vec2(n1, fbm(q + vec2(5.2 - t * 0.6, 1.3 + t * 0.4)));
  float n2 = fbm(q * 1.25 + warp * 1.6 + vec2(-t * 0.8, t * 0.5 + uScroll * 2.2));

  float smoke = smoothstep(0.38, 1.05, n1 * 0.62 + n2 * 0.66);
  smoke = pow(smoke, 1.35);

  float edge = smoothstep(0.0, 0.28, uv.x)
    * smoothstep(1.0, 0.72, uv.x)
    * smoothstep(0.0, 0.22, uv.y)
    * smoothstep(1.0, 0.82, uv.y);

  vec3 cold = vec3(0.8, 0.85, 0.91);
  vec3 steel = vec3(0.4, 0.45, 0.52);
  vec3 white = vec3(0.95, 0.97, 1.0);
  vec3 col = mix(cold, steel, smoothstep(0.2, 0.9, n2));
  col = mix(col, white, smoothstep(0.62, 1.0, n1) * 0.5);

  float alpha = smoke * edge * (0.19 + uBurst * 0.6 + uScroll * 0.07) * uStrength;
  gl_FragColor = vec4(col * alpha, alpha);
}
`;
