// Gezeichnete, kachelbare Oberflächen: Dielen, Pflaster, Fliesen, Ziegel, Erde, Gras, Tapete, Blech, Zeltstoff, Beton,
// dazu Fleisch, Knochenwand, Holzschnitt, Sumpf, Eis, Lava, Teppich, Papier, Schiefer und Mosaik.
// Mit Mipmaps, damit in der Ferne nichts flimmert. Kein Strich ist dünner als zwei Bildpunkte, dichte Muster bleiben im Ton nah beieinander.
import * as THREE from 'three';
import { Rng } from './welt.js';
const S = 1024, TAU = Math.PI * 2, { sin, cos, min, max, abs, PI, hypot, floor } = Math, cache = new Map(), g8 = t => { const v = max(0, min(255, t * 255 | 0)); return `rgb(${v},${v},${v})`; };
const wob = (r, a) => (r.f() - 0.5) * a, hell = (t, d) => min(1, t + d);
// --- Werkzeug: alles, was über den Rand ragt, erscheint auf der anderen Seite wieder ---
/** Zeichnet fn an jeder Stelle, an der ein Kreis (x, y, R) die Kachel berührt */
function rund(g, x, y, R, fn) { x = ((x % S) + S) % S; y = ((y % S) + S) % S; for (const dx of [-S, 0, S]) { if (x + dx < -R || x + dx > S + R) continue; for (const dy of [-S, 0, S]) { if (y + dy < -R || y + dy > S + R) continue; g.save(); g.translate(x + dx, y + dy); fn(g); g.restore(); } } }
/** Fläche aus Punkten um (x, y), Ecken weich oder scharf */
function form(g, P, tone, weich = true) { const n = P.length; g.fillStyle = typeof tone === 'number' ? g8(tone) : tone; g.beginPath(); if (weich) { g.moveTo((P[0][0] + P[n - 1][0]) / 2, (P[0][1] + P[n - 1][1]) / 2);
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } } else P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); }
const zacke = (r, n, R, jag, sy = 1) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, q = R * (1 - jag / 2 + r.f() * jag); return [cos(a) * q, sin(a) * q * sy]; });
/** Fleck, der über den Rand hinaus kachelt */
function blob(g, r, x, y, rad, tone, n = 14, jag = 0.35, sy = 1) { const P = zacke(r, n, rad, jag, sy); rund(g, x, y, rad * 1.3, q => form(q, P, tone)); }
/** Weicher Hof, dunkel oder hell */
function hof(g, x, y, R, tone, a, sy = 1) { const v = max(0, min(255, tone * 255 | 0)); rund(g, x, y, R, q => { q.scale(1, sy); const f = q.createRadialGradient(0, 0, 0, 0, 0, R); f.addColorStop(0, `rgba(${v},${v},${v},${a})`); f.addColorStop(0.55, `rgba(${v},${v},${v},${a * 0.55})`); f.addColorStop(1, `rgba(${v},${v},${v},0)`); q.fillStyle = f; q.beginPath(); q.arc(0, 0, R, 0, 7);
  q.fill(); }); }
/** Strich mit zulaufenden Enden durch die Punkte P (in Kachelkoordinaten), spitz: 0 stumpf, 1 beide Enden, 2 nur das hintere */
function strich(g, P, w, tone, spitz = 1) {
  const n = P.length, L = [], R = []; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < n; i++) { const a = P[max(0, i - 1)], b = P[min(n - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, t = i / (n - 1), k = max(1, w * (spitz === 1 ? 0.25 + 0.75 * sin(PI * min(1, max(0, t * 0.92 + 0.04))) : spitz === 2 ? 1 - 0.8 * t : 1)) / 2, u = -(b[1] - a[1]) / l * k,
    v = (b[0] - a[0]) / l * k; L.push([P[i][0] + u, P[i][1] + v]); R.push([P[i][0] - u, P[i][1] - v]); x0 = min(x0, P[i][0]); x1 = max(x1, P[i][0]); y0 = min(y0, P[i][1]); y1 = max(y1, P[i][1]); }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rad = hypot(x1 - x0, y1 - y0) / 2 + w, Q = L.concat(R.reverse()).map(p => [p[0] - cx, p[1] - cy]); rund(g, cx, cy, rad, q => form(q, Q, tone, false));
}
function line(g, r, x0, y0, x1, y1, w, tone, bend = 6) { const n = max(3, hypot(x1 - x0, y1 - y0) / 45 | 0), P = []; for (let i = 0; i <= n; i++) { const t = i / n, m = i && i < n ? bend : 0; P.push([x0 + (x1 - x0) * t + wob(r, m), y0 + (y1 - y0) * t + wob(r, m)]); } strich(g, P, max(2.2, w), tone); }
/** Riss: läuft los, knickt, verzweigt sich. Dahinter eine helle Kante, das gibt ihm Tiefe */
function riss(g, r, x, y, a, l, w, tone, kante, ast = 2) { const n = max(3, l / 26 | 0), P = [[x, y]]; for (let i = 0; i < n; i++) { a += wob(r, 1.15); x += cos(a) * l / n; y += sin(a) * l / n; P.push([x, y]); } if (kante !== undefined) strich(g, P.map(p => [p[0] + 1.8, p[1] + 2.2]), w + 1.2, kante, 2); strich(g, P, w, tone, 2);
  if (ast) for (let k = 0; k < 2; k++) { const i = 1 + r.f() * (n - 1) | 0; riss(g, r, P[i][0], P[i][1], a + (r.f() < 0.5 ? 1 : -1) * (0.6 + r.f() * 0.7), l * (0.3 + r.f() * 0.25), max(2, w * 0.7), tone, kante, ast - 1); } }
/** Periodisches Wellenrauschen: gleiche Werte an gegenüberliegenden Rändern */
function wellen(r, n = 6, k = 3) { const L = Array.from({ length: n }, () => [r.int(-k, k), r.int(-k, k), r.f() * TAU, 0.5 + r.f()]), s = L.reduce((a, l) => a + l[3], 0); return (x, y) => { let v = 0; for (const [a, b, p, q] of L) v += q * sin((a * x + b * y) / S * TAU + p); return v / s * 1.8; }; }
/** Unregelmäßige Zellen (n × n je Kachel), nahtlos: [{ x, y, P }] mit Eckpunkten um den Mittelpunkt */
function zellen(r, n, jit = 0.8) {
  const h = S / n, C = Array.from({ length: n * n }, (_, i) => [((i % n) + 0.5 + wob(r, jit)) * h, ((i / n | 0) + 0.5 + wob(r, jit)) * h]), at = (i, j) => { const a = ((i % n) + n) % n, b = ((j % n) + n) % n, c = C[b * n + a]; return [c[0] + (i - a) * h, c[1] + (j - b) * h]; };
  return C.map(([x, y], k) => { let P = [[-h * 2, -h * 2], [h * 2, -h * 2], [h * 2, h * 2], [-h * 2, h * 2]]; const i0 = k % n, j0 = k / n | 0; for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { if (!di && !dj) continue; const [ox, oy] = at(i0 + di, j0 + dj), nx = ox - x, ny = oy - y, d = (nx * nx + ny * ny) / 2, Q = [];
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], da = a[0] * nx + a[1] * ny - d, db = b[0] * nx + b[1] * ny - d; if (da <= 0) Q.push(a); if (da * db < 0) { const t = da / (da - db); Q.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } P = Q; } return { x, y, P, h }; });
}
const klein = (P, d) => P.map(([x, y]) => { const l = hypot(x, y) || 1; return [x * max(0.1, 1 - d / l), y * max(0.1, 1 - d / l)]; });
/** Schädel von vorn, Höhe 2R. t Ton, d Ton der Höhlen */
function schaedel(g, r, R, t, d, o = {}) {
  form(g, [[-0.62, -0.72], [0, -1.02], [0.62, -0.72], [0.8, -0.2], [0.7, 0.22], [0.44, 0.42], [0.4, 0.86], [0, 0.98], [-0.4, 0.86], [-0.44, 0.42], [-0.7, 0.22], [-0.8, -0.2]].map(([x, y]) => [x * R, y * R]), t); g.fillStyle = g8(hell(t, 0.1)); g.beginPath(); g.ellipse(-0.18 * R, -0.62 * R, 0.34 * R, 0.17 * R, -0.35, 0, 7); g.fill();
  for (const s of [1, -1]) { form(g, [[0.12, -0.12], [0.34, -0.26], [0.6, -0.1], [0.56, 0.16], [0.32, 0.24], [0.14, 0.1]].map(([x, y]) => [x * R * s, y * R]), d); form(g, [[0.52, 0.3], [0.68, 0.26], [0.5, 0.52]].map(([x, y]) => [x * R * s, y * R]), t * 0.62); } form(g, [[0, 0.16], [0.13, 0.4], [0.03, 0.36], [-0.03, 0.36], [-0.13, 0.4]].map(([x, y]) => [x * R, y * R]), d, false);
  const z = max(2.2, R * 0.045); g.fillStyle = g8(d); g.fillRect(-0.32 * R, 0.655 * R, 0.64 * R, z); for (let i = -2; i <= 2; i++) g.fillRect(i * 0.125 * R - z / 2, 0.54 * R, z, 0.27 * R); if (o.riss) { const P = [[0.1, -0.98], [0.2, -0.78], [0.12, -0.6], [0.26, -0.42]].map(([x, y]) => [x * R, y * R]); g.strokeStyle = g8(d); g.lineWidth = max(2.2, R * 0.05); g.beginPath();
    P.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); }
}
const DRAW = {};
Object.assign(DRAW, {
  dielen(g, r, o) {
    const n = o.n ?? 8, h = S / n, T = o.tone ?? 0.62, F = h / 128; g.fillStyle = g8(T); g.fillRect(0, 0, S, S);
    for (let i = 0; i < n; i++) { const c0 = r.f() * S, w0 = S * (0.38 + r.f() * 0.24), y0 = i * h; for (const [cx, w] of [[c0, w0], [c0 + w0, S - w0]]) {
      const t = T + wob(r, 0.12), dark = t * 0.74, K = r.f() < 0.75 ? [[w * (0.2 + r.f() * 0.6), h * (0.32 + r.f() * 0.36), (13 + r.f() * 9) * F, r.f() < 0.35]] : []; if (r.f() < 0.35) K.push([w * (0.15 + r.f() * 0.7), h * (0.3 + r.f() * 0.4), 8 * F, false]);
      for (const dx of [0, -S]) { g.fillStyle = g8(t); g.fillRect(cx + dx, y0, w, h); } hof(g, cx + w * r.f(), y0 + h / 2, h * 0.7, hell(t, 0.12), 0.35, 0.5); hof(g, cx + w * r.f(), y0 + h / 2, h * 0.8, t * 0.6, 0.35, 0.5);
      // Maserung weicht den Astlöchern aus
      const m = 9; for (let k = 0; k < m; k++) { const b = (k + 0.7) / (m + 0.4) * h, p1 = r.f() * 6, amp = h * 0.02; let a = 14, seg = []; const Y = x => { let y = b + amp * sin(x / S * 9 + p1) + amp * 0.6 * sin(x / S * 23 + p1 * 2);
        for (const [kx, ky, kr] of K) { const d = b - ky, e = Math.exp(-((x - kx) ** 2) / (kr * kr * 9)); y += (d >= 0 ? 1 : -1) * e * max(0, kr * 1.75 - abs(d) * 0.45); } return min(h - 6, max(6, y)); };
        while (a < w - 14) { const e = min(w - 14, a + 90 + r.f() * 300); seg = []; for (let x = a; x <= e; x += 18) seg.push([cx + x, y0 + Y(x)]); if (seg.length > 2) strich(g, seg, (2.2 + r.f() * 1.9) * max(0.8, F), r.f() < 0.16 ? hell(t, 0.07) : dark + wob(r, 0.06)); a = e + 10 + r.f() * 60; } }
      for (const [kx, ky, kr, loch] of K) rund(g, cx + kx, y0 + ky, kr * 2.4, q => { q.scale(1, 0.66); for (const [R, u] of [[1.75, dark], [1.5, t * 0.92], [1.22, dark * 0.86], [0.98, t * 0.8], [0.74, t * 0.42]]) form(q, zacke(r, 11, kr * R, 0.13), u); form(q, zacke(r, 9, kr * (loch ? 0.72 : 0.42), 0.2), 0.05);
        if (loch && r.f() < 0.5) { q.fillStyle = g8(0.75); q.beginPath(); q.ellipse(kr * 0.12, 0, kr * 0.17, kr * 0.24, 0, 0, 7); q.fill(); q.fillStyle = g8(0.05); q.beginPath(); q.arc(kr * 0.15, 0, kr * 0.09, 0, 7); q.fill(); } });
      if (r.f() < 0.6) { const s = r.f() < 0.5, l = 60 + r.f() * 130, yy = y0 + h * (0.25 + r.f() * 0.5); strich(g, [0, 0.35, 0.7, 1].map((q, k) => [s ? cx + 4 + l * q : cx + w - 4 - l * q, yy + (k ? wob(r, 9) : 0)]), 6.5 * F + 1, 0.07, 2); } // gerissenes Brettende
      for (const e of [17 * F + 5, w - 17 * F - 5]) for (const q of [0.24, 0.76]) { const X = cx + e + wob(r, 4), Y = y0 + h * q + wob(r, 5); if (r.f() < 0.4) strich(g, [[X, Y], [X + 1, Y + 14 * F], [X - 1, Y + (24 + r.f() * 22) * F]], 6 * F, t * 0.6, 2);
        rund(g, X, Y, 12, z => { z.fillStyle = g8(t * 0.5); z.beginPath(); z.arc(0.6, 1, 6.2 * F + 1, 0, 7); z.fill(); z.fillStyle = g8(0.1); z.beginPath(); z.arc(0, 0, 4.6 * F + 1, 0, 7); z.fill(); z.fillStyle = g8(hell(t, 0.1)); z.beginPath(); z.arc(-1.2, -1.4, 1.5 * F + 0.5, 0, 7); z.fill(); }); }
      for (const dx of [0, -S]) { g.fillStyle = g8(hell(t, 0.1)); g.fillRect(cx + dx + 6, y0 + 3, w - 12, 3); g.fillStyle = g8(t * 0.66); g.fillRect(cx + dx + 4, y0 + h - 7, w - 8, 4); g.fillStyle = g8(0.05); g.fillRect(cx + dx - 2.5, y0, 5, h); } } }
    // Krallenspur, Tropfen, Schuhabdrücke, ausgesplitterte Kanten
    { const x = r.f() * S, y = r.f() * S, a = 0.9 + wob(r, 0.8); for (let k = 0; k < 4; k++) { const L = 120 + r.f() * 70, X = x + k * 17, Y = y + abs(k - 1.4) * 10, P = [0, 0.33, 0.66, 1].map(q => [X + cos(a) * L * q + wob(r, 5), Y + sin(a) * L * q]); strich(g, P.map(p => [p[0] + 2, p[1] + 2]), 6, hell(T, 0.13)); strich(g, P, 5, T * 0.3); } }
    { const x = r.f() * S, y = r.f() * S, a = r.f() * TAU; for (let k = 0; k < 3; k++) { const s = k % 2 ? 1 : -1, X = x + cos(a) * k * 175 - sin(a) * 34 * s, Y = y + sin(a) * k * 175 + cos(a) * 34 * s;
      rund(g, X, Y, 90, q => { q.globalAlpha = 0.34 - k * 0.07; q.rotate(a); form(q, [[-58, 0], [-50, -17], [-26, -15], [-20, 0], [-26, 15], [-50, 17]], T * 0.42); form(q, [[-12, -16], [22, -25], [56, -16], [64, 2], [52, 18], [20, 22], [-12, 14]], T * 0.42); q.globalAlpha = 0.5; q.fillStyle = g8(T); for (let z = 0; z < 4; z++) q.fillRect(2 + z * 13, -22, 4, 44); }); } }
    for (let i = 0; i < n; i++) { g.fillStyle = g8(0.05); g.fillRect(0, i * h - 2.8, S, 5.6); if (!i) g.fillRect(0, S - 2.8, S, 3); if (r.f() < 0.8) { const x = r.f() * S, l = 24 + r.f() * 50; rund(g, x, i * h, 80, q => form(q, [[-l, -2], [-l * 0.3, -7 - r.f() * 9], [l * 0.4, -5 - r.f() * 5], [l, -2], [l * 0.2, 3], [-l * 0.4, 3]], 0.05, false)); } }
  },
  pflaster(g, r, o) {
    const F = o.fuge ?? 0.17, T = o.tone ?? 0.52, n = 12, h = S / n, m = 9, w = S / m; g.fillStyle = g8(F); g.fillRect(0, 0, S, S); for (let i = 0; i < 150; i++) blob(g, r, r.f() * S, r.f() * S, 5 + r.f() * 9, F * (0.6 + r.f() * 0.9), 8); const kopf = r.int(0, n * m - 1);
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const t = T + 0.03 + wob(r, 0.17), x = (j + 0.5 + (i % 2) / 2) * w + wob(r, 6), y = (i + 0.5) * h + wob(r, 5), a = w / 2 - 1 - r.f() * 3, b = h / 2 - 1 - r.f() * 2.5, E = [];
      for (let k = 0; k < 12; k++) { const u = k / 12 * TAU, q = 1 / max(abs(cos(u)) ** 1.0, abs(sin(u))) ** 0.86; E.push([cos(u) * a * q * (0.97 + wob(r, 0.1)), sin(u) * b * q * (0.97 + wob(r, 0.12))]); } const M = r.f(), V = r.f();
      rund(g, x, y, w * 0.75, q => { form(q, E.map(p => [p[0] + 2, p[1] + 4]), F * 0.42); form(q, E, t * 0.62); form(q, E.map(p => [p[0] * 0.94 - 1.5, p[1] * 0.9 - 3]), t); form(q, E.map(p => [p[0] * 0.72 - 5, p[1] * 0.62 - 7]), hell(t, 0.055)); }); if (i * m + j === kopf) rund(g, x, y, 60, q => { q.rotate(M - 0.5); schaedel(q, r, h * 0.43, hell(t, 0.12), F * 0.5); });
      else { for (let k = 0; k < 3; k++) blob(g, r, x + wob(r, a * 1.3), y + wob(r, b * 1.2), 2.6 + r.f() * 3.4, t * 0.66, 7); if (V < 0.24) riss(g, r, x - a * 0.7, y + wob(r, b), wob(r, 1), a * 1.4, 4, t * 0.32, hell(t, 0.1), 1); else if (V < 0.34) blob(g, r, x + (M < 0.5 ? -1 : 1) * a * 0.8, y + b * 0.7, 13, F * 0.8, 7, 0.6);
        else if (V < 0.42) strich(g, [[x - a * 0.5, y - b * 0.3], [x, y - b * 0.1], [x + a * 0.5, y - b * 0.35]], 4, hell(t, 0.13)); } }
    for (let i = 0; i < 16; i++) { const j = r.int(0, n - 1), x = r.f() * S, y = j * h; for (let k = 0; k < 9; k++) blob(g, r, x + wob(r, 90), y + wob(r, 14), 4 + r.f() * 7, (k % 3 ? F * 1.7 : T * 0.62) + wob(r, 0.04), 8, 0.6); } hof(g, r.f() * S, r.f() * S, 210, T * 0.4, 0.38, 0.7); hof(g, r.f() * S, r.f() * S, 170, T * 0.4, 0.3, 0.8);
  },
  fliesen(g, r, o) {
    const n = o.n ?? 8, h = S / n, F = h / 128, A = o.a ?? 0.84, B = o.b ?? 0.22; g.fillStyle = g8(0.06); g.fillRect(0, 0, S, S); const fehlt = r.int(0, n * n - 1);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const s = (i + j) % 2, t = (s ? B : A) + wob(r, 0.045), x = j * h, y = i * h, k = 3, W = h - 2 * k, D = t > 0.5 ? t * 0.8 : hell(t, 0.07); g.fillStyle = g8(t > 0.45 ? t * 0.7 : t * 0.5); g.fillRect(x + k, y + k, W, W); g.fillStyle = g8(hell(t, 0.1)); g.fillRect(x + k, y + k, W - 3, W - 3); g.fillStyle = g8(t);
      g.fillRect(x + k + 3.5, y + k + 3.5, W - 7.5, W - 7.5);
      g.save(); g.beginPath(); g.rect(x + k + 3, y + k + 3, W - 7, W - 7); g.clip(); // Marmoradern bleiben in ihrer Fliese
      for (let q = 0; q < 2; q++) { let px = x + r.f() * h, py = y - 5, a = 1.57 + wob(r, 1.3); const P = [[px, py]]; for (let e = 0; e < 7; e++) { a += wob(r, 0.8); px += cos(a) * h * 0.2; py += sin(a) * h * 0.2; P.push([px, py]); } strich(g, P, (q ? 3 : 6) * F + 1, t + (D - t) * (q ? 1 : 0.55), 0);
        if (!q) strich(g, P.slice(2, 5).map((p, e) => [p[0] + e * 11 * F, p[1] + e * 3]), 3, D); }
      const v = r.f(); if (i * n + j === fehlt) { g.fillStyle = g8(0.07); g.fillRect(x, y, h, h); for (let q = 0; q < 6; q++) strich(g, [[x + 10, y + (q + 0.5) * h / 6], [x + h / 2, y + (q + 0.7) * h / 6 + wob(r, 8)], [x + h - 10, y + (q + 0.4) * h / 6]], 5 * F, 0.15);
        form(g, [[x + h, y + h], [x + h * 0.42, y + h], [x + h * 0.58, y + h * 0.72], [x + h * 0.78, y + h * 0.66], [x + h, y + h * 0.4]], t, false); }
      else if (v < 0.1) { const c = [[0, 0], [1, 0], [0, 1], [1, 1]][r.int(0, 3)], u = c[0] ? -1 : 1, z = c[1] ? -1 : 1, X = x + c[0] * h, Y = y + c[1] * h, q = h * (0.2 + r.f() * 0.2); form(g, [[X - u * 9, Y - z * 9], [X + u * q * 1.12, Y - z * 9], [X + u * q * 0.7, Y + z * q * 0.4], [X + u * q * 0.36, Y + z * q * 0.62], [X - u * 9, Y + z * q * 1.12]], hell(t, 0.1), false);
        form(g, [[X - u * 9, Y - z * 9], [X + u * q, Y - z * 9], [X + u * q * 0.6, Y + z * q * 0.35], [X + u * q * 0.3, Y + z * q * 0.55], [X - u * 9, Y + z * q]], 0.08, false); }
      else if (v < 0.21) { const X = x + h * (0.2 + r.f() * 0.6), c = t > 0.4 ? 0.12 : 0.03; riss(g, r, X, y, 1.57 + wob(r, 0.9), h * 1.1, 4.5 * F + 1, c, hell(t, 0.1), 2); if (v < 0.15) riss(g, r, X + 5, y + h * 0.4, wob(r, 0.7) + (r.f() < 0.5 ? 0 : 3.14), h * 0.7, 4, c, hell(t, 0.1), 1); }
      g.restore(); if (v > 0.93) blob(g, r, x + h * r.f(), y + h * r.f(), h * 0.16, t > 0.5 ? t * 0.78 : hell(t, 0.05), 13, 0.7); }
    // Verschmierter Handabdruck und Kreuzungen mit Schmutz
    { const x = r.f() * S, y = r.f() * S, a = wob(r, 2), c = (A + B) / 2 * 0.45; rund(g, x, y, 130 * F, q => { q.globalAlpha = 0.5; q.rotate(a); q.scale(F, F); form(q, [[-26, 8], [-22, -20], [22, -22], [28, 6], [18, 34], [-14, 34]], c);
      for (const [X, Y, l, w] of [[-22, -28, 34, -0.3], [-8, -34, 42, -0.1], [8, -34, 40, 0.08], [22, -28, 32, 0.25], [32, 2, 28, 1.0]]) { q.save(); q.translate(X, Y); q.rotate(w); form(q, [[-5, 2], [-6, -l * 0.6], [0, -l], [6, -l * 0.6], [5, 2]], c); q.restore(); } for (let k = 0; k < 4; k++) q.fillRect(-18 + k * 11, 34, 6, 30 + 18 * (k % 2)); }); } for (let i = 0; i < 26;
      i++) blob(g, r, r.int(0, n) * h + wob(r, 8), r.int(0, n) * h + wob(r, 8), (5 + r.f() * 7) * F, 0.06, 8, 0.6);
  },
  ziegel(g, r, o) {
    const F = o.fuge ?? 0.1, T = o.tone ?? 0.42, n = 16, h = S / n, w = S / 7; g.fillStyle = g8(F); g.fillRect(0, 0, S, S); for (let i = 0; i < 120; i++) blob(g, r, r.f() * S, r.f() * S, 5 + r.f() * 8, F * (0.7 + r.f() * 0.9), 8); const loch = r.int(20, 90);
    for (let i = 0; i < n; i++) for (let j = 0; j < 7; j++) { const x = (j + 0.5 + (i % 2) / 2) * w + wob(r, 3), y = (i + 0.5) * h + wob(r, 2), t = T + wob(r, 0.15), a = w / 2 - 4 - r.f() * 2, b = h / 2 - 4 - r.f() * 1.5, V = r.f(), c = r.int(0, 3), e = [0, 0, 0, 0].map((_, k) => (k === c && V < 0.4 ? 12 + r.f() * 16 : 3 + r.f() * 5)),
      E = [[-a + e[0], -b], [a - e[1], -b + wob(r, 3)], [a, -b + e[1] * 0.7], [a + wob(r, 2), b - e[2] * 0.7], [a - e[2], b], [-a + e[3], b + wob(r, 3)], [-a, b - e[3] * 0.7], [-a + wob(r, 2), -b + e[0] * 0.7]];
      if (i * 7 + j === loch) { rund(g, x, y, w, q => { form(q, E, 0.025, false); for (const s of [1, -1]) { q.fillStyle = g8(0.62); q.beginPath(); q.ellipse(s * 10 + 12, 1, 5, 3.4, s * 0.25, 0, 7); q.fill(); q.fillStyle = g8(0.02); q.beginPath(); q.arc(s * 10 + 11, 1, 1.9, 0, 7); q.fill(); } }); continue; }
      rund(g, x, y, w * 0.7, q => { form(q, E.map(p => [p[0] + 2, p[1] + 3]), F * 0.35, false); form(q, E, t * 0.72, false); form(q, E.map(p => [p[0] * 0.985 - 1, p[1] * 0.88 - 2]), t, false); q.fillStyle = g8(hell(t, 0.11)); q.fillRect(-a + e[0] + 4, -b + 2, (a * 2 - e[0] - e[1] - 8) * (0.5 + V * 0.45), 3); });
      for (let k = 0; k < 4; k++) blob(g, r, x + wob(r, a * 1.7), y + wob(r, b * 1.3), 2.3 + r.f() * 2.8, k % 2 ? t * 0.7 : hell(t, 0.07), 7); if (V > 0.86) riss(g, r, x + wob(r, a), y - b, 1.57 + wob(r, 1), b * 2.1, 4, F * 0.5, hell(t, 0.09), 1); else if (V > 0.72) blob(g, r, x + wob(r, a), y + wob(r, b), 11 + r.f() * 9, t * 0.84, 10, 0.5); }
    // Reste von altem Putz mit Schattenkante und Rissen, darunter eine Wasserspur
    for (const [R, k] of [[150, 20], [84, 14], [46, 11]]) { const x = r.f() * S, y = r.f() * S, P = zacke(r, k, R, 0.5, 0.72), t = hell(T, 0.15); rund(g, x, y, R * 1.4, q => { form(q, P.map(p => [p[0] + 4, p[1] + 6]), F * 0.4, false); form(q, P, t * 0.8, false); form(q, P.map(p => [p[0] * 0.965 - 2, p[1] * 0.955 - 2]), t, false); });
      for (let q = 0; q < R / 14; q++) blob(g, r, x + wob(r, R), y + wob(r, R * 0.7), 4 + r.f() * R * 0.09, t * (0.88 + r.f() * 0.17), 9, 0.6); if (R > 60) for (let q = 0; q < 2; q++) riss(g, r, x + wob(r, R * 0.6), y + wob(r, R * 0.4), r.f() * 6, R * 0.8, 4, t * 0.4, hell(t, 0.07), 1); }
    for (let i = 0; i < 4; i++) { const x = r.f() * S, y = r.f() * S, l = 190 + r.f() * 260; rund(g, x, y, l * 1.1, q => { q.globalAlpha = 0.22; form(q, [[-16, 0], [14, 0], [22, l * 0.4], [9, l * 0.8], [2, l], [-7, l * 0.85], [-24, l * 0.45]], F * 0.6); }); }
  },
  erde(g, r, o) {
    const t = o.tone ?? 0.4; g.fillStyle = g8(t); g.fillRect(0, 0, S, S); for (let i = 0; i < 44; i++) blob(g, r, r.f() * S, r.f() * S, 40 + r.f() * 105, t + wob(r, 0.07), 16, 0.7);
    // Trockenrisse: nur Teile des Netzes, daneben Klumpen, Kiesel und Fußspuren
    for (const c of zellen(r, 5, 0.95)) { if (r.f() < 0.55) continue; const n = c.P.length, k = r.int(0, n - 1), P = []; for (let i = 0; i <= r.int(0, 1); i++) { const a = c.P[(k + i) % n], b = c.P[(k + i + 1) % n]; for (let q = 0; q < 6; q++) P.push([c.x + a[0] + (b[0] - a[0]) * q / 6 + wob(r, 26), c.y + a[1] + (b[1] - a[1]) * q / 6 + wob(r, 26)]);
      } strich(g, P.map(p => [p[0] + 2, p[1] + 3]), 5, hell(t, 0.08)); strich(g, P, 5.5, t * 0.46); riss(g, r, P[3][0], P[3][1], r.f() * TAU, 90, 4, t * 0.46, hell(t, 0.08), 1); }
    for (let i = 0; i < 150; i++) { const x = r.f() * S, y = r.f() * S, q = 3.5 + r.f() ** 3 * 17, u = t + 0.09 + r.f() * 0.15, P = zacke(r, 8, q, 0.45, 0.8); rund(g, x, y, q * 2, z => { form(z, P.map(p => [p[0] + q * 0.22 + 1, p[1] + q * 0.34 + 1.5]), t * 0.4); form(z, P, u * 0.78); form(z, P.map(p => [p[0] * 0.8 - q * 0.1, p[1] * 0.74 - q * 0.16]), u); }); }
    for (let i = 0; i < 90; i++) blob(g, r, r.f() * S, r.f() * S, 2.6 + r.f() * 4, t * (0.55 + r.f() * 0.2), 7, 0.5); { const x = r.f() * S, y = r.f() * S, a = r.f() * TAU;
      for (let k = 0; k < 3; k++) { const s = k % 2 ? 1 : -1; rund(g, x + cos(a) * k * 165 - sin(a) * 30 * s, y + sin(a) * k * 165 + cos(a) * 30 * s, 90, q => { q.rotate(a); q.globalAlpha = 0.55; form(q, [[-50, -14], [-20, -19], [10, -17], [30, -24], [46, 0], [30, 19], [8, 13], [-24, 16], [-50, 13]].map(p => [p[0] + 3, p[1] + 4]), hell(t, 0.09));
      form(q, [[-50, -14], [-20, -19], [10, -17], [30, -24], [46, 0], [30, 19], [8, 13], [-24, 16], [-50, 13]], t * 0.66); for (let z = 0; z < 5; z++) { q.beginPath(); q.ellipse(51 - z * z * 0.9, -17 + z * 9, 7 - z * 0.7, 5 - z * 0.5, 0, 0, 7); q.fill(); } }); } }
    for (let i = 0; i < 3; i++) { const x = r.f() * S, y = r.f() * S, a = r.f() * TAU, l = 24 + r.f() * 16; rund(g, x, y, 60, q => { q.rotate(a); for (const [d, u] of [[3, t * 0.38], [0, hell(t, 0.34)]]) { form(q, [[-l, -4 + d], [l, -4 + d], [l, 4 + d], [-l, 4 + d]], u, false); q.fillStyle = g8(u);
      for (const s of [1, -1]) for (const z of [1, -1]) { q.beginPath(); q.arc(s * l, z * 4 + d, 6.5, 0, 7); q.fill(); } } }); }
  },
  gras(g, r, o) {
    const t = o.tone ?? 0.3, N = wellen(r, 6, 3); DRAW.erde(g, r, { tone: t }); for (let i = 0; i < 26; i++) blob(g, r, r.f() * S, r.f() * S, 40 + r.f() * 80, t * (0.8 + r.f() * 0.2), 16, 0.8); const L = Array.from({ length: 900 }, () => [r.f() * S, r.f() * S]).sort((a, b) => a[1] - b[1]);
    for (const [x, y] of L) { const d = N(x, y); if (d < -0.6) continue; const n = r.int(3, 5), h = (20 + r.f() * 26) * (1 + d * 0.4), nei = wob(r, 16) + d * 12; rund(g, x, y, 62,
      q => { for (let k = 0; k < n; k++) { const s = (k - (n - 1) / 2) * 5, u = [t * 0.38, t * 0.62, hell(t, 0.05), hell(t, 0.15), t * 0.5][(k + (x | 0)) % 5], e = s * 2.4 + nei, H = h * (1 - abs(k - (n - 1) / 2) * 0.16); q.fillStyle = g8(u); q.beginPath(); q.moveTo(s - 2.4, 0); q.quadraticCurveTo(s * 1.2 - 1.5, -H * 0.6, e, -H); q.quadraticCurveTo(s * 1.2 + 2.6, -H * 0.5, s + 2.4, 0);
      q.fill(); } }); }
    for (let i = 0; i < 34; i++) { const x = r.f() * S, y = r.f() * S, a = r.f() * TAU, u = hell(t, 0.1 + r.f() * 0.14); rund(g, x, y, 30, q => { q.rotate(a); form(q, [[-15, 2], [0, -5], [15, 2], [0, 9]], t * 0.4); form(q, [[-15, 0], [0, -7], [15, 0], [0, 6]], u); q.fillStyle = g8(t * 0.6); q.fillRect(-13, -1, 25, 2.2); }); } for (let i = 0; i < 9;
      i++) { const x = r.f() * S, y = r.f() * S, R = 6 + r.f() * 4; rund(g, x, y, 20, q => { q.fillStyle = g8(t * 0.35); q.beginPath(); q.ellipse(2, 4, R, R * 0.8, 0, 0, 7); q.fill(); q.fillStyle = g8(hell(t, 0.42)); q.beginPath(); q.ellipse(0, 0, R, R * 0.78, 0, 0, 7); q.fill(); q.fillStyle = g8(hell(t, 0.2)); q.beginPath(); q.arc(R * 0.3, R * 0.2, R * 0.3, 0, 7); q.fill(); }); }
  },
  tapete(g, r, o) {
    const a = o.a ?? 0.56, b = o.b ?? 0.36, n = 8, w = S / n, M = a + (b - a) * 0.3, D = b * 0.72; g.fillStyle = g8(a); g.fillRect(0, 0, S, S); for (let i = 0; i < n; i += 2) { g.fillStyle = g8(M); g.fillRect(i * w, 0, w, S);
      for (const x of [i * w, i * w + w]) { g.fillStyle = g8(D); g.fillRect(x - 2, 0, 4, S); g.fillStyle = g8((a + b) / 2); g.fillRect(x + 7, 0, 3, S); g.fillRect(x - 10, 0, 3, S); if (!x) { g.fillStyle = g8(D); g.fillRect(S - 2, 0, 2, S); g.fillStyle = g8((a + b) / 2); g.fillRect(S - 10, 0, 3, S); } } }
    // Ranken und Blüten. Wer hinschaut, sieht Augen, Nase und ein Grinsen
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const x = i * w + w / 2, y = (j + (i % 2 ? 0.5 : 0) + 0.5) * S / 4, bg = i % 2 ? a : M, wach = r.f() < 0.12; rund(g, x, y, 150,
      q => { for (const s of [1, -1]) { const f = (P, u, z) => form(q, P.map(p => [p[0] * s, p[1]]), u, z); f([[4, -112], [15, -92], [36, -88], [46, -64], [30, -52], [20, -66], [6, -72]], b); f([[10, 100], [30, 92], [46, 66], [40, 40], [30, 58], [16, 74], [4, 82]], b); f([[34, 34], [54, 10], [50, -22], [38, -44], [42, -16], [38, 8], [26, 24]], b);
      f([[4, -58], [22, -46], [32, -20], [30, 10], [16, 30], [4, 36]], b); f([[10, -26], [20, -32], [27, -22], [20, -13], [11, -16]], bg); q.fillStyle = g8(b); q.beginPath(); q.arc(49 * s, 26, 5, 0, 7); q.arc(20 * s, -98, 5, 0, 7); q.arc(28 * s, 78, 5.5, 0, 7); q.fill(); if (wach) { q.fillStyle = g8(D * 0.6); q.beginPath(); q.arc(19 * s, -22, 3.6, 0, 7); q.fill(); } } form(q,
      [[0, -128], [8, -108], [0, -92], [-8, -108]], b); form(q, [[0, 122], [7, 104], [0, 90], [-7, 104]], b); form(q, [[0, -14], [5, 0], [0, 4], [-5, 0]], bg, false); form(q, [[-20, 9], [-8, 17], [0, 19], [8, 17], [20, 9], [12, 24], [0, 28], [-12, 24]], bg); q.fillStyle = g8(b); for (let k = -2; k <= 2; k++) q.fillRect(k * 6 - 1.2, 12, 2.4, 15); }); }
    for (let i = 0; i < 4; i++) hof(g, r.f() * S, r.f() * S, 90 + r.f() * 110, b * 0.5, 0.3, 1.2); for (let i = 0; i < 6; i++) { const x = r.f() * S, y = r.f() * S, l = 130 + r.f() * 230;
      for (let k = 0; k < 3; k++) { rund(g, x + k * 17, y, l * 1.1, q => { q.globalAlpha = 0.4; form(q, [[-6, 0], [6, 0], [5, l * 0.5], [6, l * (0.8 + 0.1 * k)], [0, l * (0.92 + 0.08 * k)], [-6, l * 0.82], [-4, l * 0.5]], b * 0.62); }); } }
    // Abgerissene Bahn: Putz darunter, umgeschlagener Zipfel
    { const x = r.int(0, n - 1) * w + w * 0.5, y = r.f() * S, p = hell(a, 0.12); rund(g, x, y, 170, q => { const E = [[-34, -120], [-6, -96], [22, -124], [40, -60], [30, -8], [44, 40], [20, 96], [2, 74], [-20, 108], [-42, 44], [-30, -20], [-46, -70]]; form(q, E.map(e => [e[0] * 1.1 + 2, e[1] * 1.05 + 4]), b * 0.45, false); form(q, E, p * 0.86, false);
      form(q, E.map(e => [e[0] * 0.86 - 2, e[1] * 0.92 - 2]), p, false); form(q, [[20, 96], [44, 40], [70, 66], [56, 104], [30, 122]], hell(a, 0.2), false); form(q, [[20, 96], [44, 40], [48, 62], [30, 104]], b * 0.6, false); }); riss(g, r, x - 10, y - 60, 1.4, 130, 4.5, p * 0.45, undefined, 1); }
  },
  blech(g, r, o) {
    const n = o.n ?? 4, h = S / n, T = o.tone ?? 0.4, F = h / 256; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const t = T + wob(r, 0.07), x = j * h, y = i * h; g.fillStyle = g8(t); g.fillRect(x, y, h, h); g.save(); g.beginPath(); g.rect(x, y, h, h); g.clip();
      for (let k = 0; k < 5; k++) blob(g, r, x + r.f() * h, y + r.f() * h, (24 + r.f() * 52) * F, t + wob(r, 0.05), 13, 0.7); if (r.f() < 0.6) { const X = x + h * (0.3 + r.f() * 0.4), Y = y + h * (0.3 + r.f() * 0.4), R = h * 0.19; hof(g, X + 4, Y + 5, R, hell(t, 0.2), 0.6); hof(g, X - 3, Y - 4, R * 0.86, t * 0.42, 0.75); } // Beule
      const a = wob(r, 1.2) + (r.f() < 0.5 ? 0 : 1.57); for (let k = 0; k < 7; k++) { const X = x + r.f() * h, Y = y + r.f() * h, l = (24 + r.f() * 90) * F, b = a + wob(r, 0.3); line(g, r, X, Y, X + cos(b) * l, Y + sin(b) * l, 2.6, k % 3 ? hell(t, 0.1) : t * 0.68, 3); } g.restore();
      g.fillStyle = g8(0.05); g.fillRect(x, y, h, 3.5); g.fillRect(x, y, 3.5, h); g.fillRect(x, y + h - 3.5, h, 3.5); g.fillRect(x + h - 3.5, y, 3.5, h); g.fillStyle = g8(hell(t, 0.17)); g.fillRect(x + 5, y + 5, h - 10, 3.5); g.fillRect(x + 5, y + 5, 3.5, h - 10); g.fillStyle = g8(t * 0.55); g.fillRect(x + 6, y + h - 9, h - 12, 3.5); g.fillRect(x + h - 9, y + 6, 3.5, h - 12);
      for (let k = 0; k < 5; k++) for (const [px, py] of k < 4 ? [[k / 4, 0], [1, k / 4], [1 - k / 4, 1], [0, 1 - k / 4]] : []) { const X = x + 24 * F + px * (h - 48 * F), Y = y + 24 * F + py * (h - 48 * F), v = r.f(), R = 7 * F + 1; if (v < 0.4) strich(g, [[X, Y], [X + wob(r, 5), Y + 22 * F], [X + wob(r, 7), Y + (34 + r.f() * 60) * F]], 9 * F, t * 0.58, 2);
        if (v > 0.96) { rund(g, X, Y, 14, q => { q.fillStyle = g8(0.03); q.beginPath(); q.arc(0, 0, R * 0.85, 0, 7); q.fill(); }); continue; } rund(g, X, Y, 16, q => { for (const [d, z, u] of [[2, 1.15, 0.07], [0, 1, t * 0.8], [-1, 0.78, hell(t, 0.16)], [-1.8, 0.32, hell(t, 0.34)]]) { q.fillStyle = g8(u); q.beginPath(); q.arc(d, d * 1.2, R * z, 0, 7); q.fill(); } }); } }
    for (let i = 0; i < 6; i++) { const x = r.int(0, n) * h, y = r.int(0, n) * h; for (let k = 0; k < 8; k++) blob(g, r, x + wob(r, 80 * F), y + wob(r, 40 * F), (5 + r.f() * 13) * F, T * (0.42 + r.f() * 0.2), 9, 0.8); }
  },
  zelt(g, r, o) {
    const n = o.n ?? 8, w = S / n, A = o.a ?? 0.86, B = o.b ?? 0.14; for (let i = 0; i < n; i++) { const t = i % 2 ? B : A, x = i * w, d = t > 0.5 ? t * 0.86 : hell(t, 0.05), l = t > 0.5 ? hell(t, 0.05) : t * 0.6; g.fillStyle = g8(t); g.fillRect(x, 0, w + 1, S);
      for (const [p, q, u] of [[0.14, 0.09, d], [0.46, 0.05, l], [0.72, 0.1, d]]) { const ph = r.f() * 6, k = r.int(1, 2), P = Array.from({ length: 33 }, (_, z) => [x + w * (p + 0.05 * sin(z / 32 * TAU * k + ph)), z / 32 * S]); g.fillStyle = g8(u); g.beginPath(); P.forEach(([X, Y], z) => z ? g.lineTo(X, Y) : g.moveTo(X, Y));
      for (let z = 32; z >= 0; z--) g.lineTo(P[z][0] + w * q * (0.75 + 0.25 * sin(z / 32 * TAU * k * 2 + ph)), P[z][1]); g.fill(); } }
    for (let i = 0; i < n; i++) { const x = i * w; for (const X of i ? [x] : [0, S]) { g.fillStyle = g8(0.05); g.fillRect(X - 2.5, 0, 5, S); } const t = i % 2 ? B : A, c = t > 0.5 ? t * 0.6 : hell(t, 0.24); for (let k = 0; k < 32; k++) { g.fillStyle = g8(c); g.fillRect(x + 9, k * 32 + 5, 3.5, 17); } }
    for (let i = 0; i < 5; i++) { const j = r.int(0, n - 1), t = j % 2 ? B : A, x = (j + 0.5) * w, y = r.f() * S, a = wob(r, 0.7), u = t > 0.5 ? t * 0.72 : hell(t, 0.13), s = t > 0.5 ? 0.1 : 0.7, R = w * 0.24;
      rund(g, x, y, w * 0.6, q => { q.rotate(a); if (i < 3) { form(q, [[-R, -R], [R, -R * 0.94], [R * 1.05, R], [-R * 0.96, R * 1.04]], u, false); q.fillStyle = g8(s); for (let k = 0; k < 4; k++) for (const z of [1, -1]) { const p = (k - 1.5) * R * 0.52; q.fillRect(p - 1.5, z * R - 7, 3.2, 14); q.fillRect(z * R - 7, p - 1.5, 14, 3.2); } } else {
      form(q, [[0, -R * 1.5], [R * 0.3, -R * 0.3], [R * 0.12, R * 1.5], [-R * 0.28, R * 0.2]], 0.03, false); q.fillStyle = g8(s); for (let k = -2; k <= 2; k++) q.fillRect(-R * 0.55, k * R * 0.5, R * 1.1, 3.4); } }); }
    for (let i = 0; i < 6; i++) hof(g, r.f() * S, r.f() * S, 60 + r.f() * 110, (A + B) * 0.25, 0.24, 1.4); for (let i = 0; i < 26; i++) blob(g, r, r.f() * S, r.f() * S, 3 + r.f() * 7, (A + B) * 0.3, 8, 0.6);
  },
  beton(g, r, o) {
    const t = o.tone ?? 0.5; g.fillStyle = g8(t); g.fillRect(0, 0, S, S); for (let i = 0; i < 30; i++) blob(g, r, r.f() * S, r.f() * S, 50 + r.f() * 115, t + wob(r, 0.05), 16, 0.7); for (let i = 0; i < 6; i++) hof(g, r.f() * S, r.f() * S, 90 + r.f() * 120, t * 0.55, 0.32, 0.8);
    for (let k = 1; k < 4; k++) { const y = k * S / 4 + wob(r, 6), P = Array.from({ length: 17 }, (_, i) => [i * S / 16, y + (i % 16 ? wob(r, 3) : 0)]); strich(g, P.map(p => [p[0], p[1] + 3.5]), 3, hell(t, 0.07), 0); strich(g, P, 3.2, t * 0.78, 0); } // Abdruck der Schalbretter
    for (let i = 0; i < 95; i++) { const x = r.f() * S, y = r.f() * S, R = 2.6 + r.f() ** 2 * 5.5; rund(g, x, y, 14, q => { q.fillStyle = g8(hell(t, 0.09)); q.beginPath(); q.arc(1, 1.4, R + 0.6, 0, 7); q.fill(); q.fillStyle = g8(t * 0.5); q.beginPath(); q.arc(0, 0, R, 0, 7); q.fill(); }); }
    for (let i = 0; i < 6; i++) riss(g, r, r.f() * S, r.f() * S, r.f() * TAU, 220 + r.f() * 260, 6, t * 0.3, hell(t, 0.1), 2); for (const [X, Y] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) { strich(g, [[X * S, Y * S], [X * S + 3, Y * S + 60], [X * S - 2, Y * S + 100 + r.f() * 90]], 17, t * 0.76, 2);
      rund(g, X * S, Y * S, 24, q => { for (const [d, R, u] of [[1.5, 15, hell(t, 0.12)], [0, 13.5, t * 0.6], [1, 8.5, t * 0.22]]) { q.fillStyle = g8(u); q.beginPath(); q.arc(d, d, R, 0, 7); q.fill(); } }); }
    // Abgeplatzte Stelle mit rostigem Eisen
    { const x = r.f() * S, y = r.f() * S, P = zacke(r, 15, 78, 0.5, 0.66); rund(g, x, y, 110, q => { form(q, P.map(p => [p[0] + 3, p[1] + 4]), hell(t, 0.14), false); form(q, P, t * 0.5, false); form(q, P.map(p => [p[0] * 0.88 + 3, p[1] * 0.84 + 4]), t * 0.68, false);
      for (const Y of [-15, 17]) { q.fillStyle = g8(t * 0.24); q.fillRect(-52, Y - 5, 104, 11); q.fillStyle = g8(t * 0.55); for (let k = 0; k < 9; k++) q.fillRect(-49 + k * 12, Y - 4, 4, 8); } }); for (let k = 0; k < 12; k++) blob(g, r, x + wob(r, 170), y + 40 + r.f() * 50, 3 + r.f() * 6, t * 0.72, 8, 0.5); }
    const R = t * 0.36; g.fillStyle = g8(R); g.fillRect(0, 0, S, 3.5); g.fillRect(0, S - 3.5, S, 3.5); g.fillRect(0, 0, 3.5, S); g.fillRect(S - 3.5, 0, 3.5, S); g.fillStyle = g8(hell(t, 0.1)); g.fillRect(5, 5, S - 10, 3); g.fillRect(5, 5, 3, S - 10);
  },
});
// --- Neue Oberflächen ---
Object.assign(DRAW, {
  /** Rohes Fleisch: Faserbündel, Fettadern, Blutgefäße. Grau wie alles, die Farbe macht der Shader. o: tone */
  fleisch(g, r, o) {
    const t = o.tone ?? 0.42, m = 8, f = [1, 2, 3].map(k => [k, r.f() * TAU, [40, 17, 7][k - 1]]), K = Array.from({ length: m }, (_, i) => ({ y: (i + 0.5 + wob(r, 0.5)) * S / m, p: r.f() * TAU, q: r.f() * TAU })), Y = (i, x) => { const c = K[((i % m) + m) % m]; let y = c.y + floor(i / m) * S; for (const [k, ph, A] of f) y += A * sin(x / S * TAU * k + ph + (k > 1 ? c.p * 0.35 : 0));
      return y + 15 * sin(x / S * TAU * 2 + c.q); }; g.fillStyle = g8(t * 0.55); g.fillRect(0, 0, S, S);
    // Muskelstränge: jeder aus vielen Fasern, die sich zwischen zwei Rändern bündeln
    const band = (F0, F1, u) => { g.fillStyle = g8(u); g.beginPath(); for (let x = 0; x <= S; x += 16) x ? g.lineTo(x, F0(x)) : g.moveTo(x, F0(x)); for (let x = S; x >= 0; x -= 16) g.lineTo(x, F1(x)); g.fill(); };
    for (let i = -2; i <= m + 1; i++) { const e = ((i % m) + m) % m, u = t + 0.09 * sin(e * 2.3 + 1), n = 11, z = x => Y(i, x), w = x => Y(i + 1, x), L = (x, q) => z(x) + (w(x) - z(x)) * q; band(z, w, u * 0.72);
      for (let k = 0; k < n; k++) { const v = [hell(u, 0.06), u, u * 0.88, hell(u, 0.02)][(k * 3 + e) % 4], ph = k * 1.7 + e, q0 = (k + 0.08) / n, d = 0.8 / n, rund_ = 1 - 0.32 * abs((k + 0.5) / n - 0.5) * 2; band(x => L(x, q0) + 3 * sin(x / S * TAU * 3 + ph), x => L(x, q0 + d * (0.72 + 0.28 * sin(x / S * TAU * 2 + ph))) + 3 * sin(x / S * TAU * 3 + ph), v * rund_); } }
    for (let i = 0; i < m; i++) { let x = r.f() * S, zu = x + S * 0.92; while (x < zu) { const l = 130 + r.f() * 330, P = [], Q = []; for (let q = 0; q <= l; q += 18) { const X = (x + q) % S, y = Y(i, X); P.push([x + q, y + wob(r, 5)]); Q.push([x + q, y - 3]); } if (r.f() < 0.72) { strich(g, P.map(p => [p[0], p[1] + 5]), 17, t * 0.4); strich(g, P, 15, hell(t, 0.2));
      strich(g, Q, 6, hell(t, 0.34)); } x += l + 30 + r.f() * 90; } }
    for (let i = 0; i < 16; i++) { const j = r.int(0, m - 1), x = r.f() * S, q = r.f(), P = Array.from({ length: 8 }, (_, k) => { const X = (x + k * 15) % S; return [x + k * 15, Y(j, X) + (Y(j + 1, X) - Y(j, X)) * (q + k * 0.03) + wob(r, 6)]; }); strich(g, P, 8 + r.f() * 6, hell(t, 0.17)); } // Fett zwischen den Fasern
    for (let i = 0; i < 7; i++) { const lauf = (x, y, a, l, w, k) => { const P = [[x, y]]; for (let e = 0; e < 10; e++) { a += wob(r, 0.85); x += cos(a) * l / 10; y += sin(a) * l / 10; P.push([x, y]); } strich(g, P.map(p => [p[0] + 2, p[1] + 4]), w + 3, t * 0.42, 2); strich(g, P, w, t * 0.24, 2); strich(g, P.map(p => [p[0] - 1.5, p[1] - 1.5]), max(2.2, w * 0.3), hell(t, 0.08), 2);
      if (k) for (const e of [3, 6]) lauf(P[e][0], P[e][1], a + (e > 4 ? 0.9 : -0.9), l * 0.5, w * 0.62, k - 1); }; lauf(r.f() * S, r.f() * S, r.f() * TAU, 310, 11, 2); }
    for (let i = 0; i < 30; i++) { const j = r.int(0, m - 1), x = r.f() * S, y = Y(j, x) + (Y(j + 1, x) - Y(j, x)) * r.f(); rund(g, x, y, 34, q => form(q, [[-24, 0], [-6, -4.5], [22, -1], [6, 4]], hell(t, 0.36))); } for (let i = 0; i < 7; i++) hof(g, r.f() * S, r.f() * S, 90 + r.f() * 90, t * 0.25, 0.5);
  },
  /** Schädel und Knochen, gemauert wie im Beinhaus. o: tone, fuge */
  knochenwand(g, r, o) {
    const T = o.tone ?? 0.66, F = o.fuge ?? 0.09, n = 5, h = S / n; g.fillStyle = g8(F); g.fillRect(0, 0, S, S); for (let i = 0; i < 90; i++) blob(g, r, r.f() * S, r.f() * S, 7 + r.f() * 13, F * (0.6 + r.f() * 1.3), 9);
    const kopf = (x, y, R, u, rot) => rund(g, x, y, R * 1.4, q => { q.rotate(rot); g.lineWidth = 1; form(q, zacke(r, 12, R * 1.03, 0.08), F * 0.4); schaedel(q, r, R, u, F * 0.45, { riss: r.f() < 0.45 }); }),
      ende = (x, y, R, u, a) => rund(g, x, y, R * 1.6, q => { q.rotate(a); for (const [d, z, v] of [[2.5, 1.12, F * 0.45], [0, 1, u * 0.78], [-1.6, 0.8, u]]) { q.fillStyle = g8(v); q.beginPath(); q.ellipse(-R * 0.46 + d, d, R * 0.62 * z, R * 0.72 * z, 0, 0, 7); q.ellipse(R * 0.46 + d, d, R * 0.58 * z, R * 0.66 * z, 0, 0, 7); q.fill(); } q.fillStyle = g8(u * 0.5); q.beginPath();
      q.ellipse(0, R * 0.08, R * 0.17, R * 0.3, 0, 0, 7); q.fill(); });
    for (let i = 0; i < n; i++) { const y = i * h, m = 9, w = S / m; for (let j = 0; j < 13; j++) ende((j + 0.5) * S / 13 + wob(r, 8), y + h * 0.13 + wob(r, 5), 30, T + wob(r, 0.15), wob(r, 1.4)); for (let j = 0; j < 13; j++) ende((j + (i % 2 ? 0 : 0.98)) * S / 13 + wob(r, 8), y + h * 0.35 + wob(r, 5), 29, T + wob(r, 0.15), wob(r, 1.4));
      for (let j = 0; j < m; j++) { const z = r.f(), x = (j + 0.5 + (i % 2) * 0.5) * w + wob(r, 7); if (z < 0.05) { rund(g, x, y + h * 0.72, 60, q => form(q, zacke(r, 12, 50, 0.2), 0.03)); continue; } kopf(x, y + h * 0.71 + wob(r, 7), 53 + r.f() * 6, T + 0.05 + wob(r, 0.14), wob(r, 0.32)); } }
    for (let i = 0; i < 9; i++) { const x = r.f() * S, y = r.int(0, n) * h + h * (0.02 + r.f() * 0.4), l = 90 + r.f() * 80, a = wob(r, 0.22), u = T + wob(r, 0.12); rund(g, x, y, l * 1.3,
      q => { q.rotate(a); for (const [d, v] of [[3, F * 0.4], [0, u * 0.8], [-1.6, hell(u, 0.05)]]) { const k = d < 0 ? 0.74 : 1; form(q, [[-l, -8 * k + d], [0, -6 * k + d], [l, -8 * k + d], [l, 8 * k + d], [0, 6 * k + d], [-l, 8 * k + d]], v, false); q.fillStyle = g8(v);
      for (const s of [1, -1]) for (const z of [1, -1]) { q.beginPath(); q.arc(s * l, z * 8 + d, 11.5 * k, 0, 7); q.fill(); } } }); }
    for (let i = 0; i < 5; i++) hof(g, r.f() * S, r.f() * S, 110 + r.f() * 90, F, 0.5); for (let i = 0; i < 7; i++) riss(g, r, r.f() * S, r.f() * S, 1.57 + wob(r, 1.6), 90 + r.f() * 60, 4, F * 0.8, undefined, 1);
  },
  /** Himmel oder Wasser wie in Holz geschnitten. o: art 'himmel' | 'wasser', a heller, b dunkler Ton */
  holzschnitt(g, r, o) {
    const wasser = o.art === 'wasser', A = o.a ?? (wasser ? 0.62 : 0.8), B = o.b ?? (wasser ? 0.14 : 0.36); g.fillStyle = g8(A); g.fillRect(0, 0, S, S);
    if (wasser) { // Wellenberge hintereinander, Kämme mit hellen Krallen, darunter geschnittene Züge
      const n = 8, h = S / n; for (let i = 0; i <= n + 1; i++) { const e = i % n, m = 3 + (e * 5) % 2, ph = e * 2.1 + 0.7, X = x => { const u = ((x / S * m + ph) % 1 + 1) % 1; return (u < 0.68 ? (u / 0.68) ** 1.7 : 1 - ((u - 0.68) / 0.32) ** 0.8) * h * 0.82; }, y0 = i * h + 10, u = B + (A - B) * (e % 2 ? 0.12 : 0.26);
        const P = Array.from({ length: 129 }, (_, k) => [k * 8, y0 - X(k * 8)]); g.fillStyle = g8(u); g.beginPath(); g.moveTo(0, y0 + h * 1.4); P.forEach(p => g.lineTo(p[0], p[1])); g.lineTo(S, y0 + h * 1.4); g.fill();
        for (let k = 1; k < 5; k++) { const Q = P.map(p => [p[0], p[1] + k * 17 + (y0 - p[1]) * k * 0.12]); let a = (k * 37 + e * 53) % 40; while (a < 124) { const l = 18 + r.f() * 38 | 0, z = Q.slice(a, min(129, a + l));
        if (z.length > 4) { g.fillStyle = g8(k % 2 ? A : (A + B) / 2); const w = 8 - k; g.beginPath(); z.forEach((p, j) => { const d = w / 2 * sin(j / (z.length - 1) * PI); j ? g.lineTo(p[0], p[1] - d) : g.moveTo(p[0], p[1]); }); for (let j = z.length - 1; j >= 0; j--) g.lineTo(z[j][0], z[j][1] + w / 2 * sin(j / (z.length - 1) * PI)); g.fill(); } a += l + 5 + r.f() * 12 | 0;
        } } const kamm = (w, c, d) => { g.fillStyle = g8(c); g.beginPath(); P.forEach((p, k) => k ? g.lineTo(p[0], p[1] + d) : g.moveTo(p[0], p[1] + d)); for (let k = 128; k >= 0; k--) g.lineTo(P[k][0], P[k][1] + d + w); g.fill(); }; kamm(13, hell(A, 0.26), -4); kamm(4, B * 0.4, -7);
        for (let k = 0; k < m; k++) for (const dx of [-S, 0, S]) { const x = ((k + 0.68 - ph % 1) * S / m) % S + dx, y = y0 - h * 0.82; if (x < -90 || x > S + 90) continue; for (let z = 0; z < 5; z++) { g.save(); g.translate(x + 4 + z * 9, y + z * z * 2.6); g.rotate(0.35 + z * 0.3); form(g, [[-8, 4], [2, -8], [20, -7], [31, 4], [30, 16], [22, 7], [10, 5], [2, 10]], B * 0.4);
          form(g, [[-5, 3], [3, -5], [18, -4], [27, 5], [27, 11], [19, 4], [9, 2], [2, 7]], hell(A, 0.28)); g.restore(); } } }
    } else { // Bänder, die um Wirbel strömen. Alle Wellen sind ganzzahlig, darum kachelt es
      const W = Array.from({ length: 4 }, (_, i) => [((i % 2) * 0.5 + 0.22 + wob(r, 0.14)) * S, ((i >> 1) * 0.5 + 0.25 + wob(r, 0.14)) * S, 84 + r.f() * 46, i % 2 ? 1 : -1]), n = 34, dy = S / n, Y = (x, y) => { let v = 26 * sin(x / S * TAU + y / S * TAU) + 13 * sin(x / S * TAU * 2 - y / S * TAU * 1 + 1.3);
        for (const [X, Q, R] of W) for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { const a = x - X - ox, b = y - Q - oy, d = a * a / (R * R * 3.2) + b * b / (R * R * 1.5); if (d < 7) v += (b >= 0 ? 1 : -1) * Math.exp(-d) * R * 0.86; } return y + v; };
      for (let i = 0; i < n; i++) for (const oy of [-S, 0, S]) { const y = (i + 0.5) * dy + oy; if (y < -160 || y > S + 160) continue; const P = Array.from({ length: 65 }, (_, k) => Y(k * 16, y)); g.fillStyle = g8(i % 5 === 2 ? B * 0.8 : i % 2 ? B : (A + B) / 2); g.beginPath(); const D = k => (i % 2 ? 8.5 : 5) * (0.62 + 0.38 * sin(k / 64 * TAU * (1 + i % 3) + i * 1.9));
        P.forEach((p, k) => k ? g.lineTo(k * 16, p - D(k)) : g.moveTo(0, p - D(0))); for (let k = 64; k >= 0; k--) g.lineTo(k * 16, P[k] + D(k)); g.fill(); }
      W.forEach(([X, Q, R, s], w) => rund(g, X, Q, R * 1.25, q => { form(q, zacke(r, 22, R * 0.99, 0.05, 0.86), B * 0.7); form(q, zacke(r, 22, R * 0.92, 0.05, 0.86), hell(A, 0.1)); q.scale(1, 0.86);
        for (let e = 0; e < 3; e++) { const P = []; for (let k = 0; k <= 46; k++) { const a = s * k / 46 * TAU * 1.7 + e * TAU / 3 + w, z = R * 0.86 * (1 - k / 50); P.push([cos(a) * z, sin(a) * z]); } q.fillStyle = g8(e ? B : B * 0.75); q.beginPath();
        P.forEach((p, k) => { const z = 1 - 7 * sin(k / 46 * PI) / (hypot(p[0], p[1]) || 1); k ? q.lineTo(p[0] * z, p[1] * z) : q.moveTo(p[0], p[1]); }); for (let k = 46; k >= 0; k--) q.lineTo(P[k][0], P[k][1]); q.fill(); } }));
    }
  },
  /** Morast mit trüben Lachen, Blasen, Schilfresten und einem Gesicht unter Wasser. o: tone */
  sumpf(g, r, o) {
    const t = o.tone ?? 0.3, N = wellen(r, 6, 2); g.fillStyle = g8(t); g.fillRect(0, 0, S, S); for (let i = 0; i < 40; i++) blob(g, r, r.f() * S, r.f() * S, 40 + r.f() * 90, t * (0.8 + r.f() * 0.42), 15, 0.8);
      for (let i = 0; i < 26; i++) { const x = r.f() * S, y = r.f() * S, l = 70 + r.f() * 120, a = N(x, y) * 1.2; strich(g, [0, 0.25, 0.5, 0.75, 1].map(q => [x + cos(a) * l * q + wob(r, 9), y + sin(a) * l * q + wob(r, 12)]), 9, r.f() < 0.5 ? t * 0.62 : hell(t, 0.07)); }
    const L = []; for (let i = 0; i < 7; i++) { const x = ((i % 3) / 3 + 0.17 + wob(r, 0.16)) * S, y = ((i / 3 | 0) / 3 + 0.17 + wob(r, 0.16)) * S, R = 66 + r.f() * 78; L.push([x, y, R]); const P = zacke(r, 18, R, 0.42, 0.72);
      rund(g, x, y, R * 1.35, q => { form(q, P.map(p => [p[0] * 1.07, p[1] * 1.1]), t * 0.42); form(q, P, t * 0.66); form(q, P.map(p => [p[0] * 0.86 - 3, p[1] * 0.8 - 4]), t * 0.86); form(q, P.map(p => [p[0] * 0.5 - R * 0.18, p[1] * 0.26 - R * 0.24]), hell(t, 0.16)); q.lineWidth = 2.8;
      for (const [z, u] of [[0.2, hell(t, 0.22)], [0.36, hell(t, 0.13)]]) { q.strokeStyle = g8(u); q.beginPath(); q.ellipse(R * 0.24, R * 0.16, R * z, R * z * 0.5, 0, 0.3, 5.6); q.stroke(); } }); }
    { const [x, y, R] = L[r.int(0, 6)]; rund(g, x, y, R * 1.2, q => { q.globalAlpha = 0.55; q.rotate(0.4); schaedel(q, r, R * 0.46, hell(t, 0.2), t * 0.28); }); } for (const [x, y, R] of L) for (let k = 0; k < 6; k++) { const z = 4 + r.f() * 9, X = x + wob(r, R * 1.7), Y = y + wob(r, R * 1.1);
      rund(g, X, Y, z * 1.6, q => { q.fillStyle = g8(t * 0.36); q.beginPath(); q.arc(0, 0, z + 2, 0, 7); q.fill(); q.fillStyle = g8(hell(t, 0.1)); q.beginPath(); q.arc(0, 0, z * 0.86, 0, 7); q.fill(); q.fillStyle = g8(hell(t, 0.42)); q.beginPath(); q.arc(-z * 0.3, -z * 0.35, max(1.5, z * 0.24), 0, 7); q.fill(); }); }
    for (let i = 0; i < 24; i++) { const x = r.f() * S, y = r.f() * S, n = r.int(3, 5); rund(g, x, y, 60, q => { for (let k = 0; k < n; k++) { const s = (k - (n - 1) / 2) * 7, H = 24 + r.f() * 26, e = s * 2 + wob(r, 18); form(q, [[s - 3, 0], [s, -H * 0.5], [e, -H], [s + 4, -H * 0.4], [s + 3, 0]], k % 2 ? t * 0.4 : hell(t, 0.17)); } }); } for (let i = 0; i < 40;
      i++) { const z = 5 + r.f() * 6; blob(g, r, r.f() * S, r.f() * S, z, r.f() < 0.5 ? hell(t, 0.13) : t * 0.5, 7, 0.3); }
  },
  /** Zugefrorener See: Risse in der Tiefe, Luftblasen, etwas liegt darunter. o: tone */
  eis(g, r, o) {
    const t = o.tone ?? 0.72, N = wellen(r, 5, 2); g.fillStyle = g8(t); g.fillRect(0, 0, S, S); for (let i = 0; i < 26; i++) blob(g, r, r.f() * S, r.f() * S, 60 + r.f() * 120, t + wob(r, 0.1), 15, 0.7); for (let i = 0; i < 5; i++) hof(g, r.f() * S, r.f() * S, 130 + r.f() * 120, t * 0.45, 0.42);
    { const x = r.f() * S, y = r.f() * S; rund(g, x, y, 210, q => { q.globalAlpha = 0.3; q.rotate(-0.4); schaedel(q, r, 118, t * 0.8, t * 0.26); q.globalAlpha = 0.24; for (const s of [1, -1]) { form(q, [[s * 120, 120], [s * 150, 60], [s * 170, 66], [s * 144, 136]], t * 0.3);
      for (let k = 0; k < 4; k++) form(q, [[s * (138 + k * 9), 66], [s * (140 + k * 13), 14 - k * 3], [s * (149 + k * 13), 14 - k * 3], [s * (149 + k * 9), 68]], t * 0.3); } }); }
    for (const c of zellen(r, 4, 0.9)) { const n = c.P.length; for (let i = 0; i < n; i++) { if (r.f() < 0.52) continue; const a = c.P[i], b = c.P[(i + 1) % n], P = Array.from({ length: 9 }, (_, k) => [c.x + a[0] + (b[0] - a[0]) * k / 8 + (k % 8 ? wob(r, 15) : 0), c.y + a[1] + (b[1] - a[1]) * k / 8 + (k % 8 ? wob(r, 15) : 0)]); form2(P); } }
    function form2(P) { const w = 14 + r.f() * 16; strich(g, P.map(p => [p[0] + w * 0.4, p[1] + w * 0.55]), w, t * 0.8); strich(g, P.map(p => [p[0] + 2.5, p[1] + 3]), 6, t * 0.46); strich(g, P, 4.5, min(1, t + 0.26)); }
    for (let i = 0; i < 9; i++) riss(g, r, r.f() * S, r.f() * S, r.f() * TAU, 170 + r.f() * 170, 5, min(1, t + 0.25), t * 0.6, 2); for (let i = 0; i < 9; i++) { const x = r.f() * S, y = r.f() * S;
      for (let k = 0; k < 7; k++) { const z = 4 + r.f() * 10, X = x + wob(r, 80), Y = y + wob(r, 80); rund(g, X, Y, z * 1.4, q => { q.lineWidth = 2.6; q.strokeStyle = g8(min(1, t + 0.2)); q.fillStyle = g8(t * 0.84); q.beginPath(); q.arc(0, 0, z, 0, 7); q.fill(); q.stroke(); }); } } const a0 = 0.6 + wob(r, 0.5);
      for (let i = 0; i < 13; i++) { const x = r.f() * S, y = r.f() * S, l = 80 + r.f() * 160, P = [0, 0.33, 0.66, 1].map(q => [x + cos(a0 + i % 3 * 0.4) * l * q, y + sin(a0 + i % 3 * 0.4) * l * q + 14 * sin(q * 3)]); strich(g, P, 3.4, min(1, t + 0.17)); } for (let i = 0; i < 12; i++) blob(g, r, r.f() * S, r.f() * S, 18 + r.f() * 46, min(1, t + 0.2), 13, 0.9, 0.6); void N;
  },
  /** Erkaltete Schollen, dazwischen gleißt es. o: tone der Kruste, glut Ton der Fugen */
  lava(g, r, o) {
    const t = o.tone ?? 0.13, G = o.glut ?? 0.97; g.fillStyle = g8(G); g.fillRect(0, 0, S, S); const N = wellen(r, 5, 2), C = zellen(r, 6, 0.95); for (const c of C) { const d = 5 + 11 * max(0, 0.45 + N(c.x, c.y)); c.d = d; const E = []; const n = c.P.length;
      for (let i = 0; i < n; i++) { const a = c.P[i], b = c.P[(i + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]), k = max(1, l / 24 | 0); for (let e = 0; e < k; e++) E.push([a[0] + (b[0] - a[0]) * e / k + wob(r, 5), a[1] + (b[1] - a[1]) * e / k + wob(r, 5)]); } c.E = E; }
    for (const c of C) rund(g, c.x, c.y, 260, q => { form(q, klein(c.E, c.d * 0.45), 0.6); form(q, klein(c.E, c.d * 0.8 + 2), 0.33); }); for (const c of C) { const u = t + wob(r, 0.05), E = klein(c.E, c.d + 6), K = r.f();
      rund(g, c.x, c.y, 260, q => { form(q, E, u * 0.55); form(q, klein(E, 7).map(p => [p[0] - 2, p[1] - 3]), u); form(q, klein(E, 24).map(p => [p[0] - 5, p[1] - 7]), hell(u, 0.045)); }); for (let i = 0; i < 6; i++) blob(g, r, c.x + wob(r, 90), c.y + wob(r, 90), 3.5 + r.f() * 7, i % 2 ? u * 0.4 : hell(u, 0.08), 8, 0.6); const a = r.f() * 3;
      for (let k = 0; k < 3; k++) strich(g, [-1, -0.4, 0.4, 1].map(q => [c.x + cos(a) * q * 44 - sin(a) * (k - 1) * 15, c.y + sin(a) * q * 44 + cos(a) * (k - 1) * 15 + 7 * (1 - q * q)]), 4, hell(u, 0.07)); if (K < 0.4) { const p = c.E[r.int(0, c.E.length - 1)], b = Math.atan2(-p[1], -p[0]); riss(g, r, c.x + p[0], c.y + p[1], b, 80, 11, G, 0.4, 0); } }
  },
  /** Alter Teppich mit Rauten, Schädeln und Ranken, abgetreten. o: a Grund, b Muster, c Zierlinie */
  teppich(g, r, o) {
    const a = o.a ?? 0.24, b = o.b ?? 0.5, c = o.c ?? 0.72, n = 4, h = S / n; g.fillStyle = g8(a); g.fillRect(0, 0, S, S); const raute = (x, y, R, u) => rund(g, x, y, R, q => form(q, [[0, -R], [R, 0], [0, R], [-R, 0]], u, false));
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (const [ox, oy, k] of [[0, 0, 0], [0.5, 0.5, 1]]) { const x = (j + ox) * h, y = (i + oy) * h, d = k ? a * 0.72 : a; raute(x, y, h * 0.5 - 3, b); raute(x, y, h * 0.5 - 12, d); raute(x, y, h * 0.5 - 21, c * 0.86); raute(x, y, h * 0.5 - 27, d);
      if (k === (i + j) % 2) rund(g, x, y - 3, 60, q => schaedel(q, r, 40, c, a * 0.45)); else rund(g, x, y, 90, q => { for (let e = 0; e < 4; e++) { q.save(); q.rotate(e * PI / 2); form(q, [[0, -8], [13, -30], [0, -66], [-13, -30]], b); form(q, [[0, -18], [5, -32], [0, -50], [-5, -32]], c); q.rotate(PI / 4); form(q, [[0, -10], [8, -24], [0, -42], [-8, -24]], c * 0.8); q.restore();
      } q.fillStyle = g8(a * 0.5); q.beginPath(); q.arc(0, 0, 11, 0, 7); q.fill(); q.fillStyle = g8(c); q.beginPath(); q.arc(0, 0, 5.5, 0, 7); q.fill(); }); for (const [X, Y] of [[0.25, 0.25], [0.75, 0.25]]) {
      rund(g, (j + X) * h, (i + Y + (k ? 0.5 : 0)) * h, 20, q => { q.fillStyle = g8(a * 0.5); q.beginPath(); q.arc(0, 0, 13, 0, 7); q.fill(); q.fillStyle = g8(c); q.beginPath(); q.arc(0, 0, 7.5, 0, 7); q.fill(); }); } }
    for (let i = 0; i < 6; i++) hof(g, r.f() * S, r.f() * S, 90 + r.f() * 130, (a + b) / 2, 0.5); for (let i = 0; i < 5; i++) blob(g, r, r.f() * S, r.f() * S, 22 + r.f() * 46, a * 0.6, 14, 0.7);
      for (let i = 0; i < 70; i++) { const x = r.f() * S, y = r.f() * S; strich(g, [[x, y], [x + wob(r, 22), y + wob(r, 22)], [x + wob(r, 44), y + wob(r, 44)]], 3.4, r.f() < 0.5 ? c * 0.85 : a * 0.5); } { const x = r.f() * S, y = r.f() * S, P = zacke(r, 17, 46, 0.7);
      rund(g, x, y, 80, q => { form(q, P.map(p => [p[0] * 1.14, p[1] * 1.14]), hell(b, 0.1), false); form(q, P, 0.05, false); }); }
  },
  /** Vergilbtes Papier: Knicke, Kaffeeränder, Tintenflecken, Schrift, die keiner lesen kann. o: tone */
  papier(g, r, o) {
    const t = o.tone ?? 0.82; g.fillStyle = g8(t); g.fillRect(0, 0, S, S); for (let i = 0; i < 34; i++) blob(g, r, r.f() * S, r.f() * S, 50 + r.f() * 130, t + wob(r, 0.045), 16, 0.7); for (let i = 0; i < 6; i++) hof(g, r.f() * S, r.f() * S, 120 + r.f() * 130, t * 0.6, 0.28);
      for (let i = 0; i < 130; i++) { const x = r.f() * S, y = r.f() * S, a = r.f() * TAU, l = 10 + r.f() * 20; strich(g, [[x, y], [x + cos(a) * l * 0.5 + wob(r, 6), y + sin(a) * l * 0.5], [x + cos(a) * l, y + sin(a) * l]], 2.6, r.f() < 0.5 ? t * 0.86 : hell(t, 0.07)); }
    for (const [x0, y0, x1, y1] of [[0, 0.34, 1, 0.34], [0.58, 0, 0.58, 1]]) { const P = Array.from({ length: 33 }, (_, i) => [(x0 + (x1 - x0) * i / 32) * S + (i % 32 ? wob(r, 4) : 0), (y0 + (y1 - y0) * i / 32) * S + (i % 32 ? wob(r, 4) : 0)]); strich(g, P.map(p => [p[0] + 3, p[1] + 3]), 7, t * 0.84, 0); strich(g, P, 3.4, hell(t, 0.1), 0); }
    for (let i = 0; i < 8; i++) { let x = r.f() * S, y = r.f() * S; const w = 180 + r.f() * 240, z = t * 0.56; for (let q = 0; q < w;) { const l = 22 + r.f() * 46, m = max(4, l / 7 | 0), P = Array.from({ length: m + 1 }, (_, k) => [x + q + k * l / m, y + (k % 2 ? -1 : 1) * (4 + r.f() * 8) + (r.f() < 0.16 ? -14 : 0)]); strich(g, P, 3.2, z, 0); q += l + 13; } }
    for (let i = 0; i < 3; i++) { const x = r.f() * S, y = r.f() * S, R = 56 + r.f() * 26, a = r.f() * 6; rund(g, x, y, R * 1.2, q => { q.globalAlpha = 0.5; q.lineCap = 'round'; for (const [z, w, b] of [[1, 8, 4.9], [0.93, 3.4, 5.8], [1.05, 3, 3]]) { q.strokeStyle = g8(t * 0.62); q.lineWidth = w; q.beginPath(); q.arc(0, 0, R * z, a, a + b); q.stroke(); } }); } for (let i = 0;
      i < 5; i++) { const x = r.f() * S, y = r.f() * S, R = 9 + r.f() * 21; blob(g, r, x, y, R, 0.1, 13, 0.55); for (let k = 0; k < 7; k++) { const a = r.f() * TAU, d = R * (1.3 + r.f() * 1.5); blob(g, r, x + cos(a) * d, y + sin(a) * d, 2.6 + r.f() * 4, 0.12, 7); } } for (let i = 0; i < 4; i++) riss(g, r, r.f() * S, r.f() * S, r.f() * 6, 60 + r.f() * 60, 3.4, t * 0.5, hell(t, 0.08), 0);
  },
  /** Schieferplatten in Reihen wie auf einem alten Dach. o: tone, n Reihen */
  schiefer(g, r, o) {
    const T = o.tone ?? 0.34, n = o.n ?? 8, h = S / n, m = max(2, Math.round(n * 0.75)), w = S / m; g.fillStyle = g8(0.05); g.fillRect(0, 0, S, S);
    for (let i = n; i >= -2; i--) for (let j = 0; j < m; j++) { const e = ((i % n) + n) % n, q = new Rng((o.seed ?? 7) * 977 + e * 131 + j * 17 + 1); q.f(); const t = T + wob(q, 0.13), x = (j + (e % 2) / 2 + 0.5) * w, y = i * h, a = w / 2 - 2.5, H = h * 1.34 + wob(q, 13), V = q.f(), L = [[-a, 0], [a, 0], [a, H * 0.72]];
      for (let k = 1; k < 7; k++) { const u = 1 - k / 7 * 2; L.push([a * u + wob(q, 5), H * (0.99 - 0.19 * abs(u) ** 2.6) + wob(q, 9) - (V < 0.16 && k > 3 ? 26 : 0)]); } L.push([-a, H * 0.72]);
      for (const dx of [-S, 0, S]) { if (x + dx < -w || x + dx > S + w) continue; g.save(); g.translate(x + dx, y); form(g, L.map(p => [p[0] + 3, p[1] + 8]), 0.04, false); form(g, L, hell(t, 0.13), false); form(g, L.map(p => [p[0] * 0.985, p[1] - 4.5]), t, false); g.beginPath(); L.forEach((p, k) => k ? g.lineTo(p[0] * 0.97, p[1] - 6) : g.moveTo(p[0] * 0.97, p[1] - 6)); g.clip();
        const z = new Rng(e * 71 + j * 7 + 3); z.f(); for (let k = 0; k < 4; k++) { const Y = H * (0.3 + 0.18 * k) + wob(z, 14), P = Array.from({ length: 7 }, (_, s) => [-a + s * a / 3, Y + 5 * sin(s * 1.3 + k * 2 + z.f() * 2)]); g.fillStyle = g8(k % 2 ? t * 0.8 : hell(t, 0.05)); g.beginPath(); P.forEach((p, s) => s ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]));
        for (let s = 6; s >= 0; s--) g.lineTo(P[s][0], P[s][1] + 3 + 2.6 * sin(s / 6 * PI)); g.fill(); } if (V > 0.8) { g.strokeStyle = g8(0.05); g.lineWidth = 4; g.beginPath(); g.moveTo(wob(z, a), H); g.lineTo(wob(z, a), H * 0.75); g.lineTo(wob(z, a), H * 0.5); g.lineTo(wob(z, a * 1.4), H * 0.3); g.stroke(); } g.restore();
        if (V > 0.34 && V < 0.42) { g.fillStyle = g8(0.04); g.beginPath(); g.arc(x + dx, y + H * 0.62, 5.5, 0, 7); g.fill(); } } }
    for (let i = 0; i < 9; i++) { const x = r.f() * S, y = r.int(0, n) * h + h * 0.33; for (let k = 0; k < 8; k++) blob(g, r, x + wob(r, 80), y + wob(r, 17), 5 + r.f() * 9, k % 2 ? T * 0.55 : hell(T, 0.16), 8, 0.7); } for (let i = 0; i < 3; i++) hof(g, r.f() * S, r.f() * S, 170, T * 0.35, 0.36);
  },
  /** Mosaik aus kleinen Steinen: Kreise um ein Auge, in den Ecken Schädel. o: a heller, b dunkler Stein, fuge */
  mosaik(g, r, o) {
    const A = o.a ?? 0.76, B = o.b ?? 0.24, F = o.fuge ?? 0.09, n = 30, h = S / n, M = S / 2; g.fillStyle = g8(F); g.fillRect(0, 0, S, S); const fehlt = Array.from({ length: 3 }, () => [r.f() * S, r.f() * S, 34 + r.f() * 26]); const weg = (x, y) => fehlt.some(([a, b, R]) => { const d = hypot((x - a + S * 1.5) % S - M, (y - b + S * 1.5) % S - M); return d < R; });
    const stein = (x, y, a, w, l, u) => { if (weg(((x % S) + S) % S, ((y % S) + S) % S)) return; const t = u + wob(r, 0.13), q = 0.86 + r.f() * 0.08; rund(g, x, y, w + l, z => { z.rotate(a + wob(r, 0.1)); const W = w / 2 * q, L = l / 2 * q, P = [[-W, -L + wob(r, 3)], [W + wob(r, 2), -L], [W, L + wob(r, 3)], [-W + wob(r, 2), L]]; form(z, P, t * 0.62, false);
      form(z, P.map(p => [p[0] * 0.9 - 1, p[1] * 0.88 - 1.5]), t, false); }); };
    // Ecken: Schuppenreihen, darin je ein Viertel der Schädelscheibe
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = (j + 0.5) * h, y = (i + 0.5) * h, d = hypot(x - M, y - M), e = hypot(min(x, S - x), min(y, S - y)); if (d < M * 0.93 || e < 122) continue; stein(x, y, 0, h, h, (i + j) % 4 < 2 ? A * 0.72 : B * 1.15); }
    const ring = (cx, cy, R, l, u) => { const k = Math.round(TAU * R / 33); for (let i = 0; i < k; i++) { const a = (i + 0.5) / k * TAU; stein(cx + cos(a) * R, cy + sin(a) * R, a + PI / 2, TAU * R / k, l, typeof u === 'function' ? u(a, i) : u); } };
    for (const [R, l, u] of [[112, 26, B], [84, 26, A]]) ring(0, 0, R, l, u); rund(g, 0, 0, 90, q => { q.fillStyle = g8(B * 0.8); q.beginPath(); q.arc(0, 0, 68, 0, 7); q.fill(); schaedel(q, r, 56, hell(A, 0.08), F * 0.6, { riss: true }); });
    ring(M, M, 462, 32, B); ring(M, M, 430, 30, (a, i) => i % 2 ? A : B * 1.3); ring(M, M, 398, 30, B); for (const [R, z] of [[366, 0], [335, 1], [304, 2], [273, 3]]) ring(M, M, R, 30, a => sin(a * 12 + z * 0.9) > 0 ? A : (A + B) * 0.42); ring(M, M, 242, 30, B); ring(M, M, 211, 30, A * 0.92);
    // Das Auge: Lidspalt aus hellen Steinen, Iris in Strahlen, schwarze Pupille
    const lid = x => 128 * max(0, 1 - (x / 196) ** 2); for (let y = -186; y <= 186; y += 26) for (let x = -186; x <= 186; x += 27) { const d = hypot(x, y); if (d > 194 || d < 100) continue; stein(M + x, M + y, 0, 27, 26, abs(y) < lid(x) - 8 ? hell(A, 0.14) : abs(y) < lid(x) + 18 ? B * 0.6 : (A + B) * 0.5); } ring(M, M, 86, 27, B * 0.7);
      ring(M, M, 60, 25, (a, i) => i % 2 ? A : (A + B) / 2); rund(g, M, M, 60, q => { q.fillStyle = g8(0.05); q.beginPath(); q.arc(0, 0, 45, 0, 7); q.fill(); q.fillStyle = g8(0.95); q.beginPath(); q.ellipse(-15, -17, 11, 8, -0.6, 0, 7); q.fill(); });
    for (const [x, y, R] of fehlt) { blob(g, r, x, y, R * 0.92, F * 1.5, 14, 0.4); for (let k = 0; k < 6; k++) blob(g, r, x + wob(r, R * 1.3), y + wob(r, R * 1.3), 4 + r.f() * 6, F * (1 + r.f() * 2.4), 7, 0.5); } for (let i = 0; i < 4; i++) hof(g, r.f() * S, r.f() * S, 130 + r.f() * 90, F, 0.3);
  },
});
/** Textur holen. rep: Wiederholungen [x, y] nur über uv der Fläche steuern */
export function texture(name, o = {}) {
  const key = name + JSON.stringify(o); if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = S; DRAW[name](c.getContext('2d'), new Rng(o.seed ?? 7), o);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.minFilter = THREE.LinearMipmapLinearFilter; cache.set(key, t); return t;
}
/** Eigene Oberfläche einer Karte oder eines Spiels anmelden: zeichne(g, r, o) malt S × S Punkte (1024), r ist ein Rng, sie muss kacheln. Danach wie jede andere über texture(name, o) */
export function eigen(name, zeichne) { DRAW[name] = zeichne; }
