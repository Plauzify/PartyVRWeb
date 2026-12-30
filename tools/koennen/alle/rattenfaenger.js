// Flöte an den Mund, die andere Hand folgt der Höhe der Balken
export default async function (g, h) {
  const { v3, hand, knopf, bild, me, w, rig } = h, f = v3(-Math.sin(rig.yaw), 0, -Math.cos(rig.yaw)), n = g._note(g.t + 0.06) ?? g.N_.find(z => z.t0 > g.t); this.y ??= 1.3; const z = 0.98 + (n?.s ?? 3) * 0.098; this.y += (z - this.y) * 0.3; hand('L', rig.head.add(v3(0, -0.13, 0)).addScaledVector(f, 0.12), f); hand('R', w(0.24, this.y, -0.52), f); const a = g._note(); if (a?.hell && a !== this.a && g.t > a.t0 + 0.25) { this.a = a; await bild(); knopf('R', 1); await bild(); await bild(); knopf('R', 0); } await bild();
}
