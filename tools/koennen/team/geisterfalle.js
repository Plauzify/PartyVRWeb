// Geisterfalle: als Jäger zielen, Trigger halten und den Geist über den Wagen ziehen, als Fänger den Wagen schieben und zuhauen
export default async function (g, h) {
  const { v3, rig, me } = h, t = g.team(me), s = g.s[t], c = g.c[t], f = rig.feet, geh = (x, z, mass = 1) => { const d = v3(x - f.x, 0, z - f.z), l = d.length(); if (l < 0.12) return h.stick('L', 0, 0); d.divideScalar(l).multiplyScalar(Math.min(1, l * 2) * mass).applyAxisAngle(v3(0, 1, 0), -rig.yaw); h.stick('L', d.x, d.z); }, dreh = (x, z) => h.blick(Math.atan2(-(x - f.x), -(z - f.z)));
  const da = k => { const q = g.G[k]; return q && !q.fang && g.t >= q.frei; };
  if (g.jaeger(t) === me) {
    let k = s.id >= 0 ? s.id : -1; if (k < 0) { let b = 99; g.G.forEach((q, j) => { const d = q.p.distanceTo(rig.head); if (da(j) && d < b && !g._verdeckt(rig.head, q.p)) { b = d; k = j; } }); } if (k < 0) { geh(0, 0); h.knopf('R', 0); return h.bild(); }
    const q = g.G[k], ziel = s.id >= 0 ? q.p.clone().add(v3(c.x, 1.2, c.z).sub(q.p).clampLength(0, 0.9)) : q.p.clone(), y = rig.yaw, o = rig.head.add(v3(0.2, -0.25, -0.42 + (s.id >= 0 ? 0.12 : 0)).applyAxisAngle(v3(0, 1, 0), y)); dreh(q.p.x, q.p.z); h.hand('R', o, ziel.sub(o.clone().add(v3(0, 0.06, 0))).normalize()); await h.bild(); h.knopf('R', 1); const l = q.p.distanceTo(rig.head); if (l > 3.2) geh(q.p.x, q.p.z, 0.8); else h.stick('L', 0, 0); this.r = 'haelt ' + s.id + ' kraft ' + q.kraft.toFixed(2); return h.bild();
  }
  let k = s.id, b = 99; if (k < 0) g.G.forEach((q, j) => { const d = Math.hypot(q.p.x - c.x, q.p.z - c.z) + q.kraft * 3; if (da(j) && d < b) { b = d; k = j; } }); const gr = g.griff(t), q = k >= 0 ? g.G[k] : null, d = q ? Math.hypot(q.p.x - c.x, q.p.z - c.z) : 9;
  if (!c.halt && gr.clone().setY(0).distanceTo(v3(f.x, 0, f.z)) > 0.55) { dreh(c.x, c.z); geh(gr.x + (gr.x - c.x) * 0.5, gr.z + (gr.z - c.z) * 0.5); for (const s of ['L', 'R']) h.knopf(s, 0, 'squeeze'); return h.bild(); }
  if (q) dreh(q.p.x, q.p.z); const F = v3(0, 0, -1).applyAxisAngle(v3(0, 1, 0), rig.yaw), Q = v3(-F.z, 0, F.x); for (const [s, e] of [['L', -0.18], ['R', 0.18]]) { h.hand(s, v3(f.x, 1.02, f.z).addScaledVector(F, 0.42).addScaledVector(Q, e), F); h.knopf(s, 1, 'squeeze'); }
  if (q) geh(q.p.x - F.x * 1.02, q.p.z - F.z * 1.02); if (q && d < 0.55 && q.kraft < 0.36 && q.p.y < 1.9 && g.t > c.kalt) { const a = g.wagen[t].localToWorld(v3(0, 1.35, 0.42)); await h.zug('R', a, a.clone().add(v3(0, -0.4, 0)), 0.14, F); this.n = (this.n ?? 0) + 1; } this.r = 'schiebt, Tritte ' + (this.n ?? 0) + ' d ' + d.toFixed(1); return h.bild();
}
