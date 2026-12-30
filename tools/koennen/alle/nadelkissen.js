// Zieht eine Nadel aus dem Kissen, wartet auf die leuchtende Stelle und sticht von vorn hinein. Reißt sich mit links Nadeln aus Brust und rechtem Arm.
export default async function (g, h) {
  const { v3, hand, knopf, bild, w, me, rig, V } = h, vor = w(0, -0.25, -1).sub(w(0, 0, 0)).normalize(), D = g.D[me], ruhL = () => hand('L', w(-0.25, 1.05, -0.3), vor);
  const e = g.Na[me].find(e => e.teil !== 0 && e.o); if (e && g.Na[me].length > 1) { const p = e.o.clone().addScaledVector(e.n, 0.22); knopf('L', 0, 'squeeze'); hand('L', p, vor); await bild(); await bild(); knopf('L', 1, 'squeeze'); await bild(); await bild(); await h.zug('L', p, p.clone().addScaledVector(e.n, 0.3), 0.18, vor); await bild(); knopf('L', 0, 'squeeze'); ruhL(); return bild(); }
  ruhL(); if (!g.hat[me].R) { const k = w(0.34, 1.03, -0.3); knopf('R', 0, 'squeeze'); hand('R', k, vor); await V.warte(0.22); knopf('R', 1, 'squeeze'); await bild(); await bild(); await bild(); return; }
  const A = w(0.1, 1.3, -0.2); hand('R', A, vor); await bild(); await bild(); const it = rig.R.item; if (!it) return bild(); const s = g.plan.find(p => { const u = g.aktiv(me, p); return u > 0.12 && u < 0.85; }); if (!s) return bild();
  const ziel = () => D.o.localToWorld(g._ort(me, s, v3())), off = it.localToWorld(v3(0, 0, -0.115)).sub(A), n = vor.clone().negate(), t0 = h.jetzt(); for (;;) { const u = (h.jetzt() - t0) / 0.26; hand('R', ziel().sub(off).addScaledVector(n, u < 0.4 ? 0.12 : 0.12 - (u - 0.4) * 0.3), vor); await bild(); if (u > 1 || !g.hat[me].R) break; } await V.warte(0.12);
}
