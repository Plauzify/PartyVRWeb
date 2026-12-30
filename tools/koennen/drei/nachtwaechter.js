import { umweg } from '../../../src/spiele/drei/_mgd2.js';
/** Um Wände herum zu einem Ort laufen, Blick dorthin */
export default async function (g, h) {
  const { rig, v3, hand, knopf, bild, zug, gehe, blick, stick, me, P } = h, f = rig.feet, lauf = (z, dreh = true) => { const q = umweg(f, z, g.waende, 0.36), d = q.clone().sub(f); if (dreh && d.length() > 0.3) h.yaw_ = Math.atan2(-d.x, -d.z); gehe(q.x, q.z); }; void blick;
  if (g.solo === me) {
    const Z = g.gegner(me).filter(j => !g.wachs[j]).map(j => [j, P.leute.head(j)]).sort((a, b) => a[1].distanceTo(f) - b[1].distanceTo(f))[0]; if (!Z) return bild(); const p = Z[1], w = p.clone().sub(rig.head).setY(0), l = w.length(); w.normalize(); const r = v3(-w.z, 0, w.x);
    hand('L', rig.head.addScaledVector(w, 0.35).addScaledVector(r, -0.25).add(v3(0, -0.35, 0)), w.clone().setY(-0.1)); if (l > 1.05) { lauf(p.clone().setY(0).addScaledVector(w, -0.8)); hand('R', rig.head.addScaledVector(w, 0.2).addScaledVector(r, 0.3).add(v3(0, -0.3, 0)), w.clone().setY(1)); return bild(); }
    stick('L', 0, 0); const a = rig.head.addScaledVector(w, 0.15).addScaledVector(r, 0.2).add(v3(0, 0.1, 0)); await zug('R', a, a.clone().addScaledVector(w, 0.3).add(v3(0, -0.45, 0)), 0.16, k => w.clone().multiplyScalar(k + 0.05).setY(1 - k * 1.15).normalize()); return bild();
  }
  if (g.wachs[me]) return bild(); const T = g.tr[me]; if (g._hell(f, 0.87) && f.distanceTo(g.ort(g.solo)) > 1.6) { stick('L', 0, 0); return bild(); }
  if (T) { lauf([...g.fenster].sort((a, b) => a.distanceTo(f) - b.distanceTo(f))[0]); return bild(); }
  const o = g.bild.filter(o => o.wo === 'wand').sort((a, b) => Math.hypot(a.x - f.x, a.z - f.z) - Math.hypot(b.x - f.x, b.z - f.z))[0]; if (!o) return bild(); const n = v3(Math.sin(o.r), 0, Math.cos(o.r)), z = v3(o.x, 0, o.z).addScaledVector(n, 0.55); if (f.distanceTo(z) > 0.25) { lauf(z); return bild(); }
  stick('L', 0, 0); const q = v3(o.x, o.y - 0.2, o.z).addScaledVector(n, 0.06), r = v3(n.z, 0, -n.x), d = n.clone().negate(); for (const [s, e] of [['L', -0.25], ['R', 0.25]]) hand(s, q.clone().addScaledVector(r, e), d); await bild(); await bild(); knopf('L', 1, 'squeeze'); knopf('R', 1, 'squeeze'); await bild(); for (const t0 = h.jetzt(); h.jetzt() - t0 < 3.2 && o.wo === 'wand' && !g.wachs[me];) { const k = Math.min(1, (h.jetzt() - t0) / 0.3); for (const [s, e] of [['L', -0.25], ['R', 0.25]]) hand(s, q.clone().addScaledVector(r, e).addScaledVector(n, 0.18 * k), d); await bild(); } knopf('L', 0, 'squeeze'); knopf('R', 0, 'squeeze'); for (const s of ['L', 'R']) hand(s, rig.head.add(v3(s === 'L' ? -0.25 : 0.25, -0.55, -0.2).applyAxisAngle(v3(0, 1, 0), rig.yaw)), v3(-Math.sin(rig.yaw), 0, -Math.cos(rig.yaw))); await bild();
}
