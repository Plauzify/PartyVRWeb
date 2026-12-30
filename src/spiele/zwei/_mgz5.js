// Gemeinsames der zehn Spiele aus Paket Z5: Bothände in Sitz- oder Weltraum, Werkzeugpunkte, Sprechblasen, Ränge voller Zuschauer.
import { THREE, W, v3, clamp, rig, net, leute, Label } from '../spiel.js';
import { bhand, selbst } from './_mgz3.js';
import { handq } from './_mgz4.js';
export * from './_mgz3.js';
export { Sitzend, Funk, handq, handd, spitze, weich as verlauf } from './_mgz4.js';
export { tafel, gewaesser, zeige, nach } from './_mgz1.js';
export { Klang, bodenfleck } from './_mgz2.js';
export { fern } from '../../kern/modelle.js';

const Q = new THREE.Quaternion();
/** Bothand s (L oder R) zu einem Weltort führen, d: Zeigerichtung in der Welt. Rechnet in den Raum des Sitzes um, wenn es einen gibt. */
export const fuehr = (S, i, b, s, ort, d, pose = 'griff') => { const o = S.sitz?.[i]; b[s] = bhand(o ? S.lok(i, ort) : ort, o ? S.lokd(i, d) : d, pose); };
/** Weltort eines Punktes am Werkzeug in der Hand (l im Raum des Werkzeugs) */
export const amWerkzeug = (i, s, l, out = v3()) => out.copy(l).applyQuaternion(handq(i, s, Q)).add(leute.handAt(i, s, v3()));
/** Tempo einer Hand oder eines Werkzeugpunkts über die Bilder: name je Hand frei wählbar */
export function tempoVon(S, name, p, dt) { const c = (S.tv_ ??= {})[name] ??= { p: p.clone(), a: p.clone(), v: v3(), t: -9 }; c.a.copy(c.p); c.p.copy(p); if (W.t - c.t > 0.2) c.a.copy(p); c.t = W.t; c.v.copy(c.p).sub(c.a).divideScalar(Math.max(dt, 0.004)); return c; }
/** Beschriftung, die im Raum steht. nur: Platz, der sie sehen darf (sonst alle) */
export class Blase { constructor(S, size = 0.1, o = {}) { this.l = new Label(' ', { size, bill: true, top: true, tone: 0.97, edge: 0.04, ...o }); this.l.visible = false; S.root.add(this.l); } zeig(text, p) { if (text !== this.alt) { this.alt = text; this.l.set(text); } this.l.position.copy(p); this.l.visible = true; } aus() { this.l.visible = false; } }
/** Tribüne: n Reihen Zuschauer auf Stufen. x, z Mitte der ersten Reihe, ry Blick zum Feld (Modelle schauen nach +z) */
export function tribuene(b, x, z, ry, breit, reihen = 2, o = {}) { const c = Math.cos(ry), s = Math.sin(ry), n = Math.floor(breit / 0.85); for (let r = 0; r < reihen; r++) for (let k = 0; k < n; k++) { const q = (k - (n - 1) / 2) * 0.85 + (r % 2) * 0.4, d = -r * 0.95; b.put((k * 7 + r * 3) % 4 === 3 ? 'zuschauer' + ((k + r) % 4) + '~' : 'publikum' + (1 + (k + r) % 3), x + q * c + d * s, (o.y ?? 0.25) + r * 0.5, z - q * s + d * c, ry + ((k * 5) % 3 - 1) * 0.12, 0.95 + ((k * 3) % 4) * 0.05); } }
/** Eigene Hände rütteln */
export const summ = (i, k = 0.7, ms = 120) => { if (selbst(i)) for (const h of rig.hands) h.buzz(k, ms); };
export const vz = x => (x < 0 ? -1 : 1);
void net; void clamp;
