// Seil fassen, auf dem Weg nach unten ziehen, nach oben mitgehen lassen
export default async function (g, h) {
  const { v3, hand, knopf, bild, me, w, rig } = h, z = g.gl[me], ab = z.om > -0.02, y = g._sy(z.th) - (ab ? 0.17 : -0.03), d = v3(-Math.sin(rig.yaw), 0, -Math.cos(rig.yaw)); this.m = Math.max(this.m ?? 0, +Math.abs(z.th).toFixed(1));
  for (const [s, o] of [['L', 0.1], ['R', -0.1]]) { if (z.halt[s] === null) { hand(s, w(0, z.sy + o, -0.42), d); await bild(); await bild(); knopf(s, 1, 'squeeze'); await bild(); } else hand(s, w(0, y + z.halt[s], -0.42), d); } await bild(); if (z.halt.L === null && z.halt.R === null) { knopf('L', 0, 'squeeze'); knopf('R', 0, 'squeeze'); await bild(); }
}
