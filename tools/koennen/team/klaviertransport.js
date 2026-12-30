// Hand über Hand nachgeben, der Bot gleicht aus. Unten auf einen Herrn warten und loslassen.
export default async function (g, h) {
  if (!this.an) { this.an = 1; g.on('hin', d => { if (d.t === g.team(h.me)) h.V.log.push(`${g.t.toFixed(0)}s ${d.a}`); }); } this.u = +g._lage(g.team(h.me)).u.toFixed(1);
  const { v3, hand, knopf, bild, me } = h, t = g.team(me), r = g.r[me], L = g._lage(t), w = (x, y, z) => g.w(me, x, y, z), sx = g._sx(me), d = v3(0, 0.2, -1); if (g.K[t].weg > g.t) { hand('R', w(sx, 1.1, -0.42), d); knopf('R', 0, 'squeeze'); await bild(); await bild(); knopf('R', 1, 'squeeze'); return bild(); }
  if (L.u < 1.6) { const x = g.S[t].position.x + g.K[t].x; if (g.leuteP.some(q => { const o = !g.tote.has(q.id) && g._herr(q, g.t + 0.6); return o && Math.abs(o.x - x) < 0.4; })) { knopf('L', 0, 'squeeze'); knopf('R', 0, 'squeeze'); await h.V.warte(0.9); } return bild(); }
  const B = [[6.3, 1], [4.5, -1], [2.75, 1]].find(([y]) => L.u + 0.8 > y - 0.3), k = g.teams[t].indexOf(me) ? 1 : -1, soll = B && L.u < B[0] + 1.6 ? -B[1] * 0.82 : 0, j = g.r[g.partner(me)].l, z = j + k * soll, v = Math.max(-0.5, Math.min(0.9, (z - r.l) * 1.6 + 0.25)), s = this.s = this.s === 'L' ? 'R' : 'L', o = s === 'L' ? 'R' : 'L', y0 = v > 0 ? 1.0 : 1.45;
  hand(s, w(sx, y0, -0.42), d); await bild(); await bild(); knopf(s, 1, 'squeeze'); await bild(); await bild(); knopf(o, 0, 'squeeze'); const t0 = h.jetzt(); let e = 0; while (e < 0.42) { e = h.jetzt() - t0; hand(s, w(sx, y0 + v * e * 0.9, -0.42), d); await bild(); }
}
