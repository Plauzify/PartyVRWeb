// Leben in den Wagen: Knochen der Modelle aus tools/dinge/autos.mjs und doppel.mjs bewegen. Alles weich und mit Gewicht, nichts wippt von allein.
// Lenkrad, Zeiger, Kühlerfigur, Pendel, Federung, Schäden in drei Stufen, Rauch und Feuer. Kostet keinen eigenen Zeichenaufruf.
import * as THREE from 'three';
import { v3, clamp, damp, rand } from '../kern/welt.js';
import { info } from '../kern/modelle.js';
import { fx } from '../kern/effekte.js';
import { winkel } from './wagen-uhr.js';

const Q = new THREE.Quaternion(), P = v3(), V = v3();
/** Gedämpfte Feder: zieht x nach ziel. k Härte, c Dämpfung */
class Feder {
  constructor(k, c) { this.k = k; this.c = c; this.x = 0; this.v = 0; }
  takt(dt, ziel = 0, kraft = 0) { for (let r = Math.min(dt, 0.1); r > 0; r -= 0.012) { const h = Math.min(r, 0.012); this.v += ((ziel - this.x) * this.k - this.v * this.c + kraft) * h; this.x += this.v * h; } return this.x; }
}
export class Leben {
  /** sk: Ergebnis von skinned(), id: Modellname */
  constructor(sk, id) {
    this.sk = sk; this.stufe = 0; this.punkte = info(id).points ?? {}; const B = this.B = sk.bones; this.achse = {}; for (const n in B) if (/^(lenkrad|zeiger|schluessel)/.test(n)) this.achse[n] = B[n].userData.end.clone().sub(B[n].userData.rest).normalize();
    this.lenk = 0; this.t = rand(0, 60); this.blick = [0, 0, rand(1, 4)]; this.dreh = 0; this.rauch = 0; this.glut = 0; this.hart = 1;
    this.nick = new Feder(70, 5.2); this.roll = new Feder(60, 5); this.hub = new Feder(95, 6.5); this.zeiger = new Feder(26, 7.5); this.zeiger.x = winkel(1); this.kopf = new Feder(60, 7); this.haube = new Feder(120, 9); this.stange = new Feder(70, 4.5); this.licht = new Feder(80, 4.5);
    /** Pendel: hängt das Ende unter dem Knochen, schwingt es frei, steht es darüber, federt es wie ein Stiel */
    this.pendel = Object.keys(B).filter(n => /^pendel/.test(n)).map(n => { const b = B[n], d = b.userData.end.clone().sub(b.userData.rest), steht = d.y > 0, l = Math.max(0.12, d.length());
      return { b, s: steht ? -1 : 1, x: new Feder(steht ? 55 : 9.8 / l, steht ? 4.5 : 1.3), z: new Feder(steht ? 55 : 9.8 / l, steht ? 4.5 : 1.3), l: steht ? 2.4 : l, m: steht ? 0.22 : 0.9 }; });
    /** Schadensteile: Weg aus dem Blech heraus */
    this.teile = [60, 30, 15].map(s => Object.keys(B).filter(n => n.startsWith(`d${s}_`)).map(n => ({ b: B[n], a: B[n].position.clone(), w: B[n].userData.end.clone().sub(B[n].userData.rest) }))); this.offen = [0, 0, 0];
  }
  /** Anteil des Lebens, 0 bis 1. Unter 60, 30 und 15 Prozent wird der Wagen sichtbar schlechter */
  zustand(k) { this.stufe = k < 0.15 ? 3 : k < 0.3 ? 2 : k < 0.6 ? 1 : 0; this.zeigerZiel = winkel(clamp(k)); }
  /** Stoß: lokal (x, z) ist die Richtung, aus der er kommt */
  stoss(x, z, kraft = 1) { const l = Math.hypot(x, z) || 1; this.roll.v += x / l * 0.75 * kraft; this.nick.v -= z / l * 0.55 * kraft; this.hub.v -= 0.34 * kraft; this.kopf.v += 5 * kraft; this.haube.v += 1.1 * kraft; this.stange.v += 1.6 * kraft; this.licht.v += 2 * kraft;
    for (const p of this.pendel) { p.x.v -= x / l * 2.4 * kraft; p.z.v -= z / l * 2.4 * kraft; } }
  /** a: Beschleunigung nach vorn, v: Tempo, dreh: Drehung in rad/s, ruhig: Der eigene Wagen federt nicht. Ergebnis: Einschlag der Vorderräder */
  takt(dt, { a = 0, v = 0, dreh = 0, lenk = null } = {}) {
    const B = this.B; this.t += dt; this.lenk = damp(this.lenk, lenk ?? clamp(Math.atan(1.67 * dreh / Math.max(v, 1.2)), -0.5, 0.5), 7, dt); const quer = clamp(v * dreh, -8, 8);
    if (B.lenkrad) B.lenkrad.quaternion.setFromAxisAngle(this.achse.lenkrad, this.lenk * 3.4);
    const w = this.zeiger.takt(dt, this.zeigerZiel ?? winkel(1)); for (const n of ['zeiger0', 'zeiger1']) if (B[n]) B[n].quaternion.setFromAxisAngle(this.achse[n], -w);
    if (B.schluessel) { this.dreh += (0.35 + v * 0.7) * dt; B.schluessel.quaternion.setFromAxisAngle(this.achse.schluessel, this.dreh); }
    // Federung: beim Bremsen taucht die Nase ein und kommt weich zurück
    this.nick.takt(dt, 0, clamp(a, -9, 9) * 0.32); this.roll.takt(dt, 0, quer * 0.36); this.hub.takt(dt);
    // Die Kühlerfigur schaut sich um und stemmt sich gegen die Fahrt
    if ((this.blick[2] -= dt) < 0) this.blick = [rand(-0.9, 0.9), rand(-0.22, 0.3), rand(1.6, 5)]; const f = this.kopf.takt(dt, 0, clamp(a, -9, 9) * 0.9);
    if (B.figur) { B.figur.rotation.x = clamp(f * 0.55, -0.4, 0.4); B.figur.rotation.z = Math.sin(this.t * 0.9) * 0.035 + clamp(quer * 0.02, -0.15, 0.15); } if (B.kopf) { B.kopf.rotation.y = damp(B.kopf.rotation.y, this.blick[0], 3.2, dt); B.kopf.rotation.x = damp(B.kopf.rotation.x, this.blick[1], 3.2, dt) + 0;
      B.kopf.rotation.z = Math.sin(this.t * 0.7 + 1) * 0.06; }
    for (const p of this.pendel) { const x = clamp(p.x.takt(dt, 0, quer * p.m / p.l), -0.9, 0.9), z = clamp(p.z.takt(dt, 0, a * p.m / p.l), -0.9, 0.9); p.b.rotation.z = x * p.s; p.b.rotation.x = -z * p.s; }
    const S = this.stufe; for (let i = 0; i < 3; i++) { const ziel = S > i ? 1 : 0, o = this.offen[i]; if (o === ziel) continue; const n = this.offen[i] = Math.abs(o - ziel) < 0.004 ? ziel : damp(o, ziel, 11, dt); for (const t of this.teile[i]) t.b.position.copy(t.a).addScaledVector(t.w, n); }
    const h = this.haube.takt(dt, [0, 0, 0.055, 0.1][S], S > 1 ? a * 0.12 : 0); if (B.haube) B.haube.rotation.set(Math.max(0, h), 0, Math.max(0, h) * 0.45); const s = this.stange.takt(dt, [0, 0, 0.15, 0.2][S], S > 1 ? quer * 0.5 : 0); if (B.stoss) B.stoss.rotation.set(0, S > 1 ? -s * 0.4 : 0, -clamp(s, -0.05, 0.3));
    const l = this.licht.takt(dt, [0, 0.08, 0.5, 0.75][S], S > 1 ? a * 0.6 : 0); if (B.licht1) B.licht1.rotation.set(clamp(l, 0, 1.1) * 0.9, 0, -clamp(l, 0, 1.1) * 0.5); if (B.licht0) B.licht0.rotation.x = damp(B.licht0.rotation.x, S > 2 ? -0.28 : 0, 5, dt);
      if (B.kot1) B.kot1.rotation.set(damp(B.kot1.rotation.x, S > 2 ? 0.3 : 0, 6, dt), damp(B.kot1.rotation.y, S > 2 ? -0.24 : 0, 6, dt), 0);
    return this.lenk;
  }
  /** Rauch aus der Haube, zuletzt brennt eine Ecke. ich: Dem Fahrer zieht der Rauch zur Seite weg, die Straße bleibt frei */
  qualm(dt, wagen, v, ich) {
    const S = this.stufe; if (!S || !this.punkte.rauch) return; const vor = V.set(0, 0, -v).applyQuaternion(wagen.getWorldQuaternion(Q));
    if ((this.rauch -= dt) < 0) { this.rauch = [0, 0.5, 0.2, 0.13][S] * (ich ? 1.6 : 1); const e = this.punkte[ich ? 'brand' : 'rauch']; P.set(...e); if (ich) P.x += 0.05; else { P.x += rand(-0.12, 0.12); P.z += rand(-0.2, 0.1); }
      const w = v3(ich ? rand(0.5, 0.9) : rand(-0.12, 0.12), 0, rand(-0.1, 0.1)).applyQuaternion(Q).addScaledVector(vor, ich ? 0.9 : 0.3); w.y = rand(0.45, 0.8) + S * 0.12; fx.smoke(wagen.localToWorld(P), w, ich ? 0.05 + S * 0.025 : 0.1 + S * 0.05, ich ? 1.1 : 1.9, [0, 0.5, 0.24, 0.07][S], ich ? 0.28 : 0.34 + S * 0.07); }
    if (S > 2 && (this.glut -= dt) < 0) { this.glut = 0.055; P.set(...this.punkte.brand); P.x += rand(-0.05, 0.05); P.y += ich ? 0 : 0.06; P.z += rand(-0.1, 0.1); fx.flamme(wagen.localToWorld(P), v3(0, rand(0.45, 0.85), 0).addScaledVector(vor, 0.92), ich ? rand(0.05, 0.075) : rand(0.1, 0.19), ich ? 0.42 : 0.55); }
  }
}
