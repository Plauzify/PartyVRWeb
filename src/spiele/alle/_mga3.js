// Gemeinsame Kleinigkeiten der zehn Spiele aus dem Paket A3.
import { v3, clamp, rig, net, leute, W } from '../spiel.js';
import { info } from '../../kern/modelle.js';
export { rausMit, handTempo, nah, stueck, Faden, Liegen, pendel } from './_mga2.js';

export const TAU = Math.PI * 2, rund = (x, n = 2) => +x.toFixed(n), feld = p => [rund(p.x), rund(p.y), rund(p.z)], weich = x => { x = clamp(x); return x * x * (3 - 2 * x); };
/** Maßstab, mit dem ein Modell h Meter hoch wird */
export const hoch = (id, h) => h / info(id).span[1];
/** Führt dieses Gerät Platz i und ist er der Mensch davor? */
export const ich = (S, i) => i === S.mich;
/** Richtung einer Hand in der Welt, egal wer den Platz steuert */
export function richtung(i, side, o = v3()) { if (i === net.mySlot() && !net.auto) return o.copy(rig[side].dir); const f = leute.f[i]; o.set(0, 0, -1).applyQuaternion(f.hand[side].q); return o.applyQuaternion(f.getWorldQuaternion(f._wq ??= f.quaternion.clone())); }
/** Tempo eines Punkts aus zwei Bildern, geglättet. z: Ablage {p, v} */
export function tempoVon(z, p, dt) { if (!z.p) { z.p = p.clone(); z.v = v3(); return z.v; } const e = 1 - Math.exp(-28 * dt); z.v.lerp(v3().copy(p).sub(z.p).divideScalar(Math.max(dt, 1e-3)), e); z.p.copy(p); return z.v; }
/** Uhr je Platz: höchstens alle s Sekunden */
export function takt(S, k, s) { S._tk ??= {}; if ((S._tk[k] ?? 0) > W.t) return false; S._tk[k] = W.t + s; return true; }
