// Das Spielbrett: Alle sitzen in ihren Wagen und fahren durch die Karte. Jede Runde: jeder Wagen einen Zug, dann ein Minispiel.
// Der Ablauf läuft auf allen Geräten gleich, nur Entscheidungen, Würfe und Treffer gehen über das Netz.
// Im Teammodus sitzen zwei in einem Wagen: Münzen, Sterne, Leben und Feld gehören dem Team, Gegenstände jedem selbst.
import * as THREE from 'three';
import { W, v3, rand, clamp } from '../kern/welt.js';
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
import { auslosung } from '../ablauf/auslosung.js';
import { runSpiel, lohnVon, RAUSCHLOHN, TEAMS, FORM } from '../spiele/spiel.js';
import { ladeKarte } from './karten.js';
import { Bahn, stern5 } from './bahn.js';
import { Wagen } from './wagen.js';
import { Tisch, handvoll } from './wurf.js';
import { DINGE, Tuete, WEIT, einsatz, zielt, inReichweite, geschoss, knall, trinken, dazuwerfen, spiegeln } from './waffen.js';
import * as E from './ereignisse.js';
import { finale } from './finale.js';
import { rauchzwang } from './zwang.js';
import { trip } from '../kern/trip.js';
import { schreck } from '../schreck/schreck.js';
import { Schleicher } from '../schreck/schleicher.js';

const GROSS = 14, ray = new THREE.Raycaster(), V2 = new THREE.Vector2(), GEMEINSAM = ['feld', 'coins', 'stars', 'hp', 'siege', 'schaden', 'km', 'neu', 'nochmal'], EIGEN = ['items', 'leim', 'extra', 'kippe', 'nuechtern'];
export async function runBrett(scope, o, rng) { const K = await ladeKarte(o.rules.karte ?? o.rules.map), b = new Brett(scope, o, rng, K); globalThis.brett = b; await b.los(); }
/** Stand eines Spielers: Gemeinsames liegt beim Team, Eigenes bei ihm */
const spieler = (T, E) => { const p = {}; for (const [q, L] of [[T, GEMEINSAM], [E, EIGEN]]) for (const k of L) Object.defineProperty(p, k, { get: () => q[k], set: v => { q[k] = v; }, enumerable: true }); return p; };

export class Brett {
  constructor(scope, o, rng, K) {
    Object.assign(this, { scope, rng, K, runden: o.rules.rounds, runde: 0, dran: -1, riese: false, sau: 10, lage: null, endspurt: false, fallen: [], staende: new Map(), glocken: new Map(), nr: 0, neu: true, chaos: !!o.rules.chaos }); K.brett = this;
    /** T: Plätze je Wagen. tv: Platz → Wagen. gruppen: ein Vertreter je Wagen */
    this.T = net.teams().filter(t => t.length); this.imTeam = net.rules.teams > 0; this.tv = []; this.T.forEach((M, t) => { for (const i of M) this.tv[i] = t; }); this.gruppen = this.T.map(M => M[0]); this.hpMax = this.imTeam ? 300 : 100;
    this.S = this.T.map(() => ({ feld: 0, coins: o.rules.coins ?? 10, stars: 0, hp: this.hpMax, siege: 0, schaden: 0, km: 0, neu: false, nochmal: false })); this.E = net.slots.map(() => ({ items: [], leim: 0, extra: 0, kippe: false, nuechtern: 0 })); this.P = net.slots.map((_, i) => spieler(this.S[this.tv[i]], this.E[i]));
    this.topf = new Lostopf(rng, o.rules.games === 'aktiv'); this.tuete = new Tuete(rng);
    const on = this.on = (k, f) => scope.onStop(net.on(k, f)); on('stand', d => this.staende.set(d.r, d)); on('glocke', d => this.glocken.set(d.nr, d.t));
    on('flug', d => { if (!net.runs(d.i)) { const D = DINGE[d.id], p = v3(...d.p); knall(D, p); for (const v of d.v) geschoss(this, d.i, D, p, v3(...v), { ziel: d.z ?? undefined }); } });
    on('getroffen', d => this._getroffen(d));
    on('wgriff', d => { if (d.i !== this.me || net.auto) leute.f[d.i].hold(d.s, d.n ? handvoll(d.n) : null); });
    on('hupe', i => play('hupe', { at: this.wagen[i].mitte(), vol: 0.9, rate: 0.75 + net.slots[i].who * 0.08, ref: 4 }));
    on('stummel', (d, from) => { if (from === this.me && !this.P[from]?.kippe) this._stummel(d); }); on('stummelhit', d => { const v = this.P[d.von], a = this.P[d.an]; if (v.kippe) return; v.kippe = true; if (a.hp > 1) a.hp--; this.neu = true; fx.sparks(leute.head(d.an), 8, 0.03); fx.word('Autsch! −1', leute.head(d.an).add(v3(0, 0.35, 0)), 0.14); play('ohh', { at: leute.head(d.an), rate: 1.4, vol: 0.6 }); });
  }
  get me() { return net.mySlot(); }
  get alle() { return this.P.map((_, i) => i); }
  /** Alle im Wagen von i */
  team(i) { return this.T[this.tv[i]]; }
  /** Ein Vertreter je gegnerischem Wagen: für alles, was Münzen, Sterne oder Leben betrifft */
  andere(i) { return this.gruppen.filter(j => this.tv[j] !== this.tv[i]); }
  /** Alle gegnerischen Spieler: für alles, was einzelne trifft */
  gegner(i) { return this.alle.filter(j => this.tv[j] !== this.tv[i]); }
  /** Name des Wagens von i: Spieler oder Team */
  name(i) { return this.imTeam ? TEAMS[this.tv[i]] : nameOf(i); }
  /** Bin ich in diesem Wagen? */
  mein(i) { return this.tv[i] === this.tv[this.me]; }
  /** „X hat“ oder „X haben“ */
  verb(i, eins, viele) { return `${this.name(i)} ${this.imTeam ? viele : eins}`; }
  /** Wie viele Würfel wirft i? Allein zwei, im Team jeder einen. Leim nimmt einen weg */
  wuerfel(i) { const p = this.P[i]; return Math.max(0, (this.imTeam ? 1 : 2) + p.extra - (p.leim ? 1 : 0)); }

  // --- Aufbau ---
  bau() {
    const B = this.bahn = new Bahn(this.K); W.scene.add(B.bau()); this.huelle = B.huelle; this.raeder = many(fern('autorad'), this.T.length * 4); B.root.add(this.raeder.group); this.autos = this.T.map((M, t) => { this.S[t].feld = B.start; const w = new Wagen(B, t, M, this.raeder); B.root.add(w); w.stell(B.start); this.huelle.dazu(w.koerper, w.art, { art: 'wagen', wer: t }); return w; }); this.wagen = this.alle.map(i => this.autos[this.tv[i]]);
    this.saeule = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 60, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide })); this.saeule.userData.noShadow = true; B.root.add(this.saeule); this.sternAuf(this.rng.pick(B.sternplatz)); this.pfuetzen = many('lache0', 24, { line: false }); this.pfuetzen.n = 0; this.pfuetzen.nur(0); this.pfuetzen.group.userData.noShadow = true; B.root.add(this.pfuetzen.group);
    for (const f of B.felder) if (f.art === 'w' && f.haus) { const g = new THREE.Group(), r = new THREE.Group(), y = f.haus.y ?? B.hoehe(f.haus.x, f.haus.z); g.position.set(f.haus.x, y, f.haus.z); g.rotation.y = Math.atan2(f.haus.rx, f.haus.rz); const m = cyl(0.11, 2.7, 0.15); m.position.set(0, 1.2, -0.16); g.add(m); r.add(make('rad')); r.position.set(0, 2.1, 0); r.scale.setScalar(1.25); E.RAD.forEach((x, k) => { const a = -k / 8 * 6.283, l = new Label(x ? '×' + x : '0', { size: 0.27 }); l.position.set(Math.sin(-a) * 0.72, Math.cos(a) * 0.72, 0.1); l.rotation.z = a; r.add(l); }); const z = body3(); z.position.set(0, 3.5, 0.12); g.add(r, z); g.r = r; B.root.add(g); f.rad = g; }
    this.tafel = new Board(0.6, 0.31, b => this._tafel(b), { res: 860 }); this.tafel.mesh.material.depthTest = false; this.tafel.mesh.renderOrder = 46; this.tafel.vorrang = true; this.tafel.onPress = id => { this.karteAuf(false); if (id === 'riese') this.scope.run(() => this.riesig(!this.riese)); }; rig.onKarte = () => { if (this.bahn.root.visible && rig.open > 0.9) { play('klick'); this.karteAuf(!this.offen); } };
    this.scope.onStop(() => { rig.onKarte = null; this.hinw?.free(); this.tafel.free(); for (const w of this.autos) w.steh(); B.leben.ton(false); this.K.weg(); B.root.removeFromParent(); dispose(B.root); noShadow(); rig.size(1); rig.seatOn(null); rig.riding = true; });
    let s = 0, t = 0; this.scope.tick(dt => { B.leben.ton(B.root.visible); if (!B.root.visible) return; B.leben.tick(dt); this.K.takt(dt, net.now()); this.autos.forEach((w, t) => { w.werte(this.S[t], this.hpMax); w.leb(dt); }); if ((s -= dt) <= 0) { s = 0.2; this.riese ? B.sicht(500, 0, 0) : B.sicht(this.K.sichtweite ?? 150); } if ((t -= dt) <= 0 && (this.neu || this.autos.some(w => w.v > 0))) { t = 0.35; this.neu = false; if (this.offen) this.tafel.redraw(); } this._neben(); });
  }
  /** Alle in ihre Wagen setzen, Licht und Schatten der Karte einschalten */
  einsteigen() {
    const B = this.bahn; B.root.visible = true; mood(this.K.licht); B.schatten(); this.riese = false; rig.size(1); rig.riding = true; leute.showNames = true; leute.teams(this.imTeam ? this.T : null, 'team');
    this.autos.forEach((w, t) => { w.stell(this.S[t].feld); w.leute.forEach((i, k) => { leute.anchor(i, w.sitze[k]); leute.f[i].hidden = false; if (net.isBot(i)) leute.put(i, v3(), 0, { sit: true }); }); }); this._zeig(); B.root.updateMatrixWorld(true); rig.walk = null; const w = this.wagen[this.me]; rig.seatOn(w.sitze[w.platz(this.me)]); this.karteAuf(false); belt.enabled = true; this.neu = true; music(this.K.musik);
  }
  /** Eigene Gegenstände auf der Armatur (und die des Partners) */
  _zeig() { for (const i of this.team(this.me)) this.wagen[i].zeig(i, this.P[i].items); }
  /** Alle Wagen auf ihre Felder stellen, nachdem sich Wege verschoben haben */
  stelleAlle() { this.autos.forEach((w, t) => w.stell(this.S[t].feld)); }
  /** Karte, Punkte und Sicht von oben: nur da, wenn man sie mit Y (Tab) aufruft. Öffnet sich dort, wo man hinsieht. */
  karteAuf(an) {
    this.offen = an; this.tafel.removeFromParent(); if (!an) return; this.tafel.redraw(); this.hinw?.free(); this.hinw = null; const h = rig.worldToLocal(rig.head), y = rig.yaw - rig.rotation.y, p = v3(h.x - 0.66 * Math.sin(y), h.y - 0.24, h.z - 0.66 * Math.cos(y)), o = this.riese ? rig : this.wagen[this.me];
    this.tafel.rotation.set(-0.3, y, 0, 'YXZ'); this.tafel.position.copy(p); if (!this.riese) { o.updateMatrixWorld(true); o.worldToLocal(rig.localToWorld(this.tafel.position)); this.tafel.rotation.y = rig.yaw - o.rotation.y; } o.add(this.tafel); this.tafel.scale.setScalar(1.25);
  }
  /** Kurzer Hinweis unten im Blick */
  hinweis(text, s = 5) { this.hinw?.free(); const l = this.hinw = new Label(text, { size: 0.042, top: true }); l.position.set(0, -0.36, -1); l.rotation.x = -0.3; rig.cam.add(l); this.scope.wait(s).then(() => { if (this.hinw === l) { l.free(); this.hinw = null; } }, () => {}); }
  _tafel(b) {
    const B = this.bahn, art = this.art; B.karte(b, 0.022, 0.022, 0.266, this.autos.map((w, t) => ({ pos: w.position, text: this.name(w.i)[0], ich: this.mein(w.i) }))); const X = 0.302; b.text(this.endspurt ? `Endspurt ${this.runde}/${this.runden}` : `Runde ${this.runde}/${this.runden}`, X, 0.022, { size: 0.027, font: TITLE }); b.button('riese', this.riese ? 'Einsteigen' : 'Von oben', 0.425, 0.022, 0.108, 0.034, { size: 0.021 }); b.button('zu', '×', 0.541, 0.022, 0.037, 0.034, { size: 0.03 });
    const o = [...this.gruppen].sort((a, c) => this.P[c].stars - this.P[a].stars || this.P[c].coins - this.P[a].coins), g = b.g, r = b.res; o.forEach((i, k) => { const p = this.P[i], y = 0.066 + k * 0.05; if (this.dran >= 0 && this.tv[i] === this.tv[this.dran]) b.rect(X - 0.007, y - 0.002, 0.285, 0.046, 0.24); b.text(this.name(i), X, y, { size: 0.024, font: TITLE, fit: 0.118 }); stern5(g, (X + 0.134) * r, (y + 0.012) * r, 0.011 * r, '#fff', '#fff', 1); b.text(String(p.stars), X + 0.15, y, { size: 0.025, font: TITLE }); g.beginPath(); g.arc((X + 0.196) * r, (y + 0.012) * r, 0.0085 * r, 0, 7); g.lineWidth = 0.004 * r; g.strokeStyle = '#eee'; g.stroke(); b.text(String(p.coins), X + 0.212, y, { size: 0.025, font: TITLE }); b.rect(X, y + 0.03, 0.225, 0.008, 0.32); b.rect(X, y + 0.03, 0.225 * p.hp / this.hpMax, 0.008, 0.94); b.text(String(p.hp), X + 0.232, y + 0.025, { size: 0.0165 }); });
    const d = B.schritte(this.P[this.me]?.feld ?? 0, B.sternfeld); b.text(`Stern: ${this.sternpreis} Münzen, ${d > 98 ? 'gerade kein Weg' : `noch ${d} Felder`}`, X, 0.268, { size: 0.0165, fit: 0.272 }); if (art) b.text(`Minispiel: ${FORM[art.form]}`, X, 0.287, { size: 0.0145, fit: 0.272, tone: 0.75 });
  }
  /** Hupe, Taste V, Lenkrad */
  _neben() { const w = this.wagen[this.me]; if (!w || this.riese) { if (rig.keys.has('KeyV')) this._v(); else this.vWar = false; return; } const l = w.localToWorld(v3(w.sitze[0].position.x, 0.83, -0.12)); let h = rig.keys.has('KeyH'); for (const x of rig.hands) if (rig.xr && x.any && !x.item && !x.gadget && !x.haelt && x.palm.distanceTo(l) < 0.15) h = true; if (h && !this.hupt) net.send('hupe', this.me); this.hupt = h; if (rig.keys.has('KeyV')) this._v(); else this.vWar = false; }
  _v() { if (!this.vWar) { this.vWar = true; this.scope.run(() => this.riesig(!this.riese)); } }
  _stummel(d) { const p = v3(...d.p), v = v3(...d.v), k = this.gegner(this.me).map(j => [j, leute.head(j)]); for (let t = 0; t < 3; t += 0.02) { v.y -= 0.196; p.addScaledVector(v, 0.02); for (const [j, h] of k) if (h.distanceTo(p) < 0.42) { this.scope.wait(t).then(() => net.send('stummelhit', { von: this.me, an: j }), () => {}); return; } } }
  /** Jeder Treffer sofort sichtbar, der Schaden wird danach verrechnet */
  _getroffen(d) { const p = v3(...d.p); if (d.ziel !== undefined) { play('richtig', { at: p, vol: 0.6 }); fx.sparks(p, 16, 0.05); this.K.zielGetroffen?.(d.ziel, d.von, p); return; } const D = DINGE[d.id], n = Math.round(D.dmg * d.k * (this.lage?.id === 'western' ? 1.5 : 1)), f = leute.f[d.an]; if (D.dmg) { f?.zuck(0.4 + n / 40); this.wagen[d.an]?.stoss(p, 0.4 + n / 40); fx.word((d.s === 'kopf' ? 'Kopftreffer ' : d.s === 'blech' ? 'Blech ' : '') + '−' + n, p.clone().add(v3(0, 0.35, 0)), 0.14 + rig.head.distanceTo(p) * 0.012, { life: 0.9 }); if (d.s !== 'blech' && d.s !== 'druck') this.schrei(d.an); if (d.an === this.me) for (const x of rig.hands) x.buzz(1, 120); } if (d.von === this.me) for (const x of rig.hands) x.buzz(0.5, 40); }
  schrei(i) { if ((this.schreiT ??= [])[i] > W.t) return; this.schreiT[i] = W.t + 0.8; play('schrei', { at: leute.head(i), vol: 0.7, rate: 0.85 + net.slots[i].who * 0.05, ref: 4 }); }

  // --- Riesenblick ---
  riesig(an, blende = true) { return this.kette = (this.kette ?? Promise.resolve()).then(async () => { if (an === this.riese) return; if (an && this.muss) return; if (blende) await rig.iris(this.scope, false, 0.22); this.riese = an; if (an) { rig.riding = false; belt.enabled = false; rig.size(GROSS); this._rplatz(); U.uFogRange.value.set(220, 700); } else { rig.size(1); rig.riding = true; belt.enabled = true; if (!rig.xr) rig.look.x = -0.16; U.uFogRange.value.set(this.K.licht.fog[1], this.K.licht.fog[2]); rig.update(0); } this.karteAuf(false); if (an) this.hinweis(rig.xr ? 'Y: Tafel mit Punkten und Einsteigen' : 'V: Einsteigen', 6); this.neu = true; if (blende) await rig.iris(this.scope, true, 0.22); }); }
  _rplatz() { const c = this.wagen[this.dran < 0 ? this.me : this.dran].position, m = this.K.weite * 0.27; rig.place(v3(clamp(c.x, -m, m), this.K.riesenhoehe ?? 0, clamp(c.z, -m, m) + 19), 0); if (!rig.xr) rig.look.x = -0.8; }

  // --- Anzeigen und Fragen ---
  /** Ding vor den Spieler hängen: im Wagen vor die Haube, als Riese vor den Kopf */
  vorn(o, x, y, z) { if (o.btns) o.vorrang = true; if (this.riese) { const h = rig.worldToLocal(rig.head), a = rig.yaw - rig.rotation.y, q = z - 0.2; rig.add(o); o.position.set(h.x + x * Math.cos(a) + q * Math.sin(a), h.y + y - 1.22, h.z - x * Math.sin(a) + q * Math.cos(a)); o.rotation.y = a; } else { const w = this.wagen[this.me]; w.add(o); o.position.set(x + w.seite(this.me), y, z); o.rotation.y = 0; } return o; }
  /** Große Ansage für alle */
  async ansage(titel, text = '', s = 2.0) { const g = new THREE.Group(), a = new Label(titel, { size: 0.3, top: true }), b = text ? new Label(text, { size: 0.105, top: true, font: 'Text', width: 2.6 }) : null; a.position.y = 0.16; if (b) b.position.y = -0.12; const w = a.scale.x; if (w > 2.9) a.scale.multiplyScalar(2.9 / w); g.add(a); if (b) g.add(b); this.vorn(g, 0, 1.95, -2.6); const weg = () => { a.free(); b?.free(); g.removeFromParent(); }; const off = this.scope.onStop(weg); await this.scope.wait(s); this.scope.offs.delete(off); weg(); }
  /** Ansage, die nicht aufhält */
  ruf(titel, text, s) { this.ansage(titel, text, s).catch(() => {}); }
  wort(i, text) { fx.word(text, this.wagen[i].mitte(2.35), this.riese ? 1.5 : 0.34, { life: 1.6 }); }
  /** Frage mit Knöpfen. opt: [[Knopf, Zusatz, aus?]] → Nummer */
  async frage(titel, text, opt, o = {}) {
    let v = null; const top = text ? 0.185 + zeilen(text, 0.04, 0.96) * 0.0512 : 0.17, h = top + opt.length * 0.115 + 0.05, b = new Board(1.12, h, b => { b.text(titel, 0.56, 0.05, { size: 0.09, font: TITLE, align: 'center', fit: 1.0 }); if (text) b.text(text, 0.08, 0.16, { size: 0.04, width: 0.96 }); opt.forEach(([l, z, aus], k) => { const y = top + k * 0.115; b.button('o' + k, z ? '' : l, 0.07, y, 0.98, 0.1, { off: aus, size: 0.06 }); if (z) { const t = b.hover === 'o' + k && !aus ? 0.05 : aus ? 0.45 : 0.93; b.text(l, 0.1, y + 0.018, { size: 0.056, font: TITLE, tone: t, fit: 0.36 }); b.text(z, 0.48, y + 0.034, { size: 0.029, tone: t, fit: 0.54 }); } }); });
    b.mesh.material.depthTest = false; b.mesh.renderOrder = 45; this.vorn(b, 0, Math.max(1.42, 1.16 + h / 2), -1.22); b.onPress = id => { v = +id.slice(1); }; const off = this.scope.onStop(() => b.free()); try { await this.scope.until(() => v !== null || o.zu?.(), o.zeit ?? (net.active ? 35 : Infinity)); } finally { this.scope.offs.delete(off); b.free(); } return v ?? o.def ?? opt.length - 1;
  }
  /** Entscheidung eines Wagens, die für alle gilt: Der erste Mensch darin, der antwortet, entscheidet. ui(j, zu), bot(j). Ergebnis: der Wert */
  async entscheid(i, ui, bot) { return (await net.askEiner(this.scope, this.team(i), ui, bot))[1]; }
  /** Dasselbe als Tafel mit Knöpfen: Nummer der Antwort. bot: Funktion oder feste Nummer */
  wahl(i, titel, text, opt, bot = 0, o = {}) { return this.entscheid(i, (j, zu) => this.frage(titel, text, opt, { ...o, zu }), async () => { await this.scope.wait(rand(0.5, 1)); return typeof bot === 'function' ? bot() : bot; }); }
  /** Gegnerischen Wagen aussuchen lassen: Vertreter */
  async waehle(i, titel, text, gut = j => -this.P[j].hp) { const a = this.andere(i), k = await this.wahl(i, titel, text, a.map(j => [this.name(j), `${this.P[j].stars} Sterne, ${this.P[j].coins} Münzen, ${this.P[j].hp} Leben`]), () => { const s = [...a].sort((x, y) => gut(y) - gut(x)); return a.indexOf(s[Math.random() < 0.7 ? 0 : Math.floor(rand(0, s.length))]); }, { def: 0 }); return a[clamp(k | 0, 0, a.length - 1)]; }
  /** Jeder Spieler für sich: ui(i) am eigenen Gerät, bot(i) beim Gastgeber. Ergebnisse nach Platz */
  jeder(ui, bot) { return Promise.all(this.alle.map(i => net.ask(this.scope, i, () => ui(i), () => bot(i)))); }

  // --- Werte ---
  /** Münzen des Wagens ändern. Ergebnis: tatsächliche Änderung */
  geld(i, n, sau = false) { const p = this.P[i], r = n < 0 ? -Math.min(p.coins, -n) : n; p.coins += r; if (sau && r < 0) this.sau -= r; this.neu = true; this.wort(i, (r < 0 ? '−' : '+') + Math.abs(r)); if (r) { const m = this.wagen[i].mitte(1.5), h = m.clone().add(v3(0, 4, 0)); fx.fly('muenze', r > 0 ? h : m, r > 0 ? m : h, Math.min(8, Math.abs(r)), 0.24, 0.8, 0.4); play(r > 0 ? 'muenze' : 'minus', { at: m, vol: 0.8, ref: 4 }); } return r; }
  /** Leben des Wagens ändern. i: wen es trifft, von: wer es war */
  async leben(i, n, von = null) {
    const p = this.P[i], alt = p.hp; p.hp = clamp(p.hp + n, 0, this.hpMax); this.neu = true; const h = leute.head(i); this.wort(i, n < 0 ? `−${-n} Leben` : `+${p.hp - alt} Leben`); if (n < 0) { leute.f[i]?.zuck(0.6 + Math.min(0.8, -n / 40)); if (von !== null && this.tv[von] !== this.tv[i]) this.P[von].schaden += alt - p.hp; this.blutspur(i, 0.35 + Math.min(1, -n / 40)); fx.blood(h.clone().add(v3(0, -0.15, 0)), 18, 0.07, this.wagen[i].position.y + 0.08); this.schrei(i); if (this.mein(i)) for (const x of rig.hands) x.buzz(1, 220); } else play('herz', { at: h, vol: 0.7 });
    if (p.hp <= 0) await this.klinik(i, von); else await this.scope.wait(0.5);
  }
  /** Was hier vergossen wurde, bleibt liegen */
  blutspur(i, s) { const w = this.wagen[i], q = this.pfuetzen, k = q.n++ % 24, p = w.position.clone().add(v3(rand(-1.2, 1.2), 0, rand(-1.2, 1.2))); p.y = this.bahn.flaeche(p.x, p.z, p.y + 0.5) + 0.05; q.set(k, p, rand(0, 6.28), s * rand(0.8, 1.2)); q.nur(q.n); }
  async klinik(i, von) {
    const p = this.P[i], w = this.wagen[i], M = this.team(i), weg = Math.floor(p.coins / 2); this.blutspur(i, 1.7); for (const j of M) { fx.fetzen(leute.head(j).add(v3(0, -0.4, 0)), 9, w.position.y + 0.08); leute.f[j].hidden = true; } fx.boom(w.mitte(1.3), 1.6); play('kawumm', { at: w.mitte() }); p.coins -= weg; if (von !== null && this.tv[von] !== this.tv[i]) this.geld(von, weg); else this.sau += weg; await this.ansage(this.verb(i, 'ist geplatzt', 'sind geplatzt'), `${weg} Münzen futsch, weiter geht es am Start`, 2.2);
    const ich = this.mein(i) && !this.riese; if (ich) await rig.iris(this.scope, false, 0.3); p.feld = this.bahn.start; p.hp = this.hpMax; p.neu = true; w.steh(); w.stell(p.feld); for (const j of M) { leute.f[j].hidden = false; leute.f[j].snap = true; } this.neu = true; if (ich) await rig.iris(this.scope, true, 0.3); else await this.scope.wait(0.4);
  }
  /** Gegenstand für Spieler i. Ist kein Platz mehr, gibt es 5 Münzen */
  ding(i, id) { const p = this.P[i], w = this.wagen[i]; if (p.items.length >= 3) { this.geld(i, 5); return false; } p.items.push(id); if (this.mein(i)) w.zeig(i, p.items); play('pop', { at: w.mitte() }); const z = w.localToWorld(v3(w.seite(i), 1.1, -0.2)); fx.fly(id, z.clone().add(v3(0, 3, 0)), z, 1, { pistole: 3, beil: 3, leim: 3, hand: 3, flachmann: 3, amboss: 0.6, wurfmesser: 3, molotow: 3, magnet: 3, blutspritze: 2 }[id] ?? 1.4, 1.0, 0.8); this.neu = true; return true; }
  /** Etwas für jeden im Wagen: zieh(j) liefert den Namen. Sagt an, was es war */
  async dinge(i, zieh, titel = null, s = 2) { const M = this.team(i), L = M.map(j => zieh(j)), voll = M.map((j, k) => !this.ding(j, L[k])); const k = this.mein(i) ? M.indexOf(this.me) : 0; await this.ansage(titel ?? (voll[k] ? 'Kein Platz mehr' : DINGE[L[k]].name), M.length > 1 ? M.map((j, q) => `${nameOf(j)}: ${voll[q] ? '5 Münzen' : DINGE[L[q]].name}`).join(', ') : voll[k] ? 'Dafür gibt es 5 Münzen' : DINGE[L[k]].text, s); return L; }
  dingWeg(i, k) { const [id] = this.P[i].items.splice(k, 1); if (this.mein(i)) this.wagen[i].zeig(i, this.P[i].items); this.neu = true; return id; }
  sternAuf(f) { this.bahn.sternAuf(f); const p = this.bahn.felder[f].pos; this.saeule.position.set(p.x, p.y + 30, p.z); this.neu = true; }
  get sternpreis() { return this.lage?.id === 'rabatt' ? 10 : 20; }
  /** Rangfolge der Wagen (Vertreter), Bester zuerst */
  get rang() { return [...this.gruppen].sort((a, b) => this.P[b].stars - this.P[a].stars || this.P[b].coins - this.P[a].coins || a - b); }
  get reichster() { return [...this.gruppen].sort((a, b) => this.P[b].coins - this.P[a].coins || a - b)[0]; }
  get letzter() { return this.rang.at(-1); }

  // --- Ablauf ---
  async los() {
    this.bau(); preload(['motor', 'wuerfel', 'muenze', 'minus', 'schrei', 'kawumm', 'schuss', 'fanfare', 'stern']); this.einsteigen(); this._heimlich(); await net.barrier(this.scope, 'brett', 25); await rig.iris(this.scope, true, 0.6); await this._erklaeren(); await this.K.anfang(this); const reihe = this.rng.shuffle(this.gruppen); await this.ansage(this.K.name, 'Reihenfolge: ' + reihe.map(i => this.name(i)).join(', '), 3); const start = this.alle.map(() => this.tuete.waffe()); this.alle.forEach(i => this.ding(i, start[i])); await this.ansage('Startwaffe', `Du hast: ${DINGE[start[this.me]].name}. Geschossen wird auf jeden in ${WEIT} m Umkreis.`, 2.6);
    for (this.runde = 1; this.runde <= this.runden; this.runde++) {
      await this._abgleich(); this.neu = true; for (const e of this.E) { e.kippe = false; } if (this.lage && --this.lage.rest <= 0) this.lage = null;
      if (!this.endspurt && this.runden >= 5 && this.runde === this.runden - 2) await E.endspurt(this); else if (this.runde % 3 === 0) await E.extrablatt(this); else if (this.runde > 1) await this.ansage(`Runde ${this.runde}`, '', 1.1); if (this.runde < 3) this.hinweis(rig.xr ? 'Y links: Karte und Punkte' : 'Tab: Karte und Punkte', 6);
      await this.K.runde(this, this.runde); this.art = this.topf.art(); if (!this.imTeam) await auslosung(this.scope, this.art, null, (o, x, y, z) => this.vorn(o, x, y, z)); this.neu = true;
      for (const i of reihe) { await this.zug(i); await this.K.danach(this, i); } await this.minispiel();
    }
    await finale(this);
  }
  /** Was nur dich betrifft und kein anderes Gerät weiß: Monster, die ungesehen näher kommen, und die Schrecken, die daraus werden */
  _heimlich() {
    const B = this.bahn; this.zuege = trip.zuege; schreck.plan(this);
    this.schleicher = new Schleicher(this.scope, { wurzel: B.root, hoehe: (x, z) => B.flaeche(x, z, rig.head.y + 1.5), frei: (x, z) => B.frei(x, z), an: () => B.root.visible && !this.riese && rig.open > 0.95, ...(this.K.schleicher ?? {}) });
  }
  /** Wer drei Runden lang nicht am Joint gezogen hat, bekommt Besuch. Jeder meldet selbst, ob er geraucht hat */
  async _rauchpause(i) {
    const M = this.team(i), S = this.scope, R = await Promise.all(M.map(j => net.ask(S, j, async () => { const r = trip.zuege !== this.zuege; this.zuege = trip.zuege; return r; }, async () => Math.random() < 0.3)));
    M.forEach((j, k) => { this.E[j].nuechtern = R[k] ? 0 : this.E[j].nuechtern + 1; }); const N = M.filter(j => this.E[j].nuechtern > 3); if (!N.length || this.ohneZwang) return;
    await Promise.all(N.map(j => rauchzwang(S, this, j))); for (const j of N) this.E[j].nuechtern = 0; if (N.includes(this.me)) this.zuege = trip.zuege;
  }
  async _erklaeren() { if (net.auto) { net.send('_tor', 'erkl'); await net.barrier(this.scope, 'erkl', 60); return; } let fertig = false; const wurf = this.imTeam ? 'Ihr sitzt zu zweit im Wagen: Münzen, Sterne und 300 Leben gehören euch gemeinsam, Waffen jedem selbst. Beide würfeln, die Augen zählen zusammen. An Kreuzungen entscheidet, wer zuerst drückt.' : 'Wirf die Würfel aus der Hand nach vorn und fahr los. An Kreuzungen wählst du den Weg.'; this.scope.run(async () => { await this.frage('So läuft die Partie', `${wurf} Kommt ihr mit 20 Münzen am Stern vorbei, könnt ihr ihn kaufen, danach leuchtet er woanders. Links auf der Armatur liegen deine Gegenstände: Vor dem Wurf darfst du einen greifen und benutzen. Mit Waffen musst du die Gegner in ${WEIT} m Umkreis wirklich treffen, mit dem rechten Stick drehst du dich beim Zielen. Häuser, Bäume und Wagen halten Schüsse auf. Mit Y links holst du Karte, Punkte und die Sicht von oben hervor, B rechts öffnet das Menü. Nach jeder Runde kommt ein Minispiel.`, [['Verstanden']], { zeit: Infinity, zu: () => fertig }); if (!fertig) net.send('_tor', 'erkl'); }); await this.scope.until(() => !net.waitingFor('erkl').length, 75); fertig = true; }
  /** Der Gastgeber schickt jede Runde den Stand, damit kleine Abweichungen nie stehen bleiben */
  async _abgleich() {
    const r = this.runde, ist = () => ({ S: this.S, E: this.E }); await net.barrier(this.scope, 'rd' + r, 20); if (net.isHost) net.send('stand', { r, ...ist(), s: this.rng.s, tuete: [this.tuete.a, this.tuete.w], topf: [this.topf.beutel, this.topf.arten, this.topf.allein, this.topf.n, this.topf.alt], stern: this.bahn.sternfeld, sau: this.sau, lage: this.lage, karte: this.K.stand(), fallen: this.fallen.map(f => [f.feld, f.von]) }); await this.scope.until(() => this.staende.has(r), 12); const d = this.staende.get(r); if (!d || net.isHost) return;
    const anders = [['S', this.S, d.S], ['E', this.E, d.E], ['Zufall', this.rng.s, d.s], ['Karte', this.K.stand(), d.karte]].filter(([, a, b]) => JSON.stringify(a) !== JSON.stringify(b)).map(x => x[0]); if (anders.length) console.warn(`Stand vom Gastgeber übernommen, Runde ${r}: ${anders.join(', ')}`);
    const k = structuredClone(d); this.S.forEach((s, t) => Object.assign(s, k.S[t])); this.E.forEach((e, i) => Object.assign(e, k.E[i])); this.rng.s = d.s; [this.tuete.a, this.tuete.w] = k.tuete; [this.topf.beutel, this.topf.arten, this.topf.allein, this.topf.n, this.topf.alt] = k.topf; this.sau = d.sau; this.lage = k.lage; if (anders.includes('Karte')) this.K.setzStand(k.karte); if (d.stern !== this.bahn.sternfeld) this.sternAuf(d.stern); this.stelleAlle(); this._zeig(); while (this.fallen.length) this.fallen.pop().m.removeFromParent(); for (const [f, v] of d.fallen) this.falle(f, v);
  }
  falle(feld, von) { const f = this.bahn.felder[feld], m = make('falle'); m.scale.setScalar(3); m.position.copy(f.pos); m.position.y += 0.08; this.bahn.root.add(m); this.fallen.push({ feld, von, m }); }

  /** Ein Zug: Jeder im Wagen darf für sich ein Ding benutzen und wirft dann. Beide tun das gleichzeitig */
  async zug(i) {
    const p = this.P[i], w = this.wagen[i], S = this.scope, M = this.team(i), ich = this.mein(i); this.dran = i; p.neu = false; this.neu = true; for (const j of M) this.E[j].dran = 0; if (ich) { this.muss = true; this.wollte = this.riese; await this.riesig(false); play('glocke', { vol: 0.6 }); for (const h of rig.hands) h.buzz(0.6, 120); } else if (this.riese && rig.head.distanceTo(w.position) > 48) { await rig.iris(S, false, 0.2); this._rplatz(); await rig.iris(S, true, 0.2); }
    await this.ansage(ich ? (this.imTeam ? 'Ihr seid dran' : 'Du bist dran') : this.verb(i, 'ist dran', 'sind dran'), '', ich ? 0.9 : 0.7); for (const j of M) if (this.P[j].leim) { this.wort(j, `${nameOf(j)}: Würfel klebt`); await S.wait(0.8); }
    await this._rauchpause(i); await this._runde1(i, false); if (p.nochmal && !p.neu) { p.nochmal = false; await this.ansage('Noch ein Wurf', this.name(i), 1.2); await this._runde1(i, true); } p.nochmal = false; if (!p.neu) await this._nachschlag(i); p.neu = false; this.dran = -1; if (ich) { this.muss = false; if (this.wollte) S.run(() => this.riesig(true)); }
  }
  async _runde1(i, ohne) {
    const p = this.P[i], M = this.team(i), z = M.map(() => Array.from({ length: 4 }, () => this.rng.int(1, 6))), T = new Tisch(this.scope, this.bahn, this.wagen[i]); let F; try { F = await Promise.all(M.map((j, k) => this._phase(j, ohne, z[k], T))); await T.zeig(); } finally { T.weg(); } const R = F.map(x => x.z); for (const { f } of F) if (f && !p.neu) await f(); for (const j of M) { this.E[j].leim = 0; this.E[j].extra = 0; } if (p.neu) return;
    const alle = R.flat(), s = alle.reduce((a, b) => a + b, 0); if (!s) { await this.ansage('Alles klebt', `${this.name(i)} kommt nicht vom Fleck`, 1.5); return; } this.wort(i, M.length > 1 && R.every(r => r.length) ? `${R.map(r => r.reduce((a, b) => a + b, 0)).join(' + ')} = ${s}` : String(s));
    if (alle.length > 1 && alle.every(x => x === alle[0])) { const n = alle.length > 2 ? 20 : 5; await this.ansage(alle.length > 2 ? 'Dreierpasch!' : 'Pasch!', `${n} Münzen dazu`, 1.3); this.geld(i, n); } await this.fahre(i, s); if (!p.neu) await this.landen(i); this.wagen[i].zahl.set('');
  }
  /** Ein Spieler im Wagen: erst vielleicht ein Ding, dann der Wurf. Ergebnis: seine Augen z und im Team f, die Folgen seines Dings. Die laufen erst, wenn beide fertig sind,
   *  in fester Folge, sonst wären sich die Geräte nicht einig. Die Treffer selbst sieht man sofort. */
  async _phase(j, ohne, z, T) {
    const p = this.P[j], w = this.wagen[j]; let r, f = null; for (;;) { r = await net.ask(this.scope, j, () => this._wahl(j, ohne), () => this._botwahl(j, ohne)); if (r.t !== 'ding' || !p.items[r.n]) break; ohne = true; f = await this.nutze(j, this.dingWeg(j, r.n)); if (f && !this.imTeam) { await f(); f = null; if (p.neu) return { z: [] }; } }
    for (const k of ['L', 'R']) if (j !== this.me || net.auto) leute.f[j].hold(k, null); const n = this.wuerfel(j); if (!n) return { z: [], f }; const a = z.slice(0, n); await T.wirf(w.platz(j), a, v3(...(r.p ?? [0, 2, 0])), v3(...(r.v ?? [0, 3, 0]))); return { z: a, f };
  }
  /** Nach der Fahrt: Wer noch nicht geschossen hat und jemanden vor sich hat, darf noch einmal */
  async _nachschlag(i) { const M = this.team(i).filter(j => !this.E[j].dran && this.P[j].items.some(zielt)); if (!M.length) return; const F = await Promise.all(M.map(async j => { const r = await net.ask(this.scope, j, () => this._wahlNach(j), async () => { await this.scope.wait(0.4); const n = this._botding(j, true); return n >= 0 && Math.random() < 0.6 ? { t: 'ding', n } : { t: 'nix' }; }); return r.t === 'ding' && this.P[j].items[r.n] ? this.nutze(j, this.dingWeg(j, r.n)) : null; })); for (const f of F) if (f && !this.P[i].neu) await f(); }
  async _wahlNach(i) {
    if (!inReichweite(this, i).length) return { t: 'nix' }; const w = this.wagen[i], P = this.P[i], tipp = new Label('', { size: 0.085, top: true, font: TITLE }), t0 = W.t; this.vorn(tipp, 0, 1.72, -1.7); const off = this.scope.onStop(() => tipp.free()); let v = null, weiter = new Board(0.46, 0.15, b => b.button('w', 'Weiter', 0.02, 0.02, 0.42, 0.11, { size: 0.07 })); weiter.onPress = () => { v = { t: 'nix' }; }; this.vorn(weiter, 0, 1.42, -1.25); const off2 = this.scope.onStop(() => weiter.free());
    await this.scope.until(() => { const rest = Math.ceil(9 - (W.t - t0)); let text = `Gegner in Reichweite! Greif eine Waffe\noder drück Weiter (${rest})`; for (const h of rig.hands) { if (!h.active || h.item || h.gadget) continue; w.stufen[w.platz(i)].forEach((m, k) => { if (!this._nah(h, m.getWorldPosition(v3()), 0.11)) return; const D = DINGE[P.items[k]]; text = `${D.name}\n${D.text}`; if (h.anyDown && zielt(P.items[k])) { h.buzz(0.6, 40); v = { t: 'ding', n: k }; } }); } tipp.set(text); return v || rest <= 0; }); this.scope.offs.delete(off); this.scope.offs.delete(off2); tipp.free(); weiter.free(); return v ?? { t: 'nix' };
  }
  _nah(h, p, r) { if (rig.xr) return Math.min(h.palm.distanceTo(p), h.tip.distanceTo(p)) < r; if (h !== rig.R) return false; ray.setFromCamera(V2.set(rig.mouse.x, rig.mouse.y), rig.cam); return ray.ray.distanceToPoint(p) < r * 0.55; }
  /** Mein Zug: Würfel oder Gegenstand greifen */
  async _wahl(i, ohne) {
    const w = this.wagen[i], P = this.P[i], n = this.wuerfel(i), x0 = w.seite(i), g = handvoll(Math.max(1, n)), alt = v3(), nahe = inReichweite(this, i).length > 0; let klapper = 0; w.add(g); g.position.set(x0, 1.13, -0.34); if (!n) g.visible = false;
    const hat = !ohne && P.items.some(id => !DINGE[id].passiv), basis = (!n ? 'Dein Würfel klebt fest. Greif trotzdem hin' : rig.xr ? `Greif ${n > 1 ? 'die' : 'den'} Würfel, schüttle und wirf` : 'Würfel anklicken, halten, loslassen') + (hat ? '\noder nimm links einen Gegenstand' : ''), tipp = new Label(basis, { size: 0.085, top: true, font: TITLE }); this.vorn(tipp, 0, 1.72, -1.7); let v = null, hand = null; const off = this.scope.onStop(() => { g.removeFromParent(); tipp.free(); if (hand) { hand.pose = null; hand.busy = false; hand.haelt = false; } });
    const nah = (h, p, r) => { if (rig.xr) return Math.min(h.palm.distanceTo(p), h.tip.distanceTo(p)) < r; if (h !== rig.R) return false; ray.setFromCamera(V2.set(rig.mouse.x, rig.mouse.y), rig.cam); return ray.ray.distanceToPoint(p) < r * 0.55; };
    await this.scope.until(() => {
      let text = basis; if (hand) { const p = hand.palm.add(v3(0, 0.025, -0.02).applyQuaternion(hand.quat)); g.position.copy(w.worldToLocal(p.clone())); g.rotation.set(0.1 * hand.vel.z, 0.6 + 0.1 * hand.vel.x, 0.08 * hand.vel.y); if ((klapper -= W.dt) <= 0 && hand.vel.length() > 0.9 && hand.vel.dot(alt) < 0) { klapper = 0.09; play('wuerfel', { at: p, vol: 0.22, rate: rand(1.2, 1.6) }); hand.buzz(0.25, 18); } if (hand.vel.length() > 0.5) alt.copy(hand.vel); if (!hand.any || !hand.active) { const f = v3(0, 0, -1).applyQuaternion(w.quaternion), q = hand.vel.clone().multiplyScalar(1.7); if (!rig.xr || q.length() < 1.2) q.copy(f).multiplyScalar(5.2).add(v3(rand(-0.9, 0.9), 2.6, 0)); else q.setLength(clamp(q.length(), 3.2, 12)); v = { t: 'wurf', p: p.toArray().map(x => +x.toFixed(2)), v: q.toArray().map(x => +x.toFixed(2)) }; } return v; }
      for (const h of rig.hands) { if (!h.active || h.item || h.gadget) continue; if (nah(h, g.getWorldPosition(v3()), 0.17)) { if (h.anyDown) { hand = h; h.pose = 'griff'; h.busy = h.haelt = true; h.buzz(0.6, 40); net.send('wgriff', { i, s: h.side, n }); play('wuerfel', { at: h.pos, vol: 0.4 }); } continue; } if (ohne) continue; w.stufen[w.platz(i)].forEach((m, k) => { if (!nah(h, m.getWorldPosition(v3()), 0.11)) return; const D = DINGE[P.items[k]]; const kann = !D.passiv && (!zielt(P.items[k]) || nahe); text = `${D.name}\n${D.passiv ? 'Wirkt von selbst: ' : ''}${D.text}${kann || D.passiv ? '' : `\nKein Gegner in ${WEIT} m Umkreis`}`; if (h.anyDown && !kann) play('falsch', { vol: 0.4 }); if (h.anyDown && kann) { h.buzz(0.6, 40); v = { t: 'ding', n: k }; } }); } tipp.set(text); return v;
    }, net.active ? 60 : Infinity); this.scope.offs.delete(off); g.removeFromParent(); tipp.free(); if (hand) { hand.pose = null; hand.busy = hand.haelt = false; } return v ?? this._auto(i);
  }
  _auto(i) { const w = this.wagen[i], x = w.seite(i); return { t: 'wurf', p: w.localToWorld(v3(x + 0.25, 1.35, -0.4)).toArray(), v: v3(rand(-1.4, 1.4) + x, rand(2, 3.4), rand(-7, -4.6)).applyQuaternion(w.quaternion).toArray() }; }
  /** Bot: Würfel nehmen, schütteln, ausholen, loslassen */
  async _botwurf(i) {
    const w = this.wagen[i], b = leute.body[i], S = w.sitze[w.platz(i)].position, x = w.seite(i), lok = (a, y, z) => v3(a + x, y, z).sub(S), n = this.wuerfel(i); if (n) net.send('wgriff', { i, s: 'R', n }); let t = 0; const vor = v3(0, 0.25, -1).normalize();
    await this.scope.until(() => { t += W.dt; const h = t < 0.85 ? lok(0.26, 1.42 + 0.05 * Math.sin(t * 34), -0.36 + 0.02 * Math.sin(t * 27)) : t < 1.12 ? lok(0.32, 1.62, -0.02) : lok(0.16, 1.55, -0.72); b.R = { p: h, d: vor, pose: 'griff' }; return t > 1.24; }); this.scope.wait(0.35).then(() => { b.R = null; }, () => {}); return this._auto(i);
  }
  /** Was würde ein Bot nehmen? Nummer oder −1 */
  _botding(i, nurZiel = false) { const P = this.P[i], nah = inReichweite(this, i), frei = nah.some(x => x.frei), k = P.items.map((id, n) => [id, n]).filter(([id]) => { const D = DINGE[id]; if (D.passiv) return false; if (zielt(id)) return (frei || (D.lenkt && nah.length)) && !(D.feuer && nah[0].d > 13) && !(D.wurf && nah[0].d > 26); return !nurZiel && (id !== 'flachmann' || P.hp < this.hpMax - 35); }); return k.length ? k[Math.floor(rand(0, k.length))][1] : -1; }
  async _botwahl(i, ohne) { await this.scope.wait(rand(0.5, 1)); if (!ohne) { const n = this._botding(i); if (n >= 0 && Math.random() < 0.7) return { t: 'ding', n }; } return this._botwurf(i); }

  // --- Fahren ---
  async fahre(i, n) {
    const p = this.P[i], w = this.wagen[i], B = this.bahn; w.zahl.set(String(n)); while (n > 0 && !p.neu) {
      const next = B.weiter(p.feld, true); let k = 0; if (next.length > 1) { w.steh(); const offen = next.filter(x => !x.zu); k = offen.length > 1 || offen.length < next.length ? await this.entscheid(i, (j, zu) => this._abzweig(i, next, zu, n), () => this._botweg(i, next)) : 0; k = clamp(k | 0, 0, next.length - 1); if (next[k].zu && offen.length) k = next.indexOf(offen[0]); }
      const z = next[k].feld, f = B.felder[z], halt = n === 1 || B.weiter(z, true).length > 1 || this._stopp(i, z, n); await w.fahr(this.scope, p.feld, z, halt); p.feld = z; p.km++; n--; w.zahl.set(n ? String(n) : ''); this.neu = true;
      const t = this.fallen.findIndex(x => x.feld === z && this.tv[x.von] !== this.tv[i]); if (t >= 0) { const [x] = this.fallen.splice(t, 1); w.steh(); play('hacken', { at: x.m.position }); x.m.removeFromParent(); n = 0; w.zahl.set(''); this.ruf('Schnapp!', `${this.verb(i, 'steckt', 'stecken')} in der Falle von ${nameOf(x.von)}`, 1.8); await this.leben(i, -25, x.von); if (p.neu) break; }
      if (await this.K.vorbei(this, i, f, n) === 'halt') { n = 0; w.zahl.set(''); } if (p.neu) break; if (p.feld !== z) { w.steh(); break; }
      if (z === B.sternfeld && p.coins >= this.sternpreis) await this.stern(i); if (f.art === 's' && this._kauft(i)) await this.laden(i);
    } w.steh();
  }
  _kauft(i) { return this.P[i].coins >= 6 * this.teuer && this.team(i).some(j => this.P[j].items.length < 3); }
  _stopp(i, z, n) { const f = this.bahn.felder[z]; return (z === this.bahn.sternfeld && this.P[i].coins >= this.sternpreis) || (f.art === 's' && this._kauft(i)) || this.fallen.some(x => x.feld === z && this.tv[x.von] !== this.tv[i]) || this.K.haelt(this, i, f, n); }
  /** Wegweiser an der Kreuzung */
  async _abzweig(i, next, zu, rest) {
    const w = this.wagen[i], B = this.bahn, S = []; let v = null; const win = next.map(x => { const o = B.ort(x.weg, 7), p = w.worldToLocal(o.pos.clone()); return Math.atan2(p.x, -(p.z - 0.2)); }), ord = win.map((a, k) => [a, k]).sort((a, b) => a[0] - b[0]); let alt = -9; for (const q of ord) { if (q[0] - alt < 0.5) q[0] = alt + 0.5; alt = q[0]; } const m = (ord[0][0] + ord.at(-1)[0]) / 2; for (const [a0, k] of ord) {
      const a = clamp(a0 - m, -0.9, 0.9) + clamp(m, -0.35, 0.35), x = next[k], weg = B.wege[x.weg], d = B.schritte(x.feld, B.sternfeld) + 1, b = new Board(0.86, 0.46, b => { b.text(weg.name, 0.43, 0.05, { size: 0.08, font: TITLE, align: 'center', fit: 0.76 }); b.text(x.zu ? x.zu : `${weg.felder.length} Felder, zum Stern ${d > 98 ? 'kein Weg' : d}`, 0.43, 0.155, { size: 0.036, align: 'center', fit: 0.78 }); this._vorschau(b, weg, 0.06, 0.215, 0.74, x.zu ? 0 : rest); b.button('g', x.zu ? 'Gesperrt' : 'Hier lang', 0.13, 0.31, 0.6, 0.11, { size: 0.07, off: !!x.zu }); }); b.position.set(Math.sin(a) * 1.95, 1.5, 0.2 - Math.cos(a) * 1.95); b.rotation.y = -a; b.mesh.material.depthTest = false; b.mesh.renderOrder = 45; b.vorrang = true; w.add(b); b.onPress = () => { if (!x.zu) v = k; }; S.push(b);
    } const off = this.scope.onStop(() => S.forEach(b => b.free())); await this.scope.until(() => v !== null || zu?.(), net.active ? 30 : Infinity); this.scope.offs.delete(off); S.forEach(b => b.free()); return v ?? next.findIndex(x => !x.zu);
  }
  _vorschau(b, weg, x, y, w, rest = 0) { const g = b.g, r = b.res, n = Math.min(14, weg.felder.length), s = Math.min(0.062, w / n); weg.felder.slice(0, 14).forEach((f, k) => { const F = this.bahn.felder[f], X = (0.43 + (k - (n - 1) / 2) * s) * r, Y = (y + 0.03) * r, eigen = this.K.arten[F.art], hell = eigen ? eigen.hell : 'bgksmw'.includes(F.art); g.beginPath(); g.arc(X, Y, s * 0.43 * r, 0, 7); g.fillStyle = hell ? '#f0f0f0' : '#111'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#ddd'; g.stroke(); if (k === rest - 1) { g.lineWidth = 5; g.strokeStyle = '#fff'; g.beginPath(); g.arc(X, Y, s * 0.62 * r, 0, 7); g.stroke(); } if (f === this.bahn.sternfeld) stern5(g, X, Y, s * 0.42 * r, '#111', '#111', 1); else { g.fillStyle = hell ? '#111' : '#eee'; g.font = `${s * 0.62 * r}px Titel`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText({ b: '+', r: '−', e: '!', g: 'G', p: 'P', k: 'K', d: 'D', s: 'L', m: 'S', t: 'T', w: 'R' }[F.art] ?? eigen?.name[0] ?? '?', X, Y + s * 0.03 * r); } }); }
  async _botweg(i, next) { await this.scope.wait(0.35); const o = next.map((x, k) => [x, k]).filter(([x]) => !x.zu); if (!o.length) return 0; const d = o.map(([x]) => this.bahn.schritte(x.feld, this.bahn.sternfeld)); return o[this.P[i].coins >= this.sternpreis - 6 && Math.random() < 0.85 ? d.indexOf(Math.min(...d)) : Math.floor(rand(0, o.length))][1]; }
  async stern(i) {
    const pr = this.sternpreis, ja = await this.wahl(i, 'Ein Stern!', `Er kostet ${pr} Münzen, ihr habt ${this.P[i].coins}.`.replace('ihr habt', this.imTeam ? 'ihr habt' : 'du hast'), [['Kaufen'], ['Weiterfahren']], 0, { def: 0 }) === 0; if (!ja) return; this.geld(i, -pr); this.P[i].stars++; const p = this.bahn.stern.position.clone(), w = this.wagen[i]; play('stern'); play('fanfare', { vol: 0.7 }); this.bahn.stern.visible = false; fx.sparks(p, 30, 0.12, 1, 5); fx.fly('stern', p, w.mitte(1.4), 1, 1.2, 1.4, 1.5); await this.ansage('Stern!', `${this.verb(i, 'hat', 'haben')} jetzt ${this.P[i].stars}`, 2.2);
    this.sternNeu(); this.bahn.stern.visible = true; const d = this.bahn.schritte(this.P[i].feld, this.bahn.sternfeld); await this.ansage('Der Stern ist umgezogen', d > 98 ? 'Er leuchtet woanders' : `Er leuchtet ${d} Felder weiter`, 1.6);
  }
  /** Stern an einen anderen freien Ort setzen */
  sternNeu() { const B = this.bahn, L = B.sternplatz.filter(f => f !== B.sternfeld), frei = L.filter(f => this.S.every(q => q.feld !== f)); this.sternAuf(this.rng.pick(frei.length ? frei : L)); }
  get teuer() { return this.lage?.id === 'inflation' ? 2 : 1; }
  /** Laden: im Team kauft jeder für sich aus der gemeinsamen Kasse, nacheinander in fester Folge */
  async laden(i, titel = 'Laden') { for (const j of this.team(i)) { const P = this.P[j]; if (P.items.length >= 3 || P.coins < 6 * this.teuer) continue; const w = this.tuete.auslage(), preis = id => DINGE[id].preis * this.teuer, k = await net.ask(this.scope, j, () => this.frage(titel, `${this.imTeam ? 'Ihr habt' : 'Du hast'} ${P.coins} Münzen, ${this.imTeam ? 'bei dir ist' : 'und'} Platz für ${3 - P.items.length}.`, [...w.map(id => [`${DINGE[id].name}  ${preis(id)}`, DINGE[id].text, preis(id) > P.coins]), ['Nichts kaufen']]), async () => { await this.scope.wait(0.5); const q = w.findIndex(id => preis(id) <= P.coins - (P.coins > 14 ? 6 : 0)); return q < 0 || Math.random() < 0.25 ? 4 : q; }); if (k < 4 && preis(w[k]) <= P.coins) { this.geld(j, -preis(w[k]), true); this.ding(j, w[k]); await this.ansage(DINGE[w[k]].name, `gekauft von ${nameOf(j)}`, 1.3); } } }

  // --- Feld auslösen ---
  async landen(i) {
    const p = this.P[i], f = this.bahn.felder[p.feld], x = this.endspurt ? 2 : 1, S = this.scope; if (await this.K.landen(this, i, f)) return;
    if (f.art === 'b') { this.geld(i, 3 * x * (this.lage?.id === 'gold' ? 2 : 1)); await S.wait(0.8); } else if (f.art === 'r') { this.geld(i, -3 * x, true); await S.wait(0.4); await this.leben(i, -5 * x); }
    else if (f.art === 'e') await E.ereignis(this, i, f); else if (f.art === 'g' || f.art === 'p') await E.karte(this, i, f.art === 'g'); else if (f.art === 'k') { play('trommel', { vol: 0.6 }); await this.dinge(i, () => this.tuete.ding()); }
    else if (f.art === 'd') await E.duell(this, i); else if (f.art === 'm') { const n = this.sau; this.sau = 5; play('jubel', { vol: 0.7 }); this.geld(i, n); await this.ansage('Sparschwein geschlachtet', `${n} Münzen für ${this.name(i)}`, 2); } else if (f.art === 't') await E.tunnel(this, i); else if (f.art === 'w') await E.rad(this, i, f); else if (f.art === 's') await S.wait(0.3);
  }
  /** Wagen von i auf ein anderes Feld versetzen */
  async sprung(i, feld) { const p = this.P[i], w = this.wagen[i], ich = this.mein(i) && !this.riese; fx.puff(w.mitte(), 14, 0.6); play('wurf', { rate: 0.6 }); if (ich) await rig.iris(this.scope, false, 0.3); p.feld = feld; w.stell(feld); for (const j of this.team(i)) leute.f[j].snap = true; this.neu = true; fx.puff(w.mitte(), 14, 0.6); if (ich) await rig.iris(this.scope, true, 0.3); else await this.scope.wait(0.4); }

  // --- Gegenstände ---
  /** i benutzt ein Ding. Ergebnis: null oder die Folgen als Funktion, die noch laufen muss */
  async nutze(i, id) {
    const D = DINGE[id]; this.E[i].dran = 1; if (!D.n) { await this._selbst(i, id); return null; } this.ruf(D.name, i === this.me ? (D.marke ? D.text : D.wurf ? 'Hol aus und wirf auf einen Gegner' : 'Ziel genau, der rechte Stick dreht dich') : `${nameOf(i)} zielt`, 1.6); const r = await einsatz(this, i, id); await this.scope.wait(0.5); return () => this._folgen(i, id, r);
  }
  async _selbst(i, id) { const D = DINGE[id]; if (id === 'wuerfel') { await dazuwerfen(this, i); this.P[i].extra = 1; } else if (id === 'flachmann') { await trinken(this, i); await this.leben(i, 40); } else await this.ansage(D.name, D.text, 1.5); }
  /** Was die Treffer bewirken. Läuft überall gleich */
  async _folgen(i, id, r, o = {}) {
    const D = DINGE[id], wild = this.lage?.id === 'western' ? 1.5 : 1, S = this.scope; if (D.wirkt === 'falle') { const p = r.ort && v3(...r.ort), f = p && this.bahn.felder.map(f => [f.pos.distanceTo(p), f.i]).sort((a, b) => a[0] - b[0])[0]; if (f && f[0] < 7 && !this.fallen.some(x => x.feld === f[1])) { this.falle(f[1], i); play('metall', { at: this.bahn.felder[f[1]].pos }); await this.ansage('Falle gestellt', `von ${nameOf(i)}`, 1.1); } else await this.ansage('Ins Leere', 'Die Falle ist weg', 1.1); return; }
    if (D.wirkt === 'amboss') { if (r.ort) await this._amboss(i, v3(...r.ort), D.dmg * wild); return; }
    const J = new Map(); for (const [j, k, kopf] of r.T) { const t = this.tv[j], e = J.get(t) ?? J.set(t, { j, k: 0, kopf: 0, m: 0 }).get(t); e.k += k; e.kopf += kopf; if (k > e.m) { e.m = k; e.j = j; } } if (!J.size) { play('ohh', { vol: 0.6 }); await this.ansage('Daneben', nameOf(i) + ' trifft niemanden', 1.3); return; }
    for (const e of J.values()) {
      let von = i, an = e.j; const M = this.team(an), sp = M.find(j => this.P[j].items.includes('spiegel')); if (sp !== undefined) { this.dingWeg(sp, this.P[sp].items.indexOf('spiegel')); play('quietsch'); this.ruf('Zurückgespiegelt', `${nameOf(sp)} hält den Handspiegel hoch`, 1.6); await spiegeln(this, sp, i, id, D); [von, an] = [sp, i]; }
      const n = Math.round(e.k * (o.dmg ?? D.dmg) * wild); if (D.feuer || D.lappen) this._brand(an, 2.2);
      if (n > 0) { if (e.kopf && von === i) this.ruf(e.kopf > 1 ? `${e.kopf} Kopftreffer!` : 'Kopftreffer!', '', 1); await this.leben(an, -n, von); }
      if (D.beute) { const g = -this.geld(an, -D.beute * Math.max(1, Math.round(e.k))); this.geld(von, g); await S.wait(0.6); } if (D.saugt && n > 0) await this.leben(von, Math.round(n * D.saugt));
      if (D.wirkt === 'leim') { this.P[an].leim = 1; this.wort(an, 'Festgeklebt'); play('platsch', { at: this.wagen[an].mitte() }); await S.wait(0.8); } else if (D.wirkt === 'magnet') { const g = -this.geld(an, -2 * Math.round(e.k)); this.geld(von, g); await S.wait(0.7); }
      else if (D.wirkt === 'klau') { if (this.P[an].items.length) { const x = this.dingWeg(an, this.rng.int(0, this.P[an].items.length - 1)); this.ding(von, x); await this.ansage('Geklaut', `${DINGE[x].name} von ${nameOf(an)}`, 1.7); } else { const g = -this.geld(an, -5); this.geld(von, g); await this.ansage('Leere Taschen', `Dann eben ${g} Münzen`, 1.6); } } if (this.P[i].neu) break;
    }
  }
  /** Waffe aus einem Ereignis heraus benutzen lassen. o.dmg: anderer Schaden */
  async waffe(i, id, o = {}) { this.ruf(DINGE[id].name, i === this.me ? DINGE[id].text : `${nameOf(i)} zielt`, 1.6); const r = await einsatz(this, i, id, o); await this.scope.wait(0.5); await this._folgen(i, id, r, o); return r; }
  /** Der Amboss kommt senkrecht von oben: erst sein Schatten, dann er selbst. Trifft jeden Wagen, der dort steht */
  async _amboss(i, o, n) {
    const m = make('amboss'), s = new THREE.Mesh(new THREE.CircleGeometry(1.5, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.6, depthWrite: false })); o.y = this.bahn.flaeche(o.x, o.z, o.y + 0.6); m.scale.setScalar(2.2); s.position.copy(o).y += 0.12; W.scene.add(m, s); m.visible = false; const weg = this.scope.onStop(() => { m.removeFromParent(); s.removeFromParent(); }); play('pfiff_runter', { at: o, ref: 7 });
    await this.scope.tween(0.9, k => s.scale.setScalar(0.15 + 0.85 * k)); m.visible = true; const T = this.autos.map((w, t) => [t, w.worldToLocal(o.clone())]).filter(([t, p]) => t !== this.tv[i] && Math.abs(p.x) < 1.75 && Math.abs(p.z) < 2.6), y = T.length ? 1.6 : 0; await this.scope.tween(0.55, k => { m.position.copy(o).y += y + 34 * (1 - k); m.rotation.set(0.25 * (1 - k), 0.7, 0.35 * (1 - k)); }, t => t * t); o.y += y; play('kawumm', { at: o, ref: 6 }); play('metall', { at: o, ref: 6 }); fx.puff(o, 18, 0.5, 0.6); fx.sparks(o, 20, 0.06, 1, 6); s.removeFromParent();
    if (!T.length) await this.ansage('Daneben', 'Nur ein Loch in der Straße', 1.3); const L = T.map(([t]) => this.leben(this.gruppen[t], -Math.round(n), i)); if (y) await this.scope.tween(0.7, k => { m.position.copy(o).add(v3(1.9 * k, 2.6 * k * (1 - k) - 1.4 * k * k, 0)); m.rotation.z = -1.9 * k; }, t => t); for (const l of L) await l; await this.scope.wait(0.4); fx.puff(m.position, 8, 0.4); this.scope.offs.delete(weg); weg();
  }
  /** Wagen brennt s Sekunden */
  _brand(j, s) { const e = W.t + s; let n = 0; const off = this.scope.tick(dt => { if (W.t > e) { off(); return; } n -= dt; if (n > 0) return; n = 0.03; fx.flamme(this.wagen[j].localToWorld(v3(rand(-0.6, 0.6), rand(0.7, 1.2), rand(-1.4, 0.6))), v3(0, rand(1.2, 2.4), 0), rand(0.18, 0.4), 0.6); }); play('feuer', { at: this.wagen[j].mitte(), ref: 5 }); }

  // --- Minispiel nach jeder Runde ---
  async minispiel() {
    this.muss = true; await this.riesig(false); const art = this.art, S = this.topf.spiel(art), seed = this.rng.int(1, 1e9), x = this.lage?.id === 'doppelt' ? 2 : 1; this.ruf('Minispiel', S.titel, 1.8); play('trommel', { vol: 0.7 }); await this.scope.wait(1.7); await rig.iris(this.scope, false, 0.4); this.bahn.root.visible = false;
    this.jetzt = S.titel; const r = await runSpiel(this.scope, S, { players: this.alle, teams: art.teams, seed, mal: x, chaos: this.chaos }); this.jetzt = null; this.einsteigen(); this.muss = false; await rig.iris(this.scope, true, 0.5); this.letztes_ = r;
    for (const [t, M] of this.T.entries()) { const n = Math.max(...M.map(i => lohnVon(r, i, x))) + M.filter(i => r.high[i]).length * RAUSCHLOHN; if (n) this.geld(this.gruppen[t], n); if (M.some(i => r.rank[i] === 0)) this.S[t].siege++; } await this.scope.wait(0.6);
    // Berauscht gespielt und nicht verloren: ein Geschenk obendrauf
    const letzter = Math.max(...Object.values(r.rank)); for (const i of this.alle) if (r.high[i]) { const id = r.rank[i] < letzter ? this.tuete.waffe() : this.tuete.ding(); this.ding(i, id); if (i === this.me) this.ruf('Rauschprämie', `Dazu: ${DINGE[id].name}`, 2); } if (r.high.some(Boolean)) await this.scope.wait(2);
    const z = r.order?.at(-1), id = this.tuete.waffe(); if (z !== undefined && r.form !== 'drei' && letzter > 0) { const L = this.team(z); if (L.map(j => this.ding(j, id)).some(Boolean)) await this.ansage('Trostpreis', `${this.verb(z, 'war Letzter und bekommt', 'waren Letzte und bekommen')}: ${DINGE[id].name}`, 2); } await this.scope.wait(1);
  }
}
function body3() { const m = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.34, 3), new THREE.MeshBasicMaterial({ color: 0xf2f2f2 })); m.rotation.x = Math.PI; m.userData.noShadow = true; return m; }
