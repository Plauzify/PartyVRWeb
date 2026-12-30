// Zum Nächsten gehen, Abstand halten, Spitze gerade in den Bauch stoßen und zurückziehen
export default async function (g, h) {
  const { rig, v3, hand, zug, bild, gehe, me, P } = h; if (!g.alive[me]) return bild(); const Z = g.gegner(me).map(j => [j, g.ort(j).distanceTo(rig.feet)]).sort((a, b) => a[1] - b[1])[0]; if (!Z) return bild(); const o = g.ort(Z[0]), d = o.clone().sub(rig.feet).setY(0).normalize(), y = Math.atan2(-d.x, -d.z), s = g.H.side;
  h.blick(y - rig.rotation.y); gehe(o.x - d.x * 1.6, o.z - d.z * 1.6); const q = v3(d.z, 0, -d.x).multiplyScalar(s === 'R' ? -0.16 : 0.16), a = rig.head.add(q).addScaledVector(d, 0.2).add(v3(0, -0.36, 0)), ziel = P.leute.head(Z[0]).add(v3(0, -0.4, 0)), r = ziel.clone().sub(a).normalize(); hand(s, a, r); await bild(); if (Z[1] > 1.85 || (g.schutz[Z[0]] ?? 0) > g.t) return bild(); await zug(s, a, a.clone().addScaledVector(r, 0.5), 0.16, r); await zug(s, a.clone().addScaledVector(r, 0.5), a, 0.14, r); await h.V.warte(0.1);
}
