// Pfropfen holen, ins Loch drücken, dazwischen mit der freien Hand zuhalten
export default async function (g, h) {
  this.l0 ??= 'erster Aufruf ' + g.t.toFixed(1);
  const { rig, v3, hand, knopf, bild, gehe, me } = h, t = g.team(me), S = g.S[t].position, H = [...g.L.values()].filter(l => l.t === t && l.auf && !l.zu), z = H[0], vor = v3(0, 0, -1);
  if (!g.tr[me].R) { const w = z?.gross ? 'schaedel' : 'kork', p = g.tw(t, w === 'kork' ? -1.12 : 1.02, 1.0, 0.36); gehe(S.x + (w === 'kork' ? -0.65 : 0.6), 0.1); if (rig.feet.distanceTo(v3(p.x, 0, p.z)) > 0.9) return bild(); hand('R', p.clone().add(v3(0, 0.05, 0.05)), v3(0, -0.6, -1)); await bild(); await bild(); knopf('R', 1, 'squeeze'); await bild(); await bild(); return bild(); }
  if (!z) { hand('R', rig.head.add(v3(0.2, -0.4, -0.4)), vor); return bild(); } const p = g._ort(z); gehe(p.x - 0.15, S.z - 0.55); if (Math.abs(rig.feet.x - p.x + 0.15) > 0.35 || rig.feet.z > S.z - 0.4) { hand('R', rig.head.add(v3(0.2, -0.35, -0.35)), vor); return bild(); }
  hand('R', p.clone().add(v3(0, 0, 0.16)), vor); await h.V.warte(0.25); await bild(); if (!g.tr[me].R) knopf('R', 0, 'squeeze'); await bild();
}
