// Beide Griffe halten, Höhe vom Partner abnehmen, dem Weg folgen, in der Gruft ducken, am Grab nach rechts kippen
export default async function (g, h) {
  const { rig, v3, bild, hand, knopf, me, gehe, kopfHoch, stick, L0 } = h, K = g.constructor, t = g.team(me), k = g.teams[t].indexOf(me), s = g.Q[t], r = k ? 1 : -1, f = rig.feet, da = -f.z, o = g.gruft(da); this.wo = s.wo; this.s = +s.s.toFixed(1); this.halt = s.halt.join();
  if (s.wo !== 'drin') { stick('L', 0, 0); return bild(); }
  const ziel = s.s > K.ZIEL - 0.25, y = s.halt[1 - k] ? s.E[1 - k].y : s.E[k].y + 0.3, kipp = ziel ? -0.26 : Math.max(-0.12, Math.min(0.12, s.w * 1.2 + s.vw * 0.4)); kopfHoch(o ? L0 - 0.45 : L0);
  for (const q of ['L', 'R']) { const e = (q === 'R') === (k === 1) ? 1 : -1, d = v3(0, 0, -r); hand(q, v3(f.x + e * 0.24, y + e * kipp / 2 + 0.02, f.z - r * 0.4), d); }
  await bild(); for (const q of ['L', 'R']) if (!rig[q].traegt) { knopf(q, 0, 'squeeze'); await bild(); await bild(); knopf(q, 1, 'squeeze'); await bild(); }
  if (s.halt[0] && s.halt[1] && !ziel) gehe(s.x + K.kurs(da + 0.6), -(da + 0.6)); else stick('L', 0, 0);
}
