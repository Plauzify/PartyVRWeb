/** Zwerg: Seil schießen, im Kreis laufen, über die Welle springen. Riese: zuschlagen, Seile reißen, stampfen. */
export default async function (g, h) {
  const { rig, v3, hand, knopf, bild, zug, gehe, blick, me, P, V, Z } = h, m = g.mitte;
  if (g.solo === me) {
    const L = g.wache.map(j => [j, g.ort(j)]).sort((a, b) => a[1].distanceTo(m) - b[1].distanceTo(m)); if (!L.length) return bild(); const [j, o] = L[0], c = rig.head, y = Math.atan2(-(o.x - c.x), -(o.z - c.z)); blick(y, -0.6); gehe(o.x * 0.2, o.z * 0.2); await bild(); const vor = v3(-Math.sin(y), 0, -Math.cos(y)), s = 'R', auf = c.clone().addScaledVector(vor, 2.5).setY(5);
    if (o.distanceTo(v3(c.x, 0, c.z)) < 5.3) { hand(s, auf, vor.clone().setY(0.5)); await V.warte(0.22); const q = g.ort(j).setY(0.5).addScaledVector(vor, -0.5); await zug(s, auf, q, 0.2, k => vor.clone().setY(0.5 - k)); await V.warte(0.12); return; }
    const r = g.dreier.find(k => g.an[k]); if (r !== undefined) { const e = g._ende(r).lerp(P.leute.handAt(r, 'R'), 0.3), d = e.clone().sub(c).setY(0).normalize(); hand(s, e, d); await V.warte(0.1); knopf(s, 1, 'squeeze'); await V.warte(0.08); await zug(s, e, e.clone().addScaledVector(d, -1.5).add(v3(0, 2, 0)), 0.2, d); await V.warte(0.05); knopf(s, 0, 'squeeze'); return; }
    const y0 = h.L0; h.kopfHoch(y0); await V.warte(0.15); for (let k = 0; k < 10; k++) { h.kopfHoch(y0 - 0.05 * k); await bild(); } await V.warte(0.2); h.kopfHoch(y0); await V.warte(0.3); return;
  }
  if (!g.da(me)) return bild(); const f = rig.feet, w = Math.atan2(f.x - m.x, f.z - m.z), dir = g.netto ? Math.sign(g.netto) : g.gs, R = g.an[me] ? g._laenge(me) - 0.4 : 8, z = v3(m.x + Math.sin(w + 0.4 * dir) * R, 0, m.z + Math.cos(w + 0.4 * dir) * R); for (const u of g.ruinen) if (Math.hypot(z.x - u.x, z.z - u.z) < 1.7) z.multiplyScalar(0.8); gehe(z.x, z.z);
  const W = g.st0; if (W && !W.h[me] && f.setY(0).length() - 3 - (g.t - W.t) * 8.5 < 2) { const a = rig.head; for (const e of [0, 0.15, 0.3, 0.45]) { hand('L', a.clone().add(v3(-0.2, -0.5 + e, -0.2)), Z); hand('R', a.clone().add(v3(0.2, -0.5 + e, -0.2)), Z); await bild(); } return; }
  const c = rig.head, d = v3(m.x, 1.5, m.z).sub(c).normalize(), p = c.clone().add(v3(0, -0.2, 0)).addScaledVector(d, 0.35); d.y += 0.03; hand('R', p, d); hand('L', p.clone().addScaledVector(d, 0.2), d); await bild(); if (!g.an[me] && (g.nach[me] ?? 0) < g.t) { await bild(); knopf('R', 1); await V.warte(0.06); knopf('R', 0); }
}
