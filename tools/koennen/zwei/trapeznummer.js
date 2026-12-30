// Beide Seile halten, im Takt ziehen und drücken, vorn loslassen (Springer) oder zugreifen (Fänger)
export default async function (g, h) {
  const { rig, v3, bild, hand, knopf, me } = h, t = g.team(me), k = g.teams[t].indexOf(me), s = g.T[t], O = s.O[k], q = s.q[k], vor = v3(0, 0, -1).applyQuaternion(O.quaternion); this.ph = +q.ph.toFixed(2); this.st = s.st; const L = (x, y, z) => O.localToWorld(v3(x, y, z));
  if (s.st !== 'sch' && !(k && s.st === 'heim')) { hand('L', L(-0.15, k ? 0.98 : 1.32, -0.55), vor); hand('R', L(0.15, k ? 0.98 : 1.32, -0.55), vor); const nah = k || g.t - s.seit > 0.3; knopf('L', nah ? 1 : 0, 'squeeze'); knopf('R', nah ? 1 : 0, 'squeeze'); return bild(); }
  const f = s.q[0]; let u = Math.sign(q.w) || 1; if (k) { const e = (f.ph - q.ph) + (f.w - q.w) * 0.6 - f.w * 0.35; u = Math.abs(q.ph) < 0.5 ? u : Math.max(-1, Math.min(1, e * 3)); } this.u = (this.u ?? 0) + (u - (this.u ?? 0)) * 0.12;
  for (const [x, e] of [['L', -1], ['R', 1]]) { const p = g._seil(s, k, e, 0.72, v3()); hand(x, p.addScaledVector(vor, -0.062 - 0.12 * this.u), vor); } await bild(); for (const x of ['L', 'R']) if (!rig[x].seil) { knopf(x, 0, 'squeeze'); await bild(); knopf(x, 1, 'squeeze'); await bild(); }
  if (!k && q.ph > 0.3 && q.w > 0 && g._treff(s).d < 0.42) { knopf('L', 0, 'squeeze'); knopf('R', 0, 'squeeze'); await bild(); await bild(); }
}
