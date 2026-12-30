// Klettern: Griffe wechselnd nach unten ziehen, oben auf den Haken schlagen. Sichern: Seil Hand über Hand
export default async function (g, h) {
  const { v3, bild, hand, knopf, me, zug, Z, rig, V } = h, t = g.team(me), s = g.T[t], kl = g._kletterer(t) === me, P = g.P[me].s, q = this.s = this.s === 'L' ? 'R' : 'L', o = q === 'L' ? 'R' : 'L', x = g.st[me].position.x;
  if (!kl) { const a = v3(x, P.h + 1.5, -0.42); hand(q, a, Z); await bild(); await bild(); knopf(q, 1, 'squeeze'); await bild(); await bild(); knopf(o, 0, 'squeeze'); await zug(q, a, a.clone().add(v3(0, -0.6, 0)), 0.35, Z); return; }
  if (P.h > (s.n + 1) * 3.4 - 0.3) { const H = g._haken(t, s.n); await zug(q, H.clone().add(v3(0, 0, 0.45)), H.clone().add(v3(0, 0, 0.05)), 0.12, Z); return zug(q, H.clone().add(v3(0, 0, 0.05)), H.clone().add(v3(0, 0, 0.45)), 0.2, Z); }
  const G = g.G[me].filter(p => p.y > P.h + 1.35 && p.y < P.h + 1.95), p = G.find(p => (p.x < x) === (q === 'L')) ?? G[0]; if (!p) return bild(); hand(q, p.clone(), Z); await bild(); await bild(); knopf(q, 1, 'squeeze'); await bild(); await bild(); knopf(o, 0, 'squeeze');
  const nr = q === 'L' ? 'left' : 'right', c = window.xr?.controllers?.[nr]?.position; if (!c) { V.log.push('kein xr'); return bild(); } const y0 = c.y, t0 = performance.now(); while (performance.now() - t0 < 340) { c.y = y0 - 0.5 * Math.min(1, (performance.now() - t0) / 320); await bild(); } void rig;
}
