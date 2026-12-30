// Nur zum Prüfen des Bretts: der alte Rummel mit einer Brücke, einem Tor und einem Drehweg. Kommt nicht in die Auswahl.
import { Karte } from '../karte.js';
const H = (x, z, a, b) => Math.sin(x * 0.045 + a) * Math.cos(z * 0.038 + b);
const ALT = {
    id: 'kirmes', name: 'Rummel des Grauens', about: 'Riesenrad, Geisterbahn und Losbuden voller Nieten', musik: 'kirmes', start: 'A', seed: 11,
    knoten: { A: [0, 54], B: [-50, 8], C: [0, 6], D: [50, 4], E: [0, -50] },
    wege: [['A', 'B', [[-27, 57], [-48, 36]], 'Zur Geisterbahn'], ['A', 'C', [[5, 30]], 'Hauptstraße'], ['B', 'C', [[-24, 14]], 'Zum Karussell'], ['B', 'E', [[-58, -20], [-34, -47]], 'Am Riesenrad vorbei'], ['C', 'E', [[-11, -22]], 'Zwischen den Buden'], ['C', 'D', [[25, -5]], 'Zu den Zelten'], ['E', 'D', [[30, -54], [54, -27]], 'Hinter der Manege'], ['D', 'A', [[56, 32], [30, 55]], 'Zurück zum Tor'], ['D', 'C', [[30, 22], [14, 20]], 'Losgasse']],
    land: (x, z) => 0.9 * H(x, z, 0.4, 0.2) + 0.5 + Math.max(0, Math.hypot(x, z) - 74) * 0.2,
    boden: ['erde', 0.5], strasse: ['pflaster', 0.78], himmel: { top: 0.09, low: 0.36, seed: 4, moon: [1024, 250, 110], turn: 1.6 }, licht: { sun: [0.45, 0.72, 0.35], shade: 0.54, fog: [0.32, 40, 135, 1] },
    bauten: [['riesenrad', -33, -26, 0.7, 1.35], ['riesenrad_rad', -33, -26, 0.7, 1.35, 14.04], ['karussell', -13, -4, 0, 1.3], ['karussell_dach', -13, -4, 0, 1.3], ['geisterbahn', -63, 24, 1.35, 1.35], ['zelt', 74, -22, -1.2, 2.2], ['pfahlkopf0', 12, 9, 0.4, 1.3], ['pfahlkopf1', 9.6, 12, 0.9, 1.35], ['pfahlkopf0', -9, 58, 3, 1.3], ['pfahlkopf1', 7, 62, 2.6, 1.3], ['leichenhaufen', 38, -16, 0.7, 1.3], ['fratzenbaum', -38, 4, 0.6, 1.35], ['fratzenbaum', 40, 36, -2.4, 1.2], ['zelt', 68, 14, -1.4, 1.5], ['zelt', 66, 50, -2.3, 1.5], ['zelt', 26, 38, 2.6, 1.4], ['bude', -22, 34, 0.8, 1.15], ['bude', -11, 24, 1.5, 1.15], ['bude', 15, 45, -1.4, 1.15], ['bude', -20, 47, 2.9, 1.15], ['bude', 44, 23.5, 0.4, 1.15], ['bude', 12, -22, -1.3, 1.15], ['bude', 4, -34, -1.9, 1.15], ['kutsche', 34, 45, 1.9, 1.2], ['kutsche', -62, 48, 0.8, 1.2], ['galgen', 17, -40, -0.5, 1.4], ['karussell', 22, -66, 0, 1.2], ['karussell_dach', 22, -66, 0, 1.2], ['haus1', -62, -44, 0.9, 1.5], ['haus3', 70, -48, -1, 1.5], ['geisterbahn', -8, -72, 0, 1.4], ['statue', -5, 15, 3.14, 1.1]],
    streu: [['ballon', 5, 1.4, 2, 1], ['fass', 5, 1, 1.2, 0.8], ['kiste', 6, 1, 1.3, 0.8], ['baum1', 5, 1.4, 2.1, 3.5], ['baum2', 5, 1.4, 2.1, 3.5], ['bank', 4, 1.2, 1.2, 1], ['puppe', 4, 1.3, 1.9, 0.5], ['pfahlkopf0', 2, 1.1, 1.4, 0.7], ['pfahlkopf1', 2, 1.1, 1.4, 0.7], ['augenblume', 6, 0.9, 1.5, 0.6], ['fratzenbaum', 1.5, 1, 1.4, 4], ['grasbueschel', 12, 1.2, 2, 0.5], ['wegweiser', 1, 1.2, 1.2, 1]], dichte: 400, gaeste: 44,
    leben: { koloss: 'direktor', at: [25, -30, 0, 1.3], platz: 12, kraehen: 14, ratten: 5, treiben: { n: 80, ton: 0.75, gross: 0.045, blatt: true, v: [0.6, -0.22, 0.3] }, ton: 'wind' },
  };
export default class extends Karte {
  constructor() {
    super(); Object.assign(this, ALT); this.id = 'probe'; this.name = 'Probekarte'; this.zu = false;
    this.knoten = { ...ALT.knoten, X: [-20, 7, -2] };
    this.wege = [...ALT.wege, { von: 'B', nach: 'X', punkte: [[-38, 5, 3]], name: 'Hochbrücke', frei: true }, { von: 'X', nach: 'D', punkte: [[8, 8, -14], [34, 5, -8]], name: 'Über alles hinweg', frei: true }, { von: 'E', nach: 'C', punkte: [[8, 2, -24]], name: 'Drehweg', frei: true, eigen: true }];
    this.arten = { x: { name: 'Sirene', text: 'Das Tor geht auf oder zu', hell: true, mal: (g, v, h, txt) => txt('S', 150, 0) } }; this.setze = { ...this.setze, x: [3, 12] }; this.fest = [['A-C', 1, 'e', 'knall']];
    this.ereignisse = { knall: { titel: 'Knallbonbon', lauf: async (b, i) => { await b.ansage('Knallbonbon', b.name(i)); b.geld(i, 4); } } };
  }
  land(x, z) { return ALT.land(x, z); }
  offen(w) { return w.id === 'A-C' && this.zu ? 'Tor geschlossen' : true; }
  async landen(b, i, f) { if (f.art !== 'x') return false; this.zu = !this.zu; await b.ansage('Sirene', this.zu ? 'Das Tor schließt' : 'Das Tor öffnet'); return true; }
  async runde(b, r) { if (r > 1) { this.dreh = !this.dreh; b.bahn.verlege('E-C', { nach: this.dreh ? 'D' : 'C', punkte: this.dreh ? [[30, 2, -36]] : [[8, 2, -24]] }); b.stelleAlle(); } }
  stand() { return { zu: this.zu, dreh: this.dreh }; }
}
