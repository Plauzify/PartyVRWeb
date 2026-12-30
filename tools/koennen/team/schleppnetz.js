// Pinne halten, zum nächsten Fang fahren, dann neben den Partner und am Ring ziehen
export default async function (g, h) {
  const { v3, hand, knopf, bild, zug, me } = h, t = g.team(me), s = g.s[me], o = g.sitz[me], W = (x, y, z) => o.localToWorld(v3(x, y, z)), vor = () => v3(-Math.sin(s.a), 0, -Math.cos(s.a)), j = g.partner(me), p = g.s[j];
  if (g._bereit(t)) { s.gas = 0; const a = v3(-0.3, 1.02, -0.36); hand('L', W(a.x, a.y, a.z), vor()); knopf('L', 0, 'squeeze'); await bild(); await bild(); knopf('L', 1, 'squeeze'); await bild(); await bild(); for (let k = 0; k <= 10; k++) { hand('L', W(a.x, a.y, a.z + 0.034 * k), vor()); await bild(); } knopf('L', 0, 'squeeze'); return bild(); }
  const G = g.griffe; if (!G.h) { hand('R', W(0.27 + s.ruder * 0.16, 0.98, -0.34 - (s.gas - 0.4) * 0.2), vor()); knopf('R', 0, 'squeeze'); await bild(); await bild(); knopf('R', 1, 'squeeze'); await bild(); await bild(); if (!G.h) return; }
  const L = g.fang(t), q = L.length > 1 ? null : g.D.filter(q => q.t === null && q.bis < g.t).sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z))[0], z = q ? g._wo(q) : v3(p.x, 0, p.z), a = Math.atan2(-(z.x - s.x), -(z.z - s.z)) - s.a, w = Math.atan2(Math.sin(a), Math.cos(a)), r = Math.max(-1, Math.min(1, -w * 1.4)), gas = q ? 0.9 : g._weite(t) < 3.4 ? 0 : 0.7;
  hand('R', W(G.a.x + (r - G.r) * 0.16, G.a.y, G.a.z - (gas - G.g) * 0.2), vor()); await bild(); void zug;
}
