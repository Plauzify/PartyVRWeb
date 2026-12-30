// Rauch, Funken, Spritzer, Flecken, Worte und Wurfgut. Teilchen und Flecken liegen in einem einzigen Sammelnetz mit festem Vorrat, in Bildschritten wird nichts angelegt.
import * as THREE from 'three';
import { W, tick, rand, v3 } from './welt.js';
import { U, TRIPU, RAUSCH } from './tusche.js';
import { make, many, has, fern } from './modelle.js';
import { Label } from './text.js';

/** N Teilchen in der Luft, F Flecken auf Flächen (der älteste weicht) */
const N = 520, F = 150, TAU = Math.PI * 2, { sin, cos, abs, min, max, sqrt, hypot, exp } = Math;
/** Formen im Atlas */
export const FORM = { rauch: 0, scheibe: 1, stern: 2, zacke: 3, flamme: 4, rauch2: 5, tropfen: 6, strich: 7, blut: 8, laeufer: 9, loch: 10, ring: 11, splitter: 12, brand: 13, flamme2: 14, kerbe: 15 };
const felder = (n, s) => Object.fromEntries(s.split(' ').map(k => [k, new Float32Array(n)]));
// Teilchen: Ort x y z, Tempo u v w, Alter t, Dauer l, Größe a→b, Ton, Deckung, Fall g, Luftwiderstand d, Boden h, Form f, Art (0 zur Kamera, 1 entlang der Flugrichtung, 2 flach am Boden, 3 fester Strich), Drehung q, Drehtempo r, dazu die Rauchfahne
const T = felder(N, 'x y z u v w t l a b ton alpha g d h f art q r'), TK = Object.values(T), L = felder(F, 'x y z u v w t l s ton alpha f q'); let n = 0, fn = 0, geo = null, A, B, C;

// --- Atlas: 16 Formen zu 96 Bildpunkten, gerechnet statt gemalt. Die Zacke speichert ihren Randabstand und bleibt so auch riesig glatt. Rot = Deckung, Grün = Ton, Blau = Glanzlicht ---
const st = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, wel = (w, s) => 0.5 * sin(w * 2 + s) + 0.3 * sin(w * 3 + s * 2.3) + 0.2 * sin(w * 5 + s * 4.1), AA = 0.045;
/** Wolke aus Ballen: weicher Rand, unten dunkler, mit einer angedeuteten Kringellinie */
const wolke = (x, y, K, k) => { let f = 0, o = 0; for (const [a, b, r] of K) { const d = hypot(x - a, y - b) / r; f += exp(-d * d * 2.2); o = max(o, 1 - d); } const c = hypot(x - k[0], y - k[1]), w = Math.atan2(y - k[1], x - k[0]), bogen = st(0.05, 0, abs(c - k[2] * (1 + 0.12 * w))) * st(-2.6, -1.2, w) * st(2.4, 1, w); return [st(0.3, 0.95, f) * 0.96, 0.7 + 0.3 * st(-0.75, 0.55, y + 0.25 * o) - 0.16 * bogen, 0]; };
/** Flammenzunge: Tuscherand, weißer Leib, grauer Kern. s spiegelt den Schwung */
const zunge = (x, y, s) => { const leib = (k, dy) => { const v = (y - dy) / k; if (v > 0.97 || v < -0.93) return -1; const h = v < -0.42 ? sqrt(max(0, 1 - ((v + 0.42) / 0.51) ** 2)) : (1 - (v + 0.42) / 1.39) ** 1.15 * (1 + 0.5 * (v + 0.42) * (1 - v)), m = s * st(-0.6, 0.5, v) * (0.2 * sin(v * 3.4 - 0.4) + 0.06); return (0.47 * h - abs(x / k - m)) * k; }, a = leib(1, 0), i = leib(0.8, -0.1), c = leib(0.45, -0.42); return [st(-AA, AA, a), st(-AA, AA, i) * (1 - 0.42 * st(-AA, AA, c)), 0]; };
const klecks = (x, y, s, nasen) => {
  const w = Math.atan2(y, x), r = hypot(x, y); let d = 0.5 * (1 + 0.24 * wel(w, s) + 0.07 * sin(w * 9 + s)) - r; for (let i = 0; i < 8; i++) { const a = i * 2.4 + s, q = 0.68 + 0.2 * sin(i * 5.1 + s), z = 0.045 + 0.05 * abs(sin(i * 3.3 + s)); d = max(d, z - hypot(x - cos(a) * q, y - sin(a) * q)); }
  if (nasen) for (const [a, l, b] of [[-0.28, -0.72, 0.055], [-0.05, -0.93, 0.07], [0.2, -0.6, 0.05]]) d = max(d, y < 0 ? min(b * (y < l + 0.12 ? 1.25 : 0.75) - abs(x - a), y - l) : -1); return [st(-0.02, 0.04, d), 0.62 + 0.38 * st(0.02, 0.16, d), 0.8 * st(0.1, 0.05, hypot((x + 0.16) * 0.7, y - 0.2))];
};
const FORMEN = [
  (x, y) => wolke(x, y, [[0, 0, 0.5], [-0.38, -0.08, 0.34], [0.38, -0.12, 0.35], [-0.18, 0.34, 0.34], [0.24, 0.3, 0.32], [0.04, -0.36, 0.34]], [0.05, 0.05, 0.3]),
  (x, y) => [st(0.84, 0.84 - AA, hypot(x, y)), 1, 0],
  (x, y) => [st(1, 0.84, sqrt(abs(x)) + sqrt(abs(y))), 1, 0],
  (x, y) => { const w = Math.atan2(y, x) / TAU * 13 + 13, i = Math.floor(w), k = abs(w - i - 0.5) * 2, o = q => 0.76 + 0.2 * abs(sin(q * 2.7)), s = 0.5 + (o(k > 0 ? i : i) - 0.5) * (1 - k) ** 1.25; return [min(1, max(0, 0.5 + (s - hypot(x, y)) * 2.4)), 1, 0]; },
  (x, y) => zunge(x, y, 1),
  (x, y) => wolke(x, y, [[-0.05, 0.05, 0.46], [-0.4, 0.16, 0.3], [0.34, 0.2, 0.34], [0.05, 0.42, 0.28], [-0.24, -0.3, 0.34], [0.3, -0.26, 0.34]], [-0.08, -0.02, 0.34]),
  (x, y) => { const h = y > 0.42 ? sqrt(max(0, 0.3 - (y - 0.42) ** 2)) : 0.55 * ((y + 0.98) / 1.4) ** 1.5, d = y < -0.97 || y > 0.96 ? -1 : h - abs(x); return [st(-0.02, 0.05, d), 0.6 + 0.4 * st(0.04, 0.2, d), st(0.12, 0.06, hypot(x + 0.16, (y - 0.5) * 0.7))]; },
  (x, y) => { const k = st(-1, 0.75, y) * st(1, 0.9, y), d = abs(x) / (0.25 + 0.6 * k); return [st(1, 0.75, d) * k, st(0.72, 0.5, d), 0]; },
  (x, y) => klecks(x, y, 1.3, false), (x, y) => klecks(x, y - 0.2, 4.7, true),
  (x, y) => { const w = Math.atan2(y, x), r = hypot(x, y), k = 0.27 * (1 + 0.3 * wel(w, 2.2)), rand = 0.5 * (1 + 0.32 * wel(w, 5.1)); let risse = 0; for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.4 * sin(i * 7), q = Math.atan2(sin(w - a), cos(w - a)) + 0.12 * sin(r * 9 + i), l = 0.6 + 0.34 * abs(sin(i * 3.7)); risse = max(risse, st(0.045, 0.015, abs(q) * r) * st(l, l - 0.25, r)); } const loch = st(k, k - 0.06, r), hof = st(rand, rand - 0.05, r); return [max(loch, hof * 0.85, risse * 0.9), loch ? 1 - loch : 1 - 0.95 * risse * (1 - loch), 0]; },
  (x, y) => { const r = hypot(x, y); return [st(0.96, 0.92, r) * st(0.66, 0.92, r) ** 2, 1, 0]; },
  (x, y) => { const d = min(0.62 - x * 0.75 - y * 0.32, 0.5 + x * 0.95 - y * 0.2, 0.7 + y * 0.8 + x * 0.25, 0.74 - y * 0.7 + x * 0.1); return [st(-0.01, 0.05, d), 0.12 + 0.88 * st(0.08, 0.15, d) * (x + y * 0.4 > 0.05 ? 0.72 : 1), 0]; },
  (x, y) => { const w = Math.atan2(y, x), r = hypot(x, y), s = 0.8 * (1 + 0.16 * wel(w, 0.8) + 0.1 * abs(sin(w * 8))); return [st(s, s * 0.35, r) * 0.9, 1, 0]; },
  (x, y) => zunge(x, y * 1.02, -1),
  (x, y) => { const d = 0.15 * max(0, 1 - (y / 0.93) ** 2) - abs(x + 0.04 * sin(y * 5)); return [st(-0.09, -0.05, d), st(0.015, -0.03, d), 0]; },
];
function atlas() {
  const S = 96, b = new Uint8Array(S * 8 * S * 2 * 4); FORMEN.forEach((fn, k) => { const ox = (k % 8) * S, oy = (k >> 3) * S; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const x = (i + 0.5) / S * 2 - 1, y = (j + 0.5) / S * 2 - 1, e = st(1, 0.95, max(abs(x), abs(y))), r = k === FORM.zacke ? [(fn(x - 0.007, y - 0.003)[0] + fn(x + 0.007, y + 0.003)[0] + fn(x - 0.003, y + 0.007)[0] + fn(x + 0.003, y - 0.007)[0]) / 4, 1, 0] : fn(x, y), o = ((oy + j) * S * 8 + ox + i) * 4; b[o] = r[0] * e * 255; b[o + 1] = min(1, max(0, r[1])) * 255; b[o + 2] = r[2] * 255; b[o + 3] = 255; } });
  const t = new THREE.DataTexture(b, S * 8, S * 2); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
const ECKE = `attribute vec4 a, b, c; varying vec3 vk; varying vec2 vu;
void main(){ vk = b.xyz; vu = vec2((uv.x + mod(b.x, 8.0)) / 8.0, (uv.y + floor(b.x / 8.0 + 0.01)) / 2.0); vec4 v; vec2 p = mat2(cos(b.w), sin(b.w), -sin(b.w), cos(b.w)) * position.xy;
  if (c.w < 0.5) { v = viewMatrix * vec4(a.xyz, 1.0); v.xy += p * a.w * length(viewMatrix[0].xyz); }
  else if (c.w < 1.5) { vec3 h = (viewMatrix * vec4(a.xyz - c.xyz * 0.5, 1.0)).xyz, k = (viewMatrix * vec4(a.xyz + c.xyz * 0.5, 1.0)).xyz; vec3 s = cross(k - h, h + k); float l = length(s); s = l > 1e-7 ? s / l : vec3(1.0, 0.0, 0.0); v = vec4(mix(h, k, uv.y) + s * position.x * a.w * length(viewMatrix[0].xyz), 1.0); }
  else { vec3 o = normalize(c.xyz), t = normalize(cross(abs(o.y) > 0.9 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0), o)), q = cross(o, t); v = viewMatrix * vec4(a.xyz + (t * p.x + q * p.y) * a.w + o * 0.012, 1.0); }
  gl_Position = projectionMatrix * v; if (c.w > 1.5) gl_Position.z -= 0.0003 * gl_Position.w; }`;
const PUNKT = `precision highp float; uniform sampler2D map; varying vec3 vk; varying vec2 vu; uniform vec3 uBlood; ${RAUSCH}
void main(){ vec4 m = texture2D(map, vu); if (abs(vk.x - 3.0) < 0.5) { float w = fwidth(m.r) * 0.8 + 0.004; m.r = smoothstep(0.5 - w, 0.5 + w, m.r); } float a = m.r * vk.z; if (a < 0.01) discard; vec3 c = vk.y < 0.0 ? uBlood * m.g + m.b * 0.17 : vec3(vk.y * m.g); if (uTrip > 0.0) c = mix(c, regenbogen(vk.z * 0.8 + uTripT * 0.12) * (max(vk.y, 0.0) * m.g + 0.1) * 1.1, uTrip * 0.85); gl_FragColor = vec4(c, a); }`;

export function initFx() {
  geo = new THREE.InstancedBufferGeometry(); const e = new THREE.PlaneGeometry(1, 1); geo.setIndex(e.index); geo.setAttribute('position', e.attributes.position); geo.setAttribute('uv', e.attributes.uv); [A, B, C] = ['a', 'b', 'c'].map(k => { const q = new THREE.InstancedBufferAttribute(new Float32Array((N + F) * 4), 4); q.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, q); return q; }); geo.instanceCount = 0;
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { map: { value: atlas() }, uFog: U.uFog, uFogRange: U.uFogRange, uBlood: U.uBlood, ...TRIPU }, vertexShader: ECKE, fragmentShader: PUNKT })); m.frustumCulled = false; m.renderOrder = 20; m.userData.noShadow = true; m.visible = false; W.scene.add(m);
  tick(dt => { schritt(dt); const k = fn + n; m.visible = k > 0; geo.instanceCount = k; if (k) for (const q of [A, B, C]) { q.clearUpdateRanges(); q.addUpdateRange(0, k * 4); q.needsUpdate = true; } });
}
const setz = (i, x, y, z, s, f, ton, al, q, u, v, w, art) => { const a = A.array, b = B.array, c = C.array; i *= 4; a[i] = x; a[i + 1] = y; a[i + 2] = z; a[i + 3] = s; b[i] = f; b[i + 1] = ton; b[i + 2] = al; b[i + 3] = q; c[i] = u; c[i + 1] = v; c[i + 2] = w; c[i + 3] = art; };
function schritt(dt) {
  for (let i = n - 1; i >= 0; i--) {
    T.t[i] += dt; if (T.t[i] >= T.l[i]) { n--; for (const k of TK) k[i] = k[n]; continue; }
    if (T.art[i] === 3) continue; const e = T.d[i] ? exp(-T.d[i] * dt) : 1; T.v[i] = (T.v[i] - T.g[i] * dt) * e; T.u[i] *= e; T.w[i] *= e; T.x[i] += T.u[i] * dt; T.y[i] += T.v[i] * dt; T.z[i] += T.w[i] * dt; T.q[i] += T.r[i] * dt;
    if (T.h[i] > -1e8 && T.y[i] < T.h[i] && T.v[i] < 0) {
      T.y[i] = T.h[i]; if (T.ton[i] < 0) { const rund = Math.random() < 0.4; fleck(T.x[i], T.h[i], T.z[i], 0, 1, 0, max(0.02, T.a[i]) * (rund ? rand(0.7, 1.4) : rand(2, 3.6)), rund ? FORM.scheibe : FORM.blut, -1, 0.95, rand(3.5, 6)); T.t[i] = T.l[i]; } // Bluttropfen werden zum Fleck
      else if (T.f[i] === FORM.splitter && T.v[i] < -1.2) { T.v[i] *= -0.32; T.u[i] *= 0.5; T.w[i] *= 0.5; T.r[i] *= 0.4; } else { T.u[i] = T.v[i] = T.w[i] = T.r[i] = 0; T.g[i] = 0; FAHNE[i] = 0; }
    }
    if (FAHNE[i] > 0 && (FAHNE[i] -= dt) <= 0) { FAHNE[i] = 0.04; add(0, T.x[i], T.y[i], T.z[i], 0, 0.2, 0, T.a[i] * 1.8, T.a[i] * 4.6, 0.6, 0.3, 0.34, 0, 1); }
  }
  for (let i = 0; i < fn; i++) { L.t[i] += dt; const t = L.t[i], r = L.l[i] - t; setz(i, L.x[i], L.y[i], L.z[i], r <= 0 ? 0 : L.s[i] * (0.55 + 0.45 * min(1, sqrt(t * 7))), L.f[i], L.ton[i], L.alpha[i] * max(0, min(1, r * 0.8)), L.q[i], L.u[i], L.v[i], L.w[i], 2); const an = AN[i]; if (an && r > 0) haft(i * 4, an); }
  while (fn && L.t[fn - 1] >= L.l[fn - 1]) fn--; if (fp > fn) fp = fn;
  for (let i = 0; i < n; i++) {
    const f = T.t[i] / T.l[i], s = T.a[i] + (T.b[i] - T.a[i]) * sqrt(f), k = T.f[i], rauch = k === 0 || k === 5, al = T.alpha[i] * (rauch ? (1 - f) * min(1, f * 8) : k === FORM.ring ? (1 - f) ** 1.5 : T.art[i] === 3 ? (1 - f) ** 1.3 : f > 0.75 ? (1 - f) * 4 : 1), art = T.art[i]; let u = T.u[i], v = T.v[i], w = T.w[i];
    if (art === 1) { const q = hypot(u, v, w) || 1, len = s * (1 + min(T.r[i] || 2.4, q * 0.35)) / q; u *= len; v *= len; w *= len; } else if (art === 2) { u = w = 0; v = 1; } setz(fn + i, T.x[i], T.y[i], T.z[i], s, k, T.ton[i], al, art === 1 || art === 3 ? 0 : T.q[i], u, v, w, art === 3 ? 1 : art);
  }
}
/** Flecken an bewegten Dingen: Ort und Normale liegen in deren Raum und wandern mit */
const AN = Array(F).fill(null), haft = (i, o) => { if (!o.parent) { A.array[i + 3] = 0; return; } const e = o.matrixWorld.elements, a = A.array, c = C.array, x = a[i], y = a[i + 1], z = a[i + 2], u = c[i], v = c[i + 1], w = c[i + 2]; a[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; a[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; a[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; c[i] = e[0] * u + e[4] * v + e[8] * w; c[i + 1] = e[1] * u + e[5] * v + e[9] * w; c[i + 2] = e[2] * u + e[6] * v + e[10] * w; };
const FAHNE = T.fahne = new Float32Array(N); TK.push(FAHNE); let fp = 0;
/** Ein Teilchen. Ist der Vorrat leer, fällt es weg */
function add(f, x, y, z, u, v, w, a, b, l, ton = 0.9, alpha = 1, g = 0, d = 0, art = 0, h = -1e9, r = 0, fahne = 0) { if (n >= N) return; const i = n++; T.f[i] = f === 0 && Math.random() < 0.5 ? 5 : f === 4 && Math.random() < 0.5 ? 14 : f; T.x[i] = x; T.y[i] = y; T.z[i] = z; T.u[i] = u; T.v[i] = v; T.w[i] = w; T.t[i] = 0; T.l[i] = l; T.a[i] = a; T.b[i] = b; T.ton[i] = ton; T.alpha[i] = alpha; T.g[i] = g; T.d[i] = d; T.art[i] = art; T.h[i] = h; T.q[i] = f === 4 || f === FORM.stern ? 0 : f === 0 ? rand(-0.7, 0.7) : rand(0, TAU); T.r[i] = r; FAHNE[i] = fahne; }
/** Explosionszacke mit Tuscherand: weiß auf dunkel, gleich gedreht */
function zacke(x, y, z, a, b, l, l2) { if (n > N - 2) return; add(FORM.zacke, x, y, z, 0, 0, 0, a * 1.14, b * 1.16, l2, 0.04); add(FORM.zacke, x, y, z, 0, 0, 0, a, b, l, 1); T.q[n - 1] = T.q[n - 2]; }
/** Ein Fleck auf einer Fläche mit Normale u v w */
function fleck(x, y, z, u, v, w, s, f, ton, alpha, l, q = rand(0, TAU)) { let i; if (fn < F) i = fn++; else { i = fp; fp = (fp + 1) % F; } L.x[i] = x; L.y[i] = y; L.z[i] = z; L.u[i] = u; L.v[i] = v; L.w[i] = w; L.t[i] = 0; L.l[i] = l; L.s[i] = s; L.f[i] = f; L.ton[i] = ton; L.alpha[i] = alpha; L.q[i] = q; AN[i] = null; return i; }
/** Zufällige Richtung mit Länge s in den gemeinsamen Vektor R */
const MI = new THREE.Matrix4(), FP = v3(), FN = v3(), R = v3(), dir = s => { const y = rand(-1, 1), w = rand(0, TAU), r = sqrt(1 - y * y) * s; return R.set(cos(w) * r, y * s, sin(w) * r); };

/** Vorrat gleicher Dinge, die fliegen, aufprallen, liegen bleiben und verschwinden: Hülsen, Fetzen, Münzen. Zwei Zeichenaufrufe, solange etwas unterwegs ist */
export class Wurfgut {
  constructor(id, zahl, o = {}) { this.m = many(id, zahl); this.m.mesh.userData.noShadow = true; this.o = o; this.zahl = zahl; this.n = 0; this.p = Array.from({ length: zahl }, () => ({ p: v3(), v: v3(), q: new THREE.Quaternion(), a: v3(), w: 0, s: 1, t: 0, l: 4, h: 0, liegt: false, blut: 0 })); this.m.group.visible = false; W.scene.add(this.m.group); tick(dt => this.schritt(dt)); }
  wirf(p, v, s = 1, boden = 0, leben = 4, blut = 0) { if (this.n >= this.zahl) { const a = this.p.shift(); this.p.push(a); this.n--; } const e = this.p[this.n++]; e.p.copy(p); e.v.copy(v); e.s = s; e.h = boden; e.l = leben; e.t = 0; e.liegt = false; e.blut = blut; e.a.copy(dir(1)); e.w = rand(7, 18) * (this.o.dreh ?? 1); e.q.setFromAxisAngle(e.a, rand(0, 6)); return e; }
  schritt(dt) {
    if (!this.n) return; const o = this.o, hoch = o.dick ?? 0.05; for (let i = this.n - 1; i >= 0; i--) {
      const e = this.p[i]; e.t += dt; if (e.t > e.l + 0.5) { this.p[i] = this.p[--this.n]; this.p[this.n] = e; continue; } if (e.liegt) continue; e.v.y -= 9.8 * dt; e.p.addScaledVector(e.v, dt); e.q.premultiply(Q.setFromAxisAngle(e.a, e.w * dt)); if (e.blut && Math.random() < 0.22) add(FORM.tropfen, e.p.x, e.p.y, e.p.z, 0, -0.3, 0, 0.032, 0.032, 0.9, -1, 1, 9, 0, 1, e.h);
      if (e.p.y < e.h + hoch * e.s && e.v.y < 0) { e.p.y = e.h + hoch * e.s; o.prall?.(e); if (e.v.y < -1.4) { e.v.multiplyScalar(o.feder ?? 0.36); e.v.y *= -1; e.w *= 0.6; } else { e.liegt = true; if (e.blut) fleck(e.p.x, e.h, e.p.z, 0, 1, 0, rand(0.16, 0.3) * e.blut, FORM.blut, -1, 0.95, e.l - e.t + 1); if (o.flach) e.q.setFromAxisAngle(Y, rand(0, 6)).multiply(o.flach); } }
    }
    this.m.group.visible = this.n > 0; this.m.nur(this.n); for (let i = 0; i < this.n; i++) { const e = this.p[i]; this.m.set(i, e.p, e.q, e.s * min(1, max(0.001, (e.l + 0.5 - e.t) * 2))); }
  }
}
const Q = new THREE.Quaternion(), Y = v3(0, 1, 0), gut = new Map(), aus = (id, zahl, o) => { if (!gut.has(id)) gut.set(id, new Wurfgut(id, zahl, o)); return gut.get(id); };
/** Modelle für fx.fly, die nach dem Flug wiederverwendet werden */
const flieger = new Map(), hol = id => flieger.get(id)?.pop() ?? make(id), weg = (id, m) => { m.removeFromParent(); if (!flieger.has(id)) flieger.set(id, []); flieger.get(id).push(m); };

export const fx = {
  smoke(p, v, size = 0.1, life = 1.4, tone = 0.85, alpha = 0.5) { add(0, p.x, p.y, p.z, v.x, v.y, v.z, size * 0.5, size * 2.4, life, tone, alpha, 0, 1.1, 0, -1e9, rand(-0.5, 0.5)); },
  puff(p, n = 10, size = 0.25, tone = 0.85) { for (let i = 0; i < n; i++) { const d = dir(rand(0.4, 1.4) * size * 5); add(0, p.x, p.y, p.z, d.x, d.y, d.z, size * 0.6, size * 2, rand(0.5, 1.1), tone * rand(0.86, 1.04), 0.75, 0, 3, 0, -1e9, rand(-0.8, 0.8)); } },
  /** Funken: kurze Striche, die der Schwerkraft folgen */
  sparks(p, n = 10, size = 0.03, tone = 1, speed = 3) { for (let i = 0; i < n; i++) { const d = dir(rand(0.3, 1) * speed); add(FORM.strich, p.x, p.y, p.z, d.x, d.y, d.z, size * 0.75, size * 0.25, rand(0.25, 0.6), tone, 1, 7, 0, 1, -1e9, 5); } if (n > 3) add(FORM.stern, p.x, p.y, p.z, 0, 0, 0, size * 5, size * 2, 0.12, tone); },
  /** Blutspritzer. floor: Höhe des Bodens, dort bleiben Flecken liegen */
  blood(p, n = 14, size = 0.045, floor) { for (let i = 0; i < n; i++) { const d = dir(rand(0.6, 2.6)), s = size * rand(0.4, 1.3); add(FORM.tropfen, p.x, p.y, p.z, d.x, d.y + 1.3, d.z, s, s, rand(0.6, 1.6), -1, 1, 9, 0, 1, floor ?? -1e9); } },
  /** Blut mit Richtung: ein Schwall entlang d (Einheitsvektor), Öffnung w */
  schwall(p, d, n = 12, size = 0.05, floor, kraft = 4, w = 0.45) { for (let i = 0; i < n; i++) { const k = kraft * rand(0.35, 1), q = dir(k * w), s = size * rand(0.4, 1.3); add(FORM.tropfen, p.x, p.y, p.z, d.x * k + q.x, d.y * k + q.y + 0.5, d.z * k + q.z, s, s * 0.8, rand(0.7, 1.7), -1, 1, 9, 0.2, 1, floor ?? -1e9); } },
  /** Explosion: Blitz, Druckwelle, Feuerzungen, Trümmer, und ab r = 1,2 ein Rauchpilz */
  boom(p, r = 2) {
    const { x, y, z } = p, gross = r >= 1.2; add(FORM.ring, x, y, z, 0, 0, 0, r * 0.4, r * 3.2, 0.3, 1, 0.55); if (r > 0.7) add(FORM.ring, x, y - r * 0.15, z, 0, 0, 0, r * 0.6, r * 5.4, 0.5, 0.95, 0.75, 0, 0, 2); zacke(x, y, z, r * 0.6, r * 1.8, 0.19, 0.18);
    for (let i = 0; i < 12; i++) { const d = dir(rand(0.6, 1.7) * r); add(0, x, y, z, d.x, d.y, d.z, r * 0.4, r * 1.3, rand(0.7, 1.4), i % 3 ? rand(0.12, 0.24) : 0.8, 0.85, 0, 2.2, 0, -1e9, rand(-0.6, 0.6)); }
    for (let i = 0; i < 7; i++) { const d = dir(r * 1.6); add(4, x + d.x * 0.15, y, z + d.z * 0.15, d.x, abs(d.y) + r, d.z, r * rand(0.45, 0.8), r * 0.15, rand(0.28, 0.5), 1, 1, 0, 2); }
    for (let i = 0, k = gross ? 14 : 8; i < k; i++) { const d = dir(rand(0.7, 1) * r * 3.4), s = r * rand(0.05, 0.12); add(FORM.splitter, x, y, z, d.x, abs(d.y) + r, d.z, s, s, rand(0.7, 1.4), i % 3 ? 0.1 : 0.55, 1, 9, 0.3, 0, -1e9, rand(-14, 14), gross && i % 3 === 0 ? 0.03 : 0); }
    if (gross) { for (let i = 0; i < 6; i++) add(0, x, y, z, rand(-0.1, 0.1) * r, r * (0.5 + i * 0.32), rand(-0.1, 0.1) * r, r * 0.35, r * 0.95, 1.2 + i * 0.14, 0.2 + 0.05 * (i % 2), 0.8, 0, 0.9, 0, -1e9, rand(-0.5, 0.5)); for (let i = 0; i < 9; i++) { const w = i / 9 * TAU; add(0, x, y, z, cos(w) * r * 0.75, r * 2.5, sin(w) * r * 0.75, r * 0.45, r * 1.45, rand(1.6, 2.3), i % 2 ? 0.3 : 0.16, 0.85, 0, 0.95, 0, -1e9, cos(w) * 0.9); } } fx.sparks(p, 12, r * 0.05, 1, r * 3.2);
  },
  /** Flamme: heller Kern, der dunkel verraucht, ab und zu ein Funke */
  flamme(p, v, size = 0.12, life = 0.4) { const d = dir(0.22), q = Math.random(); add(4, p.x, p.y, p.z, v.x + d.x, v.y + d.y, v.z + d.z, size * rand(1.7, 2.6), size * 0.5, life * rand(0.65, 1.1), 1, 1, -1.4, 1.5); if (q < 0.26) add(0, p.x, p.y, p.z, v.x * 0.7, v.y * 0.7 + 0.6, v.z * 0.7, size, size * 3, life * 2.4, 0.12, 0.4, -0.8, 1.4, 0, -1e9, rand(-0.6, 0.6)); else if (q > 0.86) add(1, p.x, p.y, p.z, v.x + d.x * 3, v.y + 0.8, v.z + d.z * 3, size * 0.16, size * 0.05, life * 2, 1, 1, -0.6, 0.8); },
  /** Blutstropfen, der fällt und als Fleck liegen bleibt */
  tropfen(p, boden) { add(FORM.tropfen, p.x, p.y, p.z, 0, -0.2, 0, 0.05, 0.05, 2.4, -1, 1, 9, 0, 1, boden ?? -1e9); },
  /** Schornsteinrauch: große, träge Ballen */
  qualm(p, s = 1) { add(0, p.x, p.y, p.z, rand(0.4, 1), rand(1.5, 2.2), rand(-0.3, 0.3), s * 0.9, s * 5.5, rand(5, 7), rand(0.1, 0.22), 0.6, 0, 0.12, 0, -1e9, rand(-0.12, 0.12)); },
  /** Funkenflug aus der Lava */
  glut(p, v, s) { add(1, p.x, p.y, p.z, v.x, v.y, v.z, s, s * 0.2, rand(1.8, 3.4), 1, 1, -0.2, 0.25); },
  /** Körperteile fliegen: Glieder, Fleisch, Knochen. Bleiben in ihrem Blut liegen und verschwinden. */
  fetzen(p, n = 10, boden = 0, kraft = 1) { fx.blood(p, 34, 0.09, boden); for (let i = 0; i < n; i++) { const id = ['glied1', 'fleisch0', 'knochen', 'glied1', 'fleisch0', 'schaedel'][i % 6], w = aus(has(id + '~') ? id + '~' : has(id) ? id : 'knochen', 16), d = dir(rand(1.6, 3.6) * kraft); w.wirf(X.copy(p).addScaledVector(d, 0.06), d.setY(d.y + 2.6 * kraft), rand(0.7, 1.15), boden, 4, 1); } },
  flash(p, s = 0.25) { zacke(p.x, p.y, p.z, s, s * 1.6, 0.07, 0.066); },
  /** Fester Strich von a nach b, der verblasst: Geschossbahn */
  strich(a, b, breite = 0.02, leben = 0.25, ton = 1, alpha = 0.9) { add(FORM.strich, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, b.x - a.x, b.y - a.y, b.z - a.z, breite, breite * 0.3, leben, ton, alpha, 0, 0, 3); },
  /** Stichflamme aus einem Lauf in Richtung d */
  stich(p, d, l = 0.3, b = 0.1) { add(FORM.flamme, p.x + d.x * l * 0.45, p.y + d.y * l * 0.45, p.z + d.z * l * 0.45, d.x * l, d.y * l, d.z * l, b, b * 1.2, 0.07, 1, 1, 0, 0, 3); },
  /** Splitter: eckige Brocken von einer Fläche mit Normale o */
  splitter(p, o, n = 6, size = 0.03, ton = 0.6, boden, kraft = 2.4) { for (let i = 0; i < n; i++) { const d = dir(kraft * rand(0.3, 0.9)), s = size * rand(0.5, 1.4); add(FORM.splitter, p.x, p.y, p.z, d.x + o.x * kraft * 0.7, d.y + o.y * kraft * 0.7 + 0.8, d.z + o.z * kraft * 0.7, s, s, rand(0.6, 1.3), ton * rand(0.7, 1.25), 1, 9, 0.2, 0, boden ?? -1e9, rand(-16, 16)); } },
  /** Fleck, Loch oder Brandstelle auf einer Fläche mit Normale o. Bleibt ein paar Sekunden */
  fleck(p, o, size = 0.2, k = {}) { if (k.an) { MI.copy(k.an.matrixWorld).invert(); p = FP.copy(p).applyMatrix4(MI); o = FN.copy(o).transformDirection(MI); } const i = fleck(p.x, p.y, p.z, o.x, o.y, o.z, size, k.form ?? FORM.blut, k.ton ?? -1, k.alpha ?? 0.95, k.leben ?? 7, k.dreh); if (k.an) AN[i] = k.an; },
  /** Druckwelle. flach: am Boden entlang */
  ring(p, r = 1, leben = 0.4, flach = false, ton = 1) { add(FORM.ring, p.x, p.y, p.z, 0, 0, 0, r * 0.3, r * 2, leben, ton, 0.8, 0, 0, flach ? 2 : 0); },
  /** Ruhiger Glanz: Sterne, die im Umkreis r aufscheinen und vergehen */
  glanz(p, r = 0.3, n = 5, size = 0.12) { for (let i = 0; i < n; i++) { const d = dir(r * rand(0.3, 1)); add(FORM.stern, p.x + d.x, p.y + d.y, p.z + d.z, d.x * 0.4, d.y * 0.4 + 0.15, d.z * 0.4, size * rand(0.7, 1.3), size * 0.1, rand(0.4, 0.9), 1, 1, 0, 1); } },
  /** Dinge regnen lassen: Münzregen */
  regen(id, p, n = 12, s = 0.24, boden = 0, r = 0.8) { const w = aus(fern(id), 40, id === 'muenze' ? { flach: LIEGT, dick: 0.07 } : {}); for (let i = 0; i < n; i++) w.wirf(X.set(p.x + rand(-r, r), p.y + rand(0, 1.4), p.z + rand(-r, r)), dir(0.5), s, boden, 3); },
  /** Wort, das kurz aufspringt, hochsteigt und verschwindet */
  word(text, p, size = 0.12, o = {}) { const l = new Label(text, { size, bill: true, top: true, ...o }), sx = l.scale.x, sy = l.scale.y; l.position.copy(p); W.scene.add(l); let t = 0; const life = o.life ?? 1.2, off = tick(dt => { t += dt; l.position.y += dt * size * 2.4 * (1 - t / life); const q = min(1, t / 0.2), k = 0.6 + 0.4 * (1 + 2.2 * (q - 1) ** 3 + 1.2 * (q - 1) ** 2); l.scale.set(sx * k, sy * k, 1); l.material.opacity = min(1, (life - t) * 4) * min(1, t * 9); if (t > life) { off(); l.free(); } }); return l; },
  /** Modell von a nach b fliegen lassen. Münzen und Sterne ziehen Glanz hinter sich her */
  fly(id, a, b, n = 1, s = 0.1, time = 0.7, arc = 0.6) { const blink = id === 'stern' || id === 'muenze'; for (let i = 0; i < n; i++) { const m = hol(fern(id)); m.scale.setScalar(s); m.visible = false; W.scene.add(m); const j = dir(0.12 * n ** 0.4).clone(), t0 = W.t + i * 0.05, A0 = a.clone(), B0 = b.clone(); let g = 0; const off = tick(dt => { const k = (W.t - t0) / time; if (k < 0) return; m.visible = true; if (k >= 1) { off(); weg(fern(id), m); if (blink) fx.glanz(B0, s * 0.8, id === 'stern' ? 6 : 2, s * 0.5); return; } m.position.lerpVectors(A0, B0, k * k * (3 - 2 * k)).addScaledVector(j, sin(k * 3.14)); m.position.y += sin(k * 3.14) * arc; m.rotation.set(k * 5 + i, k * 9 + i, 0); if (blink && (g -= dt) <= 0) { g = 0.07; fx.glanz(m.position, s * 0.4, 1, s * 0.4); } }); } },
};
const X = v3(), LIEGT = new THREE.Quaternion().setFromAxisAngle(v3(1, 0, 0), Math.PI / 2);
