// Gemeinsame Kleinigkeiten der zehn Spiele aus dem Paket A4.
import { THREE, v3, rig, net, leute } from '../spiel.js';
export { rausMit, handTempo, stueck, Faden, Liegen, pendel, nah } from './_mga2.js';

const EINS = v3(1, 1, 1), P = v3();
/** Lage dessen, was Platz i in der Hand s hält (Griff im Ursprung, vorn ist -z), als Weltmatrix. Gilt für jeden Platz */
export function griffM(i, s, out = new THREE.Matrix4()) { if (i === net.mySlot() && !net.auto) return out.compose(rig[s].palm, rig[s].quat, EINS); const f = leute.f[i], h = f.hand[s]; return out.compose(P.set(0, -0.012, -0.062).applyQuaternion(h.q).add(h.p), h.q, EINS).premultiply(f.matrixWorld); }
/** Zahl mit höchstens zwei Nachkommastellen, für Nachrichten */
export const r2 = x => +x.toFixed(2), r3 = x => +x.toFixed(3), L3 = p => [r2(p.x), r2(p.y), r2(p.z)];
/** Blickrichtung des Platzes i am Boden, dazu die Richtung nach rechts */
export const vorn = (S, i) => { const a = S.st[i].rotation.y; return v3(-Math.sin(a), 0, -Math.cos(a)); }, rechts = (S, i) => { const a = S.st[i].rotation.y; return v3(Math.cos(a), 0, -Math.sin(a)); };
/** Welcher der Orte liegt am ehesten in Richtung d? Winkel höchstens max. Liefert die Nummer oder -1 */
export function richtung(von, d, orte, max = 0.7, flach = true) { let b = -1, w = max; const e = d.clone(); if (flach) e.y = 0; orte.forEach((o, k) => { if (!o) return; const q = o.clone().sub(von); if (flach) q.y = 0; const a = q.angleTo(e); if (a < w) { w = a; b = k; } }); return b; }
