// Nächstes Rad aus dem eigenen Lager holen und auf die richtige Achse setzen
export default async function (g, h) {
  const { v3, hand, knopf, bild, me, V } = h, t = g.team(me), s = g.T[t], L = g._auf(t), Z = v3(0, 0, -1), k = g.teams[t].indexOf(me); if (s.wech) return bild();
  const O = L.K.map((r, a) => ({ r, a })).filter(z => !s.g.some(q => q.a === z.a) && [[1, 3], [2, 4]][k].includes(z.r)); if (!O.length) { hand('R', g.w(me, 0.2, 1.2, -0.3), Z); return bild(); } const z = O[0], e = [[1, 3], [2, 4]][k].indexOf(z.r), n = s.n;
  hand('R', g.tw(t, (k ? 1 : -1) * (e ? 0.98 : 0.5), 0.78, -0.42), Z); knopf('R', 0, 'squeeze'); await V.warte(0.12); knopf('R', 1, 'squeeze'); await V.warte(0.15); if (!g.tr[me].R) return; const p = g._ort(t, z.a); hand('R', p.clone().add(v3(0, 0, 0.13)), Z); await V.warte(0.15); const m = g.ding(me, 'R', v3()).p.sub(p); hand('R', p.clone().add(v3(0, 0, 0.13)).sub(m), Z); await V.warte(0.15); if (g.T[t].n === n) knopf('R', 0, 'squeeze'); await V.warte(0.35);
}
