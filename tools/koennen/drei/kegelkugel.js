/** Kegel: auf der Marke stehen, ausweichen, springen, ducken. Kegler: vom Tisch nehmen, ausholen, mit gekipptem Handgelenk loslassen. */
export default async function (g, h) {
  const { rig, v3, hand, knopf, bild, zug, gehe, me, V, kopfHoch, stick } = h;
  if (g.solo === me) {
    const a = [0, 1, 2].find(a => g.frei[a] < g.t && a !== V.la); if (a === undefined || g.gl > g.t || g.starr[me]) { V.la = a === undefined ? null : V.la; return bild(); } V.la = a; const P = [[0, 4.98, -17.98], [-1.5, 4.98, -18.35], [1.55, 5.1, -18.35]][a], p = v3(...P); knopf('R', 0, 'squeeze'); hand('R', p, v3(0, -0.2, 1)); await V.warte(0.15); knopf('R', 1, 'squeeze'); await V.warte(0.15); V.log.push('nimmt ' + (g.hatte ?? '-')); const b = rig.head.add(v3(-0.5, -0.3, -0.3)), j = g.wache[(Math.random() * g.wache.length) | 0], x = j === undefined ? 0 : g.ort(j).x; hand('R', b, v3(0, 0, 1)); await V.warte(0.2); await zug('R', b, b.clone().add(v3(x * 0.12, -0.1, 1.1)), 0.18, v3(0, 0, 1), k => { if (k > 0.8) knopf('R', 0, 'squeeze'); }); knopf('R', 0, 'squeeze'); return V.warte(0.3);
  }
  if (!g.da(me)) return bild(); const R = g._gefahr(me, g.c[me] ??= {}); if (V.du !== !!R.duck) { V.du = !!R.duck; kopfHoch(V.du ? 0.95 : V.L0 ?? 1.6); } const f = rig.feet; if (Math.hypot(R.z.x - f.x, R.z.z - f.z) > 0.12) gehe(R.z.x, R.z.z); else stick('L', 0, 0);
  if (R.sprung) { const o = v3(f.x, 1.0, f.z - 0.3); for (let k = 0; k < 7; k++) { for (const s of ['L', 'R']) hand(s, o.clone().add(v3(s === 'L' ? -0.25 : 0.25, k * 0.09, 0)), v3(0, 0.3, -1)); await bild(); } V.log.push('springt'); } if (R.duck) V.log.push('duckt'); for (const s of ['L', 'R']) hand(s, rig.head.add(v3(s === 'L' ? -0.25 : 0.25, -0.5, -0.3)), v3(0, 0, -1)); return bild();
}
