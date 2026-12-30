// Pestwinkel: eine enge Kanalstadt im Hochwasser. Jede Runde steigt oder fällt das Wasser um einen Stand: Bei Flut versinken die Gassen und Kähne tragen dich,
// bei Ebbe liegt der Kanalgrund trocken. Dazu geht die Pest von Wagen zu Wagen, und ein vier Meter hoher Doktor geht hinter dem Kranken her.
import { W, v3, clamp, lerp, rand } from '../../kern/welt.js';
import { Karte } from '../karte.js';
import { fx } from '../../kern/effekte.js';
import { play } from '../../kern/ton.js';
import { rig } from '../../kern/rig.js';
import { leute } from '../../figuren/leute.js';
import './pest-stoff.js';
import { KNOTEN, WEGE, WANN, GRUND_ZU, PEGEL, STAND, STICH, LINIEN, GASSEN, boden, nah } from './pest-netz.js';
import { bauen } from './pest-bau.js';
import { leben, wasserstand } from './pest-leben.js';
import { EREIGNISSE, MELDUNGEN, vorstellung } from './pest-ereignisse.js';

export const paket = 'pest';
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, A = v3(), STEG = 8.6;
/** Was ein Weg für eine Fahrbahn hat */
const STOFF = { kai: ['pest_katzenkopf', 0.68], gasse: ['pest_gasse', 0.5], grund: ['pest_schlick', 0.4], dach: ['pest_flick', 0.62], kahn: ['pest_flick', 0.5] };
const LEBEN_PEST = 10, SPUELEN = 15, THERIAK = 8, HONORAR = 10;

export default class Pest extends Karte {
  static paket = 'pest';
  id = 'pest'; name = 'Pestwinkel'; about = 'Das Wasser steigt, und einer hustet'; musik = 'spuk'; seed = 41; start = 'A';
  knoten = KNOTEN;
  wege = WEGE.map(w => ({ ...w, stoff: STOFF[w.art], eigen: w.art === 'kahn', rand: w.art === 'kai', stuetze: false }));
  mischung = 'bbbbbbbrrrgpkkdgb'; setze = { p: [3, 10] };
  fest = [
    ['A-J', 1, 's'], ['A-J', 4, 't'], ['A-B', 3, 'e', 'nachttopf'], ['A-B', 7, 'e', 'karren'], ['J-D', 2, 'h'], ['J-D', 4, 'e', 'wahrsagerin'], ['D-E', 1, 'a'], ['D-E', 3, 'e', 'feuer'], ['D-E', 6, 'm'], ['E-K', 1, 'w'], ['E-K', 4, 'e', 'gloeckner'], ['E-B', 1, 'e', 'hexe'], ['E-B', 3, 's'], ['K-F', 1, 't'], ['K-F', 4, 'e', 'karren'],
    ['K-B', 2, 'k'], ['K-B', 5, 'e', 'gloeckner'], ['F-C', 1, 'e', 'ratten'], ['F-C', 3, 'h'], ['F-C', 5, 'e', 'sturm'], ['F-U', 5, 'e', 'raeuber'], ['C-I', 1, 's'], ['C-I', 4, 'h'], ['C-I', 6, 'a'], ['C-B', 2, 'k'], ['C-B', 5, 'g'], ['C-B', 7, 'k'], ['I-A', 1, 'e', 'wahrsagerin'], ['I-A', 3, 's'], ['I-A', 5, 'w'], ['I-U', 3, 'e', 'raeuber'],
    ['B-F', 3, 'e', 'ratten'], ['B-F', 6, 'k'], ['B-D', 3, 'e', 'nachttopf'], ['B-D', 6, 'e', 'feuer'], ['B-J', 3, 'k'], ['B-J', 5, 'm'], ['B-J', 7, 'k'], ['B-I', 7, 'h'], ['B-I', 4, 'e', 'hexe'], ['U-V', 2, 'e', 'raeuber'], ['U-V', 7, 'k'], ['V-K', 3, 'g'], ['V-D', 3, 'd'],
  ];
  arten = {
    h: { name: 'Schleuse', text: 'Dreh am Rad, und das Wasser steigt oder fällt sofort um einen Stand', hell: true, mal: g => { g.lineWidth = 13; g.beginPath(); g.arc(0, -16, 42, 0, 7); g.stroke(); g.lineWidth = 9; for (let i = 0; i < 6; i++) { const a = i * 1.0472; g.beginPath(); g.moveTo(Math.cos(a) * 12, -16 + Math.sin(a) * 12); g.lineTo(Math.cos(a) * 62, -16 + Math.sin(a) * 62); g.stroke(); } g.beginPath(); g.arc(0, -16, 13, 0, 7); g.fill(); g.lineWidth = 10; g.beginPath(); for (let x = -62; x <= 62; x += 4) g[x > -62 ? 'lineTo' : 'moveTo'](x, 66 + 8 * Math.sin(x * 0.14)); g.stroke(); } },
    a: { name: 'Apotheke', text: 'Theriak heilt die Pest und gibt 40 Leben, der Blutegel kostet nichts', hell: false, mal: (g, v, h) => { g.beginPath(); g.moveTo(-18, -66); g.lineTo(18, -66); g.lineTo(18, -34); g.quadraticCurveTo(58, -14, 58, 26); g.quadraticCurveTo(58, 70, 0, 70); g.quadraticCurveTo(-58, 70, -58, 26); g.quadraticCurveTo(-58, -14, -18, -34); g.closePath(); g.fill(); g.fillRect(-26, -82, 52, 14); g.fillStyle = h; g.fillRect(-9, -8, 18, 58); g.fillRect(-29, 12, 58, 18); } },
  };
  ereignisse = EREIGNISSE; meldungen = MELDUNGEN;
  strasse = STOFF.kai; himmel = { top: 0.07, low: 0.4, ground: 0.24, seed: 5, moon: [620, 250, 84], turn: 0.9 }; licht = { sun: [0.46, 0.62, 0.34], shade: 0.5, fog: [0.3, 40, 150, 1] };
  gelaende = 0; weite = 150; berge = false; laterne = 'pe_laterne'; tor = 'pe_gang'; randton = 0.7; gaeste = 14; schattenmass = [0, 0, 0, 84]; sichtweite = 150; riesenhoehe = 0;
  leben = { kraehen: 5, ratten: 5, geister: 0, ton: 'wind', treiben: { n: 80, ton: 0.8, gross: 0.026, v: [0.35, -0.16, 0.2], kasten: 26 } };

  constructor() { super(); /** Was alle gleich wissen: Wasserstand und Richtung, ob die Räder diese Runde schon bewegt sind, Wagen des Kranken, zuletzt Geheilter, Feld des Doktors */ this.z = { p: 1, r: 1, zu: 0, pest: -1, imm: -1, doktor: 0 }; this.hoch = PEGEL[1]; }
  land(x, z) { return boden(x, z); }
  /** Auf dem Wasser bleibt liegen, was schwimmt */
  ebene(x, z) { return boden(x, z) < this.hoch - 0.1 ? this.hoch : null; }
  platz(k) { return true; }
  haus(f, seite) { const M = { s: ['pe_laden', 5.5], a: ['pe_apotheke', 6.0], h: ['pe_bock', 4.6] }[f.art]; if (!M) return false; f.haus = seite(f, M[0], M[1], 0); if (!f.haus) console.warn('Kein Haus am Feld', this.bahn.wege[f.weg].id, f.i, f.art); return true; }
  kulisse(h) { bauen(this, h); this._nachbarn(); this._sterne(); this.z.doktor = this._naechstes(this.orte.grube ?? this.bahn.kn.F.p); this.doktor.stell(this.z.doktor); this.hoch = PEGEL[this.z.p]; wasserstand(this); }
  takt(dt, t) { leben(this, dt, t); }

  // --- Kahnbrücke: Der Weg liegt auf den Booten und geht mit dem Wasser ---
  /** Wo der Weg über dem Wasser beginnt und endet */
  kahnlinie() { const B = this.bahn, w = B.weg('C-B'); let a = w.L, z = 0; for (let s = 3; s < w.L - 3; s += 0.5) { const p = B.ort(w, s).pos; if (nah(LINIEN[1].l, p.x, p.z).d < LINIEN[1].b + 0.1) { a = Math.min(a, s); z = Math.max(z, s); } } this.kahn = { ein: a, aus: z }; }
  kahndeck(y = this.hoch) { return Math.max(y, STICH + 0.45) + 0.55; }
  kahnhoehe(y) {
    const B = this.bahn, w = B.weg('C-B'), { ein, aus } = this.kahn, d = this.kahndeck(y), a = B.kn.C.p.y, z = B.kn.B.p.y; w.pts.forEach((p, i) => { const s = w.L * i / w.n; p.y = s < (ein + aus) / 2 ? lerp(a, d, sm(ein - 0.4, ein + STEG, s) * 0.35 + 0.65 * clamp((s - ein) / STEG)) : lerp(z, d, sm(aus + 0.4, aus - STEG, s) * 0.35 + 0.65 * clamp((aus - s) / STEG)); }); for (const i of w.felder) { const f = B.felder[i], o = B.ort(w, f.s); f.pos.copy(o.pos); f.dir.copy(o.dir); }
  }

  // --- Regeln: Wasser ---
  offen(w) { const art = this.wege[w.i].art; return WANN[art][this.z.p] ? true : GRUND_ZU[art]; }
  auf(i) { return WANN[this.wege[this.bahn.felder[i].weg].art]; }
  _nachbarn() { const B = this.bahn, N = this.nb = B.felder.map(() => new Set()); for (const f of B.felder) for (const n of B.weiter(f.i, true)) { N[f.i].add(n.feld); N[n.feld].add(f.i); } }
  _naechstes(p) { let m = 1e9, k = 0; for (const f of this.bahn.felder) { const d = (f.pos.x - p.x) ** 2 + (f.pos.z - p.z) ** 2; if (d < m && this.auf(f.i).every(Boolean)) { m = d; k = f.i; } } return k; }
  /** Sterne nur, wo man bei jedem Wasserstand hinkommt, weder zu nah am Start noch zu weit weg */
  _sterne() {
    const B = this.bahn, alt = this.z.p, d = [0, 1, 2].map(p => { this.z.p = p; return B.felder.map(f => B.schritte(B.start, f.i)); }), L = []; this.z.p = alt; const gut = i => this.auf(i).every(Boolean) && d.every(q => q[i] >= 12 && q[i] <= 45), weit = (i, m) => L.every(j => B.felder[j].pos.distanceTo(B.felder[i].pos) > m);
    for (const m of [26, 19]) { for (const i of B.sternplatz) if (L.length < 8 && !L.includes(i) && gut(i) && weit(i, m)) L.push(i); for (const f of B.felder) if (L.length < 8 && !L.includes(f.i) && 'brgpdk'.includes(f.art) && !f.zusatz && gut(f.i) && weit(f.i, m)) L.push(f.i); } for (const i of L) B.felder[i].art = 'b'; B.sternplatz = L;
  }
  /** Neuer Wasserstand. Wer in der Gasse oder im Kanal steht, wenn sie versinken, wird aufs nächste Trockene gespült */
  async pegel(b, neu, titel = null, dauer = 4.4) {
    const alt = this.z.p; if (neu === alt) return; const B = this.bahn, O = []; this.z.p = neu; for (const j of b.gruppen) { const f = B.felder[b.P[j].feld], art = this.wege[f.weg].art; if (neu > alt && (art === 'gasse' || art === 'grund') && !WANN[art][neu]) { const w = B.wege[f.weg], x = B.kn[w.nach].raus.find(q => WANN[this.wege[q].art].every(Boolean)); O.push({ j, nach: B.wege[x].felder[0] }); } } b.neu = true;
    b.ruf(titel ?? (neu > alt ? 'Das Wasser steigt' : 'Das Wasser fällt'), neu === 2 ? 'Flut: Die Gassen sind versunken, die Kähne fahren' : neu === 0 ? 'Ebbe: Der Kanalgrund liegt trocken' : alt === 2 ? 'Halbe Flut: Die Gassen sind wieder frei' : 'Halbe Flut: Der Kanalgrund ist überspült', 2.6); play('k_pest_schleuse', { vol: 0.75, rate: neu > alt ? 1 : 0.85 }); this.gl && (this.gl.v += 1.5); play('glocke', { at: A.set(this.orte.turm?.x ?? 0, 30, this.orte.turm?.z ?? 0), vol: 0.7, rate: 0.6, ref: 30 });
    const y0 = this.hoch, y1 = PEGEL[neu], K = b.gruppen.filter(j => this.wege[B.felder[b.P[j].feld].weg].art === 'kahn'), H = O.map(o => ({ ...o, y: b.wagen[o.j].position.y, p: b.wagen[o.j].position.clone(), ry: b.wagen[o.j].rotation.y })); let naechster = 0;
    await b.scope.tween(dauer, k => {
      this.hoch = lerp(y0, y1, k); wasserstand(this); for (const j of K) b.wagen[j].stell(b.P[j].feld); for (const o of H) { const w = b.wagen[o.j], tief = this.hoch - 0.25 - o.y; if (tief > 0) { w.position.y = o.y + tief; w.rotation.x = 0; w.updateMatrixWorld(true); w._raeder(); if (W.t > naechster) { naechster = W.t + 0.35; fx.ring(A.copy(w.position).setY(this.hoch + 0.05), 1.6); fx.puff(A.set(w.position.x + rand(-1, 1), this.hoch, w.position.z + rand(-1.5, 1.5)), 3, 0.2, 0.9); } } }
    }); this.hoch = y1; wasserstand(this);
    for (const o of O) { b.ruf('Fortgespült', `${b.verb(o.j, 'treibt', 'treiben')} bis ${B.wege[B.felder[o.nach].weg].name}`, 1.8); await this.spuelen(b, o.j, o.nach); await b.leben(o.j, -SPUELEN); }
  }
  /** Der Wagen geht unter und taucht woanders wieder auf */
  async spuelen(b, j, nach) {
    const w = b.wagen[j], ich = b.mein(j) && !b.riese, S = b.scope, p = w.position.clone(); w.steh(); play('platsch', { at: p, vol: 1, ref: 6, rate: 0.7 }); fx.puff(p.clone().setY(this.hoch + 0.3), 18, 0.7, 0.92); fx.ring(p.clone().setY(this.hoch + 0.06), 3, 0.8); b.schrei(j); if (ich) await rig.iris(S, false, 0.35); else await S.tween(0.8, k => { w.position.y = p.y - 3 * k * k; w.updateMatrixWorld(true); w._raeder(); });
    b.P[j].feld = nach; w.stell(nach); for (const k of b.team(j)) leute.f[k].snap = true; const z = w.position.y; if (ich) { play('blubbern', { vol: 0.8 }); await S.wait(0.6); await rig.iris(S, true, 0.45); } else await S.tween(0.5, k => { w.position.y = z + 1.6 * (1 - k); w.updateMatrixWorld(true); w._raeder(); }); w.stell(nach); fx.puff(w.mitte(0.3), 14, 0.5, 0.92); play('platsch', { at: w.position, vol: 0.8, ref: 5 }); b.neu = true;
  }
  /** Nächster Stand im Lauf der Gezeiten */
  _folge(sprung) { const z = this.z; if (sprung) return z.p < 2 ? 2 : 0; if (z.p + z.r > 2 || z.p + z.r < 0) z.r = -z.r; return z.p + z.r; }

  // --- Regeln: Pest und Doktor ---
  async anstecken(b, i, von = null) {
    this.z.pest = i; this.z.imm = -1; b.neu = true; const w = b.wagen[i]; play('k_pest_husten', { at: w.mitte(1.5), vol: 0.9, ref: 5 }); for (let k = 0; k < 10; k++) fx.smoke(w.localToWorld(v3(rand(-0.8, 0.8), rand(0.5, 1.4), rand(-1.4, 0.8))), v3(rand(-0.4, 0.4), rand(0.3, 1), 0), 0.4, 1.8, 0.08, 0.7);
    if (von === null) await b.ansage('Die Pest', `${b.verb(i, 'ist', 'sind')} krank und ${b.imTeam ? 'verlieren' : 'verliert'} jede Runde ${LEBEN_PEST} Leben. Wer an anderen vorbeifährt, gibt sie weiter.`, 2.8); else { b.ruf('Angesteckt', `${b.name(von)} gibt die Pest an ${b.name(i)} weiter`, 1.8); await b.scope.wait(0.8); }
  }
  heilen(b, i) { if (this.z.pest !== i) return; this.z.pest = -1; this.z.imm = i; b.neu = true; const w = b.wagen[i]; fx.puff(w.mitte(1), 16, 0.6, 0.95); play('herz', { at: w.mitte(1), vol: 0.8 }); }
  /** Wen trifft der Ausbruch? Wer der Pestgrube am nächsten steht, nur nicht den, der eben erst geheilt wurde */
  _ausbruch(b) { const g = this.orte.grube, L = b.gruppen.filter(i => i !== this.z.imm || b.gruppen.length < 2).map(i => { const p = this.bahn.felder[b.P[i].feld].pos; return [Math.round(Math.hypot(p.x - g.x, p.z - g.z) * 10), i]; }), m = Math.min(...L.map(x => x[0])); return b.rng.pick(L.filter(x => x[0] === m))[1]; }
  /** Weg des Doktors: Er geht zu Fuß, also auch gegen die Fahrtrichtung und durchs Wasser */
  _suche(a, z) { if (a === z) return []; const V = new Map([[a, -1]]), Q = [a]; while (Q.length) { const i = Q.shift(); for (const n of this.nb[i]) if (!V.has(n)) { V.set(n, i); if (n === z) { const P = []; for (let k = z; k !== a; k = V.get(k)) P.push(k); return P.reverse(); } Q.push(n); } } return []; }
  async danach(b) {
    this.gab = false; const z = this.z, krank = z.pest, ziel = krank >= 0 ? b.P[krank].feld : this._naechstes(this.orte.grube), P = this._suche(z.doktor, ziel), n = 3; this.doktor.blick = null; if (P.length) { z.doktor = P[Math.min(n, P.length) - 1]; b.neu = true; } const da = krank >= 0 && P.length <= n, T = P.length ? this.doktor.geh(P.slice(0, n)) : 0; if (!da) { if (T) await b.scope.wait(0.5); if (krank >= 0 && P.length - n <= n && T) { b.ruf('Der Pestdoktor', `Er ist noch ${P.length - n} ${P.length - n === 1 ? 'Feld' : 'Felder'} hinter ${b.name(krank)}`, 1.5); await b.scope.wait(0.6); } return; }
    this.doktor.blick = b.wagen[krank].position; await b.scope.wait(T + 0.3); await this.behandlung(b, krank); this.doktor.blick = null;
  }
  /** Bezahlen oder schneiden lassen */
  async behandlung(b, i) {
    const p = b.P[i], gratis = b.lage?.id === 'pe_ablass', preis = gratis ? 0 : HONORAR, w = b.wagen[i]; play('k_pest_doktor', { at: this.doktor.licht, vol: 1, ref: 7 }); this.doktor.zu = w.position;
    const k = gratis ? 0 : await b.wahl(i, 'Der Pestdoktor', 'Er hat die Seuche an dir gerochen. Geheilt wirst du so oder so.', [[`Bezahlen  ${preis}`, 'Zehn Münzen, und er lässt dich gehen', p.coins < preis], ['Schneiden lassen', 'Kostet nichts als 25 Leben']], () => (p.coins >= preis && (p.hp < 45 || Math.random() < 0.6) ? 0 : 1), { def: 1, zeit: 14 }); const zahlt = k === 0 && p.coins >= preis;
    if (zahlt) { if (preis) b.geld(i, -preis, true); await b.ansage('Geheilt', gratis ? 'Heute behandelt er umsonst' : 'Er zählt die Münzen zweimal nach', 1.7); this.heilen(b, i); return; }
    const S = b.scope; await S.tween(0.55, q => { this.doktor.schnitt = -0.35 * q; }); await S.tween(0.2, q => { this.doktor.schnitt = -0.35 + 1.35 * q; }, x => x); play('s_messer', { at: w.mitte(1.4), vol: 1, ref: 5 }); fx.blood(w.mitte(1.4), 34, 0.08, w.position.y + 0.08); this.heilen(b, i); await b.leben(i, -25); S.tween(0.8, q => { this.doktor.schnitt = 1 - q; }).catch(() => {});
  }

  // --- Ablauf ---
  async anfang(b) { await vorstellung(this, b); }
  async runde(b, r) {
    const z = this.z; z.zu = 0; if (r > 1) await this.pegel(b, this._folge(b.lage?.id === 'pe_spring')); if (z.pest < 0) { await this.anstecken(b, this._ausbruch(b)); return; }
    if (r > 1) { const n = b.lage?.id === 'pe_fieber' ? 20 : LEBEN_PEST; play('k_pest_husten', { at: b.wagen[z.pest].mitte(1.5), vol: 0.9, ref: 6 }); b.ruf('Die Pest', `${b.verb(z.pest, 'verliert', 'verlieren')} ${n} Leben`, 1.6); await b.leben(z.pest, -n); }
  }
  haelt(b, i, f) { return (f.art === 'h' && !this.z.zu) || (f.art === 'a' && this.z.pest === i && b.P[i].coins >= THERIAK); }
  async vorbei(b, i, f, n) {
    const z = this.z; if (!this.gab && z.pest >= 0) { const j = b.gruppen.find(j => j !== i && b.P[j].feld === f.i && (z.pest === i || z.pest === j)); if (j !== undefined) { this.gab = true; await this.anstecken(b, z.pest === i ? j : i, z.pest); } }
    if (f.art === 'h' && !z.zu) await this._schleuse(b, i, f); if (f.art === 'a' && n > 0 && z.pest === i && b.P[i].coins >= THERIAK) await this._apotheke(b, i, true); if (b.P[i].neu || b.P[i].feld !== f.i) return 'halt';
  }
  async _schleuse(b, i, f) {
    const z = this.z, L = [[1, 'Aufdrehen', `Das Wasser steigt. ${z.p === 1 ? 'Die Gassen versinken.' : 'Der Kanalgrund läuft voll.'}`, z.p === 2], [-1, 'Zudrehen', `Das Wasser fällt. ${z.p === 1 ? 'Der Kanalgrund wird trocken.' : 'Die Gassen tauchen auf.'}`, z.p === 0]], k = await b.wahl(i, 'Schleusenrad', `Gerade ist ${STAND[z.p]}. Einmal je Runde lässt sich ein Rad bewegen.`, [...L.map(x => [x[1], x[3] ? 'Weiter geht es nicht' : x[2], x[3]]), ['Nicht anfassen', '']], () => (Math.random() < 0.45 ? (z.p === 0 ? 0 : z.p === 2 ? 1 : Math.floor(rand(0, 2))) : 2), { def: 2, zeit: 14 });
    if (k > 1 || k < 0 || L[k][3]) return; const d = L[k][0], R = this.raeder.find(x => x.f === f.i); z.zu = 1; z.r = d; play('knarz', { at: f.pos, vol: 1, ref: 6, rate: 0.6 }); if (R) b.scope.tween(2.4, q => { R.m.rotation.z = R.w + d * q * 7.5; }).then(() => { R.w = R.m.rotation.z; }, () => {}); await b.scope.wait(0.9); await this.pegel(b, z.p + d, null, 3.6);
  }
  async _apotheke(b, i, eilig = false) {
    const p = b.P[i], krank = this.z.pest === i, k = await b.wahl(i, 'Apotheke', krank ? 'Theriak hilft gegen die Pest. Frag lieber nicht, woraus er gemacht ist.' : 'Der Apotheker mustert dich durch ein Glas mit etwas Lebendigem.', [[`Theriak  ${THERIAK}`, krank ? 'Die Pest ist fort, dazu 40 Leben' : '40 Leben', p.coins < THERIAK], eilig ? ['Weiterfahren', ''] : ['Blutegel ansetzen', 'Kostet nichts, bringt 15 Leben']], () => (p.coins >= THERIAK && (krank || p.hp < b.hpMax * 0.55) ? 0 : 1), { def: 1 });
    if (k === 0 && p.coins >= THERIAK) { b.geld(i, -THERIAK, true); play('blubbern', { at: b.wagen[i].mitte(1.5), vol: 0.9 }); if (krank) this.heilen(b, i); await b.leben(i, 40); return; } if (eilig) return; play('s_biss', { at: b.wagen[i].mitte(1.4), vol: 0.6 }); await b.leben(i, 15);
  }
  async landen(b, i, f) { if (f.art === 'a') { await this._apotheke(b, i); return true; } if (f.art === 'h') { b.geld(i, 3); await b.ansage('Schleusengeld', 'Drei Münzen für den, der hier anlegt', 1.4); return true; } return false; }
  stand() { return { ...this.z }; }
  setzStand(s) { Object.assign(this.z, s); this.hoch = PEGEL[this.z.p]; wasserstand(this); this.doktor.stell(this.z.doktor); }
  zielGetroffen(ziel, von, p) { if (typeof ziel === 'string' && ziel.startsWith('pe_dieb')) this.dieb?.(ziel, p && v3(...(Array.isArray(p) ? p : [p.x, p.y, p.z]))); }

  // --- Minikarte ---
  malKarte(g, X, Y, s) {
    const p = this.z.p, zug = (l, w, c, d = []) => { g.beginPath(); l.forEach((q, i) => { if (i % 4 && i < l.length - 1) return; g[i ? 'lineTo' : 'moveTo'](X(q), Y(q)); }); g.lineWidth = w * s; g.strokeStyle = c; g.setLineDash(d.map(x => x * s)); g.stroke(); }; const L = l => l.filter(q => Math.hypot(q.x, q.z) < 72);
    for (const k of LINIEN) { zug(L(k.l), 8.6, p ? '#2b2b2b' : '#6d675c'); if (p) zug(L(k.l), 0.7, '#bdbdbd', [2, 3]); } for (const w of this.wege.entries()) { const o = this.bahn.wege[w[0]]; if (this.offen(o) !== true) { zug(o.pts, 5, '#1c1c1c'); zug(o.pts, 0.9, '#8f8f8f', [1.4, 2.4]); } }
    for (const f of this.bahn.felder) if (f.art === 'h' || f.art === 'a') { g.setLineDash([]); g.fillStyle = f.art === 'h' ? '#fff' : '#111'; g.strokeStyle = f.art === 'h' ? '#111' : '#fff'; g.lineWidth = 0.7 * s; g.beginPath(); g.arc(X(f.pos), Y(f.pos), 2.5 * s, 0, 7); g.fill(); g.stroke(); }
    g.setLineDash([]); if (this.brett && this.z.pest >= 0) { const q = this.brett.wagen[this.z.pest].position; g.strokeStyle = '#111'; g.lineWidth = 1.3 * s; g.setLineDash([1.6 * s, 1.4 * s]); g.beginPath(); g.arc(X(q), Y(q), 7.6 * s, 0, 7); g.stroke(); g.setLineDash([]); }
    if (this.doktor) { const q = this.doktor.pos; g.save(); g.translate(X(q), Y(q)); g.fillStyle = '#111'; g.strokeStyle = '#fff'; g.lineWidth = 1.1 * s; g.beginPath(); g.arc(-1 * s, -1 * s, 4 * s, 0, 7); g.moveTo(2 * s, -3.4 * s); g.quadraticCurveTo(7 * s, -1 * s, 8 * s, 4 * s); g.quadraticCurveTo(3 * s, 1.6 * s, 0.6 * s, 2.6 * s); g.stroke(); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, -1.6 * s, 1.2 * s, 0, 7); g.fill(); g.restore(); }
  }
}
void GASSEN;
