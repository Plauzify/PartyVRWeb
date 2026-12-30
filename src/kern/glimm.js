// Alles, was glimmt: das brennende Papier samt Glutrand und Asche, die Feuerzeugflamme, der Rauchfaden, fallende Asche, Funken und Samen.
// Papier, Glut und Asche sind ein einziges Rohr. Wo der Rand gerade verläuft, rechnet der Shader je Bildpunkt, darum wandert er stufenlos.
import * as THREE from 'three';
import { U, TRIPU, RAUSCH } from './tusche.js';
import { W, tick, rand, clamp, damp, v3 } from './welt.js';
import { make, many } from './modelle.js';
import { fx } from './effekte.js';
import { play } from './ton.js';

const ZART = /* glsl */`
float z3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float korn(vec3 x) { vec3 i = floor(x), f = x - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(z3(i), z3(i + vec3(1,0,0)), f.x), mix(z3(i + vec3(0,1,0)), z3(i + vec3(1,1,0)), f.x), f.y), mix(mix(z3(i + vec3(0,0,1)), z3(i + vec3(1,0,1)), f.x), mix(z3(i + vec3(0,1,1)), z3(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
/** Rohr mit 34 Ringen: Kennzahl k 0…1 Papier, 1…2 Glutzone, 2…3 Asche, 3…4 Kuppe */
function rohr(seg = 20) {
  const ringe = [0, 0.3, 0.6, 0.85, 1, 1.12, 1.24, 1.36, 1.48, 1.6, 1.72, 1.86, 2, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 3, 3.3, 3.6, 3.85, 4], pos = [], idx = [], g = new THREE.BufferGeometry();
  ringe.forEach((k, i) => { for (let j = 0; j <= seg; j++) { pos.push(j / seg * Math.PI * 2, k, 0); if (i && j < seg) { const q = (i - 1) * (seg + 1) + j, r = q + seg + 1; idx.push(q, r, q + 1, r, r + 1, q + 1); } } });
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, -0.05), 0.12); return g;
}
const FORM = /* glsl */`
precision highp float; precision highp int;
uniform vec4 uMass; // Papierlänge, Aschelänge, Radius am Filter, Radius an der Spitze der vollen Länge
uniform vec4 uGlimm; // Glut 0…1, Saat, abgebrannte Strecke, Joint 0/1
uniform vec3 uKrumm; uniform float uVoll, uKalt, uZeit;
float radius(float s) { return mix(uMass.z, uMass.w, clamp(s / uVoll, 0.0, 1.0)); }
/** Glutrand: läuft um das Papier herum verschieden weit vor und verschiebt sich mit dem Abbrand */
float randZ(float a) { float w = uGlimm.z * 900.0, q = uGlimm.y; return 0.00052 * (1.0 + 0.6 * uGlimm.w) * (sin(a * 2.0 + q + w * 0.23) + 0.7 * sin(a * 3.0 - q * 2.0 - w * 0.31) + 0.45 * sin(a * 7.0 + q * 3.0 + w * 0.5) + 0.3 * sin(a * 13.0 - q + w)) * (1.0 - uKalt); }`;
const ROHR_V = /* glsl */`
#include <common>
${FORM} ${ZART}
uniform float uLine; varying vec3 vP, vN, vW; varying float vS, vA, vK;
void main() {
  float a = position.x, k = position.y, L = uMass.x, A = uMass.y, z = 0.0028, s, r; vec2 c = vec2(cos(a), sin(a));
  if (k <= 1.0) s = k * max(L - z, 0.0); else if (k <= 2.0) s = mix(max(L - z, 0.0), L + min(z, A), k - 1.0); else if (k <= 3.0) s = mix(L + min(z, A), L + A, k - 2.0); else s = L + A;
  r = radius(min(s, L)); float asche = smoothstep(L - 0.0002, L + 0.0012, s) * (1.0 - uKalt), n = korn(vec3(c * 2.2, s * 620.0 + uGlimm.y)), kuppe = clamp(k - 3.0, 0.0, 1.0);
  r *= 1.0 - asche * (0.1 - 0.17 * (n - 0.4)) - 0.16 * smoothstep(L + 0.003, L + 0.016, s) * asche; r *= 1.0 - 0.12 * uGlimm.w * (1.0 - asche) * (korn(vec3(c * 1.6, s * 190.0)) - 0.5);
  if (kuppe > 0.0) { r *= mix(sqrt(max(0.0, 1.0 - kuppe * kuppe)), 1.0 - kuppe, uKalt); s += mix(0.0024 * kuppe * (0.7 + 0.6 * n), -0.0004 * kuppe, uKalt); }
  float u = max(s - L, 0.0); vec3 p = vec3(c * r, -s); p.xy += uKrumm.xy * u * u; p.z += dot(uKrumm.xy, uKrumm.xy) * u * u * u * 0.6;
  vec3 N = normalize(vec3(c, mix(0.0, -1.0, kuppe * kuppe) + (r - radius(s)) * 90.0 * asche * sin(s * 3000.0))); vN = mat3(modelMatrix) * N; vP = vec3(c, s); vS = s; vA = a; vK = k; vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; vec4 mv = viewMatrix * w;
  #ifdef OUTLINE
  mv.xyz += normalize(mat3(viewMatrix) * vN) * clamp(length(mv.xyz), 0.12, 60.0) * uLine * 0.62;
  #endif
  gl_Position = projectionMatrix * mv;
}`;
const ROHR_F = /* glsl */`
${FORM} ${ZART} ${RAUSCH}
uniform vec3 uSun; uniform float uShade, uLight; varying vec3 vP, vN, vW; varying float vS, vA, vK;
void main() {
  #ifdef OUTLINE
  float d = vS - uMass.x - randZ(vA), g = uGlimm.x * (1.0 - uKalt) * smoothstep(-0.0008, 0.0002, d) * exp(-max(d, 0.0) * 300.0); // am Glutrand leuchtet auch der Umriss
  gl_FragColor = vec4(mix(mix(vec3(0.03), regenbogen(vS * 9.0) * 0.4, uTrip * 0.7), vec3(1.0), clamp(g * 1.7, 0.0, 1.0)), 1.0);
  #else
  float L = uMass.x, G = uGlimm.x, d = vS - L - randZ(vA), j = uGlimm.w, s = vS; vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float ndl = dot(N, uSun), licht = (mix(uShade, 1.0, smoothstep(-0.05, 0.1, ndl)) + 0.06) * uLight, heiss = 0.0, ton;
  // Papier: feine Ringe bei der Zigarette, Falten und Klebenaht beim Joint
  float n = korn(vec3(vP.xy * 3.0, s * 700.0)), n2 = korn(vec3(vP.xy * 7.0, s * 2300.0)); ton = 0.97 - 0.05 * n;
  if (j < 0.5) ton -= 0.05 * smoothstep(0.35, 0.5, abs(fract(s * 520.0) - 0.5)); else { float f = abs(korn(vec3(vP.xy * 4.5, s * 95.0 + 3.0)) - 0.5); ton -= 0.3 * smoothstep(0.022, 0.0, f) * smoothstep(0.35, 0.6, n); float naht = abs(sin((vA - 1.2 - s * 9.0) * 0.5)); ton -= 0.45 * smoothstep(0.035, 0.018, abs(naht - 0.04)) * step(cos((vA - 1.2 - s * 9.0) * 0.5), 1.0); }
  // Vor der Glut wird es braun, dann schwarz; der Rand ist ausgefranst
  float zieh = 0.0011 + 0.0009 * j; float e = d + 0.0007 * (n2 - 0.5) + 0.0006 * (n - 0.5), russ = (1.0 - uKalt) * smoothstep(-zieh * (2.6 + 1.2 * G), -zieh * 0.5, e); ton = mix(ton, 0.2 + 0.1 * n2, russ * (0.75 + 0.25 * j)); ton = mix(ton, 0.03, (1.0 - uKalt) * smoothstep(-0.0011, -0.0005, e));
    if (j > 0.5) ton *= 1.0 - 0.35 * smoothstep(0.62, 0.75, n) * smoothstep(-0.012, -0.002, d) * (1.0 - uKalt);
  float c = ton * licht;
  if (uKalt > 0.5) { if (vK > 3.02) c = (0.24 + 0.4 * step(0.52, korn(vec3(vP.xy * 5.0 * (4.0 - vK), 2.0))) ) * licht; }
  else if (e > -0.0005) {
    // Asche: schuppig, mit Querrissen; in den Rissen schimmert die Glut nach
    float q = korn(vec3(vP.xy * 2.6, s * 900.0 + uGlimm.y)), ring = abs(fract(s * 640.0 + q * 1.3 + 0.12 * sin(vA * 3.0)) - 0.5), riss = max(smoothstep(0.075, 0.0, ring) * smoothstep(0.3, 0.55, q), smoothstep(0.04, 0.0, abs(korn(vec3(vP.xy * 5.0, s * 1500.0)) - 0.5)) * 0.8), as = (0.3 + 0.4 * q + 0.16 * (n2 - 0.5)) * (0.42 + 0.62 * licht); as = mix(as, 0.07, riss * 0.85);
      as *= mix(0.62, 1.0, smoothstep(0.0, 0.004, e));
    float breit = 0.0010 + 0.0024 * G, wabe = korn(vec3(vP.xy * 4.0, s * 1700.0 - uZeit * 0.35)), kern = smoothstep(breit * 1.5, breit * 0.5, e + (wabe - 0.5) * 0.0011), puls = 0.5 + 0.5 * sin(uZeit * 1.7 + vA * 2.0 + wabe * 5.0);
    float glut = smoothstep(0.24, 0.42, wabe + G * 0.3 + 0.08 * puls - 0.1); heiss = kern * smoothstep(0.0, 0.14, G); c = mix(as, mix(0.16 + 0.25 * G, 1.0, glut), heiss); c = mix(c, 1.0, riss * exp(-max(e, 0.0) * 420.0) * G * 0.9); c = max(c, heiss * G * 0.25);
  }
  vec3 o = vec3(c); if (uTrip > 0.0) o = mix(o, regenbogen(0.1 + c * 0.5 + s * 7.0 + uTripT * 0.05) * (c * 1.2 + 0.05) + heiss * 0.5, uTrip * 0.85);
  gl_FragColor = vec4(clamp(o, 0.0, 1.0), 1.0);
  #endif
}`;
const FLAMME_V = /* glsl */`
uniform float uZeit, uGross, uLine; uniform vec2 uWeht; varying float vH, vR; varying vec3 vN;
void main() {
  float a = position.x, h = position.y / 4.0, H = 0.031 * uGross, r = 0.0054 * uGross * sin(3.1416 * pow(clamp(h, 0.0, 1.0), 0.62)) * (1.0 - 0.45 * h) + 0.0002; r *= 1.0 + 0.09 * sin(uZeit * 6.0 - h * 7.0) * h;
  vec3 p = vec3(cos(a) * r, h * H, sin(a) * r * 0.86); p.xz += uWeht * h * h * H + vec2(sin(uZeit * 4.1 - h * 5.0), cos(uZeit * 3.3 - h * 4.0)) * 0.0016 * h * h * uGross; vH = h; vN = normalize(mat3(viewMatrix) * mat3(modelMatrix) * vec3(cos(a), 0.0, sin(a))); vec4 mv = modelViewMatrix * vec4(p, 1.0);
  #ifdef OUTLINE
  mv.xyz += normalize(vN + vec3(0.0, h > 0.95 ? 1.6 : 0.0, 0.0)) * clamp(length(mv.xyz), 0.12, 60.0) * uLine * 0.8;
  #endif
  gl_Position = projectionMatrix * mv;
}`;
const FLAMME_F = /* glsl */`
precision highp float; ${RAUSCH}
uniform float uZeit; varying float vH; varying vec3 vN;
void main() {
  #ifdef OUTLINE
  gl_FragColor = vec4(vec3(0.03), 1.0);
  #else
  float k = abs(vN.z), t = mix(0.62, 1.0, smoothstep(0.25, 0.62, k + vH * 0.55)), kern = smoothstep(0.42, 0.2, vH * 1.25 + (1.0 - k) * 0.5 + 0.02 * sin(uZeit * 5.0)); t = mix(t, 0.4, kern * 0.85); t = mix(t, 0.12, smoothstep(0.1, 0.02, vH));
  vec3 o = vec3(t); if (uTrip > 0.0) o = mix(o, regenbogen(vH * 0.6 - uTripT * 0.1) * (0.4 + t * 0.8), uTrip * 0.8); gl_FragColor = vec4(min(o, 1.0), 1.0);
  #endif
}`;
let ROHR = null, ROHRF = null;
const stoff = (v, f, u, outline) => new THREE.ShaderMaterial({ vertexShader: v, fragmentShader: f, uniforms: { ...TRIPU, uSun: U.uSun, uShade: U.uShade, uLight: U.uLight, uLine: U.uLine, ...u }, defines: outline ? { OUTLINE: 1 } : {}, side: outline ? THREE.BackSide : THREE.FrontSide });
const paar = (g, v, f, u) => { const m = new THREE.Mesh(g, stoff(v, f, u, false)), l = new THREE.Mesh(g, stoff(v, f, u, true)); l.matrixAutoUpdate = false; l.userData.noShadow = m.userData.noShadow = true; m.add(l); return m; };

const TEMPO = new THREE.Vector3(), lebt = new Set(), feuer = new Set(), P = v3(), Q = new THREE.Quaternion();
const imBild = o => { for (; o; o = o.parent) { if (!o.visible) return 0; if (o === W.scene) return 1; } return 2; }; // 0 verborgen, 1 da, 2 nicht mehr in der Szene
/** Brennendes Papier. o: {lang (m), r0, r1, joint}. Ursprung am Filterende, brennt nach -z.
 *  soll: Restlänge 0…1 · glut: Grundglut 0…1 · zieht: 0…1 · asche: Länge in m · spitze: Object3D am Glutrand */
export class Glimm extends THREE.Group {
  constructor(o) {
    super(); this.o = o; this.voll = o.lang; this.rest = this.soll = 1; this.kalt = true; this.asche = 0; this.zieht = 0; this.G = 0; this.aus = 0; this.weg = 0; this.halt = rand(0.007, 0.0125); this.saat = rand(0, 60); this.knack = 1; this.vor = v3(); this.schnell = v3(); this.fern = false; /** Fremde Glimmstängel bekommen ihre Aschelänge übers Netz */ this.netz = false;
    this.u = { uMass: { value: new THREE.Vector4(o.lang, 0, o.r0, o.r1) }, uGlimm: { value: new THREE.Vector4(0, this.saat, 0, o.joint ? 1 : 0) }, uKrumm: { value: new THREE.Vector3() }, uVoll: { value: o.lang }, uKalt: { value: 1 }, uZeit: { value: 0 } }; this.netz_ = paar(ROHR ??= rohr(22), ROHR_V, ROHR_F, this.u); this.add(this.netz_); this.spitze = new THREE.Object3D(); this.add(this.spitze);
      this.seit = v3(Math.sin(this.saat), Math.cos(this.saat), 0); this.setz(1);
  }
  setz(l) { this.rest = this.soll = l; this.form(); }
  form() { const L = this.lang = Math.max(this.o.stumpf ?? 0.0055, this.voll * this.rest); this.u.uMass.value.x = L; this.u.uMass.value.y = this.asche; this.spitze.position.z = -L - Math.min(this.asche * 0.4, 0.002); }
  brennt(an) { if (an === !this.kalt) return; this.kalt = !an; this.u.uKalt.value = an ? 0 : 1; if (an) { this.asche = 0.0009; this.G = 0.2; this.aus = 0; lebt.add(this); this.form(); } else { this.asche = 0; this.G = 0; this.faden?.lass(); this.faden = null; } }
  /** Zu Ende geraucht: die Glut stirbt über gut neun Sekunden */
  ende() { this.stirbt = true; }
  ort(ziel) { return this.spitze.getWorldPosition(ziel); }
  lauf(dt) {
    const da = imBild(this); if (da !== 1) { this.faden?.lass(); this.faden = null; if (da === 2 && (this.fort = (this.fort ?? 0) + dt) > 4) lebt.delete(this); this.frisch = true; return; } this.fort = 0;
    const o = this.o, alt = this.lang; this.rest = Math.abs(this.soll - this.rest) > 0.4 ? this.soll : damp(this.rest, this.soll, 3.2, dt); this.form(); const ab = Math.max(0, alt - this.lang); this.weg += ab; if (!this.netz) this.asche += ab ? ab * 0.92 : clamp(this.zieht) * dt * 0.0012;
    if (this.stirbt) this.aus += dt; const lebend = clamp(1 - this.aus / 9), z = clamp(this.zieht) * (lebend > 0.6 ? 1 : 0.3), t = W.t + this.saat;
    // Die Glut atmet: ruhig ein langsames Schwellen, beim Zug steigt sie rasch und sinkt träge
    const ziel = (0.3 + 0.07 * Math.sin(t * 1.3) + 0.05 * Math.sin(t * 2.9 + 1) + z * (0.62 + 0.09 * Math.sin(t * 9))) * lebend; this.G = damp(this.G, ziel, ziel > this.G ? 7 : 1.6, dt);
    const u = this.u; u.uGlimm.value.x = this.G; u.uGlimm.value.z = this.weg; u.uZeit.value = t;
    // Biegen: die Asche hängt nach unten und wird schief, je länger, je mehr
    P.set(0, -1, 0).applyQuaternion(this.netz_.getWorldQuaternion(Q).invert()); const k = 5 + 900 * this.asche; u.uKrumm.value.set(P.x * k * 0.8 + this.seit.x * k * 0.55, P.y * k * 0.8 + this.seit.y * k * 0.55, 0);
    // Handruck: Sprung der Geschwindigkeit gegen ihr Mittel der letzten 40 ms, gemessen zum Kopf, damit ein fahrender Wagen nicht zählt
    const p = this.ort(v3()), nah = p.distanceToSquared(W.camera.getWorldPosition(P)) < 36; P.subVectors(p, P); if (this.frisch) { this.vor.copy(P); this.frisch = false; this.schnell.set(0, 0, 0); }
    TEMPO.subVectors(P, this.vor).divideScalar(Math.max(dt, 0.0105)); this.vor.copy(P); const ruck = this.ruck = TEMPO.length() < 6 ? TEMPO.distanceTo(this.schnell) : 0; this.schnell.lerp(TEMPO, 1 - Math.exp(-25 * dt));
    if (!this.netz && this.asche > 0.0025 && (this.asche > this.halt || (ruck > 0.75 && this.asche > 0.003))) this.fall(p);
    if (this.G > 0.05 && nah) { this.faden ??= faden(p, o.joint ? 1.5 : 1); this.faden?.zieh(p, this.G < 0.12 ? 0.35 : 1 - 0.55 * z); } else if (this.faden) { this.faden.lass(); this.faden = null; }
    if (z > 0.2 && nah && (this.knack -= dt * (o.joint ? 9 : 5) * z) < 0) { this.knack = rand(0.4, 1.6); if (Math.random() < 0.55) play('knister', { at: p, vol: rand(0.25, 0.6), rate: rand(0.8, 1.35) }); funke(p, o.joint ? 3 : 1); }
    if (o.joint && nah && this.G > 0.25 && (this.same = (this.same ?? rand(1.5, 4)) - dt * (0.35 + 2.2 * z)) < 0) { this.same = rand(2, 5); samen(p); }
  }
  /** Asche fällt ab */
  fall(p = this.ort(v3())) { if (this.asche > 0.0015) asche(p, Math.min(this.asche, 0.016), this.o.r1 * 0.9, this.netz_.getWorldQuaternion(Q), this.schnell); this.asche = 0.0008; this.halt = rand(0.007, 0.0125); this.form(); }
}
/** Flamme fürs Feuerzeug. visible schaltet sie, sie wächst dann aus dem Docht. */
export class Flamme extends THREE.Group {
  constructor() { super(); this.k = 0; this.weht = new THREE.Vector2(); this.vor = null; this.u = { uZeit: { value: 0 }, uGross: { value: 0 }, uWeht: { value: this.weht } }; const m = paar(ROHRF ??= rohr(14), FLAMME_V, FLAMME_F, this.u); m.children[0].renderOrder = -1; m.frustumCulled = m.children[0].frustumCulled = false; this.add(m); }
}
/** Feuerzeug mit Klappdeckel: klappt auf, wenn die Flamme gebraucht wird, und danach wieder zu */
export function feuerzeug(koerper) {
  const d = new THREE.Group(); d.position.set(-0.0185, 0.0212, 0); d.add(make('rz_deckel')); koerper.add(d); const f = new Flamme(); f.position.set(-0.003, 0.0412, 0); f.visible = false; koerper.add(f); const z = { koerper, d, f, w: 0, v: 0, ruhe: 9, auf: false }; feuer.add(z); return f;
}
function feuerLauf(dt) {
  for (const z of feuer) {
    const da = imBild(z.koerper); if (da !== 1) { if (da === 2 && (z.fort = (z.fort ?? 0) + dt) > 4) feuer.delete(z); continue; } z.fort = 0; const an = z.f.visible; z.ruhe = an ? 0 : z.ruhe + dt; const auf = z.ruhe < 0.9; if (auf !== z.auf) { z.auf = auf; play(auf ? 'zippo_auf' : 'zippo_zu', { at: z.koerper.getWorldPosition(v3()), vol: 0.55 }); }
    const n = Math.min(4, Math.ceil(dt * 120)), h = dt / n; for (let i = 0; i < n; i++) { z.v += ((auf ? 2.15 : 0) - z.w) * 420 * h - z.v * 19 * h; z.w += z.v * h; if (z.w < 0) { z.w = 0; z.v *= -0.25; } } z.d.rotation.z = z.w;
    const f = z.f; f.k = an ? damp(f.k, z.w > 1 ? 1 : 0, 12, dt) : 0; f.u.uGross.value = f.k * (1 + 0.05 * Math.sin(W.t * 5.1)); f.u.uZeit.value = W.t; if (!an) { f.vor = null; continue; }
    // Hitze steigt immer nach oben, auch wenn das Feuerzeug schräg gehalten wird; Bewegung lässt die Flamme nachhängen
    const p = f.getWorldPosition(v3()), v = f.vor ? P.copy(p).sub(f.vor).divideScalar(Math.max(dt, 1e-3)) : P.set(0, 0, 0); (f.vor ??= v3()).copy(p); const l = v3(-v.x * 1.1, 1, -v.z * 1.1).applyQuaternion(f.getWorldQuaternion(Q).invert()), y = Math.max(l.y, 0.35); f.weht.x = damp(f.weht.x, clamp(l.x / y, -1.6, 1.6), 9, dt); f.weht.y = damp(f.weht.y, clamp(l.z / y, -1.6, 1.6), 9, dt);
  }
}

// --- Rauchfäden: höchstens zehn, ein gemeinsames Band je Faden, das sich zur Kamera dreht
const FN = 10, FP = 38; let band = null; const faeden = [];
class Faden {
  constructor(i) { this.i = i; this.p = new Float32Array(FP * 3); this.v = new Float32Array(FP * 3); this.a = new Float32Array(FP); this.n = 0; this.frei = true; this.an = false; }
  /** Weiter aus p strömen. k: wie dicht */
  zieh(p, k) { this.q.copy(p); this.k = k; this.an = true; }
  lass() { this.an = false; }
}
export function faden(p, dick = 1) { const f = faeden.find(x => x.frei); if (!f) return null; f.frei = false; f.n = 0; f.t = 0; f.dick = dick; f.q = p.clone(); f.alt = p.clone(); f.k = 1; f.saat = rand(0, 50); f.an = true; return f; }
function bandBau() {
  const n = FN * FP * 2, g = new THREE.BufferGeometry(), idx = []; for (let f = 0; f < FN; f++) for (let i = 0; i < FP - 1; i++) { const q = (f * FP + i) * 2; idx.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('w', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx);
  band = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...TRIPU }, vertexShader: 'attribute vec3 w; varying vec3 vw; void main(){ vw = w; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    // Zwei ineinander gedrehte Schleier: am Rand dichter, dazwischen fast klar
    fragmentShader: `precision highp float; varying vec3 vw; ${RAUSCH} void main(){ float s = vw.x, h = vw.z, m = 0.72 * sin(h * 0.42 + 1.0), q = clamp(1.0 - abs(s), 0.0, 1.0), breit = 0.1 + 0.25 * smoothstep(2.0, 22.0, h), a = 0.9 * exp(-pow((s - m) / breit, 2.0)) + 0.7 * exp(-pow((s + m * 0.8) / (breit * 1.3), 2.0)) + 0.16; a *= smoothstep(0.0, 0.25, q) * vw.y;
      vec3 c = vec3(0.93); if (uTrip > 0.0) c = mix(c, regenbogen(h * 0.03 + s * 0.2 - uTripT * 0.1), uTrip * 0.8); gl_FragColor = vec4(c, clamp(a, 0.0, 0.85)); }` }));
  band.frustumCulled = false; band.renderOrder = 19; band.visible = false; band.userData.noShadow = true; for (let i = 0; i < FN; i++) faeden.push(new Faden(i)); W.scene.add(band);
}
const TAKT = 0.052;
function fadenLauf(dt) {
  if (!band) return; const pos = band.geometry.attributes.position, w = band.geometry.attributes.w, K = W.camera.getWorldPosition(v3()); let da = 0;
  for (const f of faeden) {
    if (f.frei) { if (f.war) { f.war = false; for (let i = 0; i < FP * 2; i++) w.setXYZ(f.i * FP * 2 + i, 0, 0, 0); } continue; } da++; f.war = true; const p = f.p, v = f.v, t = W.t;
    if (f.an) { f.t += dt; if (!f.n || f.t > TAKT) { const e = Math.max(f.t, dt); f.t = 0; f.n = Math.min(FP, f.n + 1); p.copyWithin(3, 0, (FP - 1) * 3); v.copyWithin(3, 0, (FP - 1) * 3); f.a.copyWithin(1, 0, FP - 1); f.a[0] = 0; v[0] = clamp((f.q.x - f.alt.x) / e, -1, 1) * 0.3; v[1] = 0.19 + clamp((f.q.y - f.alt.y) / e, -1, 1) * 0.3; v[2] = clamp((f.q.z - f.alt.z) / e, -1, 1) * 0.3;
      f.alt.copy(f.q); } p[0] = f.q.x; p[1] = f.q.y; p[2] = f.q.z; f.a[0] = 0; }
    else if (f.n && f.a[f.n - 1] > FP * TAKT) f.n--;
    if (!f.n) { f.frei = true; continue; }
    const b = f.i * FP * 2, d = Math.exp(-1.7 * dt), S = f.saat;
    for (let i = 0; i < FP; i++) {
      const j = Math.min(i, f.n - 1), o = j * 3; if (i < f.n) { const a = f.a[i] += dt; if (i || !f.an) { // steigt glatt auf und bricht nach einer Handbreit in Wirbel auf
          const wirr = clamp((a - 0.25) * 1.1, 0, 1.6), y = p[o + 1] * 7 - t * 1.5 + S; v[o] = v[o] * d + dt * wirr * (0.42 * Math.sin(y * 1.9 + 2 * Math.sin(p[o + 2] * 9 + t * 0.6)) + 0.3 * Math.sin(y * 4.3 + S)); v[o + 2] = v[o + 2] * d + dt * wirr * (0.42 * Math.cos(y * 1.7 + 2 * Math.sin(p[o] * 9 - t * 0.5)) + 0.3 * Math.cos(y * 3.9 - S));
            v[o + 1] += (0.165 - v[o + 1]) * (1 - Math.exp(-2.5 * dt)); p[o] += v[o] * dt; p[o + 1] += v[o + 1] * dt; p[o + 2] += v[o + 2] * dt; } }
      const n0 = Math.max(0, j - 1) * 3, n1 = Math.min(f.n - 1, j + 1) * 3; let tx = p[n1] - p[n0], ty = p[n1 + 1] - p[n0 + 1], tz = p[n1 + 2] - p[n0 + 2], vx = K.x - p[o], vy = K.y - p[o + 1], vz = K.z - p[o + 2], sx = ty * vz - tz * vy, sy = tz * vx - tx * vz, sz = tx * vy - ty * vx;
        const l = Math.hypot(sx, sy, sz) || 1, a = f.a[j], g = a / (FP * TAKT), br = (0.0009 + 0.017 * Math.pow(g, 1.25)) * f.dick / l, al = i >= f.n ? 0 : f.k * Math.min(1, 0.25 + a * 6) * Math.pow(1 - Math.min(1, g), 1.3) * 0.8;
      const h = (a * 9) + S; pos.setXYZ(b + i * 2, p[o] - sx * br, p[o + 1] - sy * br, p[o + 2] - sz * br); pos.setXYZ(b + i * 2 + 1, p[o] + sx * br, p[o + 1] + sy * br, p[o + 2] + sz * br); w.setXYZ(b + i * 2, -1, al, h); w.setXYZ(b + i * 2 + 1, 1, al, h);
    }
  }
  band.visible = da > 0; if (da || band.war) { pos.needsUpdate = w.needsUpdate = true; } band.war = da > 0;
}

// --- Fallende Asche, Funken und platzende Samen: drei Sammelnetze, je 1 bis 2 Aufrufe und nur, solange etwas fliegt
const ST = {}; const teile = [];
const O = new THREE.Object3D(), E = new THREE.Euler();
function netz(id, n) { const m = many(id, n, {}); m.nur(0); m.group.visible = false; W.scene.add(m.group); return m; }
function wirf(art, p, v, s, leben, o = {}) { if (teile.length < 60) teile.push({ art, p: p.clone(), v, s, t: 0, leben, q: new THREE.Quaternion().setFromEuler(E.set(rand(0, 6), rand(0, 6), rand(0, 6))), w: v3(rand(-6, 6), rand(-6, 6), rand(-6, 6)), ...o }); }
/** Aschekegel der Länge l an der Stelle p lösen */
export function asche(p, l, r, q, v = null) {
  const V = v ? v.clone().multiplyScalar(0.4) : v3(), n = 5 + Math.round(l * 700); wirf('rz_asche', p, V.clone().add(v3(rand(-0.05, 0.05), -0.1, rand(-0.05, 0.05))), l, 1.6, { q: q.clone(), breit: r * 3, w: v3(rand(-3, 3), rand(-2, 2), rand(-3, 3)), g: 6 });
  for (let i = 0; i < n; i++) wirf('rz_flocke', P.copy(p).add(v3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(0.003)), V.clone().add(v3(rand(-0.14, 0.14), rand(-0.05, 0.16), rand(-0.14, 0.14))), rand(0.0012, 0.0042), rand(1.3, 2.8), { leicht: rand(0.12, 0.3) }); fx.smoke(p, v3(0, -0.05, 0), 0.012, 0.7, 0.75, 0.35);
}
/** Winzige Glutfunken, die im Bogen fallen */
export function funke(p, n = 2) { for (let i = 0; i < n; i++) fx.glut(p, v3(rand(-0.22, 0.22), rand(0.02, 0.3), rand(-0.22, 0.22)), rand(0.0009, 0.0022)); }
/** Ein Hanfsame platzt: kurzer Knall, Funken, eine Rauchkugel, der Same springt davon */
export function samen(p) { play('samen', { at: p, vol: 0.5, rate: rand(0.85, 1.3) }); funke(p, 7); fx.flash(p, 0.007); fx.smoke(p, v3(rand(-0.1, 0.1), 0.2, rand(-0.1, 0.1)), 0.013, 0.8, 0.9, 0.6); wirf('rz_samen', p, v3(rand(-0.5, 0.5), rand(0.5, 1.1), rand(-0.5, 0.5)), 0.0032, 1.1, { g: 6 }); }
function teileLauf(dt) {
  if (!teile.length && !teileLauf.an) return; const n = { rz_flocke: 0, rz_asche: 0, rz_samen: 0 };
  for (let i = teile.length - 1; i >= 0; i--) {
    const x = teile[i]; x.t += dt; if (x.t > x.leben) { teile[i] = teile[teile.length - 1]; teile.pop(); continue; }
    if (x.leicht) { x.v.multiplyScalar(Math.exp(-2.4 * dt)); x.v.y -= x.leicht * 2.4 * dt; x.v.x += Math.sin(x.t * 5 + x.w.x) * 0.5 * dt; x.v.z += Math.cos(x.t * 4.3 + x.w.y) * 0.5 * dt; } else x.v.y -= (x.g ?? 9) * dt; // Flöckchen taumeln, der Kegel fällt
    x.p.addScaledVector(x.v, dt); x.q.multiply(Q.setFromEuler(E.set(x.w.x * dt * 0.5, x.w.y * dt * 0.5, x.w.z * dt * 0.5))); const a = ST[x.art], k = Math.min(1, (x.leben - x.t) * 4), b = x.breit ?? x.s; if (n[x.art] >= a.count) continue; O.position.copy(x.p); O.quaternion.copy(x.q); O.scale.set(b * k, b * k, x.s * k); O.updateMatrix(); a.set(n[x.art]++, O.matrix);
  }
  for (const id in n) { ST[id].nur(n[id]); ST[id].group.visible = n[id] > 0; } teileLauf.an = teile.length > 0;
}
let bereit = false;
export function glimmStart() { if (bereit) return; bereit = true; bandBau(); ST.rz_flocke = netz('rz_flocke', 40); ST.rz_asche = netz('rz_asche', 6); ST.rz_samen = netz('rz_samen', 6); tick(dt => { for (const g of lebt) g.lauf(dt); feuerLauf(dt); fadenLauf(dt); teileLauf(dt); }); }
