// Die Uhrwerk-Kathedrale: Eine liegende Turmuhr ist der Mittelpunkt, ihr Stundenzeiger ist die Brücke von der Nabe zum Rand.
// Nach jedem Zug rückt er eine Stunde weiter. Um zwölf fährt der Tod aus dem Turm und mäht über den Ring.
import * as THREE from 'three';
import { W, v3, clamp, lerp, ease } from '../../kern/welt.js';
import { play } from '../../kern/ton.js';
import { fx } from '../../kern/effekte.js';
import { rig } from '../../kern/rig.js';
import { has } from '../../kern/modelle.js';
import { Karte } from '../karte.js';
import * as N from './uhrwerk-netz.js';
import { Bau } from './uhrwerk-bau.js';
import { ereignisse, meldungen, pendelfeld } from './uhrwerk-ereignisse.js';
import './uhrwerk-stoff.js';

export const paket = 'uhrwerk';
const { sin, cos, PI, abs, min, max } = Math, STUNDE = ['', 'ein Uhr', 'zwei Uhr', 'drei Uhr', 'vier Uhr', 'fünf Uhr', 'sechs Uhr', 'sieben Uhr', 'acht Uhr', 'neun Uhr', 'zehn Uhr', 'elf Uhr', 'Mitternacht'];
const HALTE = [['K2-C', 5, 'Krypta'], ['R10-C', 4, 'Schiff'], ['G-W', 0, 'Glockenstuhl']], vorige = h => (h + 10) % 12 + 1, naechste = h => h % 12 + 1;

export default class extends Karte {
  static paket = 'uhrwerk';
  constructor() {
    super(); Object.assign(this, { id: 'uhrwerk', name: 'Die Uhrwerk-Kathedrale', about: 'Der Stundenzeiger ist die Brücke. Um zwölf kommt der Tod.', musik: 'spuk', seed: 23, start: 'A', knoten: N.KNOTEN, wege: N.WEGE.map(w => typeof w.stuetze === 'string' && !has(w.stuetze) ? { ...w, stuetze: true } : w), gaeste: 0, berge: false, laterne: 'uw_leuchter', sterne: 7 });
    this.boden = ['uhrwerk_boden', 0.62]; this.strasse = ['uhrwerk_strasse', 0.95]; this.randton = 0.5; this.himmel = { top: 0.05, low: 0.2, ground: 0.12, seed: 9, moon: [1600, 312, 86], clouds: 2, turn: 0 }; this.licht = { sun: [0.42, 0.8, 0.28], shade: 0.52, fog: [0.24, 60, 240, 1] }; this.gelaende = 178; this.sichtweite = 150; this.schattenmass = [0, 0, 0, 96]; this.leben = { kraehen: 3, ratten: 4, geister: 0, ton: 'wind', treiben: { n: 80, ton: 0.55, gross: 0.022, v: [0.12, -0.05, 0.1], kasten: 24 } };
    this.mischung = 'bbbbbbbrrreegpkkdg'; this.setze = { s: [0, 24], t: [2, 60], m: [2, 40], w: [1, 13], p: [4, 10], g: [5, 10] };
    this.arten = {
      u: { name: 'Pendelfeld', text: 'Duck dich unter dem Pendel weg. Wer heil bleibt, bekommt Münzen', hell: false, mal: g => { g.beginPath(); g.moveTo(0, -84); g.lineTo(34, 22); g.stroke(); g.beginPath(); g.arc(42, 44, 32, 0, 7); g.fill(); g.lineWidth = 7; g.beginPath(); g.arc(0, -84, 132, 1.75, 2.25); g.stroke(); } },
      h: { name: 'Stellrad', text: 'Du drehst am Stundenzeiger', hell: true, mal: (g, v, h) => { for (let i = 0; i < 10; i++) { g.save(); g.rotate(i * PI / 5); g.fillRect(-9, -76, 18, 26); g.restore(); } g.beginPath(); g.arc(0, 0, 56, 0, 7); g.fill(); g.strokeStyle = h; g.beginPath(); g.moveTo(0, 14); g.lineTo(0, -38); g.moveTo(0, 0); g.lineTo(26, 16); g.stroke(); } },
      l: { name: 'Aufzug', text: 'Er steht dort, wo zuletzt jemand ausgestiegen ist', hell: true, mal: g => { g.strokeRect(-36, -34, 72, 82); g.beginPath(); g.moveTo(0, -34); g.lineTo(0, -84); g.stroke(); for (const s of [1, -1]) { g.beginPath(); g.moveTo(0, 7 + s * 34); g.lineTo(-20, 7 + s * 10); g.lineTo(20, 7 + s * 10); g.fill(); } } },
      z: { name: 'Balkonschatz', text: 'Eine Truhe voller Münzen, wer genau landet, findet mehr', hell: true, mal: (g, v, h) => { g.beginPath(); g.moveTo(-56, -6); g.quadraticCurveTo(-52, -50, 0, -50); g.quadraticCurveTo(52, -50, 56, -6); g.closePath(); g.fill(); g.fillRect(-56, 4, 112, 48); g.fillStyle = h; g.beginPath(); g.arc(0, 14, 13, 0, 7); g.fill(); } },
    };
    this.fest = [
      ['A-R6', 1, 'u'], ['A-R6', 2, 'u'], ['A-R6', 4, 'k'], ['R12-N', 0, 'b'], ['R12-N', 1, 'k'], ['R12-N', 2, 'h'], ['ZEIGER', 0, 'g'], ['ZEIGER', 1, 'b'], ['ZEIGER', 2, 'k'], ['RUTSCHE', 0, 'z'], ['RUTSCHE', 1, 'b'], ['RUTSCHE', 2, 'b'], ['RUTSCHE', 3, 'b'],
      ['R6-R8', 1, 'h'], ['R8-R10', 0, 'b'], ['R8-R10', 1, 'k'], ['R8-R10', 2, 'e'], ['R8-W', 0, 'b'], ['R8-W', 1, 's'], ['K2-C', 5, 'l'], ['R10-C', 4, 'l'], ['G-W', 0, 'l'], ['K4-O', 2, 'h'], ['E-G', 2, 'h'],
      ['G-W', 8, 'e', 'speier'], ['G-W', 9, 'b'], ['G-W', 10, 'k'], ['G-W', 11, 'r'], ['G-W', 12, 'b'], ['G-W', 13, 'g'], ['E-G', 11, 'e', 'glocke'], ['R2-O', 4, 'e', 'orgel'], ['GRUFT', 4, 'e', 'zahnrad'], ['RAD2', 1, 'e', 'zahnrad'], ['R8-W', 4, 'e', 'beichte'], ['C-R2', 3, 'e', 'reliquie'], ['O-A', 7, 'e', 'moenche'], ['W-E', 3, 'e', 'moenche'], ['R10-C', 8, 'e', 'zeit'], ['E-G', 5, 'e', 'speier'], ['O-R4', 3, 'e', 'orgel'], ['K2-C', 7, 'e', 'licht'], ['K2-C', 0, 'b'], ['K2-C', 1, 'r'], ['K2-C', 2, 'b'], ['K2-C', 3, 'g'], ['K2-C', 4, 'b'], ['K2-C', 6, 'b'], ['K2-C', 8, 'k'], ['K2-C', 9, 'b'],
      ['R4-R6', 1, 'w'], ['E-A', 4, 's'], ['C-R2', 7, 's'], ['O-A', 3, 's'], ['O-A', 5, 'e', 'taufe'],
    ];
    this.ereignisse = ereignisse; this.meldungen = meldungen;
    /** stunde: wohin der Zeiger zeigt. balk: letzter Balkon, dort beginnt die Rutsche. lift: 0 Krypta, 1 Schiff, 2 Glockenstuhl. jetzt, alt: Felder nach den letzten beiden Zügen */
    this.stunde = 4; this.balk = 3; this.lift = 1; this.jetzt = []; this.alt = []; this.schau = {};
  }
  haus(f, seite) { if (f.art !== 's') return false; f.haus = seite(f, 'uw_schrein', f.pos.y > 1 ? 5 : 5.4, 0); return true; }
  /** Treffer an eigenen Zielen, gerufen vom Brett */
  zielGetroffen(ziel, von, p) { this.getroffen?.(ziel, von, p); }
  land(x, z) { return N.land(x, z); }
  kulisse(h) { this.B = new Bau(this, h); this.richte(h.bahn); }
  takt(dt, t) { this.B?.takt(dt, t); }
  offen(w) { return w.id === 'R12-N' && this.stunde === 12 ? 'Mitternacht, der Zeiger liegt darüber' : true; }
  platz(k) { return !/^(N|Z)$/.test(k); }

  // --- Wege, die sich bewegen ---
  _pts(w, pts) { w.pts = pts; w.n = pts.length - 1; let l = 0; for (let i = 1; i < pts.length; i++) l += pts[i].distanceTo(pts[i - 1]); w.L = l; this.bahn._stell(w); }
  _neu(...W) { const B = this.bahn; B._raster(); if (B.scheiben) { for (const w of W) for (const i of w.felder) B._scheibe(B.felder[i]); B.scheiben.geometry.attributes.position.needsUpdate = true; } }
  _kurve(P, n) { return new THREE.CatmullRomCurve3(P.map(p => v3(...p)), false, 'centripetal').getSpacedPoints(n); }
  _gruft(k) { const B = this.bahn, a = B.weg('GRUFT'), c = B.weg('RAD2'); this._pts(a, this._kurve([...N.RAMPE_W, [-N.RAD_X - 4, N.KY, 0], [-N.RAD_X, N.KY, 0], N.armPunkte(1, k[0])], 48)); this._pts(c, this._kurve([[0, N.KY, 9.5], [N.RAD_X, N.KY, 0], N.armPunkte(2, k[1])], 22)); return [a, c]; }
  /** Alles so hinstellen, wie es zur Stunde gehört */
  richte(B = this.bahn) {
    const h = this.stunde, z = B.weg('ZEIGER'), r = B.weg('RUTSCHE'); if (N.balkon(h)) this.balk = h; B.kn.Z.p.set(...N.pol(this.balk, N.RB, N.BY));
    B.verlege('ZEIGER', { nach: N.balkon(h) ? 'Z' : 'R' + h, punkte: [N.pol(h, 13, 4)] }); this._pts(z, N.zeigerPunkte(h)); B.verlege('RUTSCHE', { nach: N.rutschZiel(this.balk), punkte: N.rutsche(this.balk) }); this._pts(r, N.gefaelle(r.pts)); this._pts(B.weg('R12-N'), N.minutenPunkte());
    const k = [N.rad1(h), N.rad2(h)]; B.verlege('GRUFT', { nach: k[0] ? 'K3' : 'K2', punkte: B.weg('GRUFT').punkte }); B.verlege('RAD2', { nach: k[1] ? 'K2' : 'K4', punkte: B.weg('RAD2').punkte }); const a = this._gruft(k); this._neu(z, r, B.weg('R12-N'), ...a);
    Object.assign(this.schau, { zeiger: h, rad: [...k], lift: this.lift }); this.B?.stell(this.schau);
  }
  _mitfahrer(b, W) { return b.autos.map((w, t) => [w, b.S[t].feld]).filter(([, f]) => W.includes(b.bahn.felder[f].weg)); }
  /** Zeiger um eine Stunde rücken. Wer darauf steht, fährt mit */
  async rueck(b, d = 1, eil = 1) {
    const B = b.bahn, von = this.stunde, nach = d > 0 ? naechste(von) : vorige(von), S = b.scope, z = B.weg('ZEIGER'), k0 = [N.rad1(von), N.rad2(von)], k1 = [N.rad1(nach), N.rad2(nach)], dreht = k0[0] !== k1[0] || k0[1] !== k1[1], sek = (k0[1] !== k1[1] ? 3 : dreht ? 2.2 : 1.5) * eil;
    if (nach === 12) for (const [w, f] of this._mitfahrer(b, [B.weg('R12-N').i])) await b.sprung(w.i, z.felder[2 - B.weg('R12-N').felder.indexOf(f)]);
    const drauf = this._mitfahrer(b, [z.i]), unten = this._mitfahrer(b, [B.weg('GRUFT').i, B.weg('RAD2').i]), wer = [...drauf, ...unten], ort = v3(...N.pol(von, 16, 4)); play('k_uhrwerk_ruck', { at: ort, vol: 1, ref: 26 }); if (dreht) play('k_uhrwerk_rad', { at: v3(0, -4, 0), vol: 0.9, ref: 18 });
    await S.tween(sek, x => {
      const q = min(1, x * sek / (1.5 * eil)), k = q < 0.12 ? -0.05 * sin(q / 0.12 * PI / 2) : lerp(-0.05, 1, ((q - 0.12) / 0.88) ** 2.2), h = von + d * k; this.schau.zeiger = h; this._pts(z, N.zeigerPunkte(((h - 1) % 12 + 12) % 12 + 1)); const W = [z]; if (dreht) { const e = ease.both(x); this.schau.rad = k0.map((a, i) => lerp(a, k1[i], e)); W.push(...this._gruft(this.schau.rad)); }
      this._neu(...W); this.B.stell(this.schau); for (const [w, f] of wer) w.stell(f);
    }, ease.line);
    this.stunde = nach; this.richte(B); b.stelleAlle(); const s = v3(...N.pol(nach, 22, N.spitze(nach)[1])); play('k_uhrwerk_schlag', { at: s, vol: 1, ref: 30 }); fx.puff(s, 14, 0.9); this.schau.wucht = 1; for (const x of rig.hands) x.buzz(0.5, 90); await S.wait(0.35 * eil);
  }
  /** Mehrere Stunden vor oder zurück. Zwölf schlägt nur, wenn der Zeiger dort ankommt oder darüber läuft */
  async drehe(b, n) { for (let k = 0; k < abs(n); k++) { await this.rueck(b, Math.sign(n), abs(n) > 1 ? 0.62 : 1); if (this.stunde === 12) await this.mitternacht(b); } }
  /** Die Glocke schlägt, der Tod mäht über den Ring */
  async mitternacht(b) {
    const B = b.bahn, S = b.scope, R = N.RINGE.map((h, i) => B.weg(`R${h}-R${N.RINGE[(i + 1) % 6]}`).i), opfer = b.gruppen.filter(i => R.includes(B.felder[b.P[i].feld].weg)); play('k_uhrwerk_glocke', { at: v3(-30, 26, -40), vol: 1, ref: 60 }); this.B.laeute(6);
    b.ruf('Mitternacht', opfer.length ? 'Der Tod mäht über den Ring. Alle anderen bekommen Münzen aus dem Uhrwerk.' : 'Der Tod kommt, aber auf dem Ring steht niemand.', 3.2); await this.B.maehen(S, opfer.map(i => b.wagen[i]), w => { fx.blood(w.mitte(1.5), 26, 0.09, w.position.y + 0.06); play('hacken', { at: w.mitte(), vol: 1 }); });
    for (const i of b.gruppen) if (!opfer.includes(i)) b.geld(i, 8); await S.wait(0.6); for (const i of opfer) await b.leben(i, -35);
  }

  // --- Felder ---
  async vorbei(b, i, f, n) {
    const id = b.bahn.wege[f.weg].id; if (f.art === 'z') { const x = this.stunde === 12 ? 20 : 10; b.wagen[i].steh(); this.B.truhe(); play('k_uhrwerk_truhe', { at: f.pos, vol: 0.8 }); await b.scope.wait(0.5); b.geld(i, x); if (!n) await b.dinge(i, () => b.tuete.ding()); else await b.scope.wait(0.5); }
    if (f.art === 'l') return this.aufzug(b, i, f, n); void id;
  }
  haelt(b, i, f) { return f.art === 'l' || f.art === 'z'; }
  async landen(b, i, f) {
    if (f.art === 'l') { await b.scope.wait(0.2); return true; } if (f.art === 'z') return true;
    if (f.art === 'u') { await pendelfeld(b, i, f); return true; }
    if (f.art === 'h') { await this.stellrad(b, i); return true; } return false;
  }
  _wohin(h) { return N.balkon(h) ? h === 12 ? 'Mitternacht' : 'Balkon' : 'Einmündung'; }
  async stellrad(b, i) {
    const h = this.stunde, W = [1, 2, 3, -1], z = W.map(n => ((h - 1 + n) % 12 + 12) % 12 + 1), ueber = n => n > 0 && h + n >= 12 && h < 12, R = b.andere(i).filter(j => /^R\d+-R/.test(b.bahn.wege[b.bahn.felder[b.P[j].feld].weg].id)).length, ich = /^R\d+-R/.test(b.bahn.wege[b.bahn.felder[b.P[i].feld].weg].id);
    const k = await b.wahl(i, 'Stellrad', `Der Zeiger steht auf ${STUNDE[h]}. Wie weit drehst du ihn?`, [...W.map((n, q) => [n > 0 ? `${n} ${n > 1 ? 'Stunden' : 'Stunde'} vor` : '1 Stunde zurück', ueber(n) ? 'Um zwölf kommt der Tod' : `Dann zeigt er auf ${STUNDE[z[q]]}, ${this._wohin(z[q])}`]), ['Nicht drehen']], () => { const q = W.findIndex(ueber); return R && !ich && q >= 0 ? q : ich ? 3 : Math.floor(Math.random() * 3); }, { def: 4 });
    if (k < 4) await this.drehe(b, W[k]); else await b.scope.wait(0.2);
  }

  // --- Aufzug mit Gegengewicht ---
  _halt(k) { const [w, n] = HALTE[k]; return this.bahn.weg(w).felder[n]; }
  async aufzug(b, i, f) {
    const hier = HALTE.findIndex((_, k) => this._halt(k) === f.i); if (hier < 0) return; const da = this.lift === hier, preis = da || b.lage?.id === 'uw_lift' ? 0 : 4, L = [2, 1, 0].filter(k => k !== hier), arm = b.P[i].coins < preis; b.wagen[i].steh();
    const k = await b.wahl(i, 'Aufzug', da ? 'Der Korb steht hier. Die Fahrt ist frei und beendet deinen Zug.' : `Der Korb steht: ${HALTE[this.lift][2]}. Herrufen kostet ${preis ? `${preis} Münzen` : 'heute nichts'}, die Fahrt beendet deinen Zug.`, [...L.map(k => [HALTE[k][2], k > hier ? 'Hinauf' : 'Hinab', arm]), ['Weiterfahren']], () => { const s = b.bahn.schritte(f.i, b.bahn.sternfeld), q = L.map(k => b.bahn.schritte(this._halt(k), b.bahn.sternfeld)), m = min(...q); return m < s - 6 && !arm ? q.indexOf(m) : 2; }, { def: 2 });
    if (k > 1 || arm) return; if (preis) b.geld(i, -preis, true); await this.fahrt(b, i, hier, L[k]);
  }
  /** Fahrt von Halt a nach Halt z. Wer am Ziel steht, fährt als Gegengewicht in die andere Richtung */
  async fahrt(b, i, a, z) {
    const S = b.scope, w = b.wagen[i], F = this._halt(z), gegen = b.gruppen.filter(j => j !== i && b.P[j].feld === F); if (this.lift !== a) await S.tween(1.6 + abs(this.lift - a) * 0.8, (l => x => { this.schau.lift = lerp(l, a, x); })(this.lift), ease.both); this.lift = this.schau.lift = a;
    const X = N.SCHACHT, yo = this.B.liftY, p0 = w.position.clone(), d0 = w.rotation.y, schau = (ort, ry, wer = w) => { wer.setz(ort.clone().setY(ort.y - 0.06), v3(-sin(ry), 0, -cos(ry))); }, in_ = v3(X[0], yo(a), X[1]), hin = Math.atan2(p0.x - in_.x, p0.z - in_.z), dreh = (von, nach, k) => von + Math.atan2(sin(nach - von), cos(nach - von)) * k;
    await S.tween(1.3, k => schau(p0, dreh(d0, hin, k)), ease.both); await S.tween(1.5, k => schau(p0.clone().lerp(in_, k), hin), ease.both); play('k_uhrwerk_kette', { at: in_, vol: 0.9, ref: 14 });
    const G = gegen.map(j => [j, b.wagen[j], b.wagen[j].position.clone()]); if (G.length) b.ruf('Gegengewicht', `${G.map(([j]) => b.name(j)).join(' und ')} muss in die andere Richtung`, 2); const T = 1.6 + abs(yo(z) - yo(a)) / 5.2;
    await S.tween(T, k => { this.schau.lift = lerp(a, z, k); const y = lerp(yo(a), yo(z), k); schau(v3(X[0], y, X[1]), hin); G.forEach(([, g, p], q) => { const e = clamp(k * 6), y2 = lerp(yo(z), yo(a), k); g.position.set(lerp(p.x, X[0] + 3.4, e), lerp(p.y, y2, e), lerp(p.z, X[1] + 2.6 + q, e)); g.updateMatrixWorld(true); g._raeder(); }); }, ease.both);
    this.lift = this.schau.lift = z; const f = b.bahn.felder[F], ziel = f.pos.clone(), dz = Math.atan2(-f.dir.x, -f.dir.z), aus = Math.atan2(in_.x - ziel.x, in_.z - ziel.z), oben = v3(X[0], yo(z), X[1]);
    await S.tween(1.0, k => schau(oben, dreh(hin, aus, k)), ease.both); await S.tween(1.5, k => schau(oben.clone().lerp(ziel, k), aus), ease.both); await S.tween(0.9, k => schau(ziel, dreh(aus, dz, k)), ease.both); b.P[i].feld = F; w.stell(F); for (const [j, g] of G) { b.P[j].feld = this._halt(a); g.stell(b.P[j].feld); }
    b.neu = true; await S.wait(0.2);
  }

  // --- Ablauf ---
  /** Wer auf der Rutsche steht, rutscht bis auf den Ring */
  async rutsch(b, i) {
    const B = b.bahn, w = b.wagen[i], r = B.weg('RUTSCHE'), f = B.felder[b.P[i].feld], z = B.weiter(r.felder.at(-1))[0].feld; play('k_uhrwerk_rutsche', { at: w.position, vol: 0.8 }); let s = f.s, v = 0.5; await b.scope.until(() => { v = min(7.2, v + 3.6 * W.dt); s += v * W.dt; const o = B.ort(r, min(s, r.L - 6.2), w.quer * 0.4); w.v = v; w.setz(o.pos, o.dir); return s >= r.L - 6.2; }, 12);
    const q = w.strecke(r.felder.at(-1), z); let x = 0; await b.scope.until(() => { v = max(1.2, min(v, Math.sqrt(2 * 5 * max(0, q.len - x)) + 0.4)); x += v * W.dt; const o = q.at(clamp(x / q.len)); w.setz(o.pos, o.dir); return x >= q.len; }, 8); w.steh(); b.P[i].feld = z; w.stell(z); b.neu = true;
  }
  async danach(b, i) {
    for (const j of b.gruppen) if (b.bahn.felder[b.P[j].feld].weg === b.bahn.weg('RUTSCHE').i) await this.rutsch(b, j); const t = b.tv[i]; this.alt[t] = this.jetzt[t] ?? b.bahn.start; this.jetzt[t] = b.P[i].feld; await this.drehe(b, b.lage?.id === 'uw_sommer' ? 2 : 1);
  }
  async anfang(b) {
    const S = b.scope; this.alt = b.gruppen.map(() => b.bahn.start); this.jetzt = [...this.alt]; await b.riesig(true); b.ruf('Der Stundenzeiger', 'Er ist die Brücke von der Nabe zum Rand. Nach jedem Zug rückt er eine Stunde weiter.', 4.2); await S.wait(1.4); await this.rueck(b, 1); await S.wait(0.3); await this.rueck(b, 1); await S.wait(0.6);
    b.ruf('Mitternacht', 'Steht er auf zwölf, mäht der Tod über den Ring. Wer dort steht, verliert 35 Leben.', 4); await this.B.vorschau(S); await b.riesig(false);
  }
  stand() { return { h: this.stunde, z: this.balk, l: this.lift, j: this.jetzt, a: this.alt }; }
  setzStand(s) { if (!s) return; this.stunde = s.h; this.balk = s.z; this.lift = s.l; this.jetzt = [...s.j]; this.alt = [...s.a]; this.richte(); }
  malKarte(g, X, Y, s) {
    const h = this.stunde, [r, y] = N.spitze(h), e = N.pol(h, r, y); g.strokeStyle = '#fff'; g.lineWidth = 6 * s; g.beginPath(); g.moveTo(X({ x: 0 }), Y({ z: 0 })); g.lineTo(X({ x: e[0] }), Y({ z: e[2] })); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(X({ x: 0 }), Y({ z: 0 }), 5 * s, 0, 7); g.fill(); g.font = `${7.5 * s}px Titel`; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const k of [12, 3, 6, 9]) { const p = N.pol(k, 16, 0); g.fillStyle = k === h ? '#fff' : '#777'; g.fillText({ 12: 'XII', 3: 'III', 6: 'VI', 9: 'IX' }[k], X({ x: p[0] }), Y({ z: p[2] })); } g.strokeStyle = '#fff'; g.lineWidth = 1.6 * s; const q = N.SCHACHT; g.strokeRect(X({ x: q[0] - 3 }), Y({ z: q[1] - 3 }), 6 * s, 6 * s); g.fillStyle = '#fff'; g.font = `${5 * s}px Titel`; g.fillText('KSG'[this.lift], X({ x: q[0] }), Y({ z: q[1] }) + 0.4 * s);
  }
  weg() { this.B?.weg(); }
}
