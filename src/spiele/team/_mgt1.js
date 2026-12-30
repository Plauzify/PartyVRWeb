// Gemeinsames für die Teamspiele aus Paket T1: gebündelte Zustände im Netz, Strecken, Bänder, Wappen, Hände beliebiger Plätze.
import { THREE, W, v3, clamp, rig, net, leute, make, many } from '../spiel.js';
import { raw, geo, fern } from '../../kern/modelle.js';
import { ink } from '../../kern/tusche.js';
import { texture } from '../../kern/texturen.js';
import { body, plane, wall, box, tube, fest } from '../../kern/kulisse.js';
import { wrap } from '../../kern/welt.js';
import { fx, rand } from '../spiel.js';
import { Wurfgut } from '../../kern/effekte.js';

export const TAU = Math.PI * 2, r2 = x => +x.toFixed(2);
export const QE = (x, y = 0, z = 0, o = 'YXZ') => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, o));
const A = v3(), B = v3(), Q = new THREE.Quaternion();

/** Ein Paket je Takt für alles, was dieses Gerät rechnet, statt einer Nachricht je Platz.
 *  ks: Liste der Schlüssel, mein(k): rechnet dieses Gerät k? lies(k) → Zahlenliste oder null, schreib(k, Liste) läuft bei den anderen */
export class Takt {
  constructor(S, name, o) { Object.assign(this, { S, name: 'tk' + name, hz: 11, ...o }); this.rest = 0; S.on(this.name, d => { for (const [k, ...z] of d) if (!this.mein(k)) this.schreib(k, z); }); S.scope.tick(dt => this.tick(dt)); }
  tick(dt) { if (!this.S.running || !net.active || (this.rest -= dt) > 0) return; this.rest = 1 / this.hz; const d = []; for (const k of this.ks) if (this.mein(k)) { const z = this.lies(k); if (z) d.push([k, ...z.map(x => typeof x === 'number' ? r2(x) : x)]); } if (d.length) this.S.send(this.name, d); }
}

/** Geschlossene Strecke durch Punkte [x, z]. s: Meter entlang der Mitte, q: seitlich, rechts ist positiv */
export class Strecke {
  constructor(P, n = 260) {
    const c = new THREE.CatmullRomCurve3(P.map(([x, z]) => v3(x, 0, z)), true, 'centripetal'); this.n = n; this.p = c.getSpacedPoints(n).slice(0, n); this.L = c.getLength(); this.d = this.L / n;
    this.a = this.p.map((p, i) => { const q = this.p[(i + 1) % n], o = this.p[(i + n - 1) % n]; return Math.atan2(-(q.x - o.x), -(q.z - o.z)); });
    this.k = this.a.map((_, i) => wrap(this.a[(i + 3) % n] - this.a[(i + n - 3) % n]) / (6 * this.d)); // Krümmung, links positiv
  }
  /** Ort und Richtung bei Meter s, seitlich um q versetzt */
  ort(s, q = 0, out = v3()) { const f = ((s / this.d) % this.n + this.n) % this.n, i = Math.floor(f), j = (i + 1) % this.n, u = f - i, a = this.a[i] + wrap(this.a[j] - this.a[i]) * u; out.lerpVectors(this.p[i], this.p[j], u); out.x += Math.cos(a) * q; out.z -= Math.sin(a) * q; out.a = a; return out; }
  krumm(s) { return this.k[Math.floor(((s / this.d) % this.n + this.n) % this.n)]; }
  /** Fußpunkt: nächste Stelle der Mitte in der Nähe von Index h (ohne h überall) */
  lot(x, z, h = null) { let b = 0, bd = 1e9; const N = h === null ? this.n : 25; for (let e = 0; e < N; e++) { const i = h === null ? e : (h + e - 12 + this.n) % this.n, p = this.p[i], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; b = i; } } const p = this.p[b], a = this.a[b], dx = x - p.x, dz = z - p.z; return { i: b, a, s: b * this.d - dx * Math.sin(a) - dz * Math.cos(a), q: dx * Math.cos(a) - dz * Math.sin(a) }; }
}
/** Straße als Band mit Oberfläche: Mittelpunkte, Richtungen, Breite. rand: Höhe der Seitenwände nach unten */
export function strassenband(S, breite, tex, o = {}) {
  const P = [], N = [], I = [], U = [], n = S.n, t = o.tile ?? 4, h = o.rand ?? 0, reihe = h ? [[-1, -h, -1], [-1, 0, -1], [-1, 0, 0], [1, 0, 0], [1, 0, 1], [1, -h, 1]] : [[-1, 0, 0], [1, 0, 0]];
  for (let i = 0; i <= n; i++) { const p = S.p[i % n], a = S.a[i % n], c = Math.cos(a), s = Math.sin(a); reihe.forEach(([e, y, w], k) => { const q = e * breite / 2; P.push(p.x + c * q, (o.y ?? 0) + y, p.z - s * q); if (w) N.push(c * w, 0, -s * w); else N.push(0, 1, 0); U.push((q + (w ? y * w : 0)) / t, i * S.d / t); void k; }); }
  const m = reihe.length; for (let i = 0; i < n; i++) for (let k = 0; k < m - 1; k++) { if (h && (k === 1 || k === 3)) continue; const a = i * m + k, b = a + m; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = raw(P, N, I, o.tone ?? 1, U, 0), mesh = new THREE.Mesh(g, ink({ map: texture(tex, o.tex), double: true })); mesh.userData.own = true; mesh.userData.noShadow = true; return mesh;
}
/** Lava- oder Wasserfläche. art: 1 Wasser, 2 Lava */
export function fluss(w, d, art, o = {}) { const n = o.seg ?? 1, g = o.rund ? new THREE.CircleGeometry(w, 48) : new THREE.PlaneGeometry(w, d, n, n); g.rotateX(-Math.PI / 2); const m = body(g, o.tone ?? (art === 1 ? 0.13 : 0.9), { line: 0, glow: art === 2, mat: { line: false, fluss: art, wave: !!o.wellen } }); m.userData.noShadow = true; m.position.y = o.y ?? 0; return m; }

/** Teamwappen, k = Teamnummer */
export function wappen(t, s = 1) { const m = make('mgt1_wappen' + (t % 4)); m.scale.setScalar(s); return m; }

/** Tempo einer Hand für jeden Platz: eigenes aus der Brille, fremdes aus der Bewegung der Figur */
export class Handtempo {
  constructor() { this.a = {}; }
  tick(ks, dt) { if (dt <= 0) return; for (const i of ks) for (const s of ['L', 'R']) { const k = i + s, o = this.a[k] ??= { p: v3(), v: v3(), neu: true }; leute.handAt(i, s, A); if (!o.neu) { B.copy(A).sub(o.p).divideScalar(dt); if (B.length() < 20) o.v.lerp(B, 1 - Math.exp(-22 * dt)); } o.neu = false; o.p.copy(A); } }
  v(i, s) { return i === net.mySlot() && !net.auto ? rig[s].vel : this.a[i + s]?.v ?? B.set(0, 0, 0); }
}
/** Füße der Figur auf einem fahrenden Ding stillhalten. Nach dem Bewegen des Dings rufen. */
export function still(i) { const f = leute.f[i]; if (!f?.parent) return; f.updateWorldMatrix(true, false); f.last?.setFromMatrixPosition(f.matrixWorld); f.vel?.set(0, 0, 0); }
/** Weltort in den Raum eines Dings, für Hände von Bots auf bewegten Plätzen */
export const lokal = (o, p) => o.worldToLocal(p.clone());
export const richtung = (o, d) => d.clone().applyQuaternion(o.getWorldQuaternion(Q).invert());
export const bin = i => i === net.mySlot() && !net.auto;
void W; void clamp;

/** Einzelnes Modell, das in der Ferne auf die einfache Fassung wechselt: m = wechsel('id'), je Bild m.sicht(Blickort) */
export function wechsel(id, nah = 7) { const m = make(id), g = [geo(id), geo(fern(id))]; let an = true; m.sicht = p => { m.getWorldPosition(A); const d = A.distanceTo(p) < (an ? nah * 1.12 : nah); if (d !== an) { an = d; m.geometry = g[an ? 0 : 1]; if (m.userData.line) m.userData.line.geometry = m.geometry; } }; return m; }
/** Wie many, aber nah fein und fern einfach. Je Bild: beginn(Blickort), leg(Ort, Drehung, Maßstab) …, ende() */
export function viele(id, n, nah = 9) { const M = [many(id, n), many(fern(id), n)], group = new THREE.Group(); for (const m of M) { m.nur(0); group.add(m.group); } let P = null, z = [0, 0]; return { group, count: n, beginn(p) { P = p; z = [0, 0]; }, leg(p, r = 0, s = 1) { const k = P.distanceToSquared(p) < nah * nah ? 0 : 1; if (z[k] < n) M[k].set(z[k]++, p, r, s); }, ende() { M[0].nur(z[0]); M[1].nur(z[1]); } }; }

/** Figuren außer dem Partner schon ab r Metern in der groben Fassung zeigen. In build() rufen, weg() ruft das Ergebnis und macht es rückgängig */
export function grobe(S, r = 3) { const L = []; leute.f.forEach((f, i) => { if (!f?.sk || S.partner(S.mich) === i || !S.players.includes(i)) return; const alt = f.sk.fein, eigen = Object.hasOwn(f.sk, 'fein'); f.sk.fein = an => alt.call(f.sk, an && W.camera.getWorldPosition(A).distanceTo(f.getWorldPosition(B)) < r); L.push(() => { if (eigen) f.sk.fein = alt; else delete f.sk.fein; }); }); return () => { for (const z of L) z(); }; }

/** Runder Saal mit n Wandfeldern: Boden, Wände, Sockel, Gesims, Decke. R: Abstand der Wände von der Mitte */
export function saal(R, h, o = {}) {
  const g = new THREE.Group(), n = o.felder ?? 12, w = 2 * R * Math.tan(Math.PI / n), D = 2 * R / Math.cos(Math.PI / n) + 0.1; const bo = plane(D, D, o.floor ?? 'dielen', { round: true, tile: o.floorTile ?? 3, tex: o.floorTex, tone: o.floorTone, y: o.bodenY }); g.add(bo); if (o.ceil !== false) { const c = plane(D, D, o.ceil ?? 'dielen', { round: true, tile: 3, tex: o.ceilTex, tone: o.ceilTone ?? 0.5 }); c.rotation.x = Math.PI; c.position.y = h; g.add(c); }
  for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * TAU, x = Math.sin(a) * R, z = Math.cos(a) * R; g.add(wall(w, h, o.wall ?? 'tapete', x, z, a + Math.PI, { tile: o.wallTile ?? 3, tex: o.wallTex, tone: o.wallTone })); for (const [y, H, d, tn] of [[0.35, 0.7, 0.07, 0.16], [0.73, 0.06, 0.12, 0.42], [h - 0.12, 0.24, 0.16, 0.2]]) { const b = box(w + 0.04, H, d, tn); b.position.set(x - Math.sin(a) * d / 2, y, z - Math.cos(a) * d / 2); b.rotation.y = a; g.add(b); } const e = (k / n) * TAU, q = R / Math.cos(Math.PI / n) - 0.08, p = box(0.2, h, 0.2, 0.2); p.position.set(Math.sin(e) * q, h / 2, Math.cos(e) * q); p.rotation.y = e; g.add(p); }
  fest(g); g.feld = k => { const a = (k + 0.5) / n * TAU; return { a, x: Math.sin(a) * R, z: Math.cos(a) * R, ry: a + Math.PI }; }; g.n = n; g.w = w; return g;
}
/** Leuchtender, gebogener Strahl. je Bild zeig(von, bis, Richtung am Anfang, t, Unruhe) oder weg() */
export class Strahl {
  constructor(r = 0.028, tone = 0.97) { this.n = 26; this.k = 5; this.r = r; const m = this.mesh = tube([v3(0, 0, 0), v3(0, 0, -1), v3(0, 0, -2)], r, tone, { seg: this.n, sides: this.k, glow: true, line: 0, mat: { line: false } }); m.frustumCulled = false; m.userData.noShadow = true; m.visible = false; m.matrixAutoUpdate = false; this.P = Array.from({ length: this.n + 1 }, () => v3()); }
  weg() { this.mesh.visible = false; }
  zeig(a, b, d, t, wild = 0.06) { this.mesh.visible = true; const l = a.distanceTo(b), m = A.copy(a).addScaledVector(d, l * 0.6), P = this.P, n = this.n; B.copy(b).sub(a).normalize(); const u = v3(-B.z, 0, B.x).normalize(), w = v3().crossVectors(u, B); for (let i = 0; i <= n; i++) { const k = i / n, q = 1 - k, s = Math.sin(k * Math.PI) * wild, e = Math.sin(k * l * 5 - t * 21) * s, f = Math.cos(k * l * 3.7 - t * 17) * s; P[i].set(a.x * q * q + 2 * m.x * q * k + b.x * k * k, a.y * q * q + 2 * m.y * q * k + b.y * k * k, a.z * q * q + 2 * m.z * q * k + b.z * k * k).addScaledVector(u, e).addScaledVector(w, f); } const p = this.mesh.geometry.attributes.position, K = this.k; for (let i = 0; i <= n; i++) for (let j = 0; j <= K; j++) { const c = j / K * TAU, r = this.r * (1 + 0.5 * Math.sin(i * 1.7 - t * 30)); p.setXYZ(i * (K + 1) + j, P[i].x + (u.x * Math.cos(c) + w.x * Math.sin(c)) * r, P[i].y + (u.y * Math.cos(c) + w.y * Math.sin(c)) * r, P[i].z + (u.z * Math.cos(c) + w.z * Math.sin(c)) * r); } p.needsUpdate = true; }
}
/** Kleinster Abstand zweier Strecken a–b und c–d, dazu der Ort dazwischen in out */
export function naehe(a, b, c, d, out = v3()) { const u = v3().subVectors(b, a), v = v3().subVectors(d, c), w = v3().subVectors(a, c), aa = u.dot(u), bb = u.dot(v), cc = v.dot(v), dd = u.dot(w), ee = v.dot(w), D = aa * cc - bb * bb; let s = D < 1e-6 ? 0 : clamp((bb * ee - cc * dd) / D), t = clamp((bb * s + ee) / (cc || 1)); s = clamp((bb * t - dd) / (aa || 1)); const p = a.clone().addScaledVector(u, s), q = c.clone().addScaledVector(v, t); out.copy(p).lerp(q, 0.5); return p.distanceTo(q); }
/** Runde Platte oder Ringplatte mit gezeichneter Oberseite, Rand nach unten h. r1 = 0: volle Scheibe */
export function ringplatte(r1, r2, h, tex, o = {}) { const g = new THREE.Group(), t = o.tile ?? 3, q = new THREE.RingGeometry(Math.max(r1, 0.001), r2, 56), uv = q.attributes.uv.array, p = q.attributes.position.array; for (let i = 0; i < uv.length / 2; i++) { uv[i * 2] = p[i * 3] / t + 0.5; uv[i * 2 + 1] = p[i * 3 + 1] / t + 0.5; } q.rotateX(-Math.PI / 2); g.add(body(q, o.tone ?? 1, { uv: true, line: 0, mat: { line: false, map: texture(tex, o.tex) } })); const s = body(new THREE.CylinderGeometry(r2, r2 - 0.05, h, 56, 1, true), o.rand ?? 0.2, {}); s.position.y = -h / 2; g.add(s); const k = body(new THREE.TorusGeometry(r2, 0.035, 5, 56), 0.72, {}); k.rotation.x = Math.PI / 2; k.position.y = -0.03; g.add(k); if (r1 > 0.01) { const i = body(new THREE.CylinderGeometry(r1 + 0.02, r1 + 0.05, h, 56, 1, true), 0.12, { line: 0, mat: { line: false, double: true } }); i.position.y = -h / 2; g.add(i); } return g; }
/** Zwei Schuhsohlen auf dem Boden, Spitze nach -z */
export function sohlen(tone = 0.95) { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: new THREE.Color(tone, tone, tone), transparent: true, opacity: 1, depthWrite: false }), a = new THREE.CircleGeometry(1, 18), b = new THREE.CircleGeometry(1, 14); for (const q of [a, b]) q.rotateX(-Math.PI / 2); for (const e of [1, -1]) for (const [G, z, sx, sz] of [[a, -0.05, 0.05, 0.095], [b, 0.095, 0.037, 0.045]]) { const q = new THREE.Mesh(G, m); q.position.set(e * 0.095, 0.02, z); q.scale.set(sx, 1, sz); q.rotation.y = 0; q.userData.noShadow = q.userData.own = true; q.renderOrder = 2; g.add(q); } g.stoff = m; return g; }

const TEILE = ['mgt1_glied', 'mgt1_fleisch', 'knochen', 'mgt1_glied', 'mgt1_fleisch', 'mgt1_schaedel']; let vorrat = null;
/** Wie fx.fetzen, aber mit leichten Körperteilen: hier fliegen mit vier Teams viele zugleich */
export function fetzen(p, n = 6, boden = 0.02, kraft = 1) {
  vorrat ??= new Map(); fx.blood(p, 34, 0.09, boden);
  for (let i = 0; i < n; i++) { const id = TEILE[i % 6]; if (!vorrat.has(id)) vorrat.set(id, new Wurfgut(id, 16)); const a = rand(0, TAU), v = rand(1.0, 2.8) * kraft; vorrat.get(id).wirf(A.copy(p), B.set(Math.cos(a) * v, rand(1.2, 4.2) * kraft, Math.sin(a) * v), rand(0.7, 1.15), boden, 4, 1); }
}
