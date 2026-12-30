// Greift abwechselnd nach Beutel, Münze und Krone, zieht zurück und reißt am Ring des Nachbarn. Bei nur einer Faser wartet er.
export default async function (g, h) {
  const { v3, hand, knopf, bild, w, me, V } = h, s = g.S[me], vor = v3(0, -0.15, -1), Z = -0.33; if (s.ab) { hand('R', w(0.2, 1.2, -0.2), vor); }
  if (s.zuege > 0 && g.t - s.zt > 2 && g.t > 3) { const r = w(-0.43, 1.27, -0.27); hand('L', r, vor); await bild(); await bild(); knopf('L', 1, 'squeeze'); await bild(); await bild(); await h.zug('L', r, r.clone().add(v3(0, -0.24, 0)), 0.18, vor); knopf('L', 0, 'squeeze'); await bild(); hand('L', w(-0.3, 1.1, -0.15), vor); }
  if (s.ab || s.lieg || s.faellt || s.fas < 2) return bild(); const D = s.dinge.filter(o => o.wo === 'wanne' && o.m.visible).sort((a, b) => b.k - a.k), o = s.fas === 3 ? D[0] : D.at(-1); if (!o) return bild();
  const a = w(0, 0.92, Z + 0.2), z = o.m.getWorldPosition(v3()).add(v3(0, 0.02, 0.04)); hand('R', a, vor); await V.warte(0.15); await h.zug('R', a, z, 0.22, vor); await bild(); await bild(); knopf('R', 1, 'squeeze'); await bild(); await bild(); await h.zug('R', z, a, 0.2, vor); await bild(); await bild(); knopf('R', 0, 'squeeze'); await V.warte(0.15);
}
