// Wagen der Spieler: Fahrt über die Felder, Armatur, Würfel und Gegenstände zum Greifen.
// Das Leben darin (Lenkrad, Federung, Schäden, Pendel) steckt in wagen-leben.js, das Rundinstrument in wagen-uhr.js.
import * as THREE from 'three';
import { W, v3, clamp, wrap, lerp, damp, rand } from '../kern/welt.js';
import { make, info, geo, fern, has, skinned } from '../kern/modelle.js';
import { Label } from '../kern/text.js';
import { play } from '../kern/ton.js';
import { fx } from '../kern/effekte.js';
import { rig } from '../kern/rig.js';
import { net } from '../netz/netz.js';
import { Leben } from './wagen-leben.js';
import { Uhr } from './wagen-uhr.js';

const AUTOS = ['auto_ratte', 'auto_metzger', 'auto_doktor', 'auto_karl', 'auto_baer', 'auto_clown', 'auto_graf', 'auto_glubsch'];
const RAD = [[-0.52, 0.36, -0.95], [0.52, 0.36, -0.95], [-0.54, 0.36, 0.72], [0.54, 0.36, 0.72]], SPUR = [-0.72, 0.72, -2.12, 2.12];
/** Doppelsitzer stehen in zwei Spuren. Ist ein Feld voll, stellt sich der Nächste dahinter, wer durchfährt, weicht nach außen aus */
const SPUR2 = 1.15, HINTEN = 4.1, AUSSEN = 3.22;
const M = new THREE.Matrix4(), N = new THREE.Matrix4(), O = v3(), Q = new THREE.Quaternion(), E = new THREE.Euler();
/** Doppelsitzer der Teams. Fehlt das Modell, wird der Wagen des Ersten breiter gezogen */
const DOPPEL = ['doppel_kraehen', 'doppel_ratten', 'doppel_woelfe', 'doppel_spinnen'];
/** Alle Wagen einer Bahn: für die Wahl der feinen Fassung und für freie Plätze auf den Feldern */
const ALLE = new WeakMap();
const weich = k => k * k * (3 - 2 * k), lokal = (n, id) => { const p = info(id).points?.[n]; return p ? v3(...p) : null; };
export class Wagen extends THREE.Group {
  /** nr: Nummer des Wagens (Spur, Räder). leute: Plätze der Insassen, einer oder zwei */
  constructor(bahn, nr, leute, raeder) {
    super(); this.nr = nr; this.leute = leute; this.i = leute[0]; this.bahn = bahn; this.raeder = raeder; this.rotation.order = 'YXZ';
    const paar = leute.length > 1, id = this.art = paar && has(DOPPEL[nr]) ? DOPPEL[nr] : AUTOS[net.slots[this.i].who], eng = paar && id !== DOPPEL[nr]; this.doppelt = paar; this.breit = eng ? 1.5 : 1;
    const sk = this.sk = info(id).bones ? skinned(id) : null; this.koerper = new THREE.Group(); this.koerper.add(sk ? sk.group : make(id)); this.koerper.scale.x = this.breit; this.add(this.koerper);
    // Knochen verlassen die Ruhelage kaum: Eine etwas größere Kugel genügt, um Wagen hinter dem Rücken wegzulassen
    if (sk) { const K = geo(id).boundingSphere.clone(); K.radius *= 1.12; for (const m of [sk.mesh, sk.line]) { m.boundingSphere = K; m.frustumCulled = true; } this.leben = new Leben(sk, id); this.uhr = new Uhr(sk.group, id); }
    this.sitze = leute.map((_, k) => { const g = new THREE.Group(), p = paar ? lokal('sitz' + k, id) : null; g.position.copy(p ?? lokal('sitz', id) ?? lokal('sitz0', id)); if (paar && !p) g.position.x = k ? 0.42 : -0.42; g.userData.ort = g.position.clone(); this.add(g); return g; }); this.sitz = this.sitze[0];
    this.rad = RAD.map((q, k) => info(id).points?.['rad' + k] ?? [q[0] * this.breit, q[1], q[2]]); this.rohr = [lokal('auspuff0', id), lokal('auspuff1', id)];
    this.v = 0; this.roll = 0; this.lenk = 0; this.einschlag = 0; this.puste = rand(0, 1); this.tropf = rand(0, 2); this.vAlt = 0; this.fein = true; this.seit = 0; this.anteil = 1; this.stand = { hp: -1, max: 0, coins: 0, stars: 0 }; this.stufen = leute.map(() => []);
    this.zahl = new Label('', { size: 0.42, bill: true, top: true }); this.zahl.position.set(0, 2.7, -0.3); this.add(this.zahl);
    this.feld = -1; this.reihe = 0; this.quer = paar ? (nr % 2 ? SPUR2 : -SPUR2) : SPUR[nr]; if (!ALLE.has(bahn)) ALLE.set(bahn, []); this.alle = ALLE.get(bahn); this.alle.push(this);
  }
  /** Meine Nummer im Wagen: 0 links, 1 rechts */
  platz(i) { return Math.max(0, this.leute.indexOf(i)); }
  /** Versatz des Sitzes von i zur Wagenmitte */
  seite(i) { return this.leute.length > 1 ? this.sitze[this.platz(i)].userData.ort.x : 0; }
  /** Sitze ich selbst darin? Dann bleibt der Wagen unter mir ruhig */
  get meiner() { return this.leute.includes(net.mySlot()) && !net.auto; }
  /** Leben, Münzen und Sterne auf der Armatur, dazu der sichtbare Schaden. Darf in jedem Bild gerufen werden: Gezeichnet wird nur, wenn sich eine Zahl ändert */
  werte({ hp, coins = 0, stars = 0, max }, voll = max ?? 100) { const n = this.stand; if (!this.uhr || (n.hp === hp && n.max === voll && n.coins === coins && n.stars === stars)) return; n.hp = hp; n.max = voll; n.coins = coins; n.stars = stars; this.uhr.werte(n);
    if (this.uhr.anteil !== this.anteil) this.zustand(this.uhr.anteil); }
  /** Sichtbarer Schaden: anteil des Lebens von 0 bis 1. Verliert der Wagen Leben, geht ein Ruck durch die Federung */
  zustand(anteil) { if (!this.leben) return; const alt = this.anteil; this.anteil = anteil; this.leben.zustand(anteil); if (anteil < alt - 0.001) this.stoss(null, 0.5 + 3 * (alt - anteil)); }
  /** Stoß aus Richtung des Weltpunktes p, ohne p von irgendwo */
  stoss(p, kraft = 1) { if (!this.leben) return; if (p) this.worldToLocal(O.copy(p)); else O.set(rand(-1, 1), 0, rand(-1, 1)); this.leben.stoss(O.x, O.z, Math.min(2, kraft)); }
  /** Höchstens zwei Wagen fein: mit eigenem Wagen nur der eigene, sonst die zwei nächsten. Gewechselt wird mit Spielraum, damit nichts springt */
  static _waehle(L, dt) {
    let ich = null, best = null, jetzt = null; for (const w of L) { w.seit += dt; if (w.meiner) ich = w; else { if (w.fein && w.nah) jetzt = w; if (!best || w.d < best.d) best = w; } }
    if (jetzt && best !== jetzt && (jetzt.d < best.d * 1.3 || jetzt.seit < 1)) best = jetzt; const zwei = ich ? 1 : 2, T = ich ? [] : L.slice().sort((a, b) => a.d * (a.fein ? 0.77 : 1) - b.d * (b.fein ? 0.77 : 1)).slice(0, zwei);
    for (const w of L) { const an = w.d < (w.fein ? 9 : 7.5) && (w === ich || T.includes(w)); w.nah = an; if (an !== w.fein) w.seit = 0; w.fein = an; w._fassung(an); }
  }
  _fassung(an) { if (this.sk) this.sk.fein(an); else { const k = this.koerper.children[0], g = geo(an ? this.art : fern(this.art)); if (k.geometry !== g) k.geometry = k.userData.line.geometry = g; } if (this.uhr?.netz) this.uhr.netz.visible = an; }
  /** Leben am Wagen: Federung und Knochen, Auspuff, Rauch, Blut an der Stoßstange, grobe Fassung in der Ferne */
  leb(dt) {
    const C = W.camera.matrixWorld.elements; this.d = Math.hypot(C[12] - this.position.x, C[13] - this.position.y - 1, C[14] - this.position.z); if (this.alle.at(-1) === this) Wagen._waehle(this.alle, dt); const d = this.d;
    const a = clamp((this.v - this.vAlt) / Math.max(dt, 0.001), -9, 9), ich = this.meiner; this.vAlt = this.v; if (!this.v) this.lenk = 0; if (d > 45) return;
    if (this.leben) { const L = this.leben, e = L.takt(dt, { a, v: this.v, dreh: this.lenk }); if (Math.abs(e - this.einschlag) > 0.002) { this.einschlag = e; this._raeder(); } this._feder(ich ? 0 : L.hub.x, ich ? 0 : clamp(L.nick.x, -0.09, 0.09), ich ? 0 : clamp(L.roll.x, -0.1, 0.1)); L.qualm(dt, this, this.v, ich); }
    if (d > 30) return; if ((this.puste -= dt) < 0) { const an = this.v > 0.3; this.puste = an ? 0.09 : rand(0.5, 1.1);
      fx.smoke(this.localToWorld(O.copy(this.rohr[Math.random() < 0.5 ? 0 : 1])), v3(0, 0.28, an ? 0.2 : 0.35).applyAxisAngle(THREE.Object3D.DEFAULT_UP, this.rotation.y), an ? 0.08 : 0.045, an ? 1 : 1.5, 0.3, an ? 0.5 : 0.35); }
    if (d < 14 && (this.tropf -= dt) < 0) { this.tropf = rand(0.7, 2.6); fx.tropfen(this.localToWorld(v3(rand(-0.33, 0.33), 0.24, -1.52)), this.position.y + 0.01); }
  }
  /** Aufbau federn lassen. Wer darin sitzt, geht mit */
  _feder(y, nick, roll) { const k = this.koerper; if (k.position.y === y && k.rotation.x === nick && k.rotation.z === roll) return; k.position.y = y; k.rotation.set(nick, 0, roll); Q.setFromEuler(E.set(nick, 0, roll));
    for (const s of this.sitze) { s.position.copy(s.userData.ort).applyQuaternion(Q); s.position.y += y; s.quaternion.copy(Q); } }
  /** Freier Platz auf einem Feld. Gleiche Reihenfolge der Züge, gleiches Ergebnis auf allen Geräten */
  _platz(feld) {
    if (!this.doppelt) return { q: SPUR[this.nr], r: 0 }; const s = this.nr % 2 ? 1 : -1, f = this.bahn.felder[feld], hier = this.alle.filter(w => w !== this && w.feld === feld), frei = (q, r) => !hier.some(w => Math.sign(w.quer) === q && w.reihe === r),
      vorige = this.alle.filter(w => w !== this && w.feld >= 0 && w.feld !== feld && this.bahn.felder[w.feld].weg === f.weg && Math.abs(f.s - this.bahn.felder[w.feld].s - 5.6) < 1.5);
    for (const q of [s, -s]) if (frei(q, 0)) return { q: q * SPUR2, r: 0 }; const S = [s, -s].filter(q => frei(q, 1)); const q = S.find(q => !vorige.some(w => Math.sign(w.quer) === q)) ?? S[0] ?? s; return { q: q * SPUR2, r: 1 };
  }
  /** Spur für die Durchfahrt: die eigene Seite, sonst die andere, sonst außen vorbei */
  _durch(feld) { if (!this.doppelt) return this.quer; const hier = this.alle.filter(w => w !== this && w.feld === feld), s = Math.sign(this.quer) || 1; for (const q of [s, -s]) if (!hier.some(w => Math.sign(w.quer) === q)) return q * SPUR2; return s * AUSSEN; }
  /** Querversatz passend zur Breite des Weges */
  _q(weg, q) { return q * Math.min(1, this.bahn.wege[weg].breite / 6.2); }
  _s(feld, r) { const f = this.bahn.felder[feld]; return r ? Math.max(0.1, f.s - HINTEN) : f.s; }
  /** Auf ein Feld stellen */
  stell(feld) { if (feld !== this.feld) { const p = this._platz(feld); this.feld = feld; this.quer = p.q; this.reihe = p.r; } const f = this.bahn.felder[feld], o = this.bahn.ort(f.weg, this._s(feld, this.reihe), this._q(f.weg, this.quer)); this.setz(o.pos, o.dir); }
  setz(p, d) { const l = Math.hypot(d.x, d.z) || 1; this.position.set(p.x, p.y + 0.06, p.z); this.rotation.y = Math.atan2(-d.x, -d.z); this.rotation.x = Math.atan2(d.y, l); this.updateMatrixWorld(true); this._raeder(); }
  _raeder() { this.rad.forEach((r, k) => { M.makeRotationFromEuler(E.set(-this.roll, k < 2 ? this.einschlag : 0, 0, 'YXZ')); M.setPosition(...r); this.raeder.set(this.nr * 4 + k, N.multiplyMatrices(this.matrixWorld, M)); }); E.order = 'XYZ'; }
  /** Weg von Feld a nach b: Länge und Ort bei k = 0…1. q0, q1: Spur am Anfang und Ende, r0, r1: Reihe auf dem Feld */
  strecke(a, b, q0 = this.quer, q1 = q0, r0 = this.reihe, r1 = 0) {
    const B = this.bahn, fa = B.felder[a], fb = B.felder[b], sa = this._s(a, r0), sb = this._s(b, r1), Q0 = this._q(fa.weg, q0), Q1 = this._q(fb.weg, q1);
    if (fa.weg === fb.weg) { const len = Math.max(0.5, sb - sa), dq = Q1 - Q0; return { len, at: k => { const o = B.ort(fa.weg, lerp(sa, sb, k), Q0 + dq * weich(k));
      if (dq) { const l = Math.hypot(o.dir.x, o.dir.z) || 1, m = 6 * k * (1 - k) * dq / len, x = o.dir.x, z = o.dir.z; o.dir.x += -z * m / l; o.dir.z += x * m / l; } return o; } }; }
    const w = B.wege[fa.weg], oa = B.ort(fa.weg, sa, Q0), ob = B.ort(fb.weg, sb, Q1), A = oa.pos, C = ob.pos, n = B.kn[w.nach].p, m = oa.dir.clone().add(ob.dir).normalize(), q = (Q0 + Q1) / 2, K = v3(n.x - m.z * q * 0.8, n.y, n.z + m.x * q * 0.8);
    const P = k => v3().addScaledVector(A, (1 - k) ** 2).addScaledVector(K, 2 * k * (1 - k)).addScaledVector(C, k * k), D = k => v3().addScaledVector(v3().subVectors(K, A), 1 - k).addScaledVector(v3().subVectors(C, K), k); let len = 0; for (let i = 0; i < 12; i++) len += P(i / 12).distanceTo(P((i + 1) / 12));
      return { len, at: k => ({ pos: P(k), dir: D(k) }) };
  }
  /** Zum Nachbarfeld fahren. halt: am Ende anhalten */
  async fahr(scope, a, b, halt) {
    const q0 = this.quer, r0 = this.reihe, z = halt ? this._platz(b) : { q: this._durch(b), r: 0 }, s = this.strecke(a, b, q0, z.q, r0, z.r); this.feld = halt ? b : -1; this.quer = z.q; this.reihe = z.r; let x = 0; if (!this.brumm) this.brumm = play('motor', { at: this.position, loop: true, vol: 0.5, rate: 0.7, ref: 3 });
      const fremd = !this.leute.includes(net.mySlot());
    await scope.until(() => {
      const dt = W.dt, rest = s.len - x; this.v = Math.min(8.6, this.v + 7.5 * dt, halt ? Math.sqrt(2 * 7 * Math.max(0, rest)) + 0.35 : 99); const d = this.v * dt; x = Math.min(s.len, x + d); this.roll += d / 0.36; const o = s.at(x / s.len), alt = this.rotation.y; this.setz(o.pos, o.dir);
        this.lenk = damp(this.lenk, wrap(this.rotation.y - alt) / Math.max(dt, 0.001), 14, dt);
      if (!fremd && rig.riding) rig.drive = Math.max(rig.drive, this.v * 0.55); this.brumm.move(this.position); this.brumm.rate(0.7 + this.v * 0.08); return x >= s.len - 0.001;
    }); if (halt) this.steh();
  }
  steh() { this.v = 0; this.brumm?.stop(); this.brumm = null; }
  mitte(y = 1.1) { return this.localToWorld(v3(0, y, 0.1)); }
  /** Ausliegende Gegenstände eines Insassen auf der Ablage zeigen */
  zeig(i, items) {
    const k = this.platz(i), x0 = this.seite(i); for (const m of this.stufen[k]) m.removeFromParent();
    this.stufen[k] = items.map((id, n) => { const g = new THREE.Group(), s = 0.15 / Math.max(...info(id).span), m = make(fern(id), { line: true }); m.scale.setScalar(s); m.position.set(...info(id).lo).add(O.set(...info(id).span).multiplyScalar(0.5)).multiplyScalar(-s); g.add(m); g.rotation.set(0.25, Math.PI / 2 - 0.35, 0);
      g.position.set(x0 + (this.leute.length > 1 ? -0.27 : -0.50) + n * 0.155, 1.0, -0.42); this.add(g); return g; });
  }
}
