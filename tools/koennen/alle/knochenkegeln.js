// Nimmt den Schädel vom Sockel, sucht die dichteste Gruppe (Springer zählen weniger), holt aus und rollt ihn mit Vorhalt.
export default async function (g, h) {
  const { v3, hand, knopf, bild, w, me, V } = h, K = g.K[me], vor = v3(0, 0, -1); if (K.wo !== 'sockel') { knopf('R', 0, 'squeeze'); hand('R', w(0.3, 1.05, -0.2), vor); return bild(); }
  const S = w(0.42, 0.98, -0.1); knopf('R', 0, 'squeeze'); hand('R', S, vor); await V.warte(0.25); knopf('R', 1, 'squeeze'); await bild(); await bild(); await bild(); if (K.wo !== 'hand' && !K.d.held) { knopf('R', 0, 'squeeze'); return bild(); }
  const A = w(0.25, 0.75, 0.35), B = w(0.25, 0.5, -0.45), v = 7.4; await h.zug('R', S, A, 0.3, vor);
  const da = G => (B.z - 0.12 - G.z0) / v + 0.2, wert = G => { const p = g._bahn(G, g.t + da(G)); let n = G.a >= 2 ? 0.5 : 1; for (const Z of g.G) if (Z !== G && !Z.tot && Math.abs(g._bahn(Z, g.t + da(Z)).x - p.x) < 0.4) n += Z.a >= 2 ? 0.4 : 0.8; return n; };
  const G = g.G.filter(G => !G.tot).sort((a, b) => wert(b) - wert(a))[0]; let D = v3(0, -0.05, -1); if (G) { let T = da(G); for (let k = 0; k < 4; k++) { const p = g._bahn(G, g.t + T); D = v3((p.x - B.x) / (B.z - 0.12 - p.z), -0.05, -1).normalize(); T = (B.z - 0.12 - p.z) / (v * -D.z) + 0.2; } } const dauer = 0.95 * 1.85 / v; let los = false;
  await h.zug('R', B.clone().addScaledVector(D, -0.75), B.clone().addScaledVector(D, 0.2), dauer, vor, k => { if (k > 0.78 && !los) { los = true; knopf('R', 0, 'squeeze'); } }); knopf('R', 0, 'squeeze'); await bild(); await bild();
  if (K.wo === 'roll') V.log.push(`soll ${(D.x / -D.z).toFixed(2)} ist ${(K.v.x / -K.v.z).toFixed(2)} tempo ${(-K.v.z).toFixed(1)} drall ${K.dr.toFixed(1)}`); await V.warte(0.2);
}
