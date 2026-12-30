// Kulisse der Endstation und alles, was sich darin von selbst bewegt.
import * as THREE from 'three';
import { W, v3, clamp, damp, lerp, rand } from '../../kern/welt.js';
import { make, many, has, point, Batch } from '../../kern/modelle.js';
import { solid, body } from '../../kern/kulisse.js';
import { fx } from '../../kern/effekte.js';
import { play } from '../../kern/ton.js';
import { LINIE, TOT } from './endstation-gleis.js';
import { zweifach } from './endstation-zug.js';

const { sin, cos, atan2, hypot, PI, max, min, abs, sign } = Math, OBEN = v3(0, 1, 0), EINS = v3(1, 1, 1);
const A = v3(), B = v3(), C = v3(), D = v3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ');
/** Matrix aus Ort, Drehung (YXZ) und Größe */
const lage = (p, x = 0, y = 0, z = 0, s = 1) => M.compose(p, Q.setFromEuler(E.set(x, y, z)), typeof s === 'number' ? C.setScalar(s) : s);
/** Matrix, deren z-Achse von a nach b zeigt */
const X_ = v3(), Y_ = v3(), Z_ = v3(), strahl = (a, b) => { Z_.subVectors(b, a).normalize(); X_.crossVectors(OBEN, Z_).normalize(); Y_.crossVectors(Z_, X_); return M.makeBasis(X_, Y_, Z_).setPosition(a); };
const BP = 5.7; // Länge eines Bahnsteigstücks

/** Bewegliche Teile, die nur in Reichweite gezeichnet werden */
class Naehe {
  constructor() { this.l = []; this.u = []; this.t = 0; }
  dazu(g, p, r) { this.l.push([g, p, r]); return g; }
  /** Tuschekontur nur, solange eine der Stellen näher als r ist. was: Körper oder Schar */
  umriss(was, orte, r) { const m = was.group ? [was.group.children[1]] : [...(was.isMesh ? [was] : was.children)].map(q => q.userData.line).filter(Boolean); if (m[0]) this.u.push([m, orte, r]); return was; }
  takt(dt, riese) { if ((this.t -= dt) > 0) return; this.t = 0.2; W.camera.getWorldPosition(A); for (const [g, p, r] of this.l) g.visible = hypot(p.x - A.x, p.z - A.z) < (riese ? r * 1.7 : r); for (const [M_, P, r] of this.u) { const an = P.some(p => hypot(p.x - A.x, p.z - A.z) < r); for (const m of M_) m.visible = an; } }
}
/** Mehrere gleiche Körper mit richtiger Hülle, damit sie außer Sicht nichts kosten */
const viele = (h, id, n, p, r, o) => { const q = many(id, n, o), s = new THREE.Sphere(p.clone(), r); for (const m of q.group.children) { m.frustumCulled = true; m.boundingSphere = s; } h.add(q.group); return q; };
const pupille = () => { const g = new THREE.SphereGeometry(0.46, 18, 10); g.scale(1, 1, 0.28); return solid(g, 0.02, { gloss: 0.9 }); };

/** Das Stellwerk: steht auf vier Beinen, dreht sich nach dem Zug und stapft dabei */
class Stellwerk {
  constructor(K, h, x, z) {
    const y = h.bahn.hoehe(x, z); this.m = v3(x, y, z); this.gier = 0.6; this.hoch = 8.3; this.t = 0; this.lid = 0.3; this.g = new THREE.Group(); this.haus = zweifach('es_stellwerk'); this.g.add(this.haus); h.g.add(this.g); h.haelt(this.haus, 'es_stellwerk');
    this.lider = many('es_stellwerk_lid', 2); this.g.add(this.lider.group); this.pup = many(pupille(), 2, { line: false }); this.g.add(this.pup.group); this.bo = viele(h.g, 'es_bein_o', 4, this.m, 17); this.bu = viele(h.g, 'es_bein_u', 4, this.m, 17);
    this.fuss = [0, 1, 2, 3].map(i => { const p = this._soll(i, v3()); p.y = h.bahn.hoehe(p.x, p.z); return p; }); this.bahn = h.bahn; this.schritt = null; this.augen = ['augeL', 'augeR'].map(k => point('es_stellwerk', k)); this.blick = [0, 0]; this.ziel = v3(-43, 0, 15); this.rauch = 0; this.neig = 0;
  }
  _soll(i, aus) { const a = this.gier + PI / 4 + i * PI / 2; return aus.set(this.m.x + sin(a) * 8.2, 0, this.m.z + cos(a) * 8.2); }
  leb(dt, t, zug, auge) {
    this.haus.fern(this.g.position.distanceTo(auge) > 24); this.t += dt; this.ziel.lerp(zug, 1 - Math.exp(-1.2 * dt)); const soll = atan2(this.ziel.x - this.m.x, this.ziel.z - this.m.z); let d = soll - this.gier; d = atan2(sin(d), cos(d)); this.gier += clamp(d, -0.34 * dt, 0.34 * dt);
    const nah = clamp(1 - (hypot(zug.x - this.m.x, zug.z - this.m.z) - 14) / 16); this.neig = damp(this.neig, nah, 1.2, dt);
    const g = this.g, h = this.hoch - 1.5 * this.neig + 0.13 * sin(t * 0.9); g.position.set(this.m.x + 0.16 * sin(t * 0.45), this.m.y + h, this.m.z + 0.16 * cos(t * 0.37)); g.rotation.set(0.05 + 0.2 * this.neig + 0.014 * sin(t * 0.9), this.gier, 0.022 * sin(t * 0.45), 'YXZ'); g.updateMatrixWorld(true);
    // Ein Fuß nach dem anderen sucht seinen neuen Stand
    if (!this.schritt) { let b = -1, m = 2.3; for (let i = 0; i < 4; i++) { const q = hypot(this._soll(i, A).x - this.fuss[i].x, A.z - this.fuss[i].z); if (q > m) { m = q; b = i; } } if (b >= 0) { const nach = this._soll(b, v3());
      nach.x += clamp(d, -0.5, 0.5) * cos(this.gier + PI / 4 + b * PI / 2) * 4; nach.z -= clamp(d, -0.5, 0.5) * sin(this.gier + PI / 4 + b * PI / 2) * 4; nach.y = this.bahn.hoehe(nach.x, nach.z); this.schritt = { i: b, k: 0, von: this.fuss[b].clone(), nach }; } }
    else { const s = this.schritt, f = this.fuss[s.i]; s.k = min(1, s.k + dt / 1.15); const k = s.k * s.k * (3 - 2 * s.k); f.lerpVectors(s.von, s.nach, k); f.y += 1.9 * sin(k * PI);
      if (s.k >= 1) { this.schritt = null; const e = f.distanceTo(auge); if (e < 60) { play('k_endstation_schritt', { at: f, vol: 0.7, ref: 8 }); fx.puff(A.copy(f).setY(f.y + 0.2), 7, 0.6); } } }
    for (let i = 0; i < 4; i++) {
      const a = PI / 4 + i * PI / 2; A.set(sin(a) * 2.7, -0.75, cos(a) * 2.3).applyMatrix4(g.matrixWorld); const f = this.fuss[i], U = 6, V = 11.5; B.subVectors(f, A); const L = min(U + V - 0.1, B.length()); B.normalize(); const w = Math.acos(clamp((U * U + L * L - V * V) / (2 * U * L), -1, 1));
        C.copy(OBEN).addScaledVector(B, -OBEN.dot(B)).normalize(); D.copy(A).addScaledVector(B, cos(w) * U).addScaledVector(C, sin(w) * U); this.bo.set(i, strahl(A, D)); this.bu.set(i, strahl(D, f));
    }
    const blinz = max(0, 1 - abs((t * 0.17) % 1 - 0.5) * 60); this.lid = damp(this.lid, blinz > 0 ? 1 : 0.18 + 0.12 * sin(t * 0.3) - 0.2 * this.neig, 14, dt); A.copy(this.ziel).setY(this.m.y + 2); g.worldToLocal(A);
      const px = clamp(A.x / max(6, A.z), -0.8, 0.8), py = clamp((A.y - 2.7) / max(8, hypot(A.x, A.z)), -0.8, 0.5); this.blick[0] = damp(this.blick[0], px, 3, dt); this.blick[1] = damp(this.blick[1], py, 3, dt);
    this.augen.forEach((p, i) => { this.pup.set(i, A.copy(p).add(B.set(this.blick[0] * 0.62, this.blick[1] * 0.62, 0.04))); this.lider.set(i, lage(A.copy(p).add(B.set(0, 0, 0.0)), 0, 0, 0, B.set(1, 1, 1)).multiply(HILF.makeRotationX(lerp(-0.95, 0.35, this.lid)))); });
    if ((this.rauch -= dt) < 0) { this.rauch = 1.5; fx.smoke(g.localToWorld(A.copy(point('es_stellwerk', 'rauch'))), B.set(0.3, 0.8, 0.1), 0.6, 3.4, 0.35, 0.5); }
  }
}
const HILF = new THREE.Matrix4();

export function bauen(K, h) {
  const { setz, g, bahn, r } = h, nah = K.nah = new Naehe(), y0 = (x, z) => bahn.hoehe(x, z), an = (id, x, z, ry = 0, s = 1, y = null) => setz(id, x, z, ry, s, y);
  halle(K, h, an); schuppen(K, h, an); viadukt(K, h);
  // Bahnsteige an den anderen fünf Halten: zwischen Straße und Gleis, sonst auf der freien Seite
  K.steige = {}; for (const [k, H] of Object.entries(K.HALT)) { if (k === 'H') continue; const f = bahn.felder[H.f], l = hypot(f.dir.x, f.dir.z), dx = f.dir.x / l, dz = f.dir.z / l; let best = null;
    for (const s of [1, -1]) for (const q of [5.2, 6.2, 7.4]) for (const v of [0, 3, -3, 6, -6]) { const x = f.pos.x + dz * s * q + dx * v, z = f.pos.z - dx * s * q + dz * v, eck = [-1, 0, 1].map(e => [x + dx * e * 5.2, z + dz * e * 5.2]),
    gl = min(...eck.flatMap(([a, b]) => Object.values(LINIE).map(L => L.nah(a, b).d))), st = min(...eck.map(([a, b]) => bahn.abstand(a, b))); if (gl < 3.1 || st < 4.75) continue; const wert = abs(v) + abs(q - 5.2) * 2 + LINIE[H.seg].nah(x, z).d * 0.35;
    if (!best || wert < best.wert) best = { wert, x, z, s }; } if (!best) { console.warn('Kein Platz für Bahnsteig', k); continue; }
    const ry = atan2(dx, dz), y = y0(best.x, best.z) - 0.02; for (const e of [-0.5, 0.5]) { an('es_bahnsteig', best.x + dx * e * BP, best.z + dz * e * BP, ry, 1, y); an('es_dach', best.x + dx * e * BP, best.z + dz * e * BP, ry, 1, y + 0.86);
      } an('bank', best.x + dx * 1.4, best.z + dz * 1.4, atan2(-dz * best.s, dx * best.s), 1.1, y + 0.87); an('es_koffer' + (k.charCodeAt(0) % 2), best.x - dx * 2.6, best.z - dz * 2.6, ry + 0.7, 1, y + 0.87); K.steige[k] = v3(best.x, y + 0.87, best.z); h.belege(best.x, best.z, 6); }
  signale(K, h, an); schranken(K, h); hebel(K, h);
  // Kohlenhof: Bekohlungsturm über dem Gleis, Halden, Öfen, Wasserkräne
  { const l = LINIE.so, n = l.nah(-14.5, 50.4), a = l.ort(n.s - 2, v3()), b = l.ort(n.s + 2, v3()); an('es_bekohlung', (a.x + b.x) / 2, (a.z + b.z) / 2, atan2(b.x - a.x, b.z - a.z) + PI, 1, n.y + 0.1); }
  for (const [x, z, s, ry] of [[-10, 40.5, 1.05, 0.4], [14, 37, 0.62, 2], [-20.5, 40.5, 0.8, 3.6], [28.5, 25.6, 0.6, 1.2], [8.5, 26, 0.85, 4]]) if (bahn.abstand(x, z) > 3.4 + 2.6 * s) { an('es_kohlenberg', x, z, ry, s); h.belege(x, z, 4 * s); }
  for (const [w, k] of [['P-A', 2], ['K-P', 0]]) { const o = h.seite(bahn.felder[bahn.weg(w).felder[k]], 'es_ofen', 5.4, 0); if (o) h.rauch(v3(o.x, y0(o.x, o.z) + 5.9, o.z), 1.2); }
  for (const [w, k] of [['B-C', 2], ['F-G', 3]]) h.seite(bahn.felder[bahn.weg(w).felder[k]], 'es_mission', 5.6, 0); h.seite(bahn.felder[bahn.weg('P-A').felder[8]], 'es_kofferberg', 5.8, 0);
  an('es_wasserturm', -31.5, 2.5, 1.0, 1); h.belege(-31.5, 2.5, 5);
  friedhof(K, h, an); rangier(K, h, an); geisterstrecke(h, an);
  K.werk = new Stellwerk(K, h, 7, 4.5); h.belege(7, 4.5, 9); K.kran = kran(K, h, 18, 32); draisine(K, h); hallenleben(K, h); wasserkraene(K, h);
  wartende(K, h, nah); masten(K, h); horizont(h);
  // Konturen in der Ferne sieht niemand, sie kosten aber je einen Zeichenaufruf
  const S = K.werk; for (const [was, P, r] of [[S.bo, [S.m], 34], [S.bu, [S.m], 34], [S.lider, [S.m], 24], [S.haus, [S.m], 44], [K.fluegel, K.signal, 18], [K.hebelarm, K.hebel.map(q => q.p), 18], [K.kraene, K.wasser.map(q => q.p), 18], [K.baeume, K.arme.map(q => q.a), 26],
    [K.kran.greif, [K.kran.m], 34], [K.kran.arm, [K.kran.m], 36], [K.kofferzug, [v3(-48, 0, -4)], 26], [K.draisine.g, [K.draisine.g.position], 26], [K.draisine.leute, [K.draisine.g.position], 26], [K.schaffner.g, [K.schaffner.g.position], 24], [K.scheibe, [K.scheibe.position], 28], [K.hand, [K.hand.position], 26]]) nah.umriss(was, P, r);
}
/** Bahnhofshalle: Front mit Uhr, sechs Joche, durchgebissene Rückwand, Bahnsteig in der Mitte */
function halle(K, h, an) {
  const X = -49.5, Z = 13; an('es_halle_front', X, Z, 0, 1, 0); for (let i = 0; i < 6; i++) an('es_halle_joch', X, Z - 3.6 - i * BP, 0, 1, 0); an('es_halle_heck', X, Z - 0.9 - 6 * BP, 0, 1, 0);
  for (let i = 0; i < 5; i++) for (const x of [-46.4, -49.2]) an('es_bahnsteig', x, Z - 4.4 - i * BP, 0, 1, 0); for (const z of [-15.3, -9.6, -1.2]) an('bank', -47.6, z, z < -10 ? PI / 2 : -PI / 2, 1.15, 0.87);
  an('es_kofferberg', -48.0, -18.2, 0.4, 0.92, 0.87); an('es_koffer0', -50.0, 4.8, 0.5, 1, 0.87); an('es_koffer1', -50.0, -12.6, 1.4, 1, 0.87); an('es_koffer0', -45.6, -6.2, 2.1, 1, 0.87);
  for (const [x, z] of [[-43, 1.5], [-55, -13]]) an('kronleuchter', x, z, 0, 2.1, 13.6 - 0.4 * (x < -50)); h.belege(X, -4, 14);
}
/** Rundschuppen um die Drehscheibe, dahinter schlafen drei Loks */
function schuppen(K, h, an) {
  const T = h.bahn.kn.T.p, y = T.y - 0.16, W0 = PI / 2, g = 26 * PI / 180; an('es_schuppen_tor', T.x, T.z, W0, 1, y); for (let i = 1; i < 5; i++) an('es_schuppen_box', T.x, T.z, W0 + i * g, 1, y); an('es_schuppen_wand', T.x, T.z, W0 - g / 2, 1, y);
    an('es_schuppen_wand', T.x, T.z, W0 + 4.5 * g, 1, y); an('es_grube', T.x, T.z, 0, 1, T.y + 0.02);
  for (let i = 1; i < 5; i++) h.rauch(v3(T.x + sin(W0 + i * g) * 18, y + 13, T.z + cos(W0 + i * g) * 18), i % 2 ? 1.5 : 0.9); for (let i = 0; i < 5; i++) h.belege(T.x + sin(W0 + i * g) * 20, T.z + cos(W0 + i * g) * 20, 6.5);
  K.scheibe = new THREE.Group(); K.scheibe.add(make('es_drehscheibe')); K.scheibe.position.set(T.x, T.y + 0.02, T.z); h.g.add(K.scheibe); K.scheibenziel = () => K.z.dreh ? atan2(-6, 20) : PI / 2; K.scheibe.rotation.y = K.scheibenziel();
  const a = -1.18, mx = T.x + sin(a) * 8.6, mz = T.z + cos(a) * 8.6; an('es_mast', mx, mz, a + PI, 1); h.belege(mx, mz, 1.2); K.hand = make('es_zeigehand'); K.hand.position.set(mx - sin(a) * 7.3, h.bahn.hoehe(mx, mz) + 5.2, mz - cos(a) * 7.3); h.g.add(K.hand);
    K.nah.dazu(K.hand, K.hand.position, 75); K.nah.dazu(K.scheibe, K.scheibe.position, 75);
  // In der Durchfahrt heizt noch jemand, draußen vor dem Tor starrt eine tote Lok herein
  { const w = h.bahn.weg('T-E'), o = (s, q) => h.bahn.ort(w, s, q).pos, s = h.bahn.felder[w.felder[1]].s, p = o(s + 5.5, -5.4), r = o(s + 5.5, 0), q = o(s + 9, 5.2); an('es_ofen', p.x, p.z, atan2(r.x - p.x, r.z - p.z), 0.82, y + 0.1); an('es_kohlenberg', q.x, q.z, 1, 0.34, y);
    an('es_radsatz', ...(e => [e.x, e.z])(o(s + 1.5, -4.9)), 0.3, 1.1, y + 0.1); }
  h.b.put('es_totlok1', 75.5, y0T(h, 75.5, -51), -51, [0, -1.65, 0], 0.95); h.belege(75.5, -51, 4.5);
  // Augen in den dunklen Ständen: gehen auf, wenn jemand vorbeikommt
  K.schlaf = []; const q = K.schlafaugen = viele(h.g, 'es_lok_auge', 8, v3(T.x, T.y + 3, T.z), 24, { line: false }); K.nah.dazu(q.group, T, 60);
    for (let i = 1; i < 5; i++) for (const s of [1, -1]) { const w = W0 + i * g, p = v3(s * 0.5, 2.7, 16.35).applyAxisAngle(OBEN, w).add(v3(T.x, y, T.z)); K.schlaf.push({ p, ry: w + PI, auf: 0, i }); }
}
/** Bögen und Brüstung unter und an der Straße über den Viadukt, Geländer am eisernen Steg */
function viadukt(K, h) {
  const { bahn } = h, w = bahn.weg('F-K'); for (let s = 5; s < w.L - 4; s += 12.4) { const o = bahn.ort(w, s, 0.001), p = o.pos, d = p.y - 0.45 - K.land(p.x, p.z); if (d < 1.4) continue; h.b.put('es_bogen', p.x, p.y - 0.46, p.z, [-atan2(o.dir.y, hypot(o.dir.x, o.dir.z)), atan2(o.dir.x, o.dir.z), 0], [1.1, 1, 1.25]); }
  for (const [id, modell, q] of [['F-K', 'es_bruestung', 3.2], ['M-C', 'es_gelaender', 3.05]]) { const w = bahn.weg(id), n = Math.round(w.L / 1.42);
    for (let k = 0; k < n; k++) for (const e of [1, -1]) { const o = bahn.ort(w, (k + 0.5) / n * w.L, e * q), p = o.pos; if (Object.values(bahn.kn).some(a => hypot(a.p.x - p.x, a.p.z - p.z) < 4.4)) continue; const nb = bahn.naechst(p.x, p.z, (v, y) => v !== w && abs(y - p.y) < 2.5);
    if (nb && nb.d < 3.3) continue; const st = Math.asin(clamp(o.dir.y, -1, 1)); h.b.put(modell, p.x, p.y, p.z, [0, atan2(-o.dir.z, o.dir.x) + (e > 0 ? 0 : PI), e > 0 ? st : -st], 1); } }
}
/** Vor jedem Halt steht ein Signal. Hebt es den Arm, fährt der Zug mit dem nächsten Zug los */
function signale(K, h, an) {
  const L = []; for (const [k, H] of Object.entries(K.HALT)) { const l = LINIE[H.seg]; let best = null;
    for (const v of [6, 4, 9, 2.4, 12]) for (const s of [1, -1]) { const a = l.ort(min(l.L - 0.6, H.s + v), v3()), b = l.ort(min(l.L, H.s + v + 0.5), v3()), dx = b.x - a.x, dz = b.z - a.z, n = hypot(dx, dz) || 1, x = a.x - dz / n * 2.6 * s, z = a.z + dx / n * 2.6 * s;
    if (best || h.bahn.abstand(x, z) < 3.9 || (k === 'H' && s > 0)) continue; best = { k, x, z, ry: atan2(-dx, -dz), s }; } if (!best) best = { k, x: H.an[0] + 2.7, z: H.an[1], ry: 0, s: 1 }; best.y = h.bahn.hoehe(best.x, best.z); an('es_signal', best.x, best.z, best.ry, 1.15, best.y); L.push(best); }
  K.signal = L; for (const s of L) s.w = -0.9; K.fluegel = viele(h.g, 'es_signalarm', L.length, v3(0, 5, 0), 90);
}
function schranken(K, h) {
  K.arme = []; for (const u of K.ueber) for (const [an, e] of [[u.vor, -1], [u.nach, 1]]) { if (!an) continue; const l = hypot(u.dir.x, u.dir.z), dx = u.dir.x / l, dz = u.dir.z / l, vi = u.viadukt ? 2.72 : 3.55, p = v3(u.p.x + dx * e * 3.4 + dz * e * vi, 0, u.p.z + dz * e * 3.4 - dx * e * vi);
    p.y = u.viadukt ? h.bahn.flaeche(p.x, p.z) - 0.02 : h.bahn.hoehe(p.x, p.z); const ry = atan2(-dx * e, -dz * e); h.setz('es_schrankenbock', p.x, p.z, ry, 0.95, p.y); K.arme.push({ u, w: 1.35, v: 0, ry, a: p.clone().setY(p.y + 1.05), p: u.p.clone().add(v3(dx * e * 3.4, 0, dz * e * 3.4)) }); }
  K.baeume = viele(h.g, 'es_schranke', K.arme.length, v3(0, 3, 0), 90);
}
/** Drei Stellhebel am Straßenrand, geschaltet wird im Vorbeifahren */
function hebel(K, h) {
  K.hebel = []; for (const f of h.bahn.felder) if (f.art === 'y') { const o = h.seite(f, 'es_hebelbock', 4.7, 0); if (o) K.hebel.push({ k: f.zusatz, p: v3(o.x, h.bahn.hoehe(o.x, o.z) + 0.5, o.z), ry: atan2(o.rx, o.rz), w: 0 }); } K.hebelarm = viele(h.g, 'es_hebel', K.hebel.length, v3(0, 2, 0), 90);
}
/** Lokfriedhof: Was hier steht, ist tot. Manche atmen noch */
function friedhof(K, h, an) {
  for (const [id, x, z, ry, s = 1] of [['es_totlok0', 79.5, -9, -1.9], ['es_totlok1', 80, 3, -1.3], ['es_totwagen', 83.5, 14, 0.25], ['es_totlok0', 81.5, 34, -2.3], ['es_totlok1', 87, -17, -2.2], ['es_totwagen', 90, 0, 0.1], ['es_totlok0', 47.5, 2.5, 1.3], ['es_totlok1', 40.5, 5.6, 2.5],
    ['es_totwagen', 43.5, -4.2, 1.72, 0.92], ['es_totlok1', 90, 26, -1.9], ['es_totlok0', 79, 50, -2.8, 0.9]]) {
    // Liegt mit Bug und Heck auf dem Boden auf, das Mittelmaß gegen Schweben ein wenig eingesunken
    const l = id === 'es_totwagen' ? 3.6 : 2.6, y = q => h.bahn.hoehe(x + sin(ry) * l * q, z + cos(ry) * l * q), a = y(1), b = y(-1); h.b.put(id, x, min((a + b) / 2, h.bahn.hoehe(x, z)) - 0.12, z, [-atan2(a - b, 2 * l), ry, 0], s); h.belege(x, z, 4);
  }
  for (const [x, z, s] of [[84.5, -3, 1.4], [81, 20, 1.2], [44, 6.8, 1.1], [75.5, 11, 1]]) if (h.bahn.abstand(x, z) > 4.6) an('es_radsatz', x, z, x, s);
}
const y0T = (h, x, z) => h.bahn.hoehe(x, z) - 0.1;
/** Geisterstrecke: Ein Zug ist hier nie angekommen. Die Lok steckt im Hang, aus dem umgestürzten Wagen winken noch Hände */
function geisterstrecke(h, an) {
  const H = (x, z) => h.bahn.hoehe(x, z); h.b.put('es_totlok1', 25.5, H(25.5, 79) - 0.7, 79, [-0.42, 2.7, 0.24], 1.15); h.belege(25.5, 79, 4.5); h.b.put('es_totwagen', 41.5, H(41.5, 77.5) + 1.15, 77.5, [0.06, 1.95, 1.42], 1); h.belege(41.5, 77.5, 5);
  for (const [x, z, a] of [[37, 74.2, 0.4], [40, 74.6, 2], [43.6, 74.3, 3], [46.6, 75.4, 1], [29, 76.2, 5]]) if (h.bahn.abstand(x, z) > 3) h.setz('graphand', x, z, a, 1.35); h.b.put('es_signal', 16.5, H(16.5, 76) - 0.2, 76, [0.2, 3.4, 0.24], 1.1);
    for (const [x, z, a] of [[33, 76.5, 0.7], [20.5, 77.5, 2.1], [13, 78, 0.2]]) an('es_schwellen', x, z, a, 1.1); an('es_radsatz', 32, 80, 1.2, 1.4);
}
/** Rangierbahnhof: tote Gleise mit vergessenen Wagen und Prellböcken */
function rangier(K, h, an) {
  for (const [i, t] of TOT.entries()) { const e = t.p.at(-1), v = t.p.at(-6), a = t.p[0], b = t.p[5], ry = atan2(e.x - v.x, e.z - v.z); an('es_prellbock', e.x, e.z, ry + PI, 1, e.y + 0.1); an('es_prellbock', a.x, a.z, atan2(b.x - a.x, b.z - a.z), 1, a.y + 0.1);
    for (const s of t.wagen) { const p = t.ort(s - 2.5, v3()), q = t.ort(s + 2.5, v3()); an('es_totwagen', (p.x + q.x) / 2, (p.z + q.z) / 2, atan2(q.x - p.x, q.z - p.z) + (i % 2 ? PI : 0), 1, (p.y + q.y) / 2 + 0.27); } }
}
/** Fahrgäste, die seit Jahren warten: Sie sitzen auf der Bahnsteigkante, schauen dem Zug nach und fahren hoch, wenn er kommt */
function wartende(K, h, nah) {
  const L = []; for (const [z, d] of [[7.2, 0.1], [-2.6, -0.2], [-7.4, 0.15], [-14.2, 0]]) L.push({ p: v3(-50.62, 0.46, z), ry: -PI / 2 + d });
  for (const [k, p] of Object.entries(K.steige)) { const o = h.bahn.felder[K.HALT[k].f], l = hypot(o.dir.x, o.dir.z) || 1, e = Math.sign((o.pos.x - p.x) * o.dir.z - (o.pos.z - p.z) * o.dir.x), nx = o.dir.z / l * e, nz = -o.dir.x / l * e;
    for (const v of [-3.9, 3.4]) L.push({ p: v3(p.x + nx * 1.42 + o.dir.x / l * v, p.y - 0.41, p.z + nz * 1.42 + o.dir.z / l * v), ry: atan2(nx, nz) + 0.1 * v * 0.3 }); }
  L.forEach((q, i) => { q.t = i * 1.7; q.g = 0; q.h = 0; }); K.warten = L; const M_ = v3(0, 1, 0); K.wartnah = viele(h.g, 'es_passagier', 4, M_, 110); K.wartfern = viele(h.g, 'es_passagier~', L.length, M_, 110, { line: false });
}
/** Zwei Rücken an Rücken stehende Flächen in einem Körper */
const beidseitig = (g, ab) => { const p = g.attributes.position.array, u = g.attributes.uv.array, x = new THREE.BufferGeometry();
  x.setAttribute('position', new THREE.Float32BufferAttribute([...Array.from(p, (v, i) => i % 3 === 2 ? ab : v), ...Array.from(p, (v, i) => i % 3 === 1 ? v : i % 3 ? -ab : -v)], 3)); x.setAttribute('uv', new THREE.Float32BufferAttribute([...u, ...u], 2)); const I = [...g.index.array]; x.setIndex([...I, ...I.map(q => q + 4)]); return x; };
/** Platz für die zweite Anzeigetafel am Stellwerk: beide Pfosten frei von Straße und Gleis */
function platzTafel(h) {
  const M = h.bahn.kn.M.p; let best = null; for (let k = 0; k < 36; k++) for (const R of [7, 8.5, 10, 12]) { const a = k / 36 * PI * 2, x = M.x + sin(a) * R, z = M.z + cos(a) * R, ry = atan2(M.x - x, M.z - z), P = [-1, 0, 1].map(s => [x + cos(ry) * 2.3 * s, z - sin(ry) * 2.3 * s]);
    if (P.some(([u, v]) => h.bahn.abstand(u, v) < 3.3 || Object.values(LINIE).some(l => l.nah(u, v).d < 3.2))) continue; const wert = R + 2 * abs(h.bahn.hoehe(...P[0]) - h.bahn.hoehe(...P[2])) + 0.02 * k; if (!best || wert < best.wert) best = { wert, x, z, ry }; }
  return best ? [best.x, best.z, best.ry, null] : [-21.5, 9.5, 2.2, null];
}
/** Telegrafenmasten an der Außenseite des Rundkurses, dazwischen hängen drei Drähte durch */
function masten(K, h) {
  const P = [], N = [], I = [], M_ = []; for (const [id, s] of [['so', -1], ['e', -1], ['no', -1]]) { const l = LINIE[id]; let reihe = [];
    for (let d = 6; d < l.L - 3; d += 15.5) { let gut = null; for (const v of [0, 2, -2, 4, -4]) { const a = l.ort(clamp(d + v, 0, l.L), v3()), b = l.ort(clamp(d + v + 0.6, 0, l.L), v3()), dx = b.x - a.x, dz = b.z - a.z, q = hypot(dx, dz) || 1, x = a.x + dz / q * 4.1 * s,
    z = a.z - dx / q * 4.1 * s; if (h.bahn.abstand(x, z) < 4.1 || abs(h.bahn.hoehe(x, z) - a.y) > 2) continue; gut = { p: v3(x, h.bahn.hoehe(x, z), z), ry: atan2(dx, dz) }; break; } if (gut) { h.setz('es_telegraf', gut.p.x, gut.p.z, gut.ry, 1, gut.p.y); reihe.push(gut);
    } else { if (reihe.length) M_.push(reihe); reihe = []; } } if (reihe.length) M_.push(reihe); }
  const punkt = (m, i, aus) => aus.set([-0.95, 0.95, 0.6][i], [6.3, 6.3, 5.6][i], 0).applyAxisAngle(OBEN, m.ry).add(m.p);
    for (const R of M_) for (let k = 1; k < R.length; k++) for (let i = 0; i < 3; i++) { const a = punkt(R[k - 1], i, v3()), b = punkt(R[k], i, v3()), n0 = P.length / 3;
    for (let q = 0; q <= 7; q++) { const t = q / 7, x = lerp(a.x, b.x, t), y = lerp(a.y, b.y, t) - 1.1 * 4 * t * (1 - t), z = lerp(a.z, b.z, t);
    for (const [u, v] of [[0, 0.03], [0.026, -0.015], [-0.026, -0.015]]) { P.push(x + u, y + v, z + u); N.push(u, v, u); } if (q) for (let e = 0; e < 3; e++) { const o = n0 + q * 3, f = (e + 1) % 3; I.push(o - 3 + e, o + e, o + f, o - 3 + e, o + f, o - 3 + f); } } }
  const x = new THREE.BufferGeometry(); x.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); x.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); x.setIndex(I); const m = body(x, 0.04, { line: 0, mat: { line: false, double: true } }); m.userData.noShadow = true; h.g.add(m);
}
/** Die tote Stadt hinter dem Bahnhof: Schlote, Hallen und Gasometer als dunkle Silhouetten */
function horizont(h) {
  const b = new Batch(900), r = h.r; for (let i = 0; i < 28; i++) { const a = i / 28 * PI * 2 + r.range(-0.06, 0.06), R = r.range(103, 114), x = cos(a) * R, z = sin(a) * R;
    b.put('es_stadt' + i % 3, x, h.bahn.hoehe(clamp(x, -112, 112), clamp(z, -112, 112)) - 1.5, z, atan2(-x, -z), [1.15 * r.range(0.9, 1.2), r.range(0.85, 1.35), 1]); } const g = b.build({ line: false }); g.traverse(m => { m.userData.noShadow = true; }); h.g.add(g);
}
/** Der Greifkran schaufelt Kohle von einer Halde zur anderen, seit niemand mehr zusieht */
function kran(K, h, x, z) {
  const y = h.bahn.hoehe(x, z); h.setz('es_kran_turm', x, z, 0.3, 1, y); h.belege(x, z, 3.4); const k = { m: v3(x, y + 7.75, z), g: new THREE.Group(), w: 0, t: 0, seil: 6, auf: 0.7, ziel: [atan2(-9.5, -6), atan2(10.5, -6.4)], voll: false, frei: true }; k.arm = make('es_kran_arm'); k.g.add(k.arm);
    k.g.position.copy(k.m); h.g.add(k.g); h.haelt(k.arm, 'es_kran_arm');
  k.greif = viele(h.g, 'es_greifer', 2, k.m, 22); k.tau = viele(h.g, solid(new THREE.CylinderGeometry(0.05, 0.05, 1, 6).translate(0, -0.5, 0), 0.05), 1, k.m, 22, { line: false }); k.last = make('es_kohle'); k.last.scale.setScalar(2.4); h.g.add(k.last); k.spitze = v3(); k.w = k.ziel[0]; return k;
}
/** Zwei Gerippe pumpen eine Draisine über das Gleis, auf dem gerade nichts fährt */
function draisine(K, h) {
  const d = K.draisine = { g: new THREE.Group(), s: 6, v: 1, t: 0, l: null, weg: 0 }; d.g.add(make('es_draisine')); d.wippe = make('es_wippe'); d.wippe.position.y = 1.42; d.g.add(d.wippe); d.leute = many('es_pumper', 2); d.g.add(d.leute.group); h.g.add(d.g);
}
/** In der Halle: Schaffner, Abfahrtstafel, kriechende Koffer, Uhr mit Auge */
function hallenleben(K, h) {
  const X = -49.5, s = K.schaffner = { g: new THREE.Group(), knips: 0, t: 0 }; s.g.add(make('es_schaffner')); s.kopf = make('es_schaffner_kopf'); s.kopf.position.copy(point('es_schaffner', 'hals')); s.arm = make('es_schaffner_arm'); s.arm.position.copy(point('es_schaffner', 'schulter'));
    s.g.add(s.kopf, s.arm); s.g.position.set(-49.6, 0.87, 9.0); s.g.rotation.y = -1.0; h.g.add(s.g); K.nah.dazu(s.g, s.g.position, 38); h.haelt(s.g.children[0], 'es_schaffner');
  K.koffer = [0, 1, 2].map(i => ({ s: 3 + i * 7, v: i % 2 ? 1 : -1, x: -48.4 + i * 1.1, t: i })); K.kofferzug = viele(h.g, 'es_koffer1', 3, v3(-48, 1, -4), 18); K.nah.dazu(K.kofferzug.group, v3(-48, 1, -4), 42);
  const u = K.uhr = { m: v3(X, 13.1, 13.95), g: new THREE.Group(), min: 0, std: 0, voll: 0, soll: 0 }; h.b.put('es_uhr', X, 13.1, 13.95, 0, 1); u.g.position.copy(u.m); u.gross = make('es_zeiger_g', { line: false }); u.klein = make('es_zeiger_k', { line: false }); u.gross.position.z = 0.3;
    u.klein.position.z = 0.2; u.g.add(u.gross, u.klein); u.pup = make('es_lok_auge', { line: false }); u.g.add(u.pup); u.pup.scale.setScalar(2.1); u.pup.position.z = 0.14; h.g.add(u.g); K.nah.dazu(u.g, u.m, 110);
  // Zwei Tafeln zeigen dasselbe: in der Halle und am großen Platz vor dem Stellwerk
  const c = document.createElement('canvas'); c.width = 768; c.height = 384; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; const geo = beidseitig(new THREE.PlaneGeometry(4.4, 2.2), 0.2), mat = new THREE.MeshBasicMaterial({ map: t });
    K.tafel = { c, t, text: '' }; for (const [x, z, ry, y] of [[-49.2, -3.5, 0, 0.87], platzTafel(h)]) { const Y = y ?? h.bahn.hoehe(x, z); h.setz('es_anzeige', x, z, ry, 1, Y); const m = new THREE.Mesh(geo, mat); m.position.set(x, Y + 3.95, z); m.rotation.y = ry; m.userData.noShadow = true;
    h.g.add(m); K.nah.dazu(m, m.position, 70); if (y === null) h.belege(x, z, 2.4); }
}
function wasserkraene(K, h) {
  K.wasser = []; for (const [seg, x, z, s] of [['so', 9, 51.7, 1], ['e', 58.7, 4, -1], ['w', -43.4, 20, -1]]) { const l = LINIE[seg], n = l.nah(x, z), a = l.ort(n.s, v3()), b = l.ort(n.s + 0.6, v3()), dx = b.x - a.x, dz = b.z - a.z, q = hypot(dx, dz);
    for (const e of [s, -s]) { const p = v3(a.x - dz / q * 3.1 * e, 0, a.z + dx / q * 3.1 * e); if (h.bahn.abstand(p.x, p.z) < 3.9) continue; p.y = h.bahn.hoehe(p.x, p.z); K.wasser.push({ p, ry: atan2(a.x - p.x, a.z - p.z), t: K.wasser.length * 2 }); h.belege(p.x, p.z, 1.2); break; } }
  K.kraene = viele(h.g, 'es_wasserkran', K.wasser.length, v3(0, 2, 0), 90);
}

/** Jedes Bild: alles Bewegliche */
export function leben(K, dt, t) {
  const b = K.brett, z = K.z, auge = W.camera.getWorldPosition(AUGE), nase = K.zug.nase(NASE), riese = !!b?.riese; K.nah.takt(dt, riese); K.werk.leb(dt, t, nase, auge); const G = GEF; G.clear(); for (const u of K.gefahr) G.add(u.f); const zu = z.rot || K.faehrt;
  // Schranken senken sich mit Gewicht und federn einmal nach
  let n = 0; K.arme.forEach(a => { const auf = !(zu && G.has(a.u.f)) || b?.autos.some(w => w.position.distanceTo(a.p) < 4.6), soll = auf ? 1.35 : 0.02; a.v += ((soll - a.w) * 9 - a.v * 4.2) * dt; a.w = max(0, a.w + a.v * dt); if (a.w === 0) a.v = abs(a.v) * 0.25;
    if (a.a.distanceTo(auge) < (riese ? 130 : 68)) K.baeume.set(n++, lage(a.a, 0, a.ry, a.w)); }); K.baeume.nur(n);
  K.signal.forEach((s, i) => { const los = s.k === z.h && zu && !K.faehrt; s.w = damp(s.w, los ? 0.75 : -0.02, 3.5, dt); A.copy(point('es_signal', 'arm')).multiplyScalar(1.15).applyAxisAngle(OBEN, s.ry).add(B.set(s.x, s.y, s.z)); K.fluegel.set(i, lage(A, 0, s.ry, s.w, 1.15)); });
  for (const [i, h] of K.hebel.entries()) { h.w = damp(h.w, (z[h.k] ? 1 : -1) * 0.62, 5, dt); K.hebelarm.set(i, lage(h.p, h.w, h.ry, 0, 1.1)); }
  // Drehscheibe und Zeigehand
  { const s = K.scheibenziel(), S = K.scheibe.rotation; let d = s - S.y; d = atan2(sin(d), cos(d)); S.y += clamp(d * 2, -0.75, 0.75) * dt; K.hand.rotation.set(-0.12 + 0.05 * sin(t * 1.1), S.y + 0.05 * sin(t * 0.7), 0.04 * sin(t * 0.9), 'YXZ');
    if (abs(d) > 0.05 && Math.random() < dt * 9) fx.sparks(A.set(K.scheibe.position.x + rand(-4, 4), K.scheibe.position.y + 0.2, K.scheibe.position.z + rand(-4, 4)), 2, 0.04, 0.5, 2); }
  if (K.schlafaugen.group.visible) K.schlaf.forEach((s, i) => { const d = s.p.distanceTo(auge), auf = d < 30 && (t * 0.23 + s.i * 0.37) % 1 > 0.12 ? 1 : 0; s.auf = damp(s.auf, auf, 5, dt); K.schlafaugen.set(i, lage(s.p, 0, d < 40 ? atan2(auge.x - s.p.x, auge.z - s.p.z) * 0.0 + s.ry : s.ry, 0, B.set(1.15, 1.15 * s.auf + 0.001, 1))); });
  { let a = 0, f = 0; for (const q of K.warten) { const e = q.p.distanceTo(auge); if (e > (riese ? 130 : 62)) continue; const d = q.p.distanceTo(nase), y = atan2(nase.x - q.p.x, nase.z - q.p.z) - q.ry, schreck = d < 11 && abs(K.zug.v) > 1 ? 1 : 0; q.t += dt; q.h = damp(q.h, schreck, 7, dt);
    q.g = damp(q.g, clamp(atan2(sin(y), cos(y)), -0.55, 0.55) * clamp(1.6 - d / 40), 2, dt); A.copy(q.p); A.y += 0.16 * q.h * abs(sin(q.t * 9)); lage(A, 0.05 * sin(q.t * 0.9) - 0.14 * q.h, q.ry + q.g, 0.04 * sin(q.t * 0.6), 1); if (e < 15 && a < 4) K.wartnah.set(a++, M);
    else K.wartfern.set(f++, M); } K.wartnah.nur(a); K.wartfern.nur(f); }
  kranleben(K.kran, dt, t); draisinenleben(K, dt, t); hallentakt(K, dt, t, auge); K.wasser.forEach((w, i) => { K.kraene.set(i, lage(w.p, 0, w.ry + 0.16 * sin(t * 0.33 + w.t), 0));
    if (Math.random() < dt * 0.9 && w.p.distanceTo(auge) < 34) { A.set(0, 1.55, 2.64).applyAxisAngle(OBEN, w.ry + 0.16 * sin(t * 0.33 + w.t)).add(w.p); fx.smoke(A, B.set(0, -1.6, 0), 0.07, 0.7, 0.9, 0.9); } });
}
const AUGE = v3(), NASE = v3(), GEF = new Set();
function kranleben(k, dt, t) {
  // Ablauf von 18 s: hinunter, zugreifen, hoch, schwenken, öffnen, zurück
  if (k.frei) { k.t = (k.t + dt) % 18; const q = k.t, s = (a, b) => { const e = clamp((q - a) / (b - a)); return e * e * (3 - 2 * e); }; k.w = k.ziel[0] + (k.ziel[1] - k.ziel[0]) * (s(5, 9) - s(13.5, 17.5)); k.seil = 5 + 5.6 * (s(0.5, 2.8) - s(3.6, 5)) + 3.4 * (s(9, 10.5) - s(12, 13.5));
    k.auf = 0.75 - 0.75 * (s(2.8, 3.6) - s(10.6, 11.2)); if (!k.voll && q > 3.5 && q < 10.6) k.voll = true; if (k.voll && (q > 10.8 || q < 3)) { k.voll = false; for (let i = 0; i < 5; i++) fx.smoke(A.copy(k.last.position).add(B.set(rand(-0.5, 0.5), 0, rand(-0.5, 0.5))), C.set(0, -2, 0), 0.5, 0.9, 0.08, 0.8); } }
  k.g.rotation.set(0, k.w, 0); k.g.updateMatrixWorld(true); k.g.localToWorld(k.spitze.copy(point('es_kran_arm', 'seil'))); const u = A.copy(k.spitze); u.x += 0.12 * sin(t * 1.4); u.z += 0.12 * cos(t * 1.1); u.y -= k.seil; strahl(k.spitze, u);
    k.tau.set(0, HILF.copy(M).multiply(M2.makeRotationX(-PI / 2)).multiply(M3.makeScale(1, k.seil, 1))); k.haken = (k.haken ?? v3()).copy(u); for (let i = 0; i < 2; i++) k.greif.set(i, lage(u, 0, k.w + i * PI, k.auf * 0.8, 1.25)); k.last.visible = k.voll; k.last.position.set(u.x, u.y - 1.5, u.z);
}
const M2 = new THREE.Matrix4(), M3 = new THREE.Matrix4();
function draisinenleben(K, dt, t) {
  const d = K.draisine, id = K.z.wN ? 'no' : 'ni'; if (d.l !== LINIE[id]) { if (d.l && d.g.visible) for (let i = 0; i < 8; i++) fx.smoke(A.copy(d.g.position).add(B.set(rand(-1, 1), rand(0.3, 1.6), rand(-1, 1))), C.set(rand(-0.4, 0.4), 0.7, rand(-0.4, 0.4)), 0.9, 1.4, 0.8, 0.7); d.l = LINIE[id]; d.s = 12 + (t * 3) % (d.l.L - 24); }
  d.t += dt; const pump = sin(d.t * 3.1); d.s += d.v * (1.6 + 0.8 * abs(cos(d.t * 3.1))) * dt; if (d.s > d.l.L - 9 || d.s < 9) d.v = -d.v; d.s = clamp(d.s, 8.9, d.l.L - 8.9); d.l.ort(d.s + 0.75, A); d.l.ort(d.s - 0.75, B); d.g.position.lerpVectors(A, B, 0.5); d.g.position.y += 0.27;
    d.g.rotation.set(-atan2(A.y - B.y, 1.5), atan2(A.x - B.x, A.z - B.z), 0, 'YXZ'); const v = d.g.visible = d.g.position.distanceTo(W.camera.getWorldPosition(C)) < 75; if (!v) return; d.wippe.rotation.x = pump * 0.3;
    for (const e of [0, 1]) d.leute.set(e, lage(A.set(0, 0.62 - 0.06 + 0.07 * (e ? -pump : pump), e ? 0.66 + 0.95 : -0.66 - 0.95).multiply(NEU), (e ? 1 : -1) * 0 + 0.26 * (e ? -pump : pump), e ? PI : 0, 0, 0.92));
}
const NEU = v3(1, 1, 0.92);
function hallentakt(K, dt, t, auge) {
  const s = K.schaffner; if (s.g.visible) { A.copy(auge); s.g.worldToLocal(A).sub(s.kopf.position); const y = clamp(atan2(A.x, A.z), -1.1, 1.1); s.kopf.rotation.y = damp(s.kopf.rotation.y, y, 2, dt); s.kopf.rotation.x = 0.1 + 0.05 * sin(t * 0.8); s.kopf.rotation.z = 0.12 * sin(t * 0.37);
    s.arm.rotation.x = -0.25 - 0.18 * sin(t * 0.8) - (s.hebt ?? 0); }
  if (K.kofferzug.group.visible) K.koffer.forEach((k, i) => { k.t += dt; const hub = max(0, sin(k.t * 3.4)); k.s += k.v * hub * 1.1 * dt; if (k.s > 24 || k.s < 1) k.v = -k.v; k.s = clamp(k.s, 1, 24); K.kofferzug.set(i, lage(A.set(k.x, 0.87 + 0.1 * hub, 7 - k.s), 0.16 * hub * k.v, k.v > 0 ? PI : 0, 0.06 * sin(k.t * 1.7), 0.8)); });
  const u = K.uhr; if (u.g.visible) { const n = K.zugzahl ?? 0; if (n !== u.voll) { u.voll = n; if (u.m.distanceTo(auge) < 60) play('tick', { at: u.m, vol: 0.9, ref: 14, rate: 0.4 }); } u.min = damp(u.min, n * PI / 6, 6, dt); u.gross.rotation.z = -u.min + 0.004 * sin(t * 9);
    u.klein.rotation.z = -u.min / 12 - 5.4; A.subVectors(auge, u.m); u.pup.rotation.y = damp(u.pup.rotation.y, clamp(atan2(A.x, max(2, A.z)), -0.6, 0.6), 3, dt); u.pup.rotation.x = damp(u.pup.rotation.x, clamp(-atan2(A.y, hypot(A.x, A.z)), -0.5, 0.6), 3, dt); u.pup.scale.y = 2.1 * (1 - 0.94 * max(0, 1 - abs((t * 0.13) % 1 - 0.5) * 70)); }
  if ((K.tafelt = (K.tafelt ?? 0) - dt) < 0) { K.tafelt = 0.4; tafel(K); }
}
/** Abfahrtstafel. Neu gezeichnet wird nur, wenn sich etwas geändert hat */
function tafel(K) {
  const z = K.z, N = K.HALT, F = K.folge(z.h), eilig = K.brett?.lage?.id === 'es_dampf', R = []; let h = z.h; for (let k = 0; k < 4; k++) { h = K.folge(h); R.push([N[h].name, eilig ? k + 1 : 2 - z.rot + 2 * k]); } const kopf = K.faehrt ? `fährt ein: ${N[z.h].name}` : `steht: ${N[z.h].name}`,
    text = kopf + R.flat().join() + z.rot; if (text === K.tafel.text) return; K.tafel.text = text;
  const c = K.tafel.c, g = c.getContext('2d'); g.fillStyle = '#0b0b0b'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#eee'; g.fillRect(0, 0, c.width, 74); g.fillStyle = '#111'; g.font = '46px Titel'; g.textBaseline = 'middle'; g.fillText('Nachtexpress', 22, 40); g.font = '34px Text';
    g.textAlign = 'right'; g.fillText(kopf, 746, 39); g.textAlign = 'left'; g.font = '27px Text'; g.fillStyle = '#9a9a9a'; g.fillText('Nächste Halte', 22, 98); g.textAlign = 'right'; g.fillText('nach Zügen', 746, 98);
  R.forEach(([n, k], i) => { const y = 122 + i * 64; g.fillStyle = i ? '#1d1d1d' : z.rot || K.faehrt ? '#e8e8e8' : '#333'; g.fillRect(14, y, 740, 56); g.fillStyle = i ? '#ddd' : z.rot || K.faehrt ? '#0b0b0b' : '#fff'; g.font = '39px Titel'; g.textAlign = 'left'; g.fillText(n, 30, y + 30);
    g.textAlign = 'right'; g.fillText(String(k), 736, y + 30); }); g.textAlign = 'left'; K.tafel.t.needsUpdate = true;
}
