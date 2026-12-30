// Der Stoff der Schrecken: gleiche Eckpunkte wie die Tusche, aber mit eigenem Licht und ohne alles, was die Welt braucht.
// Liegt in der durchsichtigen Liste (nach der Welt), schreibt trotzdem Tiefe. Ein Programm je Bauart, das bleibt für immer übersetzt.
import * as THREE from 'three';
import { U } from '../kern/tusche.js';

const v = value => ({ value });
/** Ein Lichtsatz für alle Schrecken, es läuft immer nur einer */
export const L = {
  uSonne: v(new THREE.Vector3(0.2, -0.4, 0.8).normalize()), uSchatten: v(0.3), uHell: v(1),
  uLP: v([0, 1, 2].map(() => new THREE.Vector4(0, -99, 0, 1))), uLF: v([0, 0, 0]),
  uNacht: v(new THREE.Vector2(0, 0)), uStrich: v(0.0017), uGlanz: v(0.93), uBlut: U.uBlood,
};
const VERT = /* glsl */`
#include <common>
#include <skinning_pars_vertex>
attribute vec4 aN, aH, aC;
uniform float uStrich;
varying vec3 vN, vW; varying vec4 vC;
#ifdef TEX
varying vec2 vUv;
#endif
#ifdef USE_INSTANCING_COLOR
varying float vTint;
#endif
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
  sk = bindMatrixInverse * sk * bindMatrix; p = (sk * vec4(p, 1.0)).xyz; n = mat3(sk) * n;
  #endif
  mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
  m = m * instanceMatrix;
  #endif
  #ifdef USE_INSTANCING_COLOR
  vTint = instanceColor.r;
  #endif
  vec4 w = m * vec4(p, 1.0); vN = mat3(m) * n; vW = w.xyz; vC = aC; vC.w = mod(floor(aC.w * 255.0 + 0.5), 8.0);
  #ifdef TEX
  vUv = uv;
  #endif
  vec4 mv = viewMatrix * w; float d = length(mv.xyz);
  if (vC.w > 0.5 && vC.w < 1.5) {
    #ifdef OUTLINE
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return;
    #else
    vC.r = mix(vC.b, vC.r, smoothstep(0.45, 1.5, aN.w * 0.0254 * length(m[0].xyz) * length(viewMatrix[0].xyz) / (max(d, 0.05) * 0.0008))); vC.b = 0.0;
    #endif
  }
  #ifdef OUTLINE
  mv.xyz += normalize(mat3(viewMatrix) * vN) * clamp(d, 0.1, 60.0) * uStrich * aH.w * 1.27 * mix(1.0, 0.4, smoothstep(8.0, 45.0, d));
  #endif
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = /* glsl */`
precision highp float;
varying vec3 vN, vW; varying vec4 vC;
uniform vec2 uNacht; uniform float uAlpha;
#ifdef USE_INSTANCING_COLOR
varying float vTint;
#endif
#ifdef TEX
varying vec2 vUv; uniform sampler2D uMap;
#endif
#ifndef OUTLINE
uniform vec3 uSonne, uBlut; uniform float uSchatten, uHell, uTint, uGlanz, uLF[3]; uniform vec4 uLP[3];
#endif
void main() {
  float d = length(cameraPosition - vW), nacht = uNacht.y > 0.0 ? 1.0 - smoothstep(uNacht.x, uNacht.y, d) : 1.0, a = uAlpha;
  #ifdef OUTLINE
  gl_FragColor = vec4(vec3(0.02) * nacht, a);
  #else
  float tone = vC.r * uTint; bool blut = vC.w > 2.5 && vC.w < 3.5;
  #ifdef USE_INSTANCING_COLOR
  tone *= vTint;
  #endif
  #ifdef TEX
  vec4 tx = texture2D(uMap, vUv); tone *= tx.g; a *= tx.a; float rot = clamp((tx.r - tx.g) * 1.6, 0.0, 1.0);
  #endif
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 V = normalize(cameraPosition - vW);
  float ndl = dot(N, uSonne), lit = smoothstep(-0.02, 0.08, ndl), light = (mix(uSchatten, 1.0, lit) + 0.09 * smoothstep(0.5, 0.58, ndl)) * uHell, kante = uGlanz + (1.0 - uGlanz) * 0.28, glanz = smoothstep(uGlanz, kante, dot(N, normalize(uSonne + V))) * lit * min(uHell, 1.0);
  for (int i = 0; i < 3; i++) { if (uLF[i] <= 0.0) continue; vec3 l = uLP[i].xyz - vW; float e = length(l); l /= max(e, 0.001); float k = (1.0 - smoothstep(uLP[i].w * 0.3, uLP[i].w, e)) * uLF[i]; light += k * mix(0.12, 1.0, smoothstep(-0.05, 0.12, dot(N, l))); glanz += smoothstep(uGlanz, kante, dot(N, normalize(l + V))) * min(k, 1.0); }
  light = min(light, 1.15) * mix(0.3, 1.0, smoothstep(0.02, 0.8, vC.g));
  float c = tone * light; c += pow(1.0 - max(dot(N, V), 0.0), 3.0) * 0.13 * (1.0 - smoothstep(0.1, 0.4, tone)) * min(light, 1.0);
  vec3 col = blut ? uBlut * (0.35 + 0.95 * light) : vec3(c); float gloss = blut ? 0.8 : vC.b;
  col += min(glanz, 1.0) * gloss * (blut ? vec3(0.26, 0.07, 0.07) : vec3(0.75));
  if (vC.w > 1.5 && vC.w < 2.5) { col = vec3(tone); light = 0.6; }
  #ifdef TEX
  col = mix(col, uBlut * (0.35 + 0.95 * light), rot);
  #endif
  gl_FragColor = vec4(clamp(col, 0.0, 1.0) * nacht, a);
  #endif
}`;
const lager = new Map();
/** Stoff holen. o: linie (Umriss), knochen, viele (Bauart, damit nie umgeschaltet wird), bild (Textur), beid (beidseitig), eigen (nicht teilen) */
export function stoff(o = {}) {
  const key = [o.linie, o.knochen, o.viele, o.beid, o.bild?.uuid].map(x => x ?? '').join('|'); if (!o.eigen && lager.has(key)) return lager.get(key);
  const d = {}; if (o.linie) d.OUTLINE = 1; if (o.bild) d.TEX = 1;
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, defines: d, uniforms: { ...L, uMap: v(o.bild ?? null), uTint: v(o.tint ?? 1), uAlpha: v(o.alpha ?? 1), uRot: v(0) }, side: o.linie ? THREE.BackSide : o.beid ? THREE.DoubleSide : THREE.FrontSide, transparent: true, depthWrite: true });
  if (!o.eigen && !o.bild) lager.set(key, m); return m;
}
/** Kuppel um den Kopf. Setzt die Tiefe auf „ganz fern“, danach liegt alles aus der Bühne vor der Welt. */
export function kuppel(ordnung, tiefe) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: tiefe, depthTest: tiefe, depthFunc: THREE.AlwaysDepth, uniforms: { uAlpha: v(0), uTon: v(0), uRot: v(0), uLoch: v(new THREE.Vector4(0, 0, -1, -9)), uWeich: v(0.3), uBlut: U.uBlood },
    vertexShader: `varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); ${tiefe ? 'gl_Position.z = gl_Position.w * 0.99999;' : ''} }`,
    fragmentShader: 'precision highp float; varying vec3 vD; uniform float uAlpha, uTon, uRot, uWeich; uniform vec3 uBlut; uniform vec4 uLoch; void main() { float w = acos(clamp(dot(normalize(vD), uLoch.xyz), -1.0, 1.0)); gl_FragColor = vec4(mix(vec3(uTon), uBlut, uRot), uAlpha * smoothstep(uLoch.w, uLoch.w + uWeich, w)); }' }));
  m.renderOrder = ordnung; m.frustumCulled = false; m.visible = false; m.userData.noShadow = true; return m;
}
