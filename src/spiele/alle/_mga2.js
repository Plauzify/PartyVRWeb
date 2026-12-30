// Gemeinsame Kleinigkeiten der zehn Spiele aus dem Paket A2.
import { THREE, W, v3, rand, rig, net, leute, fx, play, make, many } from '../spiel.js';
import { solid } from '../../kern/kulisse.js';

const UP = v3(0, 1, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S1 = v3(), D1 = v3(), P1 = v3();
/** Ausscheiden, ohne dass aus null Punkten die Spielzeit wird (Spiel.raus setzt sonst die Zeit ein) */
export function rausMit(S, i) { if (S.running && net.runs(i) && S.alive[i] && !S._leaving?.has(i)) { (S._leaving ??= new Set()).add(i); S.send('raus', { i, v: S.points[i] }); } }
/** Tempo der eigenen Hand ohne das Laufen mit dem Stick */
export function handTempo(h) { const v = h.vel.clone(), w = rig.walk; if (w && !w.frozen) { v.x -= w.vx ?? 0; v.z -= w.vz ?? 0; } if (w?.push) { v.x -= w.push.x; v.z -= w.push.z; } return v; }
/** Abstand eines Punktes zur Strecke a–b, dazu der Ort auf der Strecke (out) */
export function nah(p, a, b, out = P1) { D1.copy(b).sub(a); const l = D1.lengthSq(), k = l ? Math.max(0, Math.min(1, S1.copy(p).sub(a).dot(D1) / l)) : 0; out.copy(a).addScaledVector(D1, k); return out.distanceTo(p); }
/** Kleinteil fliegt, hüpft, bleibt kurz liegen und verschwindet */
export function stueck(S, id, p, v, boden = 0, o = {}) {
  S._stk = (S._stk ?? 0); if (S._stk > (o.max ?? 16)) return null; S._stk++; const m = typeof id === 'string' ? make(id) : id; if (o.s) m.scale.setScalar(o.s); m.position.copy(p); W.scene.add(m); const w = v3(rand(-9, 9), rand(-9, 9), rand(-9, 9)); let t = 0, still = false; const r = o.r ?? 0.02, leben = o.leben ?? 5;
  const off = S.scope.tick(dt => { t += dt; if (!still) { v.y -= 9.8 * dt; m.position.addScaledVector(v, dt); m.rotation.x += w.x * dt; m.rotation.z += w.z * dt; if (o.blut && Math.random() < 0.3) fx.tropfen(m.position, boden); if (m.position.y < boden + r && v.y < 0) { if (v.y < -1.2) { v.y *= -0.42; v.x *= 0.6; v.z *= 0.6; w.multiplyScalar(0.5); m.position.y = boden + r; if (o.ton) play(o.ton, { at: m.position, vol: 0.4, rate: o.rate ?? 1 }); } else { still = true; m.position.y = boden + r; } } } if (t > leben) { m.scale.multiplyScalar(Math.exp(-8 * dt)); if (t > leben + 0.6) weg(); } });
  const weg = () => { off(); S._stk--; m.removeFromParent(); }; S.scope.onStop(() => m.removeFromParent()); return m;
}
/** Seile, Schnüre, Stangen: viele Zylinder in einem Aufruf, jeder zwischen zwei Punkten */
export class Faden {
  constructor(root, n, tone = 0.9, o = {}) { const g = new THREE.CylinderGeometry(1, 1, 1, o.seg ?? 6, 1, true); this.m = many(solid(g, tone, { line: o.linie ?? 1, gloss: o.gloss, blood: o.blood }), n, { line: o.linie !== 0 }); this.n = n; root.add(this.m.group); this.m.group.traverse(x => { x.userData.noShadow = true; }); for (let i = 0; i < n; i++) this.m.hide(i); }
  zwischen(i, a, b, r = 0.01) { D1.copy(b).sub(a); const l = D1.length() || 1e-4; Q.setFromUnitVectors(UP, D1.divideScalar(l)); M.compose(P1.copy(a).add(b).multiplyScalar(0.5), Q, S1.set(r, l, r)); this.m.set(i, M); }
  weg(i) { this.m.hide(i); }
  /** Durchhängendes Seil über k Stücke ab Nummer von */
  seil(von, k, a, b, r, durch = 0, r2 = r) { let p = v3().copy(a); for (let j = 1; j <= k; j++) { const f = j / k, q = v3().copy(a).lerp(b, f); q.y -= durch * 4 * f * (1 - f); this.zwischen(von + j - 1, p, q, r + (r2 - r) * f); p = q; } }
}
/** Umgefallene Figuren: kippen nach hinten und bleiben bis zur nächsten Runde liegen (nur Bots, Menschen stehen dann bei den Zuschauern) */
export class Liegen {
  constructor(S) { this.S = S; this.L = new Map(); }
  um(i, dreh = 0) { if (!net.slots[i]?.bot && !net.auto) return; this.L.set(i, { t: 0, dreh }); }
  tick(dt) { for (const [i, z] of this.L) { z.t += dt; const f = leute.f[i], k = Math.min(1, z.t / 0.55), e = k * k; f.rotation.order = 'YXZ'; f.rotation.x = 1.47 * e; const y = 0.13 * e; if (net.isBot(i)) { const b = leute.body[i]; b.pos.y = y; b.gest = 'ruhe'; b.L = b.R = b.H = null; } if (k >= 1 && !z.auf) { z.auf = true; play('bonk', { at: f.position, vol: 0.9, rate: 0.6 }); fx.puff(f.position.clone().setY(0.1), 6, 0.2, 0.7); } } }
  auf() { for (const i of this.L.keys()) { const f = leute.f[i]; if (f) { f.rotation.x = 0; f.rotation.order = 'XYZ'; } } this.L.clear(); }
}
/** Weiches Wackeln für Lampen, Leichen am Haken und Ähnliches */
export const pendel = (t, i, a = 0.05) => Math.sin(t * 0.9 + i * 1.7) * a;
