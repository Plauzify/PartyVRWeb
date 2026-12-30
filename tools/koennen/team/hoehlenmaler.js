// Erste Runde: das geheime Motiv in die Luft malen
export default async function (g, h) {
  this.l0 ??= 'erster Aufruf ' + g.t.toFixed(1);
  const { rig, knopf, hand, bild, me } = h, t = g.team(me), B = g.B[t]; if (g.maler(t) !== me || B.fertig || g.t < B.ab) return bild(); if (this.nr === B.nr) return bild(); const { MOTIVE } = await import('/src/spiele/team/_mgt2motive.js');
  const vor = g.td(t, 0, 0, -1), sp = rig.R, wo = (x, y) => g.tw(t, -0.42 * g.m + x * 0.6, 1.38 + y * 0.6, -0.66), an = async p => { for (let k = 0; k < 2; k++) { hand('R', p.clone().add(this.ab ?? h.v3()), vor); await bild(); const r = g.spitze(sp, h.v3(0, 0, -0.138)).p; (this.ab ??= h.v3()).add(p.clone().sub(r)); } };
  for (const z of MOTIVE[B.k].z) { knopf('R', 0); await an(wo(...z[0])); await bild(); knopf('R', 1); for (let i = 1; i < z.length; i++) { const [a, b] = [z[i - 1], z[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l * 9)); for (let k = 1; k <= n; k++) { hand('R', wo(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n).add(this.ab), vor); await bild(); await bild(); } if (B.fertig) break; } knopf('R', 0); await bild(); if (B.fertig) break; }
  this.nr = B.nr; this.n = (this.n ?? 0) + 1;
}
