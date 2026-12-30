// Beide Plätze: den Spiegel auf die Winkelhalbierende stellen, bei Gefahr das Tuch ziehen
export default async function (g, h) {
  const { v3, bild, hand, knopf, me, zug } = h, t = g.team(me), e = t ? 1 : -1, k = g.teams[t].indexOf(me), S = g.S_[t], O = v3(0, 1, 0);
  if (!k) { const H = g.licht(e).clone().setY(1.12), n = (S.m2 ?? v3(e * 1.25, 1.4, 0.6)).clone().sub(S.m1 ?? H).normalize().add(O).normalize(); hand('R', H.addScaledVector(n, -0.08), n); }
  else { const v = g.V.filter(v => !v.weg && v.t !== t && g.t > v.t0 + 0.8).sort((a, b) => a.t0 + a.d - b.t0 - b.d)[0], H = v3(e * 1.37, 1.22, 0.68), m = S.m2 ?? H, z = v ? g.ortV(v, g.t, v3()).add(v3(0, 1.15, 0)) : v3(-e * 2, 0.4, -9), n = (S.m1 ?? v3(e * 3.4, 1.2, 0.6)).clone().sub(m).normalize().add(z.sub(m).normalize()).normalize(); hand('R', H, n); }
  if (g.t - g.tz[t] > 10.5 && g.V.some(v => !v.weg && v.t === t && g.t - v.heiss < 0.3)) { const Z = v3(0, 0.2, -1).normalize(), p = g.seil(t, k).addScaledVector(Z, -0.06); knopf('L', 0, 'squeeze'); hand('L', p, Z); await bild(); await bild(); knopf('L', 1, 'squeeze'); await bild(); await zug('L', p, p.clone().add(v3(0, -0.36, 0)), 0.25, Z); knopf('L', 0, 'squeeze'); } return bild();
}
