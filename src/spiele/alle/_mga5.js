// Gemeinsame Kleinigkeiten der zehn Spiele aus dem Paket A5.
import { THREE, v3, rig, leute } from '../spiel.js';
import { griffM } from './_mga4.js';
export { rausMit, handTempo, stueck, Faden, Liegen, pendel, nah } from './_mga2.js';
export { griffM, r2, r3, L3, vorn, rechts } from './_mga4.js';
export { Seil, saal } from './_mga1.js';

export const UP = v3(0, 1, 0), TAU = Math.PI * 2, EINS = v3(1, 1, 1), M0 = new THREE.Matrix4();
/** Punkt l Meter vor dem Griff in der Hand s des Platzes i, um h nach oben versetzt */
export const spitze = (i, s, l, out = v3(), h = 0) => out.set(0, h, -l).applyMatrix4(griffM(i, s, M0));
/** Winkel auf -π bis π */
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
/** Blickrichtung (Drehung um die Hochachse), um von a nach b zu schauen */
export const zu = (a, b) => Math.atan2(a.x - b.x, a.z - b.z);
/** Pseudozufall 0 bis 1 aus einer Zahl, überall gleich */
export const hash = (n, k = 0) => { const x = Math.sin(n * 127.1 + k * 311.7 + 7.3) * 43758.5453; return x - Math.floor(x); };
/** Ruhige Haltung der Bot-Hände. x, y, z: Lage der rechten Hand am Platz */
export function ruhe(S, i, b, x = 0.24, y = 1.05, z = -0.34, pose = 'offen') { const a = b.yaw, d = v3(-Math.sin(a), 0.1, -Math.cos(a)), o = (q) => v3(q * Math.cos(a) + z * Math.sin(a), y, -q * Math.sin(a) + z * Math.cos(a)).add(b.pos); b.R = { p: o(x), d, pose }; b.L = { p: o(-x), d, pose }; }
/** Alle Hände des Menschen an diesem Gerät kurz spüren lassen */
export const beben = (k = 1, ms = 160) => { for (const h of rig.hands) h.buzz(k, ms); };
/** Schmerz an Platz i: zucken und bluten sieht jeder, der Mensch spürt es */
export function weh(S, i, k = 1) { leute.f[i]?.zuck(k); if (i === S.mich) beben(1, 200); }
