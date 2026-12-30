// Gemeinsames für das Paket mgd5 (3 gegen 1): Tempo der Mitspieler, getragene Dinge, gezackte Blitze, Bodenpunkt eines Strahls, Flammen.
import { THREE, W, v3, clamp, rand, rig, net, leute, fx, play, many } from '../spiel.js';
import { Vier, zahl } from './_mgd4.js';
import { solid } from '../../kern/kulisse.js';
export * from './_mgd4.js';

export class Fuenf extends Vier {
  constructor(s, o) { super(s, o); this.gv = {}; this.ga = {}; }
  immer(dt) {
    super.immer(dt); if (dt < 1e-4) return; for (const j of this.players) { const p = leute.head(j), a = this.ga[j] ??= p.clone(), v = this.gv[j] ??= v3(), l = p.distanceTo(a); if (l < 1.2) v.lerp(a.sub(p).multiplyScalar(-1 / dt), 1 - Math.exp(-7 * dt)); else v.set(0, 0, 0); this.ga[j] = p; }
  }
  /** Geglättetes Tempo eines Mitspielers */
  eil(j) { return this.gv[j] ?? NULL; }
  /** Wo trifft der Strahl von p in Richtung d die Höhe h? null, wenn er nach oben geht */
  static strahl(p, d, h = 0, weit = 60) { if (d.y > -0.02) return null; const t = (h - p.y) / d.y; return t > 0 && t < weit ? p.clone().addScaledVector(d, t) : null; }
  /** Hat eine Hand gerade Schwung? Meldet jeden Hieb nur einmal */
  hieb(h, ab = 1.9) { const l = h.vel.length(); if (h.hb) { if (l < ab * 0.55) h.hb = false; return false; } if (l > ab) { h.hb = true; return true; } return false; }
  /** Abklingzeit: true, wenn name wieder darf, und setzt sie dann neu */
  bereit(name, s) { if ((this.cd[name] ?? -9) > this.t) return false; this.cd[name] = this.t + s; return true; }
}
const NULL = v3();
/** Gezackter Blitz aus kurzen Strichen von a nach b */
export function zack(a, b, n = 6, breite = 0.05, weit = 0.35, leben = 0.22) { let p = a.clone(); for (let k = 1; k <= n; k++) { const q = a.clone().lerp(b, k / n); if (k < n) q.add(v3(rand(-weit, weit), rand(-weit, weit) * 0.4, rand(-weit, weit))); fx.strich(p, q, breite, leben); p = q; } }
/** Weiße Flammen in einem Zeichenaufruf */
export class Flammen {
  constructor(root, n) { const g = new THREE.SphereGeometry(1, 10, 8), p = g.attributes.position.array; for (let i = 0; i < p.length; i += 3) { const y = p[i + 1]; const k = y > 0 ? (1 - y) ** 0.6 : 1; p[i] *= k; p[i + 2] *= k; if (y > 0) p[i + 1] = y * 2.4; } g.computeVertexNormals(); this.m = many(solid(g, 0.97, { glow: true, line: 0.8 }), n); this.m.group.traverse(o => { o.userData.noShadow = true; o.frustumCulled = false; }); root.add(this.m.group); for (let i = 0; i < n; i++) this.m.hide(i); }
  set(i, p, s = 0.03) { if (!s) return this.m.hide(i); this.m.set(i, p, W.t + i, s * (1 + 0.06 * Math.sin(W.t * 5 + i * 2))); }
}
/** Dinge, die einer der drei mit der rechten Hand trägt. F: {k, wer, p, an}. o: griff (Reichweite), hoch (Lage unter der Hand), darf(f, i), beiLegt(f, i, p), beiNimmt(f, i), zeig(f, m, dt) */
export class Trage {
  constructor(S, name, meshes, o = {}) {
    Object.assign(this, { S, name, M: meshes, griff: 0.8, hoch: v3(0, -0.1, 0), F: meshes.map((_, k) => ({ k, wer: -1, p: v3(), ry: 0, an: true, fest: false })) }, o); for (const m of meshes) S.root.add(m);
    S.on('tn' + name, d => { const f = this.F[d.k]; if (!f.an || f.wer >= 0 || f.fest || this.von(d.i)) return; f.wer = d.i; play('kork', { at: leute.head(d.i), vol: 0.5, rate: 0.8 }); this.beiNimmt?.(f, d.i); });
    S.on('tl' + name, d => { const f = this.F[d.k]; if (f.wer !== d.i) return; f.wer = -1; f.p.set(...d.p); f.ry = d.r ?? 0; this.beiLegt?.(f, d.i, f.p); }); S.scope.tick(dt => this.tick(dt));
  }
  von(i) { return this.F.find(f => f.wer === i); }
  /** Neu hinlegen, auf allen Geräten gleich */
  lege(k, p, ry = 0) { const f = this.F[k]; f.wer = -1; f.p.copy(p); f.ry = ry; f.an = true; f.fest = false; this.M[k].position.copy(p); }
  nimm(k, i) { this.S.send('tn' + this.name, { k, i }); }
  leg(f, i, p, r = 0) { this.S.send('tl' + this.name, { k: f.k, i, p: zahl(p), r: +r.toFixed(2) }); }
  /** Träger ist tot: fällt dort hin. Auf allen Geräten im selben Ereignis rufen */
  fallen(i, p) { const f = this.von(i); if (f) { f.wer = -1; f.p.copy(p); this.beiFall?.(f); } if (i === this.S.mich) { rig.R.last = null; rig.R.pose = null; } }
  /** Nächstes freies Ding zum Ort o */
  naechstes(o, filter = () => true) { return this.F.filter(f => f.an && f.wer < 0 && !f.fest && filter(f)).sort((a, b) => a.p.distanceTo(o) - b.p.distanceTo(o))[0] ?? null; }
  /** Eigene Hand: greifen und ablegen. ablage(): Ort beim Loslassen */
  ich(i, ablage) {
    const R = rig.R, f = this.von(i), o = this.S.ort(i); if (R.anyDown && !f) { const z = this.naechstes(o, f => (this.darf?.(f, i) ?? true) && (R.palm.distanceTo(f.p) < this.griff || Math.hypot(f.p.x - o.x, f.p.z - o.z) < this.griff + 0.15)); if (z) { this.nimm(z.k, i); R.last = z; R.lt = this.S.t; R.pose = 'griff'; R.buzz(0.7, 60); } }
    if (R.last && !R.any && this.S.t - R.lt > 0.12) { if (f) this.leg(f, i, ablage(), rig.yaw); R.last = null; R.pose = null; R.buzz(0.4, 40); } return f;
  }
  tick(dt) { this.F.forEach((f, k) => { const m = this.M[k]; m.visible = f.an; if (!f.an) return; if (f.wer >= 0) { const h = leute.handAt(f.wer, 'R'); m.position.lerp(h.add(this.hoch), 1 - Math.exp(-24 * dt)); const y = f.wer === this.S.mich ? rig.yaw : leute.body[f.wer]?.yaw ?? 0; m.rotation.set(0, y, 0); } else { m.position.lerp(f.p, 1 - Math.exp(-16 * dt)); m.rotation.set(0, f.ry, 0); } this.zeig?.(f, m, dt); }); }
}
void clamp; void net;
