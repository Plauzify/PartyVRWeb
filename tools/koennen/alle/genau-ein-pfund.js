// Hackt nach Augenmaß ab, legt das Stück mit der Nebenhand auf die Waage und schlägt auf die Klingel.
export default async function (g, h) {
  const { v3, hand, knopf, bild, w, me } = h, s = g.S?.[me]; hand('L', w(-0.25, 1.15, -0.3), v3(0, 0, -1)); if (g.phase !== 'hack' || s.kl) { hand('R', w(0.25, 1.35, -0.25), w(0, 0.3, -1).sub(w(0, 0, 0))); return bild(); }
  const vor = w(0, -0.1, -1).sub(w(0, 0, 0)), fehlt = g.P.g - g.gew(me); if (g.gew(me) && fehlt < 70) { for (const y of [1.25, 1.12, 1.0, 1.25]) { hand('L', w(0.03, y, -0.68), v3(0, -0.3, -1).applyQuaternion(g.st[me].quaternion)); await bild(); await bild(); } return; }
  // Dicke am freien Ende ablesen und daraus die Länge schätzen, mit etwas Fehler
  const r = 0.062, x = Math.min(0.42, s.x + (fehlt * (0.9 + 0.2 * Math.random())) / (4300 * (r / 0.06) ** 2) + 0.012); const n = g.T.size;
  for (const y of [1.45, 1.4, 1.3, 1.15, 1.0]) { hand('R', w(x, y, -0.3), vor); await bild(); } await bild(); await bild(); if (g.T.size === n) return;
  const t = [...g.T.values()].filter(t => t.wo === 'theke' && t.j === me).at(-1); if (!t) return; hand('R', w(0.35, 1.4, -0.25), vor); await h.V.warte(0.35); const p = t.m.position.clone(); hand('L', p.clone().add(v3(0, 0.03, 0)), vor); await bild(); await bild(); knopf('L', 1, 'squeeze'); await bild(); await bild();
  await h.zug('L', p, w(-0.47, 1.42, -0.62), 0.45, vor); await bild(); await bild(); knopf('L', 0, 'squeeze'); await h.V.warte(0.5);
}
