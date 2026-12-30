// Das Eis der Bucht. Ein eigener Stoff zeichnet Blankeis mit Tiefe, Schneewehen, den Schatten, der darunter zieht, die Risse der sechs Wege und das offene Wasser.
// Alles hängt nur am Zustand der Karte und an der gemeinsamen Uhr, nie an der Bildrate.
import * as THREE from 'three';
import { U, TRIPU, RAUSCH } from '../../kern/tusche.js';
import { texture } from '../../kern/texturen.js';
import { v3, clamp, lerp } from '../../kern/welt.js';
import * as N from './walfriedhof-netz.js';
const { sin, cos, PI, hypot, max, min } = Math, TAU = PI * 2;
export const GLIEDER = 7;

const VERT = /* glsl */`
varying vec3 vW; varying vec4 vS; varying vec2 vR;
#ifdef WEG
attribute vec4 aS; uniform float uStufe[6], uOffen[6];
#endif
uniform float uTime;
void main() { vec4 w = modelMatrix * vec4(position, 1.0);
  #ifdef WEG
  vS = aS; int k = int(aS.z + 0.5); vR = vec2(uStufe[k], uOffen[k]);
  #endif
  vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG = /* glsl */`
precision highp float; precision highp sampler2DShadow;
varying vec3 vW; varying vec4 vS; varying vec2 vR;
uniform sampler2D uEis, uRiss; uniform vec3 uTier[${GLIEDER}]; uniform vec4 uKopf; uniform float uTief, uTime, uShade, uLight, uShadowOn; uniform vec4 uFog, uZiel; uniform vec2 uFogRange; uniform vec4 uLampP[4], uLampD[4]; uniform float uLampF[4]; uniform sampler2DShadow uShadowMap; uniform mat4 uShadowM;
${RAUSCH}
float rausch(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); vec4 a = fract(sin(vec4(dot(i, vec2(12.99, 78.23)), dot(i + vec2(1.0, 0.0), vec2(12.99, 78.23)), dot(i + vec2(0.0, 1.0), vec2(12.99, 78.23)), dot(i + 1.0, vec2(12.99, 78.23)))) * 43758.55); return mix(mix(a.x, a.y, f.x), mix(a.z, a.w, f.x), f.y); }
/** Abstand zum Leib unter dem Eis, negativ: darunter */
float leib(vec2 p) { float d = 99.0; for (int i = 0; i < ${GLIEDER - 1}; i++) { vec2 a = uTier[i].xy, b = uTier[i + 1].xy - a, q = p - a; float t = clamp(dot(q, b) / max(dot(b, b), 0.001), 0.0, 1.0); d = min(d, length(q - b * t) - mix(uTier[i].z, uTier[i + 1].z, t)); } return d; }
void main() {
  vec3 zu = cameraPosition - vW; float weit = length(zu); vec3 V = zu / weit; vec2 schraeg = -V.xz / max(V.y, 0.16); float nah = 1.0 - smoothstep(30.0, 95.0, weit);
  float sh = 1.0; if (uShadowOn > 0.5) { vec4 s = uShadowM * vec4(vW + vec3(0.0, 0.05, 0.0), 1.0); if (all(greaterThan(s.xyz, vec3(0.002))) && all(lessThan(s.xyz, vec3(0.998)))) sh = smoothstep(0.25, 0.75, texture(uShadowMap, s.xyz)); }
  vec3 e = texture2D(uEis, vW.xz / 8.0).rgb; float tief = texture2D(uEis, vW.xz / 11.0 + schraeg * 0.075 + 0.37).g, gross = rausch(vW.xz * 0.11 + 3.0);
  float c = 0.33 + 0.1 * gross + tief * 0.42 * nah; float d = leib(vW.xz + schraeg * uTief); float schatten = smoothstep(1.6, -0.9, d) * uKopf.w; c = mix(c, 0.045, schatten * 0.93);
  for (int s = 0; s < 2; s++) { vec2 q = vW.xz + schraeg * uTief - uKopf.xy, r = vec2(cos(uKopf.z), sin(uKopf.z)), n = vec2(-r.y, r.x) * (s == 0 ? 1.0 : -1.0); float o = length(q - n * 2.35); c = mix(c, 0.82, smoothstep(0.62, 0.42, o) * uKopf.w); c = mix(c, 0.02, smoothstep(0.24, 0.16, o) * uKopf.w); }
  c += e.r * 0.5 * (0.35 + 0.65 * nah); float glanz = pow(1.0 - max(V.y, 0.0), 4.0); c = mix(c, 0.52 + 0.1 * gross, glanz * 0.55);
  float z = length(vW.xz - uZiel.xy); if (uZiel.w > 0.0) { float w = atan(vW.z - uZiel.y, vW.x - uZiel.x), ri = abs(z - uZiel.z * (0.93 + 0.07 * rausch(vec2(w * 3.0, 1.0)))); c = mix(c, 0.03, uZiel.w * smoothstep(0.32, 0.16, ri)); float st = abs(fract(w * 1.75 + 0.35 * rausch(vec2(z * 0.9, floor(w * 1.75)))) - 0.5); c = mix(c, 0.04, uZiel.w * smoothstep(0.035, 0.015, st * (0.2 + z * 0.13)) * smoothstep(uZiel.z * 1.35, uZiel.z * 0.8, z)); c = mix(c, 0.05, uZiel.w * smoothstep(1.7, 1.2, z)); }
  float a = 1.0;
  #ifdef WEG
  float q = abs(vS.y), rand = 0.42 * (rausch(vec2(vS.x * 0.7, vS.z * 9.0 + sign(vS.y) * 5.0)) - 0.5) + 0.2 * (rausch(vec2(vS.x * 2.3, vS.z * 3.0 + sign(vS.y) * 7.0)) - 0.5);
  c = c * 0.86 + 0.02; vec3 k = texture2D(uRiss, vec2(vS.x / 7.0 + vS.z * 0.37, vS.y / 7.0 + 0.5)).rgb; float front = q / 3.3 * 0.7 + 0.5 * rausch(vec2(vS.x * 0.35, vS.z * 5.0));
  vec3 da = clamp((vec3(vR.x) - vec3(0.0, 1.0, 2.0)) * 1.5 - front * 0.5, 0.0, 1.0); da = smoothstep(vec3(0.0), vec3(0.2), da) * smoothstep(0.25, 0.55, k); float ri = max(da.r, max(da.g, da.b)); c += 0.16 * max(smoothstep(1.0, 2.0, vR.x) * 0.6, da.g) * (0.5 + 0.5 * k.r); c = mix(c, 0.965, max(da.r, da.g) * (1.0 - 0.0)); c = mix(c, 0.03, max(da.b, da.g * smoothstep(0.75, 0.95, k.g) * 0.9));
  // Offenes Wasser zwischen zackigen Kanten
  float kante = 2.95 + rand * 1.5 + 0.35 * (abs(fract(vS.x * 0.23 + rand) - 0.5) * 2.0 - 0.5), auf = kante * smoothstep(0.0, 1.0, vR.y) * smoothstep(1.4, 4.2, min(vS.x, vS.w - vS.x)); if (vR.y > 0.001) { vec2 f = vW.xz * 0.62 + vec2(0.35, 0.2) * uTime * 0.5; f += 0.75 * sin(f.yx * 1.31 + uTime * vec2(0.35, 0.27)); f += 0.38 * sin(f.yx * 2.7 - uTime * vec2(0.4, 0.32)); float ff = sin(f.x * 1.7) + sin(f.y * 1.9), fb = fwidth(ff), l = 1.0 - smoothstep(0.05, 0.07 + fb * 1.4, abs(ff - 0.9)); float w = mix(0.035, 0.05, step(0.9, ff)) + l * 0.34 * (1.0 - smoothstep(0.35, 1.1, fb)); w = mix(w, 0.02, schatten * 0.7); c = mix(c, 0.97, smoothstep(auf + 0.34, auf + 0.22, q) * step(0.01, auf)); c = mix(c, w, smoothstep(auf + 0.06, auf - 0.04, q)); }
  float bank = smoothstep(2.98 + rand, 3.08 + rand, q); c = mix(c, 0.93 - 0.2 * smoothstep(3.5, 3.1, q + rand * 0.5), bank); if (q > 3.62 + rand * 1.4) discard;
  #else
  float u = length(vW.xz - vec2(${N.BUCHT[0].toFixed(1)}, ${N.BUCHT[1].toFixed(1)})), schnee = smoothstep(0.56, 0.64, e.b * 0.55 + gross * 0.42 + 0.3 * smoothstep(${(N.BR - 9).toFixed(1)}, ${(N.BR + 0.5).toFixed(1)}, u)) ; c = mix(c, 0.86 + 0.05 * e.b, schnee * (1.0 - schatten * 0.35));
  #endif
  vec3 zl = uLampP[3].xyz - vW; float ll = length(zl), turm = uLampF[3] * smoothstep(uLampP[3].w, uLampP[3].w * 0.4, ll) * smoothstep(uLampD[3].w, uLampD[3].w + 0.03, dot(-zl / max(ll, 0.01), uLampD[3].xyz)); c *= mix(uShade * 1.05, 1.0, sh) * uLight + turm; vec3 col = vec3(c); float nebel = smoothstep(uFogRange.x, uFogRange.y, weit) * uFog.w; col = mix(col, uFog.rgb, nebel);
  if (uTrip > 0.0) col = mix(col, regenbogen(c * 0.6 + dot(vW.xz, vec2(0.03, 0.021)) + uTripT * 0.04) * (0.25 + 0.9 * c), uTrip * 0.8);
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), a);
}`;

/** Bandnetz eines Wegs: s längs, q quer. Ergebnis hängt sich an o an */
function band(o, w, B, k, breit) { const n = w.n, Q = [-breit, -breit / 2, 0, breit / 2, breit], v0 = o.P.length / 3; for (let i = 0; i <= n; i++) { const s = w.L * i / n; for (const q of Q) { const p = B.ort(w, s, q || 0.001).pos; o.P.push(p.x, p.y + 0.03 - 0.02 * Math.abs(q), p.z); o.S.push(s, q, k, w.L); } if (i) for (let e = 0; e < 4; e++) { const a = v0 + (i - 1) * 5 + e, b = v0 + i * 5 + e; o.I.push(a, b + 1, b, a, a + 1, b + 1); } } }

export class Eis {
  constructor(B) {
    this.B = B; this.tier = Array.from({ length: GLIEDER }, () => v3()); this.kopf = new THREE.Vector4(); this.ziel = new THREE.Vector4(0, 0, 9, 0); this.stufe = [0, 0, 0, 0, 0, 0]; this.offen = [0, 0, 0, 0, 0, 0]; const v = value => ({ value }), E = texture('walfriedhof_eis', {}), R = texture('walfriedhof_riss', {});
    const uni = { ...U, ...TRIPU, uEis: v(E), uRiss: v(R), uTier: v(this.tier), uKopf: v(this.kopf), uTief: v(1.9), uZiel: v(this.ziel), uStufe: v(this.stufe), uOffen: v(this.offen) }; this.uni = uni; this.g = new THREE.Group();
    const P = [N.BUCHT[0], 0, N.BUCHT[1]], I = [], m = 72, ringe = 5; for (let r = 1; r <= ringe; r++) for (let i = 0; i < m; i++) { const a = i / m * TAU, q = (N.ufer(a) + 2.6) * r / ringe; P.push(N.BUCHT[0] + cos(a) * q, 0, N.BUCHT[1] + sin(a) * q); } for (let i = 0; i < m; i++) { const j = (i + 1) % m; I.push(0, 1 + j, 1 + i); for (let r = 1; r < ringe; r++) { const a = 1 + (r - 1) * m, b = 1 + r * m; I.push(a + i, a + j, b + j, a + i, b + j, b + i); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const eis = this.eis = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: uni }));
    const o = { P: [], S: [], I: [] }; this.W = N.DUENN.map((id, k) => { const w = B.weg(id); band(o, w, B, k, 4.6); return w; }); const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(o.P, 3)); h.setAttribute('aS', new THREE.Float32BufferAttribute(o.S, 4)); h.setIndex(o.I);
    const wege = this.wege = new THREE.Mesh(h, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: uni, defines: { WEG: 1 }, side: THREE.DoubleSide })); for (const x of [eis, wege]) { x.userData.noShadow = x.userData.own = true; x.frustumCulled = false; this.g.add(x); }
  }
  /** Leib unter das Eis legen: Kopf (x, z), Blickwinkel w (atan2(z, x)), Kurve, Sichtbarkeit */
  lege(pts, da) { const R = [2.6, 3.3, 3.2, 2.5, 1.5, 0.6, 2.4]; pts.forEach((p, i) => this.tier[i].set(p[0], p[1], R[i] * da)); const [a, b] = pts; this.kopf.set(lerp(a[0], b[0], 0.3), lerp(a[1], b[1], 0.3), Math.atan2(a[1] - b[1], a[0] - b[0]), clamp(da)); }
  weg() { for (const m of [this.eis, this.wege]) { m.geometry.dispose(); m.material.dispose(); } }
}
export { sin, hypot, max, min };
