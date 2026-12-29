// Wagen der Spieler: Fahrt über die Felder, Armaturentafel, Würfel und Gegenstände zum Greifen.
import * as THREE from 'three';
import { W, v3, clamp, wrap, lerp } from '../kern/welt.js';
import { make, point, info } from '../kern/modelle.js';
import { Label } from '../kern/text.js';
import { play } from '../kern/ton.js';
import { fx } from '../kern/effekte.js';
import { rig } from '../kern/rig.js';
import { net } from '../netz/netz.js';

const AUTOS = ['auto_ratte', 'auto_metzger', 'auto_doktor', 'auto_karl', 'auto_baer', 'auto_clown', 'auto_graf', 'auto_glubsch'];
const RAD = [[-0.52, 0.36, -0.95], [0.52, 0.36, -0.95], [-0.54, 0.36, 0.72], [0.54, 0.36, 0.72]], SPUR = [-0.72, 0.72, -2.12, 2.12];
const M = new THREE.Matrix4(), N = new THREE.Matrix4();
export class Wagen extends THREE.Group {
  constructor(bahn, i, raeder) {
    super(); this.i = i; this.bahn = bahn; this.raeder = raeder; const id = this.art = AUTOS[net.slots[i].who]; this.quer = SPUR[i]; this.rotation.order = 'YXZ'; this.koerper = make(id); this.add(this.koerper);
    this.sitz = new THREE.Group(); this.sitz.position.copy(point(id, 'sitz')); this.add(this.sitz); this.v = 0; this.roll = 0; this.zahl = new Label('', { size: 0.42, bill: true, top: true }); this.zahl.position.set(0, 2.7, -0.3); this.add(this.zahl); this.stufe = [];
  }
  /** Auf ein Feld stellen */
  stell(feld) { const f = this.bahn.felder[feld], o = this.bahn.ort(f.weg, f.s, this.quer); this.setz(o.pos, o.dir); }
  setz(p, d) { const l = Math.hypot(d.x, d.z) || 1, K = this.bahn.K, x = d.x / l, z = d.z / l; this.position.set(p.x, K.weg(p.x, p.z) + 0.03, p.z); this.rotation.y = Math.atan2(-x, -z); this.rotation.x = Math.atan2(K.weg(p.x + x * 0.95, p.z + z * 0.95) - K.weg(p.x - x * 0.95, p.z - z * 0.95), 1.9); this.updateMatrixWorld(true); this._raeder(); }
  _raeder() { RAD.forEach((r, k) => { M.makeRotationX(-this.roll); M.setPosition(...r); this.raeder.set(this.i * 4 + k, N.multiplyMatrices(this.matrixWorld, M)); }); }
  /** Weg von Feld a nach b: Länge und Ort bei k = 0…1 */
  strecke(a, b) {
    const B = this.bahn, fa = B.felder[a], fb = B.felder[b], q = this.quer; if (fa.weg === fb.weg) return { len: fb.s - fa.s, at: k => B.ort(fa.weg, lerp(fa.s, fb.s, k), q) };
    const w = B.wege[fa.weg], A = B.ort(fa.weg, fa.s, q).pos, C = B.ort(fb.weg, fb.s, q).pos, n = B.kn[w.nach].p, m = fa.dir.clone().add(fb.dir).normalize(), K = v3(n.x - m.z * q * 0.8, 0, n.z + m.x * q * 0.8), P = k => v3((1 - k) ** 2 * A.x + 2 * k * (1 - k) * K.x + k * k * C.x, 0, (1 - k) ** 2 * A.z + 2 * k * (1 - k) * K.z + k * k * C.z), D = k => v3((1 - k) * (K.x - A.x) + k * (C.x - K.x), 0, (1 - k) * (K.z - A.z) + k * (C.z - K.z));
    let len = 0; for (let i = 0; i < 12; i++) len += P(i / 12).distanceTo(P((i + 1) / 12)); return { len, at: k => ({ pos: P(k), dir: D(k) }) };
  }
  /** Zum Nachbarfeld fahren. halt: am Ende anhalten */
  async fahr(scope, a, b, halt) {
    const s = this.strecke(a, b); let x = 0; if (!this.brumm) this.brumm = play('motor', { at: this.position, loop: true, vol: 0.5, rate: 0.7, ref: 3 }); const fremd = this.i !== net.mySlot();
    await scope.until(() => { const dt = W.dt, rest = s.len - x; this.v = Math.min(8.6, this.v + 7.5 * dt, halt ? Math.sqrt(2 * 7 * Math.max(0, rest)) + 0.35 : 99); const d = this.v * dt; x = Math.min(s.len, x + d); this.roll += d / 0.36; const o = s.at(x / s.len), alt = this.rotation.y; this.setz(o.pos, o.dir); this.lenk = wrap(this.rotation.y - alt) / Math.max(dt, 0.001); if (!fremd && rig.riding) rig.drive = Math.max(rig.drive, this.v * 0.55); this.brumm.move(this.position); this.brumm.rate(0.7 + this.v * 0.08); if (Math.random() < dt * 14) fx.smoke(this.localToWorld(v3(0.32, 0.38, 1.35)), v3(0, 0.3, 0), 0.09, 0.9, 0.7, 0.4); return x >= s.len - 0.001; }); if (halt) this.steh();
  }
  steh() { this.v = 0; this.brumm?.stop(); this.brumm = null; }
  mitte(y = 1.1) { return this.localToWorld(v3(0, y, 0.1)); }
  /** Ausliegende Gegenstände an der Armatur zeigen */
  zeig(items) { for (const m of this.stufe) m.removeFromParent(); this.stufe = items.map((id, k) => { const g = new THREE.Group(), s = 0.15 / Math.max(...info(id).span), m = make(id, { line: true }); m.scale.setScalar(s); const c = v3(...info(id).lo).add(v3(...info(id).span).multiplyScalar(0.5)); m.position.copy(c).multiplyScalar(-s); g.add(m); g.rotation.set(0.25, Math.PI / 2 - 0.35, 0); g.position.set(-0.50 + k * 0.155, 1.0, -0.42); this.add(g); return g; }); }
}
/** Würfelseiten: Richtung der Augenzahl im Modell */
const SEITE = { 1: v3(0, 1, 0), 6: v3(0, -1, 0), 2: v3(0, 0, 1), 5: v3(0, 0, -1), 3: v3(1, 0, 0), 4: v3(-1, 0, 0) };
/** Würfel fliegen, wachsen, springen hoch und zeigen das Ergebnis */
export async function wuerfeln(scope, bahn, wagen, zahlen, p0, v0) {
  const G = [], n = zahlen.length, kopf = wagen.sitz.localToWorld(v3(0, 1.2, 0)), S = 0.62; play('wurf', { at: kopf });
  const off = scope.onStop(() => G.forEach(m => m.removeFromParent())); zahlen.forEach((z, k) => { const m = make('wuerfel'); m.scale.setScalar(0.075); m.position.copy(p0).add(v3(k * 0.05, 0, 0)); m.v = v0.clone().applyAxisAngle(v3(0, 1, 0), (k - (n - 1) / 2) * -0.16); m.w = v3(5 + k * 3, 3 - k * 2, 7 - k); W.scene.add(m); G.push(m); });
  let t = 0; await scope.until(() => { const dt = W.dt; t += dt; G.forEach((m, k) => { const s = lerp(0.075, S, clamp(t / 0.45)); m.scale.setScalar(s); m.v.y -= 9.8 * dt; m.position.addScaledVector(m.v, dt); const y = bahn.K.weg(m.position.x, m.position.z) + s * 0.5; if (m.position.y < y) { m.position.y = y; if (m.v.y < -1) play('wuerfel', { at: m.position, vol: 0.5, rate: 0.7 + k * 0.1 }); m.v.y *= -0.42; m.v.x *= 0.6; m.v.z *= 0.6; m.w.multiplyScalar(0.62); } m.rotateX(m.w.x * dt); m.rotateY(m.w.y * dt); m.rotateZ(m.w.z * dt); }); return t > 1.35; });
  const von = G.map(m => ({ p: m.position.clone(), q: m.quaternion.clone() })), nach = G.map((m, k) => { const p = wagen.localToWorld(v3((k - (n - 1) / 2) * 0.86, 1.75, -3.6)), y = bahn.K.weg(p.x, p.z) + 1.1; if (p.y < y) p.y = y; return { p, q: new THREE.Quaternion().setFromUnitVectors(SEITE[zahlen[k]], kopf.clone().sub(p).normalize()) }; });
  await scope.tween(0.45, e => G.forEach((m, k) => { m.position.lerpVectors(von[k].p, nach[k].p, e); m.position.y += Math.sin(e * 3.14) * 0.7; m.quaternion.slerpQuaternions(von[k].q, nach[k].q, e); })); play('pop', { at: nach[0].p }); await scope.wait(1.0); scope.offs.delete(off); G.forEach(m => { fx.puff(m.position, 5, 0.16); m.removeFromParent(); });
}
