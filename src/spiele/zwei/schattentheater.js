// Schattenspiel: Figuren zwischen Lampe und Leinwand halten, bis der Schatten das graue Bild deckt. Jeder Partner hat andere Figuren.
import { THREE, W, v3, clamp, rand, rig, net, leute, fx, play, make, mood, lamp, Spiel } from '../spiel.js';
import { plane, room, box, fest } from '../../kern/kulisse.js';
import { Batch, fern } from '../../kern/modelle.js';
import { handq, Takt } from './_mgz4.js';

const LZ = 0.55, LY = 1.36, WAND = -2.2, D = WAND - LZ, UNTEN = 0.62, OBEN = 2.42, HALB = 1.18, GUT = 0.6, NX = 42, NY = 32, A = v3(), Q = new THREE.Quaternion();
/** Umrisse wie in tools/dinge/mgz4.mjs */
const U = {
  schaedel: [[-0.08, -0.17], [0.08, -0.17], [0.09, -0.08], [0.15, -0.03], [0.17, 0.06], [0.13, 0.15], [0.05, 0.2], [-0.05, 0.2], [-0.13, 0.15], [-0.17, 0.06], [-0.15, -0.03], [-0.09, -0.08]],
  kraehe: [[-0.24, 0.05], [-0.13, 0.08], [-0.08, 0.14], [0.0, 0.13], [0.05, 0.06], [0.16, 0.0], [0.3, -0.06], [0.28, -0.1], [0.12, -0.1], [0.02, -0.12], [-0.02, -0.2], [-0.05, -0.12], [-0.12, -0.05], [-0.14, 0.03]],
  messer: [[-0.03, -0.24], [0.03, -0.24], [0.035, -0.08], [0.08, -0.08], [0.08, -0.05], [0.05, -0.05], [0.055, 0.12], [0.01, 0.28], [-0.04, 0.12], [-0.045, -0.05], [-0.08, -0.05], [-0.08, -0.08], [-0.035, -0.08]],
  mond: [[0.06, 0.2], [-0.06, 0.18], [-0.15, 0.09], [-0.18, -0.02], [-0.13, -0.13], [-0.03, -0.2], [0.09, -0.19], [0.0, -0.13], [-0.05, -0.04], [-0.05, 0.06], [-0.01, 0.14]],
  haus: [[-0.15, -0.18], [0.15, -0.18], [0.15, 0.03], [0.2, 0.03], [0.09, 0.14], [0.09, 0.22], [0.04, 0.22], [0.04, 0.19], [0.0, 0.23], [-0.2, 0.03], [-0.15, 0.03]],
  klaue: [[-0.06, -0.2], [0.06, -0.2], [0.09, -0.04], [0.2, 0.06], [0.16, 0.1], [0.08, 0.05], [0.11, 0.22], [0.06, 0.23], [0.02, 0.07], [-0.02, 0.25], [-0.07, 0.24], [-0.05, 0.06], [-0.14, 0.19], [-0.18, 0.16], [-0.1, -0.02]],
}, NAMEN = ['schaedel', 'kraehe', 'messer', 'mond', 'haus', 'klaue'];
const drin = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
export class Schattentheater extends Spiel {
  static titel = 'Schattentheater'; static form = 'zwei'; static art = 'Geschick'; static runden = 1; static zeit = 95; static musik = 'menue'; static guertel = false; static paket = 'mgz4'; static einheit = 'Beifall'; static aktiv = false;
  static text = {
    ziel: 'Auf der Leinwand steht ein graues Bild. Deckt es zu zweit mit den Schatten eurer Figuren, dann kommt das nächste.',
    links: 'Greif eine Figur am Knochenstab und halt sie zwischen Lampe und Leinwand. Dreh das Handgelenk, um sie zu kippen.', rechts: 'Genauso. In jeder Hand kannst du eine Figur halten.',
    koerper: 'Nah an der Lampe wird der Schatten groß, nah an der Leinwand klein.', punkte: 'Je genauer ihr das Bild deckt, desto mehr Beifall: bis zu zehn je Bild.',
    tipp: 'Jeder hat andere Figuren neben sich, also sagt euch, wer was braucht. Haltet still, sobald der Balken steigt. Nach jedem fertigen Bild geht drüben kurz das Licht aus.' };
  static tasten = [['B', 'greif', 'Figur festhalten'], ['B', 'hand', 'Vor die Lampe halten'], ['B', 'drehen', 'Figur kippen']];
  static film = { ab: 9, folge: false, k: [[0.6, 2.0, 2.3, 0.6, 1.4, -2.2, 62], [2.2, 1.7, 0.6, 0.4, 1.3, -1.6, 60]] };

  build() {
    const g = this.root, q = this.rng; this.paare(4.1, 1.24); mood({ sun: [0.2, 0.7, 0.7], shade: 0.42, light: 0.72, fog: [0.05, 8, 26, 1] }); g.add(room(17, 6.6, 20, { floor: 'dielen', floorTile: 3, floorTone: 0.55, wall: 'tapete', wallTone: 0.38, ceilTone: 0.2, ceil: 'dielen' }));
    const b = new Batch(40); this.F = []; const f = new THREE.Group();
    this.X = this.teams.map((T, t) => (t - (this.teams.length - 1) / 2) * 4.1); this.teams.forEach((T, t) => {
      const x = this.X[t]; b.put('mgz4_rahmen', x, 0, WAND - 0.02, 0, 1); b.put('mgz4_lampe', x, LY - 1.25, LZ, 0, 1); const w = plane(2.7, 2.0, 'papier', { wall: true, tile: 2, tone: 1 }); w.position.set(x, 1.5, WAND); w.userData.noShadow = true; g.add(w);
      T.forEach((i, k) => { const e = k ? 1 : -1, tx = x + e * 1.42; const m = box(0.42, 0.05, 1.0, 0.24); m.position.set(tx, 0.74, -0.35); f.add(m); for (const z of [-0.8, 0.1]) { const n = box(0.06, 0.74, 0.06, 0.18); n.position.set(tx, 0.37, z); f.add(n); } for (let n = 0; n < 3; n++) { const id = NAMEN[(k ? 3 : 0) + n], m = make('mgz4_f_' + id), s = this._schatten(U[id], 0x060606, 0.9); m.userData.noShadow = true; g.add(m); g.add(s); this.F.push({ t, k, id, m, s, heim: v3(tx, 0.87, -0.68 + n * 0.32), wer: -1, side: 'R', p: v3(), q: new THREE.Quaternion() }); } });
    });
    // Zuschauer hinter den Leinwänden, ansteigend, dazu Logen und Kronleuchter
    for (let r = 0; r < 4; r++) for (let k = 0; k < 11; k++) { const x = (k - 5) * 1.35 + (r % 2) * 0.6; b.put(r > 1 ? fern('zuschauer' + (k * 3 + r) % 4) : 'zuschauer' + (k * 3 + r) % 4, x, r * 0.6 + 0.2, -5.0 - r * 1.15, q.range(-0.15, 0.15), 1); } for (let r = 0; r < 4; r++) { const m = box(16.6, 0.6 * r + 0.2, 1.15, 0.16 + r * 0.03); m.position.set(0, (0.6 * r + 0.2) / 2, -5.0 - r * 1.15); f.add(m); }
    for (const s of [-1, 1]) { b.put('kronleuchter', s * 4.6, 5.9, -5.5, s, 1.2); for (const z of [-6, -1.5, 3]) { b.put('vorhang', s * 7.7, 0, z, -s * Math.PI / 2, 1.5); b.put('mgz4_leuchter', s * 6.9, 0, z + 1.6, 0, 1.3); } b.put('sarg_offen', s * 5.2, 0, 2.4, s, 1); b.put('puppe', s * 4.6, 3.4, 0.4, s * 0.6, 1); b.put('kiste', s * 6, 0, 0.6, s * 0.3, 1); b.put('schaedelhaufen', s * 5.1, 0, -1.2, s, 1); } b.put('vorhang', -2, 0, 6.4, Math.PI, 1.6); b.put('vorhang', 2, 0, 6.4, Math.PI, 1.6); g.add(b.build()); g.add(f); fest(f);
    // Graue Vorlagen und Balken je Team
    this.V = this.teams.map((_, t) => { const L = {}; for (const id of NAMEN) { const m = this._schatten(U[id], 0x8d8d8d, 1); m.matrixAutoUpdate = true; m.renderOrder = 1; g.add(m); L[id] = m; } const k = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.05), new THREE.MeshBasicMaterial({ color: 0x111111 })); k.userData.own = k.userData.noShadow = true; k.position.set(this.X[t], 0.57, WAND + 0.09); g.add(k); return { L, k }; });
    lamp(0, v3(this.X[0], LY, LZ), 4.5, 0.9, v3(0, 0, -1), 0.72); lamp(1, v3(this.X[1], LY, LZ), 4.5, 0.9, v3(0, 0, -1), 0.72); this.hudAt = [0, 3.75, -3.1, 0, 1.15]; this.rund = true; this.schatten = { r: 9, at: [0, 0, -2] }; this.takt = new Takt(); this.raster = Array.from({ length: NX * NY }, (_, k) => [((k % NX) + 0.5) / NX * 2 * HALB - HALB, UNTEN + (Math.floor(k / NX) + 0.5) / NY * (OBEN - UNTEN)]);
    this.on('fass', d => { const f = this.F[d.f]; if (f.wer >= 0 && f.wer !== d.i) return; f.wer = d.i; f.side = d.s; play('klick', { at: f.p, vol: 0.4 }); }); this.on('ab', d => { const f = this.F[d.f]; if (f.wer === d.i) f.wer = -1; });
    this.on('bild', d => { const s = this.T[d.t]; if (d.n !== s.n) return; s.n++; s.voll = 0; s.seit = this.t; const p = v3(this.X[d.t], 1.9, WAND + 0.3); if (d.p) { play('jubel', { at: p, vol: 0.4 + d.p * 0.05 }); play('stern', { at: p, vol: 0.5 }); fx.glanz(p, 0.8, 12, 0.14); const u = 1 - d.t; this.T[u].aus = this.t + 2.2; play('pfiff_runter', { at: v3(this.X[u], LY, LZ), vol: 0.5 }); fx.smoke(v3(this.X[u], LY + 0.1, LZ), v3(0, 0.5, 0), 0.2, 1.6, 0.6); if (this.team(this.mich) === u) this.ruf('Licht aus', 0.9, 0.18); } else play('ohh', { at: p, vol: 0.6 }); });
  }
  _schatten(P, farbe, alpha) { const s = new THREE.ShapeGeometry(new THREE.Shape(P.map(p => new THREE.Vector2(...p)))), m = new THREE.Mesh(s, new THREE.MeshBasicMaterial({ color: farbe, transparent: alpha < 1, opacity: alpha, side: THREE.DoubleSide, depthWrite: false })); m.frustumCulled = false; m.matrixAutoUpdate = false; m.userData.own = m.userData.noShadow = true; m.renderOrder = 2; m.visible = false; return m; }
  neu() {
    const q = this.rng, Z = [[0, 3], [1, 4], [2, 5, 0], [4, 1, 3], [0, 5, 3], [1, 2, 4, 3], [0, 2, 5, 4], [1, 0, 3, 5], [2, 1, 5, 4], [0, 1, 4, 3], [2, 0, 3, 5]]; this.c = {}; this.T = this.teams.map(() => ({ n: 0, voll: 0, best: 0, iou: 0, seit: 0, aus: 0 })); for (const f of this.F) f.wer = -1;
    // Bilder: jede Figur bekommt ihren Teil der Leinwand, links die des linken Partners
    this.plan = Z.map(L => { const n = L.length, li = L.filter(x => x < 3), re = L.filter(x => x > 2), S = []; [li, re].forEach((M, k) => M.forEach((x, j) => { const zwei = M.length > 1; S.push({ id: NAMEN[x], x: (k ? 1 : -1) * (zwei ? (j ? 0.8 : 0.3) : q.range(0.28, 0.6)), y: 1.5 + (zwei ? (j ? 0.28 : -0.28) : q.range(-0.25, 0.25)), g: n > 2 ? q.range(1.75, 2.2) : q.range(2.3, 2.9), r: q.range(-0.6, 0.6) }); })); return S; });
    this.masken = this.plan.map(S => { const P = S.map(o => { const c = Math.cos(o.r) * o.g, s = Math.sin(o.r) * o.g; return U[o.id].map(([x, y]) => [o.x + x * c - y * s, o.y + x * s + y * c]); }); return this.raster.map(([x, y]) => P.some(p => drin(p, x, y))); });
  }
  _figur(f) { if (f.wer >= 0) { leute.handAt(f.wer, f.side, f.p); handq(f.wer, f.side, f.q); } else { f.p.lerp(f.heim, 0.2); f.q.slerp(Q.identity(), 0.2); } }
  /** Deckung von Vorlage und Schatten, 0 bis 1 */
  _deckung(t) {
    const s = this.T[t], M = this.masken[s.n % this.plan.length], L = LZ, P = []; for (const f of this.F) if (f.t === t && f.wer >= 0) { const o = U[f.id].map(([x, y]) => { A.set(x, y + 0.3, 0).applyQuaternion(f.q).add(f.p); const k = D / Math.min(-0.05, A.z - L); return [(A.x - this.X[t]) * k, LY + (A.y - LY) * k]; }), xs = o.map(p => p[0]), ys = o.map(p => p[1]); P.push([o, Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]); } if (!P.length) return 0;
    let u = 0, v = 0; this.raster.forEach(([x, y], k) => { const a = M[k], b = P.some(p => x > p[1] && x < p[2] && y > p[3] && y < p[4] && drin(p[0], x, y)); if (a && b) u++; if (a || b) v++; }); return v ? u / v : 0;
  }
  immer(dt) {
    if (!this.T) return; for (const f of this.F) { this._figur(f); f.m.position.copy(f.p); f.m.quaternion.copy(f.q); const an = f.wer >= 0 && this.T[f.t].aus < this.t && f.p.z < LZ - 0.12; f.s.visible = false; if (an) { const zs = WAND + 0.03, d = zs - LZ, lx = this.X[f.t]; f.m.updateMatrix(); f.s.matrix.copy(f.m.matrix).multiply(A4); f.s.matrix.premultiply(P4(lx, zs, d)); A.set(0, 0.3, 0).applyQuaternion(f.q).add(f.p); const k = D / (A.z - LZ), x = (A.x - lx) * k, y = LY + (A.y - LY) * k; f.s.visible = Math.abs(x) < 1.15 && y > 0.75 && y < 2.4 && k < 5; f.s.matrixWorldNeedsUpdate = true; } }
    this.teams.forEach((T, t) => {
      const s = this.T[t], S = this.plan[s.n % this.plan.length], V = this.V[t]; for (const id of NAMEN) { const o = S.find(o => o.id === id), m = V.L[id]; m.visible = !!o && this.round > 0 && s.aus < this.t; if (o) { m.position.set(this.X[t] + o.x, o.y, WAND + 0.015); m.rotation.z = o.r; m.scale.setScalar(o.g * clamp((this.t - s.seit) * 3 + (this.running ? 0 : 1), 0.01, 1)); } } lamp(t, v3(this.X[t], LY, LZ), 4.5, s.aus < this.t ? 0.9 : 0.05, v3(0, 0, -1), 0.72);
      if (!this.running) return; if (this.takt.dran('iou' + t, 0.09)) { const neu = s.aus < this.t ? this._deckung(t) : 0; s.iou = s.iou * 0.35 + neu * 0.65; } const gut = T.some(i => this.istMensch(i)) ? GUT - 0.09 : GUT; s.voll = s.iou > gut ? Math.min(1, s.voll + dt / 1.3) : Math.max(0, s.voll - dt * 0.8); s.best = s.iou > gut ? Math.max(s.best * (1 - dt * 0.3), s.iou) : 0; V.k.scale.x = Math.max(0.01, 2.3 * (s.voll > 0 ? s.voll : 0)); V.k.visible = s.voll > 0.02;
      if (net.runs(T[0])) { const fertig = s.voll >= 1, zeit = this.t - s.seit > 26; if ((fertig || zeit) && s.ab !== s.n) { s.ab = s.n; const p = fertig ? clamp(Math.round((s.best - gut + 0.1) * 22), 2, 10) : 0; this.send('bild', { t, n: s.n, p }); if (p) this.teamAdd(t, p, v3(this.X[t], 2.2, WAND + 0.4)); } }
    });
  }
  ich(i) { for (const h of rig.hands) { const k = this.F.findIndex(f => f.wer === i && f.side === h.side); if (h.any && k < 0 && h.anyDown) { let b = -1, bd = 0.2; this.F.forEach((f, n) => { const d = f.p.distanceTo(h.palm); if (f.wer < 0 && f.t === this.team(i) && d < bd) { bd = d; b = n; } }); if (b >= 0) { this.F[b].wer = i; this.F[b].side = h.side; this.send('fass', { f: b, i, s: h.side }); h.buzz(0.5, 40); h.pose = 'griff'; } } else if (!h.any && k >= 0) { this.F[k].wer = -1; h.pose = null; this.send('ab', { f: k, i }); } else if (k >= 0) h.pose = 'griff'; } }
  bot(i, dt, b) {
    const t = this.team(i), k = this.teams[t].indexOf(i), s = this.T[t], S = this.plan[s.n % this.plan.length], c = this.c[i] ??= { n: -1, L: {}, R: {} }, F = 1 - this.skill; b.speed = 7 + this.skill * 5; b.H = { x: 0, y: 0, z: 0, pitch: 0.02, yaw: (k ? 1 : -1) * 0.12 };
    if (c.n !== s.n) { c.n = s.n; c.w = rand(0.3, 0.9) + F * 0.6; const M = S.filter(o => (NAMEN.indexOf(o.id) > 2) === !!k).sort((a, z) => a.x - z.x); const zu = M.length > 1 ? [['L', M[0]], ['R', M[1]]] : [[k ? 'R' : 'L', M[0]], [k ? 'L' : 'R', null]]; for (const [d, o] of zu) c[d] = { o, f: o ? this.F.findIndex(f => f.t === t && f.id === o.id) : -1, e: v3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(0.03 + F * 0.2), r: rand(-1, 1) * F * 0.4, seit: this.t }; for (const [n, f] of this.F.entries()) if (f.wer === i && !['L', 'R'].some(d => c[d].f === n && f.side === d)) this.send('ab', { f: n, i }); }
    if ((c.w -= dt) > 0) return; for (const d of ['L', 'R']) { const z = c[d]; if (!z?.o) { b[d] = null; continue; } const f = this.F[z.f]; if (f.wer !== i) { b[d] = { p: f.heim.clone().add(v3(0, 0.012, 0.062)), d: v3(0, 0, -1), pose: 'offen' }; if (leute.handAt(i, d, A).distanceTo(f.p) < 0.14 && this.takt.dran('f' + i + d, 0.3)) this.send('fass', { f: z.f, i, s: d }); continue; }
      const o = z.o, m = clamp(1 - (this.t - z.seit - 1.5 - F) / (4 + F * 12), 0.1 + F * 0.3, 1), g = o.g * (1 + z.e.z * 2 * m), L = v3(this.X[t], LY, LZ), P = v3(this.X[t] + o.x, o.y, WAND).sub(L).divideScalar(g).add(L).addScaledVector(z.e, m), r = o.r + z.r * m, up = v3(-Math.sin(r), Math.cos(r), 0), q = P.addScaledVector(up, -0.3 + 0.012); b[d] = { p: q.add(v3(0, 0, 0.062)), d: v3(0, 0, -1), up, pose: 'griff' }; }
  }
  ende() { for (const h of rig.hands) h.pose = null; for (const f of this.F) f.wer = -1; }
}
const A4 = new THREE.Matrix4().makeTranslation(0, 0.3, 0), PM = new THREE.Matrix4();
/** Wirft alles von der Lampe (lx, LY, LZ) auf die Ebene z = zs */
function P4(lx, zs, d) { return PM.set(1, 0, lx / d, -lx * LZ / d - lx, 0, 1, LY / d, -LY * LZ / d - LY, 0, 0, zs / d, -zs * LZ / d, 0, 0, 1 / d, -LZ / d); }
void W;
