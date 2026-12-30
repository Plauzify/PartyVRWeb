// Wenn ich dran bin: Griff mit beiden Händen, vier Stöße, dann loslassen
export default async function (g, h) {
  const { v3, hand, knopf, bild, me, w, V, rig, jetzt } = h, f = v3(-Math.sin(rig.yaw), 0, -Math.cos(rig.yaw)), beide = y => { hand('L', w(-0.13, y, -0.42), f); hand('R', w(0.13, y, -0.42), f); }, an = x => { knopf('L', x, 'squeeze'); knopf('R', x, 'squeeze'); }; if (g.tot_ || g.dran !== me || g.los_) { an(0); hand('L', w(-0.3, 0.9, -0.1), f); hand('R', w(0.3, 0.9, -0.1), f); return bild(); }
  beide(0.88); await bild(); await bild(); an(1); await bild(); await bild(); for (let k = 0; k < 4 && g.dran === me && !g.tot_; k++) for (const [a, b] of [[0.75, 1.06], [1.06, 0.68]]) { const t0 = jetzt(); for (;;) { const u = Math.min(1, (jetzt() - t0) / 0.22); beide(a + (b - a) * u); await bild(); if (u >= 1) break; } } an(0); await V.warte(0.8); this.n = (this.n ?? 0) + 1;
}
