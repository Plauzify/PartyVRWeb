// Dem Partner schicken, was er ruft, und Angekommenes einsetzen
export default async function (g, h) {
  const { v3, hand, knopf, bild, me, V } = h, Z = v3(0, 0, -1), s = g.sch[me], j = g.partner(me), nimm = async p => { hand('R', p, v3(0, -0.5, -0.8)); knopf('R', 0, 'squeeze'); await V.warte(0.1); knopf('R', 1, 'squeeze'); await V.warte(0.12); return g.tr[me].R; }, leg = async p => { hand('R', p, Z); await V.warte(0.15); knopf('R', 0, 'squeeze'); await V.warte(0.25); };
  if (!s.zu) { const e = g.korb[me].findIndex(q => g.braucht(me).some((k, n) => k === q.k && !s.da[n])); if (e >= 0) { const w = await nimm(g._korb(me, e)); if (!w) return; const n = g.braucht(me).findIndex((k, n) => k === +w[1] && !s.da[n]); if (n < 0) { knopf('R', 0, 'squeeze'); return bild(); } return leg(g.w(me, (n - 1) * 0.27, 1.36, -0.79)); } }
  const k = g._fehlt(j); if (k === null || g.t < 1.5) return bild(); const e = g.regal[me].indexOf(k); if (e < 0) return bild(); if (await nimm(g._reg(me, e))) await leg(g._mund(me));
}
