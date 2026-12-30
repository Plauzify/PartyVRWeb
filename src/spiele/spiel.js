// Gerüst aller Minispiele. Jede Brille rechnet den eigenen Platz, der Gastgeber dazu die Bots. Punkte und Ereignisse gehen an alle.
// Ein Spiel überschreibt: build(), neu(runde), ich(i, dt), bot(i, dt, b), immer(dt), fertig(). Zeit im Spiel ist this.t.
// Vier Formen: alle (jeder für sich), zwei (2 gegen 2), drei (3 gegen 1), team (2 bis 4 Zweierteams). Anleitung: docs/minispiele.md
import * as THREE from 'three';
import { W, Scope, Rng, v3, clamp, rand } from '../kern/welt.js';
import { mood, bakeShadow, noShadow, lamp, U } from '../kern/tusche.js';
import { make, many, dispose, Batch } from '../kern/modelle.js';
import { Board, Label, TITLE } from '../kern/text.js';
import { fx } from '../kern/effekte.js';
import { play, music } from '../kern/ton.js';
import { rig } from '../kern/rig.js';
import { belt } from '../kern/guertel.js';
import { trip } from '../kern/trip.js';
import { O } from '../kern/optionen.js';
import { net } from '../netz/netz.js';
import { leute, nameOf } from '../figuren/leute.js';
import { vorstellung } from '../ablauf/vorstellung.js';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), STARK = [0.05, 0.22, 0.55];
export class Spiel {
  static titel = '?'; static art = 'Action'; static runden = 1; static zeit = 60; static musik = 'spiel1'; static aktiv = true; static duell = true; static guertel = true; static nah = 12; static text = {}; static einheit = 'Punkte';
  /** 'alle' | 'zwei' | 'drei' | 'team'. letzte: Es gewinnt, wer als Letzter lebt. beiZeit: Dieses Team gewinnt, wenn die Zeit um ist (bei 3 gegen 1: 0 die drei, 1 der Einzelne). */
  static form = 'alle'; static letzte = false; static beiZeit = null; static paket = null;
  constructor(scope, o) {
    Object.assign(this, { scope, players: o.players, rng: new Rng(o.seed), root: new THREE.Group(), t: 0, round: 0, running: false, st: [], dinge: [], subs: new Map(), hudAt: [0, 2.7, -5.2, 0, 1] });
    const n = net.slots.length; this.points = Array(n).fill(0); this.total = Array(n).fill(0); this.alive = Array(n).fill(true); this.done = new Map(); this.sent = Array(n).fill(0); this.vorn_ = 0; this.dran_ = null; this.zeit = this.constructor.zeit;
    this.form = this.constructor.form; this.imTeam = this.form !== 'alle'; this.teams = o.teams ?? this.players.map(i => [i]); this.tm = {}; this.teams.forEach((T, t) => { for (const i of T) this.tm[i] = t; }); this.tp = this.teams.map(() => 0); this.ttotal = this.teams.map(() => 0); this.sieger = null; this.hz = null; this.high = Array(n).fill(false);
    this.scope.onStop(net.on('sp', (d, from) => { if (d.r !== this.round && d.k !== 'los') return; for (const f of this.subs.get(d.k) ?? []) f(d.d, from); }));
    this.on('pkt', d => { if (d.v > 0 && this.alive[d.i]) this.gepunktet = true; if (!net.runs(d.i) && !this.done.has(d.i)) this.points[d.i] = d.v; /* ein verspäteter Zwischenstand darf das Endergebnis nicht überschreiben */ }); this.on('raus', d => this._out(d.i, d.v)); this.on('ende', d => { this.done.set(d.i, d.v); });
    this.on('tpkt', d => { this.tp[d.t] = Math.max(0, this.tp[d.t] + d.n); }); this.on('sieg', t => { this.sieger ??= t; }); this.on('wunde', d => this._wunde(d));
  }
  // --- Stärke der Bots ---
  /** Spielt auf Platz i ein Mensch? */
  istMensch(i) { return !net.auto && !!net.slots[i] && !net.slots[i].bot; }
  /** Können der Bots, 0 bis 1, beim Nachlassen bis −0,25: In „0,3 + 0,6 · Können“ heißt das, sie patzen fast immer. Bots sollen schlagbar sein: Liegen sie vor den Menschen, lassen sie nach, liegen sie weit zurück, legen sie etwas zu. Ein Bot im Team eines Menschen spielt ordentlich mit */
  get skill() { const s = STARK[net.rules.skill] ?? STARK[1], i = this.dran_; if (i !== null && this.imTeam && this.teams[this.tm[i]]?.some(j => this.istMensch(j))) return Math.max(s, 0.5); const v = this.vorn_; return v > 0 ? s - v * (s + 0.25) : s - 0.2 * v * (net.rules.skill === 0 ? 0 : 1); }
  /** Wie schnell die Zeit für Bot i vergeht. Langsamer heißt: längere Pausen, trägere Bewegungen */
  _eil(i) { const s = net.rules.skill ?? 1, helfer = this.imTeam && this.teams[this.tm[i]]?.some(j => this.istMensch(j)); return helfer ? 1 : ([0.68, 0.82, 1][s] ?? 0.82) * (1 - 0.35 * Math.max(0, this.vorn_)); }
  /** Vorsprung der besten Bots vor dem besten Menschen, −1 bis 1. Gibt es nur eine Sorte, bleibt er 0 */
  _vorsprung(dt) {
    let M = null, B = null; const nimm = (m, v, h) => { if (m) M = M ? [Math.max(M[0], v), Math.max(M[1], h)] : [v, h]; else B = B ? [Math.max(B[0], v), Math.max(B[1], h)] : [v, h]; }, herz = L => this.hz ? L.reduce((a, i) => a + (this.hz[i] ?? 0), 0) / L.length / (this.hz0 || 1) : 0;
    if (this.imTeam) this.teams.forEach((T, t) => nimm(T.some(i => this.istMensch(i)), this.wert(t), herz(T))); else for (const i of this.players) nimm(this.istMensch(i), this.points[i], herz([i]));
    let z = 0; if (M && B) { const p = (B[0] - M[0]) / Math.max(Math.abs(B[0]), Math.abs(M[0]), 1), h = B[1] - M[1]; z = clamp(Math.abs(h) * 1.4 > Math.abs(p) ? h * 2 : p * 1.6, -1, 1); } this.vorn_ += (z - this.vorn_) * (1 - Math.exp(-dt * (z > this.vorn_ ? 0.9 : 0.35)));
  }
  // --- Netz ---
  on(k, f) { if (!this.subs.has(k)) this.subs.set(k, []); this.subs.get(k).push(f); }
  send(k, d = null) { net.send('sp', { k, d, r: this.round }); }
  get mich() { const m = net.mySlot(); return this.players.includes(m) && !net.auto ? m : -1; }
  isBot(i) { return net.isBot(i); }
  get H() { return O.hand === 'links' ? rig.L : rig.R; } get N() { return O.hand === 'links' ? rig.R : rig.L; }
  /** Rechnet dieses Gerät die gemeinsamen Dinge? */
  get chef() { return net.isHost; }
  // --- Teams ---
  team(i) { return this.tm[i]; }
  partner(i) { return this.teams[this.tm[i]]?.find(j => j !== i) ?? -1; }
  freund(i, j) { return i !== j && this.imTeam && this.tm[i] === this.tm[j]; }
  /** Lebende Gegner eines Platzes */
  gegner(i) { return this.players.filter(j => j !== i && this.alive[j] && this.tm[j] !== this.tm[i]); }
  /** Bei 3 gegen 1: der Einzelne */
  get solo() { return this.form === 'drei' ? this.teams[1][0] : -1; }
  teamName(t) { const T = this.teams[t]; return this.form === 'drei' ? (t ? nameOf(T[0]) : 'Die drei') : this.form === 'team' && this.teams.length > 2 ? TEAMS[t] : T.map(nameOf).join(' + '); }
  /** Punkte fürs ganze Team, überall gleich. Aufrufen darf, wer den Auslöser rechnet. */
  teamAdd(t, n, at = null, text = null) { if (!this.running) return; this.send('tpkt', { t, n }); if (at) fx.word(text ?? (n > 0 ? '+' + n : String(n)), at, 0.13, { tone: n > 0 ? 0.97 : 0.1, edge: n > 0 ? 0.04 : 0.95 }); }
  /** Team t hat gewonnen, die Runde endet sofort. Die erste Meldung zählt. */
  sieg(t) { if (this.running && this.sieger === null && !this._sg) { this._sg = true; this.send('sieg', t); } }
  get lebendeTeams() { return this.teams.map((_, t) => t).filter(t => this.teams[t].some(i => this.alive[i])); }
  /** Punktestand eines Teams: Teampunkte plus die Punkte der Mitglieder */
  wert(t) { return this.tp[t] + this.teams[t].reduce((a, i) => a + this.points[i], 0); }
  /** Wer gewinnt, wenn die Zeit abläuft und niemand gesiegt hat? null = nach Punkten */
  entscheid() { return this.constructor.beiZeit; }
  // --- Plätze ---
  /** Alle nebeneinander, Blick nach -z */
  reihe(gap = 2.2, z = 0, y = 0) { const n = this.players.length; this.players.forEach((s, k) => this._st(s, v3((k - (n - 1) / 2) * gap, y, z), 0)); }
  /** Im Kreis, Blick zur Mitte (oder nach außen) */
  kreis(R = 2, o = {}) { this.rund = true; const n = this.players.length, N = Math.max(o.min ?? 1, n); this.players.forEach((s, k) => { const a = (o.turn ?? 0) + (k / N) * Math.PI * 2; this._st(s, v3(Math.sin(a) * R, o.y ?? 0, Math.cos(a) * R), o.out ? a + Math.PI : a); }); }
  /** Teams nebeneinander, Partner dicht beisammen, alle schauen nach -z */
  paare(gap = 3.4, innen = 1.2, z = 0, y = 0) { const n = this.teams.length; this.teams.forEach((T, t) => T.forEach((i, k) => this._st(i, v3((t - (n - 1) / 2) * gap + (k - (T.length - 1) / 2) * innen, y, z), 0))); }
  /** Zwei Seiten im Abstand 2·d schauen sich an: Team 0 steht bei +z, Team 1 bei -z. Passt für 2 gegen 2 und 3 gegen 1. */
  gegenueber(d = 3, gap = 1.6, y = [0, 0]) { this.rund = true; this.teams.forEach((T, t) => T.forEach((i, k) => this._st(i, v3((k - (T.length - 1) / 2) * gap * (t ? -1 : 1), y[t] ?? 0, t ? -d : d), t ? Math.PI : 0))); }
  /** Teams im Kreis, Partner nebeneinander, Blick zur Mitte */
  teamkreis(R = 3, innen = 1.2) { this.rund = true; const n = this.teams.length; this.teams.forEach((T, t) => { const a = t / n * Math.PI * 2; T.forEach((i, k) => { const q = (k - (T.length - 1) / 2) * innen; this._st(i, v3(Math.sin(a) * R + Math.cos(a) * q, 0, Math.cos(a) * R - Math.sin(a) * q), a); }); }); }
  _st(s, pos, yaw) { const g = new THREE.Group(); g.position.copy(pos); g.rotation.y = yaw; this.root.add(g); this.st[s] = g; g.updateMatrixWorld(true); }
  /** Ort am Platz i in Weltkoordinaten */
  w(i, x, y, z) { return this.st[i].localToWorld(v3(x, y, z)); }
  l(i, p) { return this.st[i].worldToLocal(p.clone()); }
  stellen() { for (const i in this.gr) this.gross(+i, this.gr[i]); for (const [k, i] of net.slots.map((_, i) => [this.players.indexOf(i), i])) { let pos, yaw; if (k >= 0) { pos = this.st[i].getWorldPosition(v3()); yaw = this.st[i].rotation.y; } else { const z = this.zuschauer?.(i) ?? { pos: v3((i - 1.5) * 1.1, 0, 3.4), yaw: 0 }; pos = z.pos; yaw = z.yaw; } if (i === net.mySlot()) { rig.walk = null; rig.seatOn(null); rig.place(pos, yaw); } if (net.isBot(i)) leute.put(i, pos, yaw); } }
  /** Platz i wird zum Riesen (k > 1) oder Zwerg (k < 1): eigene Sicht, Hände und Figur. Auf allen Geräten gleich aufrufen, am besten in build(). */
  gross(i, k = 1) { (this.gr ??= {})[i] = k; if (leute.f[i]) leute.f[i].scale.setScalar(k); if (i === net.mySlot() && !net.auto) rig.size(k); }
  /** Gegenstand in die Hand eines Platzes, bei allen sichtbar */
  hand(i, side, id, pose = 'griff', o = {}) { const mk = id ? () => { const m = typeof id === 'string' ? make(id) : id(); if (o.pos) m.position.set(...o.pos); if (o.rot) m.rotation.set(...o.rot); if (o.s) m.scale.setScalar(o.s); return m; } : null; leute.hold(i, side, mk, pose); }
  /** Haupthand eines Platzes: Bots sind Rechtshänder */
  main(i) { return i === net.mySlot() ? this.H.side : 'R'; }
  // --- Punkte ---
  add(i, n, at = null, text = null) { if (!this.running || !net.runs(i) || !this.alive[i]) return; this.points[i] = Math.max(0, this.points[i] + n); this.gepunktet = true; if (at) fx.word(text ?? (n > 0 ? '+' + n : String(n)), at, 0.13, { tone: n > 0 ? 0.97 : 0.1, edge: n > 0 ? 0.04 : 0.95 }); }
  set(i, v) { if (this.running && net.runs(i)) this.points[i] = v; }
  /** Ausscheiden. Ohne Punkte zählt die überlebte Zeit, aber nur, wenn in diesem Spiel noch niemand Punkte hat */
  raus(i) { if (this.running && net.runs(i) && this.alive[i] && !this._leaving?.has(i)) { (this._leaving ??= new Set()).add(i); this.send('raus', { i, v: this.points[i] || (this.gepunktet ? 0 : Math.round(this.t * 10) / 10) }); } }
  _out(i, v) { if (!this.alive[i]) return; this.alive[i] = false; this.points[i] = v; if (i === this.mich) this.ruf('Ausgeschieden'); this.beiRaus?.(i); }
  get lebende() { return this.players.filter(i => this.alive[i]); }
  fertig() { return this.constructor.letzte ? this.einer() : false; }
  /** Lebt nur noch einer (oder ein Team)? */
  einer() { return this.imTeam ? this.lebendeTeams.length <= 1 : this.lebende.length <= (this.players.length > 1 ? 1 : 0); }
  // --- Leben ---
  /** Jeder hat n Herzen. In neu() aufrufen. */
  herzen(n) { this.hz0 = n; this.hz = this.points.map(() => n); }
  /** Wunde melden: ruft das Gerät auf, das den Treffer rechnet. Bei 0 Herzen ist der Platz raus. von: Schütze, p: Ort */
  wunde(i, n = 1, von = null, p = null) { if (this.running && this.alive[i]) this.send('wunde', { i, n, von, p: p ? [p.x, p.y, p.z].map(x => +x.toFixed(2)) : null }); }
  _wunde(d) { if (!this.alive[d.i]) return; if (this.hz) this.hz[d.i] = clamp(this.hz[d.i] - d.n, 0, this.hz0); const p = d.p ? v3(...d.p) : leute.head(d.i).add(v3(0, -0.25, 0)); if (d.n > 0) { fx.blood(p, 16 + 6 * d.n, 0.05, 0.02); leute.f[d.i]?.zuck(0.7 + 0.2 * d.n); play('blut', { at: p, vol: 0.8 }); if (d.i === this.mich) { play('treffer', { vol: 0.7 }); for (const h of rig.hands) h.buzz(1, 180); } } this.beiWunde?.(d.i, d.n, d.von, p); if (this.hz && this.hz[d.i] <= 0) this.raus(d.i); }
  /** Figur zerplatzt in Stücke und bleibt bis zur nächsten Runde weg */
  zerfetz(i) { const p = leute.head(i); if (leute.f[i]) leute.f[i].hidden = true; fx.fetzen(p.clone().add(v3(0, -0.5, 0)), 10, 0.02); play('kawumm', { at: p, vol: 0.5, rate: 1.3 }); play('schrei', { at: p, vol: 0.8, rate: 0.8 + (net.slots[i]?.who ?? 0) * 0.06 }); }
  /** Etwas später in derselben Runde tun */
  spaeter(s, f) { const r = this.round; this.scope.wait(s).then(() => { if (this.running && this.round === r) f(); }, () => {}); }
  // --- Greifen und Werfen (nur eigene Hände) ---
  /** Ding greifbar machen. o: r, pose, pos/rot (feste Lage in der Hand), can(h), onGrab(h), onDrop(h, v), onHold(h, dt) */
  greif(obj, o = {}) { const d = { obj, r: 0.17, pose: 'griff', ...o, held: null }; this.dinge.push(d); return d; }
  lass(d) { if (d.held) { const h = d.held; d.held = null; h.grab = null; h.pose = null; } }
  ungreif(d) { this.lass(d); this.dinge.splice(this.dinge.indexOf(d), 1); }
  _grab(dt) {
    if (this.mich < 0) return; for (const h of rig.hands) {
      if (!h.grab && h.anyDown && !h.item && !h.gadget && !h.overUi) { let best = null, bd = 9; const p = h.palm; for (const d of this.dinge) { if (d.held || !d.obj.parent || d.can?.(h) === false) continue; const q = d.obj.getWorldPosition(P), l = Math.min(q.distanceTo(p), q.distanceTo(h.tip)); if (l < d.r * (rig.xr ? 1 : 1.6) * rig.scale.x && l < bd) { bd = l; best = d; } } if (best) { h.grab = best; best.held = h; h.pose = best.pose; h.buzz(0.5, 30); play('klick', { at: p, rate: 0.8, vol: 0.5 }); M.compose(h.pos, h.quat, ONE).invert(); best.obj.updateWorldMatrix(true, false); best.rel = best.pos ? new THREE.Matrix4().compose(v3(...best.pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(best.rot ?? [0, 0, 0]))), ONE) : M.clone().multiply(best.obj.matrixWorld); best.s0 = best.obj.scale.x; best.onGrab?.(h); } }
      const d = h.grab; if (!d) continue; if (d.held !== h) { h.grab = null; h.pose = null; continue; } if (h.any || !h.active) { if (d.free) d.onHold?.(h, dt); else { M.compose(h.pos, h.quat, ONE).multiply(d.rel); const pm = d.obj.parent.matrixWorld; M.premultiply(Q4.copy(pm).invert()); M.decompose(d.obj.position, d.obj.quaternion, P); d.onHold?.(h, dt); } } else { d.held = null; h.grab = null; h.pose = null; d.onDrop?.(h, h.vel.clone()); }
    }
  }
  /** Wurf etwas auf das nächste Ziel in Flugrichtung lenken. targets: Weltorte, max: Winkel im Bogenmaß */
  lenk(from, vel, targets, max = 0.22, g = 9.8, share = 0.75) { const s = Math.max(vel.length(), 4); let best = null, ba = max; for (const t of targets) { const d = t.clone().sub(from), l = d.length(), T = l / s, need = d.divideScalar(T); need.y += g * T / 2; const a = need.angleTo(vel); if (a < ba) { ba = a; best = need; } } return best ? vel.clone().lerp(best, share) : vel; }
  /** Sichtbares Geschoss. o: id, vel, g, life, r, spin, scale, face (Nase in Flugrichtung), hit(p, von, dt) → true beendet, end(p) */
  flug(from, o) {
    const m = o.mesh ?? make(o.id ?? 'patrone'); if (o.scale) m.scale.setScalar(o.scale); m.position.copy(from); W.scene.add(m); const v = o.vel.clone(), a = from.clone(); let t = 0; const aim = () => { if (o.face !== false && v.lengthSq() > 0.01) { M.lookAt(ZERO, v, UP); m.quaternion.setFromRotationMatrix(M); } }; if (!o.spin) aim();
    const off = this.scope.tick(dt => { t += dt; a.copy(m.position); v.y -= (o.g ?? 0) * dt; m.position.addScaledVector(v, dt); if (o.spin) { m.rotation.x += o.spin * dt; m.rotation.y += o.spin * 0.6 * dt; } else aim(); if (o.trail) o.trail(m.position, dt); const hit = o.hit?.(m.position, a, dt); if (hit || t > (o.life ?? 3)) { off(); if (!o.keep || !hit) m.removeFromParent(); o.end?.(m.position, hit, m, v); } }); return { m, v, stop: () => { off(); m.removeFromParent(); } };
  }
  /** Trifft ein Geschoss auf dem Stück a–b den Platz j? Liefert 'kopf', 'koerper' oder null */
  trifft(a, b, j, r = 0.04) { const h = leute.head(j); if (Spiel.strecke(h, a, b) < 0.15 + r) return 'kopf'; for (const y of [0.38, 0.72, 1.08]) if (h.y - y > -0.1 && Spiel.strecke(H1.copy(h).setY(h.y - y), a, b) < 0.22 + r) return 'koerper'; return null; }
  /** Munition anmelden (in build). o: id oder mesh() Modell, g Schwerkraft, life, r Trefferradius, scale, spin, trail(p, dt), ton, laut, blitz (Größe),
   *  ziele 'gegner' | 'alle', wand(p, a, i) → true: prallt ab, amBoden(p, i), treffer(i, j, p, 'kopf'|'koerper') läuft nur beim Schützen, dort wunde() oder add() rufen */
  munition(n, o) { (this.mun ??= {})[n] = o; if (!this._mun) { this._mun = true; this.on('fg', d => { if (!net.runs(d.i)) this._fliegt(d.i, d.n, v3(...d.p), v3(...d.v)); }); } }
  /** Platz i feuert von p mit Tempo v. Bei allen sichtbar. */
  feuer(i, n, p, v) { const z = x => [x.x, x.y, x.z].map(q => +q.toFixed(2)); this.send('fg', { i, n, p: z(p), v: z(v) }); return this._fliegt(i, n, p.clone(), v.clone()); }
  _fliegt(i, n, p, v) {
    const m = this.mun[n]; if (m.ton) play(m.ton, { at: p, vol: m.laut ?? 0.7 }); if (m.blitz) fx.flash(p, m.blitz);
    return this.flug(p, { id: m.id, mesh: m.mesh?.(), vel: v, g: m.g ?? 0, life: m.life ?? 1.5, scale: m.scale, spin: m.spin, face: m.face, trail: m.trail, hit: (q, a) => { if (m.wand?.(q, a, i)) return true; for (const j of m.ziele === 'alle' ? this.lebende : this.gegner(i)) { if (j === i) continue; const w = this.trifft(a, q, j, m.r); if (w) { if (net.runs(i) && this.running) m.treffer?.(i, j, q.clone(), w); return true; } } if (q.y < (m.tief ?? 0)) { m.amBoden ? m.amBoden(q.clone(), i) : fx.puff(q, 3, 0.08, 0.3); return true; } return false; } });
  }
  /** Abstand eines Punktes zur Strecke a–b */
  static strecke(p, a, b) { const d = P.copy(b).sub(a), l = d.lengthSq(); const k = l ? clamp((p.x - a.x) * d.x / l + (p.y - a.y) * d.y / l + (p.z - a.z) * d.z / l) : 0; return Math.hypot(p.x - a.x - d.x * k, p.y - a.y - d.y * k, p.z - a.z - d.z * k); }
  /** Anfangstempo, das von a nach b trifft. err: Streuung in m am Ziel */
  static bogen(a, b, speed, g = 9.8, err = 0) { const d = b.clone().sub(a); if (err) d.add(v3(rand(-err, err), rand(-err, err), rand(-err, err))); const T = d.length() / speed; d.divideScalar(T); d.y += g * T / 2; return d; }
  /** Erstes Ereignis gewinnt: Ziel id gehört Platz i. Bei allen läuft danach fn(d). */
  treffer(name, fn) { const tot = this.tot ??= new Set(); this.on(name, d => { const k = name + d.id; if (tot.has(k)) return; tot.add(k); fn(d); }); }
  // --- Anzeige ---
  ruf(text, s = 1.2, size = 0.24) { const y = rig.yaw, p = rig.head.add(v3(-Math.sin(y) * 2.1, 0.16, -Math.cos(y) * 2.1)); fx.word(text, p, size, { life: s }); }
  /** Spalten der Anzeigetafel: je Spieler oder je Team */
  _spalten() { return this.imTeam ? this.teams.map((T, t) => ({ name: this.teamName(t), wert: this.zeigTeam(t), da: T.some(i => this.alive[i]), total: this.ttotal[t], hz: T, unter: this.form === 'team' && this.teams.length > 2 ? T.map(nameOf).join(', ') : this.form === 'drei' && !t ? T.map(nameOf).join(', ') : '' })) : this.players.map(i => ({ name: nameOf(i), wert: this.zeig(this.points[i]), da: this.alive[i], total: this.total[i], hz: [i] })); }
  _hud() {
    const [x0, y, z0, r0, s] = this.hudAt, me = this.st[net.mySlot()], w0 = this.rund && me ? me.rotation.y : 0, x = z0 * Math.sin(w0) + (this.rund || !me ? x0 : x0 + me.position.x * 0.85), z = z0 * Math.cos(w0), r = r0 + w0, b = this.hud = new Board(2.4, 0.86, b => {
      const t = Math.max(0, Math.ceil(this.zeit - this.t)), C = this.constructor, S = this._spalten(), n = S.length, w = 2.2 / n; b.text(C.titel, 0.1, 0.06, { size: 0.13, font: TITLE, fit: 1.5 }); b.text(this.round ? (C.runden > 1 ? `Runde ${this.round} von ${C.runden}` : '') : '', 1.62, 0.09, { size: 0.05 }); b.text(this.round ? String(t) : '', 2.28, 0.04, { size: 0.17, font: TITLE, align: 'right' }); b.rule(0.1, 0.235, 2.2, 0.004);
      S.forEach((q, k) => { const X = 0.1 + k * w, tone = q.da ? undefined : 0.45; b.text(q.name, X + w / 2, 0.28, { size: 0.075, font: TITLE, align: 'center', fit: w - 0.06, tone }); b.text(q.wert, X + w / 2, 0.375, { size: 0.19, font: TITLE, align: 'center', tone }); if (q.unter) b.text(q.unter, X + w / 2, 0.8, { size: 0.034, align: 'center', fit: w - 0.06, tone: 0.75 });
        if (C.runden > 1) for (let e = 0; e < q.total; e++) b.rect(X + w / 2 - q.total * 0.024 + e * 0.048, 0.66, 0.034, 0.034, 0.93); if (this.hz) q.hz.forEach((i, m) => { const N = this.hz0; for (let e = 0; e < N; e++) { const c = Math.min(0.05, (w - 0.1) / q.hz.length / N), g = b.g, R = b.res, hx = (X + w / 2 + (m - (q.hz.length - 1) / 2) * (N * c + 0.05) + (e - (N - 1) / 2) * c) * R, hy = 0.735 * R, k2 = c * 0.42 * R; g.beginPath(); g.moveTo(hx, hy + k2); g.bezierCurveTo(hx - k2 * 1.9, hy - k2 * 0.2, hx - k2 * 0.7, hy - k2 * 1.5, hx, hy - k2 * 0.45); g.bezierCurveTo(hx + k2 * 0.7, hy - k2 * 1.5, hx + k2 * 1.9, hy - k2 * 0.2, hx, hy + k2); g.fillStyle = e < this.hz[i] ? '#f2f2f2' : '#3a3a3a'; g.fill(); } });
        if (!q.da) b.text('raus', X + w / 2, 0.6, { size: 0.05, align: 'center', tone: 0.6 }); }); if (C.runden > 1 && !this.hz && !S.some(q => q.unter)) b.text('Kästchen: Punkte aus den Runden', 1.2, 0.755, { size: 0.036, align: 'center', tone: 0.7 });
    }, { res: 420 }); b.position.set(x, y, z); b.rotation.y = r; b.scale.setScalar(s); b.enabled = false; this.root.add(b);
  }
  zeig(v) { return String(Math.round(v)); }
  zeigTeam(t) { return this.zeig(this.wert(t)); }
  // --- Ablauf ---
  build() {} neu() {} ich() {} bot() {} immer() {}
  async start() {
    let t0 = null; const off = net.on('sp', d => { if (d.k === 'los' && d.r === this.round) t0 = d.d; }); await net.barrier(this.scope, `runde${Spiel.nr}-${this.round}`, 12); if (net.isHost) net.send('sp', { k: 'los', d: net.now() + 3.3, r: this.round }); await this.scope.until(() => t0 !== null, 15); off(); if (t0 === null) t0 = net.now() + 3.3; let n = 4;
    await this.scope.until(() => { const l = Math.ceil(t0 - net.now()); if (l < n && l > 0 && l < 4) { n = l; this.ruf(String(l), 0.8, 0.42); play('tock', { vol: 0.7 }); } return net.now() >= t0; }); this.t0 = t0; this.t = 0; this.ruf('Los!', 0.9, 0.42); play('glocke', { vol: 0.8 }); this.running = true;
  }
  async runde(r) {
    this.round = r; this.sieger = null; this._sg = false; this.tp.fill(0); leute.f.forEach(f => { f.hidden = false; }); this.points.fill(0); this.alive.fill(true); this.vorn_ = 0; this.done.clear(); this.sent.fill(0); this._leaving = null; this.tot?.clear(); this.t = 0; this.neu(r); await this.start(); let last = -1, hud = 0, tick10 = 99;
    const off = this.scope.tick(dt => {
      if (!this.running) return; this.t = net.now() - this.t0; if (this.mich >= 0 && this.alive[this.mich]) this.ich(this.mich, dt); this._vorsprung(dt); for (const i of this.players) if (net.isBot(i) && this.alive[i]) { this.dran_ = i; this.bot(i, dt * this._eil(i), leute.body[i], leute.f[i]); } this.dran_ = null;
      const s = Math.floor(this.t * 4); if (s !== last) { last = s; for (const i of this.players) if (net.runs(i) && this.sent[i] !== this.points[i]) { this.sent[i] = this.points[i]; if (net.active) this.send('pkt', { i, v: this.points[i] }); } const l = Math.ceil(this.zeit - this.t); if (l <= 5 && l < tick10 && l > 0) { tick10 = l; play('tick', { vol: 0.6 }); } } if ((hud -= dt) <= 0) { hud = 0.25; this.hud.redraw(); }
    });
    await this.scope.until(() => this.t >= this.zeit || this.sieger !== null || this.fertig()); this.running = false; off(); play('glocke', { vol: 0.9, rate: 0.8 }); this.ruf('Schluss!', 1.1, 0.32); for (const h of rig.hands) h.grab && this.lass(h.grab); this.ende?.(r);
    for (const i of this.players) if (net.runs(i)) this.send('ende', { i, v: this.points[i] }); await this.scope.until(() => this.players.every(i => this.done.has(i) || (!net.isHost && net.slots[i].bot && false)), 6); for (const i of this.players) if (this.done.has(i)) this.points[i] = this.done.get(i); this.hud.redraw(); await this.scope.wait(1.1);
  }
  /** Rang der Teams nach einer Runde. Alle Geräte haben hier dieselben Zahlen. */
  _teamrang() { const L = this.lebendeTeams, C = this.constructor; let s = this.sieger; if (s === null && C.letzte && L.length === 1) s = L[0]; if (s === null) s = this.entscheid(); const v = this.teams.map((_, t) => this.wert(t) + (t === s ? 1e7 : 0) + (C.letzte && L.includes(t) ? 1e6 : 0)); return Spiel.rang(this.teams.map((_, t) => t), v); }
  /** Rangliste [[platz, …]] nach Wert, Gleichstand teilt sich den Rang */
  static rang(ids, val) { const s = [...ids].sort((a, b) => val[b] - val[a] || a - b), r = {}; s.forEach((i, k) => { r[i] = k && val[i] === val[s[k - 1]] ? r[s[k - 1]] : k; }); return { order: s, rank: r }; }
}
const ONE = v3(1, 1, 1), ZERO = v3(), UP = v3(0, 1, 0), Q4 = new THREE.Matrix4(), H1 = v3();
export const TEAMS = ['Krähen', 'Ratten', 'Wölfe', 'Spinnen'], FORM = { alle: 'Jeder gegen jeden', zwei: '2 gegen 2', drei: '3 gegen 1', team: 'Team gegen Team' };
/** Münzen je Platz i für ein Ergebnis. mal: Verdoppler */
export function lohnVon(res, i, mal = 1) { const r = res.rank[i]; if (r === undefined) return 0; const L = res.teams?.length > 2 && res.form !== 'alle' ? [10, 6, 3, 1] : res.form === 'zwei' || res.form === 'team' ? [10, 3] : res.form === 'drei' ? (r ? [0, 2] : res.teams[res.teamOrder[0]].length === 1 ? [15] : [8]) : [10, 6, 3, 1]; return (L[r] ?? 0) * mal; }
/** Zuschlag für alle, die im Chaos-Modus berauscht gespielt haben */
export const RAUSCHLOHN = 6;

/** Wer berauscht antritt, behält den Rausch bis zum Ende. Jeder meldet sich selbst, für die Bots würfelt der Gastgeber. */
async function wirIstHigh(s, n) {
  const H = net.slots.map(() => null), off = s.onStop(net.on('high', d => { if (d.n === n) H[d.i] = d.h; })), me = net.mySlot(); net.slots.forEach((_, i) => { if (net.isBot(i)) net.send('high', { n, i, h: Math.random() < 0.4 }); else if (i === me) net.send('high', { n, i, h: trip.rest > 0 }); });
  await s.until(() => H.every(x => x !== null), 8); off(); s.offs.delete(off); return H.map(x => !!x);
}
/** Ein Minispiel komplett durchführen. C: Klasse oder Eintrag aus liste.js. o: players, teams, seed, mal (Verdoppler), schnell, chaos
 *  Ergebnis auf allen Geräten gleich: {order, rank, points, form, teams, teamOrder, teamRank, high} */
export async function runSpiel(parent, C, o) {
  const lade = C.lade ? C.lade() : Promise.resolve(C); if (!o.schnell) await vorstellung(parent, C, o, lade); C = await lade; Spiel.nr = (Spiel.nr ?? 0) + 1;
  const s = new Scope(parent), high = o.chaos ? await wirIstHigh(s, Spiel.nr) : net.slots.map(() => false), me = net.mySlot(); if (high[me]) trip.halten = true;
  const g = new C(s, o); g.high = high; W.scene.add(g.root); noShadow(); mood({}); belt.enabled = C.guertel; leute.anchors = []; leute.f.forEach((f, i) => { leute.anchor(i, null); f.hidden = false; }); leute.teams(g.imTeam ? g.teams : null, g.form); leute.body.forEach((b, i) => { b.extra = high[i] ? [0, 1, 0, 40, 0, 1] : null; }); rig.seatOn(null); rig.size(1);
  s.onStop(() => { g.weg?.(); rig.size(1); leute.f.forEach(f => f.scale.setScalar(1)); if (trip.halten) { trip.halten = false; trip.rest = Math.min(trip.rest, 3); } for (const h of rig.hands) { h.grab = null; h.pose = null; } leute.dropAll(); leute.teams(net.rules.teams ? net.teams() : null, 'team'); leute.f.forEach(f => { f.hidden = false; }); leute.body.forEach(b => { b.fn = b.L = b.R = b.H = b.extra = null; }); rig.walk = null; rig.hideHands = false; belt.enabled = true; dispose(g.root); noShadow(); });
  Batch.fern = C.nah; g.build(); Batch.fern = Infinity; g.stellen(); g.root.updateMatrixWorld(true); if (g.schatten !== false) bakeShadow(W.renderer, g.root, v3(...(g.schatten?.at ?? [0, 0, -3])), g.schatten?.r ?? 14); g._hud(); s.tick(dt => { g._grab(dt); g.immer(dt); }); g.werkzeug?.(); music(C.musik);
  await rig.iris(s, true, 0.5);
  for (let r = 1; r <= C.runden; r++) {
    if (r > 1) { g.stellen(); g.ruf(`Runde ${r} von ${C.runden}`, 1.4); await s.wait(1.3); } await g.runde(r); const T = g.imTeam ? g.TR = g._teamrang() : null; if (C.runden === 1) continue;
    if (T) g.teams.forEach((_, t) => { g.ttotal[t] += g.teams.length - 1 - T.rank[t]; }); else { const { rank } = Spiel.rang(g.players, g.points); for (const i of g.players) g.total[i] += Math.max(0, g.players.length - 1 - rank[i]); } g.hud.redraw();
    if (T && g.teams.length === 2 && Math.max(...g.ttotal) > C.runden / 2) break; // bei zwei Teams ist nach zwei Siegen Schluss
  }
  let res; if (g.imTeam) { const T = C.runden > 1 ? Spiel.rang(g.teams.map((_, t) => t), g.ttotal) : g.TR, rank = {}, points = g.points.map(() => 0); g.teams.forEach((M, t) => { for (const i of M) { rank[i] = T.rank[t]; points[i] = C.runden > 1 ? g.ttotal[t] : g.wert(t); } }); res = { order: T.order.flatMap(t => g.teams[t]), rank, points, teamOrder: T.order, teamRank: T.rank }; }
  else { if (C.runden === 1) g.total = g.points.slice(); res = { ...Spiel.rang(g.players, g.total), points: g.total.slice() }; }
  Object.assign(res, { form: C.form, teams: g.teams, high }); await siegerehrung(s, g, res, o); await rig.iris(s, false, 0.4); s.stop(); return res;
}
async function siegerehrung(s, g, res, o) {
  const me = net.mySlot(), mine = res.rank[me], letzter = Math.max(...Object.values(res.rank)), Z = g.imTeam ? res.teamOrder.map(t => ({ name: g.teams[t].map(nameOf).join(' + '), rang: res.teamRank[t], wert: g.constructor.runden > 1 ? String(g.ttotal[t]) : g.zeigTeam(t), i: g.teams[t][0], ich: g.teams[t].includes(me), high: g.teams[t].some(i => res.high[i]) })) : res.order.map(i => ({ name: nameOf(i), rang: res.rank[i], wert: g.zeig(res.points[i]), i, ich: i === me, high: res.high[i] }));
  play(mine === 0 ? 'fanfare' : mine === undefined ? 'jubel' : 'ohh', { vol: 0.8 }); leute.body.forEach((b, i) => { b.fn = b.L = b.R = b.H = null; if (res.rank[i] !== undefined) b.gest = res.rank[i] === 0 ? 'jubel' : res.rank[i] === letzter ? 'trauer' : 'ruhe'; });
  const sieger = g.imTeam && g.form === 'drei' && g.teams[res.teamOrder[0]].length > 1 ? 'Die drei gewinnen' : g.imTeam && g.teams[res.teamOrder[0]].length > 1 ? `${Z[0].name} gewinnen` : `${Z[0].name} gewinnt`, unent = Z.length > 1 && Z.every(z => z.rang === 0);
  const b = new Board(1.15, 0.36 + Z.length * 0.12, b => { b.text(unent ? 'Unentschieden' : sieger, b.w / 2, 0.05, { size: 0.115, font: TITLE, align: 'center', fit: 1 }); Z.forEach((z, k) => { const y = 0.215 + k * 0.12; b.text(`${z.rang + 1}.`, 0.09, y, { size: 0.08, font: TITLE }); b.text(z.name, 0.2, y, { size: 0.08, font: TITLE, fit: 0.42 }); b.text(`${z.wert}${g.constructor.runden > 1 ? ' Rundenpunkte' : ' ' + g.constructor.einheit}${z.high ? ', berauscht' : ''}`, 0.66, y + 0.024, { size: 0.03, fit: 0.24 }); if (o.mal) b.text(`+${lohnVon(res, z.i, o.mal) + (z.high ? RAUSCHLOHN : 0)}`, 1.07, y, { size: 0.08, font: TITLE, align: 'right' }); if (z.ich) b.rule(0.085, y + 0.092, 0.98, 0.003); }); }), y = rig.yaw;
  b.position.copy(rig.head).add(v3(-Math.sin(y) * 1.7, -0.05, -Math.cos(y) * 1.7)); b.position.y = rig.position.y + 1.5; b.rotation.y = y; b.mesh.material.depthTest = false; b.mesh.renderOrder = 40; W.scene.add(b); s.onStop(() => b.free()); await s.wait(o.schnell ? 1.5 : 5.5); b.free();
}
/** Zuschauer im Halbrund, ruhig stehend */
export function publikum(root, n, R, o = {}) { const parts = [0, 1, 2].map(k => many('publikum' + (k + 1), Math.ceil(n / 3))); for (const p of parts) root.add(p.group); for (let i = 0; i < Math.ceil(n / 3) * 3; i++) { const a = (o.from ?? -1.2) + ((o.to ?? 1.2) - (o.from ?? -1.2)) * (i + 0.5) / n + rand(-0.01, 0.01), q = R + (i % 2) * 0.8; parts[i % 3].set((i / 3) | 0, v3(Math.sin(a) * q, (o.y ?? 0) + (i % 2) * 0.35, -Math.cos(a) * q + (o.z ?? 0)), -a, 0.95 + (i * 7 % 5) * 0.03); } return parts; }
export { THREE, W, v3, clamp, rand, rig, net, leute, nameOf, fx, play, make, many, mood, lamp, U, Label, Board, TITLE, belt };
