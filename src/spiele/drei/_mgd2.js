// Gemeinsame Helfer für das Paket D2: erstarrte Figuren, Wege um Hindernisse, freie Sicht, Lichtkegel.
import * as THREE from 'three';
import { v3 } from '../../kern/welt.js';
import { rig } from '../../kern/rig.js';
import { fx } from '../../kern/effekte.js';
import { Figur } from '../../figuren/figur.js';
import { has } from '../../kern/modelle.js';
import { body, solid } from '../../kern/kulisse.js';
import { dress } from '../../kern/modelle.js';

const V = new THREE.Vector3(), N = new THREE.Vector3(), S = new THREE.Matrix4(), M3 = new THREE.Matrix3();
const eu = a => new THREE.Quaternion().setFromEuler(new THREE.Euler(...(a ?? [0, 0, 0]), 'YXZ'));
/** Eine Figur in fester Haltung hinstellen: sieht aus wie ein Mitspieler, atmet aber nicht. pose: {H, Hq, L, Lq, pl, R, Rq, pr}, Blick nach -z */
export function starr(who, pose, o = {}) {
  const f = new Figur(who, { shadow: o.shadow ?? true }); f.tropft = false; f.sit = !!o.sit; f.setPose(v3(...(pose.H ?? [0, 1.6, 0])), eu(pose.Hq), v3(...pose.L), eu(pose.Lq), v3(...pose.R), eu(pose.Rq), pose.pl ?? 'offen', pose.pr ?? 'offen');
  f.steh = () => { f.updateMatrixWorld(true); for (let k = 0; k < 30; k++) { f.blink = 3; f.update(0.05); } f.updateMatrixWorld(true); for (const m of [f.sk.mesh, f.sk.line]) { m.boundingSphere = new THREE.Sphere(v3(0, 0.95, 0), 1.25); m.frustumCulled = true; } }; return f;
}
/** Hautnetz samt Knochenlage zu einer festen Geometrie im Tusche-Format, im Raum von obj */
export function einschmelzen(sm, obj) {
  const g = sm.geometry, n = g.attributes.position.count, P = g.attributes.position.array, A = g.attributes.aN.array, H = g.attributes.aH.array, I = g.attributes.skinIndex.array, Wt = g.attributes.skinWeight.array, sk = sm.skeleton; sk.update();
  const pos = new Float32Array(n * 3), nr = new Int8Array(n * 4), hu = new Int8Array(n * 4), B = sk.bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(b.matrixWorld, sk.boneInverses[i])), inv = new THREE.Matrix4().copy(obj.matrixWorld).invert(); B.forEach(b => b.premultiply(inv));
  // Netz und Index dürfen gekürzt sein: Nur benutzte Punkte zählen, die übrigen bleiben liegen
  for (let i = 0; i < n; i++) { S.elements.fill(0); let sum = 0; for (let k = 0; k < 4; k++) { const w = Wt[i * 4 + k] / 255; if (!w) continue; sum += w; const e = B[I[i * 4 + k]].elements; for (let q = 0; q < 16; q++) S.elements[q] += e[q] * w; } if (sum) for (let q = 0; q < 16; q++) S.elements[q] /= sum; V.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(S); pos.set([V.x, V.y, V.z], i * 3); M3.setFromMatrix4(S); for (const [src, dst] of [[A, nr], [H, hu]]) { N.set(src[i * 4], src[i * 4 + 1], src[i * 4 + 2]); const l = N.length() || 1; N.applyMatrix3(M3).normalize().multiplyScalar(src === A ? 127 : l); dst.set([N.x, N.y, N.z, src[i * 4 + 3]], i * 4); } }
  const map = new Map(), idx = [], src = g.index.array; for (const k of src) { let q = map.get(k); if (q === undefined) { q = map.size; map.set(k, q); } idx.push(q); }
  const c = map.size, out = new THREE.BufferGeometry(), po = new Float32Array(c * 3), no = new Int8Array(c * 4), ho = new Int8Array(c * 4), co = new Uint8Array(c * 4), C = g.attributes.aC.array; for (const [k, q] of map) { for (let z = 0; z < 3; z++) po[q * 3 + z] = pos[k * 3 + z]; for (let z = 0; z < 4; z++) { no[q * 4 + z] = nr[k * 4 + z]; ho[q * 4 + z] = hu[k * 4 + z]; co[q * 4 + z] = C[k * 4 + z]; } }
  out.setAttribute('position', new THREE.BufferAttribute(po, 3)); out.setAttribute('aN', new THREE.BufferAttribute(no, 4, true)); out.setAttribute('aH', new THREE.BufferAttribute(ho, 4, true)); out.setAttribute('aC', new THREE.BufferAttribute(co, 4, true)); out.setIndex(c > 65535 ? new THREE.BufferAttribute(new Uint32Array(idx), 1) : new THREE.BufferAttribute(new Uint16Array(idx), 1)); out.computeBoundingSphere(); out.computeBoundingBox(); return out;
}
/** Schneidet die Strecke a–b (Draufsicht) das Rechteck w, um r aufgeweitet? Liefert den Anteil 0…1 oder null */
export function schnitt(a, b, w, r = 0) {
  const dx = b.x - a.x, dz = b.z - a.z; if (w.r !== undefined) { const R = w.r + r, fx = a.x - w.x, fz = a.z - w.z, A = dx * dx + dz * dz, B = 2 * (fx * dx + fz * dz), C = fx * fx + fz * fz - R * R; if (A < 1e-9) return C < 0 ? 0 : null; const D = B * B - 4 * A * C; if (D < 0) return null; const t = (-B - Math.sqrt(D)) / (2 * A); return t >= 0 && t <= 1 ? t : C < 0 ? 0 : null; }
  let lo = 0, hi = 1; for (const [p, d, c, h] of [[a.x, dx, w.x, w.w / 2 + r], [a.z, dz, w.z, w.d / 2 + r]]) { if (Math.abs(d) < 1e-9) { if (Math.abs(p - c) > h) return null; continue; } let u = (c - h - p) / d, o = (c + h - p) / d; if (u > o) [u, o] = [o, u]; lo = Math.max(lo, u); hi = Math.min(hi, o); if (lo > hi) return null; } return lo;
}
/** Freie Sicht zwischen zwei Orten? */
export const frei = (a, b, W, r = 0) => W.every(w => schnitt(a, b, w, r) === null);
/** Nächster Wegpunkt von a nach z um alle Hindernisse herum (ein Knick voraus) */
export function umweg(a, z, W, r = 0.34, out = v3()) {
  let t = 9, h = null; for (const w of W) { const q = schnitt(a, z, w, r - 0.06); if (q !== null && q < t && !(Math.hypot(z.x - w.x, z.z - w.z) < (w.r ?? 0))) { t = q; h = w; } } if (!h) return out.copy(z);
  const R = r + 0.12, X = h.r !== undefined ? h.r + R : h.w / 2 + R, Z = h.r !== undefined ? h.r + R : h.d / 2 + R; let best = null, bd = 1e9; for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const c = v3(h.x + sx * X, 0, h.z + sz * Z), l = Math.hypot(c.x - a.x, c.z - a.z), s = l < 0.25 ? 9 : l + Math.hypot(c.x - z.x, c.z - z.z) + (schnitt(a, c, h, r - 0.12) !== null ? 6 : 0) + (W.some(w => w !== h && schnitt(a, c, w, r - 0.1) !== null) ? 3 : 0); if (s < bd) { bd = s; best = c; } } return out.copy(best);
}
/** Durchscheinender Lichtkegel, Spitze im Ursprung, öffnet nach -z auf Länge 1 mit Radius 1 */
export function kegel(staerke = 0.07) {
  const g = new THREE.ConeGeometry(1, 1, 40, 1, true); g.translate(0, -0.5, 0); g.rotateX(Math.PI / 2); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { k: { value: staerke } }, vertexShader: 'varying float z; void main(){ z = -position.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float z; uniform float k; void main(){ gl_FragColor = vec4(vec3(1.0), k * (1.0 - z) * smoothstep(0.0, 0.03, z)); }' }));
  m.userData.own = true; m.userData.noShadow = true; m.renderOrder = 5; m.frustumCulled = false; return m;
}
/** Erstes vorhandenes Modell einer Liste: fremde Pakete benennen ihre Teile manchmal um */
export const erstes = (...ids) => ids.find(id => has(id)) ?? 'schaedel';
/** Wasserfläche mit wandernden Glanzstreifen, wave: Wellengang */
export function wasser(w, d, o = {}) { const g = new THREE.PlaneGeometry(w, d, o.seg ?? 1, o.seg ?? 1); g.rotateX(-Math.PI / 2); const m = body(g, o.tone ?? 0.2, { line: 0, mat: { line: false, fluss: 1, wave: o.wave, own: true } }); m.userData.noShadow = true; return m; }
/** Zuruf vor dem eigenen Kopf, auch für Riesen und Zwerge im richtigen Abstand */
export function ruf(text, s = 1.2, size = 0.24) { const k = rig.scale.x, y = rig.yaw; fx.word(text, rig.head.add(v3(-Math.sin(y) * 2.1, 0.16, -Math.cos(y) * 2.1).multiplyScalar(k)), size * k, { life: s }); }
/** Webkaro als Tischtuch: Streifen längs und quer, wo sie sich kreuzen, wird es dunkel. k: Streifenbreite */
export function tuch(w, d, k, T = [0.9, 0.5, 0.2]) { const P = [], N_ = [], C = [], nx = Math.round(w / k), nz = Math.round(d / k), a = w / nx, b = d / nz; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = -w / 2 + i * a, z = -d / 2 + j * b, t = T[(i & 1) + (j & 1)]; for (const [u, v] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) { P.push(x + u * a, 0, z + v * b); N_.push(0, 1, 0); C.push(t); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N_, 3)); const r = solid(g, 1, { line: 0 }), A = r.attributes.aC.array; C.forEach((t, i) => { A[i * 4] = t * 255; }); const m = dress(r, { line: false }); m.userData.own = true; m.userData.noShadow = true; return m; }
