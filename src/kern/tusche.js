// Tusche: der eine Shader für die ganze Welt. Grautöne aus Eckpunktfarben, eine klare Schattenkante,
// eingebrannte Schattierung und Umrisslinien. Nichts hängt von Zeit oder Blickrichtung ab, das Bild steht ruhig.
import * as THREE from 'three';

/** Töne als empfundene Helligkeit 0…1 */
export const T = { ink: 0.05, coal: 0.15, dark: 0.27, mid: 0.42, grey: 0.56, light: 0.72, paper: 0.88, white: 0.97 };
export const LAMPS = 4;

const v = value => ({ value });
/** Gemeinsame Werte aller Materialien */
export const U = {
  uSun: v(new THREE.Vector3(0.45, 0.8, 0.4).normalize()),
  uShade: v(0.5), uLight: v(1), uDark: v(0),
  uFog: v(new THREE.Vector4(0.2, 0.2, 0.2, 0)), uFogRange: v(new THREE.Vector2(20, 120)),
  uLine: v(0.0021), uBlood: v(new THREE.Color(0.25, 0.007, 0.011)),
  uLampP: v(Array.from({ length: LAMPS }, () => new THREE.Vector4(0, -99, 0, 0))),
  uLampD: v(Array.from({ length: LAMPS }, () => new THREE.Vector4(0, -1, 0, -2))),
  uLampF: v([0, 0, 0, 0]),
  uShadowMap: v(null), uShadowM: v(new THREE.Matrix4()), uShadowOn: v(0),
  uShadowTone: v(0.1), uTime: v(0),
  uTrip: v(0), uTripW: v(0), uTripT: v(0),
};

/** Rauschfarben: c Bildton, w Ort (gibt das Muster), s Musterdichte. Die Helligkeit von c bleibt. */
export const RAUSCH = /* glsl */`
uniform float uTrip, uTripT;
vec3 regenbogen(float h) { return 0.5 + 0.5 * cos(6.28318 * (h + vec3(0.0, 0.36, 0.64))); }
vec3 rausch(vec3 c, vec3 w, float s, float weit) {
  float l = dot(c, vec3(0.3333)), t = uTripT;
  vec3 q = w * s; q += 0.95 * sin(q.yzx * 1.6 + t * vec3(0.23, 0.17, 0.20)); q += 0.55 * sin(q.zxy * 2.7 - t * vec3(0.13, 0.21, 0.16));
  float f = q.x + q.y + q.z, ring = smoothstep(0.3, 0.7, 0.5 + 0.5 * sin(f * 5.0 + l * 4.0 - t * 0.8));
  float h = f * 0.16 + l * 0.5 + t * 0.035;
  vec3 k = mix(regenbogen(h), regenbogen(h + 0.42), ring); k = mix(k, regenbogen(l * 0.6 + w.y * 0.02 + t * 0.035), weit); // in der Ferne nur noch große Farbflächen, sonst flimmert es
  k = mix(vec3(dot(k, vec3(0.3333))), k, 1.35);
  vec3 o = k * (l * 1.35 + 0.07) + pow(l, 3.0) * 0.3;
  return mix(c, max(o, 0.0), uTrip);
}`;
const VERT = /* glsl */`
#include <common>
#include <skinning_pars_vertex>
attribute vec4 aN, aH, aC;
uniform float uLine, uTripW, uTripT;
varying vec3 vN, vW;
varying vec4 vC;
#ifdef TEX
varying vec2 vUv;
#endif
#ifdef USE_INSTANCING_COLOR
varying float vTint;
#endif
#ifdef FLAT
uniform float uFloor;
uniform vec3 uSun;
#endif
uniform float uTime;
void main() {
  vec3 p = position;
  #ifdef OUTLINE
  vec3 n = aH.xyz;
  #else
  vec3 n = aN.xyz;
  #endif
  #ifdef USE_SKINNING
  #include <skinbase_vertex>
  mat4 sk = skinWeight.x * boneMatX + skinWeight.y * boneMatY + skinWeight.z * boneMatZ + skinWeight.w * boneMatW;
  sk = bindMatrixInverse * sk * bindMatrix;
  p = (sk * vec4(p, 1.0)).xyz; n = mat3(sk) * n;
  #endif
  mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
  m = m * instanceMatrix;
  #endif
  #ifdef USE_INSTANCING_COLOR
  vTint = instanceColor.r;
  #endif
  vec4 w = m * vec4(p, 1.0);
  #ifdef WAVE
  w.y += (sin(w.x * 0.35 + uTime * 0.9) + sin(w.z * 0.28 - uTime * 0.7)) * 0.09;
  #endif
  #ifndef FLAT
  if (uTripW > 0.0) { // Die Welt atmet: in der Ferne deutlich, in Reichweite gar nicht
    float g = uTripW * clamp((length(w.xyz - cameraPosition) - 1.2) * 0.022, 0.0, 0.7);
    w.xz += g * vec2(sin(w.y * 0.5 + w.z * 0.1 + uTripT * 0.7), sin(w.y * 0.45 - w.x * 0.09 + uTripT * 0.55)); // nur seitwärts, sonst stechen Boden und Straße durcheinander
  }
  #endif
  float roh = floor(aC.w * 255.0 + 0.5), weh = floor(roh / 8.0);
  if (weh > 0.5) { // Wind: langsam, je Ort anders, unten fest
    float b = weh * 0.01 * (0.65 + 0.35 * sin(uTime * 0.21 + w.x * 0.04 + w.z * 0.03));
    w.xz += b * vec2(sin(uTime * 0.83 + w.x * 0.13 + w.z * 0.19), 0.7 * sin(uTime * 0.61 + w.x * 0.17 - w.z * 0.11));
  }
  vN = mat3(m) * n;
  vC = aC; vC.w = roh - weh * 8.0;
  #ifdef TEX
  vUv = uv;
  #endif
  #ifdef FLAT
  float up = max(w.y - uFloor, 0.0);
  w.xz -= uSun.xz / max(uSun.y, 0.35) * min(up, 3.0);
  w.y = uFloor + 0.012;
  if (vC.w > 0.5 && vC.w < 1.5) w = vec4(0.0);
  #endif
  vW = w.xyz;
  vec4 mv = viewMatrix * w;
  float d = -mv.z;
  float vDist = length(mv.xyz);
  float scale = length(m[0].xyz);
  // Tuschelinien werden in der Ferne blasser statt zu flimmern.
  if (vC.w > 0.5 && vC.w < 1.5) {
    #ifdef OUTLINE
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return;
    #else
    float px = aN.w * 0.0254 * scale * length(viewMatrix[0].xyz) / (max(vDist, 0.05) * 0.0008);
    vC.r = mix(vC.b, vC.r, smoothstep(0.45, 1.5, px));
    vC.b = 0.0;
    #endif
  }
  #ifdef OUTLINE
  vec3 vn = normalize(mat3(viewMatrix) * vN);
  float far = clamp(vDist, 0.12, 60.0);
  mv.xyz += vn * far * uLine * aH.w * 1.27 * mix(1.0, 0.4, smoothstep(8.0, 45.0, far));
  #endif
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */`
precision highp float;
precision highp sampler2DShadow;
varying vec3 vN, vW;
varying vec4 vC;
uniform vec4 uFog; uniform vec2 uFogRange;
uniform float uDark, uShadowTone;
uniform vec3 uBlood;
uniform float uRot;
#ifdef FLUSS
uniform float uTime;
#endif
${RAUSCH}
#ifdef USE_INSTANCING_COLOR
varying float vTint;
#endif
#if !defined(OUTLINE) && !defined(FLAT)
uniform vec3 uSun;
uniform float uShade, uLight, uShadowOn, uTint;
uniform vec4 uLampP[${LAMPS}], uLampD[${LAMPS}];
uniform float uLampF[${LAMPS}];
uniform sampler2DShadow uShadowMap;
uniform mat4 uShadowM;
#endif
#ifdef TEX
varying vec2 vUv;
uniform sampler2D uMap;
#endif
#ifdef ALPHA
uniform float uAlpha;
#endif
// Abstand je Bildpunkt: über große Flächen lässt er sich nicht aus den Ecken mitteln.
float fogAt() { return smoothstep(uFogRange.x, uFogRange.y, length(cameraPosition - vW)) * uFog.w; }
void main() {
  #ifdef OUTLINE
  float lo = 0.03;
  vec3 lc = mix(vec3(lo), uFog.rgb, fogAt() * 0.9);
  if (uTrip > 0.0) lc = mix(lc, regenbogen(dot(vW, vec3(0.21, 0.33, 0.17)) - uTripT * 0.09) * 0.62, uTrip * 0.55);
  gl_FragColor = vec4(lc, 1.0);
  #elif defined(FLAT)
  gl_FragColor = vec4(mix(vec3(uShadowTone), uFog.rgb, fogAt()), 1.0);
  #else
  float tone = vC.r;
  float a = 1.0;
  #ifdef TEX
  vec4 tx = texture2D(uMap, vUv);
  tone *= tx.r;
  a = tx.a;
  #ifdef CUT
  if (a < 0.5) discard;
  #endif
  #endif
  #ifdef USE_INSTANCING_COLOR
  tone *= vTint;
  #endif
  tone *= uTint;
  #ifdef FLUSS
  // Ruhig ziehende Linien: Wellenkämme im Wasser, glühende Adern in der Lava. In der Ferne laufen sie sanft aus.
  float ft = uTime * (FLUSS == 1 ? 0.5 : 0.22);
  vec2 fq = vW.xz * (FLUSS == 1 ? 0.62 : 0.5) + vec2(0.35, 0.2) * ft; fq += 0.75 * sin(fq.yx * 1.31 + ft * vec2(0.7, 0.55)); fq += 0.38 * sin(fq.yx * 2.7 - ft * vec2(0.8, 0.65));
  float ff = sin(fq.x * 1.7) + sin(fq.y * 1.9), fb = fwidth(ff), fk = 1.0 - smoothstep(0.35, 1.1, fb);
  #if FLUSS == 1
  float fl = 1.0 - smoothstep(0.05, 0.05 + fb * 1.4 + 0.02, abs(ff - 0.9));
  tone = mix(tone * 1.12, mix(tone * (ff > 0.9 ? 1.7 : 1.0), 0.62, fl), fk);
  #else
  float fl = smoothstep(0.16, 0.24 + fb, abs(ff));
  tone = mix(0.55, mix(0.98, 0.13 + 0.05 * step(0.0, ff), fl), fk);
  #endif
  #endif
  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  float ndl = dot(N, uSun);
  float sh = 1.0;
  if (uShadowOn > 0.5) {
    vec4 s = uShadowM * vec4(vW + N * 0.05, 1.0);
    if (all(greaterThan(s.xyz, vec3(0.002))) && all(lessThan(s.xyz, vec3(0.998)))) sh = smoothstep(0.25, 0.75, texture(uShadowMap, s.xyz));
  }
  float lit = smoothstep(-0.02, 0.07, ndl) * sh;
  float light = mix(uShade, 1.0, lit) + 0.09 * smoothstep(0.5, 0.58, ndl) * sh;
  light *= 0.92 + 0.08 * N.y;
  light *= uLight;
  vec3 V = normalize(cameraPosition - vW);
  for (int i = 0; i < ${LAMPS}; i++) {
    if (uLampF[i] <= 0.0) continue;
    vec3 L = uLampP[i].xyz - vW; float d = length(L); L /= max(d, 0.001);
    float at = 1.0 - smoothstep(uLampP[i].w * 0.35, uLampP[i].w, d);
    if (uLampD[i].w > -1.5) at *= smoothstep(uLampD[i].w, uLampD[i].w + 0.03, dot(-L, uLampD[i].xyz));
    light += at * uLampF[i] * mix(0.25, 1.0, smoothstep(-0.05, 0.12, dot(N, L)));
  }
  light = min(light, 1.12);
  light *= mix(0.32, 1.0, smoothstep(0.02, 0.8, vC.g));
  float c = tone * light;
  bool blood = vC.w > 2.5 && vC.w < 3.5, auge = vC.w > 3.5;
  // Schwarze Körper bekommen einen schmalen Saum, damit ihre Form lesbar bleibt.
  float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  c += rim * 0.13 * (1.0 - smoothstep(0.1, 0.4, tone)) * min(light, 1.0);
  vec3 col = blood ? uBlood * (0.6 + 0.6 * light) : vec3(c);
  if (auge) col = mix(col, vec3(0.6, 0.045, 0.03) * (0.45 + 0.75 * light), uRot);
  float gloss = blood ? 0.8 : vC.b;
  if (gloss > 0.01) {
    float s = max(dot(N, normalize(uSun + V)), 0.0);
    col += smoothstep(0.93, 0.95, s) * gloss * (blood ? vec3(0.26, 0.07, 0.07) : vec3(0.75)) * lit * min(uLight, 1.0);
  }
  if (vC.w > 1.5 && vC.w < 2.5) col = vec3(tone);
  col = mix(col, uFog.rgb, fogAt());
  if (uTrip > 0.0) col = rausch(col, vW, 0.16, smoothstep(22.0, 90.0, length(cameraPosition - vW)));
  #ifdef ALPHA
  a *= uAlpha;
  #endif
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), a);
  #endif
}`;

const cache = new Map();
/** Material holen. o: map, outline, flat (Bodenschatten), double, cut, alpha, tint, wave, own (nicht teilen) */
export function ink(o = {}) {
  const key = [o.map?.uuid, o.outline, o.flat, o.double, o.cut, o.alpha !== undefined, o.wave, o.fluss].join('|');
  if (!o.own && o.alpha === undefined && o.tint === undefined && cache.has(key)) return cache.get(key);
  const d = {};
  if (o.map) d.TEX = 1; if (o.outline) d.OUTLINE = 1; if (o.flat) d.FLAT = 1; if (o.cut) d.CUT = 1; if (o.alpha !== undefined) d.ALPHA = 1; if (o.wave) d.WAVE = 1; if (o.fluss) d.FLUSS = o.fluss; // 1 Wasser, 2 Lava
  const m = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, defines: d,
    uniforms: { ...U, uMap: v(o.map ?? null), uTint: v(o.tint ?? 1), uAlpha: v(o.alpha ?? 1), uFloor: v(0), uRot: v(0) },
    side: o.outline ? THREE.BackSide : o.double ? THREE.DoubleSide : THREE.FrontSide,
    transparent: o.alpha !== undefined, depthWrite: o.alpha === undefined,
  });
  if (o.flat) { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; }
  if (!o.own && o.alpha === undefined && o.tint === undefined) cache.set(key, m);
  return m;
}

/** Schatten der festen Kulisse: einmal je Szene in eine Karte gerechnet. */
let rt = null, depthMat = null;
export function bakeShadow(renderer, root, center, half, size = 2048) {
  if (!rt) {
    rt = new THREE.WebGLRenderTarget(size, size, { depthBuffer: true, colorSpace: THREE.NoColorSpace });
    rt.depthTexture = new THREE.DepthTexture(size, size, THREE.UnsignedIntType);
    rt.depthTexture.compareFunction = THREE.LessEqualCompare;
    rt.depthTexture.magFilter = rt.depthTexture.minFilter = THREE.LinearFilter;
    U.uShadowMap.value = rt.depthTexture;
    depthMat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  }
  const cam = new THREE.OrthographicCamera(-half, half, half, -half, 0.1, half * 4);
  cam.position.copy(center).addScaledVector(U.uSun.value, half * 2); cam.lookAt(center); cam.updateMatrixWorld();
  const scene = new THREE.Scene(), keep = root.parent, hidden = [];
  root.updateWorldMatrix(true, true);
  root.traverse(o => { if (o.isMesh && (o.userData.noShadow || o.material.defines?.OUTLINE || o.material.transparent)) { if (o.visible) hidden.push(o); o.visible = false; } });
  scene.add(root); scene.overrideMaterial = depthMat;
  const xr = renderer.xr.enabled, old = renderer.getRenderTarget(); renderer.xr.enabled = false;
  U.uShadowOn.value = 0;
  renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(old);
  renderer.xr.enabled = xr;
  if (keep) keep.add(root); else scene.remove(root);
  for (const o of hidden) o.visible = true;
  U.uShadowM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5 - 0.0012, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
  U.uShadowOn.value = 1;
}
export function noShadow() { U.uShadowOn.value = 0; }

/** Stimmung einer Szene */
export function mood(o = {}) {
  U.uSun.value.set(...(o.sun ?? [0.45, 0.8, 0.4])).normalize();
  U.uShade.value = o.shade ?? 0.5; U.uLight.value = o.light ?? 1;
  const f = o.fog ?? null;
  U.uFog.value.set(f ? f[0] : 0, f ? f[0] : 0, f ? f[0] : 0, f ? f[3] ?? 1 : 0);
  if (f) U.uFogRange.value.set(f[1], f[2]);
  U.uShadowTone.value = o.shadow ?? 0.1;
  for (let i = 0; i < LAMPS; i++) lamp(i, null);
}
/** Lampe i setzen: Ort, Reichweite, Stärke, optional Kegel (Richtung, Kosinus). null schaltet aus. */
export function lamp(i, pos, range = 5, power = 1, dir = null, cone = 0.85) {
  if (!pos) { U.uLampF.value[i] = 0; return; }
  U.uLampP.value[i].set(pos.x, pos.y, pos.z, range); U.uLampF.value[i] = power;
  if (dir) U.uLampD.value[i].set(dir.x, dir.y, dir.z, cone); else U.uLampD.value[i].set(0, -1, 0, -2);
}
