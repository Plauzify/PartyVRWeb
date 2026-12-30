// Sucher: Teller schwenken, zur Mine. Gräber: hingehen, dreimal stechen, aufheben, in die Kiste
export default async function (g, h) {
  const { v3, bild, hand, knopf, me, rig, gehe, stick, zug } = h, t = g.team(me), f = rig.feet, k = g.rolle(me), y = rig.yaw, W = (x, hh, z) => v3(x, 0, z).applyAxisAngle(v3(0, 1, 0), y).add(f).setY(hh), m = g.trag(me);
  if (m) { const q = g.kist[t], d = Math.hypot(q.x - f.x, q.z - f.z); gehe(q.x, q.z); hand('L', W(-0.2, 1.0, -0.35), v3(0, 0, -1)); if (d < 1.05) { stick('L', 0, 0); knopf('L', 0, 'squeeze'); await h.V.warte(0.3); } return bild(); }
  const offen = g.M.find(q => q.z === 'offen' && Math.hypot(q.x - f.x, q.zz - f.z) < 5), z = offen ?? g.naechste(f, 9); if (!z) return bild(); const q = v3(z.x, 0, z.zz), v = f.clone().sub(q).setY(0), l = v.length() || 1; const nah = k || offen ? 0.95 : 1.1; if (l > nah + 0.15) { gehe(q.x, q.z); hand('R', W(0.2, 1.0, -0.3), v3(-Math.sin(y), 0, -Math.cos(y))); return bild(); } stick('L', 0, 0);
  if (offen) { hand('L', q.clone().addScaledVector(v, 0.4 / l).setY(0.6), v3(0, -0.8, -0.3).normalize()); await bild(); await bild(); knopf('L', 1, 'squeeze'); return h.V.warte(0.25); }
  const H = q.clone().addScaledVector(v, 0.62 / l); if (k) { const a = H.clone().setY(1.35), b = H.clone().setY(0.6), d = s => q.clone().setY(s ? -0.02 : 0.5).sub(s ? b : a).normalize(); await zug('R', a, b, 0.22, u => d(u > 0.5)); await zug('R', b, a, 0.22, u => d(u < 0.5)); return; } const s = q.clone().addScaledVector(v, 1.0 / l).setY(0.97); hand('R', s, q.clone().setY(0.97).sub(s).normalize()); return bild();
}
