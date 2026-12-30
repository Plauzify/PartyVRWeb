// Hexenküche: Zutaten vom Rad greifen, aufs Brett, zwei Hiebe, in den Kessel. Als Koch rühren, schöpfen, füttern. Verdorbenen Kessel mit anheben.
export default async function (g, h) {
  const { v3, me } = h, t = g.team(me), q = g.q[t], w = g.ware[me], e = g.teams[t].indexOf(me) ? 1 : -1, X = e * 0.55, L = (x, y, z) => g.L(t, x, y, z), D = (x, y, z) => v3(x, y, z).applyQuaternion(g.T[t].k.quaternion), vor = D(0, 0, -1), Fz = -0.42, zu = an => h.knopf('L', an); this.n ??= { greif: 0, hieb: 0, rein: 0, satt: 0, heb: 0 }; this.r = JSON.stringify(this.n);
  const geh = async (s, p, d = vor, dauer = 0.16) => { const a = (s === 'L' ? h.rig.L : h.rig.R).pos.clone(); await h.zug(s, a, p, dauer, d); await h.bild(); };
  if (q.schlecht) { if (w) { await geh('L', L(X, 1.2, -0.2)); zu(0); await h.V.warte(0.15); } await geh('L', L(e * 0.34, 0.92, Fz)); zu(1); await h.bild(); await h.bild(); await h.zug('L', L(e * 0.34, 0.92, Fz), L(e * 0.34, 1.14, Fz), 0.3, vor); this.n.heb++; for (let k = 0; k < 90 && g.q[t].schlecht && !h.aus(); k++) await h.bild(); zu(0); await h.bild(); return; }
  if (g.hacker(t) === me) {
    const B = g.seite[t] * 0.68; if (w) { zu(1); await geh('L', w.klein ? L(e * 0.06, 1.2, Fz) : L(B, 1.06, Fz)); if (w.klein || !q.brett) { zu(0); if (w.klein) this.n.rein++; } await h.V.warte(0.2); return; }
    if (q.brett && q.brett.h < 2) { const a = L(B, 1.4, Fz + 0.26); await h.zug('R', a, a.clone().add(v3(0, -0.36, 0)), 0.13, vor); this.n.hieb++; await h.zug('R', a.clone().add(v3(0, -0.36, 0)), a, 0.15, vor); return; }
    if (q.brett) { zu(0); await geh('L', L(B, 1.02, Fz)); zu(1); await h.V.warte(0.2); return; }
    const f = g.fehlt(t); for (let k = 0; k < g.M; k++) if (g.da(k) && f.includes(g.sorte(k))) { const l = g.T[t].k.worldToLocal(g.haken(k, g.t + 0.2)); if (Math.abs(l.x - X) < 0.5 && l.z < 0) { zu(0); await geh('L', L(l.x, l.y - 0.04, l.z)); zu(1); this.n.greif++; await h.V.warte(0.2); return; } } h.hand('L', L(X - 0.1, 1.2, -0.3), vor); return h.bild();
  }
  if (q.voll) { const m = g.T[t].k.worldToLocal(g.maul(t)), a = L(m.x * 0.6, 1.2, m.z + 0.42), z = g.maul(t), d = z.clone().sub(a).setY(0).normalize(); await geh('R', z.clone().addScaledVector(d, -0.45).add(v3(0, 0.08, 0)), d, 0.3); this.n.satt++; await h.V.warte(0.2); return; }
  if (!g.fehlt(t).length) { const j = h.jetzt() * 9, m = L(Math.sin(j) * 0.13, 0, Fz + Math.cos(j) * 0.13); h.hand('R', m.clone().addScaledVector(D(0, 0, 1), 0.45).setY(0.98), vor); return h.bild(); }
  h.hand('R', L(X, 1.2, -0.25), vor); if (w) { await h.wurf('L', L(X - 0.1, 1.2, -0.2), () => g.mund((t + 1) % g.T.length), 5.5, 0.45); return; } for (let k = 0; k < g.M; k++) if (g.da(k) && g.sorte(k) === 1) { const l = g.T[t].k.worldToLocal(g.haken(k, g.t + 0.2)); if (Math.abs(l.x - X) < 0.5 && l.z < 0) { zu(0); await geh('L', L(l.x, l.y - 0.04, l.z)); zu(1); this.n.greif++; await h.V.warte(0.2); return; } } return h.bild();
}
