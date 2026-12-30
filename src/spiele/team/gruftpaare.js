// Gruftpaare: Memory mit aufrechten Särgen. Beide Partner müssen zugleich je eine Klappe aufhalten, hinter der dieselbe Leiche steht.
import { THREE, mood, lamp } from '../spiel.js';
import { Lauf } from '../lauf.js';
import { room } from '../../kern/kulisse.js';
import { Batch } from '../../kern/modelle.js';
import { UP, mitTeam, Schar, euler, autsch, W, v3, clamp, rand, rig, net, leute, fx, play, Label } from './_mgt2.js';

const LEICHEN = ['koenig', 'braut', 'mumie', 'kapitaen', 'narr', 'henker', 'zylinder', 'koch'], NAME = { koenig: 'König', braut: 'Braut', mumie: 'Mumie', kapitaen: 'Kapitän', narr: 'Narr', henker: 'Henker', zylinder: 'Baron', koch: 'Koch', vampir: 'Es lebt!' };
const PLAN = { 2: { x: 5, z: 3, inseln: [0], je: 4, arten: 5 }, 3: { x: 6, z: 4, inseln: [0], je: 6, arten: 7 }, 4: { x: 7, z: 5, inseln: [-1.5, 1.5], je: 4, arten: 8 } }, GAP = 1.1, HALTE = 0.55, BISS = 0.85, NEU = 9; // so lange zusammen aufhalten, bis zum Biss, bis neue Leichen kommen
export class Gruftpaare extends mitTeam(Lauf) {
  static titel = 'Gruftpaare'; static form = 'team'; static art = 'Gedächtnis'; static runden = 1; static zeit = 95; static musik = 'spuk'; static guertel = false; static einheit = 'Paare'; static paket = 'mgt2'; tempo = 2.6;
  static text = {
    ziel: 'In den Särgen stehen je zwei gleiche Leichen. Findet Paare: Beide Partner müssen zur selben Zeit je einen Sarg mit derselben Leiche aufhalten.',
    links: 'Mit dem Stick gehst du durch die Gruft. Mit jeder Hand kannst du eine Klappe öffnen, aber immer nur eine zur selben Zeit.', rechts: 'Pack den Ring der Klappe und zieh sie auf. Halte sie offen, bis dein Partner seine gefunden hat.',
    koerper: 'Sagt euch laut, wen ihr seht. Über deinem offenen Sarg liest nur dein Partner den Namen.', punkte: 'Ein Paar bringt zwei Punkte. Danach wird der Sarg zugenagelt und nach einer Weile neu belegt. Ein Biss kostet einen Punkt.',
    tipp: 'Hinter manchen Klappen lebt noch etwas. Siehst du Fangzähne, lass sofort los. Schlag fremde Klappen zu, dann sind die Finger dazwischen.' };
  static tasten = [['B', 'greif', 'Klappe packen und aufziehen'], ['B', 'hand', 'Fremde Klappen zuschlagen'], ['L', 'stick', 'Gehen'], ['R', 'stick', 'Drehen']];
  static film = { ab: 14, folge: true, k: [[2.0, 1.95, 0.3, -0.2, 1.4, -0.2, 64], [-2.0, 1.95, 0.25, 0.2, 1.35, -0.2, 64]] };

  build() {
    const g = this.root, n = this.teams.length, F = PLAN[n], BX = this.BX = F.x * GAP / 2 + 0.75, BZ = this.BZ = F.z * GAP / 2 + 0.95 + (F.inseln.length > 1 ? 0.75 : 0.35); mood({ sun: [0.2, 0.9, 0.35], shade: 0.38, light: 0.82, fog: [0.04, 7, 24, 1] });
    this.teams.forEach((T, t) => { const e = (t - (n - 1) / 2) * Math.min(1.9, (2 * BX - 2) / n); this.stand(t, e, BZ - 0.95); T.forEach((_, k) => this.platz(t, k, k ? 0.36 : -0.36, 0)); }); if (n === 4) this.teams.forEach((T, t) => { const s = t < 2 ? 1 : -1; this.S[t].position.set((t % 2 ? 1 : -1) * 1.9, 0, s * (BZ - 0.95)); this.S[t].rotation.y = s > 0 ? 0 : Math.PI; this.S[t].updateMatrixWorld(true); T.forEach((i, k) => { this.st[i].removeFromParent(); this.platz(t, k, k ? 0.4 : -0.4, 0); }); });
    g.add(room(2 * BX + 0.9, 4.6, 2 * BZ + 0.9, { floor: 'fliesen', wall: 'ziegel', ceil: 'ziegel', tone: 0.34, tile: 2.4 }));
    // Särge an den Wänden und Rücken an Rücken auf den Inseln. Jeder: Ort, Blickrichtung
    this.C = []; const dazu = (x, z, yaw) => this.C.push({ x, z, yaw, id: this.C.length }); for (let k = 0; k < F.x; k++) { const x = (k - (F.x - 1) / 2) * GAP; dazu(x, -BZ + 0.24, 0); dazu(x, BZ - 0.24, Math.PI); } for (let k = 0; k < F.z; k++) { const z = (k - (F.z - 1) / 2) * GAP; dazu(-BX + 0.24, z, Math.PI / 2); dazu(BX - 0.24, z, -Math.PI / 2); }
    this.waende = []; for (const iz of F.inseln) { for (let k = 0; k < F.je; k++) { const x = (k - (F.je - 1) / 2) * GAP * 0.86; dazu(x, iz + 0.225, 0); dazu(x, iz - 0.225, Math.PI); } this.waende.push({ x: 0, z: iz, w: F.je * GAP * 0.86, d: 0.88 }); }
    const b = new Batch(60); for (const c of this.C) { c.q = euler(0, c.yaw, 0); c.o = v3(c.x, 0, c.z); b.put('mgt2_sargstand', c.x, 0, c.z, c.yaw); c.kn = this._cw(c, 0.23, 1.52, 0.25); c.an = this._cw(c, -0.31, 1.52, 0.215); }
    for (const iz of F.inseln) for (const s of [1, -1]) { b.put('kerzen', s * (F.je * GAP * 0.43 + 0.2), 0, iz, s, 1); this.waende.push({ x: s * (F.je * GAP * 0.43 + 0.2), z: iz, r: 0.18 }); } const lang = n === 2 ? 1 : 2; for (let k = 0; k < lang; k++) b.put('kronleuchter', lang === 1 ? 0 : (k ? 1 : -1) * BX * 0.45, 4.55, 0, k, 1);
    for (let k = -1; k <= 1; k++) b.put('mgt2_bogen', 0, 0, k * (BZ - 0.28), 0, [(BX - 0.05) / 2, 1.1, 0.7]); for (const s of [1, -1]) for (const e of [1, -1]) { b.put('schaedelhaufen', s * (BX - 0.15), 0, e * (BZ - 0.15), s * e, 0.55); b.put('fackel', s * (BX + 0.28), 1.0, e * (BZ * 0.45) + 0.55, 0, 0.8); } for (let k = 0; k < 8; k++) b.put('schaedel~', (k - 3.5) * BX / 4.2, 2.18, (k % 2 ? 1 : -1) * (BZ - 0.22), k, 0.9); b.put('ratte_klein', 0.4, 2.14, F.inseln[0] + 0.1, 1, 1); b.put('ratte_klein', -1.1, 2.14, F.inseln[0] - 0.15, 2.6, 1); g.add(b.build());
    this.klappe = new Schar(g, 'mgt2_sargklappe', this.C.length); this.bretter = new Schar(g, 'mgt2_bretter', this.C.length); this.tot_ = {}; for (const k of [...LEICHEN.slice(0, F.arten), 'vampir']) this.tot_[k] = new Schar(g, 'mgt2_l_' + k, 10); this.schrift = this.players.map(() => { const l = new Label('', { size: 0.2, bill: true }); l.visible = false; g.add(l); return l; });
    lamp(0, v3(-BX * 0.5, 2.7, 0), 5.5, 0.42); lamp(1, v3(BX * 0.5, 2.7, 0), 5.5, 0.42); this.hudAt = [0, 3.5, -BZ + 0.72, 0, 1.1]; this.schatten = { r: Math.max(BX, BZ) + 0.6, at: [0, 0, 0] };
    this.on('auf', d => { const c = this.C[d.c]; this.zu_[d.i] = null; this.auf[d.i] = { c: d.c, t: this.t }; c.wer = d.i; c.ab = this.t; play('s_tuer', { at: c.kn, vol: 0.5, rate: rand(1.1, 1.4) }); if (this.art[d.c] === 'vampir') play('s_fauch', { at: c.kn, vol: 0.7 }); });
    this.on('zu', d => { const a = this.auf[d.i]; if (!a) return; const c = this.C[a.c]; if (c.wer === d.i) c.wer = -1; delete this.auf[d.i]; play('klopfen', { at: c.kn, vol: 0.5, rate: 1.2 }); });
    this.on('knall', d => { const a = this.auf[d.i]; if (!a || a.c !== d.c) return; const c = this.C[d.c]; c.wer = -1; delete this.auf[d.i]; this.sperre[d.i] = this.t + 1.2; autsch(c.kn, 18); play('hacken', { at: c.kn, vol: 0.9, rate: 0.7 }); leute.f[d.i]?.zuck(1); fx.word('Finger!', c.kn.clone().add(v3(0, 0.3, 0)), 0.15); if (d.i === this.mich) { for (const h of rig.hands) h.buzz(1, 250); play('treffer', { vol: 0.8 }); } });
    this.on('biss', d => { const a = this.auf[d.i]; if (!a) return; const c = this.C[a.c]; c.wer = -1; delete this.auf[d.i]; this.sperre[d.i] = this.t + 2; c.biss = this.t; autsch(c.kn, 34); play('s_biss', { at: c.kn, vol: 1 }); play('schrei', { at: c.kn, vol: 0.7 }); leute.f[d.i]?.zuck(1.4); if (this.chef) this.teamAdd(this.team(d.i), -1, c.kn.clone().add(v3(0, 0.45, 0))); if (d.i === this.mich) { this.ruf('Gebissen', 1.2, 0.2); for (const h of rig.hands) h.buzz(1, 400); } });
    this.on('paar', d => { if (d.nr !== this.paare_) return; this.paare_++; for (const x of [d.a, d.b]) { const c = this.C[x]; if (c.wer >= 0) { this.sperre[c.wer] = this.t + 0.25; delete this.auf[c.wer]; } c.wer = -1; this.nagel[x] = this.t; fx.puff(c.kn, 5, 0.1, 0.7); play('nagel', { at: c.kn, vol: 1 }); } const k = this.art[d.a]; for (const x of [d.a, d.b]) fx.word(NAME[k], this.C[x].kn.clone().add(v3(0, 0.5, 0)), 0.17); play('richtig', { at: this.C[d.a].kn, vol: 0.6 }); if (this.chef) this.teamAdd(d.t, 2, this.C[d.b].kn.clone().add(v3(0, 0.75, 0))); this.neuK[d.a] = this.neuK[d.b] = this.folge[d.nr % this.folge.length]; });
  }
  _cw(c, x, y, z) { return v3(x, y, z).applyAxisAngle(UP, c.yaw).add(v3(c.x, 0, c.z)); }
  _cl(c, p) { return p.clone().sub(v3(c.x, 0, c.z)).applyAxisAngle(UP, -c.yaw); }
  neu() {
    super.neu(); this.leer(); const q = this.rng, F = PLAN[this.teams.length], N = this.C.length, L = []; for (let k = 0; L.length < F.arten * 4; k++) { const a = LEICHEN[k % F.arten]; L.push(a, a); } while (L.length < N) L.push('vampir'); for (let i = L.length - 1; i > 0; i--) { const j = q.int(0, i); [L[i], L[j]] = [L[j], L[i]]; }
    this.art = L; this.folge = Array.from({ length: 80 }, () => LEICHEN[q.int(0, F.arten - 1)]); this.auf = {}; this.zu_ = {}; this.sperre = {}; this.nagel = {}; this.neuK = {}; this.paare_ = 0; this.weiss = this.teams.map(() => new Map()); this.zusammen = this.teams.map(() => 0); for (const c of this.C) { c.wer = -1; c.w = 0; c.ab = -9; c.biss = -9; } for (const h of rig.hands) h.kl = undefined;
  }
  _grenze(n) { super._grenze(n); n.x = clamp(n.x, -this.BX + 0.72, this.BX - 0.72); n.z = clamp(n.z, -this.BZ + 0.72, this.BZ - 0.72); n.y = 0; }
  _frei(c) { return c.wer < 0 && this.nagel[c.id] === undefined; }
  immer(dt) {
    super.immer(dt); if (!this.art) return; const S = this.tot_, K = this.klappe.beginn(); this.bretter.beginn(); for (const k in S) S[k].beginn(); const ich = this.mich, mein = ich >= 0 ? this.team(ich) : -1;
    for (const c of this.C) {
      const zu = this.nagel[c.id] !== undefined, wer = c.wer, soll = wer < 0 ? 0 : wer === ich && c.zieh !== undefined ? c.zieh : 1.75; c.w += (soll - c.w) * (1 - Math.exp(-(wer < 0 ? 16 : 12) * dt)); K.setz(c.an, c.q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(UP, -c.w)));
      if (zu) { const u = this.t - this.nagel[c.id]; if (u < NEU) this.bretter.setz(this._cw(c, 0, 1.52, 0.235), c.q, 1); else if (this.chef || u > NEU) { delete this.nagel[c.id]; this.art[c.id] = this.neuK[c.id]; for (const w of this.weiss) w.delete(c.id); fx.puff(c.kn, 3, 0.08, 0.4); } }
      if (c.w > 0.06) { const k = this.art[c.id], u = this.t - c.ab, vor = k === 'vampir' && wer >= 0 ? clamp((u - 0.35) / 0.5) ** 2 * 0.3 : 0; S[k]?.setz(this._cw(c, 0, 1.54, -0.02 + vor), c.q.clone().multiply(euler(0.05 + vor * 0.5, 0, k === 'vampir' ? 0 : 0.06 * Math.sin(c.id * 3)))); }
    }
    K.ende(); this.bretter.ende(); for (const k in S) S[k].ende(); this.players.forEach((i, k) => { const a = this.auf[i], l = this.schrift[k], an = a && this.t - a.t > 0.25 && this.team(i) === mein && i !== ich; l.visible = !!an; if (an) { const c = this.C[a.c], t = NAME[this.art[a.c]]; l.position.set(c.x, 2.5, c.z).add(v3(0, 0, 0.3).applyAxisAngle(UP, c.yaw)); if (l.was !== t) l.set(l.was = t); } });
    // Was einer aufhält, sieht auch sein Partner, gleich auf welchem Gerät
    for (const i of this.players) { const a = this.auf[i]; if (a && this.t - a.t > 0.25) this._merk(i, this.team(i), a.c); }
    if (this.running && this.chef) this.teams.forEach((T, t) => { const [a, b] = T.map(i => this.auf[i]), gut = a && b && a.c !== b.c && this.art[a.c] === this.art[b.c] && this.art[a.c] !== 'vampir'; this.zusammen[t] = gut ? this.zusammen[t] + dt : 0; if (this.zusammen[t] > HALTE) { this.zusammen[t] = -1; this.send('paar', { t, a: a.c, b: b.c, nr: this.paare_ }); } });
    if (Math.random() < dt * 10) { const s = Math.random() < 0.5 ? 1 : -1, e = Math.random() < 0.5 ? 1 : -1; fx.flamme(v3(s * (this.BX + 0.2), 2.42, e * this.BZ * 0.45 + 0.55), v3(0, 0.5, 0), 0.07, 0.4); }
  }
  /** Biss, wenn man einen Lebenden zu lange aufhält. Läuft auf dem Gerät dessen, der hält. */
  _pruefBiss(i) { const a = this.auf[i]; if (a && this.art[a.c] === 'vampir' && this.t - a.t > BISS && !a.gb) { a.gb = true; this.send('biss', { i }); } }
  ich(i, dt) {
    const T = this.t, zu = (this.sperre[i] ?? 0) > T; this._schubsen(i); this._pruefBiss(i); let ef = zu ? 0.35 : 1; if (ef !== this.ef) this.eile(this.ef = ef);
    for (const h of rig.hands) {
      const p = h.palm; if (h.kl !== undefined) { const c = this.C[h.kl], l = this._cl(c, p); if (!h.any || zu || this.nagel[h.kl] !== undefined || (c.offen && this.auf[i]?.c !== h.kl && T - c.ab > 0.4) || Math.hypot(l.x + 0.31, l.z - 0.2) > 1.0) { if (c.offen) this.send('zu', { i }); c.offen = false; c.zieh = undefined; if (c.wer === i) c.wer = -1; h.kl = undefined; h.pose = null; continue; } c.zieh = clamp(Math.atan2(l.z - 0.215, l.x + 0.31), 0, 1.9); if (!c.offen) { c.wer = i; c.w += (c.zieh - c.w) * 0.5; if (c.zieh > 0.6) { c.offen = true; this.send('auf', { i, c: h.kl }); h.buzz(0.6, 60); } } else if (this.art[h.kl] === 'vampir' && this.jede('vb', 9, dt)) h.buzz(0.9, 60); continue; }
      if (h.anyDown && !zu && !this.auf[i] && !rig.hands.some(q => q.kl !== undefined)) { let b = null, bd = 0.24; for (const c of this.C) { if (!this._frei(c)) continue; const d = Math.min(c.kn.distanceTo(p), c.kn.distanceTo(h.tip)); if (d < bd) { bd = d; b = c; } } if (b) { h.kl = b.id; b.offen = false; h.pose = 'griff'; h.buzz(0.5, 40); play('klick', { at: b.kn, vol: 0.6, rate: 0.7 }); } }
      // Fremde Klappe zuschlagen
      if (h.vel.length() > 1.4) for (const j of this.gegner(i)) { const a = this.auf[j]; if (!a || (this.kalt['k' + j] ?? 0) > T) continue; const c = this.C[a.c], q = this._cw(c, -0.31 + 0.45 * Math.cos(1.5), 1.52, 0.2 + 0.45); if (q.distanceTo(p) < 0.3) { this.kalt['k' + j] = T + 1; this.send('knall', { i: j, c: a.c, von: i }); h.buzz(1, 100); } }
    }
  }
  /** Was ein Bot sieht, merkt sich sein Team, aber nicht für immer */
  _merk(i, t, c) { if (this.weiss[t].get(c)?.a === this.art[c]) return; const S = this.skill, ganz = Math.random() < 0.3 + 0.62 * S; this.weiss[t].set(c, { a: this.art[c], k: ganz ? this.art[c] : 'weg', bis: this.t + (ganz ? 9 + 45 * S * Math.random() : 3 + 5 * Math.random()) }); }
  _plan(i, t, c) {
    const W_ = this.weiss[t], P = leute.body[i].pos, par = this.partner(i), pa = this.auf[par], weit = x => { const o = this.C[x]; return Math.hypot(o.x - P.x, o.z - P.z) + (Math.abs(o.z - P.z) > 1.5 ? 0.8 : 0); }, frei = x => this._frei(this.C[x]) && !(this.kalt['m' + t + x] > this.t); for (const [x, w] of W_) if (w.bis < this.t || this.nagel[x] !== undefined) W_.delete(x);
    // Der Partner hält etwas auf, und das Team kennt das Gegenstück
    if (pa && this.art[pa.c] !== 'vampir') { const k = this.art[pa.c]; const x = [...W_].filter(([x, w]) => x !== pa.c && w.k === k && frei(x)).map(([x]) => x).sort((a, b) => weit(a) - weit(b))[0]; if (x !== undefined) return { x, halt: 6, sinn: 'paar' }; }
    if (c.ziel2 !== undefined && frei(c.ziel2)) { const x = c.ziel2; c.ziel2 = undefined; return { x, halt: 7, sinn: 'paar' }; }
    // Bekanntes Paar: Partner bekommt den anderen Sarg
    const nach = {}; for (const [x, w] of W_) if (w.k !== 'vampir' && w.k !== 'weg' && frei(x)) (nach[w.k] ??= []).push(x); for (const k in nach) if (nach[k].length > 1) { const L = nach[k].sort((a, b) => weit(a) - weit(b)), pb = this.bt[par]; if (pb && !pb.ziel) { pb.ziel2 = L[1]; if (pb.ziel !== undefined) pb.ziel = null; } return { x: L[0], halt: 7, sinn: 'paar' }; }
    const wirr = Math.random() < 0.5 - 0.5 * this.skill, neu_ = this.C.map(q => q.id).filter(x => frei(x) && (wirr || !W_.has(x)) && !(this.bt[par]?.ziel?.x === x)); if (!neu_.length) { const v = this.C.map(q => q.id).filter(x => frei(x) && W_.get(x)?.k !== 'vampir'); return v.length ? { x: v[Math.floor(Math.random() * v.length)], halt: 1.2, sinn: 'such' } : null; } neu_.sort((a, b) => weit(a) - weit(b)); return { x: neu_[Math.min(neu_.length - 1, Math.floor(Math.random() * 3))], halt: 0.8 + (0.5 + Math.random()) * (1.35 - this.skill), sinn: 'such' };
  }
  bot(i, dt, b) {
    const t = this.team(i), c = this.kopf(i, { ziel: null, w: 0 }), T = this.t, P = b.pos, a = this.auf[i], par = this.partner(i); b.speed = 13; b.L = b.R = null; b.H = { x: 0, y: 0, z: 0 }; b.gest = 'ruhe'; this._pruefBiss(i); if ((this.sperre[i] ?? 0) > T) { b.gest = 'trauer'; if (c.ziel && !a) c.ziel = null; this._bgeh(i, dt, b, P, 0); return; }
    if (a) { const o = this.C[a.c], k = this.art[a.c], u = T - a.t; if (u > 0.25) this._merk(i, t, a.c); this._hand(b, o, clamp(u / 0.25) * 1.5); const pa = this.auf[par], passt = pa && this.art[pa.c] === k, kennt = [...this.weiss[t]].some(([x, w]) => x !== a.c && w.k === k && this._frei(this.C[x])); let halt = c.ziel?.halt ?? 1; if (!this.isBot(par) && k !== 'vampir') halt = Math.max(halt, kennt ? 5 : 1.6); if (kennt) halt = Math.max(halt, 5); if (passt) halt = 99; if (k === 'vampir') halt = 0.3 + (1 - this.skill) * 0.95; if (u > halt) { this.send('zu', { i }); this.kalt['m' + t + a.c] = T + 1; c.ziel = null; c.w = rand(0.15, 0.4) + (1 - this.skill) * rand(0.2, 1.1); } this._bgeh(i, dt, b, this._vor(o), 1.5); b.yaw = o.yaw; return; }
    if ((c.w -= dt) > 0) { this._bgeh(i, dt, b, P, 0); return; }
    if (c.ziel2 !== undefined && c.ziel?.sinn === 'such') c.ziel = null; const pa = this.auf[par]; if (pa && c.ziel?.sinn === 'such' && c.pz !== pa.t) { c.pz = pa.t; if (this.art[pa.c] !== 'vampir') c.ziel = null; } if (c.ziel && !this._frei(this.C[c.ziel.x])) c.ziel = null; if (!c.ziel) { c.ziel = this._plan(i, t, c); c.zt = T; if (!c.ziel) return; } if (T - c.zt > 8) { c.ziel = null; return; }
    const o = this.C[c.ziel.x], z = this._vor(o), da = Math.hypot(P.x - z.x, P.z - z.z); let w = z; if (da > 0.9) w = this._weg_(P, z); this._bgeh(i, dt, b, w, 1.45 + 0.7 * this.skill); P.x = clamp(P.x, -this.BX + 0.72, this.BX - 0.72); P.z = clamp(P.z, -this.BZ + 0.72, this.BZ - 0.72);
    if (da < 0.5) { let d = o.yaw - b.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); b.yaw += d * (1 - Math.exp(-14 * dt)); this._hand(b, o, 0); if (this.da(i, 'R', o.kn, 0.2) && !c.auf) { c.auf = T + 0.12; } if (c.auf && T > c.auf) { c.auf = 0; this.send('auf', { i, c: o.id }); } } else { c.auf = 0; if (Math.random() < 0.6) this._zuhauen(i, t, b, c); }
  }
  /** Ort vor dem Sarg, an dem man bequem an den Ring kommt */
  _vor(o) { return this._cw(o, 0.12, 0, 0.78); }
  _hand(b, o, w) { const r = 0.54, x = -0.31 + r * Math.cos(w), z = 0.235 + r * Math.sin(w), d = v3(-Math.sin(w), 0, 0).add(v3(0, 0, -Math.cos(w) - 0.1)).applyAxisAngle(UP, o.yaw); this.zu(b, 'R', this._cw(o, x, 1.52, z), d.normalize()); }
  /** Um die Inseln herum: erst zur Stirnseite, dann in den anderen Gang */
  _weg_(P, z) { for (const w of this.waende) { if (w.r) continue; const s = Math.sign(P.z - w.z), e = Math.sign(z.z - w.z); if (s === e) continue; if (Math.abs(P.z - w.z) > 2.4 && Math.abs(z.z - w.z) < 0.5) continue; const R = w.w / 2 + 0.75; const seite = Math.abs(P.x + z.x) < 0.2 ? Math.sign(P.x || 1) : Math.sign(P.x + z.x); if (Math.abs(P.x) > R - 0.12 && Math.sign(P.x) === seite) return v3(seite * R, 0, w.z + e * 1.0); return v3(seite * R, 0, w.z + s * 0.95); } return z; }
  _zuhauen(i, t, b, c) { for (const j of this.gegner(i)) { const a = this.auf[j]; if (!a || (this.kalt['k' + j] ?? 0) > this.t || (c.hau ?? 0) > this.t) continue; const o = this.C[a.c], q = this._cw(o, -0.28, 1.52, 0.66); if (Math.hypot(q.x - b.pos.x, q.z - b.pos.z) > 0.95) continue; c.hau = this.t + rand(2.5, 6); if (Math.random() > 0.45) return; this.kalt['k' + j] = this.t + 1; b.R = { p: q, d: q.clone().sub(b.pos).setY(0).normalize(), pose: 'flach' }; this.send('knall', { i: j, c: a.c, von: i }); return; } }
  weg() { super.weg(); for (const h of rig.hands) h.kl = undefined; }
}
void W;
