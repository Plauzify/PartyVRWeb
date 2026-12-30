// Schwamm über das dickste Blut, ausdrücken, dann mit dem Abzieher nach unten
export default async function (g, h) {
  const { v3, hand, knopf, w, me, zug, bild } = h, f = w(0, 0, -1).sub(w(0, 0, 0)), S = g.S[me], an = (x, y, z) => w(x - 0.84, y + 0.78, -0.66 + z), B = g.B[me].b; this.n = (this.n ?? 0) + 1;
  if (S.voll > 0.85) { hand('R', g.eimer[me].clone().setY(1.0), f); await bild(); await bild(); knopf('R', 1); for (let k = 0; k < 24; k++) await bild(); knopf('R', 0); return; } const Z = new Array(7).fill(0), D = new Array(7).fill(0); for (let k = 0; k < B.length; k += 5) { const c = (k % 112) / 16 | 0; if (B[k] > 0.33) D[c] += 1; else if (B[k] > 0) Z[c] += 1; }
  if (this.n % 3) { const c = D.indexOf(Math.max(...D)), x = c * 0.24 + 0.12; hand('L', w(-0.35, 1.0, -0.2), f); for (const [q, y0, y1] of [[-0.06, 1.08, 0.08], [0.07, 0.08, 1.08]]) await zug('R', an(x + q, y0, 0.09), an(x + q, y1, 0.09), 0.45, f); } else { const c = Z.indexOf(Math.max(...Z)), x = c * 0.24 + 0.12; hand('R', w(0.35, 1.0, -0.2), f); await zug('L', an(x, 1.12, 0.215), an(x, 0.0, 0.215), 0.45, f); hand('L', an(x, 0.2, 0.45), f); await bild(); } void v3;
}
