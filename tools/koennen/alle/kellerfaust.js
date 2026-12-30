// Zum Nächsten laufen, Deckung hoch, abwechselnd links und rechts zum Kopf schlagen
export default async function (g, h) {
  const { rig, v3, hand, zug, bild, gehe, me, P } = h; if (!g.alive[me]) return bild(); const Z = g.gegner(me).map(j => [j, g.ort(j).distanceTo(rig.feet)]).sort((a, b) => a[1] - b[1])[0]; if (!Z) return bild();
  const o = g.ort(Z[0]), d = o.clone().sub(rig.feet).setY(0).normalize(), q = v3(d.z, 0, -d.x), k = rig.head; h.blick(rig.yaw + Math.atan2(Math.sin(Math.atan2(-d.x, -d.z) - rig.yaw), Math.cos(Math.atan2(-d.x, -d.z) - rig.yaw)) - rig.rotation.y); gehe(o.x - d.x * 0.75, o.z - d.z * 0.75);
  const an = s => k.clone().addScaledVector(q, s === 'L' ? 0.11 : -0.11).addScaledVector(d, 0.26).add(v3(0, -0.12, 0)), hoch = v3(d.x, 0.5, d.z); hand('L', an('L'), hoch); hand('R', an('R'), hoch); await bild(); if (Z[1] > 1.1) return bild();
  const s = this.s = this.s === 'L' ? 'R' : 'L', a = an(s), z = P.leute.head(Z[0]).addScaledVector(d, -0.08); await zug(s, a, z, 0.11, d.clone()); await zug(s, z, an(s), 0.12, d.clone()); await h.V.warte(0.08);
}
