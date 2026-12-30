// Was sich am und im Riesen immer bewegt. Alles ist eine Funktion der gemeinsamen Uhr t und des Zustands K.schau, nichts davon ändert das Spiel.
import * as THREE from 'three';
import { W, v3, clamp, lerp, rand, ease } from '../../kern/welt.js';
import { lamp } from '../../kern/tusche.js';
import { fx } from '../../kern/effekte.js';
import { play } from '../../kern/ton.js';
import { armStell, HERZ, KRAN, PEGEL, RUHE, imMagen } from './riese-leib.js';
const { sin, cos, PI, abs, max, min, exp, atan2, floor, hypot } = Math, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = v3(), A = v3(), C = v3(), R = v3();
/** Weiches Pochen: kurzer Druck, dann Ruhe. x in Sekunden */
const stoss = (x, h) => x < 0 ? 0 : x < h ? ease.both(x / h) : exp(-(x - h) * 4.2);
export const SCHLAG = 1.9;
/** Herzschlag 0…1 zur Zeit t: zwei Stöße, dann Pause */
export const puls = (t, tempo = 1) => { const x = (t * tempo) % SCHLAG; return max(stoss(x, 0.16), 0.62 * stoss(x - 0.36, 0.16)); };

export class Leben {
  constructor(K, h) { this.K = K; this.T = K.teil; this.h = h; this.zeit = 0; this.nah = {}; this.ruck = 0; this.ton = {}; this.laub = v3(); this.schweif = 0; this.lid = [0, 0]; this.zuck = 0; }
  /** Ist die Kamera nahe genug, damit sich das lohnt? */
  _nah(p, r) { return this.auge.distanceToSquared(p) < r * r; }
  takt(dt, t) {
    const T = this.T, s = this.K.schau, auge = this.auge = W.camera.getWorldPosition(this.laub), riese = this.K.brett?.riese ?? auge.y > 34; this.riese = riese; W.camera.getWorldDirection(this.blick ??= v3()); if ((this.zeit -= dt) <= 0) { this.zeit = 0.25; this._sicht(riese); } this._blick(); this.ruck = max(0, this.ruck - dt * 0.8);
    // Kiefer: mahlt leise, steht zu, wenn gesperrt
    T.kiefer.rotation.z = lerp(0.022 * sin(t * 0.8) + 0.012 * sin(t * 1.9), 0.33, s.kiefer);
    // Augen: folgen dem Wagen, der dran ist, blinzeln. Das blinde rollt langsam
    const b = this.K.brett, wer = b && b.dran >= 0 ? b.wagen[b.dran] : null; if (wer) A.copy(wer.position); else A.set(40 * cos(t * 0.13), 0, 50 * sin(t * 0.11)); T.augen.forEach((a, i) => { const p = a.o.position; if (i === 0) R.copy(A).sub(p).normalize(); else R.set(1, 0.24 * sin(t * 0.31), 0.5 * sin(t * 0.23)).normalize(); if (R.x < 0.42) { const q = hypot(R.y, R.z) || 1, f = 0.907 / q; R.y *= f; R.z *= f; R.x = 0.42; } const yaw = atan2(-R.z, R.x), pit = -Math.asin(clamp(R.y, -1, 1)), k = 1 - exp(-3.2 * dt); a.ball.rotation.y += (yaw - a.ball.rotation.y) * k; a.ball.rotation.x += (pit - a.ball.rotation.x) * k; const x = (t + i * 0.13) % 6.7, zu = max(s.schlaf ?? 0, x < 0.34 ? sin(x / 0.34 * PI) : 0); a.lid.rotation.x = lerp(-0.45 + 0.1 * sin(t * 0.4 + i), 0.75, zu); a.unten.rotation.x = lerp(0.7, 0.35, zu); });
    // Herz, Lunge, Hirn, Zäpfchen
    const p = puls(t, s.puls ?? 1); this.p = p; if (T.herz.visible) { T.herz.scale.set(10 * (1 - 0.075 * p), 10 * (1 + 0.035 * p), 10 * (1 - 0.075 * p)); T.herz.rotation.set(0.05 * sin(t * 0.6) + 0.05 * p, 0.12 * p, 0.04 * sin(t * 0.47)); }
    const zug = s.zug = this._zug(t); if (T.lunge.visible) T.lunge.scale.set(10 * (1 + 0.07 * zug), 10 * (1 + 0.05 * zug), 10 * (1 + 0.08 * zug)); if (T.hirn.visible) { const q = 0.012 * sin(t * 1.1) + 0.014 * p; T.hirn.scale.set(10 * (1 + q), 10 * (1 - q), 10 * (1 + q)); } if (T.zapfen.visible) T.zapfen.rotation.set(0.1 * sin(t * 1.4), 0, (s.atem > 0 ? -0.2 : 0.22) * abs(this.wind) + 0.12 * sin(t * 1.05));
    // Hände
    const f = T.finger.bones, z = this.ruck; for (let i = 0; i < 5; i++) { const w = 0.06 * sin(t * 0.7 - i * 0.6) + 0.2 * max(0, sin(t * 0.23 + i * 1.9)) ** 12 + z * 0.5; f[`f${i}a`].rotation.set(0, 0, i ? w : w * 0.5); f[`f${i}b`].rotation.set(0, 0, w * 1.5); f[`f${i}c`].rotation.set(0, 0, w * 1.2); }
    const a = s.arm; if (a) armStell(T.arm, a.w, a.r, a.k ?? (() => 0.5), a.dreh ?? 0); else { C.copy(RUHE); C.y += 0.9 * sin(t * 0.33); C.x += 0.8 * sin(t * 0.21); R.set(0.08 + 0.06 * sin(t * 0.4), -1, 0.3).normalize(); const klopf = max(0, sin(t * 0.19)) ** 8; armStell(T.arm, C, R, i => 0.42 + 0.06 * sin(t * 0.8 - i * 0.6) + klopf * 0.35 * max(0, sin(t * 5 - i * 0.9))); }
    T.arm.o.visible = T.arm.u.visible = T.arm.h.group.visible;
    this._magen(dt, t, s); this._lager(dt, t, s); this._klein(dt, t, s); this._licht();
  }
  /** Atemzug: Füllung der Lunge −1…1 und Wind im Schlund (Tempo) */
  _zug(t) { const x = t * 0.9; this.wind = cos(x); return sin(x); }
  /** Feinheit des Leibs nach Abstand zur Oberfläche: nah fein, sonst einfach. Mit Spielraum, damit nichts hin und her springt */
  _fein(riese) { for (const l of this.T.leib) { if (!l.grob) continue; const d = l.box.distanceToPoint(this.auge), g = l.o.name === 'riese_kopf' ? 11 : 9, f = !riese && d < (l.fein.visible ? g + 2 : g); l.fein.visible = f; l.grob.visible = !f; } }
  /** Teile, die der Renderer nicht selbst aussortiert (Gelenkfiguren, Scharen): [Ding, Mitte, Halbmesser]. Hinter dem Rücken werden sie nicht gezeichnet */
  _blick() { const T = this.T, L = this.LB ??= [[T.finger.group, v3(17, 3, 62), 14], [T.arm.h.group, T.arm.h.group.position, 26], [T.floss.group, v3(6, 5, -4), 21], [T.leute[0].m.group, v3(31, 2, 45), 14]].map(([o, p, r]) => ({ o, p, r, soll: true })); for (const q of L) { const d = C.copy(q.p).sub(this.auge), l = d.length(); q.o.visible = q.soll && (l < q.r * 1.2 || Math.acos(clamp(d.dot(this.blick) / l, -1, 1)) - Math.asin(q.r / l) < 1.25); } }
  _sicht(riese) {
    this._fein(riese);
    const T = this.T, a = this.auge, n = (p, r) => riese || this._nah(p, r), kopf = a.x < -48, innen = imMagen(a.x, a.z) && a.y < 14 || a.x > 27 && a.x < 62 && a.y < 13 && abs(a.z) < 24 && a.y > 2.2; T.herz.visible = !kopf && (riese || a.x < 26) && n(HERZ, 78); T.lunge.visible = !kopf && n(T.lunge.position, 45); T.hirn.visible = !riese && kopf && a.y > 17 && n(T.hirn.position, 26); T.zapfen.visible = !riese && n(T.zapfen.position, 34);
    // Das Bein ragt offen ins Becken, von innen sähe man nur seine schwarze Umrisshülle
    T.leib.find(l => l.o.name === 'riese_bein').o.visible = riese || !(innen && a.x > 27);
    for (const o of T.augen) o.o.visible = !innen && a.x > -66; if (!riese && this._nah(T.augen[1].o.position, 70) === false) T.augen[1].o.visible = false; for (const o of T.augen) o.unten.visible = this._nah(o.o.position, 60); T.kiefer.visible = !(innen && a.x > 27); this._blick(); this.LB[0].soll = !kopf && !innen; this.LB[1].soll = !innen; T.zettel.visible = n(T.zettel.position, 80) && !innen; T.skalpell.visible = n(T.skalpell.position, 85) || !!this.K.schau.skalpell; T.ausleger.visible = T.brocken.visible = !innen && n(KRAN, 75); T.pegel.visible = !innen; const mag = riese || hypot(a.x - 5.5, a.z + 2) < 48 && a.y > 2; T.saeure.g.visible = this.LB[2].soll = mag; T.blasen.group.visible = mag; T.maden.group.visible = this.K.schau.madenlos || a.x > 26 && a.y > 2; T.fliegen.group.visible = n(C.set(37, 6, 27), 34); const lt = !innen && !kopf && (riese || a.z > 12 || a.z < -22); this.LB[3].soll = lt; T.leute[1].m.group.visible = lt;
  }
  _magen(dt, t, s) {
    const T = this.T, B = this.K.bahn, y = s.saeure + 0.05 * sin(t * 0.7); T.saeure.stell(y); T.pegel.scale.y = max(0.05, 1.1 + 4.8 * (s.stufe - 0.15) + 0.16 * sin(t * 1.3)); T.pegel.position.y = 0.9 + T.pegel.scale.y / 2; if (!T.floss.group.visible) return; const w = B.weg('floss');
    for (let i = 0; i < 7; i++) { const f = B.felder[w.felder[i]], hoch = i === 3 ? 0 : 1; E.set(0.03 * hoch * sin(t * 0.9 + i * 1.7) + (1 - s.floss) * 0.12 * sin(i * 2.3), atan2(f.dir.x, f.dir.z), 0.035 * hoch * sin(t * 0.75 + i * 2.1) + (1 - s.floss) * 0.1 * cos(i * 3.1), 'YXZ'); M.compose(C.copy(f.pos).setY(f.pos.y - 0.2 + 0.05 * hoch * sin(t * 0.8 + i)), Q.setFromEuler(E), S.setScalar(1)); T.floss.set(i, M); }
    for (let i = 0; i < 14; i++) { const p = 2.6 + (i * 0.37 % 1) * 2.4, k = ((t + i * 1.31) % p) / p, n = floor((t + i * 1.31) / p), a = (n * 2.4 + i * 1.7) % 6.283, r = 4 + 12 * ((n * 0.618 + i * 0.27) % 1), g = k < 0.86 ? ease.both(k / 0.86) : 1 + (k - 0.86) * 2; C.set(5.5 + cos(a) * r, y - 0.3 + 0.55 * g, -2 + sin(a) * r * 0.94); T.blasen.set(i, C, 0, k > 0.95 || C.z < -12 ? 0.0001 : (0.3 + 0.5 * (i % 3) / 2) * g); }
  }
  _lager(dt, t, s) {
    const T = this.T; if (T.ausleger.visible) { const a = 0.9 * sin(t * 0.11) + 0.4; T.ausleger.rotation.y = a; const e = 9.6, l = 2.4 + 1.1 * sin(t * 0.17), sw = 0.09 * sin(t * 1.15) + 0.06 * cos(t * 0.11 + 1.2); C.set(KRAN.x + cos(a) * e, 11.4 - max(0, l), KRAN.z - sin(a) * e); T.brocken.position.copy(C); T.brocken.rotation.set(sw * sin(a), t * 0.13, sw * cos(a)); }
    if (T.zettel.visible) T.zettel.rotation.set(0.12 * sin(t * 0.9), 0.5 + 0.5 * sin(t * 0.37), 0.16 * sin(t * 0.72 + 1)); const sk = s.skalpell; if (sk) { T.skalpell.position.copy(sk.p); T.skalpell.rotation.set(...sk.r); } else { T.skalpell.position.set(43, 10.4, 21.5); T.skalpell.rotation.set(-0.42 + 0.012 * sin(t * 1.4), 0.3, -0.3 + 0.012 * sin(t * 1.1)); }
    for (const L of T.leute) if (L.m.group.visible) L.L.forEach((p, i) => { const w = t * (L.id === 'riese_dieb' ? 2.1 : 2.8) + i * 1.9, pause = sin(t * 0.31 + i * 2.2) > 0.45 ? 0.15 : 1; E.set(L.id === 'riese_dieb' ? -0.7 + pause * 0.75 * max(-0.4, sin(w)) : 0.35 + 0.05 * sin(t + i), p.ry, 0, 'YXZ'); C.copy(p.p); if (L.id !== 'riese_dieb') C.add(A.set(sin(p.ry), 0, cos(p.ry)).multiplyScalar(0.14 * pause * sin(w))); M.compose(C, Q.setFromEuler(E), S.setScalar(L.s)); L.m.set(i, M); });
    T.pumpen.forEach((p, i) => { p.dreh += dt * (0.12 + (s.pumpt === p.f ? 5 : 0)); T.raeder.set(i, p.p, p.dreh, 1.1); });
  }
  _klein(dt, t, s) {
    const T = this.T, B = this.K.bahn, a = this.auge; if (T.maden.group.visible && !s.madenlos) { const w = B.weg('darm'); for (let i = 0; i < 9; i++) { const o = B.ort(w, 8 + ((i * 7.3 + t * 0.22 * (1 + 0.3 * (i % 3))) % 58), (i % 2 ? 1 : -1) * (2.55 + 0.3 * sin(t * 0.5 + i))), k = 1 + 0.16 * sin(t * 3.1 + i * 2); E.set(-Math.asin(clamp(o.dir.y, -1, 1)), atan2(o.dir.x, o.dir.z) + 0.25 * sin(t * 1.5 + i), 0, 'YXZ'); M.compose(C.copy(o.pos).setY(o.pos.y + 0.05), Q.setFromEuler(E), S.set(0.95, 1 / k, k)); T.maden.set(i, M); } }
    if (T.fliegen.group.visible) for (let i = 0; i < 14; i++) { const q = t * (1.1 + 0.13 * i) + i * 2.1, o = i % 2 ? KRAN : A.set(35, 6, 24); C.set(o.x + 2.6 * sin(q) + sin(q * 2.7), (i % 2 ? 6.5 : 5.5) + 1.3 * sin(q * 1.7 + i), o.z + 2.4 * cos(q * 0.9) + 0.8 * sin(q * 3.1)); T.fliegen.set(i, C, -q, 1); }
    // Dampf aus der Nase beim Ausatmen, von weitem zu sehen. Tropfen in den Gängen, Atemstaub im Schlund
    const aus = -this.wind; if ((this.schweif -= dt) < 0) { this.schweif = 0.09; if (aus > 0.35 && !(a.x < -50 && a.y > 12) && this._nah(C.set(-48, 22, 1), 120)) for (const z of [3.8, -2.8]) fx.smoke(C.set(-47.6, 20.8, z), v3(3.4 * aus + rand(-0.4, 0.4), rand(-1.3, -0.4), rand(-0.6, 0.6)), 1.0 + rand(0, 0.5), 2.2, 0.8, 0.26); if (a.x < -14 && a.x > -78 && a.y < 19 && a.y > 7 && a.z < -2) { const d = s.atem > 0 ? 1 : -1, w = B.weg(a.x < -46 ? 'schlund' : 'speise'), k = rand(2, w.L - 2), o = B.ort(w, k, rand(-3, 3)); fx.smoke(o.pos.setY(o.pos.y + rand(0.4, 4.4)), o.dir.clone().multiplyScalar(d * 5), 0.09, 1.5, 0.9, 0.35); } if (a.y > 2 && a.y < 16 && rand() < 0.16) { const p = C.set(a.x + rand(-7, 7), 0, a.z + rand(-7, 7)), q = B.naechst(p.x, p.z, (w, y) => /^(schlund|speise|darm|mund|nase|luft)$/.test(w.id) && abs(y - a.y) < 4); if (q && q.d < 3.4) fx.tropfen(p.setY(q.y + 4.6 + rand(0, 1)), q.y + 0.05); } }
    // Herzschlag und Schlund hört man in der Nähe
    const x = floor(t * (s.puls ?? 1) / SCHLAG); if (x !== this.takt_) { this.takt_ = x; if (this._nah(HERZ, 46)) play('k_riese_herz', { at: HERZ, vol: 0.9, ref: 7 }); } const z = floor(t * 0.9 / PI); if (z !== this.zug_) { this.zug_ = z; if (this._nah(C.set(-58, 14, -10), 60)) play('k_riese_atem', { at: C, vol: 0.55, ref: 9, rate: z % 2 ? 0.92 : 1.05 }); }
    if ((this.magenT = (this.magenT ?? 4) - dt) < 0) { this.magenT = rand(7, 15); if (this._nah(C.set(5, 5, -2), 52)) play('k_riese_magen', { at: C, vol: 0.6, ref: 8, rate: rand(0.8, 1.1) }); }
  }
  /** Die vier nächsten Laternen leuchten wirklich */
  _licht() { if (this.riese) { for (let i = 0; i < 4; i++) lamp(i, null); return; } if (this.zeit < 0.2 && this.L4) return; const L = this.L4 = [...this.T.lampen].sort((a, b) => a.distanceToSquared(this.auge) - b.distanceToSquared(this.auge)); for (let i = 0; i < 4; i++) lamp(i, L[i], 11, 0.75); }
  aus() { for (let i = 0; i < 4; i++) lamp(i, null); }
}
