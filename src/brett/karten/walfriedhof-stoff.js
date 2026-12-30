// Gezeichnete Oberflächen des Walfriedhofs: Packeis, getretener Schnee, Decksplanken, Wirbelpflaster, Gletscherwand, Blankeis und Risse. Alle kacheln.
import { eigen } from '../../kern/texturen.js';
const S = 1024, TAU = Math.PI * 2, { sin, cos, max, min, hypot } = Math, G = t => { const v = max(0, min(1, t)) * 255 | 0; return `rgb(${v},${v},${v})`; }, wob = (r, a) => (r.f() - 0.5) * a;
/** Was über den Rand ragt, erscheint gegenüber wieder. fn malt um (0, 0), R ist der Halbmesser */
function rund(g, x, y, R, fn) { x = ((x % S) + S) % S; y = ((y % S) + S) % S; for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { if (x + dx < -R || x + dx > S + R || y + dy < -R || y + dy > S + R) continue; g.save(); g.translate(x + dx, y + dy); fn(g); g.restore(); } }
/** Weiche Fläche durch Punkte um die Mitte */
function weich(g, P, f) { const n = P.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; g.fillStyle = f; g.beginPath(); g.moveTo(...m(P[n - 1], P[0])); for (let i = 0; i < n; i++) g.quadraticCurveTo(...P[i], ...m(P[i], P[(i + 1) % n])); g.closePath(); g.fill(); }
const fleckP = (r, R, jag = 0.4, n = 13, sy = 1) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, q = R * (1 - jag / 2 + r.f() * jag); return [cos(a) * q, sin(a) * q * sy]; });
const fleck = (g, r, x, y, R, f, jag, sy, w = 0) => { const P = fleckP(r, R, jag, 13, sy); rund(g, x, y, R * 1.3, q => { q.rotate(w); weich(q, P, typeof f === 'number' ? G(f) : f); }); };
/** Schneewehe: Sichel mit scharfer Lee-Kante, windwärts läuft sie aus */
function wehe(g, r, x, y, l, b, hell, dunkel, w = 0) { rund(g, x, y, l * 1.2, q => { q.rotate(w); q.fillStyle = G(dunkel); q.beginPath(); q.moveTo(-l, 0); q.quadraticCurveTo(-l * 0.2, b * 1.5, l, b * 0.2); q.quadraticCurveTo(0, b * 0.9, -l, 0); q.fill(); const v = q.createLinearGradient(0, -b, 0, b); v.addColorStop(0, `rgba(${hell * 255 | 0},${hell * 255 | 0},${hell * 255 | 0},0)`); v.addColorStop(1, G(hell)); q.fillStyle = v; q.beginPath(); q.moveTo(-l, 0); q.quadraticCurveTo(-l * 0.1, -b * 1.5, l, b * 0.2); q.quadraticCurveTo(0, b * 0.95, -l, 0); q.fill(); }); }
/** Riss mit Ästen, zeichnet über den Rand hinweg */
function riss(g, r, x, y, a, l, w, f, ast = 2, eck = 1.2) { const n = max(3, l / 30 | 0), P = [[0, 0]]; let u = 0, v = 0; for (let i = 0; i < n; i++) { a += wob(r, eck); u += cos(a) * l / n; v += sin(a) * l / n; P.push([u, v]); } rund(g, x, y, l * 1.1, q => { q.strokeStyle = f; q.lineCap = q.lineJoin = 'round'; for (let i = 1; i < P.length; i++) { q.lineWidth = max(1.6, w * (1 - 0.75 * i / n)); q.beginPath(); q.moveTo(...P[i - 1]); q.lineTo(...P[i]); q.stroke(); } }); if (ast) for (let k = 0; k < 2; k++) { const i = 1 + r.f() * (n - 1) | 0; riss(g, r, x + P[i][0], y + P[i][1], a + (r.f() < 0.5 ? 1 : -1) * (0.6 + r.f() * 0.8), l * (0.32 + r.f() * 0.25), w * 0.65, f, ast - 1, eck); } }

// Gelände (7 m je Kachel): windgepresster Schnee über Packeisplatten, in den Lücken schimmert es dunkel
eigen('walfriedhof_boden', (g, r, o) => {
  const t = o.tone ?? 0.8; g.fillStyle = G(t); g.fillRect(0, 0, S, S); for (let i = 0; i < 16; i++) fleck(g, r, r.f() * S, r.f() * S, 90 + r.f() * 150, t + wob(r, 0.05), 0.6, 0.6, 0.3);
  for (let i = 0; i < 4; i++) { const x = r.f() * S, y = r.f() * S, a = r.f() * 6.3; riss(g, r, x, y, a, 220 + r.f() * 160, 4, G(t * 0.82), 2); }
  for (let i = 0; i < 26; i++) wehe(g, r, r.f() * S, r.f() * S, 60 + r.f() * 130, 12 + r.f() * 22, min(1, t + 0.12), t * 0.89, 0.3 + wob(r, 0.3)); for (let i = 0; i < 40; i++) fleck(g, r, r.f() * S, r.f() * S, 2 + r.f() * 5, r.f() < 0.4 ? t * 0.78 : min(1, t + 0.15), 0.6);
});
// Weg (3,6 m je Kachel): festgetretener, mit Asche und Tran geschwärzter Schnee, Stiefelspuren
eigen('walfriedhof_pfad', (g, r, o) => {
  const t = (o.tone ?? 0.9) * 0.56; g.fillStyle = G(t); g.fillRect(0, 0, S, S); for (let i = 0; i < 26; i++) fleck(g, r, r.f() * S, r.f() * S, 60 + r.f() * 100, t + wob(r, 0.07), 0.5);
  const sohle = (x, y, a, s) => rund(g, x, y, 90, q => { q.rotate(a); q.scale(s, 1); for (const [d, f] of [[4, t * 1.32], [0, t * 0.62]]) { q.fillStyle = G(f); q.beginPath(); q.ellipse(d * 0.6, -22 + d, 19, 33, 0, 0, 7); q.fill(); q.beginPath(); q.ellipse(d * 0.6, 36 + d, 15, 17, 0, 0, 7); q.fill(); } q.fillStyle = G(t * 0.86); for (let k = 0; k < 4; k++) q.fillRect(-13, -45 + k * 13, 26, 5); });
  for (let i = 0; i < 15; i++) { const x = r.f() * S, y = r.f() * S, a = r.f() * TAU; sohle(x, y, a, 1); sohle(x + cos(a) * 62 + sin(a) * 78, y + sin(a) * 62 - cos(a) * 78, a + wob(r, 0.3), -1); }
  for (let i = 0; i < 150; i++) fleck(g, r, r.f() * S, r.f() * S, 3 + r.f() ** 2 * 11, r.f() < 0.6 ? t * 0.45 : min(1, t * 1.6), 0.6); for (let i = 0; i < 9; i++) riss(g, r, r.f() * S, r.f() * S, r.f() * 6.3, 110, 4, G(t * 0.5), 1); for (let i = 0; i < 10; i++) wehe(g, r, r.f() * S, r.f() * S, 50 + r.f() * 60, 14, t * 1.5, t * 0.8, 0.5 + wob(r, 0.5));
});
// Planken (3,6 m je Kachel): graues Deck, geteerte Fugen, Nägel, Reif in den Maserungen
eigen('walfriedhof_planken', (g, r, o) => {
  const t = (o.tone ?? 0.8) * 0.72, n = 12, h = S / n; g.fillStyle = G(0.05); g.fillRect(0, 0, S, S);
  for (let i = 0; i < n; i++) { const m = 2, off = (i * 397) % 512; for (let j = 0; j < m; j++) { const w = S / m, x = j * w + off, u = t * (0.78 + r.f() * 0.4), y = i * h; for (const dx of [-S, 0]) { g.fillStyle = G(u); g.fillRect(x + dx + 3, y + 4, w - 6, h - 8); g.fillStyle = G(u * 1.18); g.fillRect(x + dx + 3, y + 4, w - 6, 4); } const K = Array.from({ length: 5 }, () => [r.f() * 60 - 30, r.f() * (h - 24) + 12, r.f() * 6]); for (const dx of [-S, 0]) { g.strokeStyle = G(u * 0.72); g.lineWidth = 2.6; for (const [a, b, c] of K) { g.beginPath(); g.moveTo(x + dx + 20, y + b); g.bezierCurveTo(x + dx + w * 0.3, y + b + c, x + dx + w * 0.6, y + b - c, x + dx + w - 30 + a * 0.4, y + b); g.stroke(); } g.fillStyle = G(0.09); for (const q of [18, w - 18]) for (const e of [0.3, 0.7]) { g.beginPath(); g.arc(x + dx + q, y + h * e, 5, 0, 7); g.fill(); } } } }
  for (let i = 0; i < 12; i++) fleck(g, r, r.f() * S, r.f() * S, 24 + r.f() * 46, `rgba(235,235,235,${0.25 + r.f() * 0.3})`, 0.7, 0.4); for (let i = 0; i < 5; i++) fleck(g, r, r.f() * S, r.f() * S, 30 + r.f() * 40, 'rgba(12,12,12,0.45)', 0.6, 0.7);
});
// Wirbelpflaster (3,6 m je Kachel): Bandscheiben und Wirbelkörper, dicht an dicht, dazwischen gefrorener Tran
eigen('walfriedhof_wirbel', (g, r, o) => {
  const t = (o.tone ?? 0.95) * 0.74, n = 5, h = S / n; g.fillStyle = G(0.12); g.fillRect(0, 0, S, S);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = (j + 0.5 + (i % 2) * 0.5) * h, y = (i + 0.5) * h, R = h * (0.46 + r.f() * 0.05), u = t * (0.82 + r.f() * 0.24), a = r.f() * 6.3, P = fleckP(r, R, 0.12, 9), I = fleckP(r, R * 0.72, 0.16, 10); rund(g, x, y, R * 1.7, q => { q.fillStyle = G(u * 0.8); q.save(); q.rotate(a); for (const s of [1, -1]) { q.beginPath(); q.ellipse(s * R * 0.98, 0, R * 0.34, R * 0.17, 0, 0, 7); q.fill(); } q.restore(); weich(q, P.map(p => [p[0] + 3, p[1] + 5]), G(0.06)); weich(q, P, G(u)); weich(q, I, G(u * 0.84)); q.strokeStyle = G(u * 0.6); q.lineWidth = 3; for (const k of [0.52, 0.34, 0.16]) { q.beginPath(); q.arc(0, 0, R * k, a, a + 5.2); q.stroke(); } q.fillStyle = G(u * 0.42); q.beginPath(); q.arc(0, 0, R * 0.07, 0, 7); q.fill(); }); }
  for (let i = 0; i < 10; i++) riss(g, r, r.f() * S, r.f() * S, r.f() * 6.3, 90, 4, G(t * 0.4), 1); for (let i = 0; i < 8; i++) fleck(g, r, r.f() * S, r.f() * S, 30 + r.f() * 40, `rgba(245,245,245,${0.3 + r.f() * 0.3})`, 0.7, 0.5);
});
// Gletscher (8 m je Kachel): gepresste Schichten mit Spalten und Lufteinschlüssen
eigen('walfriedhof_gletscher', (g, r, o) => {
  const t = o.tone ?? 0.72, n = 11; g.fillStyle = G(t); g.fillRect(0, 0, S, S); const L = Array.from({ length: 4 }, () => [r.int(1, 3), r.f() * TAU, 9 + r.f() * 14]), f = (x, k) => L.reduce((a, [q, p, h]) => a + sin(q * x / S * TAU + p + k * 0.5) * h, 0);
  for (let i = 0; i < n; i++) { const y = i * S / n, u = t * (0.72 + r.f() * 0.42), d = S / n * (0.5 + r.f() * 0.5); for (const dy of [-S, 0, S]) { g.fillStyle = G(u); g.beginPath(); g.moveTo(0, y + dy + f(0, 0)); for (let x = 0; x <= S; x += 32) g.lineTo(x, y + dy + f(x, 0)); for (let x = S; x >= 0; x -= 32) g.lineTo(x, y + dy + d + f(x, 0) * 0.8); g.fill(); g.strokeStyle = G(u * 0.66); g.lineWidth = 4; g.beginPath(); for (let x = 0; x <= S; x += 32) g[x ? 'lineTo' : 'moveTo'](x, y + dy + d + f(x, 0) * 0.8); g.stroke(); } }
  for (let i = 0; i < 9; i++) { const x = r.f() * S, y = r.f() * S; riss(g, r, x + 5, y, 1.57 + wob(r, 0.7), 340, 8, G(min(1, t * 1.25)), 0, 0.5); riss(g, r, x, y, 1.57 + wob(r, 0.7), 340, 9, G(t * 0.3), 2, 0.5); } for (let i = 0; i < 90; i++) { const x = r.f() * S, y = r.f() * S, R = 3 + r.f() * 8; rund(g, x, y, R, q => { q.strokeStyle = G(min(1, t * 1.3)); q.lineWidth = 2.4; q.beginPath(); q.arc(0, 0, R, 0, 7); q.stroke(); }); }
});
// Blankeis für den eigenen Shader (8 m je Kachel). R: Adern an der Oberfläche, G: Blasen und Sprünge tief unten, B: wo Schnee liegen bleibt
eigen('walfriedhof_eis', (g, r) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'lighter'; const F = (a, b, c) => `rgb(${a * 255 | 0},${b * 255 | 0},${c * 255 | 0})`;
  for (let i = 0; i < 13; i++) riss(g, r, r.f() * S, r.f() * S, r.f() * 6.3, 300 + r.f() * 260, 4.5, F(0.55, 0, 0), 2, 0.8); for (let i = 0; i < 40; i++) riss(g, r, r.f() * S, r.f() * S, r.f() * 6.3, 60, 2.4, F(0.3, 0, 0), 0);
  for (let i = 0; i < 9; i++) riss(g, r, r.f() * S, r.f() * S, r.f() * 6.3, 360, 12, F(0, 0.4, 0), 2, 0.9); for (let i = 0; i < 26; i++) { const x = r.f() * S, y = r.f() * S, m = 3 + r.f() * 7 | 0; for (let k = 0; k < m; k++) { const R = 4 + r.f() * 13, a = x + wob(r, 80), b = y + wob(r, 80); rund(g, a, b, R, q => { q.fillStyle = F(0, 0.42, 0); q.beginPath(); q.ellipse(0, 0, R, R * 0.7, 0.4, 0, 7); q.fill(); }); } }
  for (let i = 0; i < 90; i++) { const x = r.f() * S, y = r.f() * S, R = 50 + r.f() * 120; rund(g, x, y, R, q => { const f = q.createRadialGradient(0, 0, 0, 0, 0, R); f.addColorStop(0, 'rgba(0,0,255,0.34)'); f.addColorStop(1, 'rgba(0,0,255,0)'); q.fillStyle = f; q.fillRect(-R, -R, 2 * R, 2 * R); }); } g.globalCompositeOperation = 'source-over';
});
// Risse der Eiswege (7 m je Kachel). R: nach dem ersten Wagen, G: nach dem zweiten, B: kurz vor dem Bruch
eigen('walfriedhof_riss', (g, r) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) riss(g, r, 150 + i * 130 + wob(r, 80), S / 2 + wob(r, 200), i % 2 ? 0.5 : 3.6, 330 + r.f() * 160, 10, '#f00', 2, 1.1);
  for (let i = 0; i < 14; i++) riss(g, r, r.f() * S, S / 2 + wob(r, 420), r.f() * 6.3, 300 + r.f() * 120, 12, '#0f0', 2, 1.2); for (let i = 0; i < 4; i++) { const x = r.f() * S, y = S / 2 + wob(r, 260); for (let k = 0; k < 9; k++) riss(g, r, x, y, k / 9 * TAU + wob(r, 0.4), 130 + r.f() * 60, 8, '#0f0', 0, 0.5); for (const R of [40, 84]) { const P = fleckP(r, R, 0.2, 10); rund(g, x, y, R * 1.2, q => { q.strokeStyle = '#0f0'; q.lineWidth = 7; q.beginPath(); P.forEach((p, i) => q[i ? 'lineTo' : 'moveTo'](...p)); q.closePath(); q.stroke(); }); } }
  for (let i = 0; i < 30; i++) riss(g, r, r.f() * S, r.f() * S, r.f() * 6.3, 260, 15, '#00f', 2, 1.3); g.globalCompositeOperation = 'source-over';
});
void hypot;
