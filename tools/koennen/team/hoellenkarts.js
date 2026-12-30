// Höllenkarts: vorne lenken und Gas geben, hinten Kisten greifen, in die Kurve lehnen, zielen und schießen
export default async function (g, h) {
  const t = g.team(h.me), K = g.K[t], s = g.s[t], q = K.quaternion, vorn = h.v3(0, 0, -1).applyQuaternion(q);
  if (g.fahrer[t] === h.me) {
    const p = g.S.ort(s.weg + 6 + s.v * 0.5, 0), a = Math.atan2(-(p.x - s.x), -(p.z - s.z)) - s.a, soll = Math.max(-1, Math.min(1, -Math.atan2(Math.sin(a), Math.cos(a)) * 2.4)) * 1.15, C = K.rad.getWorldPosition(h.v3());
    this.w = (this.w ?? 0) + Math.max(-0.12, Math.min(0.12, soll - (this.w ?? 0))); for (const [k, e] of [['L', -1], ['R', 1]]) { const w = this.w, u = -e * Math.sin(w), o = h.v3(e * Math.cos(w) * 0.17, u * 0.17 * 0.765, -u * 0.17 * 0.644).applyQuaternion(q); h.hand(k, C.clone().add(o).addScaledVector(vorn, 0.02), vorn); h.knopf(k, 1, 'squeeze'); }
    h.knopf('R', 1); this.r = 'fahrer ' + s.weg.toFixed(0) + 'm'; return h.bild();
  }
  h.knopf('L', 0, 'squeeze'); h.knopf('R', 0, 'squeeze'); this.l = Math.max(-0.3, Math.min(0.3, -g.S.krumm(s.weg + 2) * 5)); xr.position.x += (0.1 + this.l - xr.position.x) * 0.1; const w = g.waffe[t], kopf = K.localToWorld(h.v3(0, 2.05, 0.9));
  if (!w) { const n = g.kisten.filter(k => g.t >= k.frei).map(k => ({ k, d: Math.hypot(k.p.x - kopf.x, k.p.z - kopf.z) })).sort((a, b) => a.d - b.d)[0]; if (n && n.d < 2.6) { const o = K.worldToLocal(n.k.p.clone().setY(2.1)); o.x = Math.max(-0.75, Math.min(0.75, o.x)); o.z = Math.max(0.2, Math.min(1.2, o.z)); o.y = 1.95; h.hand(o.x < 0 ? 'L' : 'R', K.localToWorld(o), vorn); } this.r = 'greift'; return h.bild(); }
  const z = g.K.map((k, j) => ({ j, p: K.worldToLocal(k.position.clone()) })).filter(o => o.j !== t && o.p.z < -1).sort((a, b) => b.p.z - a.p.z)[0], a = K.localToWorld(h.v3(0.22, 1.5, 0.35)); this.r = w.a; if (w.a === 'mgt1_bluteimer') { h.hand('R', a, h.v3(0, -1, 0)); return h.bild(); }
  if (!z) { h.hand('R', a, vorn); return h.bild(); } const zz = g.K[z.j].position.clone().setY(w.a === 'bombe' ? 1.6 : 0.9), d = zz.sub(a).normalize(); if (w.a === 'bombe') { h.knopf('R', 1); await h.bild(); await h.zug('R', a.clone().addScaledVector(d, -0.3), a.clone().addScaledVector(d, 0.45), 0.13, d, k => { if (k > 0.75) h.knopf('R', 0); }); return h.bild(); }
  h.hand('R', a, d); await h.bild(); await h.bild(); h.knopf('R', 1); await h.V.warte(0.06); h.knopf('R', 0); await h.V.warte(0.1);
}
