export default async function (g, h) {
  const { rig, v3, hand, knopf, bild, zug, w, me, V, jetzt, P } = h;
  if (g.solo === me) {
    for (const s of ['L', 'R']) if (g.hat[s]) { const a = w(s === 'L' ? -0.25 : 0.25, 1.65, 0.05), z = P.leute.head(g.teams[0][(Math.random() * 3) | 0]).add(v3(0, -0.1, 0)), d = z.sub(a).normalize(); d.y += 0.16; await zug(s, a, a.clone().addScaledVector(d, 0.55), 0.11, d, k => { if (k > 0.8) knopf(s, 0, 'squeeze'); }); knopf(s, 0, 'squeeze'); return V.warte(0.15); }
    const l = g.luft.find(l => l.i !== me && !l.weg); for (const s of ['L', 'R']) hand(s, w(s === 'L' ? -0.4 : 0.4, 1.3, -0.3), v3(0, 0.3, 1)); if (!l) return bild(); const T = l.t + (g.st[me].position.z + 0.36 - l.p.z) / l.v.z, z = g._wo(l, T - g.t), s = w(-0.4, 0, 0).distanceTo(z) < w(0.4, 0, 0).distanceTo(z) ? 'L' : 'R'; if (g.taub[s] > g.t || Math.abs(z.x) > 0.95) return bild();
    const t0 = jetzt(); while (g.t < T - 0.05 && jetzt() - t0 < 1.2) { hand(s, z.clone().add(v3(0, 0.01, -0.06)), v3(0, 0.1, 1)); await bild(); } knopf(s, 1, 'squeeze'); for (let k = 0; k < 6; k++) await bild(); if (!g.hat[s]) { await V.warte(0.15); if (!g.hat[s]) knopf(s, 0, 'squeeze'); } return bild();
  }
  if (g.starr[me] > g.t) return bild(); const o = g.pult[me].find(o => !o.weg); if (!o) return bild(); hand('R', o.p.clone().add(v3(0, 0.02, 0.06)), v3(0, -0.4, -1)); for (let k = 0; k < 3; k++) await bild(); knopf('R', 1, 'squeeze'); for (let k = 0; k < 4; k++) await bild();
  const S = w(0.22, 1.6, 0.05), ziel = () => { const k = g.schild.findIndex(s => s.an); return k < 0 ? null : g._ort(k, g.t + 0.62); }; await zug('R', rig.R.pos.clone(), S, 0.2, v3(0, 0.2, -1)); const T = ziel(); if (!T) return; const d = T.sub(S), D = d.length(), v = 4.6 * 1.75, t = D / v; d.y += 0.5 * 5.5 * t * t; d.normalize(); await zug('R', S, S.clone().addScaledVector(d, 0.6), 0.6 / 4.6, d, k => { if (k > 0.75) knopf('R', 0, 'squeeze'); }); knopf('R', 0, 'squeeze'); await V.warte(0.1);
}
