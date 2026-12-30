// Gemeinsames der zehn Spiele aus Paket Z2: Trefferflächen, gemeinsames Teamleben, Zahlen über das Netz, Splitter.
import { THREE, W, v3, clamp, rand, net, leute, fx, play, many } from '../spiel.js';
import { bakeShadow } from '../../kern/tusche.js';
import { solid, body } from '../../kern/kulisse.js';
import { wrap } from '../../kern/welt.js';

export const TAU = Math.PI * 2, OBEN = v3(0, 1, 0), VORN = v3(0, 0, -1);
export const r2 = x => Math.round(x * 100) / 100, pt = p => [r2(p.x), r2(p.y), r2(p.z)];
const D = v3(), E = v3();
/** Trifft die Strecke a–b einen um ry gedrehten Quader {x, y, z (Mitte), hx, hy, hz (halbe Maße), ry}? r macht ihn dicker. Liefert den Anteil 0…1 oder null. */
export function quader(a, b, q, r = 0) {
  const c = Math.cos(q.ry ?? 0), s = Math.sin(q.ry ?? 0), ax = a.x - q.x, az = a.z - q.z, bx = b.x - q.x, bz = b.z - q.z, A = [ax * c - az * s, a.y - q.y, ax * s + az * c], B = [bx * c - bz * s, b.y - q.y, bx * s + bz * c], H = [q.hx + r, q.hy + r, q.hz + r]; let t0 = 0, t1 = 1;
  for (let k = 0; k < 3; k++) { const d = B[k] - A[k]; if (Math.abs(d) < 1e-9) { if (Math.abs(A[k]) > H[k]) return null; continue; } let u = (-H[k] - A[k]) / d, w = (H[k] - A[k]) / d; if (u > w) [u, w] = [w, u]; if (u > t0) t0 = u; if (w < t1) t1 = w; if (t0 > t1) return null; }
  return t0;
}
/** Trifft die Strecke a–b eine Kugel um c? Anteil 0…1 oder null */
export function kugel(a, b, c, r) { D.copy(b).sub(a); const l = D.lengthSq(), t = l ? clamp(E.copy(c).sub(a).dot(D) / l) : 0; return E.copy(a).addScaledVector(D, t).distanceTo(c) <= r ? t : null; }
/** Kreis (x, z, r) aus einem Quader herausschieben, Grundfläche. Liefert die Eindringtiefe. */
export function schieb(p, r, q) {
  const c = Math.cos(q.ry ?? 0), s = Math.sin(q.ry ?? 0), x = p.x - q.x, z = p.z - q.z, lx = x * c - z * s, lz = x * s + z * c, nx = clamp(lx, -q.hx, q.hx), nz = clamp(lz, -q.hz, q.hz); let dx = lx - nx, dz = lz - nz, l = Math.hypot(dx, dz);
  if (l > r) return 0; let tief = r - l; if (l < 1e-5) { const X = q.hx - Math.abs(lx), Z = q.hz - Math.abs(lz); if (X < Z) { dx = Math.sign(lx || 1); dz = 0; tief = X + r; } else { dx = 0; dz = Math.sign(lz || 1); tief = Z + r; } l = 1; } dx = dx / l * tief; dz = dz / l * tief; p.x += dx * c + dz * s; p.z += -dx * s + dz * c; return tief;
}
/** Alles unter o wirft keinen festen Schatten (bewegt sich) */
export const ohneSchatten = o => { o.traverse(m => { m.userData.noShadow = true; }); return o; };
/** Festen Schatten neu rechnen, wenn ein großes Stück Kulisse verschwunden ist */
export function schattenNeu(S) { if (S.schatten !== false && !S._sn) { S._sn = true; S.scope.wait(0.05).then(() => { S._sn = false; bakeShadow(W.renderer, S.root, v3(...(S.schatten?.at ?? [0, 0, -3])), S.schatten?.r ?? 14); }, () => {}); } }
/** Weicher dunkler Fleck unter einem bewegten Ding */
export function bodenfleck(rx, rz, alpha = 0.4) { const g = new THREE.CircleGeometry(1, 28); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x050505, transparent: true, opacity: alpha, depthWrite: false })); m.scale.set(rx, 1, rz); m.position.y = 0.025; m.renderOrder = 1; m.userData.noShadow = m.userData.own = true; return m; }

/** Zahlen, die genau ein Platz rechnet und alle sehen (Fahrzeug, Kanone). werte: {name: Anfang}, winkel: Namen, die im Kreis laufen */
export class Stand {
  constructor(S, name, wer, werte, o = {}) { Object.assign(this, { S, name, wer, s: { ...werte }, z: { ...werte }, winkel: [], takt: 10, k: 12, warte: rand(0, 0.1), ...o }); S.on('zs' + name, d => { if (!this.mein) Object.keys(this.s).forEach((n, q) => { this.z[n] = d[q]; }); }); }
  get mein() { return net.runs(this.wer); }
  setze(werte) { Object.assign(this.s, werte); Object.assign(this.z, werte); this.alt = null; }
  tick(dt) {
    if (this.mein) { if (net.active && this.S.running && (this.warte -= dt) < 0) { this.warte = 1 / this.takt; const d = Object.values(this.s).map(x => Math.round(x * 1000) / 1000), j = d.join(); if (j !== this.alt) { this.alt = j; this.S.send('zs' + this.name, d); } } return; }
    const e = 1 - Math.exp(-this.k * dt); for (const n in this.s) this.s[n] += (this.winkel.includes(n) ? wrap(this.z[n] - this.s[n]) : this.z[n] - this.s[n]) * e;
  }
}

/** Beide Partner teilen sich ein Leben (lb je Team). Bei 0 sind beide raus. In neu() leben(300) rufen, Treffer mit schaden() melden. */
export const teamleben = B => class extends B {
  constructor(s, o) { super(s, o); this.lb = this.teams.map(() => 0); this.on('tl', d => this._tl(d)); }
  leben(n = 300) { this.lb0 = n; this.lb = this.teams.map(() => n); }
  /** Nur dort rufen, wo der Treffer gerechnet wird */
  schaden(t, n, von = -1, p = null, art = '') { if (this.running && this.lb[t] > 0) this.send('tl', { t, n: Math.round(n), von, p: p ? pt(p) : null, a: art }); }
  _tl(d) { if (!(this.lb[d.t] > 0)) return; this.lb[d.t] = Math.max(0, this.lb[d.t] - d.n); this.beiSchaden?.(d.t, d.n, d.von, d.p ? v3(...d.p) : null, d.a); if (!this.lb[d.t]) { this.beiTot?.(d.t, d.von); for (const i of this.teams[d.t]) this.raus(i); } }
  wert(t) { return this.lb[t] > 0 ? 1000 + this.lb[t] : this.teams[t].reduce((a, i) => a + this.points[i], 0) / 2; }
  zeigTeam(t) { return String(this.lb[t] || 0); }
};

/** Bruchstücke, die fliegen, liegen bleiben und verschwinden. Ein Sammelnetz je Sorte. */
export class Splitter {
  constructor(S, geo, n = 60, o = {}) { this.S = S; this.n = n; this.o = { leben: 4, boden: 0.03, ...o }; this.m = many(geo, n, { line: o.line }); ohneSchatten(this.m.group); S.root.add(this.m.group); this.L = []; this.k = 0; this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(); for (let i = 0; i < n; i++) this.m.hide(i); S.scope.tick(dt => this.tick(dt)); }
  wirf(p, n = 8, kraft = 3, o = {}) { for (let i = 0; i < n; i++) { const k = this.k = (this.k + 1) % this.n; this.L[k] = { p: p.clone().add(v3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(o.weit ?? 0.25)), v: v3(rand(-1, 1), rand(0.3, 1.5), rand(-1, 1)).multiplyScalar(kraft).add(o.v ?? v3()), w: v3(rand(-9, 9), rand(-9, 9), rand(-9, 9)), r: v3(rand(0, 6), rand(0, 6), 0), t: 0, s: rand(0.6, 1.3) * (o.s ?? 1), an: true }; } }
  tick(dt) { for (let k = 0; k < this.n; k++) { const q = this.L[k]; if (!q) continue; q.t += dt; if (q.an) { q.v.y -= 9.8 * dt; q.p.addScaledVector(q.v, dt); q.r.addScaledVector(q.w, dt); if (q.p.y < this.o.boden) { q.p.y = this.o.boden; if (q.v.y < -1.6) { q.v.multiplyScalar(0.4); q.v.y *= -1; q.w.multiplyScalar(0.5); } else q.an = false; } } const s = q.s * clamp((this.o.leben - q.t) * 2.5); if (s <= 0) { this.L[k] = null; this.m.hide(k); continue; } this.m.set(k, q.p, this.Q.setFromEuler(this.E.set(q.r.x, q.r.y, q.r.z)), s); } }
}
export const brocken = (w = 0.16, h = 0.11, d = 0.13, tone = 0.5) => solid(new THREE.BoxGeometry(w, h, d), tone);
/** Kleiner Körper, der zur Hand oder zu einem Ort gehört */
export const klotz = (w, h, d, tone, o) => body(new THREE.BoxGeometry(w, h, d), tone, o);
/** Tafel dreht sich ruhig zum Betrachter */
export function tafelDreh(S, y = 5.5, s = 1.8) { if (!S.hud) return; const h = S.hud, c = D.setFromMatrixPosition(W.camera.matrixWorld); h.position.set(0, y, 0); h.scale.setScalar(s); h.rotation.y = Math.atan2(c.x, c.z); }
/** Alle Geräusche eines Spiels, die dauernd laufen: Name → Griff */
export class Klang { constructor(S) { this.L = []; S.scope.onStop(() => this.aus()); } an(name, o) { const h = play(name, { loop: true, vol: 0, ...o }); this.L.push(h); return h; } aus() { for (const h of this.L) h.stop(); this.L = []; } }
/** Kopf und Leib eines Platzes gegen eine Strecke, mit Hindernissen davor: Liefert {j, wo, t} des nächsten getroffenen Gegners */
export function wenTrifft(S, a, b, ziele, r = 0.04) { let best = null; for (const j of ziele) { const h = leute.head(j), k = kugel(a, b, h, 0.15 + r); let t = k, wo = 'kopf'; if (k === null) for (const y of [0.38, 0.72, 1.08]) { if (h.y - y < -0.1) continue; const u = kugel(a, b, v3(h.x, h.y - y, h.z), 0.21 + r); if (u !== null && (t === null || u < t)) { t = u; wo = 'koerper'; } } if (t !== null && (!best || t < best.t)) best = { j, wo, t }; } return best; }
void fx;
