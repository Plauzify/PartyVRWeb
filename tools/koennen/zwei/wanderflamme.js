// Legen: Rohr nehmen, drehen, einsetzen. Blasen: nur pumpen, wenn genug Rohr liegt.
export default async function (g, h) {
  const { v3, bild, hand, knopf, me, zug, V } = h, t = g.team(me), Z = v3(0, 0, -1), L = g.pfad(t);
  if (g.teams[t][1] === me) { const gr = () => g._griff(t, g.S_[t].s.a); if (!(L.ganz || L.length - g.S_[t].s.f > 1.3)) return V.warte(0.1); hand('R', gr(), Z); await bild(); await bild(); knopf('R', 1, 'squeeze'); await bild(); await bild(); const o = gr(), hoch = o.clone().setY(1.22), tief = o.clone().setY(0.76); await zug('R', o, hoch, 0.2, Z); await zug('R', hoch, tief, 0.2, Z); return; }
  if (L.ganz) return V.warte(0.1); const S = g._suche(g.B_[t], g.R_[t], L.length ? L.ende : { x: -1, y: g.B_[t].ein, d: 0 }); if (!S) return V.warte(0.1); const z = S[0], a = g._lp(t, z.a), p = g._fp(t, z.c).add(v3(0, 0, 0.1)); knopf('R', 0, 'squeeze'); hand('R', a, Z); await bild(); await bild(); knopf('R', 1, 'squeeze'); await V.warte(0.35); for (let q = 0; q < z.k; q++) { knopf('R', 1); await bild(); await bild(); knopf('R', 0); await bild(); await bild(); } await zug('R', a, p, 0.25, Z); await bild(); knopf('R', 0, 'squeeze'); await V.warte(0.2);
}
