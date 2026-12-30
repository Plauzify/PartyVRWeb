// Fackel tragen oder Schirm halten, an der Schale tauschen
export default async function (g, h) {
  this.l0 ??= 'erster Aufruf ' + g.t.toFixed(1);
  const { rig, v3, hand, knopf, bild, gehe, me } = h, t = g.team(me), T = g.T[t], X = g.X[t], Z = [1.3, -11, -22.5, -34], par = g.partner(me), f = rig.feet, vor = v3(0, 0, -1), sag = s => { this.r = s; (this.w ??= {})[s] = (this.w[s] ?? 0) + 1; };
  if (T.trg === me) { const k = T.an ? T.s + 1 : T.s, z = Z[Math.min(3, k)], nah = Math.abs(f.z - z) < 1.1 && Math.abs(f.x - X) < 0.4; sag('trägt'); gehe(X, z + 0.7); const p = v3(f.x + 0.12, 1.15, f.z - 0.4); if (nah) hand('R', v3(X, 1.3, z + 0.38), v3(0, -0.85, -0.5)); else hand('R', p, v3(0, 0.47, -0.88)); return bild(); }
  if (T.sch === me) { if (T.trg < 0) { sag('reicht'); gehe(X + 0.8, Z[T.s] + 0.7); hand('R', v3(f.x - 0.2, 1.2, f.z - 0.3), v3(0, 0.47, -0.88)); return bild(); } sag('schirmt'); const F = g._flamme(t), w = g._wetter(F), v = w?.v ?? v3(0, -1, 0); gehe(F.x + 0.6, F.z + 0.1); const A = v.clone().negate(), e = v3(-0.7, 0, -0.7); e.addScaledVector(A, -e.dot(A)).normalize(); hand('R', F.clone().add(v3(0.25, 0, 0.08)).addScaledVector(A, -0.1), A.clone().multiplyScalar(0.475).addScaledVector(e, 0.88)); return bild(); }
  if (T.trg < 0 && T.s < 3) { const S = g._schirm(t), z = T.ex === me ? S?.p : g._griffFackel(t); if (!z) return bild(); sag(T.ex === me ? 'holt Schirm' : 'holt Fackel'); const po = g.ort(par); if (T.ex === me) gehe(po.x + (f.x < po.x ? -0.6 : 0.6), po.z); else gehe(X, Z[T.s] + 0.8); knopf('R', 0, 'squeeze'); hand('R', z, vor); await bild(); await bild(); knopf('R', 1, 'squeeze'); await bild(); knopf('R', 0, 'squeeze'); return bild(); }
  h.stick('L', 0, 0); sag('fertig'); return bild();
}
