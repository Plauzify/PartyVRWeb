// Gemeinsames für das Paket mgd3 (3 gegen 1): Lage der Hände, Schilde als Fläche, Kurbeln, Handbewegungen, Flächen am Boden, Sitzen in Fahrzeugen.
import { THREE, W, v3, clamp, rand, rig, net, leute, fx, play, make, many, mood, lamp } from '../spiel.js';
import { Drei, Strom, Seile, umgeh, gleit, TAU } from './_mgd1.js';
import { sky, plane, box, cyl, ball, ring, mark, body, solid, fest, wall, block } from '../../kern/kulisse.js';
import { Batch } from '../../kern/modelle.js';
import { wrap } from '../../kern/welt.js';

const Q = new THREE.Quaternion(), A = v3(), B = v3();
export class D3 extends Drei {
  /** Drehung einer Hand in der Welt */
  handQ(i, s, out = new THREE.Quaternion()) { if (i === this.mich) return out.copy(rig[s].quat); const f = leute.f[i]; return f.getWorldQuaternion(out).multiply(f.hand[s].q); }
  handP(i, s) { return leute.handAt(i, s); }
  /** Blickrichtung eines Platzes */
  blick(i) { if (i === this.mich) return v3(0, 0, -1).applyQuaternion(rig.headQuat); const f = leute.f[i]; return v3(0, 0, -1).applyQuaternion(f.getWorldQuaternion(Q).multiply(f.head.q)); }
  /** Geht die Strecke a–b durch das Rechteck w × h, das Platz i in der Hand s vor sich hält? */
  schirmt(i, s, a, b, w, h) { const p = leute.handAt(i, s), q = this.handQ(i, s, Q).invert(); A.copy(a).sub(p).applyQuaternion(q); B.copy(b).sub(p).applyQuaternion(q); const z = -0.1; if ((A.z - z) * (B.z - z) > 0) return false; const t = (A.z - z) / (A.z - B.z || 1e-6); return Math.abs(A.x + (B.x - A.x) * t) < w / 2 && Math.abs(A.y + (B.y - A.y) * t) < h / 2; }
  /** Greift die eigene Hand h in diesem Bild bei p zu? */
  fasst(h, p, r = 0.28) { return h.anyDown && !h.overUi && Math.min(h.palm.distanceTo(p), h.tip.distanceTo(p)) < r * (rig.xr ? 1 : 2) * rig.scale.x; }
  /** Schneller Hieb der Hand (am Rechner: Klick) */
  hieb(h, v = 1.8) { return rig.xr ? h.vel.length() > v * rig.scale.x : h.down; }
  /** Kurbel: obj ist der ruhende Halter, Achse in z. Liefert den Winkelschritt der Hand, solange sie festhält */
  dreht(h, obj, r = 0.2) { const p = obj.worldToLocal(A.copy(h.palm)), l = Math.hypot(p.x, p.y); if (!h.any || l > r + 0.32 || Math.abs(p.z) > 0.4) { if (h.dr === obj) h.dr = null; return 0; } const a = Math.atan2(p.y, p.x); if (h.dr !== obj) { if (!h.anyDown || l > r + 0.16) return 0; h.dr = obj; h.dw = a; h.buzz(0.4, 30); return 0; } if (!rig.xr) return W.dt * 5 * (rig.keys.has('ShiftLeft') ? -1 : 1); const d = wrap(a - h.dw); h.dw = a; return l > 0.04 ? clamp(d, -0.8, 0.8) : 0; }
  /** Einen Bot mit einer Hand irgendwo hinfassen lassen */
  fass(b, s, p, d = null, pose = 'griff') { b[s] = { p, d: d ?? p.clone().sub(b.pos).setY(0).normalize(), pose }; }
  beiTod(d) { if (d.i !== this.solo) this.add(this.solo, 1); }
  /** Den Einzelnen in ein Fahrzeug setzen, auf allen Geräten gleich */
  setzRein(i, sitz, hoch = -0.4) { sitz.updateWorldMatrix(true, false); leute.anchor(i, sitz); if (this.isBot(i)) { const b = leute.body[i]; b.sit = true; b.H = b.L = b.R = null; } if (i === this.mich) { rig.walk = null; rig.seatOn(sitz, hoch); } }
  /** Eigenes Lauftempo als Faktor */
  eile(k) { if (rig.walk) rig.walk.factor = k; }
  /** Ruf nur für ein Gerät */
  sag(i, t, s = 1.1, k = 0.16) { if (i === this.mich) this.ruf(t, s, k); }
  /** Boden, Himmel, Licht */
  szene(o) { const g = this.root; mood(o.licht); if (o.himmel) g.add(sky(o.himmel)); if (o.boden) g.add(plane(o.gross ?? 60, o.gross ?? 60, o.boden, { tile: o.tile ?? 3.4, tex: { tone: o.ton ?? 0.4 } })); return g; }
}
/** Weicher Lichtfleck oder Schatten am Boden, der wandern darf */
export const fleck = (R, ton, alpha, y = 0.03) => mark(R, ton, { fill: true, alpha, y });
export { THREE, W, v3, clamp, rand, rig, net, leute, fx, play, make, many, mood, lamp, Drei, Strom, Seile, umgeh, gleit, TAU, sky, plane, box, cyl, ball, ring, mark, body, solid, fest, wall, block, Batch, wrap };
