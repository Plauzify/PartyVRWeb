// Am Seil: greifen, ziehen, loslassen. In der Luft: beide Hände zum Fleisch
export default async function (g, h) {
  const { v3, bild, hand, knopf, me, zug } = h, t = g.team(me), Z = g.Z[t], e = t ? 1 : -1, V = v3(-e, 0, 0), o = g.sitz[me].position;
  if (g.zieher(t) === me) { h.kopfHoch(h.L0); if (Z.ph !== 'zieh' || g.t - Z.t0 < 0.4) { knopf('R', 0, 'squeeze'); return bild(); } const p = g.griff(me).addScaledVector(V, -0.06); knopf('R', 0, 'squeeze'); hand('R', p, V); await bild(); await bild(); knopf('R', 1, 'squeeze'); await bild(); await zug('R', p, p.clone().add(v3(0, -0.78, 0)), 0.7, V); await h.V.warte(0.1); knopf('R', 0, 'squeeze'); return bild(); }
  h.kopfHoch(Z.ph === 'flug' ? h.L0 : h.L0 - (g.E[g.zieher(t)].s.z > 0.4 || Z.ph === 'fall' ? 0.35 : 0)); if (Z.ph !== 'flug') { knopf('L', 0, 'squeeze'); knopf('R', 0, 'squeeze'); return bild(); }
  const L = g.F.map((f, n) => n).filter(n => { const f = g.F[n], p = g.hort(n, v3()); return f.wer < 0 && f.da < g.t && Math.sign(f.z) === g.ez(me) && Math.abs(f.x - o.x) < 0.95 && p.y - o.y < 2.3 && p.y - o.y > 0.6; }).sort((a, b) => g.F[b].a - g.F[a].a); ['L', 'R'].forEach((s, k) => { const n = L[k], d = v3(-e, 0.8, 0).normalize(); if (g.F.some(f => f.wer === me && f.h === s) || n === undefined) return; hand(s, g.hort(n, v3()).addScaledVector(d, -0.06), d); knopf(s, 1, 'squeeze'); }); return bild();
}
