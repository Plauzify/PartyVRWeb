// Drei fahren im Wagen durch die Geisterbahn. Der Einzelne fährt hinter der Kulisse mit und löst an seinem Schaltpult die Erschrecker aus.
import { Spiel, THREE, v3, clamp, rand, rig, net, leute, fx, play, make, mood, lamp } from '../spiel.js';
import { plane, wall, box, cyl, tube, ball, fest } from '../../kern/kulisse.js';
import { erstes } from './_mgd2.js';
import { Batch, point } from '../../kern/modelle.js';

const NERVEN = 10, TEMPO = 2.6, X = 2.75, TIEF = -0.42, HOCH = 3.35, R0 = -0.55, R1 = 0.62;
/** Die Erschrecker: wie lange bis zum Biss, wie viele Treffer, wie lange der Hebel lädt, Ort auf dem Pult */
const ART = [
  { id: 'mgd2_greifer', name: 'Hand von links', biss: 1.75, hp: 2, lad: 4.4, u: 0, v: -0.2, arm: 0, sitz: 0 }, { id: 'mgd2_greifer', name: 'Hand von rechts', biss: 1.75, hp: 2, lad: 4.4, u: 0, v: 0.17, arm: 0, sitz: 2 }, { id: 'mgd2_greifer', name: 'Hand von oben', biss: 1.75, hp: 2, lad: 4.4, u: -0.22, v: -0.02, sitz: 1 },
  { id: 'mgd2_leiche', name: 'Leiche links', biss: 2.05, hp: 3, lad: 5.6, u: 0.23, v: -0.15 }, { id: 'mgd2_leiche', name: 'Leiche rechts', biss: 2.05, hp: 3, lad: 5.6, u: 0.23, v: 0.13 }, { id: 'mgd2_springer', name: 'Knochenmann', biss: 2.4, hp: 3, lad: 6, u: 0.44, v: -0.01 }, { id: 'grinser', name: 'Der Grinser', biss: 4.4, hp: 12, lad: 24, u: -0.44, v: -0.01 }];
export class Geisterbahnwagen extends Spiel {
  static titel = 'Geisterbahnwagen'; static form = 'drei'; static art = 'Reaktion'; static zeit = 75; static musik = 'kirmes'; static guertel = false; static einheit = 'Punkte'; static beiZeit = 0; static paket = ['mgd2', 'schreck'];
  static text = {
    ziel: 'Ihr fahrt zu dritt durch die Geisterbahn. Aus jeder Ecke springt etwas heraus. Trefft es, bevor es den Wagen erreicht, und bringt wenigstens eine Kerze brennend ins Ziel.',
    links: 'Mit der Faust schlägst du Hände weg, die nach dir greifen. Ein Schlag genügt.', rechts: 'Ziel mit der Pistole und drück den Trigger. Nach sechs Schuss hältst du den Lauf kurz nach unten, dann ist sie geladen.',
    koerper: 'Die Hände kommen dicht an dein Gesicht. Schlag sie, sobald du sie erreichst.', punkte: 'Jeder Schreck, der den Wagen erreicht, löscht eine der zehn Kerzen am Bug. Sind alle aus, gewinnt der Einzelne.',
    tipp: 'Leichen und Knochenmänner brauchen drei Körpertreffer oder zwei, wenn einer davon den Kopf trifft. Schießt gemeinsam auf den Grinser, er frisst drei Kerzen.' };
  static textSolo = {
    ziel: 'Du fährst hinter der dünnen Wand neben dem Wagen her und siehst die drei, sie dich aber nicht. Zieh an den Hebeln und lösch ihnen alle zehn Kerzen, bevor die Fahrt vorbei ist.',
    links: 'Fass einen Hebel an der Kugel und zieh ihn zu dir. Du kannst mit jeder Hand einen ziehen.', rechts: 'Das Pult ist ein Modell der Bahn. Jeder Hebel steht dort, wo sein Schreck neben dem Wagen erscheint.',
    koerper: 'Schau durch die Wand, wohin die drei zielen, und nimm den Hebel auf der anderen Seite.', punkte: 'Jeder Schreck, der durchkommt, zählt. Der Grinser zählt dreifach.',
    tipp: 'Zieh nur kurz an und lass los, dann rumpelt es dort bloß. Ein gezogener Hebel wandert langsam zurück, erst wenn er steht, geht er wieder.' };
  static tasten = [['R', 'trigger', 'Schießen'], ['L', 'hand', 'Greifende Hände wegschlagen'], ['R', 'hand', 'Lauf nach unten: nachladen']];
  static tastenSolo = [['B', 'greif', 'Hebel an der Kugel fassen'], ['B', 'hand', 'Zu dir ziehen löst Schreck aus'], ['B', 'hand', 'Kurz rucken täuscht ihn nur vor']];
  static film = { ab: 6, dauer: 9, folge: true, wer: 1, k: [[1.5, 2.35, 1.5, -0.2, 1.1, -2.2, 66], [-1.2, 2.2, 1.2, 0.2, 1.1, -2.6, 66]] };

  build() {
    ART[6].id = erstes('s_grinser', 'grinser');
    const g = this.root, q = this.rng; mood({ sun: [0.3, 0.85, 0.45], shade: 0.55, light: 0.46, fog: [0.02, 7, 28, 1], shadow: 0.1 });
    // Tunnel: ein Muster von zwölf Metern, fünfmal hintereinander, rollt am stehenden Wagen vorbei
    const T = this.tunnel = new THREE.Group(), L = 72, m0 = -L / 2 + 14; g.add(T); const boden = plane(X * 2 + 6, L, 'dielen', { tile: 3, tex: { tone: 0.36 } }); boden.position.set(1.4, TIEF, m0); const decke = plane(X * 2, L, 'dielen', { tile: 3, tone: 0.45 }); decke.rotation.x = Math.PI; decke.position.set(0, HOCH, m0); T.add(boden, decke);
    T.add(wall(L, HOCH - TIEF, 'tapete', -X, m0, Math.PI / 2, { y: TIEF, tile: 2, tex: { tone: 0.4 } }), wall(L, HOCH - TIEF, 'tapete', X, m0, -Math.PI / 2, { y: TIEF, tile: 2, tex: { tone: 0.4 } }));
    const b = new Batch(200); for (let k = 0; k < 6; k++) { const z = 14 - k * 12, D = [['sarg', -2.35, -2, 0.12, [-1.35, 1.57, 0], 1], ['grab1', -2.2, -4.2, 0, 1.3, 1], ['schaedelhaufen', -2.2, -5.4, 0, 0.5, 0.8], ['pfahlkopf0', -2.25, -7.3, 0, 1.2, 1], ['kerzen', -2.3, -8.4, 0, 0, 1.5], ['sarg_offen', -2.35, -9.7, 0.1, [-1.35, 1.57, 0], 1], ['pfahlkopf1', -2.3, -11.4, 0, 1.4, 1], ['kerzen', 2.4, -3, 0, 0, 1.3], ['schaedelhaufen', 2.35, -9.2, 0, 2, 0.6], ['kaefigmensch', -1.7, -6.2, 3.7, 0.7, 0.9], ['kronleuchter', 1.3, -0.6, 2.75, 0, 0.8]]; for (const [id, x, dz, y, r, s] of D) b.put(id, x, TIEF + y, z + dz, r, s); }
    const F = new THREE.Group(), leg = (w, h, d, t, x, y, z) => { const m = box(w, h, d, t); m.position.set(x, y, z); F.add(m); }; for (let k = 0; k < 24; k++) leg(1.9, 0.06, 0.2, 0.14, 0, TIEF + 0.02, 13 - k * 3); for (const x of [-1.3, 1.3]) leg(0.07, 0.1, L, 0.6, x, TIEF + 0.06, m0); for (const x of [3.9, 5.3]) leg(0.06, 0.08, L, 0.55, x, TIEF + 0.05, m0);
    for (let k = 0; k < 12; k++) { const z = 13 - k * 6; leg(0.22, HOCH - TIEF, 0.3, 0.16, -X + 0.1, (HOCH + TIEF) / 2, z); leg(X * 2, 0.26, 0.3, 0.16, 0, HOCH - 0.12, z); leg(0.1, HOCH - TIEF, 0.12, 0.5, X + 0.06, (HOCH + TIEF) / 2, z); } for (const y of [TIEF + 0.12, HOCH - 0.1]) leg(0.08, 0.14, L, 0.5, X + 0.07, y, m0); for (const s of [-1]) leg(0.08, 0.3, L, 0.12, s * (X - 0.04), TIEF + 0.15, m0); T.add(b.build(), fest(F) ?? F);
    // Wagen mit zehn Kerzen am Bug
    const W_ = make('mgd2_wagen'); g.add(W_); this.kerzen = Array.from({ length: NERVEN }, (_, k) => { const x = (k - (NERVEN - 1) / 2) * 0.27, y = rand_(Math.abs(x)) + 0.06, c = cyl(0.02, 0.1, 0.9, { seg: 10 }), f = ball(0.013, 0.97, { seg: 8, glow: true }); c.position.set(x, y, -0.9); f.position.set(x, y + 0.075, -0.9); f.scale.y = 1.9; g.add(c, f); return f; });
    this._kabine(); this.players.forEach(i => { const k = this.teams[0].indexOf(i); if (k >= 0) this._st(i, v3([-0.9, 0, 0.9][k], 0, 0.1), 0); }); this._st(this.solo, v3(4.62, 0, 0), Math.PI / 2);
    this.hudAt = [0, 2.75, -5.4, 0, 0.8]; if (this.mich === this.solo) this.hudAt = [0, 0, 0, 0, 0.001]; this.schatten = { r: 7, at: [1, 0, -2] };
    this.munition('kugel', { id: 'patrone', scale: 3.2, g: 0, life: 0.75, r: 0.05, ton: 'schuss', laut: 0.45, blitz: 0.16, ziele: 'gegner', wand: (p, a, i) => this._einschlag(p, a, i) }); this._ereignisse(); void q;
  }
  /** Begleitwagen hinter der Wand: Pult als Modell der Bahn, neun Hebel */
  _kabine() {
    const K = new THREE.Group(), A = (m, x, y, z, ry = 0) => { m.position.set(x, y, z); m.rotation.y = ry; K.add(m); return m; }; A(box(1.7, 0.1, 2.6, 0.27), 4.75, -0.05, 0); for (const z of [-0.9, 0.9]) for (const x of [3.95, 5.35]) { const r = cyl(0.17, 0.07, 0.12, { seg: 18 }); r.rotation.z = Math.PI / 2; A(r, x, -0.2, z); }
    A(box(0.07, 2.7, 2.6, 0.3), 5.57, 1.35, 0); for (let k = 0; k < 7; k++) A(box(0.03, 2.7, 0.03, 0.12), 5.52, 1.35, -1.2 + k * 0.4); for (const z of [-1.27, 1.27]) A(box(0.09, 2.7, 0.09, 0.2), 3.98, 1.35, z); A(box(1.7, 0.09, 0.09, 0.2), 4.75, 2.7, -1.27); A(box(1.7, 0.09, 0.09, 0.2), 4.75, 2.7, 1.27);
    A(box(0.58, 0.06, 1.24, 0.42), 3.98, 0.86, 0); A(box(0.62, 0.03, 1.28, 0.16), 3.98, 0.82, 0); A(box(0.46, 0.8, 1.1, 0.2), 3.96, 0.4, 0); A(box(0.03, 0.012, 1.16, 0.6), 3.95, 0.895, 0); A(box(0.03, 0.012, 1.16, 0.6), 4.0, 0.895, 0); const M = make('mgd2_wagen'); M.scale.setScalar(0.1); A(M, 3.975, 0.94, 0);
    const b = new Batch(60); b.put('zahnrad1', 5.49, 1.75, -0.62, [0, -Math.PI / 2, 0], 0.62); b.put('zahnrad2', 5.47, 1.2, -0.05, [0, -Math.PI / 2, 0], 0.55); b.put('flaschenzug', 5.0, 2.6, 0.95, 1, 1); b.put('laterne', 9, -9, 0, 0, 0.1); b.put(erstes('s_grinser', 'grinser'), 5.33, 1.72, 0.62, [0.1, -Math.PI / 2, 0], 0.42); K.add(b.build()); this.root.add(K); fest(K);
    this.hebel = ART.map((a, k) => { const g = new THREE.Group(), m = make('mgd2_hebel'), gross = k === 6 ? 1.25 : 1; g.position.set(3.98 + a.v, 0.9, -a.u); m.scale.setScalar(gross); g.add(m); const fig = make(a.id), s = [0.075, 0.075, 0.075, 0.075, 0.075, 0.075, 0.16][k]; fig.scale.setScalar(s); fig.position.set(-0.055, k < 3 ? 0.1 : k < 5 ? 0.1 : k === 6 ? 0.07 : 0, k === 5 || k === 6 ? -0.02 : 0); fig.rotation.y = k === 0 ? -Math.PI / 2 : k === 1 ? Math.PI / 2 : k === 2 ? 0 : 0.0; if (k === 2) fig.rotation.x = -Math.PI / 2; g.add(fig); this.root.add(g); const h = { k, g, m, w: R0, frei: 0, knauf: new THREE.Object3D() }; h.knauf.position.y = 0.2; m.add(h.knauf); m.rotation.z = -R0;
      h.ding = this.greif(h.knauf, { r: 0.13, free: true, pose: 'griff', can: () => this.running && this.mich === this.solo && h.frei <= this.t, onHold: x => { const p = x.palm.sub(g.position); h.w = clamp(Math.atan2(p.x, Math.max(0.04, p.y)), R0, R1 + 0.1); h.weit = Math.max(h.weit ?? R0, h.w); if (h.w > R1 - 0.12) { this.lass(h.ding); x.buzz(1, 120); this._zieh(k); } }, onGrab: () => { h.weit = R0; }, onDrop: () => { if (h.weit > R0 + 0.3 && h.frei <= this.t && (this.rumpel ?? 0) < this.t) { this.rumpel = this.t + 0.7; this.send('zuck', { a: k }); } } }); return h; });
  }
  _ereignisse() {
    this.on('schreck', d => { const h = this.hebel[d.a]; h.frei = d.t + ART[d.a].lad; h.t0 = d.t; const m = make(ART[d.a].id); m.visible = false; this.root.add(m); this.S.push({ id: d.id, a: d.a, t: d.t, hp: ART[d.a].hp, m, ruck: 0 }); const p = this._quelle(d.a); play(d.a < 3 ? 'knarz' : d.a < 5 ? 'rattern' : d.a === 5 ? 'huepf' : 'zombie', { at: p, vol: 0.9 }); fx.puff(p, 7, 0.16, 0.5); });
    this.on('zuck', d => { const p = this._quelle(d.a); play('knarz', { at: p, vol: 0.8, rate: 1.2 }); fx.puff(p, 6, 0.13, 0.4); });
    this.on('treff', d => { const s = this.S.find(s => s.id === d.id); if (!s || s.aus) return; s.hp -= d.n; s.ruck = 1; const p = v3(...d.p); fx.blood(p, 9, 0.04, TIEF + 0.02); play('treffer', { at: p, vol: 0.6 }); if (s.hp <= 0) this._weg(s, d.i); });
    this.on('biss', d => { const s = this.S.find(s => s.id === d.id); if (!s || s.aus) return; s.aus = 'biss'; s.ta = this.t; const n = s.a === 6 ? 3 : 1, p = this._lage(s, this.t).p; for (let k = 0; k < n && this.nerven > 0; k++) { const f = this.kerzen[--this.nerven]; f.visible = false; fx.smoke(f.getWorldPosition(v3()), v3(0, 0.3, 0), 0.03, 1.5, 0.8, 0.5); } fx.blood(p.clone().add(v3(0, 0, 0.3)), 26, 0.06, 0.02); play('schrei', { at: p, vol: 0.8 }); play('kichern', { at: v3(3.6, 1.5, 0), vol: 0.7 }); for (const i of ART[s.a].sitz !== undefined ? [this.teams[0][ART[s.a].sitz]] : this.teams[0]) { leute.f[i]?.zuck(1.1); if (i === this.mich) for (const h of rig.hands) h.buzz(1, 260); } if (this.mich === this.solo) for (const h of rig.hands) h.buzz(0.5, 90); if (this.chef) { this.teamAdd(1, n); if (this.nerven <= 0) this.sieg(1); } });
  }
  _quelle(a) { return [v3(-2.6, 1.3, -0.5), v3(2.6, 1.3, -0.5), v3(0, 3.1, -0.45), v3(-0.95, 3.1, -3.3), v3(0.95, 3.1, -3.3), v3(0, 0.2, -7), v3(0, 1.4, -14)][a].clone(); }
  neu() { for (const s of this.S ?? []) s.m.removeFromParent(); this.S = []; this.nerven = NERVEN; this.nr = 0; this.bs = {}; this.muni = {}; for (const f of this.kerzen) f.visible = true; for (const h of this.hebel) { h.frei = 0; h.w = R0; h.t0 = -99; } for (const i of this.teams[0]) this.hand(i, this.main(i), 'pistole'); this.roll?.stop?.(); this.roll = play('rattern', { loop: true, vol: 0.22, rate: 0.7, at: v3(0, -0.3, -0.5) }); }
  weg() { this.roll?.stop?.(); for (let k = 0; k < 4; k++) lamp(k, null); }
  zeigTeam(t) { return String(this.tp[t]); }
  /** Lage eines Schrecks zur Zeit t: Ort p des Treffpunkts, Kopf k, Netz richten */
  _lage(s, t) {
    const u = t - s.t, A = ART[s.a], e = clamp((u - 0.25) / 0.75), z = 1 - (1 - e) ** 3; if (s.a < 3) { const v = clamp((u - A.biss + 0.18) / 0.18), w = 0.03 * Math.sin(u * 13) * e; if (s.a === 2) return { p: v3(0.02 + w, 3.2 - 1.42 * z - 0.16 * v, -0.42 + 0.2 * v), l: 0.35 + 0.65 * z }; const r = s.a ? 1 : -1; return { p: v3(r * (2.6 - 1.24 * z - 0.22 * v), 1.36 + w, -0.42 + 0.22 * v), l: 0.35 + 0.65 * z }; }
    if (s.a < 5) { const x = s.a === 3 ? -0.8 : 0.8, f = clamp(u / 0.38), k = clamp((u - 0.38) / (A.biss - 0.38)); return { p: v3(x + 0.1 * Math.sin(u * 3.1), 4.2 - 2.55 * f * f + 0.1 * Math.sin(Math.min(1, (u - 0.38) * 3) * 6) * (f === 1 ? Math.exp(-(u - 0.38) * 3) : 0), -3.5 + 2.3 * k), n: 0.14 * Math.sin(u * 2.6) }; }
    if (s.a === 5) { const h = clamp(u / 0.3); return { p: v3(0, 1.0 + 0.1 * Math.sin(u * 9) * Math.exp(-u), -8.2 + TEMPO * u), h: 0.25 + 0.75 * h * (1 + 0.25 * Math.sin(h * 3.14)) }; }
    return { p: v3(0.18 * Math.sin(u * 1.4), 1.45, -15 + 12.6 * clamp(u / A.biss) ** 1.15) };
  }
  _stell(s, t) {
    const L = this._lage(s, t), m = s.m; m.visible = true; m.position.copy(L.p); s.ruck *= Math.exp(-7 * 0.014); if (s.a < 3) { if (s.a === 2) { m.rotation.set(-Math.PI / 2, 0, 0); } else m.rotation.set(0, s.a ? Math.PI / 2 : -Math.PI / 2, s.a ? 0.5 : -0.5); m.scale.set(1.15, 1.15, L.l); m.rotation.x += 0.4 * s.ruck; }
    else if (s.a < 5) { m.rotation.set(L.n - 0.5 * s.ruck, 0, 0.1 * L.n); m.scale.setScalar(1.05); } else if (s.a === 5) { m.position.y = TIEF; m.scale.set(1, L.h, 1); m.rotation.set(-0.35 * s.ruck, 0, 0); } else { m.scale.setScalar(3.2); m.position.y -= 0.1; m.rotation.set(-0.12 * s.ruck, 0.12 * Math.sin(t * 1.3), 0.06 * Math.sin(t * 1.9)); }
  }
  /** Treffer eines Geschosses auf der Strecke a–p */
  _einschlag(p, a, i) {
    if (Math.abs(p.x) > X - 0.03 || p.y > HOCH || p.y < TIEF) { fx.sparks(p, 6); return true; } for (const s of this.S) { if (s.aus || this.t - s.t < 0.12) continue; const L = this._lage(s, this.t); let n = 0; if (s.a < 3) { if (Spiel.strecke(L.p, a, p) < 0.17) n = 1; } else if (s.a < 5) { if (Spiel.strecke(H.copy(L.p).add(A1), a, p) < 0.17) n = 2; else if (Spiel.strecke(H.copy(L.p).add(A2), a, p) < 0.3 || Spiel.strecke(H.copy(L.p).add(A3), a, p) < 0.22) n = 1; } else if (s.a === 5) { if (Spiel.strecke(H.set(0, TIEF + 1.7, L.p.z + 0.1), a, p) < 0.21) n = 2; else if (Spiel.strecke(H.set(0, TIEF + 1.2, L.p.z), a, p) < 0.27 || Spiel.strecke(H.set(0, TIEF + 0.4, L.p.z), a, p) < 0.36) n = 1; } else if (Spiel.strecke(H.copy(L.p), a, p) < 1.0) n = Math.min(Spiel.strecke(H.copy(L.p).add(v3(-0.35, 0.35, 0.5)), a, p), Spiel.strecke(H.copy(L.p).add(v3(0.35, 0.35, 0.5)), a, p)) < 0.27 ? 2 : 1;
      if (n) { if (net.runs(i) && this.running) this._meld(s, n, p, i); return true; } } return false;
  }
  _meld(s, n, p, i) { this.send('treff', { id: s.id, n, i, p: [p.x, p.y, p.z].map(x => +x.toFixed(2)) }); }
  _weg(s, i) { s.aus = 'tot'; s.ta = this.t; const p = this._lage(s, this.t).p; fx.fetzen(p, s.a === 6 ? 12 : 6, TIEF + 0.02); fx.puff(p, 12, 0.18, 0.5); play(s.a === 5 ? 'knochen' : 'platsch', { at: p, vol: 0.9 }); if (net.runs(i)) this.teamAdd(0, 1, p.clone().add(v3(0, 0.4, 0))); }
  // --- Der Einzelne ---
  _zieh(k) { const h = this.hebel[k]; if (h.frei > this.t || !this.running) return; h.frei = this.t + 0.4; this.send('schreck', { id: ++this.nr, a: k, t: +this.t.toFixed(2) }); play('klick', { at: h.g.position, vol: 0.8, rate: 0.6 }); }
  immer(dt) {
    const t = this.running ? this.t : 0; this.tunnel.position.z = ((this.weit_ = (this.weit_ ?? 0) + TEMPO * dt) % 12); lamp(0, v3(0, 1.4, -1.5), 8.5, 0.62); lamp(1, v3(4.5, 2.35, 0.1), 3.4, 0.85); lamp(2, v3(0, 2.6, -9), 8, 0.35);
    for (const h of this.hebel) { if (h.ding.held) { /* folgt der Hand */ } else { const A = ART[h.k], z = this.running && h.t0 > -9 ? R1 + (R0 - R1) * clamp((t - h.t0) / A.lad) : R0; h.w += (z - h.w) * (1 - Math.exp(-14 * dt)); } h.m.rotation.z = -h.w; h.g.children[1].visible = !(this.running && h.frei > t); }
    if (!this.S) return; for (const s of [...this.S]) { if (s.aus) { const u = this.t - s.ta; if (s.aus === 'biss') { this._stell(s, s.t + ART[s.a].biss + u * 0.2); if (u > 0.4) this._ab(s); } else { s.m.position.y -= 5 * u * dt * 3; s.m.rotation.x -= 3 * dt; if (u > 0.45) this._ab(s); } if (!this.running) this._ab(s); continue; } if (!this.running) { s.m.visible = false; continue; } this._stell(s, this.t); if (this.chef && this.t - s.t > ART[s.a].biss && !s.zu) { s.zu = true; this.send('biss', { id: s.id }); } }
  }
  _ab(s) { s.m.removeFromParent(); this.S.splice(this.S.indexOf(s), 1); }
  // --- Die drei ---
  _faust(i, p, v) { for (const s of this.S) if (s.a < 3 && !s.aus && !(s.hieb > this.t) && this.t - s.t > 0.5) { const L = this._lage(s, this.t); if (p.distanceTo(L.p) < 0.21) { s.hieb = this.t + 0.4; this._meld(s, 2, L.p, i); play('bonk', { at: p, vol: 0.7, rate: 0.8 + v * 0.05 }); return true; } } return false; }
  ich(i, dt) {
    if (i === this.solo) return; const h = this.H; for (const x of rig.hands) if ((rig.xr ? x.vel.length() > 1.3 : x.down) && this._faust(i, x.item ? x.item.localToWorld(v3(0, 0, -0.05)) : x.palm, x.vel.length())) x.buzz(1, 110);
    const n = this.muni[i] ??= 6; if (h.dir.y < -0.72 && n < 6) { this.lad = (this.lad ?? 0) + dt; if (this.lad > 0.32) { this.lad = 0; this.muni[i] = 6; play('nachladen', { at: h.pos, vol: 0.7 }); h.buzz(0.6, 80); } } else this.lad = 0; if (!h.item || !h.down) return; if (n <= 0) { play('klick', { at: h.pos, vol: 0.7 }); h.buzz(0.2, 40); if ((this.leer ?? 0) < this.t) { this.leer = this.t + 3; this.ruf('Lauf nach unten', 0.9, 0.17); } return; }
    this.muni[i]--; this.feuer(i, 'kugel', h.item.localToWorld(point('pistole', 'lauf')), h.dir.multiplyScalar(34)); h.model.kick = 1; h.buzz(0.9, 60);
  }
  // --- Bots ---
  bot(i, dt, b) { if (i === this.solo) return this._botS(i, b); const s = this.bs[i] ??= { z: null, cd: 0, re: {} }, k = this.teams[0].indexOf(i), p = b.pos.clone(); let mein = null, z = null, bw = 99;
    for (const q of this.S) { if (q.aus) continue; const r = s.re[q.id] ??= { d: rand(0.68, 1.5) - 0.35 * this.skill, w: rand(0, 1.2) }; if (this.t - q.t < r.d) continue; if (ART[q.a].sitz === k) mein = q; const w = ART[q.a].biss - (this.t - q.t) + r.w + (ART[q.a].sitz !== undefined && ART[q.a].sitz !== k ? 1.5 : 0); if (w < bw) { bw = w; z = q; } }
    if (mein) { const L = this._lage(mein, this.t).p, a = p.clone().add(v3(-0.2, 1.15, -0.2)); s.hau = (s.hau ?? 0) + dt; const f = clamp((s.hau - 0.22) / 0.13); b.L = { p: a.lerp(L, f), d: L.clone().sub(p.clone().setY(1.2)).normalize(), pose: 'faust' }; if (f >= 1) { if (this.t - mein.t > 0.75) { if (Math.random() < 0.55 + 0.4 * this.skill) this._faust(i, L, 3); s.hau = -0.35; } } } else { s.hau = 0; b.L = null; }
    const o = p.clone().add(v3(0.2, 1.33, -0.34)), n = this.muni[i] ??= 6; if (n <= 0) { s.lad = (s.lad ?? 0) + dt; b.R = { p: o.clone().add(v3(0, -0.12, 0.08)), d: v3(0, -1, -0.2), pose: 'griff' }; if (s.lad > 0.7) { s.lad = 0; this.muni[i] = 6; play('nachladen', { at: o, vol: 0.4 }); } return; }
    if (!z) { b.R = { p: o, d: v3(0.1 * Math.sin(this.t + i), 0, -1), pose: 'griff' }; b.H = null; return; } const L = this._lage(z, this.t + 0.12).p, e = 0.05 + 0.14 * (1 - this.skill), ziel = z.a === 5 ? v3(0, TIEF + (s.kopf ? 1.68 : 1.2), L.z) : z.a > 2 && z.a < 5 ? L.clone().add(s.kopf ? A1 : A2) : L.clone(), d = ziel.sub(o).normalize(); b.H = { x: 0, y: 0, z: 0, yaw: Math.atan2(-d.x, -d.z) * 0.8, pitch: d.y * 0.6, roll: 0 }; b.R = { p: o, d, pose: 'griff' };
    if (this.t > s.cd) { s.cd = this.t + rand(0.6, 1.15) - 0.15 * this.skill; s.kopf = Math.random() < this.skill * 0.6; this.muni[i]--; this.feuer(i, 'kugel', o.clone().addScaledVector(d, 0.25), d.clone().add(v3(rand(-e, e), rand(-e, e), rand(-e, e))).normalize().multiplyScalar(34)); }
  }
  /** Schaltet, was gerade geladen ist, gern zwei Seiten zugleich */
  _botS(i, b) {
    const s = this.bs[i] ??= { t: rand(0.6, 1.4), L: null, R: null }; if (this.t > s.t) { const F = this.hebel.filter(h => h.frei <= this.t && (h.k < 6 || this.t > 14) && h !== s.L?.h && h !== s.R?.h); s.t = this.t + rand(0.9, 1.9) - 0.5 * this.skill; if (F.length) { const w = F.find(h => h.k === 6 && Math.random() < 0.5) ?? F[(Math.random() * F.length) | 0], n = -w.g.position.z > 0 ? 'R' : 'L'; s[n] ??= { h: w, t: this.t, z: Math.random() < 0.14 }; if (Math.random() < 0.3 * this.skill + 0.1) s.t = this.t + 0.15; } }
    for (const n of ['L', 'R']) { const o = s[n], ru = v3(4.3, 1.05, n === 'R' ? -0.3 : 0.3); if (!o) { b[n] = { p: ru, d: v3(-1, -0.2, 0), pose: 'offen' }; continue; } const u = this.t - o.t, q = o.h.g.position, e = clamp((u - 0.32) / 0.25), w = u < 0.32 ? R0 : R0 + (R1 - R0) * (o.z ? Math.min(e, 0.4) : e), kn = v3(q.x + Math.sin(w) * 0.2, q.y + Math.cos(w) * 0.2, q.z); b[n] = { p: ru.lerp(kn.add(v3(0.06, 0.02, 0)), clamp(u / 0.3)), d: v3(-1, -0.25, 0), pose: u > 0.26 ? 'griff' : 'offen' }; if (u > 0.32) o.h.w = w; if (e >= 1) { if (o.z) this.send('zuck', { a: o.h.k }); else this._zieh(o.h.k); s[n] = null; } }
    b.H = { x: 0, y: 0, z: 0, yaw: 0.25 * Math.sin(this.t * 0.9), pitch: -0.12, roll: 0 };
  }
}
/** Höhe der Bordkante am Bug */
const rand_ = x => { const P = [[0, 0.98], [0.5, 0.9], [0.9, 0.82], [1.42, 0.88]]; let k = 0; while (k < 2 && x > P[k + 1][0]) k++; const u = (x - P[k][0]) / (P[k + 1][0] - P[k][0]), e = u * u * (3 - 2 * u); return P[k][1] + (P[k + 1][1] - P[k][1]) * e; };
const H = v3(), A1 = v3(0, 0.44, 0.24), A2 = v3(0, -0.1, 0), A3 = v3(0.02, -0.6, -0.15);
void tube;
