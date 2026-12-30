// Krötenritt: mit der Außenhand im Takt auf das Fell schlagen, mit der anderen auf Fliegen zielen und die Zunge schießen
export default async function (g, h) {
  const { v3, me, rig } = h, t = g.team(me), k = g.teams[t].indexOf(me), o = g.K[t], s = g.s[t], F = o.ring[k].getWorldPosition(v3()), vor = v3(0, 0, -1).applyQuaternion(o.quaternion), sl = k ? 'L' : 'R', an = k ? 'R' : 'L'; this.r = `Kette ${s.kette} Weg ${s.weit.toFixed(0)}`; void rig;
  const q = g.t - s.land, auf = s.art === 'boden' && g.t > s.taub, y = !auf ? 0.24 : q < 0.42 ? 0.24 : q < 0.52 ? 0.24 - (q - 0.42) * 3 : q < 0.9 ? -0.06 : q < 1.2 ? 0.24 : ((q * 2) % 1 < 0.5 ? 0.2 : -0.06); h.hand(sl, F.clone().add(v3(0, y, 0)), vor); this.n = (this.n ?? 0) + 1;
  const H = rig.head, p = H.clone().add(v3(k ? 0.25 : -0.25, -0.2, -0.35).applyQuaternion(o.quaternion)); let z = null, bd = 7; for (const f of g.fliege) if (g._da(f)) { const c = g._fp(f, v3()), d = c.clone().sub(p), l = d.length(); if (l < bd && d.dot(vor) / l > 0.3) { bd = l; z = d.normalize(); } } h.hand(an, p, z ?? vor); h.knopf(an, z && this.n % 50 > 44 ? 1 : 0, 'trigger'); return h.bild();
}
