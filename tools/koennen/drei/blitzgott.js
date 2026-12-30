/** Blitzgott: laden, zielen, werfen, Stange umblasen. Die drei: Ableiter zum Sockel tragen */
export default async function (g, h) {
  const { rig, v3, hand, knopf, bild, gehe, blick, stick, me, V, zug } = h, f = rig.feet.setY(0), ry = (x, y, z) => v3(x, y, z).applyAxisAngle(v3(0, 1, 0), rig.yaw);
  if (g.solo === me) {
    const K = rig.head; blick(Math.PI, -0.5); if (g.steht.length && (g.cd.boe ?? 0) < g.t) { const p = K.clone().add(v3(0.3, -0.2, 0.3)), d = g.steht[0].p.clone().sub(p).normalize(); hand('L', p, d); knopf('L', 1); await V.warte(0.1); await zug('L', p, p.clone().addScaledVector(d, 0.35), 0.15, d, k => { if (k > 0.6) knopf('L', 0); }); V.log.push('Böe'); return V.warte(0.1); }
    const z = g.wache.find(j => !g._stange(g.ort(j))) ?? g.wache[0], p = K.clone().add(v3(-0.25, 0, 0.2)), d = () => { const o = z === undefined ? v3(0, 0, 5) : g.ort(z); return o.addScaledVector(g.eil(z ?? me).clone().setY(0), 0.45).sub(p).normalize(); }; hand('R', p, d()); knopf('R', 1); const t = g.t; while (g.t - t < 1.25 && g.running) { hand('R', p, d()); await bild(); } const q = d(); await zug('R', p, p.clone().addScaledVector(q, 0.4), 0.16, () => q, k => { if (k > 0.6) knopf('R', 0); }); knopf('R', 0); V.log.push('Blitz'); return V.warte(0.1);
  }
  if (!g.da(me)) { knopf('R', 0, 'squeeze'); return bild(); } const p = g.plan(me, f), d = p.z.clone().sub(f).setY(0); if (d.length() > 0.4) blick(Math.atan2(-d.x, -d.z), -0.1); hand('R', rig.head.add(ry(0.25, -0.4, -0.4)), ry(0, -0.1, -1)); await bild();
  if (p.nimm != null) { stick('L', 0, 0); hand('R', g.T.F[p.nimm].p.clone().add(v3(0, 0.6, 0)), ry(0, -1, -0.3)); await V.warte(0.08); knopf('R', 1, 'squeeze'); await V.warte(0.25); V.log.push('nimmt'); return; } if (p.leg) { stick('L', 0, 0); knopf('R', 0, 'squeeze'); await V.warte(0.3); V.log.push('steckt'); return; } if (!g.T.von(me)) knopf('R', 0, 'squeeze'); gehe(p.z.x, p.z.z); await bild();
}
