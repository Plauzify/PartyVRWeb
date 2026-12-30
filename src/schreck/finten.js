// Vorzeichen, auf die nichts folgt. Kommen auch ohne Schreck, damit man ihnen nie trauen kann.
import { rand } from './buehne.js';
import { klaue } from './helfer.js';
const seite = () => Math.random() < 0.5 ? -1 : 1;
export const FINTEN = [
  { name: 'Finte Atem', satz: 'Atem dicht hinter dir.', teile: [], async los(b) { b.mit = 4; const s = seite(); b.ton('s_atem', [0.18 * s, 0, 0.25], 0.6, { rate: 0.85 }); await b.warte(3.6); } },
  { name: 'Finte Knacken', satz: 'Es knackt neben dir, dann noch einmal näher.', teile: [], async los(b) { const s = seite(); b.ton('s_knack', [2.4 * s, -0.8, 0.8], 0.8); await b.warte(rand(1.2, 2.2)); b.ton('s_knack', [0.8 * s, -0.5, 0.6], 0.8, { rate: 0.8 }); await b.warte(1.5); } },
  { name: 'Finte Stille', satz: 'Alles wird still und dunkel, dein Herz schlägt. Dann ist es vorbei.', teile: [], async los(b) { b.stille(0, 1.5); b.dunkel(0.6, 3); b.herz(5, 1.1, 0.55); await b.warte(5.4); b.neben(() => b.dunkel(0, 1.4)); await b.stille(1, 1.4); } },
  { name: 'Finte Flüstern', satz: 'Jemand flüstert dir etwas ins Ohr.', teile: [], async los(b) { b.mit = 5; const s = seite(); b.ton(Math.random() < 0.5 ? 's_rufe' : 's_fluester', [0.16 * s, 0, 0.08], 0.65); await b.warte(3); } },
  { name: 'Finte Klopfen', satz: 'Drei Schläge gegen das Holz unter dir.', teile: [], async los(b) { b.ton('s_klopf', [0, -1.1, 0.3], 0.85); for (const t of [0.02, 0.48, 0.48]) { await b.warte(t); b.beben(0.6, 50); } await b.warte(1.2); } },
  { name: 'Finte Klaue', satz: 'Am Rand des Blicks ziehen sich Finger zurück.', teile: ['hand_alt'], async los(b) { b.mit = 3; b.licht({ sonne: [0.4, 0.5, 0.6], schatten: 0.3 }); const s = seite(), h = klaue(b, { links: s < 0, p: [s * 0.8, -0.12, -0.42], f: [-s, 0.15, -0.1], r: [0, 0.4, 1], greif: 0.3 }); b.ton('s_kratz', [s * 0.6, -0.1, -0.3], 0.3, { rate: 0.6 }); await b.fahr(h, [s * 0.53, -0.1, -0.42], 1.6); h.greif(0.6); await b.warte(0.4); b.ton('s_knack', h, 0.5); await b.fahr(h, [s * 1.1, -0.2, -0.1], 0.22); await b.warte(0.6); } },
  { name: 'Finte Tropfen', satz: 'Ein Tropfen Blut fällt dir vor die Augen.', teile: [], async los(b) { b.ton('s_tropf', [0.03, 0.4, -0.35], 0.7); b.blut([0.03, 0.4, -0.38], 6, { r: [0, -0.3, 0], streu: 0.1, kraft: 0.6 }); await b.warte(1.1); b.ton('s_tropf', [-0.04, 0.4, -0.35], 0.7, { rate: 0.9 }); b.blut([-0.04, 0.4, -0.38], 8, { r: [0, -0.3, 0], streu: 0.1, kraft: 0.6 }); await b.warte(2); } },
];
