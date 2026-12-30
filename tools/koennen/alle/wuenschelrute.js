// Mit der Rute zum nächsten Schatz laufen, dann vier Stiche mit der Schaufel
export default async function (g, h) {
  const { v3, hand, knopf, bild, rig, gehe, stick, zug } = h, y = rig.yaw, f = v3(-Math.sin(y), 0, -Math.cos(y)), r = v3(Math.cos(y), 0, -Math.sin(y)), q = rig.feet, d = g.D.filter(d => d.da && d.a === 0).sort((a, b) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z))[0]; if (!d) return bild(); const l = Math.hypot(d.x - q.x, d.z - q.z);
  if (l > 0.95) { const m = rig.head.setY(1.05).addScaledVector(f, 0.42); hand('L', m.clone().addScaledVector(r, -0.17), f); hand('R', m.clone().addScaledVector(r, 0.17), f); knopf('L', 1, 'squeeze'); knopf('R', 1, 'squeeze'); gehe(d.x, d.z); return bild(); }
  stick('L', 0, 0); knopf('L', 0, 'squeeze'); knopf('R', 0, 'squeeze'); await bild(); await bild(); const z = v3(d.x, 0, d.z), o = rig.head.setY(1.25).lerp(z.clone().setY(1.25), 0.35), n = z.clone().sub(o).normalize(), b = z.clone().addScaledVector(n, -0.86); await zug('R', b.clone().addScaledVector(n, -0.42), b, 0.25, n); await bild(); await zug('R', b, b.clone().addScaledVector(n, -0.5), 0.25, n); await bild();
}
