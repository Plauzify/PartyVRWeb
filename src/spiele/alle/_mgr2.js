// Gemeinsames der zehn Spiele in arena.js und bewegung.js: zersägte Figuren und Dinge, die man anderen an den Kopf wirft.
import { THREE, W, v3, clamp, rand, rig, net, leute, fx, play, make } from '../spiel.js';
import { figur } from '../../kern/treffer.js';
import { stueck } from './_mga2.js';

export const TAU = Math.PI * 2, OBEN = v3(0, 1, 0), QE = (x, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));

/** Lache am Boden */
export const lache = (x, y, z, s = 0.6) => fx.fleck(v3(x, y + 0.012, z), OBEN, s, { leben: 60 });
/** Figur in zwei Hälften: der Oberkörper fliegt, die Beine stehen noch einen Moment und kippen dann. p: Füße, d: Richtung des Schnitts */
export function halbiert(S, i, p, d, boden = 0) {
  if (net.isBot(i) && leute.f[i]) leute.f[i].hidden = true; const s = v3(p.x, boden + 0.95, p.z); stueck(S, 'mgr2_oben', s.clone(), v3(d.x * 1.5, 2.6, d.z * 1.5), boden, { blut: true, r: 0.12, leben: 7, max: 40, ton: 'bonk', rate: 0.6 });
  const m = make('mgr2_unten'); m.position.set(p.x, boden, p.z); m.rotation.order = 'YXZ'; m.rotation.y = Math.atan2(d.x, d.z); W.scene.add(m); let t = 0, um = false; const K = v3();
  const off = S.scope.tick(dt => { t += dt; const k = clamp((t - 0.7) / 0.55); m.rotation.x = 1.5 * k * k; m.position.y = boden + 0.1 * k; if (t < 1.6 && Math.random() < 0.5) { K.set(0, 0.97, 0).applyQuaternion(m.quaternion).add(m.position); fx.schwall(K, OBEN, 3, 0.05, boden, 2.6, 0.5); } if (k >= 1 && !um) { um = true; play('bonk', { at: m.position, rate: 0.6 }); lache(m.position.x + d.x * 0.9, boden, m.position.z + d.z * 0.9, 0.7); } if (t > 7) m.scale.multiplyScalar(Math.exp(-8 * dt)); if (t > 7.6) { off(); m.removeFromParent(); } });
  S.scope.onStop(() => m.removeFromParent()); fx.blood(s, 30, 0.06, boden + 0.02); fx.schwall(s, d, 18, 0.06, boden, 4.5); lache(p.x, boden, p.z, 0.8); play('schrei', { at: s }); play('hacken', { at: s });
}
/** Zermahlen: Fontäne nach oben, Stücke in alle Richtungen */
export function zermahlen(p, boden, kraft = 8) { fx.schwall(p, OBEN, 30, 0.09, boden, kraft, 0.35); fx.fetzen(p, 8, boden, 1.2); play('schrei', { at: p, rate: 0.9 }); play('hacken', { at: p, rate: 0.7 }); }

/** Dinge, die man greift und auf andere wirft. o: id, s (Größe), g, dick (Trefferradius), tief (Boden), treff(i, j, p, stelle) läuft beim Werfer, sonst(q, a, i) → true: aufgehalten */
export class Werfer {
  constructor(S, n, o) { Object.assign(this, { S, n: 'w_' + n, o }); S.on(this.n, d => { if (!net.runs(d.i)) this._flieg(d.i, v3(...d.p), v3(...d.v)); }); S.scope.onStop(() => this.leer()); }
  leer() { for (const h of rig.hands) if (h.wf) { h.wf.removeFromParent(); h.wf = null; h.pose = null; } }
  nimm(h) { if (h.wf) return; const m = h.wf = make(this.o.id); m.scale.setScalar(this.o.s ?? 1); m.position.set(0, -0.02, -0.09); h.model.mount.add(m); h.pose = 'griff'; h.buzz(0.5, 40); play('klick', { at: h.pos, rate: 0.8, vol: 0.6 }); }
  /** Je Bildschritt und Hand: wirft beim Loslassen. basis: Fahrt, die alle gemeinsam haben */
  los(i, h, ziele, basis = null) {
    if (!h.wf || h.any) return false; const q = h.wf.getWorldPosition(v3()); h.wf.removeFromParent(); h.wf = null; h.pose = null; const v = rig.xr ? h.vel.clone() : h.dir.clone().multiplyScalar(6); if (basis && rig.xr) v.sub(basis); if (v.length() < 0.8) v.set(0, -1, 0); else { v.setLength(clamp(v.length() * 1.7, 5, 14)); v.copy(this.S.lenk(q, v, ziele, 0.34, this.o.g ?? 9.8)); } if (basis) v.add(basis); this.wirf(i, q, v); return true;
  }
  wirf(i, p, v) { const z = x => [x.x, x.y, x.z].map(q => +q.toFixed(2)); this.S.send(this.n, { i, p: z(p), v: z(v) }); this._flieg(i, p.clone(), v.clone()); }
  _flieg(i, p, v) { const { o, S } = this; play('wurf', { at: p, vol: 0.6 }); S.flug(p, { id: o.id, vel: v, g: o.g ?? 9.8, spin: o.spin ?? 7, face: !o.spin && o.spin !== undefined, life: 2.6, scale: o.s ?? 1, hit: (q, a) => { if (o.sonst?.(q, a, i)) return true; for (const j of S.lebende) { if (j === i) continue; const t = figur(j, a, q, o.dick ?? 0.1); if (t) { fx.blood(q, 14, 0.05, o.tief ?? 0); play('treffer', { at: q }); if (net.runs(i) && S.running) o.treff(i, j, q.clone(), t.stelle); return true; } } if (q.y < (o.tief ?? 0)) { fx.splitter(q, OBEN, 5, 0.03, 0.8, o.tief ?? 0); play('knochen', { at: q, vol: 0.5 }); return true; } return false; } }); }
}
/** Punkte auf Brusthöhe der anderen, zum Zielen */
export const brust = (S, i) => S.lebende.filter(j => j !== i).map(j => leute.head(j).add(v3(0, -0.3, 0)));
