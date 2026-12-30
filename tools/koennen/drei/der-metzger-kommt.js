import { umweg } from '../../../src/spiele/drei/_mgd2.js';
/** Durch die Türen zu einem Ort laufen; der Einzelne schlägt mit dem Beil, die drei kurbeln */
export default async function (g, h) {
  const { rig, v3, hand, knopf, bild, zug, gehe, stick, me, P, jetzt } = h, f = rig.feet, TUER = [[-2.4, -2.9, 0], [-2.4, 2.9, 0], [2.4, -2.9, 0], [2.4, 2.9, 0], [-4.7, 0, 1], [4.7, 0, 1]];
  const lauf = z => { const k = g._tuerweg(f, z, k => g.zu(k) ? (g.solo === me ? 4 : 1e5) : 0); let q = z; if (k !== null && k >= 0) { const [x, y, a] = TUER[k], n = a ? v3(0, 0, Math.sign(f.z - y) || 1) : v3(Math.sign(f.x - x) || 1, 0, 0), A = v3(x, 0, y).addScaledVector(n, 0.75), quer = a ? Math.abs(f.x - x) : Math.abs(f.z - y); q = quer < 0.25 && f.distanceTo(A) < 0.95 ? v3(x, 0, y).addScaledVector(n, -0.8) : A; } const w = umweg(f, q, g.waende, 0.33); gehe(w.x, w.z); return k; };
  const hieb = async p => { stick('L', 0, 0); const w = p.clone().sub(rig.head).setY(0).normalize(), r = v3(-w.z, 0, w.x), a = rig.head.addScaledVector(w, 0.1).addScaledVector(r, 0.18).add(v3(0, 0.1, 0)), e = p.clone().sub(a).setLength(Math.min(0.55, p.distanceTo(a))); await zug('R', a, a.clone().add(e), 0.14, k => w.clone().multiplyScalar(k + 0.05).setY(1 - k * 1.3).normalize()); hand('R', a, w.clone().setY(1)); };
  if (g.solo === me) {
    if (g.stolper > g.t) return bild(); const Z = g.teams[0].filter(j => !g.sau[j]).map(j => P.leute.head(j)).sort((a, b) => a.distanceTo(f) - b.distanceTo(f))[0]; if (!Z) return bild(); const boden = Z.clone().setY(0), d = boden.distanceTo(f); if (d < 1.25) { await hieb(Z.clone().add(v3(0, -0.25, 0))); return bild(); }
    const k = lauf(boden); if (k >= 0 && g.zu(k) && Math.hypot(TUER[k][0] - f.x, TUER[k][1] - f.z) < 1.5) { const o = g.kom[k].w; await hieb(v3(o.x, 0.85, o.z)); } return bild();
  }
  if (g.sau[me]) { lauf(g.ort(g.solo)); return bild(); } const o = g.gen.filter(o => !o.an).sort((a, b) => a.p.distanceTo(f) - b.p.distanceTo(f))[0]; if (!o) return bild(); if (f.distanceTo(o.vor) > 0.3) { lauf(o.vor); return bild(); }
  stick('L', 0, 0); const s = o.K.children.filter(c => !c.isMesh), n = v3(0, 0, -Math.cos(o.r)), griff = () => o.G.localToWorld(v3(Math.cos(this_.w) * 0.24, 0.98 + Math.sin(this_.w) * 0.24, 0.55)), this_ = { w: o.w }; void s; hand('R', griff(), n); await bild(); await bild(); knopf('R', 1, 'squeeze'); await bild(); await bild(); for (const t0 = jetzt(); jetzt() - t0 < 2.6 && !o.an && !g.sau[me] && f.distanceTo(o.vor) < 0.6;) { this_.w += 0.11; hand('R', griff(), n); await bild(); } knopf('R', 0, 'squeeze'); return bild();
}
