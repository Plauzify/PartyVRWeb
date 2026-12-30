// Was Geschosse unterwegs hinter sich herziehen und was sie anrichten: Leuchtbahnen, Seil, Blutspur, Löcher in Holz, Stein und Blech, Querschläger, und Wunden, die je nach Körperstelle anders bluten.
import * as THREE from 'three';
import { W, v3, rand, clamp, tick } from '../kern/welt.js';
import { make, point } from '../kern/modelle.js';
import { fx, FORM } from '../kern/effekte.js';
import { play } from '../kern/ton.js';
import { lebt } from './waffen-leben.js';

const { sin, cos, min, max, sqrt } = Math, TAU = Math.PI * 2, A = v3(), B = v3(), C = v3(), N = v3(), R = v3(), P = v3(), P2 = v3(), UP = v3(0, 1, 0), NULL = v3();

/** Netze, die nach dem Flug wiederverwendet werden: frei ist, was nirgends hängt */
const LAGER = new Map(); export const hol = (id, neu = () => make(id)) => { let L = LAGER.get(id); if (!L) LAGER.set(id, L = []); let m = L.find(x => !x.parent); if (!m) L.push(m = neu()); m.visible = true; m.quaternion.identity(); m.scale.setScalar(1); return m; };

// --- Spuren ---
/** Je Bild: a vorher, p jetzt, V Tempo, S eigener Zustand {t, n}. Die Uhr S.n sorgt dafür, dass gleich viel entsteht, egal wie schnell das Gerät rechnet */
export const SPUR = {
  patrone(m, a, p, V, S) { fx.strich(a, p, S.dick ?? 0.02, S.lang ?? 0.15, 1, 0.6); }, nagel(m, a, p) { fx.strich(a, p, 0.012, 0.1, 1, 0.55); }, bolzen(m, a, p) { fx.strich(a, p, 0.03, 0.2, 1, 0.3); }, harpunenpfeil(m, a, p) { fx.strich(a, p, 0.03, 0.14, 1, 0.3); },
  rakete(m, a, p, V, S) { if (S.n > 0) return; S.n = 0.022; A.copy(V).normalize(); B.copy(p).addScaledVector(A, -0.34); fx.flamme(B, C.copy(A).multiplyScalar(-2.4), 0.13, 0.2); fx.smoke(B, C.copy(A).multiplyScalar(-1).add(R.set(rand(-0.25, 0.25), rand(0, 0.4), rand(-0.25, 0.25))), 0.16, 1.5, 0.72, 0.6); },
  kugel(m, a, p, V, S) { if (S.n > 0) return; S.n = 0.026; fx.smoke(a, C.set(rand(-0.1, 0.1), 0.15, rand(-0.1, 0.1)), 0.11, 0.8, 0.72, 0.5); },
  // Klingen ziehen mit der Spitze einen Bogen durch die Luft
  beil(m, a, p, V, S) { klinge(m, S, SPITZE.beil, 0.035); }, wurfmesser(m, a, p, V, S) { klinge(m, S, SPITZE.wurfmesser, 0.022); },
  saegeblatt(m, a, p, V, S) { A.set(V.z, 0, -V.x).normalize().multiplyScalar(0.17); fx.strich(B.copy(a).add(A), C.copy(p).add(A), 0.016, 0.13, 1, 0.55); fx.strich(B.copy(a).sub(A), C.copy(p).sub(A), 0.016, 0.13, 1, 0.55); if (S.n <= 0) { S.n = 0.06; fx.sparks(p, 1, 0.02, 1, 2); } },
  dynamit(m, a, p, V, S) { if (S.n > 0) return; S.n = 0.03; m.updateMatrixWorld(); A.copy(SPITZE.dynamit).applyMatrix4(m.matrixWorld); fx.sparks(A, 2, 0.02, 1, 1.4); fx.smoke(A, NULL, 0.05, 0.7, 0.75, 0.45); },
  molotow(m, a, p, V, S) { if (S.n > 0) return; S.n = 0.02; m.updateMatrixWorld(); A.copy(SPITZE.molotow).applyMatrix4(m.matrixWorld); fx.flamme(A, C.copy(V).multiplyScalar(0.12).setY(0.6), 0.08, 0.28); },
  spritze(m, a, p, V, S) { if (S.n > 0) return; S.n = 0.035; fx.tropfen(p, S.boden); }, hand(m, a, p, V, S) { if (S.n <= 0) { S.n = 0.04; fx.tropfen(p, S.boden); } fx.strich(a, p, 0.05, 0.16, 1, 0.18); },
  leim(m, a, p, V, S) { if (S.n > 0) return; S.n = 0.045; fx.smoke(p, C.set(rand(-0.4, 0.4), -0.6, rand(-0.4, 0.4)), 0.035, 0.45, 0.04, 0.95); },
  kraeheRumpf(m, a, p, V, S) { if (S.n > 0) return; S.n = 0.22; fx.splitter(p, UP, 1, 0.05, 0.05, S.boden, 0.7); },
  amboss(m, a, p) { fx.strich(a, p, 0.06, 0.12, 1, 0.15); }, falle(m, a, p) { fx.strich(a, p, 0.06, 0.12, 1, 0.15); },
};
const SPITZE = { beil: v3(0, -0.07, -0.26), wurfmesser: v3(0, 0, -0.25), dynamit: v3(0.01, 0.168, 0), molotow: v3(0.004, 0.14, 0.002) };
function klinge(m, S, s, breit) { m.updateMatrixWorld(); A.copy(s).applyMatrix4(m.matrixWorld); if (S.vor) fx.strich(S.vor, A, breit, 0.16, 1, 0.5); else S.vor = v3(); S.vor.copy(A); }

/** Seil von der Harpune zum Pfeil: hängt durch, spannt sich beim Treffer und fällt dann ab */
const GLIEDER = 12; export function seil(von) {
  const m = hol('seil', () => { const q = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 5).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xc8c8c8 }), GLIEDER); q.frustumCulled = false; return q; }), a = v3(), b = v3(), alt = v3(), D = new THREE.Object3D(); W.scene.add(m); let straff = 0, ende = 0, t = 0;
  const L = lebt(von), zieh = () => { const w = lebt(von); if (w && w === L) { w.lage(); w.welt(ROLLE, a); } const l = a.distanceTo(b), h = min(1.6, l * 0.13) * (1 - straff) + 0.02 * sin(t * 60) * straff * max(0, 1 - ende); alt.copy(a); for (let i = 0; i < GLIEDER; i++) { const k = (i + 1) / GLIEDER; A.lerpVectors(a, b, k); A.y -= h * 4 * k * (1 - k) + ende * ende * 1.5; D.position.copy(alt).lerp(A, 0.5); D.scale.set(0.007, 0.007, alt.distanceTo(A) + 0.004); D.lookAt(A); D.updateMatrix(); m.setMatrixAt(i, D.matrix); alt.copy(A); } m.instanceMatrix.needsUpdate = true; };
  return { zieh(p) { t += W.dt; b.copy(p); zieh(); }, los() { const off = tick(dt => { t += dt; straff = min(1, straff + dt * 9); if (straff >= 1) ende += dt * 2.6; if (ende > 1) { off(); m.removeFromParent(); return; } zieh(); }); }, fort() { m.removeFromParent(); } };
}
const ROLLE = v3(0.03, 0.04, -0.17);

// --- Einschläge ---
const HOLZ = /baum|palme|sarg|zaun|kiste|fass|wegweiser|bank|tisch|boot|bude|haus|laden|schiff|zelt|karussell|kutsch|galgen|steg|muehle|leiter|holz|pfahl|mast|stuhl|wagenrad/i, METALL = /laterne|kaefig|zahnrad|rohr|kessel|kran|riesenrad|^tor$|feuertor|kanone|amboss|falle|glocke|schornstein|anker|kette|metall|eisen|gleis|lore/i, WEICH = /kaktus|busch|kuerbis|pilz|laub|heu|gras/i;
/** Woraus ist das Getroffene? H aus huelle.strahl */
export const stoff = H => H.art === 'boden' ? 'boden' : H.art === 'wagen' ? 'blech' : typeof H.id !== 'string' ? 'stein' : METALL.test(H.id) ? 'blech' : HOLZ.test(H.id) ? 'holz' : WEICH.test(H.id) ? 'weich' : 'stein';
/** Größe des Einschlags je Geschoss, 1 = Revolverkugel. Scharfes hinterlässt eine Kerbe statt eines Lochs */
const WUCHT = { patrone: 1, nagel: 0.6, bolzen: 1, harpunenpfeil: 1.3, kugel: 3.6, saegeblatt: 2, beil: 1.7, wurfmesser: 1.1, spritze: 0.7, funke: 1.8, kraeheRumpf: 1.2, hand: 1.4, amboss: 2.6, falle: 2, leim: 2 }, SCHARF = { saegeblatt: 1, beil: 1, wurfmesser: 1 };
let ruhe = 0, quer = 0; const laut = (id, q, o) => play(id, { at: q, ref: 4, rate: rand(0.9, 1.12), ...o });
/** Kugel prallt ab: Funken und eine Leuchtbahn in die gespiegelte Richtung */
function querschlag(q, n, d, w) { R.copy(d).addScaledVector(n, -2 * d.dot(n)).normalize(); R.x += rand(-0.25, 0.25); R.y += rand(-0.1, 0.3); R.z += rand(-0.25, 0.25); fx.strich(q, P.copy(q).addScaledVector(R, rand(1.6, 3.2)), 0.018 * w, 0.2, 1, 0.7); if (W.t > quer) { quer = W.t + 0.16; laut('w_quer', q, { vol: 0.4, rate: rand(0.85, 1.35) }); } }

/** Einschlag in Boden, Holz, Stein oder Blech. D Ding, q Ort, H Treffer, V Flugtempo */
export function einschlag(D, q, H, V) {
  const s = stoff(H), n = N.copy(H.n), w = WUCHT[D.ding] ?? 1, d = C.copy(V).normalize(), viele = !!(D.kugeln || D.auto), boden = H.art === 'boden' ? q.y - 0.02 : q.y - 2.2, wagen = H.art === 'wagen', leben = viele ? 6 : 9, an = H.teil?.obj, ton = W.t > ruhe; if (ton) ruhe = W.t + 0.045;
  if (D.ding === 'funke') { fx.fleck(q, n, 0.5, { form: FORM.brand, ton: 0.05, leben, an }); fx.sparks(q, 16, 0.03, 1, 3); fx.ring(q, 0.35, 0.22); play('blitz', { at: q, vol: 0.4, rate: 1.3, ref: 4 }); return; }
  if (D.wirkt === 'leim') { for (let i = 0; i < 5; i++) fx.fleck(P.copy(q).add(R.set(rand(-0.5, 0.5), 0, rand(-0.5, 0.5)).addScaledVector(n, -R.dot(n))), n, i ? rand(0.25, 0.5) : 1, { ton: 0.05, leben: 9, an }); fx.splitter(q, n, 9, 0.05, 0.05, boden); play('platsch', { at: q, ref: 4 }); return; }
  if (D.ding === 'spritze') fx.fleck(q, n, 0.3, { leben, an }); else if (s !== 'weich') fx.fleck(q, n, (SCHARF[D.ding] ? 0.22 : 0.115) * w ** 0.7 * (s === 'boden' ? 1.5 : 1), { form: SCHARF[D.ding] ? FORM.kerbe : FORM.loch, ton: 0.05, leben, an, dreh: SCHARF[D.ding] ? Math.atan2(d.x, d.z) : undefined });
  if (D.boom || D.feuer) return; const z = viele ? 0.5 : 1;
  if (s === 'blech') { fx.sparks(q, Math.round(9 * z + 2 * w), 0.024, 1, 3.8); fx.stich(q, n, 0.12 * w, 0.05 * w); if (ton) laut(D.klang === 'metall' || w > 1.5 ? 'metall' : 'w_huelse', q, { vol: 0.6, rate: w > 1.5 ? rand(0.9, 1.1) : rand(0.45, 0.6) }); if (w <= 1 && Math.random() < 0.55) querschlag(q, n, d, w); }
  else if (s === 'holz') { fx.splitter(q, n, Math.round(6 * z + 2 * w), 0.032 * sqrt(w), 0.42, boden, 2.2 + 0.3 * w); fx.puff(q, z < 1 ? 1 : 2, 0.05 * sqrt(w), 0.7); if (ton) laut('w_holz', q, { vol: viele ? 0.4 : 0.75, rate: rand(0.9, 1.15) / w ** 0.25 }); }
  else if (s === 'stein') { fx.splitter(q, n, Math.round(5 * z + 2 * w), 0.026 * sqrt(w), 0.62, boden, 2.6); fx.puff(q, z < 1 ? 1 : 3, 0.07 * sqrt(w), 0.8); fx.sparks(q, Math.round(5 * z), 0.018, 1, 2.8); if (ton) laut('hacken', q, { vol: viele ? 0.3 : 0.6 }); if (w <= 1 && Math.random() < 0.4) querschlag(q, n, d, w); }
  else { for (let i = 0, k = Math.round(2 + w); i < k; i++) fx.smoke(q, R.set(rand(-0.5, 0.5), rand(0.7, 1.9), rand(-0.5, 0.5)).multiplyScalar(sqrt(w)), 0.07 * sqrt(w), 0.7, s === 'weich' ? 0.35 : 0.66, 0.65); fx.splitter(q, n, Math.round(4 * z + 2 * w), 0.024 * sqrt(w), 0.22, boden, 2.2 + 0.4 * w); if (ton) laut('pop', q, { vol: viele ? 0.25 : 0.55, rate: rand(0.7, 0.9) / w ** 0.3 }); if (w <= 1 && d.y > -0.25 && s === 'boden' && Math.random() < 0.4) querschlag(q, n, d, w); }
  if (D.ding === 'kugel') { fx.ring(q, 0.8, 0.3, true); fx.sparks(q, 10, 0.03, 1, 4); play('kawumm', { at: q, vol: 0.35, rate: 1.5, ref: 5 }); } if (D.klang && D.klang !== 'metall' && D.klang !== 'klirr') play(D.klang, { at: q, vol: 0.5, ref: 4 });
  if (D.klang === 'klirr') { play('klirr', { at: q, vol: 0.8, ref: 4 }); fx.splitter(q, n, 9, 0.035, 0.9, boden, 3); } if (D.ding === 'kraeheRumpf') federn(q);
}
const federn = q => { fx.splitter(q, UP, 8, 0.055, 0.05, undefined, 1.6); for (let i = 0; i < 4; i++) fx.smoke(q, R.set(rand(-1, 1), rand(-0.4, 1), rand(-1, 1)), 0.05, 0.8, 0.05, 0.9); };

/** Rote Wolke am Einschlag, die schnell verweht, mit einem Spritzer zurück zum Schützen */
const nebel = (q, o, n, s) => { for (let i = 0; i < n; i++) fx.smoke(q, B.set(o.x * rand(0.2, 1.4) + rand(-0.5, 0.5), o.y + rand(-0.2, 0.7), o.z * rand(0.2, 1.4) + rand(-0.5, 0.5)), s, rand(0.35, 0.6), -1, 0.8); };
/** Treffer im Fleisch. stelle: kopf, brust, bauch, arm, bein. b liefert Boden und Wände, auf denen das Blut landet. an: Knochen, an dem die Wunde haftet */
export function wunde(b, D, q, V, stelle, boden, an) {
  const d = C.copy(V).normalize(), viele = !!(D.kugeln || D.auto), z = viele ? 0.45 : 1, e = W.camera.matrixWorld.elements, weit = clamp(Math.hypot(e[12] - q.x, e[14] - q.z) / 4, 1, 1.9), w = clamp((WUCHT[D.ding] ?? 1) ** 0.5, 0.8, 1.9) * weit ** 0.5, ton = W.t > ruhe; if (ton) ruhe = W.t + 0.05; N.copy(d).negate(); N.y += 0.35;
  if (ton) { laut('w_fleisch', q, { vol: viele ? 0.55 : 0.95, rate: rand(0.9, 1.1) / w ** 0.4 * (stelle === 'arm' || stelle === 'bein' ? 1.25 : 1) }); if (!viele) play('blut', { at: q, vol: 0.45, ref: 4, delay: 0.03 }); if (D.klang && D.ding !== 'spritze') play(D.klang, { at: q, vol: 0.45, ref: 4 }); }
  if (D.ding === 'funke') { fx.sparks(q, 14, 0.03, 1, 3); fx.ring(q, 0.4, 0.2); } else if (an) fx.fleck(P.copy(q).addScaledVector(d, -0.03), P2.copy(d).negate(), (stelle === 'kopf' ? 0.26 : stelle === 'arm' || stelle === 'bein' ? 0.15 : 0.24) * (viele ? 0.7 : 1) * rand(0.85, 1.15), { leben: 9, an, form: Math.random() < 0.5 ? FORM.blut : FORM.laeufer, dreh: 0 });
  if (stelle === 'kopf') { // Der Kopf platzt auf: Austritt hinten, Knochen, ein roter Kranz
    fx.schwall(q, d, Math.round(20 * z), 0.075 * w, boden, 5.5, 0.42); fx.schwall(q, UP, Math.round(12 * z), 0.06 * w, boden, 3.4, 0.6); fx.schwall(q, N, Math.round(10 * z), 0.055 * w, boden, 2.6, 0.6); nebel(q, N, viele ? 1 : 4, 0.13 * w); fx.splitter(q, d, Math.round(6 * z) + 1, 0.034, 0.95, boden, 3.4); if (ton) laut('s_knack', q, { vol: 0.5, rate: rand(1, 1.2) }); klatsch(b, q, d, 0.75 * w * (viele ? 0.6 : 1));
  } else if (stelle === 'arm' || stelle === 'bein') { // Glieder: dünner Strahl zur Seite, der pulsierend nachtropft
    R.set(d.z, 0.5, -d.x).multiplyScalar(Math.random() < 0.5 ? 1 : -1); R.y = 0.9; R.normalize(); fx.schwall(q, R, Math.round(8 * z), 0.036 * w, boden, 3.2, 0.14); fx.schwall(q, d, Math.round(4 * z), 0.04, boden, 3, 0.3); nebel(q, R, 1, 0.07 * w); if (!viele || Math.random() < 0.25) pulse(b, q, R, boden);
  } else { // Rumpf: kleiner Spritzer vorn, breiter Schwall hinten hinaus
    fx.schwall(q, N, Math.round(9 * z), 0.05 * w, boden, 2.4, 0.5); nebel(q, N, viele ? 1 : 2, 0.11 * w); fx.schwall(P.copy(q).addScaledVector(d, 0.2), d, Math.round(15 * z), 0.062 * w, boden, 4.4, 0.32); klatsch(b, q, d, 0.55 * w * (viele ? 0.6 : 1));
  }
  if (D.ding === 'kraeheRumpf') federn(q); if (SCHARF[D.ding]) fx.strich(P.copy(q).addScaledVector(d, -0.25), A.copy(q).addScaledVector(d, 0.35), 0.05, 0.12, 1, 0.8); if (W.t > (wunde.t ?? 0)) { wunde.t = W.t + 0.12; for (let i = 0; i < 2; i++) fx.fleck(P.set(q.x + d.x * rand(0.3, 1.5) + rand(-0.3, 0.3), boden + 0.015, q.z + d.z * rand(0.3, 1.5) + rand(-0.3, 0.3)), UP, rand(0.25, 0.5) * w, { leben: 9 }); }
}
/** Blut an der Wand hinter dem Getroffenen */
function klatsch(b, q, d, s) { if (W.t < (klatsch.t ?? 0)) return; klatsch.t = W.t + 0.09; const H = b?.huelle?.strahl(P.copy(q).addScaledVector(d, 0.25), A.copy(q).addScaledVector(d, 2.6), OHNE); if (H && H.art !== 'boden') fx.fleck(P.copy(H.p).addScaledVector(H.n, 0.015), H.n, s, { leben: 9, an: H.teil?.obj }); }
const OHNE = { ohne: e => e.wer !== undefined };
/** Drei schwächer werdende Spritzer aus einem Glied, danach tropft es */
function pulse(b, q, d, boden) { const p = q.clone(), r = d.clone(); let t = 0, k = 0; const off = b.scope.tick(dt => { t += dt; if (t < 0.22 * (k + 1)) return; k++; if (k < 4) fx.schwall(p, r, 5 - k, 0.03, boden, 2.6 - k * 0.6, 0.12); else fx.tropfen(p, boden); if (k > 6) off(); }); }
/** Abdruck einer Explosion: Brandstelle unter q, falls der Boden nah ist */
export function brandfleck(b, q, r) { const y = b.bahn?.flaeche?.(q.x, q.z, q.y + 0.6); if (y === undefined || q.y - y > 1.4) return; const f = b.bahn.flaeche, e = 0.3; N.set(f.call(b.bahn, q.x - e, q.z, q.y + 0.6) - f.call(b.bahn, q.x + e, q.z, q.y + 0.6), 2 * e, f.call(b.bahn, q.x, q.z - e, q.y + 0.6) - f.call(b.bahn, q.x, q.z + e, q.y + 0.6)).normalize(); fx.fleck(P.set(q.x, y + 0.02, q.z), N, r * 1.9, { form: FORM.brand, ton: 0.04, leben: 9 }); }
export { TAU };
