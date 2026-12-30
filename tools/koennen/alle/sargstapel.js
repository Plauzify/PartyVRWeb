// Stück vom Haken nehmen, über den Turm führen und absetzen
export default async function (g, h) {
  const { v3, hand, knopf, bild, me, w, zug, V, rig } = h, T = g.T[me], Z = v3(-Math.sin(rig.yaw), -0.2, -Math.cos(rig.yaw)); if (!g._da(me)) { knopf('R', 0); return bild(); } const a = g.gr1.position.clone().add(v3(0, 0.06, 0)), t = T.B.at(-1); await zug('R', w(0.3, 1.3, -0.3), a, 0.25, Z); await bild(); knopf('R', 1); await bild(); await bild(); await V.warte(0.1); if (!g.d1.held) { knopf('R', 0); return; }
  const hoch = () => 0.62 - T.senk + g._hoch(me) + 0.12, x = -(t?.x ?? 0) * 0.3, z = -0.62 - (t?.z ?? 0) * 0.3; await zug('R', a, w(x + 0.05, hoch() + 0.15, z), 0.4, Z); await zug('R', w(x + 0.05, hoch() + 0.15, z), w(x, hoch(), z), 0.25, Z); await V.warte(0.12); knopf('R', 0); await V.warte(0.5); this.n = (this.n ?? 0) + 1;
}
