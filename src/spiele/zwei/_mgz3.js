// Gemeinsames der zehn Spiele aus Paket Z3: Griffe halten, Werkzeug schwingen, viele gleiche Dinge, Rollen, Tafel.
import { THREE, W, v3, clamp, rand, rig, net, many, play } from '../spiel.js';
import { ohneSchatten } from './_mgz2.js';
export { ohneSchatten, Stand, klotz, brocken, Splitter, TAU, OBEN, VORN, pt, r2, kugel, quader } from './_mgz2.js';
export { bhand, kleb, selbst, Strick, Takt, umlegen } from './_mgz1.js';
export { room, box, cyl, ball, ring, tube, plane, wall, block, solid, fest, sky, mark } from '../../kern/kulisse.js';
export { Batch, point, geo } from '../../kern/modelle.js';
export { damp, wrap } from '../../kern/welt.js';

const Q = new THREE.Quaternion(), E = new THREE.Euler(), P = v3();
export const Z_ = v3(0, 0, -1), HOCH = v3(0, 1, 0), AB = v3(0, -1, -0.15).normalize();
export const drehung = (x, y, z, o = 'YXZ') => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, o));
/** Viele gleiche Dinge ohne festen Schatten, anfangs alle unsichtbar. an(p, ry, s) hängt eins an, ruhe() beendet das Bild. */
export function viel(S, id, n, o = {}, wo = S.root) { const m = many(id, n, o); ohneSchatten(m.group); wo.add(m.group); for (let k = 0; k < n; k++) m.hide(k); m.k = 0; m.an = (p, ry = 0, s = 1) => { if (m.k < n) m.set(m.k++, p, ry, s); }; m.ruhe = () => { m.nur(m.k); m.k = 0; }; m.nur(0); return m; }
/** Drehung aus Winkeln, ohne neues Ding anzulegen (gilt bis zum nächsten Aufruf) */
export const dq = (x, y, z) => Q.setFromEuler(E.set(x, y, z, 'YXZ'));
export const abstand = (h, p) => Math.min(h.palm.distanceTo(p), h.tip.distanceTo(p));
/** Reicht die Hand an den Ort? Am Bildschirm großzügiger. */
export const nah = (h, p, r) => abstand(h, p) < r * (rig.xr ? 1 : 1.9);
/** Hält die eigene Hand h den Griff „name“ am Ort p? Beginnt mit einem Tastendruck in Reichweite, endet beim Loslassen oder wenn die Hand zu weit weg ist. */
export function halte(S, h, name, p, r = 0.16, weit = 0.5) {
  const H = S.halt_ ??= {}, c = H[h.side]; if (c && c.n !== name) { if (W.t - c.t < 0.25) return false; H[h.side] = null; }
  if (c?.n === name) { c.t = W.t; if (!h.any || (rig.xr && h.palm.distanceTo(p) > weit)) { H[h.side] = null; h.pose = null; return false; } h.pose = 'griff'; return true; }
  if (!h.anyDown || !nah(h, p, r)) return false; H[h.side] = { n: name, t: W.t }; h.pose = 'griff'; h.buzz(0.45, 35); play('klick', { at: p, vol: 0.45, rate: 0.8 }); return true;
}
export const haeltDas = (S, h, name) => S.halt_?.[h.side]?.n === name;
/** Werkzeugspitze der Hand verfolgen: {p, a (voriger Ort), v (Tempo)} oder null. l: Ort im Raum der Hand */
export function schwung(S, h, l, dt) { const c = (S.schw_ ??= {})[h.side] ??= { p: v3(), a: v3(), v: 0, t: -1 }; const it = h.item; if (!it) { c.t = -1; return null; } c.a.copy(c.p); it.localToWorld(c.p.copy(l)); if (W.t - c.t > 0.2) c.a.copy(c.p); c.t = W.t; c.v = c.p.distanceTo(c.a) / Math.max(dt, 0.004); if (c.v > 60) { c.v = 0; c.a.copy(c.p); } return c; }
/** Drehwinkel der Hand um ihre Zeigerichtung */
export const rolle = h => { P.set(0, 1, 0).applyQuaternion(h.quat); return Math.atan2(P.x, P.y); };
export const wickel = a => Math.atan2(Math.sin(a), Math.cos(a));
/** Tafel an einen Weltort hängen, zum eigenen Platz gedreht. In werkzeug() rufen. */
export function tafelBei(S, x, y, z, s = 0.6) { if (!S.hud) return; const st = S.st[net.mySlot()], p = st ? st.position : P.set(0, 0, 3); S.hud.position.set(x, y, z); S.hud.rotation.y = Math.atan2(p.x - x, p.z - z); S.hud.scale.setScalar(s); S.hud.updateMatrixWorld(true); }
/** Wer rechnet für das Team? Ein Mensch, sonst der Erste. */
export const rechner = (S, t) => S.teams[t].find(i => !S.isBot(i)) ?? S.teams[t][0];
export const mittenTeams = (n, D) => Array.from({ length: n }, (_, t) => (t - (n - 1) / 2) * D);
/** Weicher Verlauf 0…1 */
export const weich = x => { x = clamp(x); return x * x * (3 - 2 * x); };
/** Eigene Hände rütteln, wenn das eigene Team gemeint ist */
export const ruettel = (S, t, k = 0.8, ms = 150) => { if (S.mich >= 0 && S.team(S.mich) === t) for (const h of rig.hands) h.buzz(k, ms); };
export const wackel = r => v3(rand(-r, r), rand(-r, r), rand(-r, r));
