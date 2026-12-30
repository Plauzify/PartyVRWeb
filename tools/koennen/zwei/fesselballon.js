// Schütze: auf die Hülle zielen, feuern, stopfen. Flicker: Loch flicken, sonst heizen
export default async function (g, h) {
  const { v3, bild, hand, knopf, me } = h, t = g.team(me), e = t ? -1 : 1, O = g.O[t].o, W = (x, y, z) => O.localToWorld(v3(x, y, z)), vor = v3(0, 0, -e), F = g.F[t].s, offen = g.lo[t].filter(l => !l.zu), s = g.schuetze(me), heiz = F.h < (s ? 3 : 9) && !(offen.length && F.w > 0.6 && !s);
  if (s) { const H = W(-0.28, 1.3, -0.35), z = g.O[1 - t].o.localToWorld(v3(0, 6.4, 0)); hand('R', H, z.sub(H).normalize()); if (g.lad[me]) { await bild(); await bild(); knopf('R', 1); await bild(); await bild(); knopf('R', 0); } else if (!heiz) { const M = H.clone().addScaledVector(z, 0.62).add(v3(0, 0.05, 0)); knopf('L', 0, 'squeeze'); hand('L', M.addScaledVector(vor, -0.06), vor); await h.V.warte(0.35); } }
  else if (offen.length) { const l = offen[0], p = g.lochOrt(t, l), H = W(0.45 + 0.25 * Math.sin(l.a), 1.72, 0.05 + 0.2 * Math.cos(l.a)), d = p.clone().sub(H), n = d.length(); d.normalize(); hand('R', H.addScaledVector(d, n - 1.92), d); }
  if (heiz) { if (g.halt_?.L?.n !== 'kette') { knopf('L', 0, 'squeeze'); hand('L', W(0, 1.98, -0.04), vor); await bild(); await bild(); knopf('L', 1, 'squeeze'); await bild(); } hand('L', W(0, 1.78, -0.04), vor); } else knopf('L', 0, 'squeeze'); return bild();
}
