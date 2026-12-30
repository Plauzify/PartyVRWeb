// Eigene Figuren greifen und dorthin halten, wo ihr Schatten die Vorlage deckt
export default async function (g, h) {
  const { v3, bild, V, knopf, me, P } = h, t = g.team(me), k = g.teams[t].indexOf(me), s = g.T[t], S = g.plan[s.n % g.plan.length].filter(o => (['mond', 'haus', 'klaue'].includes(o.id)) === !!k), nr = { L: 'left', R: 'right' }; void P; this.iou = +s.iou.toFixed(2); this.n = s.n;
  const lage = (d, p, r) => { V.hand(nr[d], p, p.clone().add(v3(0, 0, -1))); const q = new g.root.quaternion.constructor().setFromAxisAngle(v3(0, 0, 1), r), c = xr.controllers[nr[d]].quaternion; q.multiply(c.clone ? c : new q.constructor(c.x, c.y, c.z, c.w)); c.set(q.x, q.y, q.z, q.w); };
  for (const [j, d] of [[0, k ? 'R' : 'L'], [1, k ? 'L' : 'R']]) { const o = S[j], halt = g.F.findIndex(f => f.wer === me && f.side === d); if (halt >= 0 && (!o || g.F[halt].id !== o.id)) { knopf(d, 0, 'squeeze'); await bild(); await bild(); } if (!o) continue; const n = g.F.findIndex(f => f.t === t && f.id === o.id), f = g.F[n]; if (f.wer !== me) { knopf(d, 0, 'squeeze'); lage(d, f.heim.clone(), 0); await V.warte(0.35); knopf(d, 1, 'squeeze'); await bild(); await bild(); continue; } const L = v3(g.X[t], 1.36, 0.55), z = v3(g.X[t] + o.x, o.y, -2.2).sub(L).divideScalar(o.g).add(L).addScaledVector(v3(-Math.sin(o.r), Math.cos(o.r), 0), -0.3); lage(d, z, o.r); }
  return bild();
}
