// Der Rausch nach dem Joint: Farben, atmende Welt, Klang und Erscheinungen. Nur für den, der geraucht hat, die anderen sehen bloß rote Augen.
// Beim ersten Zug wird gewürfelt: Grundart, Farbtafel, Himmel, Bewegung, Tempo, Zweitmuster, Umrisse, Klang und Erscheinungen.
// Alles wechselt langsam und weich, nichts blitzt. Die Helligkeit des Bildes bleibt als Gerüst, damit Text und Spiel lesbar bleiben.
import { U, TRIPU } from './tusche.js';
import { W, tick, damp, clamp, rand } from './welt.js';
import { hall, audio, output } from './ton.js';
import { O } from './optionen.js';
import { rig } from './rig.js';
import { spuk } from './spuk.js';

/** So lange wirkt ein Joint, und so lange wächst der nächste am Gürtel nach */
export const DAUER = 30;
/** Grundarten in der Reihenfolge von uArt in tusche.js. himmel und linie: was dazu passt (sonst alles), farben: bevorzugte Tafeln, zweit: false = kein Zweitmuster, teuer: in der Sparstufe nicht */
export const ARTEN = [
  { name: 'Farbstrudel', linie: ['bunt', 'tusche'] }, { name: 'Ölfilm', linie: ['tusche'], himmel: [0, 1, 9] }, { name: 'Kaleidoskop', himmel: [0, 6], linie: ['tusche', 'weiss'] },
  { name: 'Neonkanten', himmel: [1, 8, 9], linie: ['neon'], farben: ['Neonnacht', 'Gift', 'Regenbogen', 'Galaxie', 'Papagei', 'Bonbon'], zweit: false, dunkel: true },
  { name: 'Wasserfarben', teuer: true, himmel: [5, 9, 2], linie: ['sepia', 'tusche'], zweit: false }, { name: 'Wärmebild', himmel: [9, 3], linie: ['tusche'], farben: ['Feuer', 'Abendrot', 'Mango'], zweit: false },
  { name: 'Prisma', himmel: [3, 1, 7], linie: ['tusche', 'bunt'], farben: ['Regenbogen'], zweit: false }, { name: 'Pilzwald', teuer: true, linie: ['tusche'] }, { name: 'Augen in den Wänden', himmel: [8, 9, 2], linie: ['tusche'], zweit: false },
  { name: 'Adern', teuer: true, himmel: [9, 8, 1], linie: ['tusche', 'bunt'], farben: ['Feuer', 'Abendrot', 'Pfau', 'Dschungel', 'Bonbon', 'Kupfer'], zweit: false }, { name: 'Sternenhaut', himmel: [1, 2, 9], linie: ['weiss', 'neon'], zweit: false, dunkel: true },
  { name: 'Glasmalerei', teuer: true, himmel: [6, 7], linie: ['tusche'] }, { name: 'Tigerstreifen', linie: ['tusche'] }, { name: 'Schichtpapier', himmel: [3, 5, 9], linie: ['tusche', 'weiss'] },
  { name: 'Wellen am Boden', himmel: [4, 2, 1], linie: ['tusche', 'bunt'] }, { name: 'Farbringe', himmel: [3, 9], linie: ['bunt', 'tusche'], zweit: false }, { name: 'Verkehrte Farben', himmel: [7, 5, 2], linie: ['weiss', 'neon'], zweit: false },
  { name: 'Zuckerwatte', himmel: [5], linie: ['rosa', 'weiss'], farben: ['Bonbon', 'Flieder', 'Flamingo', 'Mango'] }, { name: 'Tiefsee', himmel: [4], linie: ['tief'], farben: ['Eis', 'Pfau', 'Kupfer', 'Flamingo', 'Neonnacht'], zweit: false, spuk: ['fische', 'quallen'] },
  { name: 'Pop-Art', himmel: [7, 3], linie: ['tusche'], zweit: false }, { name: 'Zeichentrick', himmel: [5, 7], linie: ['tusche'], zweit: false }, { name: 'Lavalampe', himmel: [9, 3], linie: ['tusche', 'bunt'] }, { name: 'Schuppen', himmel: [1, 4, 2], linie: ['tusche', 'bunt'] },
];
/** Farbtafeln: Farbe bei 0, Farbe bei 0,5, Versatz je Kanal (färbt den Weg dazwischen), Tempo je Kanal */
const TAFELN = {
  Regenbogen: [[1, 1, 1], [0, 0, 0], [0, 0.36, 0.64]], Gift: [[0.62, 1, 0.12], [0.5, 0.08, 0.8], [0, 0.08, 0]], Abendrot: [[1, 0.62, 0.15], [0.55, 0.12, 0.62], [0, 0.1, 0.12]], Eis: [[0.85, 1, 1], [0.05, 0.32, 0.88], [0, 0.05, 0.1]], Bonbon: [[1, 0.25, 0.65], [0.1, 0.85, 0.85], [0, 0, 0.1]], Dschungel: [[0.35, 0.95, 0.25], [0.92, 0.18, 0.45], [0.1, 0, 0.05]],
  Kupfer: [[1, 0.55, 0.2], [0, 0.6, 0.62], [0, 0.04, 0]], Flieder: [[0.75, 0.6, 1], [1, 0.9, 0.3], [0.1, 0, 0]], Feuer: [[1, 0.88, 0.2], [0.78, 0.06, 0.14], [0, 0.06, 0.1]], Pfau: [[0, 0.85, 0.7], [0.4, 0.12, 0.75], [0, 0.12, 0.05]], Neonnacht: [[0, 1, 1], [1, 0.05, 0.8], [0, 0, 0.08]], Mango: [[1, 0.8, 0.1], [1, 0.25, 0.52], [0, 0.05, 0.1]],
  Moos: [[0.65, 0.78, 0.2], [0.95, 0.5, 0.65], [0.08, 0, 0]], Tinte: [[1, 0.58, 0.1], [0.12, 0.28, 0.85], [0, 0.05, 0.05]], Flamingo: [[1, 0.5, 0.42], [0.45, 1, 0.75], [0, 0.1, 0]], Galaxie: [[0.55, 0.2, 1], [0.1, 0.9, 1], [0.3, 0.1, 0]], Papagei: [[1, 0.9, 0.9], [0, 0.1, 0.1], [0, 0.2, 0.5], [1, 2, 1]], Limonade: [[1, 1, 0.2], [0.1, 0.5, 0.9], [0.05, 0, 0.3], [1, 1, 2]],
};
const LINIEN = { tusche: [0.02, 0.02, 0.03, 0], bunt: [0, 0, 0, 1], weiss: [0.93, 0.93, 0.9, 0], neon: [0.05, 0.05, 0.05, 1.7], sepia: [0.24, 0.17, 0.2, 0], rosa: [0.6, 0.2, 0.42, 0], tief: [0, 0.05, 0.12, 0.12] };
const BEWEGUNG = { Wiegen: [1, 0, 0, 0], Halme: [0.4, 1, 0, 0], Schlängeln: [0.3, 0, 0.9, 0], Atmen: [0.35, 0, 0, 1], Gelee: [0.6, 0.35, 0.35, 0.35], Ruhe: [0.3, 0, 0, 0.15] };
const HIMMEL = 10, ZWEIT = 6;
/** Klangfarben: welle, grund (Hz), noten (Vielfache), filter (Hz), beben [Tempo, Tiefe], spiel: einzelne Töne statt Teppich, laut */
const KLANG = {
  Orgel: { welle: 'triangle', grund: 65.4, noten: [1, 1.5, 2, 3], filter: 700, beben: [0.11, 0.25], laut: 0.07 }, Glas: { welle: 'sine', grund: 220, noten: [2, 2.5, 3, 4.5], filter: 5000, beben: [0.23, 0.7], laut: 0.028 },
  Brummen: { welle: 'sawtooth', grund: 49, noten: [1, 1.006, 2.01], filter: 210, beben: [0.09, 0.3], laut: 0.11 }, Walgesang: { welle: 'sine', grund: 130, noten: [1, 1.5], filter: 1400, beben: [0.13, 0.5], gleiten: 0.34, laut: 0.06 },
  Spieluhr: { welle: 'sine', grund: 523, spiel: [1, 1.125, 1.25, 1.5, 1.667, 2], pause: 0.62, laut: 0.05 }, Chor: { welle: 'sawtooth', grund: 110, noten: [1, 1.004, 1.26, 1.5], filter: 640, q: 4, beben: [0.17, 0.3], laut: 0.045 },
  Tropfen: { welle: 'sine', grund: 330, spiel: [1, 1.2, 1.5, 1.8, 2.4], pause: 0.95, fall: true, laut: 0.06 }, Säge: { welle: 'triangle', grund: 392, noten: [1], filter: 2600, beben: [5.1, 0.12], gleiten: 0.2, laut: 0.03 }, Kathedrale: { welle: 'triangle', grund: 98, noten: [1, 1.2, 1.5, 1.8, 2.4], filter: 900, beben: [0.07, 0.6], laut: 0.05 },
};
class Teppich {
  an(name) {
    this.aus(); const c = audio(), K = KLANG[name]; if (!c || !K) return; const g = c.createGain(), f = c.createBiquadFilter(); g.gain.value = 0; f.type = K.q ? 'bandpass' : 'lowpass'; f.frequency.value = K.filter ?? 6000; f.Q.value = K.q ?? 0.6; f.connect(g); g.connect(output()); this.K = K; this.g = g; this.f = f; this.osz = []; this.k = 0; this.naechste = 0; if (K.spiel) return;
    const lfo = (tempo, tiefe, ziel) => { const o = c.createOscillator(), h = c.createGain(); o.frequency.value = tempo; h.gain.value = tiefe; o.connect(h); h.connect(ziel); o.start(); this.osz.push(o); };
    K.noten.forEach((n, i) => { const o = c.createOscillator(), h = c.createGain(); o.type = K.welle; o.frequency.value = K.grund * n; h.gain.value = 1 / K.noten.length; o.connect(h); h.connect(f); o.start(); this.osz.push(o); lfo(K.beben[0] * (1 + i * 0.31), K.beben[1] / K.noten.length, h.gain); if (K.gleiten) lfo(0.07 + 0.05 * i, K.grund * n * K.gleiten, o.frequency); });
  }
  lauf(dt, k) {
    if (!this.g) return; const c = audio(), t = c.currentTime; if (Math.abs(k - this.k) > 0.01 || !k) { this.k = k; this.g.gain.setTargetAtTime(k * this.K.laut * O.sound, t, 0.4); }
    const K = this.K; if (!K.spiel || (this.naechste -= dt) > 0) return; this.naechste = K.pause * rand(0.5, 1.6); const o = c.createOscillator(), h = c.createGain(), n = K.grund * K.spiel[Math.floor(rand(0, K.spiel.length))]; o.type = K.welle; o.frequency.setValueAtTime(n, t); if (K.fall) o.frequency.exponentialRampToValueAtTime(n * 0.55, t + 0.22); h.gain.setValueAtTime(0, t);
      h.gain.linearRampToValueAtTime(1, t + 0.012); h.gain.exponentialRampToValueAtTime(0.001, t + (K.fall ? 0.5 : 1.4)); o.connect(h); h.connect(this.f); o.start(t); o.stop(t + 1.5); o.onended = () => h.disconnect();
  }
  aus() { if (!this.g) return; const t = audio().currentTime, g = this.g, O_ = this.osz; g.gain.setTargetAtTime(0, t, 0.3); for (const o of O_) o.stop(t + 2); setTimeout(() => g.disconnect(), 2500); this.g = null; }
}
const eins = a => a[Math.floor(rand(0, a.length))];

class Trip {
  constructor() { this.rest = 0; this.soll = 0; this.k = 0; this.rot = 0; this.welle = 0; this.ruhig = false; /** Im Chaos-Modus hält der Rausch, bis das Minispiel vorbei ist */ this.halten = false; /** Zahl der Züge bisher, zum Mitzählen */ this.zuege = 0; this.alter = 0; this.nr = 0; this.zuletzt = []; this.tempo = 1; this.koepfe = []; this.teppich = new Teppich(); this.mix = null;
    this.wunsch = null; }
  init() {
    tick(dt => this.update(dt)); spuk.init(this);
    W.scene.traverse(o => { const u = o.material?.uniforms; if (u?.uTrip === U.uTrip && !u.uTripF) Object.assign(u, TRIPU); }); // Rauch und Funken sollen dieselbe Farbtafel zeigen
  }
  /** Ein Zug: staerke 0…1 */
  zug(staerke) { if (!this.rest || !this.mix) this.wuerfle(); this.soll = Math.max(this.soll, staerke); this.rest = DAUER; this.zuege++; }
  get bereit() { return this.rest <= 0; }
  /** Name der laufenden Art */
  get art() { return this.mix ? ARTEN[this.nr].name : ''; }
  aus() { this.rest = this.soll = this.k = this.rot = 0; this.mix = null; this.teppich.aus(); spuk.weg(); }
  /** Für Tests: diese Art beim nächsten Zug, dazu einzelne Zutaten {tafel, himmel, bewegung, tempo, zweit, linie, klang, spuk} */
  erzwinge(nr, zutaten = {}) { this.wunsch = [nr, zutaten]; this.mix = null; if (this.rest) this.wuerfle(); }
  /** Neuen Rausch auswürfeln. Die letzten acht Arten kommen nicht noch einmal dran. */
  wuerfle() {
    const [fest, z] = this.wunsch ?? [null, {}]; this.wunsch = null; const frei = ARTEN.map((_, i) => i).filter(i => !this.zuletzt.includes(i) && !(this.spar && ARTEN[i].teuer)); this.nr = fest ?? eins(frei); if (fest === null) { this.zuletzt.push(this.nr); if (this.zuletzt.length > 8) this.zuletzt.shift(); }
    const A = ARTEN[this.nr], namen = Object.keys(TAFELN), m = this.mix = { tafel: z.tafel ?? (A.farben && Math.random() < 0.8 ? eins(A.farben) : eins(namen)), dreh: z.tafel ? 0 : Math.random() < 0.3 && !A.farben ? 1 + Math.floor(rand(0, 2)) : 0,
      himmel: z.himmel ?? (A.himmel && Math.random() < 0.8 ? eins(A.himmel) : Math.floor(rand(0, HIMMEL))), bewegung: z.bewegung ?? eins(Object.keys(BEWEGUNG)), tempo: z.tempo ?? rand(0.65, 1.45), zweit: z.zweit ?? (A.zweit === false || Math.random() < 0.4 ? 0 : 1 + Math.floor(rand(0, ZWEIT))),
      linie: z.linie ?? eins(A.linie), klang: z.klang ?? eins(Object.keys(KLANG)), dichte: z.dichte ?? rand(0.75, 1.35), spielart: z.spielart ?? Math.random(), spuk: z.spuk ?? spuk.waehle(A.spuk) };
    if (this.spar) { m.zweit = 0; m.spuk = m.spuk?.slice(0, 1); }
    const [a, b, d, c = [1, 1, 1]] = TAFELN[m.tafel], F = U.uTripF.value, um = z.tafel ? 0 : rand(0, 1); for (let i = 0; i < 3; i++) { const j = (i + m.dreh) % 3, x = 'xyz'[i]; F[0][x] = (a[j] + b[j]) / 2; F[1][x] = (a[j] - b[j]) / 2; F[2][x] = c[j]; F[3][x] = d[j] + um * c[j] + (z.tafel ? 0 : rand(-0.05, 0.05)); }
    U.uArt.value = this.nr; U.uHimmel.value = m.himmel; U.uTripM.value.set(m.dichte, z.satt ?? rand(0.9, 1.25), m.zweit, m.zweit ? rand(0.35, 0.8) : 0); U.uTripZ.value.set(0, 0, 0, m.spielart); U.uTripB.value.set(...BEWEGUNG[m.bewegung]); U.uTripL.value.set(...LINIEN[m.linie]); this.tempo = m.tempo; this.alter = 0;
    const y = rig.yaw + rand(-0.5, 0.5), h = rand(0.35, 0.6), y2 = y + rand(0.7, 1.3) * (Math.random() < 0.5 ? 1 : -1), set = (v, y, h) => v.set(-Math.sin(y) * Math.cos(h), Math.sin(h), -Math.cos(y) * Math.cos(h), 0); set(U.uAuge.value, y, h); set(U.uMond.value, y2, rand(0.3, 0.5)); this.teppich.an(m.klang); spuk.los(m.spuk, F);
  }
  update(dt) {
    if (this.halten && this.rest) this.rest = Math.max(this.rest, 12); else if (!this.halten) this.rest = Math.max(0, this.rest - dt); if (this.halten && !this.rest) { this.wuerfle(); this.soll = 1; this.rest = 12; } if (!this.rest) this.soll = 0;
    const ziel = this.soll * clamp(this.rest / 9); this.k = damp(this.k, ziel, ziel > this.k ? 0.55 : 1.2, dt); if (this.k < 0.004 && !ziel) this.k = 0;
    this.rot = damp(this.rot, this.rest > 0 ? this.soll : 0, this.rest > 0 ? 0.9 : 0.25, dt); if (this.rot < 0.02 && !this.soll) this.rot = 0;
    this.welle = damp(this.welle, this.ruhig && !this.halten ? 0 : 1, 1.5, dt); U.uTrip.value = this.k; U.uTripW.value = this.k * this.welle; hall(this.k); this.teppich.lauf(dt, this.k);
    // Kommt die Brille im Rausch nicht mehr mit, fallen erst Zweitmuster und Erscheinungen weg, danach auch die teuren Arten
    if (!this.k) this.fps = damp(this.fps ?? W.fps, W.fps, 0.3, dt); else if (!this.spar && this.k > 0.5 && rig.xr && W.fps < this.fps * 0.86) { if ((this.zaeh = (this.zaeh ?? 0) + dt) > 3) { this.spar = true; U.uTripM.value.w = 0; spuk.weg(); } }
    if (this.k) {
      this.alter += dt; U.uTripT.value += dt * this.tempo; const Z = U.uTripZ.value, h = rig.head, M = U.uTripO.value; Z.x = this.alter; const e = this.alter < 0.1 ? 1 : 1 - Math.exp(-4 * dt); Z.y += (h.x - Z.y) * e; Z.z += (h.z - Z.z) * e; U.uBlick.value.set(0, 0, -1).applyQuaternion(rig.headQuat);
      rig.hands.forEach((x, i) => { const p = x.palm; M[i].set(p.x, p.y, p.z, x.active && !rig.hideHands ? 1 : 0); }); this.koepfe.sort((a, b) => a.distanceToSquared(h) - b.distanceToSquared(h));
        for (let i = 0; i < 2; i++) { let p = this.koepfe[i]; if (p && p.distanceToSquared(h) > 80) p = null; if (p) M[2 + i].set(p.x, p.y, p.z, damp(M[2 + i].w, 1, 2, dt)); else if (i) M[3].w = damp(M[3].w, 0, 4, dt); else M[2].set(Z.y, h.y - 1.4, Z.z, 0.7); } // ist niemand in der Nähe, laufen die Ringe um mich
      this.koepfe.length = 0;
    } else if (this.mix && !this.rest) { this.mix = null; this.teppich.aus(); spuk.weg(); }
    spuk.lauf(dt, this.k);
  }
}
export const trip = new Trip();
