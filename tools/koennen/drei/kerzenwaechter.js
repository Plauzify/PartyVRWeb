/** Sensenmann: hingehen, mähen, pusten. Die drei: Kerze an den Docht */
export default async function (g, h) {
  const { rig, v3, hand, knopf, bild, gehe, blick, stick, me, V, zug } = h, f = rig.feet.setY(0), ry = (x, y, z) => v3(x, y, z).applyAxisAngle(v3(0, 1, 0), rig.yaw), K = rig.head;
  if (g.solo === me) {
    const L = g.an.map((a, k) => a ? g._ort(k) : null).filter(Boolean).sort((a, b) => a.distanceTo(K) - b.distanceTo(K))[0]; if (!L) return bild(); const d = L.clone().sub(f).setY(0), l = d.length(), y = Math.atan2(-d.x, -d.z); blick(y, -0.15); await bild();
    if (l > 1.45) { hand('R', K.clone().add(ry(0.4, -0.45, -0.3)), ry(0.8, 0, -0.6)); gehe(L.x, L.z); if (l < 3 && (g.cd.hauch ?? 0) < g.t) { stick('L', 0, 0); knopf('L', 1); await V.warte(0.7); knopf('L', 0); V.log.push('pustet'); await bild(); } return bild(); }
    stick('L', 0, 0); const O = K.clone().setY(1.3), w = async a => { hand('R', O.clone().add(ry(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4)), ry(Math.sin(a), 0, -Math.cos(a))); await bild(); }; for (let a = 1.7; a > -1.2; a -= 0.14) await w(a); V.log.push('mäht'); return;
  }
  if (!g.da(me)) return bild(); const p = g.plan(me, f), q = p.z, d = (p.p ?? q).clone().sub(f).setY(0); if (d.length() > 0.2) blick(Math.atan2(-d.x, -d.z), -0.1); gehe(q.x, q.z); if (!p.p || d.length() > 0.9) { hand('R', K.clone().add(ry(0.22, -0.35, -0.35)), ry(0, 0, -1)); return bild(); } stick('L', 0, 0); const D = ry(0, 0, -1), e = g._kerze(me).sub(rig.R.pos); hand('R', p.p.clone().add(v3(0, p.selbst ? 0.15 : 0, 0)).sub(e), D); await V.warte(0.12); const t = g.t; while (g.t - t < 0.65 && g.running) await bild(); V.log.push(p.selbst ? 'holt Feuer' : 'zündet'); void zug;
}
