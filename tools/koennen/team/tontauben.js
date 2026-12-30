// Teller nehmen und ruhig hinausschleudern, oder schießen und nachladen
export default async function (g, h) {
  const { v3, hand, knopf, bild, zug, me, V } = h, w = (x, y, z) => g.w(me, x, y, z);
  if (g.amt(me) === 0) { const p = w(-0.36, 0.94, -0.3), d = v3(0.15, 0.5, -1).normalize(); hand('L', p, v3(0, -0.6, -0.7)); await bild(); await bild(); knopf('L', 1, 'squeeze'); await bild(); await bild(); const a = w(-0.3, 1.1, 0.1); await zug('L', p, a, 0.2, d); let los = false; await zug('L', a, a.clone().addScaledVector(d, 0.8), 0.2, d, k => { if (k > 0.7 && !los) { los = true; knopf('L', 0, 'squeeze'); } }); await V.warte(0.8); return; }
  if (g.lauf[me] <= 0) { hand('R', w(0.2, 1.2, -0.25), v3(0, 0.95, -0.2)); return V.warte(0.15); } const a = w(0.12, 1.4, -0.25), f = g.F.filter(f => !f.weg && g.t - f.t0 > 0.3 && g._wo(f).y > -3)[0]; if (!f) return bild(); for (let k = 0; k < 6; k++) { const l = g._wo(f).distanceTo(a); hand('R', a, g._wo(f, g.t + 0.03 + l / 55).sub(a.clone().add(v3(0, 0.055, 0))).normalize()); await bild(); } knopf('R', 1); await bild(); await bild(); knopf('R', 0); await V.warte(0.25);
}
