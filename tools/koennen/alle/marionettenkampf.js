// Puppe neben die nächste stellen, Arme gegeneinander schwingen und mit den Handgelenken durch die Fäden schneiden
export default async function (g, h) {
  const { v3, hand, bild, me, w, jetzt } = h, z = g.P[me], q = g.players.filter(j => j !== me && g.P[j].tot <= 0).map(j => g.P[j]).sort((a, b) => Math.abs(a.p.x - z.p.x) - Math.abs(b.p.x - z.p.x))[0], d = q ? q.p.x - z.p.x : 1, zx = q ? Math.max(-0.45, Math.min(0.45, (q.p.x - Math.sign(d) * 0.36 - z.x0) / 5.6)) : 0; this.x = (this.x ?? 0) + (zx - (this.x ?? 0)) * 0.3; const t = jetzt() * 9, zz = q ? Math.max(-0.2, Math.min(0.2, (q.p.z + 2.35) / 2.6)) : 0, u = Math.sin(t);
  for (const [s, e] of [['L', -1], ['R', 1]]) hand(s, w(this.x + e * (0.2 + 0.14 * u), 1.34, -0.4 + zz), v3(e * 0.9 * u, 0.1, -1)); await bild();
}
