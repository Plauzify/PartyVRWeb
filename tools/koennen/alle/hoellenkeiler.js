// Griff halten, Kopf gegen die Schräglage legen, zwischendurch die Peitsche schwingen
export default async function (g, h) {
  const { v3, hand, knopf, bild, me, rig, zug, V, jetzt } = h; if (!g.alive[me]) return bild(); const n = g.N.side, s = g.H.side, S = g.S[me], K = g.K[me], o = g.fest_[me], y = o.getWorldQuaternion(rig.quaternion.clone()), vorn = v3(0, 0, -1).applyQuaternion(y); if (this.x0 === undefined) { this.x0 = window.xr?.position.x ?? 0.1; this.z0 = window.xr?.position.z ?? 0; }
  const lehn = () => { const q = window.xr ?? V.xr; if (!q) return; const k = o.worldToLocal(rig.head); q.position.x += Math.max(-0.03, Math.min(0.03, -S.x * 0.24 - k.x)); q.position.z += Math.max(-0.03, Math.min(0.03, -S.y * 0.24 - 0.02 - k.z)); }, griff = () => hand(n, K.localToWorld(v3(0, 0.42, -0.24)), vorn);
  lehn(); griff(); knopf(n, 1, 'squeeze'); hand(s, o.localToWorld(v3(0.35, 1.1, -0.1)), vorn); await bild(); if ((this.t ?? 0) < jetzt() && S.r < 0.4) { this.t = jetzt() + 1.4; await zug(s, o.localToWorld(v3(0.35, 1.25, 0.05)), o.localToWorld(v3(0.2, 1.0, -0.6)), 0.12, vorn, () => { lehn(); griff(); }); }
}
