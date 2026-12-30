// Gemeinsame Spielweise des Pakets T3: Der nachgestellte Mensch führt mit echten Controllern aus, was plan(i) beschreibt.
export default async function (g, h) {
  const t = performance.now(), dt = Math.min(0.1, (t - (g._kt ?? t - 16)) / 1000), i = h.me, q = g.plan(i, dt) ?? {}, a = g.sitz?.[i]; g._kt = t; if (q.H && !g.hin(i)) h.kopfHoch(h.L0 + (q.H.y ?? 0)); else h.kopfHoch(h.L0);
  for (const s of ['L', 'R']) { const x = q[s]; if (!x) { h.knopf(s, 0, 'squeeze'); h.knopf(s, 0, 'trigger'); h.hand(s, h.rig.head.add(h.v3(s === 'L' ? -0.25 : 0.25, -0.5, -0.3).applyAxisAngle(h.v3(0, 1, 0), h.rig.yaw)), h.v3(0, -0.2, -1).applyAxisAngle(h.v3(0, 1, 0), h.rig.yaw)); continue; } const p = x.p.clone(), d = (x.d ?? h.v3(0, 0, -1)).clone().normalize(); if (a) { a.localToWorld(p); d.transformDirection(a.matrixWorld); } const weg = h.rig[s].palm.distanceTo(p), r = x.frei || weg < (x.r ?? 0.13); h.hand(s, p.addScaledVector(d, -0.062), d); h.knopf(s, x.zu && !x.ab && r ? 1 : 0, 'squeeze'); h.knopf(s, x.ab && r ? 1 : 0, 'trigger'); }
  if (q.geh) h.gehe(q.geh.x, q.geh.z); else if (!a && !g.ruhig) h.stick('L', 0, 0); this.r = g.kurz?.(i) ?? ''; return h.bild();
}
