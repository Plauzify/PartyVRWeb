// Leben in der Hand: Trommeln drehen, Hähne schnappen, Hülsen fliegen, Läufe rauchen nach. Wie viel noch drin ist, zeigt die Waffe selbst.
// Die Modelle tragen ihre beweglichen Teile als Abschnitte im Index (points._name = [Beginn, Anzahl, Drehpunkt]), daraus entstehen hier Teilnetze mit gemeinsamen Punkten.
import * as THREE from 'three';
import { W, v3, rand, clamp, damp, wrap, tick } from '../kern/welt.js';
import { geo, info, dress, many, point } from '../kern/modelle.js';
import { fx, Wurfgut } from '../kern/effekte.js';
import { play } from '../kern/ton.js';

const { sin, cos, abs, min, max, exp, atan2, sqrt } = Math, TAU = Math.PI * 2, A = v3(), B = v3(), C = v3(), S = v3(), QI = new THREE.Quaternion(), QA = new THREE.Quaternion(), Y = v3(0, 1, 0), Z = v3(0, 0, 1), HALB = new THREE.Quaternion().setFromAxisAngle(Y, Math.PI), KIPP = new THREE.Quaternion().setFromAxisAngle(v3(1, 0, 0), Math.PI), QF = new THREE.Quaternion();
const sm = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
/** Stoß: in a Sekunden auf 1, bis l wieder auf 0 */
const stoss = (s, a, l) => s < a ? s / a : max(0, 1 - (s - a) / (l - a)) ** 1.5;

// --- Teile ---
const SCHNITT = new Map();
function schnitt(id) {
  let S = SCHNITT.get(id); if (S) return S; const g = geo(id), ix = g.index.array, R = Object.entries(info(id).points ?? {}).filter(([k]) => k[0] === '_').map(([k, [a, n, x, y, z]]) => ({ name: k.slice(1), a, n, p: v3(x, y, z), eltern: null }));
  for (const r of R) for (const q of R) if (q !== r && q.a <= r.a && q.a + q.n >= r.a + r.n && (!r.eltern || q.n < r.eltern.n)) r.eltern = q;
  const form = (a, n, raus) => { const L = raus.slice().sort((x, y) => x.a - y.a), N = n - L.reduce((s, r) => s + r.n, 0), I = new ix.constructor(N); let at = a, o = 0; for (const r of [...L, { a: a + n, n: 0 }]) { I.set(ix.subarray(at, r.a), o); o += r.a - at; at = r.a + r.n; } return teilt(g, new THREE.BufferAttribute(I, 1)); };
  S = { koerper: form(0, ix.length, R.filter(r => !r.eltern)), teile: R.sort((x, y) => y.n - x.n) }; for (const r of R) r.geo = form(r.a, r.n, R.filter(q => q.eltern === r)); SCHNITT.set(id, S); return S;
}
const teilt = (g, index) => { const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(index); q.boundingSphere = g.boundingSphere; q.boundingBox = g.boundingBox; return q; };
/** Aus so vielen gleichen Stücken besteht der sichtbare Vorrat */
const STUECK = { pistole: 6, schrot: 2, tommy: 24, bazooka: 1, kanone: 3, armbrust: 2, saegewerfer: 3, nagler: 12, hirnblitzer: 3 };
/** Was je Schuss an Hitze in den Lauf geht, und wie stark und lange es in der Hand rüttelt */
const HITZE = { pistole: 0.5, schrot: 1, tommy: 0.12, bazooka: 1.4, kanone: 1.2, nagler: 0.05, flammenwerfer: 0.06, hirnblitzer: 0.6 };
export const RUCK = { pistole: [0.9, 70], schrot: [1, 150], tommy: [0.75, 28], bazooka: [1, 240], kanone: [1, 190], harpune: [0.7, 90], armbrust: [0.55, 45], flammenwerfer: [0.22, 60], saegewerfer: [0.8, 110], nagler: [0.6, 24], hirnblitzer: [0.7, 160], kraehenkaefig: [0.5, 130], blutspritze: [0.45, 80], voodoo: [0.6, 60], hand: [0.6, 90] };
/** So lange bleibt die leere Waffe nach dem letzten Schuss noch in der Hand, damit man sie aufklappen, rauchen und auslaufen sieht */
export const NACH = { schrot: 0.8, pistole: 0.45, tommy: 0.4, bazooka: 0.6, kanone: 0.5, saegewerfer: 0.5, flammenwerfer: 0.5, blutspritze: 0.45, hirnblitzer: 0.5, kraehenkaefig: 0.4 };
/** Winzige Teile kommen ohne eigenen Umriss aus, das spart je einen Zeichenaufruf */
const KLEIN = /^(abzug|zeiger|riegel|nuss|hebel)$/;
const FAECHER = { beil: 2, wurfmesser: 5, molotow: 1 };

// --- Hülsen ---
let gut = null, klirr = 0; const LIEGT = new THREE.Quaternion();
const huelsen = art => { gut ??= Object.fromEntries([['huelse', 40, 0.2], ['schrothuelse', 6, 0.22]].map(([id, n, dick]) => [id, new Wurfgut(id, n, { dick, feder: 0.42, dreh: 1.7, flach: LIEGT, prall: e => { if (e.v.y < -1.2 && W.t > klirr) { klirr = W.t + 0.08; play('w_huelse', { at: e.p, vol: art === 'huelse' ? 0.28 : 0.4, rate: id === 'huelse' ? rand(0.95, 1.2) : rand(0.55, 0.65), ref: 1.6 }); } } })])); return gut[art]; };

const LIVE = new Map(), LAGER = new Map(), AN = new Set(); let laeuft = false;
class Waffe {
  constructor(id) {
    this.id = id; const X = schnitt(id), g = this.g = new THREE.Group(), T = this.T = {}, netz = (q, k) => { const m = dress(q, { line: !KLEIN.test(k) }); m.frustumCulled = false; if (m.userData.line) m.userData.line.frustumCulled = false; return m; }; this.koerper = netz(X.koerper, ''); g.add(this.koerper); this.winkel = [];
    for (const r of X.teile) {
      const o = T[r.name] = new THREE.Group(), e = r.eltern, form = r.name === 'vorrat' && STUECK[id] ? teilt(r.geo, r.geo.index) : r.geo, m = netz(form, r.name); o.position.copy(r.p); if (e) o.position.sub(e.p); (e ? T[e.name] : g).add(o); m.position.copy(r.p).negate(); o.add(m); o.netz = m; o.p0 = o.position.clone(); o.vx = o.vz = 0;
      if (form !== r.geo) { this.vorrat = form; this.je = r.n / STUECK[id]; const p = geo(id).attributes.position.array, I = r.geo.index.array; for (let k = 0; k < STUECK[id]; k++) { A.set(0, 0, 0); for (let i = 0; i < this.je; i++) { const v = I[k * this.je + i] * 3; A.x += p[v]; A.y += p[v + 1]; A.z += p[v + 2]; } A.divideScalar(this.je); const q = e?.p ?? r.p; this.winkel.push([A.x - q.x, A.y - q.y, A.z - q.z]); } }
    }
    if (T.sehne) { T.sehne.position.set(0, 0.035, -0.326); T.sehne.netz.position.copy(T.sehne.position).negate(); } if (FAECHER[id]) { this.faecher = many(id, FAECHER[id]); g.add(this.faecher.group); } if (id === 'kraehenkaefig') { this.fluegel = many('kraeheFluegel', 6); T.korb.add(this.fluegel.group); }
    this.lauf = point(id, 'lauf'); this.auswurf = point(id, 'auswurf'); this.ort = v3(); this.alt = v3(); this.tempo = v3(); this.quat = new THREE.Quaternion();
  }
  /** Frisch in die Hand nehmen, mit n Schuss */
  nimm(n, o) { this.n = this.rest = n; this.H = o.hand ?? null; this.boden = o.boden; this.zeit = 0; this.s = 99; this.t = 0; this.zug = this.hitze = this.glimm = this.w = 0; this.auf = 0.4; this.kein = true; this.marken = 0; this.schussT = -1; this.dreh = null; this.vor = 9; this.funk = 0; this.koerper.visible = true; this.g.visible = true; for (const k in this.T) { const o = this.T[k]; o.visible = true; o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.position.copy(o.p0); if (k === 'sehne') o.position.set(0, 0.035, -0.326); o.vx = o.vz = 0; } this.koerper.scale.setScalar(1); this.koerper.position.set(0, 0, 0); this.koerper.rotation.set(0, 0, 0); this.zeig(n); this.g.position.set(0, 0, 0); this.g.quaternion.identity(); this.g.scale.setScalar(1); this.schritt(0); return this; }
  /** Einmal je Laden erledigen: erst wenn s Sekunden seit dem Schuss um sind */
  einmal(k, wann) { if (!wann || this.marken & (1 << k)) return false; this.marken |= 1 << k; return true; }
  zeig(k) { this.vorrat?.setDrawRange(0, clamp(Math.ceil(k), 0, STUECK[this.id]) * this.je); }
  /** Punkt des Modells in der Welt */
  welt(p, out) { return out.copy(p).applyQuaternion(this.quat).multiplyScalar(this.k ?? 1).add(this.ort); }
  /** Schuss: v ist die Flugrichtung. Bei Schrot kommt das achtmal im selben Bild, gezählt wird einmal */
  los(v) {
    if (this.schussT === W.t) return; this.schussT = W.t; this.rest--; this.s = 0; this.marken = 0; this.zug = 1; this.auf = 1; this.hitze = min(1.6, this.hitze + (HITZE[this.id] ?? 0)); this.lage(); const D = C.copy(v).normalize(); LOS[this.id]?.(this, D);
  }
  lage() { this.g.updateWorldMatrix(true, false); this.g.matrixWorld.decompose(this.ort, this.quat, S); this.k = S.x; }
  huelse(art, s, seit = 1) { const p = this.welt(this.auswurf, A); B.set(seit * rand(1.1, 1.7), rand(1.3, 2.1), rand(0.1, 0.7)).applyQuaternion(this.quat); huelsen(art).wirf(p, B, s, this.boden?.(p.x, p.z, p.y - 0.8) ?? p.y - 1.3, 5); }
  /** Teil hängt wie an einem Ring und schwingt nach. hoch: steht stattdessen nach oben, wie eine Flamme */
  lot(o, hart, zaeh, dt, hoch = 1, grenze = 0.9) { const zx = clamp(atan2(-S.z, -S.y) + this.lv.z * 0.35 * hoch, -grenze, grenze), zz = clamp(atan2(S.x, -S.y) - this.lv.x * 0.35 * hoch, -grenze, grenze); o.vx += ((zx - o.rotation.x) * hart - o.vx * zaeh) * dt; o.vz += ((zz - o.rotation.z) * hart - o.vz * zaeh) * dt; o.rotation.x += o.vx * dt; o.rotation.z += o.vz * dt; }
  /** Trommel so stellen, dass der nächste Schuss oben liegt */
  trommel(achse, k, dt) { const w = this.winkel[clamp(k, 0, this.winkel.length - 1)], z = achse === 'z' ? Math.PI / 2 - atan2(w[1], w[0]) : -atan2(w[2], w[1]); this.dreh = this.dreh === null ? z : this.dreh + wrap(z - this.dreh) * (1 - exp(-24 * dt)); return this.dreh - 5 * (1 - sm(0, 0.4, this.zeit)); }
  schritt(dt) {
    this.zeit += dt; this.s += dt; this.t += dt; this.lage(); if (dt > 0) { this.tempo.lerp(A.copy(this.ort).sub(this.alt).divideScalar(dt).clampLength(0, 5), this.kein ? 0 : 1 - exp(-14 * dt)); this.kein = false; } this.alt.copy(this.ort);
    QI.copy(this.quat).invert(); S.set(0, -1, 0).applyQuaternion(QI); this.lv = LV.copy(this.tempo).applyQuaternion(QI); if (FAECHER[this.id] && !this.koerper.visible && this.rest > 0 && this.s > 0.4) { this.koerper.visible = true; this.vor = 0; } this.zug = damp(this.zug, this.H?.held && this.rest > 0 ? 1 : 0, 26, dt); if (this.T.abzug) this.T.abzug.rotation.x = -0.42 * this.zug;
    TAKT[this.id]?.(this, this.T, dt); this.hitze = max(0, this.hitze - dt * 0.6); this.glimm -= dt; if (this.hitze > 0.12 && this.s > 0.13 && this.glimm <= 0 && this.id !== 'flammenwerfer') { this.glimm = 0.075; const h = min(1, this.hitze); fx.smoke(this.welt(this.lauf, A), B.set(rand(-0.03, 0.03), 0.3 + 0.15 * h, rand(-0.03, 0.03)), 0.022 + 0.03 * h, 1.1, 0.82, 0.34 * h); }
  }
}
const LV = v3();

// --- Bewegungen im Bild: L Waffe, T Teile ---
const TAKT = {
  pistole(L, T, dt) { T.trommel.rotation.z = L.trommel('z', L.rest - 1, dt); T.hahn.rotation.x = L.rest > 0 ? -0.95 * (1 - sm(0.06, 0.22, L.s)) - 0.18 * L.zug * sm(0.2, 0.26, L.s) : -0.95; },
  schrot(L, T, dt) { const zu = 1 - sm(0.06, 0.28, L.zeit), auf = L.rest > 0 ? 0 : sm(0.26, 0.46, L.s); T.lauf.rotation.x = -0.66 * max(zu, auf) + 0.05 * stoss(L.s, 0.02, 0.2); T.hebel.rotation.y = 0.55 * max(zu, auf); T.hahnR.rotation.x = L.rest < L.n ? -0.8 : -0.8 * zu; T.hahnL.rotation.x = L.rest > 0 ? 0 : -0.8; if (L.rest <= 0 && L.einmal(0, L.s > 0.4)) { L.zeig(0); play('w_mech', { at: L.ort, vol: 0.6 }); L.H?.buzz(0.4, 30); L.huelse('schrothuelse', 0.075, 0.5); L.huelse('schrothuelse', 0.075, -0.35); fx.smoke(L.welt(L.auswurf, A), B.set(0, 0.5, 0), 0.05, 1.1, 0.8, 0.5); } },
  tommy(L, T, dt) { T.trommel.rotation.z = L.trommel('z', L.rest - 1, dt); T.riegel.position.z = T.riegel.p0.z + 0.03 * stoss(L.s, 0.014, 0.075); },
  bazooka(L, T, dt) { L.lot(T.zunge, 70, 5, dt, 1, 0.6); },
  kanone(L, T) { T.hahn.rotation.x = L.rest > 0 ? -0.85 * (1 - sm(0.3, 0.52, L.s)) : -0.85; if (L.rest > 0 && L.rest < L.n && L.einmal(0, L.s > 0.5)) { play('w_mech', { at: L.ort, vol: 0.5, rate: 0.8 }); L.H?.buzz(0.25, 20); } },
  harpune(L, T, dt) { const neu = L.s > 0.42; T.pfeil.visible = L.rest > 0 && neu; T.pfeil.position.z = T.pfeil.p0.z + 0.16 * (1 - sm(0.42, 0.66, L.s)); T.ersatz.visible = L.rest > 1 || (L.rest === 1 && !neu); L.w = damp(L.w, L.rest > 0 && L.s > 0.5 && L.s < 0.95 ? -16 : 0, 3.2, dt); T.rolle.rotation.x += L.w * dt; if (L.rest > 0 && L.rest < L.n && L.einmal(0, L.s > 0.62)) { play('w_mech', { at: L.ort, vol: 0.5 }); L.H?.buzz(0.3, 25); } },
  armbrust(L, T) { const lad = L.rest < L.n, z = L.rest > 0 ? lad ? sm(0.32, 0.72, L.s) : sm(0.02, 0.32, L.zeit) : 0, k = 0.1 + 0.9 * z + (lad ? 0.07 * sin(L.s * 95) * exp(-L.s * 9) : 0); T.sehne.scale.set(1, k, k); T.nuss.rotation.x = -0.9 * (1 - z); T.bolzen.visible = L.rest > 0 && (!lad || L.s > 0.5); T.bolzen.position.z = T.bolzen.p0.z + (lad ? 0.14 * (1 - sm(0.5, 0.72, L.s)) : 0); L.zeig(L.rest - (lad && L.s < 0.5 ? 0 : 1)); if (L.rest > 0 && lad && L.einmal(0, L.s > 0.32)) { play('w_spann', { at: L.ort, vol: 0.6 }); L.H?.buzz(0.25, 300); } },
  saegewerfer(L, T, dt) { const da = L.rest > 0 && L.s > 0.18, e = 1 - sm(0.18, 0.46, L.s); L.w = damp(L.w, da ? L.H?.held ? 70 : 24 : 0, da ? 4 : 2, dt); T.blatt.visible = da; T.blatt.rotation.y -= L.w * dt; T.blatt.position.set(T.blatt.p0.x, T.blatt.p0.y - 0.05 * e, T.blatt.p0.z + 0.1 * e); T.zahn1.rotation.x += L.w * 0.25 * dt; T.zahn2.rotation.x -= L.w * 0.25 * 11 / 8 * dt; L.zeig(L.rest - (da ? 1 : 0)); if (L.rest > 0 && L.rest < L.n && L.einmal(0, L.s > 0.44)) { play('w_mech', { at: L.ort, vol: 0.5, rate: 1.2 }); L.H?.buzz(0.3, 25); } },
  nagler(L, T, dt) { const k = L.rest * 12 / max(12, L.n); T.trommel.rotation.x = L.trommel('x', Math.ceil(k) - 1, dt); T.schlitten.position.z = T.schlitten.p0.z + 0.024 * stoss(L.s, 0.012, 0.09); L.zeig(k); },
  hirnblitzer(L, T, dt) { const p = 1 + 0.022 * sin(L.t * 3.4) + 0.05 * L.zug + 0.16 * stoss(L.s, 0.03, 0.55); T.hirn.scale.set(p, 2 - p, p); T.birne.scale.setScalar(1 + 0.5 * stoss(L.s, 0.02, 0.4)); L.w = damp(L.w, 1.6 + 9 * L.zug, 3, dt); T.krallen.rotation.z += L.w * dt; if (L.s > 0.14 && L.s < 0.7 && L.rest > 0 && (L.funk -= dt) <= 0) { L.funk = 0.1; for (let i = 0; i < 2; i++) { const a = T.krallen.rotation.z + Math.PI / 2 + i * TAU / 3; K1.set(cos(a) * 0.014, 0.045 + sin(a) * 0.014, -0.463); K2.set(cos(a + TAU / 3) * 0.014, 0.045 + sin(a + TAU / 3) * 0.014, -0.463); fx.strich(L.welt(K1, A), L.welt(K2, B), 0.004, 0.12, 1, 0.9); } } },
  kraehenkaefig(L, T, dt) {
    L.lot(T.korb, 46, 3.2, dt); L.auf = damp(L.auf, L.H?.held ? 0.7 : 0.12, 1.8, dt); for (let k = 0; k < 3; k++) {
      const o = T['kraehe' + k], da = k < L.rest; o.visible = da; if (da) { o.rotation.set(0.12 * sin(L.t * 2.1 + k * 2), 0.5 * sin(L.t * 0.7 + k * 2.4) + 0.5 * L.auf * sin(L.t * 7 + k), 0.3 * L.auf * sin(L.t * 17 + k * 2)); o.position.copy(o.p0); o.position.y += 0.014 * L.auf * abs(sin(L.t * 9 + k)); }
      for (let q = 0; q < 2; q++) { const a = (0.25 + 1.1 * L.auf * (0.5 + 0.5 * sin(L.t * 24 + k * 2))) * (q ? 1 : -1); QA.setFromAxisAngle(Y, HOCH[k]); QF.copy(o.quaternion).multiply(QA).multiply(QA.setFromAxisAngle(Z, a)).multiply(q ? KIPP : HALB); A.set(0, 0.036, -0.004).applyQuaternion(o.quaternion).add(o.position); L.fluegel.set(k * 2 + q, A, QF, da ? 0.24 : 0.0001); }
    }
  },
  blutspritze(L, T, dt) { L.stand = L.zeit < 0.05 ? L.rest / L.n : damp(L.stand, max(0, L.rest / L.n), 9, dt); T.blut.scale.z = max(0.001, L.stand); T.blut.visible = L.stand > 0.02; T.kolben.position.z = T.kolben.p0.z - (1 - L.stand) * 0.113; },
  flammenwerfer(L, T, dt) { const f = L.rest / L.n, an = L.s < 0.12; L.stand = L.zeit < 0.05 ? f : damp(L.stand, f, 8, dt); T.zeiger.rotation.y = (1 - L.stand) * 4.1 + (an ? 0.06 * sin(L.t * 41) : 0); L.w = damp(L.w, an || L.zug > 0.5 ? 1 : 0, 14, dt); T.kiefer.rotation.x = -0.4 * L.w + 0.02 * sin(L.t * 47) * L.w; if (!an && L.rest > 0 && (L.funk -= dt) <= 0) { L.funk = 0.055; fx.flamme(L.welt(L.lauf, A), B.set(0, 0.22, 0), 0.016, 0.2); } if (L.rest <= 0 && L.einmal(0, L.s > 0.1)) fx.puff(L.welt(L.lauf, A), 4, 0.05, 0.3); },
  voodoo(L, T, dt) { for (let k = 0; k < 4; k++) { const o = T['nadel' + k], a = 0.05 + min(0.3, L.tempo.length() * 0.09) + 0.5 * stoss(L.s, 0.02, 0.6); o.rotation.set(a * sin(L.t * 11 + k * 1.7), 0, a * cos(L.t * 13 + k * 2.3)); } T.nadel0.visible = L.rest > 0; const p = 1 - 0.14 * stoss(L.s, 0.04, 0.5) - 0.05 * L.zug; L.koerper.scale.set(2 - p, p, 2 - p); },
  dynamit(L, T, dt) { const k = max(0.12, 1 - L.zeit / 15); T.schnur.scale.y = k; ZUNDER.set(0.01 * k, 0.08 + 0.088 * k, 0); if (L.koerper.visible && (L.funk -= dt) <= 0) { L.funk = 0.05; fx.sparks(L.welt(ZUNDER, A), 2, 0.012, 1, 0.9); if (Math.random() < 0.4) fx.smoke(A, B.set(0, 0.4, 0), 0.02, 0.8, 0.75, 0.4); } T.schnur.visible = L.koerper.visible; },
  molotow(L, T, dt) { L.lot(T.flamme, 90, 7, dt, -1, 1.1); const p = 1 + 0.1 * sin(L.t * 9) + 0.06 * sin(L.t * 23); T.flamme.scale.set(2 - p, p, 2 - p); T.flamme.visible = L.koerper.visible; if (L.koerper.visible && (L.funk -= dt) <= 0) { L.funk = 0.12; fx.flamme(L.welt(DOCHT, A), B.set(0, 0.4, 0), 0.022, 0.3); } faechern(L, 0.034, -0.005, 0.035, 0, -0.16); T.flamme.position.copy(T.flamme.p0).applyQuaternion(L.koerper.quaternion).add(L.koerper.position); },
  beil(L) { faechern(L, -0.016, -0.012, 0.012, 0.3, 0); }, wurfmesser(L) { faechern(L, -0.007, -0.006, 0.004, 0.17, 0); },
  magnet(L, T) { const a = 0.1 * L.zug + 0.35 * stoss(L.s, 0.03, 0.4); T.muenzen.rotation.set(a * 0.35 * sin(L.t * 37), a * 0.6 * sin(L.t * 29), a * 0.3 * sin(L.t * 43)); T.muenzen.position.y = T.muenzen.p0.y - 0.004 * a * abs(sin(L.t * 31)); },
  falle(L, T) { const a = 0.05 * sin(L.t * 2.3) + min(0.25, L.tempo.length() * 0.06); T.backeA.rotation.x = -a; T.backeB.rotation.x = a; },
};
const HOCH = [0, 1, 2].map(k => (90 - k * 120) * Math.PI / 180), K1 = v3(), K2 = v3(), ZUNDER = v3(), DOCHT = v3(0.004, 0.135, 0.002);
/** Der Rest der Wurfwaffen steckt aufgefächert hinter der vorderen */
function faechern(L, x, y, z, ry, rz) { const m = FAECHER[L.id], da = L.koerper.visible, n = min(m, L.rest - (da ? 1 : 0)), e = 1 - sm(0, 0.14, L.vor); if (da) { L.koerper.position.set(x * e, y * e, z * e); L.koerper.rotation.set(0, ry * e, rz * e); } L.vor = da ? L.vor + W.dt : 0; for (let k = 0; k < m; k++) { QA.setFromEuler(EU.set(0, ry * (k + 1), rz * (k + 1))); L.faecher.set(k, A.set(x, y, z).multiplyScalar(k + 1), QA, 1); } L.faecher.group.visible = n > 0; L.faecher.nur(max(0, n)); }
const EU = new THREE.Euler();

// --- Schuss: D Flugrichtung ---
const feuer = (L, D, l, b) => { L.welt(L.lauf, A); fx.stich(A, D, l, b); return A; };
const LOS = {
  pistole(L, D) { L.zeig(L.rest); feuer(L, D, 0.24, 0.09); },
  schrot(L, D) { feuer(L, D, 0.5, 0.2); for (let i = 0; i < 6; i++) fx.smoke(L.welt(L.lauf, A), B.copy(D).multiplyScalar(rand(1.5, 4)).add(ZF.set(rand(-0.5, 0.5), rand(-0.3, 0.6), rand(-0.5, 0.5))), 0.07, 0.9, 0.8, 0.55); },
  tommy(L, D) { L.zeig(L.rest); feuer(L, D, rand(0.16, 0.24), 0.08); L.huelse('huelse', 0.034); },
  bazooka(L, D) { L.zeig(0); L.T.zunge.vx -= 7; L.T.zunge.vz += rand(-4, 4); feuer(L, D, 0.4, 0.22); L.welt(point('bazooka', 'heck'), K1); K2.copy(D).negate(); fx.stich(K1, K2, 0.75, 0.34); for (let i = 0; i < 9; i++) fx.smoke(K1, B.copy(K2).multiplyScalar(rand(1.5, 5)).add(ZF.set(rand(-0.6, 0.6), rand(-0.2, 0.8), rand(-0.6, 0.6))), 0.13, 1.3, 0.7, 0.6); },
  kanone(L, D) { L.zeig(L.rest); L.welt(point('kanone', 'pfanne'), K1); fx.sparks(K1, 7, 0.018, 1, 2); fx.puff(K1, 3, 0.05, 0.75); feuer(L, D, 0.45, 0.24); for (let i = 0; i < 6; i++) fx.smoke(L.welt(L.lauf, A), B.copy(D).multiplyScalar(rand(1, 3)).add(ZF.set(rand(-0.4, 0.4), rand(-0.2, 0.7), rand(-0.4, 0.4))), 0.1, 1.2, 0.75, 0.6); },
  harpune(L, D) { L.w = 46; fx.smoke(L.welt(L.lauf, A), B.copy(D).multiplyScalar(1.4), 0.06, 0.6, 0.95, 0.5); },
  nagler(L) { fx.smoke(L.welt(L.lauf, A), B.set(0, 0.3, 0), 0.02, 0.35, 0.95, 0.35); },
  hirnblitzer(L, D) { L.zeig(L.rest); L.w = 30; fx.ring(L.welt(L.lauf, A), 0.07, 0.16); fx.glanz(A, 0.1, 4, 0.05); void D; },
  saegewerfer(L) { L.w = 60; fx.sparks(L.welt(L.lauf, A), 9, 0.018, 1, 3.4); },
  kraehenkaefig(L, D) { for (let i = 0; i < 5; i++) fx.splitter(L.welt(L.lauf, A), D, 1, 0.012, 0.06, undefined, 1); },
  blutspritze(L, D) { fx.schwall(L.welt(L.lauf, A), D, 4, 0.02, undefined, 2, 0.3); },
  hand(L) { L.koerper.visible = false; fx.puff(L.ort, 4, 0.05, 0.8); }, beil: fort, wurfmesser: fort, molotow: fort, dynamit: fort, leim: fort, amboss: fort, falle(L) { fort(L); L.T.backeA.visible = L.T.backeB.visible = false; },
};
const ZF = v3(); function fort(L) { L.koerper.visible = false; }

/** Waffe id mit n Schuss für Platz von. o.hand: eigene Hand (für Abzug und Vibration), o.boden(x, z, y): Bodenhöhe. Ergebnis hat g (in die Hand geben), los(Richtung) */
export function belebt(von, id, n, o = {}) {
  let L = LAGER.get(id); if (!L) LAGER.set(id, L = []); let w = L.find(x => !x.g.parent); if (!w) L.push(w = new Waffe(id)); w.g.userData.noBeam = !!o.hand; w.nimm(n, o); LIVE.set(von, w); AN.add(w);
  if (id === 'schrot') play('w_mech', { at: w.ort, vol: 0.45, delay: 0.14 }); else if (id === 'armbrust') play('w_spann', { at: w.ort, vol: 0.4 }); else if (id === 'pistole') play('w_mech', { at: w.ort, vol: 0.35, delay: 0.24, rate: 1.3 });
  if (!laeuft) { laeuft = true; tick(dt => { for (const w of AN) if (w.g.parent) w.schritt(dt); else if (w.zeit > 0) AN.delete(w); else w.zeit += 1e-6; }); } return w;
}
/** Lebende Waffe von Platz von, falls er gerade eine in der Hand hat */
export const lebt = von => { const w = LIVE.get(von); return w?.g.parent ? w : null; };
export { sm, stoss };
