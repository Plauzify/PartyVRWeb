// Gemeinsames der zehn Spiele des Pakets T2: Stände je Team, Tragen, Haltungen, Bothände, Wasser und Strahlen.
import { THREE, W, v3, clamp, rand, rig, net, leute, fx, play, make, many, Label } from '../spiel.js';
import { body, solid } from '../../kern/kulisse.js';

export const TAU = Math.PI * 2, UP = v3(0, 1, 0), VOR = v3(0, 0, -1);
const Q = new THREE.Quaternion(), M = new THREE.Matrix4(), P = v3(), E = new THREE.Euler();
/** Drehung, bei der -z nach d zeigt und +y möglichst nach oben */
export const blick = (d, oben = UP, out = new THREE.Quaternion()) => { M.lookAt(P.set(0, 0, 0), d, Math.abs(d.y) > 0.98 * d.length() && oben === UP ? v3(0, 0, 1) : oben); return out.setFromRotationMatrix(M); };
export const euler = (x, y, z, o = 'XYZ') => new THREE.Quaternion().setFromEuler(E.set(x, y, z, o));
export const matrix = (p, q, s = 1, out = new THREE.Matrix4()) => out.compose(p, q, typeof s === 'number' ? v3(s, s, s) : s);
const NULL = new THREE.Matrix4().makeScale(0, 0, 0);

/** Zusatz für Spiel und Lauf: Stände mit eigenem Raum je Team, sichtbares Tragen, Lage der Hände */
export const mitTeam = Basis => class extends Basis {
  constructor(s, o) { super(s, o); this.S = []; this.arten = {}; this.tr = this.points.map(() => ({ L: null, R: null })); this.bt = {}; this.on('trag', d => { if (!net.runs(d.i)) this._trag(d.i, d.s, d.w); }); }
  /** Stand des Teams t anlegen: Blick nach -z, dann um yaw gedreht */
  stand(t, x, z, yaw = 0, y = 0) { const g = this.S[t] = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = yaw; this.root.add(g); g.updateMatrixWorld(true); return g; }
  tw(t, x, y, z) { return this.S[t].localToWorld(v3(x, y, z)); }
  tl(t, p) { return this.S[t].worldToLocal(p.clone()); }
  td(t, x, y, z) { return v3(x, y, z).transformDirection(this.S[t].matrixWorld); }
  /** Platz im Stand: Der k-te des Teams steht bei [x, z] und schaut in Richtung yaw */
  platz(t, k, x, z, yaw = 0) { const i = this.teams[t][k]; if (i !== undefined) this._st(i, this.tw(t, x, 0, z), this.S[t].rotation.y + yaw); }
  /** Gegenstand aus this.arten in die Hand nehmen (oder null). Nur für Plätze, die dieses Gerät rechnet, alle sehen es. */
  trage(i, s, w) { if (this.tr[i][s] === w) return; this._trag(i, s, w); this.send('trag', { i, s, w }); }
  _trag(i, s, w) { this.tr[i][s] = w; const a = w ? this.arten[w] : null; this.hand(i, s, a?.[0] ?? null, a?.[1] ?? 'griff', a?.[2] ?? {}); }
  /** Alle Hände leeren, auf jedem Gerät gleich (in neu) */
  leer() { for (const i of this.players) for (const s of ['L', 'R']) this._trag(i, s, null); this.bt = {}; }
  /** Welche Hand trägt w? */
  womit(i, w) { return this.tr[i].R === w ? 'R' : this.tr[i].L === w ? 'L' : null; }
  /** Lage einer Hand: p Handfläche, q Drehung (Finger nach -z) */
  lage(i, s, out = {}) { out.p = leute.handAt(i, s, out.p ?? v3()); out.q ??= new THREE.Quaternion(); if (i === net.mySlot() && !net.auto) out.q.copy(rig[s].quat); else { const f = leute.f[i]; f.getWorldQuaternion(out.q).multiply(f.hand[s].q); } return out; }
  /** Tempo eines Punktes an der eigenen Hand. o: Ort in der Hand, liefert {p, v} */
  spitze(h, o) { const p = (h.item && h.itemPose !== undefined ? h.item.localToWorld(o.clone()) : o.clone().applyQuaternion(h.quat).add(h.pos)), a = h.spur ??= [], z = a.at(-1); if (z && (W.t - z.t > 0.1 || z.p.distanceTo(p) > 1)) a.length = 0; a.push({ p: p.clone(), t: W.t }); while (a.length > 5) a.shift(); const d = W.t - a[0].t; return { p, v: d > 0.008 ? p.clone().sub(a[0].p).divideScalar(d) : v3() }; }
  /** Bothand führen */
  zu(b, s, p, d = VOR, pose = 'griff', up = null) { b[s] = { p, d, pose, up: up ?? undefined }; }
  /** Ist die Hand des Bots angekommen? */
  da(i, s, p, r = 0.1) { return leute.handAt(i, s, P).distanceTo(p) < r; }
  /** Zustand eines Bots, beim ersten Mal mit o gefüllt */
  kopf(i, o = {}) { return this.bt[i] ??= { t: 0, ...o }; }
  /** Höchstens n-mal je Sekunde wahr */
  jede(name, n, dt) { const k = this._j ??= {}; k[name] = (k[name] ?? 0) - dt; if (k[name] > 0) return false; k[name] = 1 / n; return true; }
  /** Stetige Werte dieses Geräts gesammelt senden, hz-mal je Sekunde. f liefert eine Liste, leere Listen gehen nicht raus. */
  stetig(name, hz, dt, f) { if (this.jede('st' + name, hz, dt)) { const d = f(); if (d?.length) this.send(name, d); } }
  /** Teams im Vieleck um die Mitte, jedes schaut auf seine Wand nach außen. D: Abstand des Stands von der Mitte */
  vieleck(D) { this.rund = true; const n = this.teams.length; this.teams.forEach((_, t) => { const a = t / n * TAU; this.stand(t, -Math.sin(a) * D, -Math.cos(a) * D, a); }); }
  /** Bleibt im Vieleck: Abstand z0 vor jeder Wand (im Stand gemessen). seite begrenzt bei zwei Teams quer. */
  _imVieleck(n, z0, seite = 9) { for (const S of this.S) { const e = S.matrixWorld.elements, x = e[8], z = e[10], d = (n.x - e[12]) * x + (n.z - e[14]) * z; if (d < z0) { n.x += (z0 - d) * x; n.z += (z0 - d) * z; } } if (this.S.length === 2) n.x = clamp(n.x, -seite, seite); return n; }
  /** Schild mit dem Namen des Teams */
  schild(t, x, y, z, size = 0.2) { const l = new Label(this.teams.length > 2 ? this.teamName(t) : '', { size, bill: true }); l.position.set(x, y, z); this.S[t].add(l); return l; }
};
/** Wasser- oder Blutfläche mit ziehenden Wellen */
export function wasser(w, d, o = {}) { const g = new THREE.PlaneGeometry(w, d, o.seg ?? 1, o.seg ?? 1); g.rotateX(-Math.PI / 2); const m = body(g, o.tone ?? 0.2, { line: 0, blood: o.blut, mat: { line: false, fluss: o.blut ? undefined : 1, wave: o.wave, alpha: o.alpha, own: true } }); m.userData.noShadow = true; if (o.alpha !== undefined) m.renderOrder = 3; return m; }
/** Einheitsstrahl: tritt im Ursprung nach +z aus und fällt bei z = 1 auf y = -1. Mit einer Matrix auf Weite, Fall und Dicke bringen. */
export function strahlen(root, n, o = {}) {
  const P = []; for (let k = 0; k <= 12; k++) { const z = k / 12; P.push(v3(0, -z * z, z)); } const t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 14, 1, 7, false), a = t.attributes.position, c = v3();
  // Der Schlauch wird quer schmal gespeichert, die Dicke kommt aus der Matrix
  for (let i = 0; i < a.count; i++) { const k = Math.floor(i / 8) / 14, z = k; c.set(0, -z * z, z); const r = (0.75 + 0.55 * k) * (1 + 0.16 * Math.sin(k * 23 + (i % 8))); a.setXYZ(i, a.getX(i) * r, c.y + (a.getY(i) - c.y) * 0.05 * r, c.z + (a.getZ(i) - c.z) * 0.05 * r); }
  const m = new Schar(root, solid(t, o.tone ?? 0.9, { line: o.line ?? 0.8, blood: o.blut }), n), q = new THREE.Quaternion(), s = v3();
  /** p Ort, yaw Richtung, weit, tief, dick in m */
  m.zeig = (p, yaw, weit, tief, dick) => m.setz(p, q.setFromAxisAngle(UP, yaw), s.set(dick, Math.max(0.02, tief), Math.max(0.02, weit))); return m;
}
/** Viele gleiche Dinge, jedes Bild neu aufgezählt: beginn(), setz(p, q, s) je Stück, ende(). Gezeichnet wird nur, was da ist. */
export class Schar {
  constructor(root, id, n, o = {}) { this.m = many(id, n, o); this.n = n; this.k = 0; this.X = new THREE.Matrix4(); this.s = v3(); root.add(this.m.group); this.m.nur(0); if (typeof id !== 'string') this.m.mesh.userData.own = true; this.m.group.traverse(q => { q.userData.noShadow = true; }); }
  beginn() { this.k = 0; return this; }
  setz(p, q, s = 1) { if (this.k >= this.n) return; this.m.set(this.k++, this.X.compose(p, q ?? NULLQ, typeof s === 'number' ? this.s.set(s, s, s) : s)); }
  mat(m) { if (this.k < this.n) this.m.set(this.k++, m); }
  ende() { this.m.nur(this.k); const g = this.m.group; g.visible = this.k > 0; }
}
const NULLQ = new THREE.Quaternion();
/** Seil oder Schlauch, der sich jedes Bild neu legt: Kette aus n Gliedern zwischen Punkten */
export class Seil {
  constructor(root, n, r = 0.014, tone = 0.6) { this.n = n; this.m = many(solid(new THREE.CylinderGeometry(1, 1, 1, 7), tone), n); this.r = r; root.add(this.m.group); this.X = new THREE.Matrix4(); this.d = v3(); this.q = new THREE.Quaternion(); this.c = v3(); this.s = v3(); }
  /** fn(k) mit k von 0 bis 1 liefert den Weltort */
  leg(fn) { let a = fn(0).clone(); for (let i = 0; i < this.n; i++) { const b = fn((i + 1) / this.n).clone(); this.d.copy(b).sub(a); const l = this.d.length() || 1e-4; this.q.setFromUnitVectors(UP, this.d.divideScalar(l)); this.c.copy(a).lerp(b, 0.5); this.m.set(i, this.X.compose(this.c, this.q, this.s.set(this.r, l * 1.06, this.r))); a = b; } }
}
/** Blutiger Treffer mit Ton */
export const autsch = (p, n = 12) => { fx.blood(p, n, 0.035, 0.02); play('blut', { at: p, vol: 0.7, rate: rand(0.9, 1.2) }); };
export { THREE, W, v3, clamp, rand, rig, net, leute, fx, play, make, many, Label, NULL };
