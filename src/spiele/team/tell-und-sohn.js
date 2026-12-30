// Auf dem Burghof: Der Schütze hat einen Sack über dem Kopf und hört nur, der Sohn läutet mit der Scheibe und fängt damit den Bolzen. Danach wird getauscht.
import { T3, Bau, THREE, W, v3, clamp, rand, rig, leute, fx, play, make, many, mood, lamp, Batch, plane, sky, bin, fig, euler } from './_mgt3.js';

const A = v3(), B = v3(), C = v3(), D = 3.9, GAP = 2.5, WECHSEL = 23, V0 = 13, G = 3.2;
export class TellUndSohn extends T3 {
  static titel = 'Tell und Sohn'; static form = 'team'; static art = 'Blind schießen'; static zeit = 92; static musik = 'pirat'; static guertel = false; static einheit = 'Ringe'; static paket = 'mgt3'; static nah = Infinity;
  static text = {
    ziel: 'Einer schießt blind mit der Armbrust, der andere fängt die Bolzen mit der Scheibe auf. Je näher an der Mitte, desto mehr Ringe.',
    links: 'Mit der Scheibe: Halte den Trigger, dann läutet sie, und dein Partner hört, wo du stehst. Fang den Bolzen mit der Mitte.',
    rechts: 'Mit der Armbrust: Dreh dich zum Ton. Je schneller er schlägt, desto genauer zielst du. Trigger schießt, danach spannst du mit der freien Hand an der Sehne.',
    koerper: 'Als Schütze trägst du einen Sack über dem Kopf und siehst nur deine Hände. Dreimal wird getauscht.',
    punkte: 'Die Mitte zählt 5, außen 1. Trifft der Bolzen jemanden, spritzt Blut, und das Team des Schützen verliert 2.', tipp: 'Dein Partner darf dir auch zurufen. Schweigt die Scheibe, hörst du nur die Glocken der anderen.' };
  static tasten = [['B', 'trigger', 'Schießen oder Scheibe läuten'], ['B', 'greif', 'Sehne greifen und spannen'], ['B', 'hand', 'Bolzen mit der Mitte fangen']];
  static film = { ab: 4, folge: false, k: [[2.8, 2.3, 1.2, 0.2, 1.3, -4, 60], [-1.8, 1.7, -5.4, 0.2, 1.3, -9, 50]] };
  ruhig = true;

  build() {
    const g = this.root, n = this.teams.length, BB = n * GAP / 2 + 1.8; mood({ sun: [0.55, 0.7, 0.25], shade: 0.5, light: 1, fog: [0.45, 22, 70, 1] }); this.rund = true; this.teams.forEach((T, t) => { const x = this.bahn(t); this._st(T[0], v3(x, 0, D), 0); this._st(T[1], v3(x, 0, -D), Math.PI); });
    g.add(sky({ seed: 8, top: 0.3, low: 0.6, stars: false, moon: false, clouds: 12, ground: 0.4 }), plane(60, 60, 'gras', { tile: 5, tex: { tone: 0.55 } })); const h = plane(BB * 2, D * 2 + 5, 'pflaster', { tile: 2.6, tex: { tone: 0.6 }, y: 0.01 }); g.add(h); const b = new Bau(), k = new Batch(30), r = this.rng;
    for (const e of [1, -1]) { for (let x = -BB - 3; x <= BB + 3; x += 2) k.put('mgt3_zinne~', x, 0, e * (D + 3.6), 0, 1); for (let z = -D - 2; z <= D + 2; z += 2) k.put('mgt3_zinne~', e * (BB + 3), 0, z, Math.PI / 2, 1); for (let z = -2.4; z <= 2.5; z += 2.4) { k.put('mgt3_gespickt', e * (BB + 0.9), 0, z, -e * Math.PI / 2, 1); k.put('lache' + r.int(0, 2), e * (BB + 0.5), 0.02, z, z, 0.6); } k.put('publikum1', e * (BB + 2), 0, -3.6, -e * 1.4, 1); k.put('publikum2', e * (BB + 2), 0, 3.7, -e * 1.7, 1); k.put('publikum3', e * (BB + 1.7), 0, 1.2, -e * 1.5, 1); k.put('haus1', e * (BB + 9), 0, -9, e, 1.3); k.put('haus2', e * (BB + 11), 0, 7, -e, 1.4); k.put('galgen', e * (BB + 1.2), 0, e * 5.6, 0.6, 1); for (let j = 0; j < 4; j++) k.put('baum' + (1 + j % 3), e * r.range(4, 15), 0, -e * r.range(15, 21), j, 1.3); }
    k.put('kapelle', 0, 0, -24, 0, 1.6); k.put('kapelle', 2, 0, 24, 3.1, 1.6); for (let t = 0; t <= n; t++) for (const z of [-2.2, 0, 2.2]) b.z(0.05, 0.9, (t - n / 2) * GAP, 0.45, z, 0.25).z(0.075, 0.06, (t - n / 2) * GAP, 0.92, z, 0.6); for (let t = 0; t <= n; t++) b.k(0.03, 0.03, 4.4, (t - n / 2) * GAP, 0.82, 0, 0.7); for (const e of [1, -1]) for (let q = 0; q < 6; q++) b.k(0.5, 0.7, 0.03, (q - 2.5) * (BB * 2 + 2) / 6, 3.5 - (q % 2) * 0.25, e * (D + 3.35), q % 2 ? 0.95 : 0.08, 0, 0, 0.785); b.fertig(g); g.add(k.build());
    this.arten = { bogen: ['armbrust', 'griff'], scheibe: ['mgt3_scheibe', 'griff'] }; this.sack = this.players.map(i => { const m = sackModell(); g.add(m); m.visible = false; return { i, m }; }); this.dunkel = dunkelheit(); g.add(this.dunkel); this.boM = many('bolzen', n); g.add(this.boM.group); this.hudAt = [0, 3.7, -D - 3.1, 0, 1.7]; this.schatten = { r: Math.max(BB + 2, 7), at: [0, 0, 0] }; this.stecken = [];
    this.gleich(() => this.T, '', 'span laut dr'); this.on('schuss', d => { const T = this.T[d.t], f = T.f = { p: v3(...d.p), v: v3(...d.v), t: 0, an: true, i: d.i, ei: 0 }; play('pfeil', { at: f.p, vol: 0.9 }); this.buzz(d.i, 0.9, 90); });
    this.on('ende', () => {}); this.on('ziel', d => { const T = this.T[d.t], p = v3(...d.p); if (T.f) T.f.an = false; if (d.w > 0) { play('treffer', { at: p, vol: 0.9, rate: 1.2 }); play('richtig', { at: p, vol: 0.4, rate: 0.7 + d.w * 0.12 }); fx.splitter(p, A.set(0, 0.3, 0), 7, 0.03, 0.6); if (d.j >= 0) { this.buzz(d.j, 1, 120); const m = make('bolzen'), s = this.main(d.j), h = bin(d.j) ? rig[s].item : leute.f[d.j].hand[s].item; if (h) { m.position.copy(h.worldToLocal(p.clone())).setZ(-0.02); m.rotation.y = Math.PI; h.add(m); } } } else if (d.j >= 0) { fx.word('Autsch!', p.clone().setY(2), 0.15); } else { fx.puff(p, 5, 0.07, 0.6); play('klick', { at: p, vol: 0.4 }); } });
    this.on('tausch', d => { this._rollen(d); this.ruf('Tauschen!', 1.4); play('fanfare', { vol: 0.4 }); });
  }
  bahn(t) { return (t - (this.teams.length - 1) / 2) * GAP; }
  auf() { this.T = this.teams.map(() => ({ span: 1, laut: 0, dr: 0, f: null, zug: null })); this._rollen(0); this.dr = 0; }
  _rollen(k) { this.runde_ = k; this.teams.forEach((T, t) => { const S = this.T[t]; S.span = 1; S.dr = k; S.f = null; S.zug = null; for (const j of [0, 1]) { const i = T[j], sch = (j + k) % 2 === 0; this._trag(i, 'L', null); this._trag(i, 'R', null); this._trag(i, this.main(i), sch ? 'bogen' : 'scheibe'); } }); this.bt = {}; }
  schuetze(t) { return this.teams[t][this.runde_ % 2]; }
  sohn(t) { return this.teams[t][1 - this.runde_ % 2]; }
  mitte(i, out = v3()) { return this.am(i, this.main(i), 0, 0, -0.17, out); }

  rechne(dt) {
    const k = Math.min(3, Math.floor(this.t / WECHSEL)); if (k > this.dr) { this.dr = k; this.send('tausch', k); return; } if (k !== this.runde_) return;
    this.T.forEach((T, t) => {
      const i = this.schuetze(t), j = this.sohn(t), s = this.main(i), o = s === 'R' ? 'L' : 'R'; T.laut = +this.zu_(j, this.main(j)); if (!T.span) { const p = leute.handAt(i, o, A), q = this.am(i, s, 0, 0.02, -0.28, B), h = this.zu_(i, o); if (h && !T.zug && p.distanceTo(q) < 0.24) T.zug = { l: 0 }; if (T.zug) { if (!h) T.zug = null; else { const d = this.richt(i, s, C), z = -A.copy(p).sub(q).dot(d); if (z > 0.17) { T.span = 1; T.zug = null; this.send('gespannt', i); } } } }
      if (T.span && !T.f?.an && this.abz[i][s] && !this.hin(i)) { if (!T.los) { T.los = true; T.span = 0; const p = this.am(i, s, 0, 0.04, -0.45, v3()), d = this.richt(i, s, v3()); d.multiplyScalar(V0); T.f = { p: p.clone(), v: d.clone(), t: 0, an: true, i, ei: 1 }; this.send('schuss', { t, i, p: p.toArray().map(q => +q.toFixed(2)), v: d.toArray().map(q => +q.toFixed(2)) }); } } else if (!this.abz[i][s]) T.los = false;
      const f = T.f; if (!f?.an || f.fertig) return; const a = f.p.clone(), b2 = a.clone().addScaledVector(f.v, dt); b2.y -= G * dt * dt / 2; const meld = (w, p, j) => { f.fertig = true; f.an = false; this.send('ziel', { t, w, p: p.toArray().map(q => +q.toFixed(2)), j }); };
      for (let u = 0; u < this.teams.length; u++) { const j = this.sohn(u); if (j === undefined) continue; const L = this.lage(j, this.main(j), this._m ??= {}), n = C.set(0, 0, 1).applyQuaternion(L.q), m = this.mitte(j), da = B.copy(a).sub(m).dot(n), db = B.copy(b2).sub(m).dot(n); if (da * db <= 0 && da !== db) { const p = a.clone().lerp(b2, da / (da - db)), r = p.distanceTo(m); if (r < 0.38) { const w = clamp(5 - Math.floor(r / 0.076), 1, 5); meld(w, p, j); this.teamAdd(u, w, m.clone().add(v3(0, 0.55, 0))); return; } } }
      for (const j of this.players) if (j !== f.i) { const h = fig(j, a, b2, 0.02); if (h) { const p = a.clone().lerp(b2, h.t); meld(0, p, j); this.aua(j, 1.4, p, 30); const w = Math.min(2, this.tp[t]); if (w) this.teamAdd(t, -w, p.clone().add(v3(0, 0.4, 0))); return; } } if (b2.y < 0.03 || Math.abs(b2.z) > D + 3.4) meld(0, b2.setY(Math.max(0.05, b2.y)), -1);
    });
  }
  zeige(dt) {
    this.T.forEach((T, t) => { const f = T.f; if (f?.an && this.running) { f.p.addScaledVector(f.v, dt); f.v.y -= G * dt; f.t += dt; if (f.t > 1.6) f.an = false; this.boM.set(t, f.p, euler(Math.asin(clamp(f.v.y / f.v.length(), -1, 1)), Math.atan2(-f.v.x, -f.v.z), 0, 'YXZ'), 1.3); fx.strich(f.p, A.copy(f.p).addScaledVector(f.v, -0.05), 0.012, 0.25, 0.95, 0.5); } else this.boM.set(t, A.set(0, -9, 0)); 
      // Läuten: schneller und höher, je genauer der Schütze zielt
      if (T.laut && this.running) { const i = this.schuetze(t), j = this.sohn(t), m = this.mitte(j, v3()), p = this.am(i, this.main(i), 0, 0.04, -0.45, B), d = this.richt(i, this.main(i), C), e = A.copy(m).sub(p).normalize().angleTo(d), eig = i === this.mich || j === this.mich; T.tk = (T.tk ?? 0) - dt; if (T.tk <= 0) { T.tk = clamp(0.1 + e * 1.1, 0.1, 0.7); play('tock', { at: m, vol: eig ? 1 : 0.16, rate: clamp(2.1 - e * 2.6, 0.7, 2.1) }); if (eig && e < 0.05) play('glocke', { at: m, vol: 0.25, rate: 2.2 }); fx.ring(m, 0.32, 0.25); } } });
    for (const { i, m } of this.sack) { const s = this.running && this.schuetze(this.team(i)) === i; m.visible = s && !bin(i); if (m.visible) { leute.head(i, A); m.position.copy(A); m.rotation.y = this.st[i].rotation.y; } } const ich = this.mich >= 0 && this.running && this.schuetze(this.team(this.mich)) === this.mich; this.dunkel.visible = ich; if (ich) this.dunkel.position.copy(rig.head);
  }
  weg() { super.weg(); this.dunkel.visible = false; }
  plan(i, dt) {
    const t = this.team(i), T = this.T[t], S = this.skill, m = this.kopf(i, { w: rand(0.5, 1.2), a: 0, b: 0 }), s = this.main(i), o = s === 'R' ? 'L' : 'R', q = {}, Y = this.st[i].rotation.y, L = (x, y, z) => this.w(i, x, y, z), vor = v3(0, 0, -1).applyAxisAngle(v3(0, 1, 0), Y);
    if (this.schuetze(t) === i) { const z = this.mitte(this.sohn(t)), p = L(0.14, 1.38, -0.34); m.w -= dt; if (!T.span) { m.z = (m.z ?? 0) + dt; const u = m.z % 1.1; q[s] = { p, d: vor }; const w = p.clone().addScaledVector(vor, 0.34 - clamp((u - 0.45) / 0.3) * 0.32); q[o] = { p: w, d: v3(vor.x, 0.05, vor.z), zu: u > 0.3 && u < 0.95, r: 0.3 }; m.w = 1.7 + rand(0, 1.2) + (1 - S) * 2; m.a = rand(-1, 1) * 0.3; m.b = rand(-1, 1) * 0.12; return q; } m.z = 0;
      if (T.laut) { const e = Math.exp(-dt * (1.2 + S * 1.6)); m.a = m.a * e + rand(-1, 1) * dt * (1.15 - S) * 0.5; m.b = m.b * e + rand(-1, 1) * dt * (1.15 - S) * 0.4; } const d = z.sub(p), T_ = d.length() / V0; d.divideScalar(d.length()); d.y += G * T_ / 2 / V0; d.applyAxisAngle(v3(0, 1, 0), m.a); d.y += m.b; q[s] = { p, d: d.normalize(), zu: m.w < 0, ab: m.w < 0, r: 0.3 }; return q; }
    const p = L(0, 1.32, -0.42), f = T.f; m.w -= dt; let laut = T.span && !f?.an; if (f?.an) { if (m.f === undefined) { m.f = 0.12 + (1 - S) * 0.25; const e = 0.08 + (1 - S) * 0.45; m.ex = rand(-e, e); m.ey = rand(-e, e); } if ((m.f -= dt) < 0) { const e = p.clone().addScaledVector(vor, 0.13), tz = (e.z - f.p.z) / (f.v.z || 1); if (tz > 0) { const x = f.p.x + f.v.x * tz, y = f.p.y + f.v.y * tz - G * tz * tz / 2; const c = v3(x + m.ex, y + m.ey, p.z), w = c.clone().sub(p); if (w.length() > 0.62) w.setLength(0.62); p.add(w); } } } else { m.f = undefined; const w = clamp(this.t * 0.5 % 6 - 3, -1, 1); p.x += 0.12 * Math.sin(this.t * 0.8 + t) * w; } q[s] = { p, d: vor, zu: laut, ab: laut, r: 0.5, speed: 9 + S * 6 }; return q;
  }
  kurz(i) { return this.schuetze(this.team(i)) === i ? 'Schütze' : 'Sohn'; }
}
/** Sack über dem Kopf für die anderen */
const sackModell = () => { const g = new THREE.SphereGeometry(0.17, 18, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getX(i), p.getZ(i)); const k = y < -0.05 ? 1.1 + 0.08 * Math.sin(a * 9) : 1 + 0.03 * Math.sin(a * 5 + y * 30); p.setXYZ(i, p.getX(i) * k, y * 1.25, p.getZ(i) * k); } g.computeVertexNormals(); return body(g, 0.62, {}); };
/** Schwärze um den Blinden: Hände und Armbrust bleiben sichtbar */
const dunkelheit = () => { const m = new THREE.Mesh(new THREE.SphereGeometry(1.15, 24, 16), new THREE.MeshBasicMaterial({ color: 0x050505, side: THREE.BackSide })); m.renderOrder = 5; m.frustumCulled = false; m.visible = false; m.userData.own = true; m.userData.noShadow = true; return m; };
import { body } from '../../kern/kulisse.js'; void W; void lamp;
