// Griff reißen, dann den eigenen Kreisel mit der Peitsche antreiben
export default async function (g, h) {
  const { v3, hand, knopf, bild, w, me, V, zug } = h; if (!g.alive[me]) return bild(); const K = g.K[me]; if (K.an && K.spin > 0.75) return bild(); const f = w(0, 0, -1).sub(w(0, 0, 0)); hand('L', w(-0.3, 1, -0.2), f);
  if (!K.an) { const a = w(0, 1.0, -0.5).add(v3(0, 0.01, 0)).addScaledVector(f, -0.06); hand('R', a, f); await bild(); await bild(); knopf('R', 1, 'squeeze'); await bild(); await bild(); await zug('R', a, a.clone().addScaledVector(f, -0.42).add(v3(0, 0.15, 0)), 0.16, f); knopf('R', 0, 'squeeze'); return V.warte(0.3); }
  const A = w(0.28, 1.62, 0.02), p = g._ort(me, v3()); p.y += 0.12; const d = p.clone().sub(A).normalize(), hoch = v3(0, 1, 0).addScaledVector(d, 0.1).normalize(); await zug('R', A.clone().add(v3(0, 0.05, 0)), A, 0.3, hoch); await zug('R', A, A.clone().addScaledVector(d, 0.42), 0.16, k => hoch.clone().lerp(d, Math.min(1, k * 1.5)).normalize()); await V.warte(0.35);
}
