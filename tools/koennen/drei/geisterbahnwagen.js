export default async function (g, h) {
  const { rig, v3, hand, knopf, bild, zug, w, me, V } = h;
  if (g.solo === me) { const z = g.hebel.filter(x => x.frei <= g.t); if (!z.length) return bild(); const x = z[(Math.random() * z.length) | 0], k = x.knauf.getWorldPosition(v3()), d = v3(-1, -0.3, 0).normalize(), a = k.clone().add(v3(0.05, 0.03, 0)); await zug('R', rig.R.pos.clone(), a, 0.16, d); knopf('R', 1, 'squeeze'); await bild(); await bild(); await bild(); const q = x.g.position; for (let u = 0; u <= 1; u += 0.12) { const b = -0.55 + 1.3 * u; hand('R', v3(q.x + Math.sin(b) * 0.2 + 0.05, q.y + Math.cos(b) * 0.2 + 0.02, q.z), d); await bild(); } knopf('R', 0, 'squeeze'); await bild(); return bild(); }
  const o = w(0.2, 1.4, -0.35), k = g.teams[0].indexOf(me), S = g.S.filter(s => !s.aus && g.t - s.t > 0.35); const m = S.find(s => [0, 2, 1][s.a] === k && s.a < 3 && g.t - s.t > 0.6);
  if (m) { const L = g._lage(m, g.t + 0.08).p, a = L.clone().lerp(w(-0.1, 1.2, 0), 0.6); await zug('L', a, L, 0.1, L.clone().sub(a).normalize()); return bild(); }
  if ((g.muni[me] ?? 6) <= 0) { hand('R', o, v3(0, -1, -0.05)); return V.warte(0.4); } const z = S.filter(s => s.a > 2).sort((a, b) => a.t - b.t)[0] ?? S[0]; if (!z) { hand('R', o, v3(0, 0, -1)); return bild(); }
  const L = g._lage(z, g.t + 0.1).p; if (z.a === 5) L.y = 1.28; else if (z.a === 3 || z.a === 4) L.add(v3(0, 0.42, 0.24)); hand('R', o, L.sub(o.clone().add(v3(0, 0.05, 0))).normalize()); await bild(); await bild(); knopf('R', 1); await bild(); await bild(); knopf('R', 0); await V.warte(0.12);
}
