export default async function (g, h) {
  const { rig, v3, hand, knopf, bild, P } = h; if (g.t < g.zwoelf + 0.25) { hand('R', rig.head.add(v3(0.34, -0.5, -0.1).applyAxisAngle(v3(0, 1, 0), rig.yaw)), g.root.position.clone().sub(rig.head).setY(-0.4).normalize()); return bild(); }
  if (!g.H.item) { if (!g.colt) return bild(); hand('R', g.colt.position.clone().add(v3(0, 0.06, 0)), v3(0, -1, -0.2)); await bild(); await bild(); knopf('R', 1, 'squeeze'); await bild(); await bild(); knopf('R', 0, 'squeeze'); return bild(); }
  const z = g.gegner(h.me)[0]; if (z === undefined) return bild(); const a = rig.head.add(v3(0.18, -0.22, 0).applyAxisAngle(v3(0, 1, 0), rig.yaw)), d = P.leute.head(z).add(v3(0, -0.25, 0)).sub(a).normalize(); hand('R', a.addScaledVector(d, 0.45), d); await bild(); await bild(); knopf('R', 1); await bild(); await bild(); knopf('R', 0); await h.V.warte(0.32);
}
