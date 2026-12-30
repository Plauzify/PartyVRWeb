// Das Marionettentheater: Man fährt über die Bühne, durch Logen, Graben und Schnürboden. Alle zwei Runden wird auf offener Szene umgebaut,
// dabei legt sich das Netz der Bühnenwege neu. Ein Verfolger wandert durchs Haus, und über allem hängen die Hände des Puppenspielers.
import * as THREE from 'three';
import { W, v3, clamp, lerp, rand, ease } from '../../kern/welt.js';
import { play } from '../../kern/ton.js';
import { fx } from '../../kern/effekte.js';
import { rig } from '../../kern/rig.js';
import { has } from '../../kern/modelle.js';
import { leute } from '../../figuren/leute.js';
import { Karte } from '../karte.js';
import * as N from './marionette-netz.js';
import { Bau, KREIS } from './marionette-bau.js';
import { ereignisse, meldungen, auftritt } from './marionette-ereignisse.js';
import './marionette-stoff.js';

export const paket = 'marionette';
const { sin, cos, PI, abs, min, max, hypot, atan2 } = Math, OHNELICHT = ['G-U', 'U-H', 'P-G', 'G-L2'], dreh = (a, b, k) => a + atan2(sin(b - a), cos(b - a)) * k;

export default class extends Karte {
  static paket = 'marionette';
  constructor() {
    super(); Object.assign(this, { id: 'marionette', name: 'Das Marionettentheater', about: 'Drei Akte, drei Wegenetze. Und jemand hält die Fäden.', musik: 'spuk', seed: 31, start: 'A', knoten: N.KNOTEN, wege: N.WEGE.map(w => { const o = { ...w }; for (const k of ['rand', 'stuetze']) if (typeof o[k] === 'string' && !has(o[k])) o[k] = true; return o; }), gaeste: 0, berge: false, laterne: null, sterne: 7, gelaende: 0, himmel: null });
    this.licht = { sun: [0.32, 0.86, 0.52], shade: 0.5, light: 1, fog: [0.1, 48, 190, 1] }; this.sichtweite = 150; this.schattenmass = [0, 0, -2, 88]; this.weite = 172; this.riesenhoehe = 12; this.randton = 0.5; this.strasse = ['mt_brett', 0.84];
    this.mischung = 'bbbbbbbrrrgpkkdbg'; this.setze = { t: [2, 60], m: [2, 40], w: [2, 40], g: [6, 10], p: [4, 10] };
    this.arten = {
      l: { name: 'Rampenlicht', text: 'Der Verfolger springt auf dich', hell: true, mal: (g, v) => { g.beginPath(); g.moveTo(-16, -78); g.lineTo(16, -78); g.lineTo(58, 44); g.lineTo(-58, 44); g.closePath(); g.stroke(); g.beginPath(); g.ellipse(0, 48, 62, 20, 0, 0, 7); g.fill(); g.fillStyle = v; g.fillRect(-26, -90, 52, 20); } },
      f: { name: 'Faden', text: 'Kauf einen Faden, die Hand versetzt einen Gegner', hell: false, mal: g => { g.lineWidth = 12; g.beginPath(); g.moveTo(-62, -52); g.lineTo(62, -52); g.moveTo(0, -80); g.lineTo(0, -26); g.stroke(); g.lineWidth = 5; for (const [a, b] of [[-54, -26], [0, 0], [54, 26]]) { g.beginPath(); g.moveTo(a, -48); g.lineTo(b, 28); g.stroke(); } g.beginPath(); g.arc(0, 30, 17, 0, 7); g.fill(); g.fillRect(-20, 46, 40, 34); } },
      a: { name: 'Auftritt', text: 'Im Wald, auf dem Meer und in der Hölle passiert hier Verschiedenes', hell: false, mal: (g, v, h) => { g.beginPath(); g.moveTo(-70, -66); g.lineTo(70, -66); g.lineTo(70, 66); g.quadraticCurveTo(40, 6, 14, -58); g.lineTo(-14, -58); g.quadraticCurveTo(-40, 6, -70, 66); g.closePath(); g.fill(); g.beginPath(); g.arc(0, 40, 20, 0, 7); g.stroke(); void h; } },
      h: { name: 'Garderobe', text: 'Eine neue Maske. +35 Leben', hell: true, mal: (g, v, h) => { g.beginPath(); g.moveTo(-56, -58); g.quadraticCurveTo(0, -36, 56, -58); g.quadraticCurveTo(62, 30, 0, 74); g.quadraticCurveTo(-62, 30, -56, -58); g.fill(); g.strokeStyle = h; g.lineWidth = 11; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 25, -8, 13, PI, 0); g.stroke(); } g.beginPath(); g.arc(0, 16, 26, 0.3, PI - 0.3); g.stroke(); } },
      v: { name: 'Bühnenmaschine', text: 'Hebt dich an einen anderen Ort', hell: true, mal: g => { g.fillRect(-60, 34, 120, 18); g.lineWidth = 9; g.beginPath(); g.moveTo(-40, 74); g.lineTo(40, 34); g.moveTo(40, 74); g.lineTo(-40, 34); g.stroke(); g.beginPath(); g.moveTo(0, -84); g.lineTo(-40, -34); g.lineTo(-14, -34); g.lineTo(-14, 20); g.lineTo(14, 20); g.lineTo(14, -34); g.lineTo(40, -34); g.closePath(); g.fill(); } },
    };
    this.fest = [
      ['A-P', 0, 'b'], ['A-P', 1, 'k'], ['A-P', 2, 'e', 'zugabe'], ['A-P', 3, 's'], ['P-V', 0, 'b'], ['P-V', 1, 'g'], ['P-V', 2, 'l'], ['P-V', 3, 'e', 'eisen'], ['P-V', 4, 'b'], ['P-G', 1, 'k'], ['P-G', 4, 'e', 'duett'], ['G-L2', 2, 'r'], ['G-L2', 6, 'h'], ['G-U', 2, 'k'], ['G-U', 4, 'e', 'souffleur'], ['U-H', 1, 'v'], ['U-H', 4, 'k'], ['U-H', 6, 'e', 'rollentausch'], ['U-H', 9, 'g'],
      ['B1', 1, 'a'], ['B1', 2, 'l'], ['B2', 1, 'k'], ['B2', 2, 'a'], ['B2', 3, 'e', 'falltuer'], ['B3', 1, 'e', 'messer'], ['B3', 2, 'a'], ['B4', 1, 'a'], ['B4', 3, 'l'], ['B5', 1, 'k'], ['B5', 2, 'a'], ['B5', 3, 'e', 'falltuer'], ['BL-W', 0, 'b'], ['BL-W', 1, 'r'], ['BL-W', 2, 'f'], ['BL-W', 3, 'k'], ['BL-W', 4, 'b'], ['BR-F', 0, 'b'], ['BR-F', 1, 'p'], ['BR-F', 2, 'h'], ['BR-F', 3, 'k'], ['BR-F', 4, 'b'],
      ['W-S1', 3, 'k'], ['W-S1', 7, 'e', 'sandsack'], ['S2-S1', 3, 'f'], ['S2-S1', 6, 'e', 'hand'], ['S2-S1', 9, 'l'], ['S2-F', 2, 'k'], ['S2-F', 6, 'e', 'sandsack'], ['S1-L1', 3, 'e', 'vorhang'], ['L2-S2', 3, 'e', 'vorhang'], ['L1-A', 1, 'v'], ['L1-A', 5, 'e', 'verbeugung'], ['L2-A', 2, 'f'], ['L2-A', 5, 'e', 'kronleuchter'], ['F-H', 3, 's'], ['F-H', 6, 'e', 'messer'], ['H-W', 3, 'e', 'los'], ['H-W', 5, 's'], ['H-W', 8, 'h'],
    ];
    this.ereignisse = ereignisse; this.meldungen = meldungen;
    /** akt: 0 Wald, 1 Meer, 2 Hölle. stimm: Laune des Publikums −3…3. spot: Feld im Lichtkreis. eisen: so viele Runden bleibt der eiserne Vorhang unten. luege: Wegnamen vertauscht */
    this.akt = 0; this.stimm = 0; this.spot = -1; this.eisen = 0; this.luege = false; this.fluege = 0;
  }
  land(x, z) { return N.land(x, z); }
  /** Böden über dem Kellergrund: Bühne, Drehscheibe, Deck des Schiffs */
  ebene(x, z) { if (z > N.RAMPE || N.schlitz(x, z)) return null; if (hypot(x, z + 27) < 5) return this.B?.schau.mh ?? 0; if (this.akt === 1 && abs(z + 27) < 4.6 && x > -13 && x < 11) return 3.3; return 0; }
  platz(k) { return k !== 'M'; }
  kulisse(h) { this.B = new Bau(this, h); if (this.spot < 0) this.spot = h.bahn.weg('P-V').felder[1]; this.richte(h.bahn); }
  takt(dt, t) { this.B?.takt(dt, t); }
  offen(w) { return this.eisen > 0 && w.id === 'P-V' ? 'Der eiserne Vorhang ist unten' : true; }

  // --- Bühnenwege ---
  _pts(w, pts) { w.pts = pts; w.n = pts.length - 1; let l = 0; for (let i = 1; i < pts.length; i++) l += pts[i].distanceTo(pts[i - 1]); w.L = l; this.bahn._stell(w); }
  _malen() { const B = this.bahn; if (!B.scheiben) return; for (const id of N.BWEGE) for (const i of B.weg(id).felder) B._scheibe(B.felder[i]); B.scheiben.geometry.attributes.position.needsUpdate = true; }
  _probe(w, n) { return Array.from({ length: n + 1 }, (_, k) => this.bahn.ort(w, w.L * k / n).pos.clone()); }
  /** Wege des Akts ins Netz eintragen */
  _lege(akt, B = this.bahn) { const A = N.AKTE[akt]; this.akt = akt; B.kn.M.p.y = A.mh; for (const id of N.BWEGE) { const [von, nach, punkte] = A.wege[id]; B.verlege(id, { von, nach, punkte }); } this.namen(B); }
  /** Wegnamen: die richtigen oder, wenn der Souffleur lügt, an jeder Kreuzung vertauscht */
  namen(B = this.bahn) { const A = N.AKTE[this.akt].wege; for (const w of B.wege) w.name = A[w.id]?.[3] ?? N.WEGE[w.i].name; if (this.luege) for (const k of Object.values(B.kn)) if (k.raus.length > 1) { const L = k.raus.map(i => B.wege[i]), n = L.map(w => w.name); L.forEach((w, q) => { w.name = n[(q + 1) % n.length]; }); } }
  richte(B = this.bahn) { this._lege(this.akt, B); this.B.stell(this.akt); this.B.leuchte(B.felder[this.spot]); this.B.licht.copy(B.felder[this.spot].pos); this.B.stimm = this.stimm; this.B._eisen(this.eisen > 0 ? 1 : 0); }
  /** Bühnenbild wechseln, ohne die Sicht zu ändern: Altes fährt ab, Wege gleiten in ihre neue Lage, Neues kommt. Wer darauf steht, fährt mit */
  async umbau(b, nach, sek = 8) {
    const von = this.akt, S = b.scope, B = this.bahn, U = this.B; if (von === nach) return; const Wg = N.BWEGE.map(id => B.weg(id)), P0 = Wg.map(w => this._probe(w, 40)), m0 = N.AKTE[von].mh, m1 = N.AKTE[nach].mh, wer = b.autos.map((w, t) => [w, b.S[t].feld]).filter(([, f]) => Wg.some(w => w.felder.includes(f))); this._lege(nach); const P1 = Wg.map(w => this._probe(w, 40)); U.umbau = true; let laut = 0; const fertig = () => { U.umbau = false; S.offs.delete(fertig); this.richte(); b.stelleAlle(); }; S.onStop(fertig);
    await S.tween(sek, x => {
      const a = clamp(1 - x / 0.42), z = clamp((x - 0.45) / 0.55), k = clamp((x - 0.2) / 0.55), e = k * k * (3 - 2 * k); U._bild(von, a, U.t); U._bild(nach, z, U.t); U._hebe(lerp(m0, m1, e)); U.scheibe.rotation.y = e * PI; U.schau.dreh = (von + e) * 5;
      Wg.forEach((w, i) => this._pts(w, P0[i].map((p, j) => { const q = p.clone().lerp(P1[i][j], e); q.y += sin(PI * e) * 0.5; return q; }))); this._malen(); U.planke(von, nach, k); for (const [w, f] of wer) w.stell(f); if (x > laut) { laut += 0.17; play('s_holz', { at: v3(rand(-18, 18), 2, rand(-34, -8)), vol: 0.55, ref: 26, rate: rand(0.7, 1.1) }); }
    }, ease.line);
    fertig(); B.schatten(); if (B.sternfeld !== undefined) B.sternAuf(B.sternfeld); b.neu = true;
  }
  /** Alle sehen dasselbe große Ding von einem festen Platz aus, auch wer gerade dran ist. ort: Füße des Riesen, blick: Neigung, gier: Richtung */
  async vonOben(b, ort, blick, f, gier = 0) {
    const S = b.scope, war = b.riese, muss = b.muss; b.muss = false; await rig.iris(S, false, 0.22); await b.riesig(true, false); rig.place(v3(...ort), gier); if (!rig.xr) rig.look.x = blick; b.hinw?.free(); b.hinw = null; await rig.iris(S, true, 0.3);
    await f(); await rig.iris(S, false, 0.22); if (war && !muss) b._rplatz(); else await b.riesig(false, false); b.muss = muss; await rig.iris(S, true, 0.3);
  }
  async wechsel(b, nach) { play('k_marionette_gong', { vol: 0.8 }); await this.vonOben(b, [0, -2, 9], -0.3, async () => { b.ruf(N.AKTE[nach].name, N.AKTTEXT[nach], 4.6); play('k_marionette_umbau', { at: v3(0, 6, -22), vol: 0.9, ref: 34 }); await this.umbau(b, nach, 8); await b.scope.wait(0.9); }); }

  // --- Publikum und Verfolger ---
  laune(d) { this.stimm = clamp(this.stimm + d, -3, 3); this.B.stimm = this.stimm; if (d) play(d > 0 ? 'glocke' : 'traurig', { at: v3(0, 26, 6), vol: 0.4, ref: 26 }); }
  _hell(f) { const w = this.bahn.wege[f.weg]; return !OHNELICHT.includes(w.id); }
  imKreis(b, i) { const p = b.bahn.felder[b.P[i].feld].pos, q = b.bahn.felder[this.spot].pos; return hypot(p.x - q.x, p.z - q.z) < KREIS && abs(p.y - q.y) < 4; }
  /** Der Wagen von i steht im Licht: Beifall oder faules Obst, je nach Laune */
  async imLicht(b, i) {
    const S = b.scope, m = this.stimm, w = b.wagen[i]; if (m > 0) { this.B.publikum(1, 4); const n = 4 + 2 * m; b.ruf('Applaus', `${b.verb(i, 'steht', 'stehen')} im Licht, und das Haus tobt`, 2); for (let k = 0; k < 7; k++) fx.fly('stern', v3(rand(-14, 14), 2, 44), w.mitte(1.4).add(v3(rand(-1, 1), rand(0, 1), rand(-1, 1))), 1, 0.25, 1.5 + 0.1 * k, 7); await S.wait(1.3); b.geld(i, n); await S.wait(1.1); return; }
    if (!m) { this.B.publikum(0); b.ruf('Höfliches Räuspern', 'Das Publikum weiß noch nicht, was es von dir halten soll', 1.8); await S.wait(0.8); b.geld(i, 2); await S.wait(1); return; }
    this.B.publikum(-1, 4); b.ruf('Buh!', `Faules Gemüse für ${b.name(i)}`, 1.8); await S.wait(0.6); for (let k = 0; k < 6; k++) { const von = v3(rand(-22, 22), 3, rand(41, 54)), z = w.mitte(1.3).add(v3(rand(-0.8, 0.8), rand(-0.3, 0.5), rand(-0.8, 0.8))); fx.fly('torte', von, z, 1, 1.1, 1.1 + k * 0.12, 8); S.wait(1.1 + k * 0.12).then(() => { play('platsch', { at: z, vol: 0.6 }); fx.puff(z, 6, 0.3, 0.3); }, () => {}); } await S.wait(1.9); await b.leben(i, -4 - 4 * -m); this.laune(1);
  }
  /** Der Verfolger wandert drei Felder weiter, an Kreuzungen auf gut Glück */
  async wandern(b) { const B = this.bahn; let f = this.spot; for (let k = 0; k < 3; k++) { const L = B.weiter(f).map(x => x.feld).filter(x => this._hell(B.felder[x])); f = L.length ? b.rng.pick(L) : B.weg('P-V').felder[0]; } if (!this._hell(B.felder[f])) f = B.weg('A-P').felder[1]; this.spot = f; this.B.leuchte(B.felder[f]); b.neu = true; await b.scope.wait(0.7); }
  async rampenlicht(b, i, f) {
    const S = b.scope; this.spot = f.i; this.B.leuchte(f); play('klick', { at: f.pos, vol: 0.8 }); await S.wait(1.3); const L = ['eiskalt', 'feindselig', 'mürrisch', 'unentschlossen', 'freundlich', 'begeistert', 'außer sich'][this.stimm + 3], k = await b.wahl(i, 'Rampenlicht', `Alle sehen dich an. Das Publikum ist ${L}.`, [['Verbeugen', 'Die Stimmung steigt ein wenig'], ['Kunststück', 'Gelingt es, tobt das Haus. Sonst tut es weh'], ['Beschimpfen', 'Die Stimmung fällt tief, das trifft den Nächsten im Licht']], () => this.stimm > 1 ? (Math.random() < 0.5 ? 2 : 0) : Math.random() < 0.5 ? 1 : 0, { def: 0 });
    if (k === 2) { this.laune(-3); this.B.publikum(-1, 3); await b.ansage('Unerhört', 'Das merken sie sich. Der Nächste im Licht bezahlt dafür.', 1.9); return; }
    if (k === 1) { const gut = b.rng.f() < 0.55; const w = b.wagen[i], r0 = w.rotation.y, y0 = w.position.y; play('trommel', { vol: 0.7 }); if (!b.mein(i) || b.riese) { await S.tween(1.5, x => { w.position.y = y0 + sin(x * PI) * 3.4; w.rotation.y = r0 + x * PI * 2; w.updateMatrixWorld(true); w._raeder(); }); w.stell(f.i); } else await S.wait(1.5); if (!gut) { this.laune(-1); this.B.publikum(-1, 3); fx.boom(w.mitte(1), 1); play('kawumm', { at: w.mitte(), vol: 0.7 }); await b.leben(i, -12); await b.ansage('Danebengegangen', 'Das Publikum lacht, aber nicht mit dir.', 1.6); return; } this.laune(2); } else this.laune(1);
    await this.imLicht(b, i);
  }

  // --- Fäden ---
  /** n Felder zurück. An Einmündungen der Weg mit der kleinsten Nummer, der offen ist */
  zurueck(f, n) { const B = this.bahn; while (n-- > 0) { const w = B.wege[B.felder[f].weg], k = w.felder.indexOf(f); if (k > 0) f = w.felder[k - 1]; else { const v = B.wege.filter(x => x.nach === w.von && this.offen(x) === true)[0]; if (!v) break; f = v.felder.at(-1); } } return f; }
  /** Die Hand hebt den Wagen von j an vier Fäden hoch und setzt ihn auf ein anderes Feld */
  async hebe(b, j, ziel) {
    const S = b.scope, R = this.B.riese, w = b.wagen[j], z = b.bahn.felder[ziel].pos, k = (w.position.x + z.x) / 2 > 0 ? 1 : 0, H = R.haende[k], tief = b.bahn.felder[ziel].pos.y < -1 || w.position.y < -1, ich = b.mein(j) && !b.riese, y0 = w.position.y, ueber = () => w.position.clone().add(v3(0, 10.5, -5.5)); H.tempo = 34; H.griff = 0.35; R.puppen[k].an = false; if (tief) { await b.sprung(j, ziel); R.puppen[k].an = true; H.tempo = 9; return; }
    R.hole(k, ueber()); await S.wait(2.1); R.knarz(); H.griff = 0.72; R.last = { k, o: w }; const ende = () => { R.last = null; R.hole(k, null); H.tempo = 9; R.puppen[k].an = true; S.offs.delete(ende); }; S.onStop(ende); play('k_marionette_seil', { at: w.position, vol: 0.9 }); w.steh(); const setz = () => { w.updateMatrixWorld(true); w._raeder(); H.ziel = ueber(); };
    await S.tween(2.6, x => { w.position.y = y0 + 5.2 * x; w.rotation.z = 0.05 * sin(x * 5); setz(); }); if (ich) await rig.iris(S, false, 0.25); const p0 = w.position.clone(), p1 = z.clone().add(v3(0, 5.2, 0)); await S.tween(clamp(p0.distanceTo(p1) / 22, 0.8, 2.4), x => { w.position.lerpVectors(p0, p1, x); w.position.y += sin(x * PI) * 5; setz(); }); b.P[j].feld = ziel; w.stell(ziel); const y1 = w.position.y; w.position.y = y1 + 5.2; setz(); for (const q of b.team(j)) leute.f[q].snap = true; if (ich) await rig.iris(S, true, 0.25);
    await S.tween(1.9, x => { w.position.y = y1 + 5.2 * (1 - x); w.rotation.z = 0.04 * sin(x * 6) * (1 - x); setz(); }); w.stell(ziel); play('s_holz', { at: w.position, vol: 0.8 }); ende(); b.neu = true; await S.wait(0.4);
  }
  async faden(b, i) {
    const P = b.P[i], L = [4, 8, 10], k = await b.wahl(i, 'Ein Faden zu verkaufen', `Von oben senkt sich eine Schlinge aus Zwirn. Was soll die Hand für dich tun? Du hast ${P.coins} Münzen.`, [[`Zurückziehen  ${L[0]}`, 'Ein Gegner landet fünf Felder weiter hinten', P.coins < L[0]], [`Ins Licht  ${L[1]}`, 'Ein Gegner landet im Verfolger, die Laune ist dir bekannt', P.coins < L[1]], [`Vor den Start  ${L[2]}`, 'Ein Gegner landet am Eingang des Saals', P.coins < L[2]], ['Nichts']], () => { const g = [0, 1, 2].filter(q => P.coins >= L[q] + 4 && (q !== 1 || this.stimm < 0)); return g.length && Math.random() < 0.8 ? g[Math.floor(rand(0, g.length))] : 3; }, { def: 3 }); if (k > 2 || P.coins < L[k]) return;
    const j = await b.waehle(i, 'Welcher Wagen?', 'Die Hand wartet.', x => b.P[x].stars * 20 + b.P[x].coins); b.geld(i, -L[k], true); b.ruf('Die Hand kommt', `${b.name(i)} zieht an den Fäden von ${b.name(j)}`, 2.4); await this.hebe(b, j, k === 0 ? this.zurueck(b.P[j].feld, 5) : k === 1 ? this.spot : b.bahn.start); if (k === 1) await this.imLicht(b, j);
  }

  // --- Bühnenmaschinen ---
  async _roll(b, i, von, nach, s) { const w = b.wagen[i], a = von.clone(), d = nach.clone().sub(a); await b.scope.tween(s, x => w.setz(a.clone().addScaledVector(d, x), d)); }
  /** Versenkung: von der Unterbühne auf der Drehscheibe mitten in den Akt */
  async versenkung(b, i, frei = false) {
    const S = b.scope, B = b.bahn, U = this.B, w = b.wagen[i], P = b.P[i], preis = 5, k = frei ? 0 : await b.wahl(i, 'Versenkung', `Die Drehscheibe hebt dich hinauf in die Mitte der Bühne. Dort läuft: ${N.AKTE[this.akt].name}.`, [[`Hinauf  ${preis}`, 'Beendet die Fahrt', P.coins < preis], ['Weiterfahren']], () => Math.random() < 0.6 ? 0 : 1, { def: 1 }); if (k || (!frei && P.coins < preis)) return false; if (!frei) b.geld(i, -preis, true); w.steh();
    const ziel = B.wege.filter(x => x.nach === 'M')[0].felder.at(-1), F = B.felder[ziel], mh = N.AKTE[this.akt].mh, un = N.UY + 0.25, ich = b.mein(i) && !b.riese, ry = atan2(-F.dir.x, -F.dir.z), vor = v3(-sin(ry), 0, -cos(ry)); play('k_marionette_umbau', { at: v3(0, -6, -27), vol: 0.7 }); await S.tween(2.2, x => { U._hebe(lerp(mh, un, x)); U.schau.dreh = -x * 2; });
    if (ich) await rig.iris(S, false, 0.25); w.setz(v3(0, un, -27), vor); for (const q of b.team(i)) leute.f[q].snap = true; if (ich) await rig.iris(S, true, 0.25); await S.tween(clamp((mh - un) / 2.1, 3, 6), x => { const y = lerp(un, mh, x); U._hebe(y); U.schau.dreh = -2 + x * 2; w.setz(v3(0, y + 0.02, -27), vor); }); U._hebe(mh); play('s_holz', { at: w.position, vol: 0.9 });
    b.P[i].feld = ziel; await S.tween(1.1, x => w.setz(v3(0, mh + 0.02, -27).lerp(F.pos, x), vor)); w.stell(ziel); b.neu = true; return true;
  }
  /** Wolkenwagen: von der linken Loge quer durch den Saal an die Rampe */
  async wolke(b, i, frei = false) {
    const S = b.scope, U = this.B, B = b.bahn, w = b.wagen[i], P = b.P[i], preis = 6, k = frei ? 0 : await b.wahl(i, 'Wolkenwagen', 'Eine Wolke aus Blech und Gips fliegt dich über das Publikum hinweg an die Rampe.', [[`Einsteigen  ${preis}`, 'Beendet die Fahrt', P.coins < preis || this.eisen > 0], ['Weiterfahren']], () => Math.random() < 0.55 ? 0 : 1, { def: 1 }); if (k || (!frei && P.coins < preis) || this.eisen > 0) return false; if (!frei) b.geld(i, -preis, true); w.steh();
    const ziel = B.weg('P-V').felder.at(-1), F = B.felder[ziel], a = U.wolkeOrt.clone(), z = v3(0, 1.2, 12), ich = b.mein(i) && !b.riese; U.fahrt = true; const ende = () => { U.fahrt = false; S.offs.delete(ende); }; S.onStop(ende); if (ich) await rig.iris(S, false, 0.25); const c = new THREE.CatmullRomCurve3([a, v3(-38, 11, 40), v3(-17, 11.5, 33), v3(-3, 6, 21), z]), yaw = o => atan2(-o.x, -o.z), setz = x => { const p = c.getPointAt(x), t = c.getTangentAt(min(0.98, x)), ry = lerp(yaw(c.getTangentAt(0.12)), 0, clamp(x * 1.25)); U.wolke.position.copy(p); U.wolke.rotation.set(0, ry + PI, 0); U.wolke.updateMatrixWorld(true); w.setz(v3(p.x, p.y + 0.02, p.z), v3(-sin(ry), 0, -cos(ry))); void t; }; setz(0); for (const q of b.team(i)) leute.f[q].snap = true; if (ich) await rig.iris(S, true, 0.25);
    play('k_marionette_umbau', { at: a, vol: 0.5, rate: 1.2 }); U.publikum(0); await S.tween(c.getLength() / 6.4, setz); await this._roll(b, i, z, F.pos, 1.7); b.P[i].feld = ziel; w.stell(ziel); b.neu = true; S.tween(7, x => { U.wolke.position.copy(c.getPointAt(1 - x)); U.wolke.rotation.y = lerp(PI, PI * 0.5, x); }).then(ende, ende); return true;
  }

  // --- Ablauf ---
  haelt(b, i, f) { return f.art === 'v'; }
  async vorbei(b, i, f) { if (f.art !== 'v') return; const w = b.bahn.wege[f.weg].id; if (await (w === 'U-H' ? this.versenkung(b, i) : this.wolke(b, i))) return 'halt'; }
  async landen(b, i, f) {
    if (f.art === 'v') { await b.scope.wait(0.2); return true; } if (f.art === 'l') { await this.rampenlicht(b, i, f); this.vomLicht = true; return true; } if (f.art === 'f') { await this.faden(b, i); return true; } if (f.art === 'a') { await auftritt(b, i); return true; }
    if (f.art === 'h') { play('s_lach', { at: b.wagen[i].mitte(), vol: 0.4 }); await b.ansage('Garderobe', 'Neue Maske, neues Gesicht. Die Wunden bleiben darunter und zählen nicht mehr.', 1.9); await b.leben(i, 35); return true; } return false;
  }
  async danach(b, i) { if (!this.vomLicht && this.imKreis(b, i)) await this.imLicht(b, i); this.vomLicht = false; await this.wandern(b); }
  async runde(b, r) {
    if (this.luege) { this.luege = false; this.namen(); } if (this.eisen > 0 && --this.eisen === 0) { play('k_marionette_vorhang', { at: v3(0, 12, 6), vol: 0.8, ref: 30 }); b.scope.tween(3, k => this.B._eisen(1 - k)).catch(() => {}); b.ruf('Der eiserne Vorhang hebt sich', 'Der Weg auf die Bühne ist wieder frei.', 2); await b.scope.wait(1.4); }
    if (r > 1 && r % 2 === 1) await this.wechsel(b, (this.akt + 1) % 3); else if (r % 2 === 0) { b.ruf('Letzte Runde in diesem Akt', `Danach wird umgebaut: ${N.AKTE[(this.akt + 1) % 3].name}`, 2.4); await b.scope.wait(1.2); }
  }
  async anfang(b) {
    const S = b.scope, U = this.B; U._samt(0); await this.vonOben(b, [0, 5, 37], -0.2, async () => {
      b.ruf(this.name, 'Der Vorhang geht auf.', 2.6); U.publikum(1, 3); play('k_marionette_vorhang', { at: v3(0, 12, 5), vol: 1, ref: 34 }); await S.tween(2.6, k => U._samt(k)); await S.wait(0.5); b.ruf('Drei Akte', 'Alle zwei Runden wird umgebaut. Dann führen die Wege auf der Bühne woandershin.', 4.2); play('k_marionette_umbau', { at: v3(0, 6, -22), vol: 0.7, ref: 34 }); await S.wait(3.9); b.ruf('Der Verfolger', 'Wer nach seinem Zug im Lichtkreis steht, bekommt Beifall oder faules Gemüse. Der Zeiger über der Bühne zeigt die Laune.', 4.6); await S.wait(4.7);
    }); U._samt(1);
  }
  stand() { return { a: this.akt, s: this.stimm, l: this.spot, e: this.eisen, u: this.luege }; }
  setzStand(s) { if (!s) return; this.akt = s.a; this.stimm = s.s; this.spot = s.l; this.eisen = s.e; this.luege = s.u; this.richte(); }
  malKarte(g, X, Y, s) {
    const p = (x, z) => [X({ x }), Y({ z })]; g.strokeStyle = '#fff'; g.lineWidth = 1.2 * s; g.beginPath(); g.moveTo(...p(-36, 6)); g.lineTo(...p(-29, 6)); g.moveTo(...p(29, 6)); g.lineTo(...p(36, 6)); g.stroke(); if (this.eisen > 0) { g.setLineDash([3 * s, 2 * s]); g.lineWidth = 2.4 * s; g.beginPath(); g.moveTo(...p(-29, 6)); g.lineTo(...p(29, 6)); g.stroke(); g.setLineDash([]); }
    const l = this.bahn.felder[this.spot]?.pos; if (l) { g.lineWidth = 1.6 * s; g.beginPath(); g.arc(X(l), Y(l), KREIS * s, 0, 7); g.stroke(); g.globalAlpha = 0.25; g.fillStyle = '#fff'; g.fill(); g.globalAlpha = 1; } g.fillStyle = '#fff'; g.font = `${8 * s}px Titel`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(N.AKTE[this.akt].name, ...p(0, -80)); const c = p(0, 80); g.lineWidth = 1.4 * s; g.beginPath(); g.arc(c[0], c[1] + 2 * s, 7 * s, PI, 0); g.stroke(); const a = -PI / 2 + this.stimm / 3 * 1.27; g.lineWidth = 2 * s; g.beginPath(); g.moveTo(c[0], c[1] + 2 * s); g.lineTo(c[0] + cos(a) * 6 * s, c[1] + 2 * s + sin(a) * 6 * s); g.stroke();
  }
  weg() { this.B?.weg(); }
}
void W; void max;
