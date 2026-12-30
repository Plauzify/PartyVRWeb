// Gemeinsames für das Paket A1: Netze verschmelzen, Seile zeichnen, runde Säle bauen.
import { THREE, W, v3 } from '../spiel.js';
import { raw, dress } from '../../kern/modelle.js';
import { body } from '../../kern/kulisse.js';
import { texture } from '../../kern/texturen.js';

export const TAU = Math.PI * 2, rund = (x, n = 2) => +x.toFixed(n), zz = p => [rund(p.x, 3), rund(p.y, 3), rund(p.z, 3)];
/** Mehrere Tusche-Geometrien zu einer. Alle brauchen dieselben Attribute. */
export function misch(L) {
  const g = new THREE.BufferGeometry(), idx = []; let n = 0; for (const q of L) { for (const i of q.index.array) idx.push(i + n); n += q.attributes.position.count; }
  for (const k of ['position', 'aN', 'aH', 'aC']) { const a0 = L[0].attributes[k], A = new a0.array.constructor(n * a0.itemSize); let o = 0; for (const q of L) { A.set(q.attributes[k].array, o); o += q.attributes[k].array.length; } g.setAttribute(k, new THREE.BufferAttribute(A, a0.itemSize, a0.normalized)); }
  g.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(idx), 1) : new THREE.BufferAttribute(new Uint16Array(idx), 1)); g.computeBoundingSphere(); for (const q of L) q.dispose(); return g;
}
/** Rohes Stück mit Ton, Glanz und Art (3 = Blut, 2 = Leuchten) */
export function teil(pos, nrm, idx, tone, o = {}) { const g = raw(pos, nrm, idx, tone, null, o.line ?? 1); if (o.gloss || o.art) { const a = g.attributes.aC.array; for (let i = 0; i < a.length; i += 4) { if (o.gloss) a[i + 2] = o.gloss * 255; if (o.art) a[i + 3] = o.art; } } return g; }
export const netz = (g, o) => { const m = dress(g, o); m.userData.own = true; return m; };

/** Seil aus n Gliedern, dessen Punkte in jedem Bild neu gelegt werden. P: Liste von n + 1 Vektoren, danach legen(). */
export class Seil {
  constructor(n, r = 0.008, tone = 0.8, o = {}) {
    const S = this.S = o.seiten ?? 5, N = n + 1; this.n = n; this.r = r; this.P = Array.from({ length: N }, () => v3()); const pos = new Float32Array(N * S * 3), nrm = new Float32Array(N * S * 3), idx = []; nrm.fill(0.5);
    for (let i = 0; i < n; i++) for (let k = 0; k < S; k++) { const a = i * S + k, b = i * S + (k + 1) % S; idx.push(a, b, a + S, b, b + S, a + S); }
    this.g = teil(pos, nrm, idx, o.streifen ? Array.from({ length: N * S }, (_, i) => ((i / S | 0) % 4 < 2 ? tone : tone * 0.72)) : tone, o); this.m = netz(this.g); this.m.traverse(q => { q.frustumCulled = false; }); this.m.userData.noShadow = true; this.a = v3(); this.b = v3(); this.t = v3(); this.g.attributes.position.setUsage(THREE.DynamicDrawUsage); for (const k of ['aN', 'aH']) this.g.attributes[k].setUsage(THREE.DynamicDrawUsage);
  }
  legen(dick = null) {
    const { S, P, a, b, t, r } = this, p = this.g.attributes.position.array, N = this.g.attributes.aN.array, H = this.g.attributes.aH.array; let j = 0; b.set(0, 1, 0);
    for (let i = 0; i < P.length; i++) { t.copy(P[Math.min(i + 1, P.length - 1)]).sub(P[Math.max(i - 1, 0)]); if (t.lengthSq() < 1e-10) t.set(0, 1, 0); t.normalize(); a.crossVectors(b, t); if (a.lengthSq() < 1e-4) a.set(1, 0, 0).cross(t); a.normalize(); b.crossVectors(t, a); const R = dick ? dick(i / this.n) : r;
      for (let k = 0; k < S; k++, j++) { const w = k / S * TAU, c = Math.cos(w), s = Math.sin(w), x = a.x * c + b.x * s, y = a.y * c + b.y * s, z = a.z * c + b.z * s; p[j * 3] = P[i].x + x * R; p[j * 3 + 1] = P[i].y + y * R; p[j * 3 + 2] = P[i].z + z * R; N[j * 4] = H[j * 4] = x * 127; N[j * 4 + 1] = H[j * 4 + 1] = y * 127; N[j * 4 + 2] = H[j * 4 + 2] = z * 127; } }
    for (const k of ['position', 'aN', 'aH']) this.g.attributes[k].needsUpdate = true;
  }
  /** Durchhängende Leine zwischen A und B, h: Durchhang in m */
  haenge(A, B, h = 0.1) { for (let i = 0; i <= this.n; i++) { const k = i / this.n; this.P[i].lerpVectors(A, B, k); this.P[i].y -= 4 * h * k * (1 - k); } this.legen(); }
  free() { this.m.removeFromParent(); this.g.dispose(); }
}

/** Runder Saal: n gerade Wandstücke im Kreis als ein Netz, unten eine Fußleiste. o: tile, tex, tone, y, leiste */
export function saal(root, R, n, h, tex, o = {}) {
  const ringwand = (R, h, u) => { let g = new THREE.CylinderGeometry(R / Math.cos(Math.PI / n), R / Math.cos(Math.PI / n), h, n, 1, true); g.scale(-1, 1, 1); g = g.toNonIndexed(); g.computeVertexNormals(); const uv = g.attributes.uv.array, w = 2 * R * Math.tan(Math.PI / n) * n; for (let i = 0; i < uv.length; i += 2) { uv[i] *= w / u; uv[i + 1] *= h / u; } return g; };
  const m = body(ringwand(R, h, o.tile ?? 3), o.tone ?? 1, { uv: true, line: 0, mat: { map: texture(tex, o.tex), line: false } }); m.position.y = (o.y ?? 0) + h / 2; root.add(m); if (o.leiste !== false) { const l = body(ringwand(R - 0.06, 0.22, 1), 0.13, { line: 0, mat: { line: false } }); l.position.y = (o.y ?? 0) + 0.11; root.add(l); } return m;
}
/** Weiche Annäherung an einen Vektor */
export const zieh = (a, b, k, dt) => a.lerp(b, 1 - Math.exp(-k * dt));
void W;
