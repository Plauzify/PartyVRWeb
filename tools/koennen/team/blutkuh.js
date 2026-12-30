// Abwechselnd melken oder beide Hörner halten und mitgehen
export default async function (g, h) {
  const { v3, hand, knopf, bild, zug, me } = h, t = g.team(me);
  if (g.amt(me) === 0) { const k = this.k = ((this.k ?? -1) + 1) % 4, s = k % 2 ? 'R' : 'L', p = g._zitze(t, k).add(v3(0, -0.05, 0.02)), d = v3(0, -0.2, -1); hand(s, p, d); knopf(s, 0, 'squeeze'); await bild(); await bild(); knopf(s, 1, 'squeeze'); await bild(); await bild(); await zug(s, p, p.clone().add(v3(0, -0.13, 0)), 0.14, d); knopf(s, 0, 'squeeze'); return bild(); }
  const d = v3(1, 0.1, 0); hand('L', g._horn(t, -1), d); hand('R', g._horn(t, 1), d); if (!g.horn.L || !g.horn.R) { this.an = !this.an; for (const s of ['L', 'R']) if (!g.horn[s]) knopf(s, this.an, 'squeeze'); await bild(); } await bild();
}
