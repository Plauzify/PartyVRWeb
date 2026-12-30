// Spiele zu Fuß: laufen mit dem Stick, schubsen, abstürzen, Hindernisse. Bots laufen über _bgeh().
import { Spiel, W, v3, clamp, rand, rig, net, leute, play } from './spiel.js';
import { wrap } from '../kern/welt.js';

/** boden(x, z) sagt, wo man stehen kann. waende: [{x, z, r}] runde oder [{x, z, w, d}] eckige Hindernisse, um die alle herumgehen.
 *  Einstellen: tempo (m/s), stossAn (Schubsen erlaubt), rang ([x, y, z] Platz der Ausgeschiedenen) */
export class Lauf extends Spiel {
  tempo = 2.5; stossAn = true; waende = [];
  constructor(s, o) { super(s, o); this.on('stoss', d => { if (net.runs(d.i) && this.alive[d.i]) { const v = v3(d.d[0], 0, d.d[1]); if (d.i === this.mich) { if (rig.walk) (rig.walk.push ??= v3()).add(v); for (const h of rig.hands) h.buzz(1, 160); } else (this.schub[d.i] ??= v3()).add(v); } play('treffer', { at: leute.head(d.i).add(v3(0, -0.4, 0)), vol: 0.7 }); }); }
  boden() { return true; }
  stellen() { super.stellen(); this.schub = {}; this.fallv = {}; this.kalt = {}; this.bz = {}; this.gefallen = {}; if (this.mich >= 0) rig.walk = { speed: this.tempo, frozen: true, limit: n => this._grenze(n) }; }
  /** Eigenes Lauftempo ändern (Bots bekommen es über _bgeh) */
  eile(f = 1) { if (rig.walk) rig.walk.factor = f; }
  _grenze(n) { this._waende(n); if (this.gefallen[this.mich]) return; if (this.running && !this.boden(n.x, n.z)) { const v = this.fallv.ich = (this.fallv.ich ?? 0) + 9 * W.dt; n.y -= v * W.dt; if (!this.schrie) { this.schrie = true; play('schrei', { vol: 0.8 }); } if (n.y < -5) this._weg(this.mich); } else if (n.y < 0) { n.y -= 5 * W.dt; if (n.y < -5) this._weg(this.mich); } }
  /** Aus Hindernissen herausschieben */
  _waende(n, r = 0.24) { for (const w of this.waende) { const dx = n.x - w.x, dz = n.z - w.z; if (w.r !== undefined) { const l = Math.hypot(dx, dz), R = w.r + r; if (l < R && l > 1e-4) { n.x = w.x + dx / l * R; n.z = w.z + dz / l * R; } } else { const X = w.w / 2 + r - Math.abs(dx), Z = w.d / 2 + r - Math.abs(dz); if (X > 0 && Z > 0) { if (X < Z) n.x += Math.sign(dx || 1) * X; else n.z += Math.sign(dz || 1) * Z; } } } return n; }
  /** Abgestürzt. Wer nicht ausscheiden soll, überschreibt das und setzt den Spieler neu hin. */
  _weg(i) { this.gefallen[i] = true; this.raus(i); }
  /** Füße eines Spielers */
  ort(i) { const p = leute.head(i); p.y = 0; return p; }
  /** Spieler versetzen, zum Beispiel zurück an den Start */
  setzHin(i, p, yaw = 0) { if (!net.runs(i)) return; this.gefallen[i] = false; this.fallv[i] = 0; if (this.schub[i]) this.schub[i].set(0, 0, 0); if (i === this.mich) { this.fallv.ich = 0; this.schrie = false; if (rig.walk?.push) rig.walk.push.set(0, 0, 0); rig.place(p, yaw); } else { const b = leute.body[i]; b.pos.copy(p); b.yaw = yaw; this.bz[i]?.set(0, 0, 0); } }
  beiRaus(i) { if (i === this.mich) { rig.walk = null; rig.place(v3(...(this.rang ?? [0, 2.4, 9])), 0); this.schrie = false; this.fallv.ich = 0; } else if (this.isBot(i)) leute.f[i].hidden = true; }
  neu() { leute.f.forEach(f => { f.hidden = false; }); this.schrie = false; }
  weg() { leute.f.forEach(f => { f.hidden = false; f.air = 0; }); }
  immer() { if (rig.walk) rig.walk.frozen = !this.running; }
  /** Eigene Schubser: Hand mit Schwung gegen einen anderen */
  _schubsen(i) { if (!this.stossAn) return; const me = this.ort(i); for (const h of rig.hands) { const v = h.vel.clone(); v.y = 0; if (rig.xr ? v.length() < 1.7 : !h.down) continue; for (const j of this.lebende) { if (j === i || (this.kalt[j] ?? 0) > this.t || this.freund(i, j)) continue; const o = this.ort(j), d = o.clone().sub(me), l = d.length(), p = h.pos.clone(); p.y = 0; if (l > 1.5 || (rig.xr ? p.distanceTo(o) > 0.48 : false)) continue; d.normalize(); if (rig.xr && v.clone().normalize().dot(d) < 0.3) continue; this.kalt[j] = this.t + 0.7; this._stoss(j, d.multiplyScalar(rig.xr ? clamp(v.length() * 2.5, 5, 10) : 7.5)); h.buzz(0.9, 80); } } }
  _stoss(j, v) { this.send('stoss', { i: j, d: [+v.x.toFixed(2), +v.z.toFixed(2)] }); }
  /** Bot laufen lassen. ziel: Ort */
  _bgeh(i, dt, b, ziel, tempo = 2.1) {
    const v = this.bz[i] ??= v3(), d = ziel.clone().sub(b.pos); d.y = 0; const l = d.length(); d.multiplyScalar(l > 0.12 ? tempo / l : 0); v.lerp(d, 1 - Math.exp(-7 * dt)); const s = this.schub[i] ??= v3(); if (b.pos.y >= -0.02 && this.boden(b.pos.x, b.pos.z)) { b.pos.addScaledVector(v, dt).addScaledVector(s, dt); s.multiplyScalar(Math.exp(-4 * dt)); b.pos.y = 0; this.fallv[i] = 0; this._waende(b.pos); } else { this.fallv[i] = (this.fallv[i] ?? 0) + 9 * dt; b.pos.y -= this.fallv[i] * dt; b.pos.addScaledVector(v, dt * 0.6).addScaledVector(s, dt); if (b.pos.y < -5 && !this.gefallen[i]) this._weg(i); }
    if (v.lengthSq() > 0.2) b.yaw += wrap(Math.atan2(-v.x, -v.z) - b.yaw) * (1 - Math.exp(-6 * dt));
  }
  _bschubs(i, b, mut = 0.5) { if ((this.kalt['b' + i] ?? 0) > this.t) { if (this.kalt['b' + i] - this.t < 1.1) b.R = b.L = null; return; } for (const j of this.lebende) { if (j === i || this.freund(i, j)) continue; const d = this.ort(j).sub(b.pos); d.y = 0; if (d.length() < 0.95) { this.kalt['b' + i] = this.t + rand(1.4, 2.8); if (Math.random() > mut) return; d.normalize(); const p = b.pos.clone().addScaledVector(d, 0.62).setY(1.25); b.R = { p, d, pose: 'flach' }; b.L = { p, d, pose: 'flach' }; b.yaw = Math.atan2(-d.x, -d.z); this._stoss(j, d.multiplyScalar(rand(5, 7.5))); return; } } }
}
