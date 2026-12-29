// Das Spielbrett: Alle sitzen in ihren Wagen und fahren durch die Karte. Jede Runde: vier Züge, dann ein Minispiel.
// Der Ablauf läuft auf allen Geräten gleich, nur Entscheidungen, Würfe und Treffer gehen über das Netz.
import * as THREE from 'three';
import { W, v3, rand, clamp, Rng } from '../kern/welt.js';
import { mood, noShadow, U } from '../kern/tusche.js';
import { make, many, fern, dispose } from '../kern/modelle.js';
import { cyl } from '../kern/kulisse.js';
import { Board, Label, TITLE, zeilen } from '../kern/text.js';
import { fx } from '../kern/effekte.js';
import { play, music, preload } from '../kern/ton.js';
import { rig } from '../kern/rig.js';
import { belt } from '../kern/guertel.js';
import { net } from '../netz/netz.js';
import { leute, nameOf } from '../figuren/leute.js';
import { Lostopf } from '../ablauf/partie.js';
import { SPIELE } from '../spiele/liste.js';
import { runSpiel } from '../spiele/spiel.js';
import { KARTEN } from './karten.js';
import { Bahn, stern5 } from './bahn.js';
import { Wagen } from './wagen.js';
import { wuerfeln, handvoll } from './wurf.js';
import { DINGE, Tuete, Ziele, feuern, geschoss, knall, kraehe, portraets } from './waffen.js';
import * as E from './ereignisse.js';
import { finale } from './finale.js';

const GROSS = 14, ray = new THREE.Raycaster(), V2 = new THREE.Vector2();
export async function runBrett(scope, o, rng) { const b = new Brett(scope, o, rng); globalThis.brett = b; await b.los(); }

export class Brett {
  constructor(scope, o, rng) {
    Object.assign(this, { scope, rng, K: KARTEN[o.rules.map] ?? KARTEN[0], runden: o.rules.rounds, runde: 0, dran: -1, riese: false, topf_: 0, sau: 10, lage: null, endspurt: false, fallen: [], zielVon: [], staende: new Map(), glocken: new Map(), nr: 0, neu: true });
    this.P = net.slots.map(() => ({ feld: 0, coins: o.rules.coins ?? 10, stars: 0, hp: 100, items: [], leim: 0, extra: 0, siege: 0, schaden: 0, km: 0, kippe: false })); this.topf = new Lostopf(rng, o.rules.games === 'aktiv'); this.tuete = new Tuete(rng);
    const on = (k, f) => scope.onStop(net.on(k, f)); on('stand', d => this.staende.set(d.r, d)); on('glocke', d => this.glocken.set(d.nr, d.t)); on('flug', d => { if (!net.runs(d.i)) { const D = DINGE[d.id], p = v3(...d.p); knall(D, p); for (const v of d.v) geschoss(scope, this.zielVon[d.i], D, p, v3(...v)); } });
    on('wgriff', d => { if (d.i !== this.me || net.auto) leute.f[d.i].hold(d.s, d.n ? handvoll(d.n) : null); });
    on('hupe', i => play('hupe', { at: this.wagen[i].mitte(), vol: 0.9, rate: 0.75 + net.slots[i].who * 0.08, ref: 4 }));
    on('stummel', (d, from) => { if (from === this.me && !this.P[from]?.kippe) this._stummel(d); }); on('stummelhit', d => { const v = this.P[d.von], a = this.P[d.an]; if (v.kippe) return; v.kippe = true; if (a.hp > 1) a.hp--; this.neu = true; fx.sparks(leute.head(d.an), 8, 0.03); fx.word('Autsch! −1', leute.head(d.an).add(v3(0, 0.35, 0)), 0.14); play('ohh', { at: leute.head(d.an), rate: 1.4, vol: 0.6 }); });
  }
  get me() { return net.mySlot(); }
  get alle() { return this.P.map((_, i) => i); }
  andere(i) { return this.alle.filter(j => j !== i); }
  // --- Aufbau ---
  bau() {
    const B = this.bahn = new Bahn(this.K); W.scene.add(B.bau()); this.raeder = many(fern('autorad'), this.P.length * 4); B.root.add(this.raeder.group); this.wagen = this.P.map((p, i) => { p.feld = B.start; const w = new Wagen(B, i, this.raeder); B.root.add(w); w.stell(B.start); return w; }); this.bilder = portraets();
    this.saeule = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 60, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide })); this.saeule.userData.noShadow = true; B.root.add(this.saeule); this.sternAuf(this.rng.pick(B.sternplatz)); this.pfuetzen = many('lache0', 24, { line: false }); this.pfuetzen.n = 0; this.pfuetzen.nur(0); this.pfuetzen.group.userData.noShadow = true; B.root.add(this.pfuetzen.group);
    this.glueck = []; for (const f of B.felder) if (f.art === 'w' && f.haus) { const g = new THREE.Group(), r = new THREE.Group(), y = B.hoehe(f.haus.x, f.haus.z); g.position.set(f.haus.x, y, f.haus.z); g.rotation.y = Math.atan2(f.haus.rx, f.haus.rz); const m = cyl(0.11, 2.7, 0.15); m.position.set(0, 1.2, -0.16); g.add(m); r.add(make('rad')); r.position.set(0, 2.1, 0); r.scale.setScalar(1.25); E.RAD.forEach((x, k) => { const a = -k / 8 * 6.283, l = new Label(x ? '×' + x : '0', { size: 0.27 }); l.position.set(Math.sin(-a) * 0.72, Math.cos(a) * 0.72, 0.1); l.rotation.z = a; r.add(l); }); const z = body3(); z.position.set(0, 3.5, 0.12); g.add(r, z); g.r = r; B.root.add(g); f.rad = g; }
    this.tafel = new Board(0.6, 0.31, b => this._tafel(b), { res: 860 }); this.tafel.mesh.material.depthTest = false; this.tafel.mesh.renderOrder = 46; this.tafel.vorrang = true; this.tafel.onPress = id => { this.karteAuf(false); if (id === 'riese') this.scope.run(() => this.riesig(!this.riese)); }; rig.onKarte = () => { if (this.bahn.root.visible && rig.open > 0.9) { play('klick'); this.karteAuf(!this.offen); } }; this.scope.onStop(() => { rig.onKarte = null; this.hinw?.free(); this.tafel.free(); for (const w of this.wagen) w.steh(); B.leben.ton(false); this.bahn.root.removeFromParent(); dispose(B.root); noShadow(); rig.size(1); rig.seatOn(null); rig.riding = true; });
    let s = 0, t = 0; this.scope.tick(dt => { B.leben.ton(B.root.visible); if (!B.root.visible) return; B.leben.tick(dt); for (const w of this.wagen) w.leb(dt); if ((s -= dt) <= 0) { s = 0.2; this.riese ? B.sicht(500, 0, 0) : B.sicht(150); } if ((t -= dt) <= 0 && (this.neu || this.wagen.some(w => w.v > 0))) { t = 0.35; this.neu = false; if (this.offen) this.tafel.redraw(); } this._neben(); });
  }
  /** Alle in ihre Wagen setzen, Licht und Schatten der Karte einschalten */
  einsteigen() {
    const B = this.bahn; B.root.visible = true; mood(this.K.licht); B.schatten(); this.riese = false; rig.size(1); rig.riding = true; leute.showNames = true;
    this.wagen.forEach((w, i) => { leute.anchor(i, w.sitz); leute.f[i].hidden = false; w.zeig(i === this.me ? this.P[i].items : []); w.stell(this.P[i].feld); if (net.isBot(i)) leute.put(i, v3(), 0, { sit: true }); }); B.root.updateMatrixWorld(true); rig.walk = null; rig.seatOn(this.wagen[this.me].sitz); this.karteAuf(false); belt.enabled = true; this.neu = true; music(this.K.musik);
  }
  /** Karte, Punkte und Sicht von oben: nur da, wenn man sie mit Y (Tab) aufruft. Öffnet sich dort, wo man hinsieht. */
  karteAuf(an) {
    this.offen = an; this.tafel.removeFromParent(); if (!an) return; this.tafel.redraw(); this.hinw?.free(); this.hinw = null; const h = rig.worldToLocal(rig.head), y = rig.yaw - rig.rotation.y, p = v3(h.x - 0.66 * Math.sin(y), h.y - 0.24, h.z - 0.66 * Math.cos(y)), o = this.riese ? rig : this.wagen[this.me];
    this.tafel.rotation.set(-0.3, y, 0, 'YXZ'); this.tafel.position.copy(p); if (!this.riese) { o.updateMatrixWorld(true); o.worldToLocal(rig.localToWorld(this.tafel.position)); this.tafel.rotation.y = rig.yaw - o.rotation.y; } o.add(this.tafel); this.tafel.scale.setScalar(1.25);
  }
  /** Kurzer Hinweis unten im Blick */
  hinweis(text, s = 5) { this.hinw?.free(); const l = this.hinw = new Label(text, { size: 0.042, top: true }); l.position.set(0, -0.36, -1); l.rotation.x = -0.3; rig.cam.add(l); this.scope.wait(s).then(() => { if (this.hinw === l) { l.free(); this.hinw = null; } }, () => {}); }
  _tafel(b) {
    const B = this.bahn; B.karte(b, 0.022, 0.022, 0.266, this.wagen.map((w, i) => ({ pos: w.position, text: nameOf(i)[0], ich: i === this.me }))); const X = 0.302; b.text(this.endspurt ? `Endspurt ${this.runde}/${this.runden}` : `Runde ${this.runde}/${this.runden}`, X, 0.022, { size: 0.027, font: TITLE }); b.button('riese', this.riese ? 'Einsteigen' : 'Von oben', 0.425, 0.022, 0.108, 0.034, { size: 0.021 }); b.button('zu', '×', 0.541, 0.022, 0.037, 0.034, { size: 0.03 });
    const o = [...this.alle].sort((a, c) => this.P[c].stars - this.P[a].stars || this.P[c].coins - this.P[a].coins), g = b.g, r = b.res; o.forEach((i, k) => { const p = this.P[i], y = 0.066 + k * 0.052; if (i === this.dran) b.rect(X - 0.007, y - 0.002, 0.285, 0.048, 0.24); b.text(nameOf(i), X, y, { size: 0.024, font: TITLE, fit: 0.118 }); stern5(g, (X + 0.134) * r, (y + 0.012) * r, 0.011 * r, '#fff', '#fff', 1); b.text(String(p.stars), X + 0.15, y, { size: 0.025, font: TITLE }); g.beginPath(); g.arc((X + 0.196) * r, (y + 0.012) * r, 0.0085 * r, 0, 7); g.lineWidth = 0.004 * r; g.strokeStyle = '#eee'; g.stroke(); b.text(String(p.coins), X + 0.212, y, { size: 0.025, font: TITLE }); b.rect(X, y + 0.031, 0.27, 0.008, 0.32); b.rect(X, y + 0.031, 0.27 * p.hp / 100, 0.008, 0.94); });
    b.text(`Stern: ${this.sternpreis} Münzen, noch ${B.schritte(this.P[this.me]?.feld ?? 0, B.sternfeld)} Felder`, X, 0.276, { size: 0.0165, fit: 0.272 });
  }
  /** Hupe, Taste V, Lenkrad */
  _neben() { const w = this.wagen[this.me]; if (!w || this.riese) { if (rig.keys.has('KeyV')) this._v(); else this.vWar = false; return; } const l = w.localToWorld(v3(0, 0.83, -0.12)); let h = rig.keys.has('KeyH'); for (const x of rig.hands) if (rig.xr && x.any && !x.item && !x.gadget && !x.haelt && x.palm.distanceTo(l) < 0.15) h = true; if (h && !this.hupt) net.send('hupe', this.me); this.hupt = h; if (rig.keys.has('KeyV')) this._v(); else this.vWar = false; }
  _v() { if (!this.vWar) { this.vWar = true; this.scope.run(() => this.riesig(!this.riese)); } }
  _stummel(d) { const p = v3(...d.p), v = v3(...d.v), k = this.andere(this.me).map(j => [j, leute.head(j)]); for (let t = 0; t < 3; t += 0.02) { v.y -= 0.196; p.addScaledVector(v, 0.02); for (const [j, h] of k) if (h.distanceTo(p) < 0.42) { this.scope.wait(t).then(() => net.send('stummelhit', { von: this.me, an: j }), () => {}); return; } } }
  // --- Riesenblick ---
  riesig(an, blende = true) { return this.kette = (this.kette ?? Promise.resolve()).then(async () => { if (an === this.riese) return; if (an && this.muss) return; if (blende) await rig.iris(this.scope, false, 0.22); this.riese = an; if (an) { rig.riding = false; belt.enabled = false; rig.size(GROSS); this._rplatz(); U.uFogRange.value.set(220, 700); } else { rig.size(1); rig.riding = true; belt.enabled = true; U.uFogRange.value.set(this.K.licht.fog[1], this.K.licht.fog[2]); rig.update(0); } this.karteAuf(false); if (an) this.hinweis(rig.xr ? 'Y: Tafel mit Punkten und Einsteigen' : 'V: Einsteigen', 6); this.neu = true; if (blende) await rig.iris(this.scope, true, 0.22); }); }
  _rplatz() { const c = this.wagen[this.dran < 0 ? this.me : this.dran].position; rig.place(v3(clamp(c.x, -45, 45), 0, clamp(c.z, -50, 50) + 19), 0); if (!rig.xr) rig.look.x = -0.8; }
  // --- Anzeigen ---
  /** Ding vor den Spieler hängen: im Wagen vor die Haube, als Riese vor den Kopf */
  vorn(o, x, y, z) { if (o.btns) o.vorrang = true; if (this.riese) { const h = rig.worldToLocal(rig.head), a = rig.yaw - rig.rotation.y, q = z - 0.2; rig.add(o); o.position.set(h.x + x * Math.cos(a) + q * Math.sin(a), h.y + y - 1.22, h.z - x * Math.sin(a) + q * Math.cos(a)); o.rotation.y = a; } else { this.wagen[this.me].add(o); o.position.set(x, y, z); o.rotation.y = 0; } return o; }
  /** Große Ansage für alle */
  async ansage(titel, text = '', s = 2.0) { const g = new THREE.Group(), a = new Label(titel, { size: 0.3, top: true }), b = text ? new Label(text, { size: 0.105, top: true, font: 'Text', width: 2.6 }) : null; a.position.y = 0.16; if (b) b.position.y = -0.12; const w = a.scale.x; if (w > 2.9) a.scale.multiplyScalar(2.9 / w); g.add(a); if (b) g.add(b); this.vorn(g, 0, 1.95, -2.6); const weg = () => { a.free(); b?.free(); g.removeFromParent(); }; const off = this.scope.onStop(weg); await this.scope.wait(s); this.scope.offs.delete(off); weg(); }
  wort(i, text) { fx.word(text, this.wagen[i].mitte(2.35), this.riese ? 1.5 : 0.34, { life: 1.6 }); }
  /** Frage mit Knöpfen. opt: [[Knopf, Zusatz, aus?]] → Nummer */
  async frage(titel, text, opt, o = {}) {
    let v = null; const top = text ? 0.185 + zeilen(text, 0.04, 0.96) * 0.0512 : 0.17, h = top + opt.length * 0.115 + 0.05, b = new Board(1.12, h, b => { b.text(titel, 0.56, 0.05, { size: 0.09, font: TITLE, align: 'center', fit: 1.0 }); if (text) b.text(text, 0.08, 0.16, { size: 0.04, width: 0.96 }); opt.forEach(([l, z, aus], k) => { const y = top + k * 0.115; b.button('o' + k, z ? '' : l, 0.07, y, 0.98, 0.1, { off: aus, size: 0.06 }); if (z) { const t = b.hover === 'o' + k && !aus ? 0.05 : aus ? 0.45 : 0.93; b.text(l, 0.1, y + 0.018, { size: 0.056, font: TITLE, tone: t, fit: 0.36 }); b.text(z, 0.48, y + 0.034, { size: 0.029, tone: t, fit: 0.54 }); } }); });
    b.mesh.material.depthTest = false; b.mesh.renderOrder = 45; this.vorn(b, 0, Math.max(1.42, 1.16 + h / 2), -1.22); b.onPress = id => { v = +id.slice(1); }; const off = this.scope.onStop(() => b.free()); try { await this.scope.until(() => v !== null || o.zu?.(), o.zeit ?? (net.active ? 35 : Infinity)); } finally { this.scope.offs.delete(off); b.free(); } return v ?? o.def ?? opt.length - 1;
  }
  waehle(i, titel, text, gut = j => -this.P[j].hp) { const a = this.andere(i); return net.ask(this.scope, i, async () => a[await this.frage(titel, text, a.map(j => [nameOf(j), `${this.P[j].stars} Sterne, ${this.P[j].coins} Münzen, ${this.P[j].hp} Leben`]), { def: 0 })], async () => { await this.scope.wait(rand(0.6, 1.1)); return a.sort((x, y) => gut(y) - gut(x))[Math.random() < 0.7 ? 0 : Math.floor(rand(0, a.length))]; }); }
  // --- Werte ---
  geld(i, n, sau = false) { const p = this.P[i], r = n < 0 ? -Math.min(p.coins, -n) : n; p.coins += r; if (sau && r < 0) this.sau -= r; this.neu = true; this.wort(i, (r < 0 ? '−' : '+') + Math.abs(r)); if (r) { const m = this.wagen[i].mitte(1.5), h = m.clone().add(v3(0, 4, 0)); fx.fly('muenze', r > 0 ? h : m, r > 0 ? m : h, Math.min(8, Math.abs(r)), 0.24, 0.8, 0.4); play(r > 0 ? 'muenze' : 'minus', { at: m, vol: 0.8, ref: 4 }); } return r; }
  async leben(i, n, von = null) {
    const p = this.P[i], alt = p.hp; p.hp = clamp(p.hp + n, 0, 100); this.neu = true; const h = leute.head(i); this.wort(i, n < 0 ? `−${-n} Leben` : `+${p.hp - alt} Leben`); if (n < 0) { leute.f[i]?.zuck(0.6 + Math.min(0.8, -n / 40)); if (von !== null && von !== i) this.P[von].schaden += alt - p.hp; this.blutspur(i, 0.35 + Math.min(1, -n / 40)); fx.blood(h.clone().add(v3(0, -0.15, 0)), 18, 0.07, this.wagen[i].position.y + 0.08); play('schrei', { at: h, vol: 0.8, rate: 0.85 + net.slots[i].who * 0.05, ref: 4 }); if (i === this.me) for (const x of rig.hands) x.buzz(1, 220); } else play('herz', { at: h, vol: 0.7 });
    if (p.hp <= 0) await this.klinik(i, von); else await this.scope.wait(0.5);
  }
  /** Was hier vergossen wurde, bleibt liegen */
  blutspur(i, s) { const w = this.wagen[i], q = this.pfuetzen, k = q.n++ % 24, p = w.position.clone().add(v3(rand(-1.2, 1.2), 0, rand(-1.2, 1.2))); p.y = this.K.weg(p.x, p.z) + 0.085; q.set(k, p, rand(0, 6.28), s * rand(0.8, 1.2)); q.nur(q.n); }
  async klinik(i, von) {
    const p = this.P[i], w = this.wagen[i], weg = Math.floor(p.coins / 2), h = leute.head(i); this.blutspur(i, 1.7); fx.blood(h, 60, 0.12, w.position.y + 0.08); fx.boom(w.mitte(1.3), 1.6); play('kawumm', { at: h }); leute.f[i].hidden = true; p.coins -= weg; if (von !== null && von !== i) this.geld(von, weg); else this.sau += weg; await this.ansage(`${nameOf(i)} ist geplatzt`, `${weg} Münzen futsch, weiter geht es am Tor`, 2.2);
    if (i === this.me && !this.riese) await rig.iris(this.scope, false, 0.3); p.feld = this.bahn.start; p.hp = 100; p.neu = true; w.steh(); w.stell(p.feld); leute.f[i].hidden = false; leute.f[i].snap = true; this.neu = true; if (i === this.me && !this.riese) await rig.iris(this.scope, true, 0.3); else await this.scope.wait(0.4);
  }
  ding(i, id) { const p = this.P[i]; if (p.items.length >= 3) { this.geld(i, 5); return false; } p.items.push(id); if (i === this.me) this.wagen[i].zeig(p.items); play('pop', { at: this.wagen[i].mitte() }); fx.fly(id, this.wagen[i].mitte(4), this.wagen[i].mitte(1.1), 1, { pistole: 3, beil: 3, leim: 3, hand: 3, flachmann: 3, amboss: 0.6, wurfmesser: 3, molotow: 3, magnet: 3, blutspritze: 2 }[id] ?? 1.4, 1.0, 0.8); this.neu = true; return true; }
  dingWeg(i, k) { const [id] = this.P[i].items.splice(k, 1); if (i === this.me) this.wagen[i].zeig(this.P[i].items); this.neu = true; return id; }
  sternAuf(f) { this.bahn.sternAuf(f); const p = this.bahn.felder[f].pos; this.saeule.position.set(p.x, p.y + 30, p.z); this.neu = true; }
  get sternpreis() { return this.lage?.id === 'rabatt' ? 10 : 20; }
  get reichster() { return this.alle.sort((a, b) => this.P[b].coins - this.P[a].coins || a - b)[0]; }
  get letzter() { return this.alle.sort((a, b) => this.P[a].stars - this.P[b].stars || this.P[a].coins - this.P[b].coins || a - b)[0]; }
  // --- Ablauf ---
  async los() {
    this.bau(); preload(['motor', 'wuerfel', 'muenze', 'minus', 'schrei', 'kawumm', 'schuss', 'fanfare', 'stern']); this.einsteigen(); await net.barrier(this.scope, 'brett', 25); await rig.iris(this.scope, true, 0.6); await this._erklaeren(); const reihe = this.rng.shuffle(this.alle); await this.ansage(this.K.name, 'Reihenfolge: ' + reihe.map(nameOf).join(', '), 3); const start = this.alle.map(() => this.tuete.waffe()); this.alle.forEach((i, k) => this.ding(i, start[k])); await this.ansage('Startwaffe', `Du hast: ${DINGE[start[this.me]].name}`, 2);
    for (this.runde = 1; this.runde <= this.runden; this.runde++) {
      await this._abgleich(); this.neu = true; for (const p of this.P) p.kippe = false; if (this.lage && --this.lage.rest <= 0) this.lage = null; if (!this.endspurt && this.runden >= 5 && this.runde === this.runden - 2) await E.endspurt(this); else if (this.runde % 3 === 0) await E.extrablatt(this); else if (this.runde > 1) await this.ansage(`Runde ${this.runde}`, '', 1.1); if (this.runde < 3) this.hinweis(rig.xr ? 'Y links: Karte und Punkte' : 'Tab: Karte und Punkte', 6);
      for (const i of reihe) await this.zug(i); await this.minispiel();
    }
    await finale(this);
  }
  async _erklaeren() { if (net.auto) { net.send('_tor', 'erkl'); await net.barrier(this.scope, 'erkl', 60); return; } let fertig = false; this.scope.run(async () => { await this.frage('So läuft die Partie', 'Wirf die Würfel aus der Hand nach vorn und fahr los. An Kreuzungen wählst du den Weg. Kommst du mit 20 Münzen am Stern vorbei, kaufst du ihn, danach leuchtet er woanders. Links auf der Armatur liegen deine Gegenstände, vor dem Wurf darfst du einen greifen und benutzen. Mit Y links holst du Karte, Punkte und die Sicht von oben hervor, B rechts öffnet das Menü. Sitzt du schief, schau nach vorn und drück einen Stick hinein. Nach jeder Runde bringt ein Minispiel Münzen. Die meisten Sterne gewinnen.', [['Verstanden']], { zeit: Infinity, zu: () => fertig }); if (!fertig) net.send('_tor', 'erkl'); }); await this.scope.until(() => !net.waitingFor('erkl').length, 75); fertig = true; }
  /** Der Gastgeber schickt jede Runde den Stand, damit kleine Abweichungen nie stehen bleiben */
  async _abgleich() { const r = this.runde; await net.barrier(this.scope, 'rd' + r, 20); if (net.isHost) net.send('stand', { r, P: this.P, s: this.rng.s, tuete: [this.tuete.a, this.tuete.w], stern: this.bahn.sternfeld, sau: this.sau, lage: this.lage, fallen: this.fallen.map(f => [f.feld, f.von]) }); await this.scope.until(() => this.staende.has(r), 12); const d = this.staende.get(r); if (!d || net.isHost) return; if (JSON.stringify(d.P) !== JSON.stringify(this.P) || d.s !== this.rng.s) console.warn('Stand vom Gastgeber übernommen, Runde ' + r); this.P = structuredClone(d.P); this.rng.s = d.s; [this.tuete.a, this.tuete.w] = structuredClone(d.tuete); this.sau = d.sau; this.lage = d.lage; if (d.stern !== this.bahn.sternfeld) this.sternAuf(d.stern); this.wagen.forEach((w, i) => { w.stell(this.P[i].feld); }); this.wagen[this.me].zeig(this.P[this.me].items); while (this.fallen.length) this.fallen.pop().m.removeFromParent(); for (const [f, v] of d.fallen) this.falle(f, v); }
  falle(feld, von) { const f = this.bahn.felder[feld], m = make('falle'); m.scale.setScalar(3); m.position.copy(f.pos); m.position.y += 0.08; this.bahn.root.add(m); this.fallen.push({ feld, von, m }); }

  async zug(i) {
    const p = this.P[i], w = this.wagen[i], S = this.scope, ich = i === this.me; this.dran = i; p.neu = false; this.neu = true; if (ich) { this.muss = true; this.wollte = this.riese; await this.riesig(false); play('glocke', { vol: 0.6 }); for (const h of rig.hands) h.buzz(0.6, 120); } else if (this.riese && rig.head.distanceTo(w.position) > 48) { await rig.iris(S, false, 0.2); this._rplatz(); await rig.iris(S, true, 0.2); }
    await this.ansage(ich ? 'Du bist dran' : `${nameOf(i)} ist dran`, '', ich ? 0.9 : 0.7); let benutzt = false, r; if (p.leim) { this.wort(i, 'Leim an den Reifen'); await S.wait(0.8); }
    for (;;) { r = await net.ask(S, i, () => this._wahl(i, benutzt), () => this._botwahl(i, benutzt)); if (r.t !== 'ding' || !p.items[r.n]) break; benutzt = true; await this.nutze(i, this.dingWeg(i, r.n)); if (p.neu) { this._fertig(ich); return; } }
    await this._wurf(i, r); if (p.nochmal) { p.nochmal = false; if (!p.neu) { await this.ansage('Noch ein Wurf', nameOf(i), 1.2); r = await net.ask(S, i, () => this._wahl(i, true), () => this._botwahl(i, true)); await this._wurf(i, r); } } p.neu = false; this._fertig(ich);
  }
  _fertig(ich) { this.dran = -1; if (ich) { this.muss = false; if (this.wollte) this.scope.run(() => this.riesig(true)); } }
  async _wurf(i, r) { const p = this.P[i], n = p.leim ? 1 : 2 + p.extra, z = Array.from({ length: n }, () => this.rng.int(1, 6)); p.leim = 0; p.extra = 0; for (const k of ['L', 'R']) if (i !== this.me || net.auto) leute.f[i].hold(k, null); const s = z.reduce((a, b) => a + b, 0); await wuerfeln(this.scope, this.bahn, this.wagen[i], z, v3(...(r.p ?? [0, 2, 0])), v3(...(r.v ?? [0, 3, 0]))); this.wort(i, String(s)); if (n > 1 && z.every(x => x === z[0])) { await this.ansage(n > 2 ? 'Dreierpasch!' : 'Pasch!', n > 2 ? '20 Münzen dazu' : '5 Münzen dazu', 1.3); this.geld(i, n > 2 ? 20 : 5); } await this.fahre(i, s); if (!p.neu) await this.landen(i); this.wagen[i].zahl.set(''); }

  /** Mein Zug: Würfel oder Gegenstand greifen */
  async _wahl(i, ohne) {
    const w = this.wagen[i], P = this.P[i], n = P.leim ? 1 : 2 + P.extra, g = handvoll(n), alt = v3(); let klapper = 0; w.add(g); g.position.set(0.0, 1.13, -0.34);
    const hat = !ohne && P.items.some(id => !DINGE[id].passiv), basis = (rig.xr ? 'Greif die Würfel, schüttle sie und wirf' : 'Würfel anklicken, halten, loslassen') + (hat ? '\noder nimm links einen Gegenstand' : ''), tipp = new Label(basis, { size: 0.085, top: true, font: TITLE }); this.vorn(tipp, 0, 1.72, -1.7); let v = null, hand = null; const off = this.scope.onStop(() => { g.removeFromParent(); tipp.free(); if (hand) { hand.pose = null; hand.busy = false; hand.haelt = false; } });
    const nah = (h, p, r) => { if (rig.xr) return Math.min(h.palm.distanceTo(p), h.tip.distanceTo(p)) < r; if (h !== rig.R) return false; ray.setFromCamera(V2.set(rig.mouse.x, rig.mouse.y), rig.cam); return ray.ray.distanceToPoint(p) < r * 0.55; };
    await this.scope.until(() => {
      let text = basis; if (hand) { const p = hand.palm.add(v3(0, 0.025, -0.02).applyQuaternion(hand.quat)); g.position.copy(w.worldToLocal(p.clone())); g.rotation.set(0.1 * hand.vel.z, 0.6 + 0.1 * hand.vel.x, 0.08 * hand.vel.y); if ((klapper -= W.dt) <= 0 && hand.vel.length() > 0.9 && hand.vel.dot(alt) < 0) { klapper = 0.09; play('wuerfel', { at: p, vol: 0.22, rate: rand(1.2, 1.6) }); hand.buzz(0.25, 18); } if (hand.vel.length() > 0.5) alt.copy(hand.vel); if (!hand.any || !hand.active) { const f = v3(0, 0, -1).applyQuaternion(w.quaternion), q = hand.vel.clone().multiplyScalar(1.7); if (!rig.xr || q.length() < 1.2) q.copy(f).multiplyScalar(5.2).add(v3(rand(-0.9, 0.9), 2.6, 0)); else q.setLength(clamp(q.length(), 3.2, 12)); v = { t: 'wurf', p: p.toArray().map(x => +x.toFixed(2)), v: q.toArray().map(x => +x.toFixed(2)) }; } return v; }
      for (const h of rig.hands) { if (!h.active || h.item || h.gadget) continue; if (nah(h, g.getWorldPosition(v3()), 0.17)) { if (h.anyDown) { hand = h; h.pose = 'griff'; h.busy = h.haelt = true; h.buzz(0.6, 40); net.send('wgriff', { i, s: h.side, n }); play('wuerfel', { at: h.pos, vol: 0.4 }); } continue; } if (ohne) continue; w.stufe.forEach((m, k) => { if (!nah(h, m.getWorldPosition(v3()), 0.11)) return; const D = DINGE[P.items[k]]; text = `${D.name}\n${D.passiv ? 'Wirkt von selbst: ' : ''}${D.text}`; if (h.anyDown && !D.passiv) { h.buzz(0.6, 40); v = { t: 'ding', n: k }; } }); } tipp.set(text); return v;
    }, net.active ? 60 : Infinity); this.scope.offs.delete(off); g.removeFromParent(); tipp.free(); if (hand) { hand.pose = null; hand.busy = hand.haelt = false; } return v ?? this._auto(i);
  }
  _auto(i) { const w = this.wagen[i]; return { t: 'wurf', p: w.localToWorld(v3(0.25, 1.35, -0.4)).toArray(), v: v3(rand(-1.4, 1.4), rand(2, 3.4), rand(-7, -4.6)).applyQuaternion(w.quaternion).toArray() }; }
  /** Bot: Würfel nehmen, schütteln, ausholen, loslassen */
  async _botwurf(i) {
    const w = this.wagen[i], P = this.P[i], b = leute.body[i], S = w.sitz.position, lok = (x, y, z) => v3(x, y, z).sub(S); net.send('wgriff', { i, s: 'R', n: P.leim ? 1 : 2 + P.extra }); let t = 0; const vor = v3(0, 0.25, -1).normalize();
    await this.scope.until(() => { t += W.dt; const h = t < 0.85 ? lok(0.26, 1.42 + 0.05 * Math.sin(t * 34), -0.36 + 0.02 * Math.sin(t * 27)) : t < 1.12 ? lok(0.32, 1.62, -0.02) : lok(0.16, 1.55, -0.72); b.R = { p: h, d: vor, pose: 'griff' }; return t > 1.24; }); this.scope.wait(0.35).then(() => { b.R = null; }, () => {}); return this._auto(i);
  }
  async _botwahl(i, ohne) { const P = this.P[i]; await this.scope.wait(rand(0.5, 1)); if (!ohne) { const k = P.items.map((id, n) => [id, n]).filter(([id]) => !DINGE[id].passiv && (id !== 'flachmann' || P.hp < 65)); if (k.length && Math.random() < 0.7) return { t: 'ding', n: k[Math.floor(rand(0, k.length))][1] }; } return this._botwurf(i); }

  // --- Fahren ---
  async fahre(i, n) {
    const p = this.P[i], w = this.wagen[i], B = this.bahn; w.zahl.set(String(n)); while (n > 0 && !p.neu) {
      const next = B.weiter(p.feld); let k = 0; if (next.length > 1) { w.steh(); k = await net.ask(this.scope, i, () => this._abzweig(i, next), () => this._botweg(i, next)); k = clamp(k | 0, 0, next.length - 1); }
      const z = next[k].feld, f = B.felder[z], nw = B.weiter(z), halt = n === 1 || nw.length > 1 || this._stopp(i, z); await w.fahr(this.scope, p.feld, z, halt); p.feld = z; p.km++; n--; w.zahl.set(n ? String(n) : ''); this.neu = true;
      const t = this.fallen.findIndex(x => x.feld === z && x.von !== i); if (t >= 0) { const [x] = this.fallen.splice(t, 1); w.steh(); play('hacken', { at: x.m.position }); x.m.removeFromParent(); n = 0; w.zahl.set(''); this.ansage('Schnapp!', `${nameOf(i)} steckt in der Falle von ${nameOf(x.von)}`, 1.8).catch(() => {}); await this.leben(i, -25, x.von); if (p.neu) break; }
      if (z === B.sternfeld && p.coins >= this.sternpreis) await this.stern(i); if (f.art === 's' && this._kauft(i)) await this.laden(i); void f;
    } w.steh();
  }
  _kauft(i) { return this.P[i].coins >= 6 * this.teuer && this.P[i].items.length < 3; }
  _stopp(i, z) { const f = this.bahn.felder[z]; return (z === this.bahn.sternfeld && this.P[i].coins >= this.sternpreis) || (f.art === 's' && this._kauft(i)) || this.fallen.some(x => x.feld === z && x.von !== i); }
  /** Wegweiser an der Kreuzung */
  async _abzweig(i, next) {
    const w = this.wagen[i], B = this.bahn, S = []; let v = null; const win = next.map(x => { const o = B.ort(x.weg, 7), p = w.worldToLocal(o.pos.clone()); return Math.atan2(p.x, -(p.z - 0.2)); }), ord = win.map((a, k) => [a, k]).sort((a, b) => a[0] - b[0]); let alt = -9; for (const q of ord) { if (q[0] - alt < 0.5) q[0] = alt + 0.5; alt = q[0]; } const m = (ord[0][0] + ord.at(-1)[0]) / 2; for (const [a0, k] of ord) {
      const a = clamp(a0 - m, -0.9, 0.9) + clamp(m, -0.35, 0.35), x = next[k], weg = B.wege[x.weg], d = B.schritte(x.feld, B.sternfeld) + 1, b = new Board(0.86, 0.46, b => { b.text(weg.name, 0.43, 0.05, { size: 0.08, font: TITLE, align: 'center', fit: 0.76 }); b.text(`${weg.felder.length} Felder, zum Stern ${d}`, 0.43, 0.155, { size: 0.036, align: 'center' }); this._vorschau(b, weg, 0.06, 0.215, 0.74); b.button('g', 'Hier lang', 0.13, 0.31, 0.6, 0.11, { size: 0.07 }); }); b.position.set(Math.sin(a) * 1.95, 1.5, 0.2 - Math.cos(a) * 1.95); b.rotation.y = -a; b.mesh.material.depthTest = false; b.mesh.renderOrder = 45; b.vorrang = true; w.add(b); b.onPress = () => { v = k; }; S.push(b);
    } const off = this.scope.onStop(() => S.forEach(b => b.free())); await this.scope.until(() => v !== null, net.active ? 30 : Infinity); this.scope.offs.delete(off); S.forEach(b => b.free()); return v ?? 0;
  }
  _vorschau(b, weg, x, y, w) { const g = b.g, r = b.res, n = weg.felder.length, s = Math.min(0.062, w / n); weg.felder.forEach((f, k) => { const F = this.bahn.felder[f], X = (0.43 + (k - (n - 1) / 2) * s) * r, Y = (y + 0.03) * r, hell = 'bgksmw'.includes(F.art); g.beginPath(); g.arc(X, Y, s * 0.43 * r, 0, 7); g.fillStyle = hell ? '#f0f0f0' : '#111'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#ddd'; g.stroke(); if (f === this.bahn.sternfeld) stern5(g, X, Y, s * 0.42 * r, '#111', '#111', 1); else { g.fillStyle = hell ? '#111' : '#eee'; g.font = `${s * 0.62 * r}px Titel`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText({ b: '+', r: '−', e: '!', g: 'G', p: 'P', k: 'K', d: 'D', s: 'L', m: 'S', t: 'T', w: 'R' }[F.art], X, Y + s * 0.03 * r); } }); }
  async _botweg(i, next) { await this.scope.wait(0.35); const d = next.map(x => this.bahn.schritte(x.feld, this.bahn.sternfeld)); return this.P[i].coins >= this.sternpreis - 6 && Math.random() < 0.85 ? d.indexOf(Math.min(...d)) : Math.floor(rand(0, next.length)); }
  async stern(i) {
    const pr = this.sternpreis, ja = await net.ask(this.scope, i, async () => await this.frage('Ein Stern!', `Er kostet ${pr} Münzen, du hast ${this.P[i].coins}.`, [['Kaufen'], ['Weiterfahren']], { def: 0 }) === 0, async () => true); if (!ja) return; this.geld(i, -pr); this.P[i].stars++; const p = this.bahn.stern.position.clone(), w = this.wagen[i]; play('stern'); play('fanfare', { vol: 0.7 }); this.bahn.stern.visible = false; fx.sparks(p, 30, 0.12, 1, 5); fx.fly('stern', p, w.mitte(1.4), 1, 1.2, 1.4, 1.5); await this.ansage('Stern!', `${nameOf(i)} hat jetzt ${this.P[i].stars}`, 2.2);
    const B = this.bahn, wo = B.sternplatz.filter(f => f !== B.sternfeld && this.P.every(q => q.feld !== f)); this.sternAuf(this.rng.pick(wo)); B.stern.visible = true; await this.ansage('Der Stern ist umgezogen', `Er leuchtet ${B.schritte(this.P[i].feld, B.sternfeld)} Felder weiter`, 1.6);
  }
  get teuer() { return this.lage?.id === 'inflation' ? 2 : 1; }
  async laden(i) { const P = this.P[i], w = this.tuete.auslage(), preis = id => DINGE[id].preis * this.teuer; const k = await net.ask(this.scope, i, () => this.frage('Laden', `Du hast ${P.coins} Münzen und Platz für ${3 - P.items.length}.`, [...w.map(id => [`${DINGE[id].name}  ${preis(id)}`, DINGE[id].text, preis(id) > P.coins]), ['Nichts kaufen']]), async () => { await this.scope.wait(0.5); const j = w.findIndex(id => preis(id) <= P.coins - (P.coins > 14 ? 6 : 0)); return j < 0 || Math.random() < 0.25 ? 4 : j; }); if (k < 4 && preis(w[k]) <= P.coins) { this.geld(i, -preis(w[k]), true); this.ding(i, w[k]); await this.ansage(DINGE[w[k]].name, `gekauft von ${nameOf(i)}`, 1.3); } }

  // --- Feld auslösen ---
  async landen(i) {
    const p = this.P[i], f = this.bahn.felder[p.feld], x = this.endspurt ? 2 : 1, S = this.scope, R = this.rng; if (f.art === 'b') { this.geld(i, 3 * x * (this.lage?.id === 'gold' ? 2 : 1)); await S.wait(0.8); } else if (f.art === 'r') { this.geld(i, -3 * x, true); await S.wait(0.4); await this.leben(i, -5 * x); }
    else if (f.art === 'e') await E.ereignis(this, i); else if (f.art === 'g' || f.art === 'p') await E.karte(this, i, f.art === 'g'); else if (f.art === 'k') { const id = this.tuete.ding(); play('trommel', { vol: 0.6 }); const voll = p.items.length >= 3; this.ding(i, id); await this.ansage(voll ? 'Kein Platz mehr' : DINGE[id].name, voll ? 'Dafür gibt es 5 Münzen' : DINGE[id].text, 2); }
    else if (f.art === 'd') await E.duell(this, i); else if (f.art === 'm') { const n = this.sau; this.sau = 5; play('jubel', { vol: 0.7 }); this.geld(i, n); await this.ansage('Sparschwein geschlachtet', `${n} Münzen für ${nameOf(i)}`, 2); } else if (f.art === 't') await E.tunnel(this, i); else if (f.art === 'w') await E.rad(this, i, f); else if (f.art === 's') await S.wait(0.3);
  }
  async sprung(i, feld) { const p = this.P[i], w = this.wagen[i], ich = i === this.me && !this.riese; fx.puff(w.mitte(), 14, 0.6); play('wurf', { rate: 0.6 }); if (ich) await rig.iris(this.scope, false, 0.3); p.feld = feld; w.stell(feld); leute.f[i].snap = true; this.neu = true; fx.puff(w.mitte(), 14, 0.6); if (ich) await rig.iris(this.scope, true, 0.3); else await this.scope.wait(0.4); }

  // --- Gegenstände ---
  async nutze(i, id) {
    const D = DINGE[id], p = this.P[i], w = this.wagen[i]; if (D.n) return this.waffe(i, id); await this.ansage(D.name, D.text, 1.5); if (id === 'wuerfel') p.extra = 1; else if (id === 'flachmann') { play('huepf', { at: w.mitte() }); await this.leben(i, 40); } else if (id === 'magnet') { play('pfiff_hoch', { at: w.mitte() }); let n = 0; for (const j of this.andere(i)) { const k = -this.geld(j, -5); n += k; if (k) fx.fly('muenze', this.wagen[j].mitte(1.4), w.mitte(1.4), k, 0.24, 1.1, 5); } await this.scope.wait(1.2); this.geld(i, n); await this.ansage(`${n} Münzen`, n ? `kleben an ${nameOf(i)}` : 'Alle Taschen sind leer', 1.5); } else if (id === 'falle') { this.falle(p.feld, i); play('metall', { at: w.mitte(0) }); await this.scope.wait(0.6); }
    else if (id === 'voodoo') { const j = this.andere(i).sort((a, b) => this.P[b].coins - this.P[a].coins || a - b)[0]; await this.angriff(i, j, 20, id); await this.leben(i, 20); } else { const j = await this.waehle(i, D.name, D.text, x => id === 'hand' ? this.P[x].items.length : this.P[x].stars * 30 + this.P[x].coins); if (id === 'amboss') return this._amboss(i, j); fx.fly(id, w.mitte(1.5), this.wagen[j].mitte(1), 1, 4, 1.2, 5); await this.scope.wait(1.2); if (id === 'leim') { this.P[j].leim = 1; this.wort(j, 'Festgeklebt'); play('platsch', { at: this.wagen[j].mitte() }); await this.scope.wait(0.8); } else if (this.P[j].items.length) { const k = this.rng.int(0, this.P[j].items.length - 1), x = this.dingWeg(j, k); this.ding(i, x); await this.ansage('Geklaut', `${DINGE[x].name} von ${nameOf(j)}`, 1.7); } else { const n = -this.geld(j, -5); this.geld(i, n); await this.ansage('Leere Taschen', `Dann eben ${n} Münzen`, 1.6); } }
  }
  /** Der Amboss kommt senkrecht von oben: erst sein Schatten, dann er selbst */
  async _amboss(i, j) {
    const w = this.wagen[j], u = w.localToWorld(v3(0, 0.05, 0)), o = w.localToWorld(v3(0, 1.75, 0)), m = make('amboss'), s = new THREE.Mesh(new THREE.CircleGeometry(1.15, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.6, depthWrite: false })); m.scale.setScalar(1.9); s.position.copy(u).y += 0.05; W.scene.add(m, s); m.visible = false; const weg = this.scope.onStop(() => { m.removeFromParent(); s.removeFromParent(); }); play('pfiff_runter', { at: o, ref: 7 });
    await this.scope.tween(0.9, k => s.scale.setScalar(0.15 + 0.85 * k)); m.visible = true; await this.scope.tween(0.55, k => { m.position.copy(o).y += 34 * (1 - k); m.rotation.set(0.25 * (1 - k), 0.7, 0.35 * (1 - k)); }, t => t * t); play('kawumm', { at: o, ref: 6 }); play('metall', { at: o, ref: 6 }); fx.puff(o, 18, 0.5, 0.6); fx.sparks(o, 20, 0.06, 1, 6); s.removeFromParent();
    const L = this.leben(j, -24, i); await this.scope.tween(0.7, k => { m.position.copy(o).add(v3(1.9 * k, 2.6 * k * (1 - k) - 1.4 * k * k, 0)); m.rotation.z = -1.9 * k; }, t => t); await L; await this.scope.wait(0.4); fx.puff(m.position, 8, 0.4); this.scope.offs.delete(weg); weg();
  }
  /** Waffe benutzen: Steckbriefe aufstellen, schießen, Treffer schicken */
  async waffe(i, id, o = {}) {
    const D = DINGE[id], z = this.zielVon[i] = new Ziele(this, i, this.andere(i)), fremd = i !== this.me; z.zug(); const off = this.scope.tick(() => z.zug()); if (fremd || net.auto) leute.f[i].hold('R', make(id), 'griff'); const auf = this.scope.onStop(() => z.weg());
    this.ansage(D.name, i === this.me ? (D.wurf ? 'Wirf auf den Steckbrief deines Opfers' : 'Schieß auf den Steckbrief deines Opfers') : `${nameOf(i)} zielt`, 1.6).catch(() => {}); const f = async () => (await feuern(this, this.scope, i, id, z)).T, T = await net.ask(this.scope, i, f, f); await this.scope.wait(0.6); off(); this.scope.offs.delete(auf); z.weg(); this.zielVon[i] = null; if (fremd || net.auto) leute.f[i].hold('R', null);
    const wild = this.lage?.id === 'western' ? 1.5 : 1, ziel = z.ziele.map((j, k) => [j, Math.round((T[k] ?? 0) * (o.dmg ?? D.dmg) * wild)]).filter(x => x[1] > 0); if (!ziel.length) { play('ohh', { vol: 0.6 }); await this.ansage('Daneben', nameOf(i) + ' trifft niemanden', 1.3); return; } for (const [j, d] of ziel) { await this.angriff(i, j, d, id); if (D.beute) { const n = -this.geld(j, -D.beute); this.geld(i, n); await this.scope.wait(0.6); } if (D.saugt) await this.leben(i, Math.round(d * D.saugt)); if (this.P[i].neu) break; }
  }
  /** Krähen fliegen zum Opfer und kreisen kurz über ihm */
  _schwarm(a, b) { for (let i = 0; i < 5; i++) { const k = kraehe(); k.scale.setScalar(3.2); W.scene.add(k); const t0 = W.t + i * 0.09, w = i * 1.26, l = a.clone(); const off = this.scope.tick(() => { const t = W.t - t0; if (t < 0) return; const f = clamp(t / 1.25), r = f < 1 ? 0.5 : 1.3 + (t - 1.25) * 1.4, z = b.clone().add(v3(Math.cos(t * 5 + w) * r, 0.4 + (f < 1 ? Math.sin(f * 3.1) * 5 : (t - 1.25) * 3), Math.sin(t * 5 + w) * r)), p = a.clone().lerp(z, f * f * (3 - 2 * f)); k.position.copy(p); if (p.distanceToSquared(l) > 1e-5) k.lookAt(l); l.copy(p); k.schlag(t + i); if (t > 2.9) { off(); k.removeFromParent(); } }); this.scope.onStop(() => k.removeFromParent()); } play('kraehe', { at: b, ref: 5, delay: 1.0 }); }
  /** Wagen brennt s Sekunden */
  _brand(j, s) { const e = W.t + s; let n = 0; const off = this.scope.tick(dt => { if (W.t > e) { off(); return; } n -= dt; if (n > 0) return; n = 0.03; fx.flamme(this.wagen[j].localToWorld(v3(rand(-0.6, 0.6), rand(0.7, 1.2), rand(-1.4, 0.6))), v3(0, rand(1.2, 2.4), 0), rand(0.18, 0.4), 0.6); }); play('feuer', { at: this.wagen[j].mitte(), ref: 5 }); }
  async angriff(i, j, dmg, id) {
    const s = this.P[j].items.indexOf('spiegel'), D = DINGE[id]; if (s >= 0 && i !== j) { this.dingWeg(j, s); play('quietsch'); await this.ansage('Zurückgespiegelt', `${nameOf(j)} hält den Handspiegel hoch`, 1.6);[i, j] = [j, i]; }
    const a = this.wagen[i].mitte(1.7), b = leute.head(j), weit = a.distanceTo(b), klein = (D.ding ?? 'geist') === 'patrone'; play(klein ? 'pfiff_runter' : 'pfiff_hoch', { at: b, vol: 0.7, ref: 5 }); if (D.lenkt) this._schwarm(a, b); else fx.fly(D.ding ?? 'geist', a, b, klein ? 7 : { nagel: 6, wurfmesser: 3, bolzen: 3, funke: 5, spritze: 2 }[D.ding] ?? 1, klein ? 16 : D.flug ?? { rakete: 4, kugel: 0.6, harpunenpfeil: 2.4, beil: 4, dynamit: 5 }[D.ding] ?? 1.6, 1.3, clamp(weit * 0.22, 2, 16)); await this.scope.wait(1.32); if (D.boom) { fx.boom(b, 2); play('kawumm', { at: b, ref: 5 }); } else play(D.klang ?? 'hacken', { at: b, ref: 5 }); if (D.feuer || D.lappen) this._brand(j, 2.6); leute.f[j].dead = 0; await this.leben(j, -dmg, i);
  }
  // --- Minispiel nach jeder Runde ---
  async minispiel() {
    this.muss = true; await this.riesig(false); const S = this.topf.next(), seed = this.rng.int(1, 1e9), x = this.lage?.id === 'doppelt' ? 2 : 1, preise = [10, 6, 3, 1].map(v => v * x); this.ansage('Minispiel', S.titel, 1.8).catch(() => {}); play('trommel', { vol: 0.7 }); await this.scope.wait(1.7); await rig.iris(this.scope, false, 0.4); this.bahn.root.visible = false;
    this.jetzt = S.titel; const r = await runSpiel(this.scope, S, { players: this.alle, seed, preise }); this.jetzt = null; this.einsteigen(); this.muss = false; await rig.iris(this.scope, true, 0.5); for (const i of this.alle) { this.geld(i, preise[r.rank[i]] ?? 0); if (r.rank[i] === 0) this.P[i].siege++; } const z = r.order.at(-1), id = this.tuete.waffe(); await this.scope.wait(0.6); if (this.ding(z, id)) await this.ansage('Trostpreis', `${nameOf(z)} war Letzter und bekommt: ${DINGE[id].name}`, 2); await this.scope.wait(1);
  }
}
function body3() { const m = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.34, 3), new THREE.MeshBasicMaterial({ color: 0xf2f2f2 })); m.rotation.x = Math.PI; m.userData.noShadow = true; return m; }
void SPIELE; void Rng;
