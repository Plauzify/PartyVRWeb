// Gemeinsame Dinge: Bälle, Kisten, Bomben, die mehrere anfassen. Genau ein Gerät rechnet jedes Ding (sein Besitzer), die anderen gleiten hinterher.
// Wer es greift, schlägt oder tritt, wird Besitzer. Ohne Besitzer rechnet der Gastgeber.
import { THREE, W, v3, clamp, rig, net, leute } from './spiel.js';

const G = 9.8, Q1 = new THREE.Quaternion(), P1 = v3(), P2 = v3(), rund = x => +x.toFixed(3);
export class Koerper {
  /** o: r Radius, g Schwerkraft (0 = schwebt), prall 0…1, reib Rollreibung je Sekunde, luft Luftwiderstand, roll (dreht sich beim Rollen),
   *  boden Höhe oder Funktion (x, z) → Höhe, grenze(p, v, k) eigene Wände (p und v ändern), takt Meldungen je Sekunde, beiBoden(k), beiWand */
  constructor(spiel, name, mesh, o = {}) {
    Object.assign(this, { S: spiel, name, mesh, r: 0.15, g: G, prall: 0.55, reib: 0.8, luft: 0.05, roll: true, boden: 0, takt: 14, p: v3(), v: v3(), q: new THREE.Quaternion(), dreh: v3(), wer: -1, hand: null, frei: true, letzter: -1, an: true, warte: 0 }, o);
    this.zp = v3(); this.zv = v3(); if (mesh && !mesh.parent) spiel.root.add(mesh);
    spiel.on('kn' + name, d => { this.wer = d.w; this.letzter = d.w < 0 ? this.letzter : d.w; this.hand = d.h ? [d.w, d.h] : null; if (!this.mein) this._ziel(d, true); });
    spiel.on('kp' + name, d => { if (d.w === this.wer && !this.mein) this._ziel(d); }); spiel.scope.tick(dt => this.tick(dt)); (spiel.koerper ??= []).push(this);
  }
  /** Rechnet dieses Gerät das Ding? */
  get mein() { return this.wer < 0 ? net.isHost : net.runs(this.wer); }
  _ziel(d, hart = false) { this.zp.set(...d.p); this.zv.set(...d.v); this.v.copy(this.zv); if (hart && this.p.distanceTo(this.zp) > 1.5) this.p.copy(this.zp); }
  _daten(x = {}) { return { w: this.wer, p: this.p.toArray().map(rund), v: this.v.toArray().map(rund), ...x }; }
  /** Neu hinlegen. Auf allen Geräten gleich aufrufen (zum Beispiel in neu()), dann braucht es keine Nachricht. */
  lege(p, v = null) { this.p.copy(p); this.v.set(0, 0, 0); if (v) this.v.copy(v); this.zp.copy(this.p); this.zv.copy(this.v); this.wer = -1; this.hand = null; this.letzter = -1; this.an = true; this._zeig(); }
  /** Von einem Gerät aus neu hinlegen: gilt für alle */
  setze(p, v = v3()) { this.wer = -1; this.hand = null; this.p.copy(p); this.v.copy(v); this.S.send('kn' + this.name, this._daten()); this._ziel(this._daten(), true); }
  /** Platz i übernimmt das Ding */
  nimm(i) { if (this.wer === i && !this.hand) return; this.wer = i; this.letzter = i; this.hand = null; this.S.send('kn' + this.name, this._daten()); }
  /** Stoß durch Platz i: neues Tempo v */
  stoss(i, v) { this.wer = i; this.letzter = i; this.hand = null; this.v.copy(v); this.S.send('kn' + this.name, this._daten()); }
  /** In die Hand von Platz i nehmen ('L' oder 'R'). Alle sehen es dort. */
  halt(i, side) { this.wer = i; this.letzter = i; this.hand = [i, side]; this.S.send('kn' + this.name, this._daten({ h: side })); }
  /** Loslassen und werfen */
  wirf(v) { const i = this.wer; this.hand = null; this.v.copy(v); this.S.send('kn' + this.name, this._daten()); this.letzter = i; }
  /** Schlägt oder tritt eine Hand (oder ein Werkzeug) des Platzes i das Ding? punkt: Ort, tempo: Geschwindigkeit, r: Reichweite. Liefert true beim Treffer. */
  schlag(i, punkt, tempo, r = 0.09, kraft = 1.25, hub = 0) { if (!this.an || this.hand || (this.kalt ?? 0) > W.t) return false; P1.copy(this.p).sub(punkt); const l = P1.length(); if (l > this.r + r) return false; P1.divideScalar(l || 1); const s = tempo.dot(P1), rel = s - this.v.dot(P1); if (rel < 0.4) return false; this.kalt = W.t + 0.12; const v = this.v.clone().addScaledVector(P1, rel * kraft).addScaledVector(tempo, 0.35); v.y += hub; if (v.length() > (this.max ?? 14)) v.setLength(this.max ?? 14); this.p.addScaledVector(P1, this.r + r - l); this.stoss(i, v); return true; }
  tick(dt) {
    if (!this.an) { if (this.mesh) this.mesh.visible = false; return; } if (this.mesh) this.mesh.visible = true;
    if (this.hand) { const [i, s] = this.hand; if (i === net.mySlot() && !net.auto) { this.p.copy(rig[s].palm); this.q.copy(rig[s].quat); this.v.copy(rig[s].vel); } else leute.handAt(i, s, this.p); this._zeig(); return; }
    if (this.mein) { if (this.S.running || !this.nurSpiel) this._rechne(dt, this.p, this.v); if ((this.warte -= dt) <= 0) { this.warte = 1 / this.takt; if (this.v.lengthSq() > 1e-4 || !this.still) { this.S.send('kp' + this.name, this._daten()); this.still = this.v.lengthSq() <= 1e-4; } } }
    else { this._rechne(dt, this.zp, this.zv, true); this._rechne(dt, this.p, this.v, true); this.p.lerp(this.zp, 1 - Math.exp(-11 * dt)); this.v.lerp(this.zv, 1 - Math.exp(-11 * dt)); }
    this._zeig(dt);
  }
  _rechne(dt, p, v, stumm = false) {
    if (!this.frei) return; const n = Math.max(1, Math.ceil(v.length() * dt / Math.max(0.06, this.r))), h = dt / n; for (let k = 0; k < n; k++) {
      v.y -= this.g * h; v.multiplyScalar(Math.exp(-this.luft * h)); p.addScaledVector(v, h); const b = (typeof this.boden === 'function' ? this.boden(p.x, p.z) : this.boden) + this.r;
      if (p.y < b && this.g) { p.y = b; if (v.y < 0) { const s = -v.y; v.y = s > 0.7 ? s * this.prall : 0; if (!stumm && s > 0.7) this.beiBoden?.(this, s); } const f = Math.exp(-this.reib * h); v.x *= f; v.z *= f; if (Math.hypot(v.x, v.z) < 0.03) v.x = v.z = 0; }
      this.grenze?.(p, v, this, stumm);
    }
  }
  _zeig(dt = 0) { const m = this.mesh; if (!m) return; if (this.roll && dt && !this.hand) { const s = Math.hypot(this.v.x, this.v.z); if (s > 0.02) this.q.premultiply(Q1.setFromAxisAngle(P2.set(this.v.z / s, 0, -this.v.x / s), s * dt / this.r)); } m.position.copy(this.p); m.quaternion.copy(this.q); }
  /** Rechteckige Bande: x von a bis b, z von c bis d. loch(p) → true lässt durch (Tor) */
  static bande(a, b, c, d, prall = 0.7, loch = null, beiWand = null) { return (p, v, k, stumm) => { if (loch?.(p)) return; let s = 0; if (p.x < a + k.r) { p.x = a + k.r; s = Math.abs(v.x); v.x = Math.abs(v.x) * prall; } else if (p.x > b - k.r) { p.x = b - k.r; s = Math.abs(v.x); v.x = -Math.abs(v.x) * prall; } if (p.z < c + k.r) { p.z = c + k.r; s = Math.abs(v.z); v.z = Math.abs(v.z) * prall; } else if (p.z > d - k.r) { p.z = d - k.r; s = Math.abs(v.z); v.z = -Math.abs(v.z) * prall; } if (s > 0.6 && !stumm) beiWand?.(k, s); }; }
}
/** Zwei tragen etwas: Mitte und Richtung zwischen den Händen zweier Plätze, dazu Schieflage und Spannung. Rechnet jedes Gerät selbst aus den Haltungen. */
export function zuZweit(a, sa, b, sb, out = {}) { const p = leute.handAt(a, sa), q = leute.handAt(b, sb), d = q.clone().sub(p); out.mitte = p.clone().add(q).multiplyScalar(0.5); out.richtung = d; out.abstand = d.length(); out.neigung = Math.atan2(d.y, Math.hypot(d.x, d.z)); out.yaw = Math.atan2(-d.x, -d.z); return out; }
void clamp;
