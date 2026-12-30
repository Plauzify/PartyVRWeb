// Im Bauch des Riesen: Ein gestrandeter Riese liegt rücklings im Tal. Über Hand, Arm und Brustbein in den Mund, durch Schlund, Herz, Magen und Darm wieder hinaus.
// Verdauung: Die Säure steigt jede Runde um eine Stufe. Auf Stufe 3 versinkt der Magengrund und die Flöße tragen, danach rülpst er und alles fällt auf 1.
// Kiefer: In geraden Runden ist er zu, dann führt nur die Nase (oder das Ohr) hinein. Atem: schiebt jeden, der im Schlund stehen bleibt, zwei Felder.
import { v3, clamp, lerp, ease } from '../../kern/welt.js';
import { play } from '../../kern/ton.js';
import { fx } from '../../kern/effekte.js';
import { rig } from '../../kern/rig.js';
import { Karte } from '../karte.js';
import { KNOTEN, WEGE } from './riese-netz.js';
import { leib, SAEURE, HERZ, RUHE, imMagen } from './riese-leib.js';
import { Leben } from './riese-leben.js';
import { ereignisse, meldungen } from './riese-ereignisse.js';
import './riese-stoff.js';

export const paket = 'riese';
const { sin, cos, PI, max, min, hypot, atan2, round } = Math, WINDIG = ['schlund', 'speise', 'luft'], ROEM = ['', 'I', 'II', 'III'];
/** Wohin die linke Hand trägt: [Knopf, Weg, Feld] */
const ZIELE = [['Auf die Brust', 'brust', 1], ['Vor die Nase', 'nase', 2], ['An den Magenrand', 'rand', 4]], TRAGEN = 3, ZOLL = 8;

export default class extends Karte {
  static paket = 'riese';
  constructor() {
    super(); Object.assign(this, { id: 'riese', name: 'Im Bauch des Riesen', about: 'Rein durch den Mund, raus durch die Wunde. Die Säure steigt.', musik: 'spuk', seed: 31, start: 'A', knoten: KNOTEN, wege: WEGE, gaeste: 0, berge: false, laterne: null, tor: 'riese_tor', sterne: 7, sichtweite: 170 });
    this.boden = ['riese_watt', 0.46]; this.strasse = ['riese_weg', 0.6]; this.himmel = { top: 0.06, low: 0.36, seed: 17, moon: [1024, 330, 100], turn: 2.6 }; this.licht = { sun: [0.55, 0.72, 0.38], shade: 0.5, fog: [0.27, 60, 210, 1] }; this.schattenmass = [0, 0, 0, 98]; this.riesenhoehe = 9;
    this.leben = { treiben: { n: 60, ton: 0.7, gross: 0.035, v: [0.5, -0.12, 0.2] }, ton: 'wind' }; this.wind = { riese_chirurg: 3, riese_dieb: 4, riese_rahmen: 2 };
    this.mischung = 'bbbbbbbrrrgpkkdg'; this.setze = { p: [4, 10] };
    this.arten = {
      h: { name: 'Herz', text: 'Hineinstechen oder streicheln', hell: true, mal: g => { g.beginPath(); g.moveTo(0, 66); g.bezierCurveTo(-96, 2, -62, -72, 0, -30); g.bezierCurveTo(62, -72, 96, 2, 0, 66); g.fill(); g.beginPath(); g.moveTo(-14, -34); g.quadraticCurveTo(-18, -66, 10, -80); g.stroke(); } },
      u: { name: 'Pumpe', text: 'Die Säure sofort heben oder senken', hell: false, mal: (g, v, h) => { g.beginPath(); g.moveTo(0, -78); g.bezierCurveTo(16, -34, 46, -14, 46, 22); g.arc(0, 22, 46, 0, PI); g.bezierCurveTo(-46, -14, -16, -34, 0, -78); g.fill(); g.strokeStyle = h; g.lineWidth = 10; for (const s of [1, -1]) { const x = s * 17; g.beginPath(); g.moveTo(x, 20 - s * 22); g.lineTo(x, 20 + s * 20); g.moveTo(x - 12, 20 - s * 9); g.lineTo(x, 20 - s * 23); g.lineTo(x + 12, 20 - s * 9); g.stroke(); } } },
      l: { name: 'Linke Hand', text: `Sie trägt dich für ${TRAGEN} Münzen`, hell: true, mal: g => { g.beginPath(); g.ellipse(0, 26, 38, 36, 0, 0, 7); g.fill(); g.lineWidth = 19; for (const [x, y, q] of [[-28, -44, -20], [-9, -64, -7], [11, -62, 7], [30, -42, 20]]) { g.beginPath(); g.moveTo(q, 8); g.lineTo(x, y); g.stroke(); } g.beginPath(); g.moveTo(-30, 34); g.lineTo(-66, 4); g.stroke(); } },
      z: { name: 'Lazarett', text: '50 Leben zurück', hell: true, mal: g => { g.fillRect(-19, -62, 38, 124); g.fillRect(-62, -19, 124, 38); } },
    };
    this.fest = [
      ['arm', 2, 'k'], ['arm', 4, 'g'], ['schulter', 2, 'k'], ['schulter', 4, 'd'], ['planke', 2, 'e', 'kraehen'], ['mund', 1, 'b'], ['mund', 3, 'e', 'zunge'], ['mund', 5, 'k'], ['nase', 4, 'g'], ['nase', 8, 'e', 'niesen'], ['nase', 10, 'k'], ['brust', 2, 'e', 'xylophon'], ['bruecke', 1, 'e', 'tropfen'], ['bruecke', 3, 'u'],
      ['lappen', 3, 't'], ['lappen', 8, 'l'], ['ohr', 1, 'l'], ['ohr', 2, 's'], ['ohr', 6, 'k'], ['speise', 2, 'e', 'schluckauf'], ['luft', 3, 'h'], ['rippen', 3, 'e', 'massage'], ['rippen', 5, 'h'], ['aorta', 0, 'h'],
      ['grund', 0, 'b'], ['grund', 1, 'k'], ['grund', 2, 'g'], ['grund', 3, 'k'], ['grund', 4, 'b'], ['rand', 1, 'e', 'tropfen'], ['rand', 3, 'u'], ['rand', 5, 'e', 'schluckauf'], ['floss', 0, 'b'], ['floss', 1, 'g'], ['floss', 2, 'b'], ['floss', 3, 'e', 'kapelle'], ['floss', 4, 'b'], ['floss', 5, 'k'], ['floss', 6, 'b'],
      ['darm', 2, 'k'], ['darm', 4, 'e', 'maden'], ['darm', 7, 'g'], ['darm', 15, 't'], ['darm', 10, 'e', 'steine'], ['darm', 12, 'g'], ['wunde', 0, 'b'], ['wunde', 1, 'r'], ['wunde', 3, 'k'], ['lazarett', 1, 'e', 'skalpell'], ['lazarett', 3, 'z'], ['lazarett', 5, 's'], ['lager', 1, 's'], ['lager', 2, 'u'], ['lager', 3, 'e', 'skalpell'], ['gasse', 1, 'k'],
      ['nacken', 3, 'e', 'kraehen'], ['nacken', 5, 'k'], ['nacken', 7, 't'], ['nacken', 9, 'w'], ['nacken', 11, 's'], ['nacken', 13, 'e', 'kraehen'], ['nacken', 14, 'm'], ['nacken', 15, 'g'], ['nacken', 16, 'k'], ['nacken', 17, 'b'],
    ];
    this.ereignisse = ereignisse; this.meldungen = meldungen;
    /** stufe: Säure 1 bis 3. zu: Kiefer geschlossen. atem: 1 hinein, −1 hinaus. ruht: Runden, in denen die Säure stehen bleibt */
    this.stufe = 1; this.zu = false; this.atem = 1; this.ruht = 0;
    /** Nur Aussehen: wo alles gerade steht. riese-leben.js liest daraus */
    this.schau = { saeure: SAEURE[1], stufe: 1, kiefer: 0, atem: 1, floss: 0 };
  }
  land(x, z) { const d = hypot(x * 0.92, z), w = sin(x * 0.05 + 1) * cos(z * 0.043) * 0.5; return min(w, 0.3) + 16 * (1 - Math.exp(-((max(0, d - 82) / 34) ** 2))); }
  /** Worauf Blut und Fallen liegen bleiben: Säure und Boden der Brusthöhle */
  ebene(x, z) { return imMagen(x, z, 1) ? max(0.9, this.schau.saeure) : x > -40 && x < -15 && Math.abs(z) < 17 ? 1.7 : null; }
  kulisse(h) { leib(this, h); this.L = new Leben(this, h); this._wasser(SAEURE[this.stufe]); }
  takt(dt, t) { this.L?.takt(dt, t); }
  weg() { this.L?.aus(); }
  get schnupfen() { return this.brett?.lage?.id === 'schnupfen'; }
  offen(w) {
    if (w.id === 'mund' && this.zu) return 'Der Kiefer ist zu'; if (w.id === 'nase' && this.schnupfen) return 'Die Nase ist verstopft';
    if (w.id === 'grund' && this.stufe === 3) return 'Unter der Säure'; if (w.id === 'floss' && this.stufe < 3) return 'Erst bei Säurestufe drei'; return true;
  }
  /** Laden, Rad und Sparschwein stehen auf dem Boden neben dem Weg, nicht in der Luft */
  haus(f, seite, setz) {
    if (!'swm'.includes(f.art)) return false; const B = this.bahn, w = B.wege[f.weg], ab = 3.1 + { s: 2.3, w: 1.5, m: 1.6 }[f.art], L = [1, -1].map(e => { const o = B.ort(w, f.s, e * ab).pos; return { o, frei: B.abstand(o.x, o.z, w.i) }; }).sort((a, b) => b.frei - a.frei)[0].o, y = B.hoehe(L.x, L.z), l = hypot(f.pos.x - L.x, f.pos.z - L.z), rx = (f.pos.x - L.x) / l, rz = (f.pos.z - L.z) / l;
    f.haus = { x: L.x, z: L.z, y, rx, rz }; B.belegt.push([L.x, L.z, 3]); if (f.art !== 'w') setz(f.art === 's' ? 'riese_laden' : 'sternaltar', L.x, L.z, atan2(rx, rz), 1.1, y); return true;
  }

  // --- Säure ---
  /** Säure auf die Höhe y stellen: Fläche, Flöße und ihr Weg */
  _wasser(y) {
    const B = this.bahn, w = B.weg('floss'), s = this.schau, P = WEGE.find(q => q.id === 'floss').punkte, n = P.length + 1; s.saeure = y; s.floss = clamp((y - 4.4) / 0.7); const tief = 5.5 - max(1.5, y + 0.35);
    B.verlege('floss', { punkte: P.map((p, i) => [p[0], p[1] - tief * ease.both(clamp(min(i + 1, n - i - 1) / n * w.L / 13)), p[2]]) });
  }
  _auf(b, id) { const B = b.bahn; return b.autos.map((w, t) => ({ w, t, i: b.gruppen[t], f: b.S[t].feld })).filter(x => B.wege[B.felder[x.f].weg].id === id).map(x => ({ ...x, k: B.weg(id).felder.indexOf(x.f) })); }
  /** Stufe ändern, mit allen Folgen. Läuft auf allen Geräten gleich */
  async saeure(b, stufe) {
    const von = this.stufe; stufe = clamp(stufe, 1, 3); if (von === stufe) return; const B = b.bahn, S = b.scope, y0 = this.schau.saeure, y1 = SAEURE[stufe], M = v3(5, 5, -2), grund = stufe === 3 ? this._auf(b, 'grund') : [], floss = von === 3 ? this._auf(b, 'floss') : [], rand = B.weg('rand').felder; this.stufe = stufe;
    play(stufe < von ? 'k_riese_ruelps' : 'k_riese_magen', { at: M, vol: 1, ref: 30 }); if (stufe < von) for (let k = 0; k < 14; k++) fx.smoke(v3(-52 + k * 0.3, 18, -1.4), v3(5 + k * 0.2, 1.6 + Math.random(), Math.random() - 0.5), 1.3, 2.6, 0.5, 0.4);
    await S.tween(stufe < von ? 2.4 : 2.8, k => { this._wasser(lerp(y0, y1, k)); this.schau.stufe = lerp(von, stufe, k); for (const x of [...grund, ...floss]) { x.w.stell(x.f); if (x.w.position.y < this.schau.saeure - 0.4) x.w.position.y = this.schau.saeure - 0.4; } });
    for (const x of grund) { fx.puff(x.w.mitte(0.6), 14, 0.6, 0.6); play('platsch', { at: x.w.position, vol: 1 }); } for (const x of grund) { this.brett.ruf('Hochgespült', `${b.verb(x.i, 'stand', 'standen')} auf dem Magengrund`, 1.8); await b.sprung(x.i, rand[min(rand.length - 1, round(x.k / 4 * 7))]); await b.leben(x.i, -25); }
    for (const x of floss) { b.ruf('Angespült', `${b.verb(x.i, 'treibt', 'treiben')} an den Rand`, 1.6); await b.sprung(x.i, rand[min(rand.length - 1, x.k + 1)]); }
  }
  // --- Kiefer und Atem ---
  async kiefer(b, zu) {
    if (this.zu === zu) return; this.zu = zu; const S = b.scope, a = this.schau.kiefer, M = v3(-54, 16, -1), opfer = zu ? this._auf(b, 'mund') : []; if (!zu) { play('knarz', { at: M, vol: 0.9, rate: 0.5, ref: 14 }); await S.tween(1.3, k => { this.schau.kiefer = lerp(a, 0, k); }); return; }
    await S.tween(0.7, k => { this.schau.kiefer = lerp(a, -0.06, k); }); await S.tween(0.34, k => { this.schau.kiefer = lerp(-0.06, 1, k); }, t => t * t); play('k_riese_biss', { at: M, vol: 1, ref: 20 }); this.L.ruck = 1; fx.blood(v3(-52.5, 15, 1), 26, 0.22, 0.4); fx.puff(v3(-51, 14, -1), 12, 0.8, 0.7); for (const h of rig.hands) h.buzz(0.6, 90); await S.wait(0.4);
    for (const x of opfer) { b.ruf('Verschluckt', `${b.verb(x.i, 'stand', 'standen')} auf der Zunge`, 1.8); play('s_schluck', { at: x.w.position, vol: 1 }); await b.sprung(x.i, b.bahn.weg('schlund').felder[min(2, x.k >> 1)]); await b.leben(x.i, -15); }
  }
  /** Zwei Felder mit dem Wind. Geht über Kreuzungen hinweg, löst aber keine Felder aus */
  _windweg(f, n, d) {
    const B = this.bahn, L = [f]; for (let q = 0; q < n; q++) { const a = B.felder[L.at(-1)], w = B.wege[a.weg], k = w.felder.indexOf(a.i) + d; if (w.felder[k] !== undefined) L.push(w.felder[k]); else if (d > 0) L.push(B.weiter(a.i)[0].feld); else { const von = w.id === 'schlund' ? this.zu ? 'nase' : 'mund' : 'schlund'; L.push(B.weg(von).felder.at(-1)); } } return L;
  }
  async danach(b, i) {
    const p = b.P[i], B = b.bahn, f = B.felder[p.feld], S = b.scope; if (!WINDIG.includes(B.wege[f.weg].id)) return; const d = this.atem, L = this._windweg(p.feld, 2, d), w = b.wagen[i], T = L.slice(1).map((z, k) => d > 0 ? w.strecke(L[k], z) : w.strecke(z, L[k])), len = T.map(x => x.len), G = len[0] + len[1];
    b.ruf(d > 0 ? 'Er atmet ein' : 'Er atmet aus', `${b.verb(i, 'wird', 'werden')} zwei Felder ${d > 0 ? 'tiefer hinein' : 'zurück'} geweht`, 2); play('k_riese_atem', { at: w.position, vol: 1, ref: 8, rate: d > 0 ? 1.1 : 0.9 }); let q = 0;
    await S.tween(max(2.6, G / 5), k => { const s = k * G, n = s > len[0] ? 1 : 0, x = clamp((s - (n ? len[0] : 0)) / len[n]), o = T[n].at(d > 0 ? x : 1 - x); w.setz(o.pos, o.dir); w.roll += d * 0.05; if (++q % 5 === 0) fx.smoke(w.mitte(1.6), o.dir.clone().multiplyScalar(d * 7), 0.2, 0.8, 0.9, 0.3); }); p.feld = L[2]; w.stell(p.feld); b.neu = true; await S.wait(0.3);
  }

  // --- Ablauf ---
  async anfang(b) {
    const S = b.scope, s = this.schau, wasser = (a, z, t) => S.tween(t, k => { this._wasser(lerp(SAEURE[a], SAEURE[z], k)); s.stufe = lerp(a, z, k); }); await b.riesig(true);
    b.ruf('Die Säure steigt', 'Jede Runde eine Stufe. Auf Stufe drei versinkt der Magengrund, dafür tragen die Flöße zur Kapelle.', 4.6); await wasser(1, 3, 2.6); await S.wait(1.1); await wasser(3, 1, 1); b.ruf('Der Kiefer schnappt zu', 'In jeder geraden Runde ist der Mund versperrt. Dann geht es nur durch die Nase hinein.', 3.8); await S.tween(0.7, k => { s.kiefer = -0.06 * k; }); await S.tween(0.3, k => { s.kiefer = lerp(-0.06, 1, k); }, t => t * t); play('k_riese_biss', { vol: 0.8 }); this.L.ruck = 1; await S.wait(1.5); await S.tween(1, k => { s.kiefer = 1 - k; }); await b.riesig(false);
  }
  async runde(b, r) {
    if (r < 2) return; this.atem = r % 2 ? 1 : -1; this.schau.atem = this.atem; const zu = r % 2 === 0 && !this.schnupfen;
    if (this.ruht > 0) this.ruht--; else { const n = this.stufe % 3 + 1; b.ruf(`Säure auf Stufe ${ROEM[n]}`, ['', 'Der Riese hat aufgestoßen. Der Magengrund ist wieder frei.', 'Wer über den Magengrund fährt, verliert Leben.', 'Der Magengrund ist versunken. Die Flöße tragen.'][n], 2.8); await this.saeure(b, n); }
    if (zu !== this.zu) { b.ruf(zu ? 'Der Kiefer ist zu' : 'Der Mund steht offen', zu ? 'Hinein geht es nur durch die Nase oder das Ohr.' : 'Der Weg über die Zunge ist frei.', 2.2); await this.kiefer(b, zu); } await b.scope.wait(0.5);
  }
  haelt(b, i, f) { const id = b.bahn.wege[f.weg].id, k = b.bahn.wege[f.weg].felder.indexOf(f.i); return f.art === 'l' || (id === 'wunde' && k === 1) || (id === 'floss' && k === 3) || (id === 'grund' && k === 2 && this.stufe === 2); }
  async vorbei(b, i, f, n) {
    const w = b.bahn.wege[f.weg], k = w.felder.indexOf(f.i); if (w.id === 'wunde' && k === 1) await this.zoll(b, i); else if (w.id === 'floss' && k === 3 && n > 0) { b.wort(i, 'Opferstock'); b.geld(i, 8); await b.scope.wait(0.6); }
    else if (w.id === 'grund' && k === 2 && this.stufe === 2) { fx.puff(b.wagen[i].mitte(0.3), 16, 0.4, 0.75); play('k_riese_saeure', { at: f.pos, vol: 0.9 }); await b.leben(i, -12); } else if (f.art === 'l') return this.hand(b, i, n);
  }
  async landen(b, i, f) {
    if (f.art === 'h') { await this.herz(b, i); return true; } if (f.art === 'l') return true; if (f.art === 'u') { await this.pumpe(b, i, f); return true; }
    if (f.art === 'z') { const p = b.P[i]; if (p.hp >= b.hpMax) { await b.ansage('Kerngesund', 'Für eine Blutprobe zahlen sie dir 6 Münzen', 1.8); b.geld(i, 6); } else { play('saege', { at: f.pos, vol: 0.4 }); await b.ansage('Frisch vernäht', 'Die Chirurgen flicken dich zusammen', 1.8); await b.leben(i, 50); } await b.scope.wait(0.4); return true; } return false;
  }
  /** Die Chirurgen lassen niemanden umsonst durch die Wunde */
  async zoll(b, i) {
    const p = b.P[i], k = await b.wahl(i, 'Wegzoll', 'Die Chirurgen versperren die Wunde. Sie nehmen Münzen oder ein Stück von dir.', [[`${ZOLL} Münzen`, '', p.coins < ZOLL], ['Ein Stück', '15 Leben']], () => p.coins >= ZOLL + 4 || (p.coins >= ZOLL && p.hp <= 30) ? 0 : 1, { def: 1 }); if (k === 0 && p.coins >= ZOLL) { b.geld(i, -ZOLL, true); await b.scope.wait(0.7); return; }
    play('saege', { at: b.wagen[i].mitte(), vol: 0.9 }); await b.scope.wait(0.5); await b.leben(i, -15);
  }
  /** Herzfeld: alle anderen treffen oder sich selbst heilen */
  async herz(b, i) {
    const S = b.scope, s = this.schau, k = await b.wahl(i, 'Das Herz', 'Es schlägt direkt vor dir, warm und nass.', [['Hineinstechen', 'Alle anderen verlieren 8 Leben und 4 Münzen an dich'], ['Streicheln', '40 Leben zurück']], () => b.P[i].hp < b.hpMax * 0.6 ? 1 : 0); if (k === 1) { s.puls = 0.6; play('k_riese_herz', { at: HERZ, vol: 1, rate: 0.8, ref: 10 }); await b.ansage('Es schnurrt', `${b.verb(i, 'streichelt', 'streicheln')} das Herz`, 2); await b.leben(i, 40); s.puls = 1; return; }
    const o = HERZ.clone().add(v3(1.2, -6, -2.4)), weg = S.onStop(() => { s.puls = 1; }); fx.fly('wurfmesser', b.wagen[i].mitte(1.6), o, 1, 3, 0.5, 0.4); await S.wait(0.5); play('hacken', { at: o, vol: 1 }); s.puls = 2.6; this.L.ruck = 1; let n = 0; const ab = S.tick(() => { if (++n % 3 === 0 && n < 150) fx.schwall(o, v3(0.35, 0.3, -0.85), 5, 0.16, 1.7, 9, 0.35); }); b.ruf('Stich ins Herz', `${b.verb(i, 'sticht', 'stechen')} zu. Der ganze Riese bäumt sich auf.`, 2.6); play('k_riese_schrei', { at: v3(-52, 18, 0), vol: 1, ref: 40 }); for (const h of rig.hands) h.buzz(1, 500); await S.wait(1.6);
    let g = 0; const L = b.andere(i).map(j => { fx.puff(b.wagen[j].mitte(0.2), 12, 0.6); g -= b.geld(j, -4); return b.leben(j, -8, i); }); for (const l of L) await l; if (!b.P[i].neu) b.geld(i, g); await S.wait(0.7); ab(); s.puls = 1; S.offs.delete(weg);
  }
  /** Pumpe: die Säure sofort eine Stufe heben oder senken */
  async pumpe(b, i, f) {
    const s = this.stufe, k = await b.wahl(i, 'Die Pumpe', `Die Säure steht auf Stufe ${ROEM[s]}. Auf Stufe drei versinkt der Magengrund und die Flöße tragen.`, [['Aufdrehen', s === 3 ? 'höher geht es nicht' : `hinauf auf ${ROEM[s + 1]}`, s === 3], ['Ablassen', s === 1 ? 'tiefer geht es nicht' : `hinunter auf ${ROEM[s - 1]}`, s === 1], ['Finger weg']], () => { const unten = this._auf(b, 'grund').some(x => b.tv[x.i] !== b.tv[i]); return s < 3 && (unten || s === 2) ? 0 : s > 1 ? 1 : 2; }, { def: 2 }); const n = k === 0 ? s + 1 : k === 1 ? s - 1 : s; if (n === s || n < 1 || n > 3) return;
    this.schau.pumpt = f.i; play('dampf', { at: f.pos, vol: 0.8 }); b.ruf(`Säure auf Stufe ${ROEM[n]}`, `${b.verb(i, 'dreht', 'drehen')} am Rad`, 2.2); try { await this.saeure(b, n); } finally { this.schau.pumpt = null; }
  }
  /** Die linke Hand greift den Wagen und setzt ihn woanders ab */
  async hand(b, i, n) {
    const p = b.P[i], w = b.wagen[i], B = b.bahn, S = b.scope, s = this.schau; w.steh(); if (p.coins < TRAGEN) { b.wort(i, 'Zu arm für die Hand'); await S.wait(0.5); return; }
    const k = await b.wahl(i, 'Die linke Hand', `Für ${TRAGEN} Münzen trägt sie dich fort. Die Fahrt endet dort.`, [...ZIELE.map(z => [z[0]]), ['Weiterfahren']], () => Math.random() < 0.55 ? Math.floor(Math.random() * 3) : 3, { def: 3 }); if (!(k >= 0 && k < 3)) return; b.geld(i, -TRAGEN, true);
    const ziel = B.weg(ZIELE[k][1]).felder[ZIELE[k][2]], von = w.position.clone(), nach = B.ort(B.felder[ziel].weg, B.felder[ziel].s, w.quer).pos, r = v3(0, -1, 0.02).normalize(), arm = s.arm = { w: RUHE.clone(), r, g: 0.35, k: q => arm.g + 0.05 * q }, H = 15.4, ich = b.mein(i) && !b.riese, ab = S.onStop(() => { s.arm = null; }), dir = B.felder[p.feld].dir.clone(); play('s_fleisch', { at: von, vol: 1, ref: 10 });
    await S.tween(1.5, q => { arm.w.lerpVectors(RUHE, von, q); arm.w.y = lerp(RUHE.y, von.y + H, q) + 5 * sin(q * PI); }); if (ich) await rig.iris(S, false, 0.3); await S.tween(0.5, q => { arm.g = lerp(0.35, 0.72, q); }); const o = v3();
    await S.tween(2.6, q => { o.lerpVectors(von, nach, q); o.y = lerp(von.y, nach.y, q) + 16 * sin(q * PI) ** 0.8; w.setz(o, dir); arm.w.copy(o).y += H; }); p.feld = ziel; w.stell(ziel); b.neu = true; play('bonk', { at: nach, vol: 0.7, rate: 0.6 }); fx.puff(nach, 12, 0.6); if (ich) await rig.iris(S, true, 0.35);
    const z = arm.w.clone(); await S.tween(0.4, q => { arm.g = lerp(0.72, 0.3, q); }); S.run(async () => { await S.tween(1.6, q => { arm.w.lerpVectors(z, RUHE, q); arm.w.y += 6 * sin(q * PI); }); if (s.arm === arm) s.arm = null; S.offs.delete(ab); }); await b.ansage(ZIELE[k][0], `${b.verb(i, 'wird', 'werden')} getragen`, 1.2); return 'halt';
  }

  // --- Abgleich und Tafel ---
  stand() { return { st: this.stufe, zu: this.zu, at: this.atem, ru: this.ruht }; }
  setzStand(s) { this.stufe = s.st; this.zu = s.zu; this.atem = s.at; this.ruht = s.ru; Object.assign(this.schau, { stufe: s.st, kiefer: s.zu ? 1 : 0, atem: s.at }); this._wasser(SAEURE[s.st]); }
  zielGetroffen(ziel, von, p) { this.getroffen?.(ziel, von, p); }
  malKarte(g, X, Y, s) {
    const P = (x, z) => [X({ x, z }), Y({ x, z })], zug = L => { g.beginPath(); L.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](...P(x, z))); }; g.lineJoin = 'round'; g.strokeStyle = 'rgba(255,255,255,0.34)'; g.lineWidth = 1.6 * s; g.beginPath(); g.ellipse(...P(-74, 1), 16 * s, 15 * s, 0, 0, 7); g.stroke(); zug([[-58, -9], [-44, -12], [-36, -20], [0, -23], [14, -25], [44, -21], [60, -16], [88, -20], [90, -11], [62, -4], [60, 16], [44, 21], [14, 25], [0, 23], [-34, 20], [-44, 8], [-58, 10]]); g.stroke();
    const [mx, my] = P(5.5, -2); g.fillStyle = `rgba(255,255,255,${0.1 + 0.13 * this.stufe})`; g.beginPath(); g.ellipse(mx, my, 19 * s, 18 * s, 0, 0, 7); g.fill(); g.font = `${15 * s}px Titel`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 3 * s; g.strokeStyle = '#000'; g.strokeText(ROEM[this.stufe], mx, my); g.fillStyle = '#fff'; g.fillText(ROEM[this.stufe], mx, my);
    if (this.zu) { const [x, y] = P(-55, 1); g.strokeStyle = '#fff'; g.lineWidth = 2.6 * s; g.beginPath(); g.moveTo(x - 5 * s, y - 5 * s); g.lineTo(x + 5 * s, y + 5 * s); g.moveTo(x + 5 * s, y - 5 * s); g.lineTo(x - 5 * s, y + 5 * s); g.stroke(); }
    const [ax, ay] = P(-52, -20), d = this.atem; g.strokeStyle = '#fff'; g.lineWidth = 1.8 * s; g.beginPath(); g.moveTo(ax - 7 * s, ay); g.lineTo(ax + 7 * s, ay); g.moveTo(ax + d * 3 * s, ay - 4 * s); g.lineTo(ax + d * 7 * s, ay); g.lineTo(ax + d * 3 * s, ay + 4 * s); g.stroke();
  }
}
