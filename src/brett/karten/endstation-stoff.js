// Gezeichnete Oberflächen der Endstation: Schlacke, Schotter, Bogenpflaster, Hallenfliesen und Riffelblech. Alle kacheln.
import { eigen } from '../../kern/texturen.js';
const S = 1024, g8 = t => { const v = Math.max(0, Math.min(1, t)) * 255 | 0; return `rgb(${v},${v},${v})`; }, wob = (r, a) => (r.f() - 0.5) * a;
/** Eckiger Stein, der über den Rand hinaus kachelt: dunkler Rand, heller Rücken */
function stein(g, x, y, q, t, r, rand = 0.45) {
  const n = 5 + (r.f() * 3 | 0), a0 = r.f() * 6.28, P = Array.from({ length: n }, (_, i) => { const a = a0 + (i + wob(r, 0.5)) / n * 6.283, d = q * (0.78 + r.f() * 0.4); return [Math.cos(a) * d, Math.sin(a) * d]; });
  for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { if (x + dx < -q * 2 || x + dx > S + q * 2 || y + dy < -q * 2 || y + dy > S + q * 2) continue;
    const pfad = (k, ox, oy) => { g.beginPath(); P.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](x + dx + a * k + ox, y + dy + b * k + oy)); g.closePath(); }; pfad(1.16, 2, 3); g.fillStyle = g8(t * rand * 0.5); g.fill(); pfad(1, 0, 0); g.fillStyle = g8(t); g.fill();
    pfad(0.62, -q * 0.12, -q * 0.17); g.fillStyle = g8(t + 0.09); g.fill(); }
}
const fleck = (g, r, x, y, rad, t, jag = 0.5, n = 16) => { const P = Array.from({ length: n }, (_, i) => { const a = i / n * 6.283, q = rad * (1 - jag / 2 + r.f() * jag); return [Math.cos(a) * q, Math.sin(a) * q]; }); g.fillStyle = typeof t === 'string' ? t : g8(t);
  for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { if (x + dx < -rad * 1.3 || x + dx > S + rad * 1.3 || y + dy < -rad * 1.3 || y + dy > S + rad * 1.3) continue; g.beginPath();
  P.forEach(([a, b], i) => { const [c, d] = P[(i + 1) % n], [e, f] = P[(i + 2) % n]; if (!i) g.moveTo(x + dx + (a + c) / 2, y + dy + (b + d) / 2); g.quadraticCurveTo(x + dx + c, y + dy + d, x + dx + (c + e) / 2, y + dy + (d + f) / 2); }); g.fill(); } };
const riss = (g, r, x, y, a, n, l, w, t) => { g.lineCap = 'round'; g.strokeStyle = g8(t); for (let k = 0; k < n; k++) { const nx = x + Math.cos(a) * l, ny = y + Math.sin(a) * l; g.lineWidth = w * (1 - k / n * 0.7); g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); x = nx; y = ny; a += wob(r, 1.3); } };

// Gelände (7 m je Kachel): verbackene Schlacke mit Ölflecken, Kohlebröckchen und halb versunkenen Schwellen
eigen('endstation_schlacke', (g, r, o) => {
  const t = o.tone ?? 0.36; g.fillStyle = g8(t); g.fillRect(0, 0, S, S);
  for (let i = 0; i < 34; i++) fleck(g, r, r.f() * S, r.f() * S, 60 + r.f() * 120, t + wob(r, 0.07), 0.6);
  for (let i = 0; i < 5; i++) { const x = r.f() * S, y = r.f() * S, q = 34 + r.f() * 46; fleck(g, r, x, y, q, t * 0.5, 0.35); fleck(g, r, x - q * 0.1, y - q * 0.1, q * 0.72, t * 0.34, 0.3); g.strokeStyle = g8(t + 0.2); g.lineWidth = 3; g.beginPath(); g.arc(x, y, q * 0.45, 3.6, 4.9); g.stroke(); }
  for (let i = 0; i < 3; i++) { const x = 200 + r.f() * 620, y = 160 + r.f() * 700, a = r.f() * 3; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = g8(0.06); g.fillRect(-104, -17, 208, 36); g.fillStyle = g8(t * 0.72); g.fillRect(-100, -15, 200, 29); g.strokeStyle = g8(t * 0.42);
    g.lineWidth = 2.4; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(-92, -9 + k * 6.4); g.lineTo(90, -9 + k * 6.4 + wob(r, 5)); g.stroke(); } g.fillStyle = g8(0.05); for (const e of [-62, 62]) { g.beginPath(); g.arc(e, 0, 5, 0, 7); g.fill(); } g.restore(); fleck(g, r, x + Math.cos(a) * 100, y + Math.sin(a) * 100, 30, t, 0.6); }
  for (let i = 0; i < 420; i++) stein(g, r.f() * S, r.f() * S, 2.5 + r.f() ** 3 * 13, r.f() < 0.45 ? t * 0.42 : t + 0.05 + r.f() * 0.17, r);
  for (let i = 0; i < 12; i++) riss(g, r, r.f() * S, r.f() * S, r.f() * 6.3, 5, 30, 3, t * 0.45);
});
// Gleisbett (2,4 m je Kachel): dicht gepackter Bruchstein
eigen('endstation_schotter', (g, r, o) => { const t = o.tone ?? 0.46; g.fillStyle = g8(t * 0.24); g.fillRect(0, 0, S, S); const n = 19, w = S / n;
  for (let q = 0; q < 2; q++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) stein(g, (j + 0.5 + (i % 2) * 0.5 + wob(r, 0.7)) * w, (i + 0.5 + wob(r, 0.7)) * w, w * (0.42 + r.f() * 0.24), t + wob(r, 0.26), r); });
// Straße (3,6 m je Kachel): kleine Steine in Segmentbögen, wie sie vor Bahnhöfen liegen
eigen('endstation_bogen', (g, r, o) => {
  const t = o.tone ?? 0.7; g.fillStyle = g8(t * 0.24); g.fillRect(0, 0, S, S); const B = S / 2, H = S / 16; // zwei Bögen nebeneinander, sechzehn Reihen
  for (let b = 0; b < 2; b++) for (let k = 0; k < 16; k++) { const m = 9; for (let i = 0; i < m; i++) { const u0 = i / m, u1 = (i + 1) / m, y = u => (k + 0.5) * H - Math.sin(u * Math.PI) * B * 0.3, x = u => (b + u) * B, tt = t + wob(r, 0.2) - (r.f() < 0.05 ? 0.3 : 0), e = 4.5, h = H / 2 - 3.5,
    xa = x(u0) + e, xb = x(u1) - e, ya = y(u0), yb = y(u1), w = () => wob(r, 5); const P = [[xa + w(), ya - h + w()], [xb + w(), yb - h + w()], [xb + w(), yb + h + w()], [xa + w(), ya + h + w()]];
    for (const dy of [0, S]) { if (Math.min(ya, yb) + dy < -H || Math.max(ya, yb) + dy > S + H) continue; g.fillStyle = g8(tt); g.beginPath(); P.forEach(([a, c], q) => g[q ? 'lineTo' : 'moveTo'](a, c + dy)); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = g8(tt); g.stroke();
    g.fill(); g.strokeStyle = g8(Math.min(1, tt + 0.13)); g.lineWidth = 4; g.beginPath(); g.moveTo(P[0][0] + 6, P[0][1] + dy + 3); g.lineTo(P[1][0] - 10, P[1][1] + dy + 3); g.stroke(); } } }
  for (let i = 0; i < 9; i++) { const x = r.f() * S, y = r.f() * S; fleck(g, r, x, y, 20 + r.f() * 34, 'rgba(20,20,20,0.35)', 0.6); }
});
// Hallenboden: Sternfliesen, gesprungen und ausgetreten
eigen('endstation_fliesen', (g, r, o) => {
  const n = 6, h = S / n, a = o.a ?? 0.82, b = o.b ?? 0.16; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = j * h, y = i * h, t = a + wob(r, 0.07), m = h / 2; g.fillStyle = g8(t); g.fillRect(x, y, h, h); g.save(); g.translate(x + m, y + m); g.fillStyle = g8(b + wob(r, 0.04));
    for (let k = 0; k < 4; k++) { g.save(); g.rotate(k * Math.PI / 2); g.beginPath(); g.moveTo(-m, -m); g.lineTo(-m * 0.36, -m); g.lineTo(-m, -m * 0.36); g.closePath(); g.fill(); g.beginPath(); g.moveTo(0, -m * 0.86); g.lineTo(m * 0.2, -m * 0.2); g.lineTo(0, 0); g.lineTo(-m * 0.2, -m * 0.2);
    g.closePath(); g.fill(); g.restore(); } g.rotate(Math.PI / 4); g.fillStyle = g8(0.5 + wob(r, 0.06)); for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, -m * 0.62); g.lineTo(m * 0.11, -m * 0.16); g.lineTo(-m * 0.11, -m * 0.16); g.closePath(); g.fill(); } g.restore();
    if (r.f() < 0.22) riss(g, r, x + r.f() * h, y + 4, 1.2 + r.f() * 0.8, 4, h * 0.27, 4, 0.06); if (r.f() < 0.06) { fleck(g, r, x + m, y + m, h * 0.34, 0.34, 0.5); fleck(g, r, x + m, y + m, h * 0.26, 0.26, 0.5); } }
  g.fillStyle = g8(0.06); for (let i = 0; i <= n; i++) { g.fillRect(0, i * h - 2.5, S, 5); g.fillRect(i * h - 2.5, 0, 5, S); }
});
// Stege und Brücken: Riffelblech mit Nietreihen
eigen('endstation_riffel', (g, r, o) => {
  const t = o.tone ?? 0.5; g.fillStyle = g8(t); g.fillRect(0, 0, S, S); for (let i = 0; i < 14; i++) fleck(g, r, r.f() * S, r.f() * S, 60 + r.f() * 90, t + wob(r, 0.07), 0.6); const n = 16, h = S / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = (j + 0.5) * h, y = (i + 0.5) * h, a = ((i + j) % 2 ? 1 : -1) * Math.PI / 4; if (r.f() < 0.03) continue; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = g8(t * 0.4); g.beginPath();
    g.ellipse(2, 3, h * 0.36, h * 0.1, 0, 0, 7); g.fill(); g.fillStyle = g8(t + 0.2); g.beginPath(); g.ellipse(0, 0, h * 0.34, h * 0.075, 0, 0, 7); g.fill(); g.restore(); }
  g.fillStyle = g8(0.07); g.fillRect(0, 0, S, 7); g.fillRect(0, S - 5, S, 5); g.fillRect(S / 2 - 3, 0, 6, S);
    for (let i = 0; i < 16; i++) for (const [x, y] of [[(i + 0.5) * S / 16, 24], [(i + 0.5) * S / 16, S - 24], [S / 2 - 22, (i + 0.5) * S / 16], [S / 2 + 22, (i + 0.5) * S / 16]]) { g.fillStyle = g8(0.1); g.beginPath(); g.arc(x + 2, y + 3, 9, 0, 7); g.fill(); g.fillStyle = g8(t + 0.24); g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); }
  for (let i = 0; i < 6; i++) fleck(g, r, r.f() * S, r.f() * S, 24 + r.f() * 40, t * 0.5, 0.8);
});
// Mauerwerk aus groben Quadern, für Halle und Viadukt
eigen('endstation_quader', (g, r, o) => { const t = o.tone ?? 0.5; g.fillStyle = g8(t * 0.22); g.fillRect(0, 0, S, S); const n = 8, h = S / n;
  for (let i = 0; i < n; i++) { const m = 4, w = S / m; for (let j = 0; j < m; j++) { const x = j * w + (i % 2) * w / 2, tt = t + wob(r, 0.16);
  for (const dx of [0, -S]) { g.fillStyle = g8(tt); g.beginPath(); g.roundRect(x + dx + 5, i * h + 5, w - 10, h - 10, 12); g.fill(); g.fillStyle = g8(tt + 0.08); g.fillRect(x + dx + 18, i * h + 12, w - 44, 6); g.fillStyle = g8(tt * 0.7); g.fillRect(x + dx + 18, i * h + h - 18, w - 36, 6);
  } if (r.f() < 0.4) riss(g, r, x + w * r.f(), i * h + 12, 1.5, 3, h * 0.25, 4, 0.08); } } for (let i = 0; i < 8; i++) fleck(g, r, r.f() * S, r.f() * S, 26 + r.f() * 60, `rgba(16,16,16,0.3)`, 0.7); });
