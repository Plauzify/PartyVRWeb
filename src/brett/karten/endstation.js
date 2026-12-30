// Endstation: ein verfallener Kopfbahnhof bei Nacht. Der Nachtexpress lebt und dreht seine Runde über elf Übergänge.
// Nach jedem zweiten Zug fährt er eine Station weiter. Vorher senken sich die Schranken. Wer im Weg steht, wird überfahren.
import { W, v3, clamp, lerp, rand } from '../../kern/welt.js';
import { Karte } from '../karte.js';
import { fx } from '../../kern/effekte.js';
import { play } from '../../kern/ton.js';
import { rig } from '../../kern/rig.js';
import { net } from '../../netz/netz.js';
import { leute } from '../../figuren/leute.js';
import './endstation-stoff.js';
import { LINIE, BETT, Fahrweg, gleisbau } from './endstation-gleis.js';
import { Zug } from './endstation-zug.js';
import { bauen, leben } from './endstation-bau.js';
import { EREIGNISSE, MELDUNGEN, pumpen, vorstellung } from './endstation-ereignisse.js';

export const paket = 'endstation';
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Halte des Zuges: Gleisstück, wo die Nase steht, der Bahnsteig dazu */
export const HALT = {
  H: { seg: 'w', an: [-43.2, 17.6], feld: ['Q-B', 5], name: 'Bahnhofshalle' }, K: { seg: 'so', an: [-3.6, 51.2], feld: ['P-A', 5], name: 'Kohlenhof' }, L: { seg: 'si', an: [-13, 23], feld: ['Q-M', 3], name: 'Stellwerk' },
  F: { seg: 'e', an: [58.2, -7.6], feld: ['E-F', 4], name: 'Lokfriedhof' }, R: { seg: 'no', an: [-34, -37.8], feld: ['C-D', 3], name: 'Rangierbahnhof' }, U: { seg: 'ni', an: [-23.5, -28.2], feld: ['M-N', 4], name: 'Güterboden' },
};
for (const h of Object.values(HALT)) h.s = LINIE[h.seg].nah(...h.an).s;
/** Übergänge: Weg, Feld, Gleisstück, Schranke davor und dahinter */
export const UEBER = [['Q-M', 1, 'w', 1, 1], ['B-M', 2, 'no', 1, 0], ['B-M', 3, 'ni', 0, 1], ['D-N', 2, 'no', 1, 1], ['D-N', 5, 'ni', 1, 1], ['T-N', 2, 'no', 1, 1], ['T-N', 4, 'ni', 1, 1], ['N-E', 5, 'e', 1, 1], ['N-G', 3, 'si', 1, 1], ['M-K', 2, 'si', 1, 1], ['K-P', 2, 'so', 1, 1],
  ...[2, 3, 4, 5, 6, 7, 8].map(k => ['F-K', k, 'so', k === 2 ? 1 : 0, k === 8 ? 1 : 0])];

// Gelände: weiche Höhen aus Stützpunkten, darin das ebene Gleisbett und die Schlucht unter dem Viadukt
const KN = { A: [-56, 52, 0], Q: [-55, 28, 0], B: [-55, -35, 0], C: [-31, -60, 2.2], D: [8, -60, 0.2], T: [38, -50, 1.6], E: [73, -20, 5], F: [73, 22, 5], G: [54, 59, -4.4], P: [6, 67, 0], K: [0, 36, 0.9], M: [-15, 5, 2.4], N: [22, -9, 1] };
const STUETZ = [...Object.values(KN), ...BETT.filter((p, i) => i % 5 === 0).map(p => [p.x, p.z, p.y]), [-90, 0, 1], [-90, 60, 2], [-90, -60, 3], [0, -92, 4], [-50, -90, 4], [50, -90, 5], [92, -50, 7], [94, 0, 8], [92, 40, 6], [-40, 88, 1], [10, 92, 0], [50, 92, -3], [4, 4, 1.4], [40, 0, 2.2],
  [68, -48, 3], [-11, -54, 0.7], [16, 34, 1], [28, 70, -1.8], [71, 45, 0.5]];
const TAL = [[31, 18, 1], [34, 27, -1.6], [38, 36, -3.8], [44, 47, -4.6], [54, 59, -4.4], [64, 72, -5.5], [78, 92, -7], [90, 118, -9]];
const roh = (x, z) => {
  let a = 0, b = 0; for (const [u, v, y] of STUETZ) { const w = 1 / ((x - u) ** 2 + (z - v) ** 2 + 6) ** 1.6; a += w * y; b += w; } let h = a / b + 0.5 * Math.sin(x * 0.11 + 1) * Math.cos(z * 0.09 + 2) + Math.max(0, Math.hypot(x, z) - 78) * 0.12;
  let m = 99, ty = 0; for (let i = 1; i < TAL.length; i++) { const [x0, z0, y0] = TAL[i - 1], [x1, z1, y1] = TAL[i], ux = x1 - x0, uz = z1 - z0, t = clamp(((x - x0) * ux + (z - z0) * uz) / (ux * ux + uz * uz)), d = Math.hypot(x0 + ux * t - x, z0 + uz * t - z);
    if (d < m) { m = d; ty = lerp(y0, y1, t); } } const rand_ = 0.5 * Math.sin(x * 0.5) + 0.5 * Math.sin(z * 0.43 + 1); h = Math.min(h, lerp(ty, h, sm(5.4 + rand_, 11.5 + rand_, m)));
  let g = 99, gy = 0; for (const p of BETT) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < g || g === 99) { g = d; gy = p.y; } } return lerp(gy, h, sm(3, 7.2, Math.sqrt(g)));
};
const RN = 256, RS = 244, GITTER = []; const knoten = (i, j) => GITTER[j * (RN + 1) + i] ??= roh((i / RN - 0.5) * RS, (j / RN - 0.5) * RS);

export default class Endstation extends Karte {
  static paket = 'endstation';
  id = 'endstation'; name = 'Endstation'; about = 'Der Nachtexpress lebt und hat Hunger'; musik = 'spuk'; seed = 23; start = 'A';
  knoten = Object.fromEntries(Object.entries(KN).map(([k, [x, z, y]]) => [k, [x, y + 0.16, z]]));
  wege = [
    { von: 'A', nach: 'Q', punkte: [], name: 'Bahnhofsvorplatz' }, { von: 'Q', nach: 'B', punkte: [[-55, -4]], name: 'Durch die Halle', stoff: ['endstation_fliesen', 0.8] }, { von: 'Q', nach: 'M', punkte: [[-33, 20]], name: 'Zum Stellwerk' },
    { von: 'B', nach: 'C', punkte: [[-47, -52]], name: 'Nordkopf' }, { von: 'B', nach: 'M', punkte: [[-41, -33], [-31, -20], [-25, -6]], name: 'Zwei Übergänge' }, { von: 'C', nach: 'D', punkte: [[-11, -54]], name: 'Rangierbahnhof' },
    { von: 'D', nach: 'T', punkte: [[23, -58]], name: 'Zur Drehscheibe' }, { von: 'D', nach: 'N', punkte: [[11, -38]], name: 'Ablaufberg' }, { von: 'T', nach: 'N', punkte: [[32, -30]], name: 'Aschegrube' }, { von: 'T', nach: 'E', punkte: [[52, -50], [65, -48.5]], name: 'Durch den Lokschuppen' },
    { von: 'E', nach: 'F', punkte: [[67, 0]], name: 'Friedhof der Lokomotiven' }, { von: 'N', nach: 'E', punkte: [[48, -12]], name: 'Kesselgasse' },
      { von: 'F', nach: 'K', punkte: [[60, 5, 28], [46, 3.96, 42.5], [31, 2.26, 49], [14, 1.4, 45]], name: 'Über den Viadukt', frei: true, stuetze: false, rand: false, stoff: ['endstation_quader', 0.62] },
    { von: 'F', nach: 'G', punkte: [[71, 45]], name: 'In die Schlucht' }, { von: 'N', nach: 'G', punkte: [[29, 14], [36, 32], [44, 47]], name: 'Unter dem Viadukt' }, { von: 'M', nach: 'N', punkte: [[-3, -11], [8, -18]], name: 'Güterboden' },
    { von: 'M', nach: 'C', punkte: [[-14, 4.2, -14], [-15, 5.9, -28], [-17, 5.7, -45]], name: 'Eiserner Steg', frei: true, stuetze: 'es_stegpfeiler', rand: false, stoff: ['endstation_riffel', 0.5] }, { von: 'M', nach: 'K', punkte: [], name: 'Kohlenrampe' },
      { von: 'K', nach: 'P', punkte: [], name: 'Hinter dem Bunker' }, { von: 'G', nach: 'P', punkte: [[31, 70]], name: 'Geisterstrecke' }, { von: 'P', nach: 'A', punkte: [[-14, 59], [-38, 58]], name: 'Güterstraße' },
  ];
  mischung = 'bbbbbbbrrregpkkdgb'; setze = { s: [4, 24], t: [4, 24], m: [2, 30], w: [2, 30], p: [3, 8] };
  fest = [
    ...UEBER.map(([w, k]) => [w, k, 'u', 'ueber']), ...Object.entries(HALT).map(([k, h]) => [...h.feld, 'h', k]), ['A-Q', 1, 'y', 'wS'], ['E-F', 1, 'y', 'wN'], ['D-T', 2, 'y', 'dreh'],
    ['Q-B', 2, 'e', 'fahrkarte'], ['Q-B', 7, 'e', 'koffer'], ['C-D', 1, 'e', 'postraub'], ['T-E', 1, 'e', 'dampf'], ['T-E', 5, 'e', 'ohren'], ['E-F', 5, 'e', 'ohren'], ['P-A', 2, 'e', 'kohle'], ['K-P', 0, 'e', 'kohle'], ['M-N', 2, 'e', 'notbremse'], ['F-K', 10, 'e', 'kran'],
      ['N-G', 6, 'e', 'passagier'], ['G-P', 3, 'e', 'geisterzug'], ['B-C', 2, 'e', 'mission'], ['F-G', 3, 'e', 'mission'], ['N-E', 2, 'e', 'dampf'], ['P-A', 8, 'e', 'koffer'],
  ];
  arten = {
    u: { name: 'Übergang', text: 'Vier Münzen im Gleisbett. Ist die Schranke unten, kommt gleich der Zug', hell: true, mal: g => { g.lineWidth = 17; for (const s of [1, -1]) { g.beginPath(); g.moveTo(-62 * s, -46); g.lineTo(62 * s, 46); g.stroke(); } g.lineWidth = 8;
      for (const x of [-20, 20]) { g.beginPath(); g.moveTo(x, 34); g.lineTo(x * 1.7, 82); g.stroke(); } g.beginPath(); g.moveTo(-34, 60); g.lineTo(34, 60); g.stroke(); } },
    h: { name: 'Bahnsteig', text: 'Steig in den Nachtexpress und wähl, wo du aussteigst', hell: false, mal: (g, v, h) => { g.beginPath(); g.roundRect(-50, -62, 100, 104, 26); g.fill(); g.fillStyle = h; g.beginPath(); g.roundRect(-34, -44, 68, 36, 8); g.fill();
      for (const x of [-26, 26]) { g.beginPath(); g.arc(x, 18, 10, 0, 7); g.fill(); } g.fillStyle = v; g.beginPath(); g.moveTo(-34, 42); g.lineTo(-54, 78); g.moveTo(34, 42); g.lineTo(54, 78); g.moveTo(-46, 62); g.lineTo(46, 62); g.stroke(); } },
    y: { name: 'Stellhebel', text: 'Wer vorbeifährt, darf eine Weiche oder die Drehscheibe umstellen', hell: true, mal: g => { g.lineWidth = 16; g.beginPath(); g.moveTo(-8, 46); g.lineTo(34, -44); g.stroke(); g.beginPath(); g.arc(38, -54, 19, 0, 7); g.fill(); g.fillRect(-58, 44, 100, 20);
      g.lineWidth = 7; g.beginPath(); g.arc(-8, 46, 74, -2.5, -0.75); g.stroke(); } },
  };
  ereignisse = EREIGNISSE; meldungen = MELDUNGEN;
  boden = ['endstation_schlacke', 0.36]; strasse = ['endstation_bogen', 0.66]; himmel = { top: 0.05, low: 0.34, ground: 0.2, seed: 9, moon: [1180, 230, 96], turn: 1.1 }; licht = { sun: [0.5, 0.62, 0.3], shade: 0.5, fog: [0.24, 42, 140, 1] };
  laterne = 'es_laterne'; tor = 'es_schacht'; randton = 0.62; dichte = 190; sichtweite = 150; gaeste = 0; berge = false; schattenmass = [0, 0, 0, 90];
  streu = [['fass', 2, 1, 1.25, 0.8], ['es_koffer0', 2.4, 0.9, 1.2, 0.8], ['es_kohle', 7, 0.7, 1.5, 0.7], ['es_schwellen', 2.6, 0.9, 1.1, 1.3], ['es_radsatz', 1.6, 0.9, 1.2, 1.2], ['grasbueschel', 12, 1.1, 2, 0.5], ['knochen', 3, 1, 1.4, 0.5], ['baum2', 1.8, 1.1, 1.5, 3.5]];
  leben = { kraehen: 4, ratten: 5, geister: 0, ton: 'wind', treiben: { n: 90, ton: 0.55, gross: 0.03, v: [0.5, -0.12, 0.35], kasten: 26 } };

  constructor() { super(); /** Stand, den alle teilen: Halt des Zuges, ob er gleich fährt, die beiden Weichen, die Drehscheibe */ this.z = { h: 'H', rot: 0, wS: 0, wN: 0, dreh: 0 }; this.gast = -1; this.laeuft = Promise.resolve(); }
  land(x, z) { const u = (x / RS + 0.5) * RN, v = (z / RS + 0.5) * RN; if (u < 0 || v < 0 || u >= RN || v >= RN) return roh(x, z); const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j; return lerp(lerp(knoten(i, j), knoten(i + 1, j), a), lerp(knoten(i, j + 1), knoten(i + 1, j + 1), a), b); }
  kahl(x, z) { return Object.values(LINIE).some(l => l.nah(x, z).d < 3.4) || (x > -65 && x < -34 && z > -25 && z < 34) || Math.hypot(x - 38, z + 50) < 11 || Math.hypot(x - 7, z - 4.5) < 11 || Math.hypot(x + 31.5, z - 2.5) < 5.5 || Math.hypot(x - 18,
    z - 32) < 4 || (Math.hypot(x - 38, z + 50) < 28 && (Math.atan2(x - 38, z + 50) > 1.3 || Math.atan2(x - 38, z + 50) < -2.6)); }
  platz(k) { return k !== 'T'; }

  // --- Fahrplan ---
  /** Der nächste Halt nach h bei den jetzigen Weichen */
  folge(h, z = this.z) { return h === 'H' ? (z.wS ? 'L' : 'K') : h === 'K' || h === 'L' ? 'F' : h === 'F' ? (z.wN ? 'U' : 'R') : 'H'; }
  /** Alle Halte, an denen der Zug gerade vorbeikommt, ab dem nächsten */
  get rundkurs() { const L = []; let h = this.z.h; for (let k = 0; k < 4; k++) L.push(h = this.folge(h)); return L; }
  davor(h) { return { H: this.z.wN ? 'ni' : 'no', K: 'w', L: 'w', F: this.z.wS ? 'si' : 'so', R: 'e', U: 'e' }[h]; }
  /** Übergänge zwischen zwei aufeinanderfolgenden Halten, in Fahrtrichtung */
  zwischen(a, b) { const A = HALT[a], B = HALT[b]; return this.ueber.filter(u => (u.seg === A.seg && u.s > A.s) || (u.seg === B.seg && u.s < B.s)).sort((p, q) => (p.seg === q.seg ? p.s - q.s : p.seg === A.seg ? -1 : 1)); }
  get gefahr() { return this.zwischen(this.z.h, this.folge(this.z.h)); }
  /** Nach wie vielen Zügen rollt er über dieses Feld? 99: Bei diesen Weichen gar nicht */
  frist(feld, eilig = false) { let h = this.z.h; for (let k = 0; k < 4; k++) { const q = this.folge(h); if (this.zwischen(h, q).some(u => u.f === feld)) return eilig ? 1 + k : 2 - this.z.rot + 2 * k; h = q; } return 99; }
  _vorbereiten() { if (this.ueber) return; const B = this.bahn; this.ueber = UEBER.map(([w, k, seg, vor, nach]) => { const f = B.weg(w).felder[k], p = B.felder[f].pos; return { w, k, f, seg, s: LINIE[seg].nah(p.x, p.z).s, vor, nach, p, dir: B.felder[f].dir, viadukt: w === 'F-K', auf: 0 }; });
    // Auf dem Viadukt liegt das Gleis genau auf der Fahrbahn
    for (const p of LINIE.so.p) { const q = B.naechst(p.x, p.z, w => w.id === 'F-K'); if (q && q.d < 3.4) p.y = lerp(q.y - 0.05, p.y, sm(2.2, 3.4, q.d)); } for (const h of Object.values(HALT)) h.f = B.weg(h.feld[0]).felder[h.feld[1]]; this._sterne(); }
  /** Sterne nur dort, wo man bei jeder Stellung der Drehscheibe hinkommt, und weder zu nah am Start noch zu weit weg */
  _sterne() {
    const B = this.bahn, d = [0, 1].map(k => { this.z.dreh = k; return B.felder.map(f => B.schritte(B.start, f.i)); }), L = []; this.z.dreh = 0;
      const gut = i => d.every(q => q[i] >= 12 && q[i] <= 45) && !['T-N', 'T-E', 'F-K'].includes(B.wege[B.felder[i].weg].id) && B.felder[i].art !== 'u', weit = i => L.every(j => B.felder[j].pos.distanceTo(B.felder[i].pos) > 24);
    for (const i of B.sternplatz) if (gut(i) && weit(i)) L.push(i); for (const f of B.felder) if (L.length < 8 && 'bbrgk'.includes(f.art) && gut(f.i) && weit(f.i)) { f.art = 'b'; L.push(f.i); } B.sternplatz = L;
  }

  // --- Kulisse ---
  HALT = HALT;
  haus(f, seite) { if (f.art !== 's') return false; f.haus = seite(f, 'es_kiosk', 5.3, 0); return true; }
  kulisse(h) {
    this._vorbereiten(); h.g.add(gleisbau(this.ueber.map(u => ({ id: u.seg, s: u.s, b: u.viadukt ? 1.7 : 3.3, viadukt: u.viadukt })), this.bahn)); bauen(this, h); this.zug = new Zug(h); h.g.add(this.zug); this.parken(); this.zug.leb(0.016, null);
  }
  /** Zug an seinen Halt stellen */
  parken() { const h = HALT[this.z.h], w = new Fahrweg([this.davor(this.z.h), h.seg]); this.zug.stell(w, w.t[1].ab + h.s); this.zug.stell(w, w.t[1].ab + h.s); }
  takt(dt, t) {
    if (!this.zug) return; if (!this.faehrt) this.zug.stell(this.zug.weg, this.zug.d); this.zug.wut = this.z.rot || this.faehrt ? 1 : 0; this.zug.leb(dt, W.camera.getWorldPosition(AUGE)); if (this.gast >= 0 && this.brett) this.brett.wagen[this.gast].setz(this.zug.sitz(ORT), this.zug.richtung(RICHT)); leben(this, dt, t);
  }

  // --- Zugfahrt ---
  /** Der Zug fährt bis zum Halt ziel. gast: Wagen auf dem Flachwagen. Liefert ein Versprechen; wer im Weg steht, steht sofort fest */
  zugfahrt(b, ziel, gast = -1) {
    const K = [this.z.h]; do K.push(this.folge(K.at(-1))); while (K.at(-1) !== ziel && K.length < 6);
    const weg = new Fahrweg([this.davor(K[0]), ...K.map(h => HALT[h].seg)]), d0 = weg.t[1].ab + HALT[K[0]].s, d1 = weg.t.at(-1).ab + HALT[ziel].s, L = d1 - d0, O = [];
    for (let k = 1; k < K.length; k++) for (const u of this.zwischen(K[k - 1], K[k])) for (const j of b.gruppen) if (b.P[j].feld === u.f && (gast < 0 || b.tv[j] !== b.tv[gast]) && !O.some(o => o.j === j)) O.push({ j, d: weg.t[u.seg === HALT[K[k - 1]].seg ? k : k + 1].ab + u.s, nach: HALT[K[k]].f });
    this.z.h = ziel; this.z.rot = 0; for (const o of O) b.P[o.j].feld = o.nach; return { opfer: O, fertig: this._rollen(b, weg, d0, d1, L, O, gast) };
  }
  async _rollen(b, weg, d0, d1, L, O, gast) {
    this.faehrt = true; const z = this.zug, ich = gast >= 0 && b.mein(gast) && !b.riese, T_ = gast >= 0 ? 7 : clamp(L / 20, 3.4, 5.5), F = [], ton = play('k_endstation_fahrt', { at: z.nase(), vol: 1, ref: 9, loop: true, rate: 0.7 });
      play('k_endstation_pfiff', { at: z.nase(), vol: 1, ref: 14, rate: 0.72 }); const off = b.scope.onStop(() => ton.stop());
    if (ich) b.scope.wait(2.5).then(() => rig.iris(b.scope, false, 0.4)).then(() => b.scope.wait(0.9)).then(() => rig.iris(b.scope, true, 0.4)).catch(() => {});
    // Wer mitfährt, sieht nur sanftes Anfahren und Einrollen, dazwischen ist es dunkel. Alle anderen sehen den ganzen Weg.
    const sanft = t => t < 3.1 ? 1.25 * t * t * 0.82 : t < 3.75 ? NaN : L - 1.25 * (T_ - t) ** 2 * 0.82; await b.scope.tween(T_, k => {
      let d = L * (k * k * (3 - 2 * k)); if (ich) { const t = k * T_, q = sanft(t); d = Number.isNaN(q) ? this.zug.d - d0 : clamp(q, 0, L); } z.stell(weg, d0 + d); ton.move(z.nase(ORT)); ton.rate(0.7 + clamp(Math.abs(z.v) / 26) * 0.75);
      for (const o of O) if (!o.los && d0 + L * (k * k * (3 - 2 * k)) > o.d - 1.6) { o.los = true; F.push(this._ueberfahren(b, o)); }
    }, x => x); ton.stop(); b.scope.offs.delete(off); play('s_bremse', { at: z.nase(), vol: 0.5, ref: 7, rate: 0.7 }); this.faehrt = false; await Promise.all(F);
  }
  /** Der Wagen fliegt in hohem Bogen auf den nächsten Bahnsteig */
  async _ueberfahren(b, o) {
    const w = b.wagen[o.j], ich = b.mein(o.j) && !b.riese, a = w.position.clone(), f = b.bahn.felder[o.nach], z = b.bahn.ort(f.weg, f.s, w.quer).pos, S = b.scope; this.zug.stoss = 1; this.zug.maul = 1; play('k_endstation_biss', { at: a, vol: 1, ref: 9 });
      play('metall', { at: a, vol: 0.9, ref: 8, rate: 0.7 }); fx.blood(a.clone().add(v3(0, 1.3, 0)), 40, 0.1, a.y + 0.1); fx.sparks(a.clone().add(v3(0, 0.8, 0)), 30, 0.07, 1, 7); fx.fetzen(a.clone().add(v3(0, 1.2, 0)), 6, a.y + 0.08); b.schrei(o.j);
    if (ich) { for (const h of rig.hands) h.buzz(1, 400); await rig.iris(S, false, 0.14); w.stell(o.nach); await S.wait(1.1); await rig.iris(S, true, 0.45); return; }
    const r0 = w.rotation.y, h = Math.max(9, a.distanceTo(z) * 0.22); await S.tween(1.7, k => { w.position.lerpVectors(a, z, k); w.position.y = lerp(a.y, z.y, k) + h * 4 * k * (1 - k); w.rotation.set(Math.sin(k * Math.PI) * 1.1, r0 + k * 5, 0); w.updateMatrixWorld(true); }, k => k);
      w.stell(o.nach); fx.puff(w.mitte(0.4), 16, 0.7); play('s_schlag', { at: w.position, vol: 0.8, ref: 6, rate: 0.7 });
  }
  /** Schaden für alle, die im Weg standen, einer nach dem anderen */
  async schaden(b, opfer, von = null) { for (const o of opfer) { b.ruf('Überfahren', `${b.verb(o.j, 'landet', 'landen')} am Bahnsteig ${Object.values(HALT).find(h => h.f === o.nach).name}`, 2); await b.leben(o.j, -30, von); } b.neu = true; }
  async fahrNach(b, ziel, gast = -1) { await this.laeuft; const r = this.zugfahrt(b, ziel, gast); await r.fertig; await this.schaden(b, r.opfer, gast >= 0 ? gast : null); }

  // --- Regeln ---
  offen(w) { return w.id === 'T-N' && !this.z.dreh || w.id === 'T-E' && this.z.dreh ? 'Drehscheibe steht anders' : true; }
  async anfang(b) { await vorstellung(this, b); }
  async runde(b, r) { if (r < 2) return; this.z.dreh = 1 - this.z.dreh; if (b.lage?.id === 'es_streik') { this.z.wS = b.rng.int(0, 1); this.z.wN = b.rng.int(0, 1); } play('k_endstation_dreh', { at: v3(38, 2, -50), vol: 0.9, ref: 14 });
    b.ruf('Die Drehscheibe dreht sich', this.z.dreh ? 'Sie führt jetzt in die Aschegrube' : 'Sie führt jetzt durch den Lokschuppen', 1.8); }
  haelt(b, i, f) { return f.art === 'y' && b.lage?.id !== 'es_streik'; }
  async vorbei(b, i, f) {
    if (f.art !== 'y') return; if (b.lage?.id === 'es_streik') return; const k = f.zusatz, z = this.z, neu = 1 - z[k], wo = { wS: ['über Kohlenhof und Viadukt', 'unter dem Stellwerk entlang'], wN: ['über den Rangierbahnhof', 'am Güterboden vorbei'], dreh: ['in den Lokschuppen', 'in die Aschegrube'] }[k], zug = k !== 'dreh';
    const ja = await b.wahl(i, 'Stellhebel', zug ? `Der Nachtexpress fährt bei dieser Weiche ${wo[z[k]]}.` : `Die Drehscheibe führt gerade ${wo[z[k]]}.`, [['Umlegen', `Dann geht es ${wo[neu]}`], ['So lassen', '']], () => (Math.random() < 0.45 ? 0 : 1), { def: 1, zeit: 14 }) === 0; if (!ja) return;
    z[k] = neu; b.neu = true; play('k_endstation_hebel', { at: f.pos, vol: 0.9, ref: 6 }); b.ruf(zug ? 'Weiche gestellt' : 'Drehscheibe gestellt', zug ? `Der Zug fährt jetzt ${wo[neu]}` : `Sie führt jetzt ${wo[neu]}`, 1.6); await b.scope.wait(0.9);
  }
  async landen(b, i, f) {
    if (f.art === 'y') { b.geld(i, 3); await b.ansage('Trinkgeld', 'Der Weichensteller hat drei Münzen liegen lassen', 1.5); return true; }
    if (f.art === 'h') { await this._bahnsteig(b, i, f); return true; }
    if (f.art !== 'u') return false; const n = this.frist(f.i, b.lage?.id === 'es_dampf'); if (n > 1) { b.geld(i, 4);
      await b.ansage('Übergang', n > 20 ? 'Vier Münzen lagen im Gleisbett. Bei diesen Weichen fährt der Zug hier nicht.' : `Vier Münzen lagen im Gleisbett. Der Nachtexpress kommt nach ${n === 2 ? 'zwei' : n === 3 ? 'drei' : n} Zügen.`, 2); return true; }
    const S = await b.entscheid(i, (j, zu) => pumpen(b, j, zu), async () => { await b.scope.wait(4.6); return Math.random() < ([0.35, 0.55, 0.75][net.rules.skill] ?? 0.55); }); if (!S) { await b.ansage('Zu langsam', 'Der Wagen hängt noch in den Schienen', 1.3); return true; }
    const w = b.wagen[i], x = b.bahn.weiter(f.i)[0]; await w.fahr(b.scope, f.i, x.feld, true); b.P[i].feld = x.feld; w.steh(); await b.ansage('Gerade noch', 'Der Wagen ist frei', 1.2); return true;
  }
  /** Bahnsteig: einsteigen, wohin man will. Steht der Zug schon da, kostet es nichts */
  async _bahnsteig(b, i, f) {
    const z = this.z, k = f.zusatz, frei = z.h === k || b.lage?.id === 'es_frei', preis = frei ? 0 : 5, faehrt = z.h === k || this.rundkurs.includes(k), weiche = { K: ['wS', 0], L: ['wS', 1], R: ['wN', 0], U: ['wN', 1] }[k];
    if (b.P[i].coins < preis) { await b.ansage(`Bahnsteig ${HALT[k].name}`, 'Die Fahrt kostet fünf Münzen. Dafür reicht es gerade nicht.', 1.8); return; }
    const probe = { ...z, ...(faehrt ? {} : { [weiche[0]]: weiche[1] }) }, Z = []; let h = k; for (let q = 0; q < 3; q++) Z.push(h = this.folge(h, probe));
      const B = b.bahn, text = `${frei ? 'Der Nachtexpress nimmt dich umsonst mit.' : 'Eine Fahrt kostet fünf Münzen.'} ${faehrt ? '' : 'Die Weiche wird dafür umgestellt. '}Wer auf der Strecke steht, wird überfahren.`;
    const w = await b.wahl(i, `Bahnsteig ${HALT[k].name}`, text, [...Z.map(q => { const d = B.schritte(HALT[q].f, B.sternfeld); return [HALT[q].name, d > 98 ? 'Von dort gerade kein Weg zum Stern' : `Von dort ${d} Felder bis zum Stern`]; }), ['Hierbleiben', '']],
      () => { const d = Z.map(q => B.schritte(HALT[q].f, B.sternfeld)), m = Math.min(...d); return m < B.schritte(f.i, B.sternfeld) - 3 && b.P[i].coins >= preis + 4 ? d.indexOf(m) : Math.random() < 0.3 ? Math.floor(rand(0, 3)) : 3; }, { def: 3 });
    if (w >= 3 || w < 0) return; if (preis) b.geld(i, -preis, true); if (!faehrt) z[weiche[0]] = weiche[1]; await this.laeuft; if (z.h !== k) { b.ruf('Der Nachtexpress kommt', 'Er lässt niemanden vor', 1.6); await this.fahrNach(b, k); if (b.P[i].neu || b.P[i].feld !== f.i) return; }
    await this._mitfahrt(b, i, Z[w]);
  }
  async _mitfahrt(b, i, ziel) {
    const ich = b.mein(i) && !b.riese, S = b.scope, w = b.wagen[i], P = b.P[i]; P.feld = HALT[ziel].f; if (ich) await rig.iris(S, false, 0.3);
      else { const a = w.position.clone(); await S.tween(1.1, k => { this.zug.sitz(ORT); w.position.lerpVectors(a, ORT, k); w.position.y += 2.6 * 4 * k * (1 - k) * 0.6; w.updateMatrixWorld(true); }); } this.gast = i; const off = S.onStop(() => { this.gast = -1; });
      w.setz(this.zug.sitz(ORT), this.zug.richtung(RICHT)); if (ich) await rig.iris(S, true, 0.35);
    b.ruf(`Nach ${HALT[ziel].name}`, 'Halt dich fest', 1.6); const r = this.zugfahrt(b, ziel, i); await r.fertig; await S.wait(0.3); if (ich) await rig.iris(S, false, 0.25); this.gast = -1; S.offs.delete(off); w.steh(); w.stell(P.feld); for (const j of b.team(i)) leute.f[j].snap = true;
      b.neu = true; if (ich) await rig.iris(S, true, 0.35); await this.schaden(b, r.opfer, i); await b.ansage(HALT[ziel].name, 'Alle aussteigen', 1.1);
  }
  /** Nach jedem Zug: erst wird angekündigt, beim nächsten Mal gefahren */
  async danach(b) {
    const z = this.z; await this.laeuft; if (!z.rot && b.lage?.id !== 'es_dampf') { z.rot = 1; b.neu = true; play('k_endstation_schranke', { at: this.zug.nase(), vol: 0.7, ref: 16 }); const g = this.gefahr.filter(u => b.gruppen.some(j => b.P[j].feld === u.f));
      if (g.length) await b.ansage('Die Schranken senken sich', 'Nach dem nächsten Zug kommt der Nachtexpress', 1.6); else await b.scope.wait(0.3); return; }
    this.zugzahl = (this.zugzahl ?? 0) + 1; const r = this.zugfahrt(b, this.folge(z.h)); if (b.lage?.id === 'es_dampf') z.rot = 1; this.laeuft = r.fertig.catch(() => {});
      if (r.opfer.length) { b.ruf('Der Nachtexpress', 'Er hält für niemanden', 1.6); await r.fertig; await this.schaden(b, r.opfer); } else await b.scope.wait(0.7); b.neu = true;
  }
  stand() { return { ...this.z }; }
  setzStand(s) { Object.assign(this.z, s); this.faehrt = false; this.parken(); }

  zielGetroffen(ziel, von, p) { if (typeof ziel === 'string' && ziel.startsWith('es_sack')) this.sack?.(ziel, p && v3(...(Array.isArray(p) ? p : [p.x, p.y, p.z]))); }

  // --- Minikarte ---
  malKarte(g, X, Y, s) {
    const an = new Set(['w', 'e', this.z.wS ? 'si' : 'so', this.z.wN ? 'ni' : 'no']); for (const [id, l] of Object.entries(LINIE)) { const zug = (w, c, d = []) => { g.beginPath(); l.p.forEach((p, i) => { if (i % 4 && i < l.p.length - 1) return; g[i ? 'lineTo' : 'moveTo'](X(p), Y(p)); });
      g.lineWidth = w * s; g.strokeStyle = c; g.setLineDash(d.map(x => x * s)); g.stroke(); }; if (an.has(id)) { zug(2.6, '#000'); zug(1.5, '#fff', [2.4, 1.8]); } else zug(0.9, '#666', [1.4, 2.2]); } g.setLineDash([]);
    for (const h of Object.values(HALT)) { const p = this.bahn.felder[h.f].pos; g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 0.8 * s; g.fillRect(X(p) - 2.5 * s, Y(p) - 2.5 * s, 5 * s, 5 * s); g.strokeRect(X(p) - 2.5 * s, Y(p) - 2.5 * s, 5 * s, 5 * s); }
    const d = this.z.dreh ? [-0.28, 0.96] : [1, 0], q = v3(38, 0, -50); g.beginPath(); g.arc(X(q), Y(q), 5 * s, 0, 7); g.fillStyle = '#222'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2 * s; g.beginPath(); g.moveTo(X(q) - d[0] * 4 * s, Y(q) - d[1] * 4 * s); g.lineTo(X(q) + d[0] * 5 * s, Y(q) + d[1] * 5 * s); g.stroke();
    if (this.zug) { const p = this.zug.nase(v3()), r = this.zug.lok.rotation.y; g.save(); g.translate(X(p), Y(p)); g.rotate(-r); g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 1.2 * s; g.beginPath(); g.moveTo(0, 6 * s); g.lineTo(4 * s, 0); g.lineTo(4 * s, -8 * s);
      g.lineTo(-4 * s, -8 * s); g.lineTo(-4 * s, 0); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#000'; for (const x of [-1.6, 1.6]) { g.beginPath(); g.arc(x * s, 0.4 * s, 0.9 * s, 0, 7); g.fill(); } g.restore(); }
  }
}
const AUGE = v3(), ORT = v3(), RICHT = v3();
