// Register ziehen, dann die beleuchteten Tasten drücken, den Wurm wegschlagen
export default async function (g, h) {
  const { v3, bild, hand, knopf, me, zug, V } = h, t = g.team(me), k0 = g.teams[t].indexOf(me), C = g.plan[g.nr[t]], x = g.X[t], w = g.W_[t], ab = v3(0, -1, -0.3).normalize(), Z = v3(0, 0, -1);
  if (w && g.t - w.t0 > 0.5) { const p = g._wp(t); await zug('R', p.clone().add(v3(0.3, 0.2, 0.2)), p, 0.12, Z); await V.warte(0.15); return; }
  if (C.reg >= 0 && g.reg[t] !== C.reg && (C.reg >> 1) === k0) { const p = g._rp(t, C.reg); hand('R', p, Z); await bild(); await bild(); knopf('R', 1, 'squeeze'); await bild(); await bild(); await zug('R', p, p.clone().add(v3(0, 0, 0.26)), 0.25, Z); knopf('R', 0, 'squeeze'); await V.warte(0.1); return; }
  const K = [0, 1, 2].map(k => k + k0 * 3).filter(k => C.m >> k & 1), o = [-0.82, -0.62, -0.42, 0.42, 0.62, 0.82], n = g.nr[t], los = C.reg < 0 || g.reg[t] === C.reg; const setz = y => { hand('R', v3(x + o[K[K.length - 1]], y, -0.62), ab); hand('L', K.length > 1 ? v3(x + o[K[0]], y, -0.62) : v3(x + (k0 ? 0.3 : -1), 1.3, -0.3), ab); };
  setz(1.35); await V.warte(0.12); if (!los) return bild(); setz(1.05); for (let q = 0; q < 60 && g.nr[t] === n && !g.W_[t]; q++) await bild(); setz(1.35); await bild();
}
