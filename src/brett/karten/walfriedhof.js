// Der Walfriedhof: ein zugefrorenes Meer mit sechs Wegen über dünnes Eis. Jeder Wagen hinterlässt Risse, beim dritten Mal bricht es.
// Darunter zieht der Alte dem Führenden hinterher und stößt alle drei Runden dort durch, wo er ihn gewittert hat.
import { W, v3, clamp, lerp, ease } from '../../kern/welt.js';
import { play } from '../../kern/ton.js';
import { fx } from '../../kern/effekte.js';
import { rig } from '../../kern/rig.js';
import { has } from '../../kern/modelle.js';
import { Karte } from '../karte.js';
import * as N from './walfriedhof-netz.js';
import { Bau } from './walfriedhof-bau.js';
import { ereignisse, meldungen, harpunenturm, eisloch } from './walfriedhof-ereignisse.js';
import './walfriedhof-stoff.js';

export const paket = 'walfriedhof';
const { sin, cos, PI, abs, min, max, hypot } = Math, FREI = 2, HALTE = [['D-L', 10, 'Leuchtturm'], ['V-H', 6, 'Fangdeck']];

export default class extends Karte {
  static paket = 'walfriedhof';
  constructor() {
    super(); const da = w => typeof w.stuetze === 'string' && !has(w.stuetze) ? { ...w, stuetze: true, rand: true } : w;
    Object.assign(this, { id: 'walfriedhof', name: 'Der Walfriedhof', about: 'Dünnes Eis, das beim dritten Wagen bricht, und darunter etwas Altes.', musik: 'vulkan', seed: 41, start: 'A', knoten: N.KNOTEN, wege: N.WEGE.map(da), gaeste: 0, berge: false, laterne: has('wf_laterne') ? 'wf_laterne' : 'laterne', sterne: 7 });
    this.boden = ['walfriedhof_boden', 0.76]; this.strasse = N.STEIN; this.randton = 0.8; this.himmel = { top: 0.02, low: 0.1, ground: 0.1, seed: 21, moon: false, clouds: 3, turn: 0 }; this.licht = { sun: [0.5, 0.62, 0.42], shade: 0.46, fog: [0.13, 48, 190, 1] }; this.gelaende = 230; this.sichtweite = 150; this.schattenmass = [0, 0, 0, 94]; this.weite = 176;
    this.mischung = 'bbbbbbbrrrbgpkkdbg'; this.setze = { s: [0, 20], t: [0, 60], m: [0, 40], w: [0, 13], p: [4, 9], g: [5, 9], d: [4, 14] }; this.tor = 'wf_tunnel'; if (!has('wf_tunnel')) this.tor = 'tor';
    this.arten = {
      h: { name: 'Harpunenturm', text: 'Ein Schuss auf jeden Wagen im Umkreis von 60 m. Wer getroffen ist, zahlt oder wird herangezogen', hell: false, mal: g => { g.save(); g.rotate(0.7); g.fillRect(-6, -40, 12, 112); g.beginPath(); g.moveTo(0, -92); g.lineTo(-30, -34); g.lineTo(0, -48); g.lineTo(30, -34); g.closePath(); g.fill(); g.restore(); g.lineWidth = 6; g.beginPath(); g.arc(-34, 44, 24, 0.6, 5.6); g.stroke(); } },
      a: { name: 'Eisloch', text: 'Angeln, oder Blut hineinkippen und den Alten unter einen Gegner locken', hell: true, mal: (g, v, h) => { g.beginPath(); g.ellipse(0, 34, 70, 34, 0, 0, 7); g.fill(); g.lineWidth = 6; g.beginPath(); g.moveTo(-58, -74); g.quadraticCurveTo(10, -88, 14, -40); g.lineTo(14, 26); g.stroke(); g.strokeStyle = h; g.beginPath(); g.arc(4, 32, 11, 0, 3.4); g.stroke(); } },
      l: { name: 'Seilkorb', text: 'Für 6 Münzen quer über die Bucht. Die Fahrt beendet deinen Zug', hell: true, mal: g => { g.lineWidth = 7; g.beginPath(); g.moveTo(-84, -58); g.lineTo(84, -34); g.moveTo(0, -46); g.lineTo(-34, 6); g.moveTo(0, -46); g.lineTo(34, 6); g.stroke(); g.beginPath(); g.moveTo(-46, 6); g.lineTo(46, 6); g.lineTo(34, 62); g.lineTo(-34, 62); g.closePath(); g.fill(); } },
      o: { name: 'Tranofen', text: 'Wärm dich auf: 40 Leben', hell: true, mal: (g, v, h) => { g.beginPath(); g.moveTo(0, -78); g.quadraticCurveTo(56, -14, 40, 30); g.quadraticCurveTo(30, 64, 0, 64); g.quadraticCurveTo(-34, 64, -42, 26); g.quadraticCurveTo(-44, -4, -18, -24); g.quadraticCurveTo(-8, -6, 0, -18); g.quadraticCurveTo(8, -40, 0, -78); g.fill(); g.fillStyle = h; g.beginPath(); g.moveTo(2, -4); g.quadraticCurveTo(26, 26, 14, 48); g.quadraticCurveTo(0, 60, -14, 46); g.quadraticCurveTo(-22, 24, 2, -4); g.fill(); } },
    };
    this.fest = [
      ['V-H', 1, 'h'], ['M-T', 1, 'h'], ['L-T', 1, 'h'], ['D-L', 10, 'l'], ['V-H', 6, 'l'], ['E-O', 3, 'o'], ['O-A', 8, 'o'], ['T-N', 1, 'o'], ['B-C', 2, 'a'], ['C-M', 4, 'a'], ['N-E', 5, 'a'], ['O-A', 4, 'a'], ['D-N', 2, 'a'],
      ['O-A', 11, 's'], ['T-G', 2, 's'], ['B-C', 5, 's'], ['G-E', 3, 's'], ['D-N', 1, 'w'], ['C-D', 6, 'm'], ['O-A', 6, 't'], ['C-D', 1, 't'], ['T-G', 6, 't'],
      ['C-M', 5, 'e', 'schneesturm'], ['B-C', 4, 'e', 'schneesturm'], ['L-T', 7, 'e', 'tran'], ['T-N', 2, 'e', 'tran'], ['D-L', 7, 'e', 'leuchtfeuer'], ['L-T', 3, 'e', 'leuchtfeuer'], ['E-B', 4, 'e', 'schollen'], ['M-E', 2, 'e', 'schollen'], ['O-A', 2, 'e', 'geisterschiff'], ['H-A', 3, 'e', 'geisterschiff'], ['C-D', 4, 'e', 'walgesang'],
      ['G-E', 1, 'e', 'pinguine'], ['O-A', 9, 'e', 'pinguine'], ['N-E', 2, 'e', 'narwal'], ['M-N', 2, 'e', 'narwal'], ['V-H', 3, 'e', 'fangkran'], ['T-G', 4, 'e', 'kalbung'], ['N-G', 5, 'e', 'kalbung'], ['A-B', 1, 'k'], ['A-B', 2, 'b'], ['B-M', 2, 'k'], ['N-G', 3, 'g'], ['N-G', 8, 'k'], ['E-B', 7, 'k'], ['M-T', 5, 'k'], ['G-V', 5, 'g'],
    ];
    this.ereignisse = ereignisse; this.meldungen = meldungen;
    /** eis: je Weg über das Eis r Risse (0 bis 3), o Runden offenes Wasser, s Ufer der Scholle (0 Anfang, 1 Ende). tier: Feld, unter dem der Alte lauert, sonst −1 */
    this.eis = N.DUENN.map(() => ({ r: 0, o: 0, s: 0 })); this.tier = -1; this.zahl = 0; this.schritt = null; this.gezogen = new Set();
  }
  land(x, z) { return N.land(x, z); }
  ebene(x, z) { return N.eisflaeche(x, z); }
  kahl(x, z) { return N.inBucht(x, z, 3); }
  platz(k) { return k !== 'M'; }
  kulisse(h) { this.B = new Bau(this, h); this.richte(); }
  haus(f, seite, setz) { if (f.art === 't' && this.bahn.wege[f.weg].id === 'C-D') return true; /* dort ist der Schädel selbst das Tor */ return this.haeuser?.(f, seite, setz) ?? hausbau(f, seite, setz); }
  takt(dt, t) { this.B?.takt(dt, t); }
  nr(id) { return N.DUENN.indexOf(id); }
  /** Nummer des Eiswegs, auf dem dieses Feld liegt, sonst −1 */
  eisweg(f) { return this.nr(this.bahn.wege[this.bahn.felder[f].weg].id); }
  offen(w) { const k = this.nr(w.id); return k < 0 || !this.eis[k].o || !this.eis[k].s ? true : 'Offenes Wasser, die Scholle ist drüben'; }
  /** Alles so hinstellen, wie es der Zustand verlangt */
  richte() { this.B?.richte(); }
  /** Bodenfeld, das dem Feld f am nächsten liegt: Nur dort kann der Alte durchstoßen */
  _tief(f) { const F = this.bahn.felder, p = F[f].pos; if (p.y < 2.2 && p.y > -1) return f; let m = 1e9, r = f; for (const q of F) if (q.pos.y < 2.2 && q.pos.y > -1) { const d = hypot(q.pos.x - p.x, q.pos.z - p.z); if (d < m) { m = d; r = q.i; } } return r; }

  // --- Eis ---
  /** Ein Wagen fährt auf den Weg k: ein Riss mehr */
  reisse(k, n = 1) { const e = this.eis[k]; if (e.o) return; e.r = min(3, e.r + n); this.B.risse(k); }
  /** Weg k bricht. Wer darauf steht, sinkt und wird vom Kran des Fängers aufs Deck gezogen */
  async bruch(b, k, still = false) {
    const e = this.eis[k], w = this.B.eis.W[k], opfer = b.gruppen.filter(i => b.bahn.felder[b.P[i].feld].weg === w.i), S = b.scope, mitte = b.bahn.ort(w, w.L / 2).pos; e.r = 3; this.B.risse(k); play('k_walfriedhof_bruch', { at: opfer.length ? b.wagen[opfer[0]].position : mitte, vol: 1, ref: 24 }); for (const h of rig.hands) h.buzz(0.6, 220);
    if (!still) b.ruf('Das Eis bricht', opfer.length ? `${opfer.map(i => b.name(i)).join(' und ')} ${opfer.length > 1 || b.team(opfer[0]).length > 1 ? 'sinken' : 'sinkt'}` : 'Zum Glück stand niemand darauf', 2); for (const i of opfer) b.wagen[i].steh(); await S.wait(0.7); e.o = FREI; e.r = 0; e.s = 0; const P = opfer.map(i => b.wagen[i].position.clone());
    await S.tween(1.9, x => { this.B.oeffne(k, ease.out(min(1, x * 1.5))); opfer.forEach((i, q) => { const t = clamp((x - 0.12) / 0.88), v = b.wagen[i]; v.position.y = P[q].y - 1.1 * t * t * (3 - 2 * t) + 0.05 * sin(x * 9) * (1 - t); v.updateMatrixWorld(true); v._raeder?.(); }); }, ease.line); this.richte(); b.neu = true;
    for (const i of opfer) await this.bergen(b, i); b.stelleAlle();
  }
  /** Alle Wege über das Eis brechen auf einmal (Kalbung). Wer darauf steht, sinkt */
  async alleBrechen(b) {
    const zu = this.eis.map((e, k) => k).filter(k => !this.eis[k].o), W_ = this.B.eis.W, opfer = b.gruppen.filter(i => zu.some(k => W_[k].i === b.bahn.felder[b.P[i].feld].weg)), P = opfer.map(i => b.wagen[i].position.clone()); for (const k of zu) Object.assign(this.eis[k], { r: 3 }), this.B.risse(k); play('k_walfriedhof_bruch', { vol: 1 }); await b.scope.wait(0.6); for (const k of zu) Object.assign(this.eis[k], { r: 0, o: FREI, s: 0 });
    await b.scope.tween(1.7, x => { for (const k of zu) this.B.oeffne(k, ease.out(min(1, x * 1.5))); opfer.forEach((i, q) => { const v = b.wagen[i]; v.position.y = P[q].y - 1.1 * x * x * (3 - 2 * x); v.updateMatrixWorld(true); v._raeder?.(); }); }, ease.line); this.richte(); b.neu = true; for (const i of opfer) await this.bergen(b, i); this.gezogen.clear(); b.stelleAlle();
  }
  /** Der Haken holt Wagen i aus dem Wasser und setzt ihn auf das Fangdeck */
  async bergen(b, i) {
    const w = b.wagen[i], p = w.position.clone(), vor = b.P[i].feld; fx.puff(w.mitte(0.6), 10, 0.5, 0.9); await b.leben(i, -30); if (b.P[i].feld !== vor) return; const L = b.bahn.weg('V-H').felder, frei = L.slice(0, 6).filter(f => b.gruppen.every(j => b.P[j].feld !== f)), ziel = b.rng.pick(frei.length ? frei : L), H = this.B.haken; play('k_walfriedhof_kette', { at: p, vol: 0.9, ref: 12 });
    const zeig = y => H.position.set(p.x, y, p.z); H.visible = true; await b.scope.tween(0.9, k => zeig(lerp(p.y + 22, p.y + 2.1, k)), ease.out); await b.scope.tween(1.3, k => { w.position.y = lerp(p.y, p.y + 4.4, k); w.updateMatrixWorld(true); w._raeder?.(); zeig(w.position.y + 2.1); if (k < 0.7) fx.tropfen(w.mitte(0.2), 0); }, ease.in); this.gezogen.add(b.tv[i]); await b.sprung(i, ziel); H.visible = false; b.wort(i, 'Aus dem Wasser gezogen');
  }
  /** Fähre: Wagen i treibt auf der Scholle an das andere Ende von Weg k */
  async faehre(b, i, k) {
    const e = this.eis[k], w = this.B.eis.W[k], v = b.wagen[i], S = b.scope, a = b.bahn.felder[w.felder[0]].s, z = b.bahn.felder[w.felder.at(-1)].s, T = 1.6 + (z - a) / 5; v.steh(); b.ruf('Die Scholle', `${b.verb(i, 'treibt', 'treiben')} hinüber, dort endet der Zug`, 2.2); play('k_walfriedhof_scholle', { at: v.position, vol: 0.8, ref: 8 });
    const r0 = this.B.ruheort(k); await S.tween(0.7, x => this.B.scholle(k, lerp(r0, a, x)), ease.both); await S.tween(T, x => { const o = b.bahn.ort(w, lerp(a, z, x), v.quer * 0.35); o.pos.y += 0.14 * min(1, x * 12, (1 - x) * 12); v.setz(o.pos, o.dir); this.B.scholle(k, lerp(a, z, x)); }, ease.both); e.s = 1; const r1 = this.B.ruheort(k); await S.tween(0.7, x => this.B.scholle(k, lerp(z, r1, x)), ease.both); const f = w.felder.at(-1); b.P[i].feld = f; v.stell(f); this.richte(); b.neu = true;
  }

  // --- Der Alte ---
  wittere(b, f) { this.tier = this._tief(f); this.richte(); play('k_walfriedhof_gesang', { at: this.bahn.felder[this.tier].pos, vol: 0.9, ref: 30 }); }
  async durchbruch(b) {
    const f = this.bahn.felder[this.tier], p = f.pos.clone(), S = b.scope, nah = b.gruppen.filter(i => { const w = b.wagen[i].position; return hypot(w.x - p.x, w.z - p.z) < 9 && abs(w.y - p.y) < 3.2; }), k = this.eisweg(f.i), ich = nah.some(i => b.mein(i)), war = b.riese; if (!ich && !war) await b.riesig(true); b.ruf('Der Alte', nah.length ? `Er hat ${nah.map(i => b.name(i)).join(' und ')} erwischt` : 'Er stößt durch, aber hier ist niemand mehr', 2.6);
    await this.B.stoss(S, p); this.tier = -1; const unter = k >= 0 && !this.eis[k].o ? nah.filter(i => this.bahn.felder[b.P[i].feld].weg === f.weg) : []; for (const i of nah) if (!unter.includes(i)) await b.leben(i, -25); if (this.beute !== undefined && b.gruppen.includes(this.beute) && !nah.includes(this.beute)) b.geld(this.beute, 6); if (k >= 0 && !this.eis[k].o) await this.bruch(b, k); this.richte(); if (!ich && !war) await b.riesig(false);
  }

  // --- Felder ---
  haelt(b, i, f) { const k = this.eisweg(f.i); return f.art === 'l' || (k >= 0 && this.eis[k].o > 0 && f.i === this.bahn.wege[f.weg].felder[0]); }
  async vorbei(b, i, f, n) {
    const k = this.eisweg(f.i), s = this.schritt; if (s && s.k !== k) { this.schritt = null; if (this.eis[s.k].r >= 3) { b.wagen[i].steh(); await this.bruch(b, s.k); } }
    if (k >= 0 && f.i === this.bahn.wege[f.weg].felder[0]) { if (this.eis[k].o) return this.faehre(b, i, k); this.schritt = { k }; this.reisse(k); if (this.eis[k].r >= 3 && n) b.ruf('Das Eis gibt nach', 'Nur wer jetzt hinüberkommt, bleibt trocken', 1.7); }
    if (f.art === 'l') return this.seilkorb(b, i, f);
  }
  async landen(b, i, f) {
    if (this.gezogen.delete(b.tv[i])) return true; const k = this.eisweg(f.i); if (k >= 0 && this.eis[k].r >= 3 && !this.eis[k].o) { this.schritt = null; await this.bruch(b, k); this.gezogen.delete(b.tv[i]); return true; }
    if (f.art === 'l') { await b.scope.wait(0.2); return true; } if (f.art === 'h') { await harpunenturm(b, i, f); return true; } if (f.art === 'a') { await eisloch(b, i, f); return true; }
    if (f.art === 'o') { play('feuer', { at: f.pos, vol: 0.7 }); b.ruf('Tranofen', `${b.verb(i, 'wärmt sich', 'wärmen sich')} auf`, 1.6); fx.glanz(b.wagen[i].mitte(1.4), 0.8, 8, 0.1); await b.leben(i, 40); return true; } return false;
  }
  async danach(b, i) {
    this.schritt = null; this.gezogen.clear(); for (let k = 0; k < 6; k++) if (this.eis[k].r >= 3 && !this.eis[k].o) await this.bruch(b, k); if (++this.zahl % b.gruppen.length === 0 && this.tier >= 0) await this.durchbruch(b); void i;
  }
  async runde(b, r) {
    const zu = []; this.eis.forEach((e, k) => { if (!e.o) return; if (--e.o <= 0) { e.r = e.s = 0; zu.push(k); } else if (!b.gruppen.some(j => b.P[j].feld === this.B.eis.W[k].felder.at(e.s ? -1 : 0))) e.s = 1 - e.s; }); if (zu.length) { play('k_walfriedhof_frost', { vol: 0.7 }); b.ruf(zu.length > 1 ? 'Wege frieren zu' : 'Ein Weg friert zu', zu.map(k => this.B.eis.W[k].name).join(', '), 2.2); await b.scope.tween(1.6, x => { for (const k of zu) this.B.oeffne(k, 1 - x); }, ease.both); } this.richte();
    if (r % 3 === 2) { const j = b.rang[0]; this.wittere(b, b.P[j].feld); this.beute = j; await b.ansage('Etwas unter dem Eis', `Der Alte hat ${b.name(j)} gewittert. Am Ende der Runde stößt er dort durch. Wer entkommt, bekommt 6 Münzen.`, 3.4); }
  }

  // --- Seilkorb ---
  _halt(k) { const [w, n] = HALTE[k]; return this.bahn.weg(w).felder[n]; }
  async seilkorb(b, i, f) {
    const h = HALTE.findIndex((_, k) => this._halt(k) === f.i); if (h < 0) return; const z = 1 - h, ziel = this._halt(z), arm = b.P[i].coins < 6; b.wagen[i].steh();
    const k = await b.wahl(i, 'Seilkorb', `Er fährt hinüber: ${HALTE[z][2]}. Die Fahrt kostet 6 Münzen und beendet deinen Zug.`, [['Einsteigen', `${b.bahn.schritte(ziel, b.bahn.sternfeld)} Felder zum Stern statt ${b.bahn.schritte(f.i, b.bahn.sternfeld)}`, arm], ['Weiterfahren']], () => !arm && b.bahn.schritte(ziel, b.bahn.sternfeld) < b.bahn.schritte(f.i, b.bahn.sternfeld) - 5 ? 0 : 1, { def: 1 }); if (k !== 0 || arm) return; b.geld(i, -6, true); await this.fahrt(b, i, h, z);
  }
  /** Fahrt am Seil: sanft an, nie schneller als neun Meter je Sekunde, sanft ab */
  async fahrt(b, i, a, z) {
    const w = b.wagen[i], S = b.scope, C = this.B.seil(a, z), L = C.L, v = 8.6, r = 2.4, T = L / v + r, s = t => t < r ? v * t * t / (2 * r) : t > T - r ? L - v * (T - t) ** 2 / (2 * r) : v * (t - r / 2), d0 = w.rotation.y, o = v3(), e = v3(), F = this._halt(z), f = b.bahn.felder[F]; play('k_walfriedhof_kette', { at: w.position, vol: 0.7, ref: 10 }); const winkel = (von, nach, k) => von + Math.atan2(sin(nach - von), cos(nach - von)) * k, richt = y => e.set(-sin(y), 0, -cos(y)), D = Math.atan2(-(C.at(1).x - C.at(0).x), -(C.at(1).z - C.at(0).z)), dz = Math.atan2(-f.dir.x, -f.dir.z), p0 = w.position.clone();
    await S.tween(1.6, k => { w.setz(o.lerpVectors(p0, C.at(0), k), richt(winkel(d0, D, k))); this.B.korb(o, D, k); }, ease.both); await S.tween(T, k => { o.copy(C.at(s(k * T) / L)); w.setz(o, richt(D)); this.B.korb(o, D, 1); }, ease.line);
    const p1 = w.position.clone(); await S.tween(1.6, k => { w.setz(o.lerpVectors(p1, f.pos, k), richt(winkel(D, dz, k))); this.B.korb(p1, D, 1 - k); }, ease.both); b.P[i].feld = F; w.stell(F); this.korbort = z; this.richte(); b.neu = true; await S.wait(0.2);
  }

  // --- Vorstellung, Abgleich, Minikarte ---
  async anfang(b) {
    const S = b.scope; await b.riesig(true); b.ruf('Dünnes Eis', 'Jeder Wagen hinterlässt Risse. Beim dritten bricht der Weg, und wer noch darauf steht, sinkt.', 5); const e = this.eis[0]; for (let k = 1; k < 4; k++) { await S.wait(0.35); e.r = k; this.B.risse(0); play('k_walfriedhof_riss', { vol: 0.8, rate: 1.1 - k * 0.1 }); await S.wait(0.6); } play('k_walfriedhof_bruch', { vol: 0.9 }); await S.tween(0.9, x => this.B.oeffne(0, x), ease.out); await S.wait(0.6);
    b.ruf('Etwas unter dem Eis', 'Alle drei Runden wittert der Alte den, der vorn liegt, und stößt eine Runde später dort durch.', 4.6); await this.B.stoss(S, v3(-12, 0, 4)); e.r = 0; await S.tween(0.7, x => this.B.oeffne(0, 1 - x)); this.richte(); await b.riesig(false);
  }
  stand() { return { e: this.eis.map(x => [x.r, x.o, x.s]), t: this.tier, z: this.zahl, k: this.korbort ?? 0, b: this.beute ?? -1 }; }
  setzStand(s) { if (!s) return; this.eis = s.e.map(([r, o, q]) => ({ r, o, s: q })); this.tier = s.t; this.zahl = s.z; this.korbort = s.k; this.beute = s.b; this.richte(); }
  malKarte(g, X, Y, s) {
    const B = this.bahn; g.lineCap = 'round'; this.eis.forEach((e, k) => { const w = B.weg(N.DUENN[k]), pfad = () => { g.beginPath(); w.pts.forEach((p, i) => { if (i % 3 && i < w.n) return; g[i ? 'lineTo' : 'moveTo'](X(p), Y(p)); }); g.stroke(); }; if (e.o) { g.strokeStyle = '#000'; g.lineWidth = 6.4 * s; pfad(); const f = B.felder[w.felder.at(e.s ? -1 : 0)].pos; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(X(f), Y(f), 4.4 * s, 3 * s, 0.5, 0, 7); g.fill(); } else if (e.r) { g.strokeStyle = '#fff'; g.lineWidth = 1.1 * s; for (let q = 0; q < e.r * 3; q++) { const p = w.pts[Math.floor((q + 0.6) / (e.r * 3) * w.n)], a = q * 2.1; g.beginPath(); g.moveTo(X(p) - cos(a) * 4 * s, Y(p) - sin(a) * 4 * s); g.lineTo(X(p) + s, Y(p) - s); g.lineTo(X(p) + cos(a) * 4 * s, Y(p) + sin(a) * 4 * s); g.stroke(); } } });
    if (this.tier >= 0) { const p = B.felder[this.tier].pos; g.strokeStyle = '#fff'; g.lineWidth = 1.6 * s; g.setLineDash([3 * s, 2.4 * s]); g.beginPath(); g.arc(X(p), Y(p), 9 * s, 0, 7); g.stroke(); g.setLineDash([]); g.fillStyle = '#fff'; g.font = `${7 * s}px Titel`; g.textAlign = 'center'; g.fillText('Der Alte', X(p), Y(p) - 11 * s); }
    const [a, z] = [0, 1].map(k => B.felder[this._halt(k)].pos); g.strokeStyle = '#bbb'; g.lineWidth = 0.9 * s; g.setLineDash([2.5 * s, 2 * s]); g.beginPath(); g.moveTo(X(a), Y(a)); g.lineTo(X(z), Y(z)); g.stroke(); g.setLineDash([]);
  }
  weg() { this.B?.weg(); }
}
/** Laden und Tunnel im Kleid der Karte. Ergebnis wahr: erledigt */
function hausbau(f, seite, setz) { if (f.art === 's' && has('wf_laden')) { f.haus = seite(f, 'wf_laden', 5.6, 0); return true; } void setz; return false; }
export { PI, max, W };
