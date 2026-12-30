// Ereignisse, Meldungen und die Vorstellung des Pestwinkels. Sechs davon spielen alle gleichzeitig mit den eigenen Händen, eines löscht nur gemeinsam.
import * as THREE from 'three';
import { W, v3, clamp, lerp, damp, rand } from '../../kern/welt.js';
import { make, many, info, dispose } from '../../kern/modelle.js';
import { body, mark } from '../../kern/kulisse.js';
import { texture } from '../../kern/texturen.js';
import { Label } from '../../kern/text.js';
import { fx } from '../../kern/effekte.js';
import { play } from '../../kern/ton.js';
import { rig } from '../../kern/rig.js';
import { net } from '../../netz/netz.js';
import { leute } from '../../figuren/leute.js';
import { einsatz } from '../waffen.js';
import { wasserstand } from './pest-leben.js';
import { PEGEL, WANN, aussen } from './pest-netz.js';

const { sin, cos, max, min, abs, hypot, atan2, floor, ceil, PI } = Math, A = v3(), B = v3(), C = v3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), S1 = v3();
const lage = (p, rx, ry, rz, s = 1) => M.compose(p, Q.setFromEuler(E.set(rx, ry, rz)), S1.setScalar(s)), koennen = () => [0.4, 0.62, 0.84][net.rules.skill] ?? 0.62, eins = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const beste = (b, r) => b.gruppen.map(i => [i, max(0, ...b.team(i).map(j => r[j] | 0))]), summe = (b, r) => b.gruppen.map(i => [i, b.team(i).reduce((a, j) => a + (r[j] | 0), 0)]);
/** Merkt sich alles Aufgestellte und räumt es am Ende oder beim Abbruch weg */
function buehne(b) { const L = [], frei = () => { for (const o of L.splice(0)) { if (typeof o === 'function') o(); else if (o.free) o.free(); else { o.removeFromParent(); dispose(o); } } }, off = b.scope.onStop(frei); return { dazu(o, wo = null) { L.push(o); wo?.add(o); return o; }, ende() { b.scope.offs.delete(off); frei(); } }; }
const tipp = (b, S, text, y = 1.74) => S.dazu(b.vorn(new Label(text, { size: 0.085, top: true }), 0, y, -1.7));
const greift = (b, p, r) => rig.hands.find(h => h.active && !h.item && h.anyDown && b._nah(h, p, r)), rand01 = () => Math.random(), weh = (n = 10) => { fx.blood(rig.head.clone().add(v3(0, -0.24, 0)), n, 0.03); for (const h of rig.hands) h.buzz(1, 160); };

// --- Rattenflut: Sie kommen über die Haube, schlag sie herunter ---
async function ratten(b) {
  const N = 17; await b.riesig(false); await b.ansage('Rattenflut', 'Sie kommen über die Haube. Schlag sie mit den Händen herunter.', 2.2); play('k_pest_ratten', { vol: 0.8 }); const r = await b.jeder(async i => {
    const S = buehne(b), w = b.wagen[i], x0 = w.seite(i), m = many('pe_ratte', N), R = [], text = tipp(b, S, ''); S.dazu(m.group, w); let k = 0, t = 0, n = 0, biss = 0; const ZUG = [[-3.6, -0.02], [-1.95, 0.08], [-1.72, 0.74], [-0.75, 0.98], [-0.42, 1.12]], wo = (u, x, aus) => { const q = u * (ZUG.length - 1), j = min(ZUG.length - 2, floor(q)), f = q - j; return aus.set(x, lerp(ZUG[j][1], ZUG[j + 1][1], f), lerp(ZUG[j][0], ZUG[j + 1][0], f)); };
    await b.scope.until(() => {
      const dt = W.dt; t += dt; while (k < N && t > k * 0.62) { R.push({ x: x0 + rand(-0.5, 0.5), u: 0, v: 1 / (2.3 - k * 0.055), p: rand(0, 6), weg: 0, vel: v3(), at: v3() }); k++; }
      for (const [q, o] of R.entries()) {
        if (o.weg > 2) { m.hide(q); continue; } if (o.weg) { o.weg += dt; o.vel.y -= 9 * dt; o.at.addScaledVector(o.vel, dt); m.set(q, lage(o.at, o.weg * 9, o.p, o.weg * 6, 0.36)); continue; }
        o.u += o.v * dt; const x = o.x + 0.07 * sin(t * 7 + o.p), p = wo(min(1, o.u), x, o.at), st = o.u > 0.28 && o.u < 0.5 ? -1.2 : o.u > 0.5 ? -0.22 : 0; p.y += 0.03 * abs(sin(t * 17 + o.p)); m.set(q, lage(p, st, 0.18 * cos(t * 7 + o.p), 0, 0.36)); if (o.u < 0.42) continue; const g = w.localToWorld(A.copy(p)).add(B.set(0, 0.07, 0)), h = rig.hands.find(h => h.active && (rig.xr ? b._nah(h, g, 0.17) && h.vel.length() > 0.45 : h.anyDown && b._nah(h, g, 0.36)));
        if (h) { o.weg = 0.01; n++; o.vel.set(rand(-1.6, 1.6), 2.4, -2.6); h.buzz(0.7, 60); play('s_schlag', { at: g, vol: 0.6, rate: rand(1.2, 1.5) }); play('k_pest_quiek', { at: g, vol: 0.5, rate: 1.2 }); fx.blood(g, 8, 0.03); } else if (o.u >= 1) { o.weg = 0.01; o.vel.set(rand(-1, 1), 1.4, 1.5); biss++; play('s_biss', { at: g, vol: 0.8 }); weh(8); }
      } text.set(k < N || R.some(o => !o.weg) ? eins(n, 'Ratte', 'Ratten') : ''); return k >= N && R.every(o => o.weg > 0.9);
    }, 18); S.ende(); return n;
  }, async () => { await b.scope.wait(12); let n = 0; for (let k = 0; k < N; k++) if (rand01() < koennen() + 0.08) n++; return n; });
  for (const [i, n] of beste(b, r)) { const f = min(5, ceil((N - n) / 2)); if (n > 5) b.geld(i, floor(n / 2)); if (f > 0) await b.leben(i, -4 * f); }
}

// --- Leichenkarren: Wer sich nicht rührt, wird abgeholt ---
async function karren(b, i) {
  await b.riesig(false); const j = await b.waehle(i, 'Leichenkarren', 'Vor wessen Wagen soll er halten?', j => b.P[j].stars * 40 + b.P[j].coins); if (j === undefined || j === null || j < 0) return;
  const w = b.wagen[j], f = b.bahn.felder[b.P[j].feld], S = buehne(b), k = S.dazu(make('pe_karren'), b.bahn.root), lat = S.dazu(make('pe_lampe'), k), wo = q => { const o = b.bahn.ort(f.weg, clamp(f.s + q, 0.5, b.bahn.wege[f.weg].L - 0.5), -w.quer * 0.6); k.position.copy(o.pos); k.rotation.set(atan2(o.dir.y, hypot(o.dir.x, o.dir.z)), atan2(-o.dir.x, -o.dir.z), 0, 'YXZ'); }; lat.position.set(0.9, 2.2, 1.6); lat.scale.setScalar(0.7);
  play('k_pest_karren', { at: w.mitte(1), vol: 1, ref: 8 }); b.ruf('Bringt eure Toten', `${b.name(j)}: Hände über den Kopf und winken, wenn du noch lebst`, 3); const weit = 20; await b.scope.tween(3, q => { wo(lerp(weit, 5.2, q)); k.rotation.z = 0.02 * sin(q * 22); });
  const lebt = await b.entscheid(j, async (n, zu) => { const T = buehne(b), text = tipp(b, T, ''); let t = 0, g = 0; await b.scope.until(() => { const dt = W.dt; t += dt; if (rig.xr) { const H = rig.hands.filter(h => h.active && h.palm.y > rig.head.y - 0.02); g += dt * (H.length > 1 ? 0.4 : 0) + H.reduce((a, h) => a + min(3, h.vel.length()), 0) * dt * 0.34; } else if (rig.R.anyDown) g += 0.3; text.set(`${rig.xr ? 'Hände hoch und winken' : 'Klick, so schnell du kannst'}  ${Math.round(min(1, g / 2.4) * 100)} %`); return g >= 2.4 || t > 5.5 || zu?.(); }); T.ende(); return g >= 2.4 ? 1 : 0; }, async () => { await b.scope.wait(3); return rand01() < koennen() ? 1 : 0; });
  if (lebt) { b.ruf('Der lebt ja noch', 'Der Karren rollt weiter', 1.6); await b.scope.tween(2, q => { wo(lerp(5.2, weit, q)); }, x => x * x); S.ende(); return; }
  b.ruf('Aufgeladen', `${b.verb(j, 'landet', 'landen')} in der Pestgrube`, 1.8); b.schrei(j); await b.sprung(j, b.bahn.weg('F-C').felder[0]); S.ende(); await b.leben(j, -10, i); if (b.K.z.pest < 0) await b.K.anstecken(b, j);
}

// --- Nachttöpfe: ein Fassdeckel in der Hand, darüber drei Stockwerke Fenster ---
async function nachttopf(b) {
  const N = 12; await b.riesig(false); await b.ansage('Achtung, oben', 'Fang die Nachttöpfe mit dem Deckel ab oder weich ihnen aus.', 2.2); const r = await b.jeder(async i => {
    const S = buehne(b), w = b.wagen[i], g = S.dazu(new THREE.Group(), W.scene), dg = new THREE.CylinderGeometry(0.22, 0.22, 0.03, 26), d = body(dg, 1, { uv: true, mat: { map: texture('pest_flick', { tone: 0.6 }) } }), gr = body(new THREE.TorusGeometry(0.07, 0.014, 6, 12, PI), 0.1); gr.position.y = -0.02; gr.rotation.x = PI; g.add(d, gr); const T = many('pe_topf', N); S.dazu(T.group, W.scene); const L = [], text = tipp(b, S, ''); let k = 0, t = 0, n = 0, zu = 0; const n_ = v3(), H = rig.R; H.busy = true; S.dazu(() => { H.busy = false; });
    await b.scope.until(() => {
      const dt = W.dt; t += dt; if (rig.xr) { g.position.copy(H.palm); g.quaternion.copy(H.quat); g.position.addScaledVector(n_.set(0, 1, 0).applyQuaternion(g.quaternion), 0.05); } else { const c = rig.head; g.position.copy(c).addScaledVector(H.dir, 0.55); g.quaternion.setFromUnitVectors(A.set(0, 1, 0), H.dir); } g.updateMatrixWorld(true); n_.set(0, 1, 0).applyQuaternion(g.quaternion);
      while (k < N && t > k * 0.86) { const e = k % 2 ? 1 : -1, p = w.localToWorld(v3(e * rand(3.4, 4.2), rand(6.2, 7.6), rand(-6.5, -3))), z = rig.head.clone().add(v3(rand(-0.05, 0.05), 0, rand(-0.05, 0.05))), T_ = 1.3 - k * 0.025; L.push({ p, v: v3((z.x - p.x) / T_, (z.y - p.y) / T_ + 4.4 * T_, (z.z - p.z) / T_), t: 0, T: T_, an: true, k }); play('s_tuer', { at: p, vol: 0.5, rate: 1.4, ref: 5 }); k++; }
      for (const o of L) { if (!o.an) continue; o.t += dt; const a = A.copy(o.p); o.v.y -= 8.8 * dt; o.p.addScaledVector(o.v, dt); T.set(o.k, lage(o.p, o.t * 5, o.k, o.t * 3, 0.8)); const s = C.subVectors(o.p, a), q = B.subVectors(g.position, a), l = clamp(q.dot(s) / max(s.lengthSq(), 1e-6)), nah = a.clone().addScaledVector(s, l), h = rig.head; if (nah.distanceTo(g.position) < 0.3) { o.an = false; T.hide(o.k); n++; zu = 0.2; play('klirr', { at: o.p, vol: 0.9, rate: rand(0.8, 1) }); fx.puff(o.p, 5, 0.12, 0.7); fx.schwall(o.p, A.copy(o.v).multiplyScalar(-0.2).setY(1).normalize(), 10, 0.03, w.position.y, 2); H.buzz(1, 110); } else if (clamp(1) && a.addScaledVector(s, clamp(B.subVectors(h, a).dot(s) / max(s.lengthSq(), 1e-6))).distanceTo(h) < 0.2) { o.an = false; T.hide(o.k); play('platsch', { at: h, vol: 1 }); play('klirr', { at: h, vol: 0.7, rate: 0.7 }); weh(); n -= 1; } else if (o.t > o.T + 0.7) { o.an = false; T.hide(o.k); if (o.p.distanceTo(h) < 9) play('klirr', { at: o.p, vol: 0.35 }); n += 0.5; } }
      text.set(t < 3 ? (rig.xr ? 'Halt den Deckel dazwischen' : 'Der Deckel folgt der Maus') : ''); return k >= N && L.every(o => !o.an);
    }, 17); S.ende(); void zu; return max(0, Math.round(n));
  }, async () => { await b.scope.wait(11.4); let n = 0; for (let k = 0; k < N; k++) n += rand01() < koennen() + 0.05 ? 1 : -1; return max(0, n); });
  for (const [i, n] of beste(b, r)) { if (n >= N - 2) { b.wort(i, 'Sauber'); b.geld(i, 10); } else { if (n > 3) b.geld(i, floor(n / 2)); await b.leben(i, -3 * min(6, N - n)); } }
}

// --- Hexenprobe: Kopf unter Wasser, so lange du dich traust ---
async function hexe(b) {
  const L = b.rng.range(8, 13); await b.riesig(false); await b.ansage('Hexenprobe', 'Duck dich unters Wasser und bleib unten. Wer am längsten aushält, gewinnt. Wer zu lange bleibt, ertrinkt.', 3.2); const r = await b.jeder(async i => {
    const S = buehne(b), w = b.wagen[i], x0 = w.seite(i), h0 = w.worldToLocal(rig.head.clone()).y, y1 = h0 - 0.24, geo = new THREE.CircleGeometry(2.7, 40); geo.rotateX(-PI / 2); const f = S.dazu(body(geo, 0.2, { line: 0, mat: { line: false, double: true, wave: true, fluss: 1 } }), w), text = tipp(b, S, rig.xr ? 'Kopf nach unten' : 'S halten zum Ducken'); f.userData.noShadow = true; f.position.set(x0, 0.3, 0); play('k_pest_schleuse', { vol: 0.5, rate: 1.3 }); await b.scope.tween(1.3, k => { f.position.y = lerp(0.3, y1, k); });
    let t = 0, unten = 0, war = false, los = 0, erg = null, herz = 0, bl = 0; await b.scope.until(() => {
      const dt = W.dt; t += dt; f.position.y = y1 + 0.012 * sin(t * 1.4); const tief = w.worldToLocal(A.copy(rig.head)).y < f.position.y + 0.03; if (!war) { if (tief) { war = true; text.set(''); play('platsch', { vol: 0.8 }); } return (los += dt) > 6; }
      if (tief) { unten += dt; const e = clamp(unten / L); if ((herz -= dt) < 0) { herz = lerp(1.15, 0.42, e); play('trommel', { vol: 0.25 + 0.6 * e, rate: 0.55 }); for (const h of rig.hands) h.buzz(0.15 + 0.6 * e, 60); } if ((bl -= dt) < 0) { bl = lerp(0.5, 0.12, e); fx.smoke(rig.head.add(B.set(rand(-0.12, 0.12), -0.12, rand(-0.3, -0.18)).applyAxisAngle(C.set(0, 1, 0), w.rotation.y)), v3(0, 0.5, 0), 0.015 + 0.02 * e, 0.7, 0.95, 0.8); if (rand01() < 0.3) play('blubbern', { vol: 0.3, rate: rand(1, 1.4) }); } if (unten >= L) { erg = -1; return true; } } else { erg = Math.round(unten * 10); return true; } return false;
    }, 21); if (erg === -1) { play('s_roechel', { vol: 0.9 }); weh(14); text.set('Ertrunken'); await rig.iris(b.scope, false, 0.4); await b.scope.wait(0.4); await rig.iris(b.scope, true, 0.5); } else { play('s_atem', { vol: 0.9 }); text.set(erg ? `${(erg / 10).toFixed(1).replace('.', ',')} Sekunden` : 'Du warst gar nicht unten'); await b.scope.wait(0.9); } const yf = f.position.y; await b.scope.tween(0.6, k => { f.position.y = lerp(yf, 0, k); }); S.ende(); return erg ?? 0;
  }, async () => { const q = koennen(), z = L * rand(0.35, 0.8 + 0.4 * (1 - q)); await b.scope.wait(2 + min(L, z)); return z > L ? -1 : Math.round(z * 10); });
  const E_ = b.gruppen.map(i => { const T = b.team(i).map(j => r[j] | 0); return [i, max(...T), T.some(x => x < 0)]; }), m = max(...E_.map(x => x[1])); for (const [i, n, tot] of E_) { if (n > 0) b.geld(i, n === m ? 12 : 3); if (tot) await b.leben(i, -15); } const s = E_.find(x => x[1] === m && m > 0); await b.ansage('Hexenprobe', s ? `${b.name(s[0])}: ${(m / 10).toFixed(1).replace('.', ',')} Sekunden. Also doch eine Hexe.` : 'Alle unschuldig, leider auch alle nass', 2);
}

// --- Wahrsagerin: drei verdeckte Karten, jede verrät sich ein wenig ---
const OMEN = {
  flut: ['Sie ist feucht', 'Das Wasser', 'Es gehorcht der Alten und wandert einen Stand weiter', async b => { await b.K.pegel(b, b.K._folge()); }],
  tod: ['Sie ist kalt', 'Der Tod', 'Er nimmt, wen du ihm nennst, 15 Leben ab', async (b, i) => { const j = await b.waehle(i, 'Der Tod', 'Bei wem soll er anklopfen?'); if (j >= 0) { fx.qualm(b.wagen[j].mitte(1), 0.4); play('s_fluester', { at: b.wagen[j].mitte(1), vol: 1 }); await b.scope.wait(0.8); await b.leben(j, -15, i); } }],
  stern: ['Sie glimmt', 'Der Stern', 'Er steht jetzt an einem anderen Ort', async b => { b.sternNeu(); play('stern', { vol: 0.8 }); await b.scope.wait(1.2); }],
  gold: ['Sie klimpert', 'Der Sack', 'Zehn Münzen, frag nicht wessen', async (b, i) => { b.geld(i, 10); await b.scope.wait(0.9); }],
  fliege: ['Eine Fliege sitzt darauf', 'Die Fliege', 'Sie trägt die Pest zu dem Gegner mit den meisten Sternen', async (b, i) => { const j = b.andere(i).sort((x, y) => b.P[y].stars - b.P[x].stars || b.P[y].coins - b.P[x].coins || x - y)[0]; if (j === undefined) return; if (b.K.z.pest === j) await b.leben(j, -10, i); else await b.K.anstecken(b, j, b.K.z.pest >= 0 && b.K.z.pest !== j ? b.K.z.pest : null); }],
};
async function wahrsagerin(b, i) {
  await b.riesig(false); const w = b.wagen[i], S = buehne(b), m = S.dazu(make('pe_wahrsagerin'), b.bahn.root), o = w.localToWorld(v3(-1.7, 0, -4.4)), y = b.bahn.flaeche(o.x, o.z, w.position.y + 1), t0 = W.t; m.position.set(o.x, y - 4.4, o.z); m.rotation.y = w.rotation.y + 0.36; play('s_fluester', { at: o, vol: 0.9 }); await b.scope.tween(1.1, k => { m.position.y = lerp(y - 4.4, y, k); }); const kugel = m.localToWorld(v3(...(info('pe_wahrsagerin').points.kugel))), off = b.scope.tick(() => { const t = W.t - t0; m.rotation.z = 0.008 * sin(t * 0.8); if (rand01() < W.dt * 5) fx.smoke(A.copy(kugel).add(B.set(rand(-0.15, 0.15), 0.1, rand(-0.15, 0.15))), C.set(0, 0.25, 0), 0.06, 1.6, 0.95, 0.5); }); S.dazu(off);
  const K = b.rng.shuffle(Object.keys(OMEN)).slice(0, 3), k = await b.wahl(i, 'Die Wahrsagerin', 'Drei Karten liegen verdeckt vor ihr. Eine davon gehört dir.', K.map((x, n) => [['Linke Karte', 'Mittlere Karte', 'Rechte Karte'][n], OMEN[x][0]]), () => floor(rand(0, 3)), { def: 1 }), x = OMEN[K[clamp(k | 0, 0, 2)]]; fx.ring(kugel, 0.5, 0.7); play('s_lach', { at: kugel, vol: 0.8, rate: 0.8 }); await b.ansage(x[1], x[2], 2); await x[3](b, i); await b.scope.tween(0.8, q => { m.position.y = lerp(y, y - 4.4, q); }); S.ende();
}

// --- Feuer im Viertel: Eimer von links nehmen, nach rechts reichen. Nur alle zusammen löschen es ---
async function feuer(b, i) {
  await b.riesig(false); const p0 = b.wagen[i].position, H = [...b.K.haeuser].sort((a, c) => hypot(a.x - p0.x, a.z - p0.z) - hypot(c.x - p0.x, c.z - p0.z))[0], soll = Math.round(b.alle.length * 4.5), T = 13, S0 = buehne(b); let glut = 0.3, tk = 0; if (H) { play('feuer', { at: A.set(H.x, H.y + 5, H.z).clone(), vol: 1, ref: 14 }); S0.dazu(b.scope.tick(dt => { if ((tk -= dt) > 0) return; tk = 0.05; for (let q = 0; q < 2; q++) { const u = rand(-0.42, 0.42) * H.b, v = rand(-0.4, 0.52) * H.t; fx.flamme(A.set(H.x + u * cos(H.ry) + v * sin(H.ry), H.y + rand(4, 9.5), H.z - u * sin(H.ry) + v * cos(H.ry)), B.set(rand(-0.3, 0.3), rand(1.5, 3), 0), rand(0.7, 1.5) * glut * 2, 0.9); } if (rand01() < 0.12) fx.qualm(A.set(H.x, H.y + 11, H.z), 0.8); })); S0.dazu(b.scope.tick(dt => { glut = damp(glut, 1, 0.5, dt); })); }
  await b.ansage('Feuer im Viertel', 'Bildet eine Eimerkette: links annehmen, rechts weitergeben. Nicht verschütten.', 2.6); const r = await b.jeder(async i => {
    const S = buehne(b), w = b.wagen[i], x0 = w.seite(i), e = S.dazu(make('pe_eimer'), w), L = v3(x0 - 0.5, 1.12, -0.36), R = v3(x0 + 0.5, 1.12, -0.36), ring = S.dazu(mark(0.17, 0.95, { w: 0.025 }), w), text = tipp(b, S, ''); e.scale.setScalar(0.85); let z = 0, n = 0, t = 0, u = 0, hand = null, kalt = 0;
    await b.scope.until(() => {
      const dt = W.dt; t += dt; kalt -= dt; ring.position.copy(z < 2 ? L : R); ring.position.y -= 0.16;
      if (z === 0) { u = min(1, u + dt * 3.4); e.position.set(lerp(x0 - 1.7, L.x, u), L.y + 0.12 * sin(u * PI), L.z); e.rotation.z = 0.3 * (1 - u); if (u >= 1) z = 1; } else if (z === 1) { e.position.copy(L); e.rotation.z = 0.04 * sin(t * 3); const g = w.localToWorld(A.copy(L)), h = rig.hands.find(h => h.active && !h.item && h.any && b._nah(h, g, 0.2)); if (h) { z = 2; hand = h; kalt = 0.25; h.buzz(0.5, 40); play('metall', { at: g, vol: 0.25, rate: 1.7 }); } }
      else if (z === 2) { if (rig.xr) { w.worldToLocal(e.position.copy(hand.palm)); e.position.y -= 0.24; const v = hand.vel.length(); e.rotation.z = clamp(-hand.vel.x * 0.12, -0.5, 0.5); if (v > 3.1 && kalt < 0) { z = 3; u = 0; } else if (!hand.any) { z = 3; u = 0; } } else { const g = A.copy(rig.head).addScaledVector(hand.dir, 0.78); w.worldToLocal(e.position.copy(g)); } if (z === 2 && (rig.xr ? abs(e.position.x - R.x) < 0.17 && abs(e.position.y + 0.2 - R.y) < 0.4 : b._nah(hand, w.localToWorld(A.copy(R)), 0.3))) { z = 4; u = 0; n++; hand.buzz(0.6, 50); play('platsch', { at: w.localToWorld(A.copy(R)), vol: 0.4, rate: 1.4 }); } if (z === 3) { play('platsch', { vol: 0.8 }); fx.schwall(w.localToWorld(A.copy(e.position)), C.set(0, 1, 0), 16, 0.03, w.position.y, 1.6); } }
      else { u += dt * (z === 4 ? 4 : 2.6); if (z === 4) e.position.set(lerp(R.x, x0 + 1.8, u), R.y + 0.15 * sin(min(1, u) * PI), R.z); else { e.position.y -= 2.4 * dt; e.rotation.z += 4 * dt; } if (u >= 1) { z = 0; u = 0; e.rotation.set(0, 0, 0); } } text.set(`${eins(n, 'Eimer', 'Eimer')} (${max(0, ceil(T - t))})`); return t > T;
    }); S.ende(); return n;
  }, async () => { await b.scope.wait(T); return Math.round(rand(3.4, 5) + koennen() * 3); });
  const n = r.reduce((a, x) => a + (x | 0), 0), gut = n >= soll; if (gut) { glut = 0; if (H) { play('dampf', { at: A.set(H.x, H.y + 5, H.z).clone(), vol: 1, ref: 12 }); for (let k = 0; k < 14; k++) fx.qualm(A.set(H.x + rand(-3, 3), H.y + rand(3, 9), H.z + rand(-3, 3)), 0.5); } S0.ende(); await b.ansage('Gelöscht', `${n} von ${soll} Eimern. Jeder Wagen bekommt 8 Münzen.`, 1.8); for (const j of b.gruppen) b.geld(j, 8); await b.scope.wait(0.7); return; }
  await b.ansage('Zu wenig Wasser', `${n} von ${soll} Eimern. Das Feuer springt über.`, 1.8); for (const j of b.gruppen) b._brand(j, 2); await Promise.all(b.gruppen.map(j => b.leben(j, -10))); S0.ende();
}

// --- Glöckner: mitzählen, während rundherum gelärmt wird ---
async function gloeckner(b) {
  const N = b.rng.int(6, 12), T = Array.from({ length: N }, () => b.rng.range(0.55, 1.15)), vor = b.rng.int(0, 3); await b.riesig(false); await b.ansage('Der Glöckner', 'Zähl die Schläge der großen Glocke. Alles andere ist nur Lärm.', 2.3); const t = b.K.orte.turm, G = v3(t?.x ?? 0, 30, t?.z ?? 0); for (let k = 0; k < N; k++) { if (b.K.gl) b.K.gl.v += 1.3 * (k % 2 ? 1 : -1); play('glocke', { vol: 0.8, rate: 0.62 }); fx.ring(G, 2.5, 0.9); if (rand01() < 0.45) play(['metall', 's_holz', 'klirr', 'hacken'][floor(rand(0, 4))], { vol: 0.6, rate: rand(0.7, 1.1), delay: rand(0.12, 0.4) }); await b.scope.wait(T[k]); } await b.scope.wait(0.8);
  const O = Array.from({ length: 4 }, (_, k) => N - vor + k), r = await b.jeder(async () => O[await b.frage('Der Glöckner fragt', 'Wie oft hat die große Glocke geschlagen?', O.map(x => [`${x} Mal`]), { zeit: 10, def: 0 })] === N ? 1 : 0, async () => { await b.scope.wait(rand(1, 2)); return rand01() < koennen() + 0.08 ? 1 : 0; }); await b.ansage(`${N} Schläge`, 'Der Glöckner nickt', 1.5);
  for (const [i, n] of beste(b, r)) if (n) b.geld(i, 9); else await b.leben(i, -8); await b.scope.wait(0.6);
}

// --- Räuber auf den Dächern ---
async function raeuber(b, i) {
  await b.riesig(false); const s = b.team(i)[0], w = b.wagen[i], S = buehne(b), kopf = w.mitte(1.9), R = []; const K = b.K.haeuser.map(h => { const o = info(h.id), y = h.y + (o.span[1] + o.lo[1]) * h.s; return { h, d: hypot(h.x - w.position.x, h.z - w.position.z), a: atan2(...(q => [q.x, -q.z])(w.worldToLocal(A.set(h.x, 0, h.z)))), y }; }).filter(x => x.d > 9 && x.d < 38 && abs(x.a) < 1.25).sort((p, q) => p.d - q.d);
  for (const x of K) { if (R.length >= 6) break; const y = x.y - (x.h.id === 'pe_haus0' || x.h.id === 'pe_haus3' ? 2.7 : 2.2), p = v3(x.h.x, y, x.h.z); if (R.some(q => abs(q.a - x.a) < 0.16) || !b.huelle.frei(kopf, p.clone().add(v3(0, 1.7, 0)))) continue; R.push({ ...x, p }); }
  while (R.length < 4) { const a = (R.length - 1.5) * 0.42, p = w.localToWorld(v3(sin(a) * 13, 0, -cos(a) * 13)); p.y = max(b.bahn.flaeche(p.x, p.z, w.position.y + 4), b.K.hoch); R.push({ p, a, d: 13 }); }
  for (const [k, x] of R.entries()) { x.g = S.dazu(make('pe_raeuber'), b.bahn.root); x.g.scale.setScalar(1.25); x.g.rotation.y = atan2(w.position.x - x.p.x, w.position.z - x.p.z); x.da = true; x.k = k; x.ab = b.huelle.dazu(x.g, ZIEL, { ziel: 'pe_dieb' + k }); S.dazu(() => x.ab()); }
  const stell = () => { const t = net.now(); for (const x of R) { if (x.faellt) { x.v -= 9 * W.dt; x.g.position.y += x.v * W.dt; x.g.rotation.x += 2.4 * W.dt; if (x.g.position.y < x.p.y - 16) x.g.visible = false; continue; } const h = 0.5 + 0.5 * sin(t * 0.95 + x.k * 1.9); x.g.position.set(x.p.x, x.p.y - 1.5 * clamp(1 - h * 1.7), x.p.z); x.g.updateMatrixWorld(true); } }; stell(); S.dazu(b.scope.tick(stell));
  b.K.dieb = (ziel, p) => { const x = R[+ziel.slice(7)]; if (!x?.da) return; x.da = false; x.ab(); x.faellt = true; x.v = 2.6; const q = p ?? x.g.position.clone(); fx.blood(q, 26, 0.07); play('s_schrei_fern', { at: q, vol: 0.9, ref: 8 }); fx.fly('muenze', q, w.mitte(1.4), 3, 0.24, 1, 1); }; S.dazu(() => { b.K.dieb = null; }); play('s_lach', { at: R[0].p, vol: 1, ref: 10 });
  await b.ansage('Räuber auf den Dächern', `${b.name(i)} hat 8 Schuss. Jeder Räuber lässt 5 Münzen fallen, jeder übrige stiehlt dir 2.`, 2.5); const r = await einsatz(b, s, 'pistole', { n: 8, max: 17, marken: false, ziele: R.map(x => () => (x.da ? x : R.find(y => y.da) ?? x).g.position.clone().add(v3(0, 1.5, 0))) }), n = min(R.length, new Set(r.Z).size); await b.scope.wait(0.7); if (n) b.geld(i, 5 * n); await b.scope.wait(0.5); if (n < R.length) b.geld(i, -2 * (R.length - n)); await b.ansage(n ? `${eins(n, 'Räuber', 'Räuber')} vom Dach geholt` : 'Alle entkommen', n === R.length ? 'Die Dächer sind wieder sicher' : `${R.length - n} sind mit deinen Münzen davon`, 1.6); S.ende();
}
const ZIEL = new THREE.CapsuleGeometry(0.42, 1.1, 3, 8).translate(0, 0.95, 0);

// --- Sturmflut: Eine Wand aus Wasser rollt über die ganze Stadt ---
function welle() { const P = [], I = [], n = 60, Q_ = [[-26, 0], [-15, 1.6], [-8, 5], [-3.6, 9.6], [-0.6, 12.2], [1.4, 12.6], [2.8, 11.4], [2.5, 9.9], [1.2, 8.6], [0.4, 5.8], [1.2, 2.6], [3.6, 0]]; for (let i = 0; i <= n; i++) { const z = (i / n - 0.5) * 230, h = 0.86 + 0.14 * sin(i * 0.9) + 0.06 * sin(i * 2.3), v = 3 * sin(i * 0.5); for (const [x, y] of Q_) P.push(x + v - z * z * 0.0012, y * h, z); } const m = Q_.length; for (let i = 0; i < n; i++) for (let k = 0; k + 1 < m; k++) { const a = i * m + k; I.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }
async function sturm(b) {
  const K = b.K, S = buehne(b), w0 = S.dazu(body(welle(), 0.2, { mat: { double: true, fluss: 1 } }), b.bahn.root), T0 = 4.2, T1 = 7.6; w0.userData.noShadow = true; w0.position.set(-175, PEGEL[0], 0); let kn = 0; const gischt = b.scope.tick(dt => { if ((kn -= dt) > 0) return; kn = 0.07; for (let q = 0; q < 5; q++) { const z = rand(-85, 85); fx.smoke(A.set(w0.position.x + 3 - z * z * 0.0012, w0.position.y + 12, z), B.set(rand(4, 9), rand(0.5, 2.5), 0), rand(1.2, 2.6), rand(1, 1.8), 0.97, 0.7); } }); S.dazu(gischt); play('k_pest_welle', { vol: 1 }); play('glocke', { vol: 0.8, rate: 0.8 }); if (K.gl) K.gl.v += 3;
  await b.riesig(true); b.ruf('Sturmflut', 'Eine Wand aus Wasser kommt vom Meer', 3.4); await b.scope.tween(T0, k => { w0.position.x = lerp(-175, -112, k); }, x => x); await b.riesig(false); b.ruf('Halt dich fest', rig.xr ? 'Greif mit beiden Händen die Griffe und lass nicht los' : 'Halt die Maustaste gedrückt, bis die Welle vorbei ist', 3);
  const y0 = K.hoch, hoehe = 3.95, W0 = b.gruppen.map(j => ({ j, y: b.wagen[j].position.y, ry: b.wagen[j].rotation.y })), rollt = b.scope.tween(T1, k => { w0.position.x = lerp(-112, 128, k); K.hoch = lerp(y0, hoehe, clamp((k - 0.22) / 0.4) ** 1.5); wasserstand(K); for (const o of W0) { const w = b.wagen[o.j], n = w.position.x < w0.position.x + 2 ? 1 : 0; o.n = damp(o.n ?? 0, n, 2.5, W.dt); const tief = max(o.y, K.hoch - 0.3); w.position.y = tief + 0.12 * o.n * sin(W.t * 1.7 + o.j); w.updateMatrixWorld(true); w._raeder(); } }, x => x);
  const r = await b.jeder(async i => {
    const T = buehne(b), w = b.wagen[i], x0 = w.seite(i), G = [-0.24, 0.24].map(x => { const m = T.dazu(body(new THREE.TorusGeometry(0.075, 0.017, 8, 18), 0.92), w); m.position.set(x0 + x, 1.1, -0.46); return m; }), text = tipp(b, T, ''); let t = 0, los = 0, nass = false; const HALT = 1.7;
    await b.scope.until(() => { const dt = W.dt; t += dt; const fest = rig.xr ? G.every(g => rig.hands.some(h => h.active && h.any && b._nah(h, g.getWorldPosition(A), 0.19))) : rig.R.any, da = w0.position.x > w.position.x - 34; if (da && !fest) los += dt; for (const g of G) g.scale.setScalar(fest ? 0.9 : 1 + 0.08 * sin(t * 4)); if (da) for (const h of rig.hands) h.buzz(fest ? 0.35 : 0.9, 30); if (!nass && w0.position.x > w.position.x - 4) { nass = true; play('platsch', { vol: 1, rate: 0.55 }); rig.iris(b.scope, false, 0.16).then(() => b.scope.wait(0.7)).then(() => rig.iris(b.scope, true, 0.5)).catch(() => {}); } text.set(fest ? 'Festhalten' : rig.xr ? 'Beide Griffe packen' : 'Maustaste halten'); return t > T1 - 0.2; }); T.ende(); return los < HALT ? 1 : 0;
  }, async () => { await b.scope.wait(T1 - 0.3); return rand01() < koennen() + 0.12 ? 1 : 0; });
  await rollt; const alt = K.z.p; K.z.p = 2; K.z.r = -1; b.neu = true; const L = beste(b, r); await b.scope.tween(2, k => { K.hoch = lerp(hoehe, PEGEL[2], k); wasserstand(K); for (const o of W0) { const w = b.wagen[o.j]; w.position.y = max(o.y, K.hoch - 0.3); w.updateMatrixWorld(true); w._raeder(); } }); S.ende(); void alt;
  for (const [j, n] of L) { const f = b.bahn.felder[b.P[j].feld], zu = !WANN[K.wege[f.weg].art].every(Boolean) && K.wege[f.weg].art !== 'kahn', q = b.bahn.kn[b.bahn.wege[f.weg].nach].raus.find(q => WANN[K.wege[q].art].every(Boolean)); if (!n) { b.ruf('Mitgerissen', b.name(j), 1.4); await K.spuelen(b, j, b.bahn.wege[q].felder[0]); await b.leben(j, -20); } else { if (zu) await K.spuelen(b, j, b.bahn.wege[q].felder[0]); else b.wagen[j].stell(b.P[j].feld); b.geld(j, 6); } } K.hoch = PEGEL[2]; wasserstand(K); await b.ansage('Die Welle ist durch', 'Es ist Flut, die Gassen sind versunken', 1.8);
}

export const EREIGNISSE = {
  ratten: { titel: 'Rattenflut', lauf: ratten }, karren: { titel: 'Leichenkarren', lauf: karren }, nachttopf: { titel: 'Achtung, oben', lauf: nachttopf }, hexe: { titel: 'Hexenprobe', lauf: hexe }, wahrsagerin: { titel: 'Die Wahrsagerin', lauf: wahrsagerin }, feuer: { titel: 'Feuer im Viertel', lauf: feuer }, gloeckner: { titel: 'Der Glöckner', lauf: gloeckner }, raeuber: { titel: 'Räuber auf den Dächern', lauf: raeuber }, sturm: { titel: 'Sturmflut', lauf: sturm },
};
export const MELDUNGEN = [
  ['pe_spring', 'Springflut', 'Zwei Runden lang springt das Wasser von ganz unten nach ganz oben und zurück', 2, async () => {}],
  ['pe_fieber', 'Fieberwelle', 'Zwei Runden lang kostet die Pest 20 Leben statt 10', 2, async () => {}],
  ['pe_ablass', 'Barmherzige Woche', 'Zwei Runden lang heilt der Pestdoktor umsonst und ohne Messer', 2, async () => {}],
];

/** Vorführung von oben: Flut, Ebbe, Seuche */
export async function vorstellung(K, b) {
  await b.riesig(true); const geh = (a, z, s) => b.scope.tween(s, k => { K.hoch = lerp(a, z, k); wasserstand(K); for (const j of b.gruppen) b.wagen[j].stell(b.P[j].feld); }); play('k_pest_schleuse', { vol: 0.7 }); b.ruf('Hochwasser', 'Jede Runde steigt oder fällt es um einen Stand. Bei Flut versinken die Gassen, und Kähne tragen dich.', 4); await geh(PEGEL[1], PEGEL[2], 2.4); await b.scope.wait(1.4); b.ruf('Ebbe', 'Ganz unten liegt der Kanalgrund trocken. An den Schleusen drehst du selbst am Wasser.', 3.6); await geh(PEGEL[2], PEGEL[0], 2.4); await b.scope.wait(1); await geh(PEGEL[0], PEGEL[K.z.p], 1.4); wasserstand(K); await b.riesig(false);
}
void leute; void aussen;
/** Nur für die Prüfung einzeln aufrufbar: Hochwasser, Schleuse, Apotheke, Ansteckung und Doktor. Nicht aufzählbar, damit sie nie als Ereignis gezogen werden */
const hin = (b, i, w, n) => { const f = b.bahn.felder[b.bahn.weg(w).felder[n]]; b.P[i].feld = f.i; b.wagen[i].stell(f.i); return f; }, voll = (b, i) => { b.P[i].coins = Math.max(b.P[i].coins, 25); };
for (const [k, lauf] of Object.entries({
  flut: async (b, i) => { const j = b.andere(i)[0]; hin(b, i, 'A-B', 3); if (j !== undefined) hin(b, j, 'A-B', 5); if (b.mein(i)) await b.riesig(false); await b.scope.wait(0.5); for (const p of [2, 1, 0, 1]) { await b.K.pegel(b, p); await b.scope.wait(0.8); } },
  schleuse: async (b, i) => { b.K.z.zu = 0; const f = hin(b, i, 'J-D', 2); if (b.mein(i)) await b.riesig(false); await b.K._schleuse(b, i, f); },
  apotheke: async (b, i) => { voll(b, i); hin(b, i, 'D-E', 1); if (b.mein(i)) await b.riesig(false); await b.K.anstecken(b, i); await b.K._apotheke(b, i); },
  doktor: async (b, i) => { voll(b, i); const f = hin(b, i, 'D-E', 5); if (b.mein(i)) await b.riesig(false); await b.K.anstecken(b, i); b.K.z.doktor = b.bahn.weg('D-E').felder[0]; b.K.doktor.stell(b.K.z.doktor); await b.scope.wait(0.6); await b.K.danach(b); await b.K.danach(b); void f; },
})) Object.defineProperty(EREIGNISSE, k, { value: { titel: k, lauf }, enumerable: false });
