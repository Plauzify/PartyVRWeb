// Mehrspieler ohne eigenen Server: Der Gastgeber ist der Mittelpunkt, alle Nachrichten laufen in fester Reihenfolge über ihn.
// Die Vermittlung macht der freie PeerJS-Dienst, danach sprechen die Brillen direkt miteinander.
// Jedes Gerät rechnet dieselbe Partie mit demselben Startwert. Übertragen werden Entscheidungen, Haltungen und Punkte.
import { W, wrap } from '../kern/welt.js';
import { O } from '../kern/optionen.js';
import { POSE_LIST } from '../kern/hand.js';
import { voice } from './stimme.js';

const PRE = 'gummibande-web-v1-', ABC = 'ABDEFGHKLMNPRSTUWXYZ';
export const MAX = 8; // Obergrenze im Teammodus, sonst sitzen vier am Tisch
const FASSUNG = 5; // Beide Seiten müssen dieselbe Fassung des Spiels geladen haben
const PN = 31; // Zahlen je Haltung
const STILL = 14000; // so viele Millisekunden ohne Lebenszeichen, dann gilt jemand als weg
const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }] };

class Net {
  constructor() { this.peer = null; this.code = null; this.isHost = true; this.active = false; this.slots = []; this.links = new Map(); this.subs = new Map(); this.rules = { map: 0, rounds: 10, coins: 10, items: true, skill: 1, bots: 3, games: 'alle', teams: 0, chaos: false }; this.offset = 0; this.zaehler = new Map(); this.answers = new Map(); this.barriers = new Map(); this.claims = new Map(); this.poses = new Map(); this.me = 'ich'; this.gehoert = 0; setInterval(() => this._puls(), 2000); addEventListener('pagehide', () => this.peer?.destroy()); this.onChange = null; this.onLost = null; this.playing = false; }
  // --- Plätze ---
  _slot(owner, name, who) { return { owner, name, who, bot: owner === 'bot', team: -1 }; }
  /** So viele Plätze gibt es bei den eingestellten Regeln */
  get platz() { return this.rules.teams ? this.rules.teams * 2 : 4; }
  local() { this.close(); this.isHost = true; this.active = false; this.me = 'ich'; this.slots = [this._slot('ich', O.name || 'Du', O.who)]; this._bots(); this._changed(); }
  _bots() { // freie Plätze nach Wunsch mit Bots füllen
    this.slots = this.slots.filter(s => !s.bot); const frei = this.platz - this.slots.length, n = this.rules.teams ? frei : Math.min(frei, this.rules.bots); for (let i = 0; i < n; i++) { const used = new Set(this.slots.map(s => s.who)), who = [...Array(8).keys()].map(k => (k * 3 + 1) % 8).find(k => !used.has(k)); this.slots.push(this._slot('bot', '', who)); }
    this._teams();
  }
  /** Jeder bekommt ein Team mit höchstens zwei Leuten. Menschen behalten ihres, solange Platz ist. */
  _teams() { const T = this.rules.teams, n = Array(T).fill(0); for (const s of this.slots) { if (!T) { s.team = -1; continue; } if (!(s.team >= 0 && s.team < T && n[s.team] < 2)) s.team = -1; else n[s.team]++; } if (T) for (const s of this.slots) if (s.team < 0) { s.team = n.indexOf(Math.min(...n)); n[s.team]++; } }
  /** Teams als Listen von Plätzen. Ohne Teammodus steht jeder für sich. */
  teams() { return this.rules.teams ? Array.from({ length: this.rules.teams }, (_, t) => this.slots.map((s, i) => s.team === t ? i : -1).filter(i => i >= 0)) : this.slots.map((_, i) => [i]); }
  partner(i) { return this.rules.teams ? this.slots.findIndex((s, j) => j !== i && s.team === this.slots[i].team) : -1; }
  /** In Team t wechseln. Ist es voll, tauscht man mit einem Bot darin, sonst mit dem ersten Mitglied. */
  setTeam(t) { if (this.isHost) this._wechsel(this.slots.find(s => s.owner === this.me), t); else this._up({ k: 'team', t }); }
  _wechsel(s, t) { if (!s || !(t >= 0 && t < this.rules.teams) || s.team === t) return; const da = this.slots.filter(x => x.team === t); if (da.length > 1) { const x = da.find(x => x.bot); if (!x) return; x.team = s.team; } s.team = t; this._teams(); this._lobby(); }
  setRules(r) { if (!this.isHost) return; if (this.humans().length > (r.teams ?? this.rules.teams ? (r.teams ?? this.rules.teams) * 2 : 4)) return; Object.assign(this.rules, r); if (!this.playing) this._bots(); this._lobby(); }
  setMe(name, who) { O.name = name; O.who = who; const s = this.slots.find(s => s.owner === this.me); if (this.isHost) { if (s) this._assign(s, name, who); this._lobby(); } else this._up({ k: 'ich', name, who }); }
  _assign(s, name, who) { s.name = String(name).slice(0, 14); const o = this.slots.find(x => x !== s && x.who === who); if (o?.bot) o.who = s.who; else if (o) return; s.who = who; }
  mySlot() { return this.slots.findIndex(s => s.owner === this.me); }
  mine(i) { return this.slots[i]?.owner === this.me; }
  /** Rechne ich diesen Platz? Bots rechnet der Gastgeber. */
  runs(i) { return this.mine(i) || this.isBot(i); }
  /** Steuert dieses Gerät den Platz als Bot? */
  isBot(i) { const s = this.slots[i]; return !!s && ((this.isHost && s.bot) || (!!this.auto && this.mine(i))); }
  humans() { return this.slots.filter(s => !s.bot); }
  _changed() { this.onChange?.(); }
  _lobby() { this._changed(); this._down({ k: 'lobby', slots: this.slots, rules: this.rules }); }

  // --- Verbinden ---
  /** Alle zwei Sekunden ein Lebenszeichen. Wer zu lange schweigt (Brille aus, Browser zu, WLAN weg), wird ausgetragen. */
  _puls() {
    if (!this.active) return; const t = Date.now(); if (t - this.schlief > 6000) { for (const l of this.links.values()) l.last = t; this.gehoert = t; } this.schlief = t; // dieses Gerät war selbst eingefroren
    if (this.isHost) { this._down({ k: 'puls' }); for (const [id, l] of [...this.links]) if (t - l.last > STILL) { this.links.delete(id); try { l.c.close(); } catch { /* schon zu */ } this._left(id); } } else { this._up({ k: 'puls' }); if (t - this.gehoert > STILL) this._lost(); }
  }
  _open(id) { return new Promise((res, rej) => { const q = new URLSearchParams(location.search).get('vermittlung'), o = { config: ICE, debug: 0 }; if (q) { const u = new URL(q); Object.assign(o, { host: u.hostname, port: +u.port || 443, path: u.pathname, secure: u.protocol === 'https:' }); } const p = new Peer(id, o), t = setTimeout(() => { p.destroy(); rej(Error('Der Vermittlungsdienst antwortet nicht.')); }, 12000); p.on('open', () => { clearTimeout(t); res(p); }); p.on('error', e => { clearTimeout(t); if (!p.open) rej(e); else if (e.type === 'peer-unavailable') this._noRoom?.(); else console.warn('Netz:', e.type); }); p.on('disconnected', () => { if (!p.destroyed) setTimeout(() => { try { p.reconnect(); } catch { /* weiter ohne Vermittlung */ } }, 2000); }); }); }
  async host() {
    this.close(); for (let n = 0; n < 5; n++) { const code = Array.from(crypto.getRandomValues(new Uint8Array(5)), b => ABC[b % ABC.length]).join(''); try { this.peer = await this._open(PRE + code); this.code = code; break; } catch (e) { if (e.type !== 'unavailable-id' || n === 4) throw e; } }
    this.isHost = true; this.active = true; this.me = this.peer.id; this.schlief = Date.now(); this.slots = [this._slot(this.me, O.name || 'Gastgeber', O.who)]; this._bots(); this.offset = 0;
    this.peer.on('connection', c => this._guest(c)); voice.attach(this.peer, this); this._changed(); return this.code;
  }
  _guest(c) {
    c.on('data', d => { if (d instanceof ArrayBuffer || ArrayBuffer.isView(d)) { const L = this.links.get(c.peer); if (L) L.last = Date.now(); return this._poseIn(c.peer, d); } if (typeof d !== 'object' || !d) return; const L = this.links.get(c.peer);
      if (d.k === 'hallo') { if (this.playing) { c.send({ k: 'voll', why: 'Dort läuft schon eine Partie.' }); return setTimeout(() => c.close(), 500); } if (d.v !== FASSUNG) { c.send({ k: 'voll', why: 'Ihr habt verschiedene Fassungen. Beide müssen die Seite neu laden.' }); return setTimeout(() => c.close(), 500); } if (this.humans().length >= this.platz) { c.send({ k: 'voll', why: 'Der Raum ist voll.' }); return setTimeout(() => c.close(), 500); } this.links.set(c.peer, { c, last: Date.now() }); const s = this._slot(c.peer, String(d.name || 'Gast').slice(0, 14), 0), used = new Set(this.humans().map(x => x.who)); s.who = Number.isInteger(d.who) && d.who >= 0 && d.who < 8 && !used.has(d.who) ? d.who : [...Array(8).keys()].find(k => !used.has(k)); this.slots = [...this.humans(), s]; this._bots(); c.send({ k: 'willkommen', peers: [this.me, ...this.links.keys()].filter(p => p !== c.peer) }); this._lobby(); return; }
      if (!L) return; L.last = Date.now(); if (d.k === 'ich') { const s = this.slots.find(s => s.owner === c.peer); if (s && !this.playing) { this._assign(s, d.name, d.who | 0); this._lobby(); } } else if (d.k === 'team') { if (!this.playing) this._wechsel(this.slots.find(s => s.owner === c.peer), d.t | 0); } else if (d.k === 'zeit') c.send({ k: 'zeit', a: d.a, t: performance.now() }); else if (d.k === 'm') this._relay({ ...d, from: this.slots.findIndex(s => s.owner === c.peer) }); });
    const gone = () => { if (this.links.delete(c.peer)) this._left(c.peer); }; c.on('close', gone); c.on('error', gone); c.on('iceStateChanged', s => { if (s === 'failed' || s === 'closed') gone(); });
  }
  _left(id) { voice.drop(id); const i = this.slots.findIndex(s => s.owner === id); if (i < 0) return; if (this.playing) { const s = this.slots[i]; this._relay({ k: 'm', t: '_bot', d: i, from: this.mySlot() }); s.bot = true; s.owner = 'bot'; } else { this.slots.splice(i, 1); this._bots(); } this._lobby(); }
  async join(code) {
    this.close(); code = String(code).toUpperCase().replace(/[^A-Z]/g, ''); const p = this.peer = await this._open(undefined); this.me = p.id; this.isHost = false; this.code = code;
    await new Promise((res, rej) => { const t = setTimeout(() => rej(Error('Keine Verbindung zum Raum. Stimmt der Code?')), 14000), fail = m => { clearTimeout(t); this.close(); rej(Error(m)); }; this._noRoom = () => fail(`Raum ${code} gibt es nicht.`); const c = p.connect(PRE + code, { reliable: true, serialization: 'binary' }); this.up = c;
      c.on('open', () => c.send({ k: 'hallo', v: FASSUNG, name: O.name, who: O.who })); c.on('close', () => { if (this.up === c && this.active) this._lost(); }); c.on('iceStateChanged', s => { if (s === 'failed' && this.active) this._lost(); });
      c.on('data', d => { this.gehoert = Date.now(); if (d instanceof ArrayBuffer || ArrayBuffer.isView(d)) return this._poseIn(null, d); if (d.k === 'voll') return fail(d.why); if (d.k === 'willkommen') { clearTimeout(t); this.active = true; this.gehoert = this.schlief = Date.now(); voice.attach(p, this); for (const q of d.peers) voice.call(q); this._sync(); res(); } else if (d.k === 'lobby') { this.slots = d.slots; this.rules = d.rules; this._changed(); } else if (d.k === 'zeit') { const now = performance.now(), rtt = now - d.a; (this.rtts ??= []).push([rtt, d.t + rtt / 2 - now]); this.rtts.sort((x, y) => x[0] - y[0]); this.rtts.length = Math.min(8, this.rtts.length); this.offset = this.rtts[0][1]; } else if (d.k === 'm') this._deliver(d); }); });
  }
  _sync() { let n = 0; const f = () => { if (!this.active || this.isHost) return; this.up.send({ k: 'zeit', a: performance.now() }); setTimeout(f, ++n < 6 ? 180 : 8000); }; f(); }
  _lost() { const p = this.playing; this.close(); this.local(); this.onLost?.('Die Verbindung zum Gastgeber ist weg.', p); }
  close() { voice.stop(); this.active = false; this._noRoom = null; const p = this.peer; this.peer = null; this.up = null; this.links.clear(); this.code = null; this.playing = false; this.offset = 0; this.rtts = null; if (p) p.destroy(); this.reset(); }
  leave() { this.close(); this.local(); }

  // --- Nachrichten: send() geht an alle, auch an mich, überall in derselben Reihenfolge ---
  _down(d, except = null) { for (const [id, l] of this.links) if (id !== except && l.c.open) l.c.send(d); }
  _up(d) { if (this.up?.open) this.up.send(d); }
  _relay(d) { this._down(d); this._deliver(d); }
  send(type, data = null) { const d = { k: 'm', t: type, d: data, from: this.mySlot() }; if (!this.active) queueMicrotask(() => this._deliver(d)); else if (this.isHost) this._relay(d); else this._up(d); }
  on(type, fn) { if (!this.subs.has(type)) this.subs.set(type, new Set()); this.subs.get(type).add(fn); return () => this.subs.get(type)?.delete(fn); }
  _deliver(d) {
    if (d.t === '_frage') { if (!this.answers.has(d.d.s)) this.answers.set(d.d.s, d.d.v); return; }
    if (d.t === '_tor') { const b = this.barriers.get(d.d) ?? new Set(); b.add(d.from); this.barriers.set(d.d, b); return; }
    if (d.t === '_nimm') { if (!this.claims.has(d.d.key)) this.claims.set(d.d.key, d.d.slot ?? d.from); }
    if (d.t === '_bot') { const s = this.slots[d.d]; if (s) { s.bot = true; s.owner = 'bot'; } }
    for (const f of [...(this.subs.get(d.t) ?? [])]) { try { f(d.d, d.from); } catch (e) { console.error(e); } }
  }
  /** Gemeinsame Uhr in Sekunden */
  now() { return this.active ? (performance.now() + this.offset) / 1000 : W.t; }

  // --- Abläufe ---
  reset() { this.zaehler = new Map(); this.answers.clear(); this.barriers.clear(); this.claims.clear(); this.poses.clear(); }
  /** Fragen zählen je Platz: So dürfen zwei Spieler gleichzeitig gefragt werden, ohne dass die Geräte durcheinanderkommen */
  _nr(k) { const n = this.zaehler.get(k) ?? 0; this.zaehler.set(k, n + 1); return k + ':' + n; }
  /** Entscheidung eines Platzes. ui() fragt den Menschen, bot() rechnet der Gastgeber. Alle bekommen denselben Wert. */
  async ask(scope, slot, ui, bot) {
    const s = this._nr('p' + slot), reply = v => { if (!this.answers.has(s)) this.send('_frage', { s, v }); }; let asked = false;
    const start = () => { if (asked) return; if (this.mine(slot) && !this.auto) { asked = true; scope.run(async () => reply(await ui())); } else if (this.isBot(slot)) { asked = true; scope.run(async () => reply(await bot())); } };
    start(); await scope.until(() => { start(); return this.answers.has(s); }); const v = this.answers.get(s); this.answers.delete(s); return v;
  }
  /** Eine Frage an mehrere Plätze, die erste Antwort zählt für alle. ui(platz, zu): zu() wird wahr, sobald ein anderer geantwortet hat.
   *  Menschen haben Vorrang, Bots werden nur gefragt, wenn kein Mensch dabei ist. */
  async askEiner(scope, plaetze, ui, bot) {
    const s = this._nr('e' + plaetze[0]), offen = new Set(), zu = () => this.answers.has(s), reply = (i, v) => { if (!zu() && v !== undefined) this.send('_frage', { s, v: [i, v] }); };
    const start = () => { const M = plaetze.filter(i => !this.slots[i].bot); for (const i of M.length ? M : plaetze.slice(0, 1)) { if (offen.has(i)) continue; if (this.mine(i) && !this.auto) { offen.add(i); scope.run(async () => reply(i, await ui(i, zu))); } else if (this.isBot(i)) { offen.add(i); scope.run(async () => reply(i, await bot(i))); } } };
    start(); await scope.until(() => { start(); return zu(); }); return this.answers.get(s);
  }
  /** Warten, bis alle Menschen hier sind */
  async barrier(scope, name, max = 25) { this.send('_tor', name); await scope.until(() => { const b = this.barriers.get(name); return b && this.slots.every((s, i) => s.bot || b.has(i)); }, max); }
  waitingFor(name) { const b = this.barriers.get(name) ?? new Set(); return this.slots.filter((s, i) => !s.bot && !b.has(i)); }
  /** Wer zuerst zugreift, bekommt es. Ergebnis über claimed(key). */
  claim(key, slot = this.mySlot()) { if (!this.claims.has(key)) this.send('_nimm', { key, slot }); }
  claimed(key) { return this.claims.get(key); }

  // --- Haltungen: 20-mal je Sekunde, klein verpackt ---
  /** p: {pos, yaw, head, headQ, L, LQ, R, RQ, pl, pr, sit, extra} */
  sendPose(slot, p) {
    const a = new Int16Array(PN + 1), v = (i, x, y, z) => { a[i] = x * 100; a[i + 1] = y * 100; a[i + 2] = z * 100; }, h = (i, x) => { a[i] = x.x * 1000; a[i + 1] = x.y * 1000; a[i + 2] = x.z * 1000; }, q = (i, x) => { const s = x.w < 0 ? -1 : 1; a[i] = x.x * s * 32000; a[i + 1] = x.y * s * 32000; a[i + 2] = x.z * s * 32000; };
    v(0, p.pos.x, p.pos.y, p.pos.z); a[3] = wrap(p.yaw) * 10000; h(4, p.head); q(7, p.headQ); h(10, p.L); q(13, p.LQ); h(16, p.R); q(19, p.RQ); a[22] = POSE_LIST.indexOf(p.pl) * 32 + POSE_LIST.indexOf(p.pr); a[23] = p.sit ? 1 : 0; (p.extra ?? []).slice(0, 7).forEach((x, i) => { a[24 + i] = x * 100; }); a[PN] = slot;
    if (!this.active) return; if (this.isHost) this._down(a.buffer); else this._up(a.buffer);
  }
  _poseIn(from, d) {
    const u = d instanceof ArrayBuffer ? new Uint8Array(d) : new Uint8Array(d.buffer, d.byteOffset, d.byteLength); if (u.byteLength !== (PN + 1) * 2) return; const a = new Int16Array(u.slice().buffer), slot = a[PN]; if (from && this.slots[slot]?.owner !== from) return; if (this.isHost) this._down(a.buffer, from);
    const q = i => { const x = a[i] / 32000, y = a[i + 1] / 32000, z = a[i + 2] / 32000; return [x, y, z, Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z))]; }, h = i => [a[i] / 1000, a[i + 1] / 1000, a[i + 2] / 1000];
    this.poses.set(slot, { at: W.t, pos: [a[0] / 100, a[1] / 100, a[2] / 100], yaw: a[3] / 10000, head: h(4), headQ: q(7), L: h(10), LQ: q(13), R: h(16), RQ: q(19), pl: POSE_LIST[a[22] >> 5] ?? 'offen', pr: POSE_LIST[a[22] & 31] ?? 'offen', sit: a[23] === 1, extra: Array.from(a.slice(24, 31), x => x / 100) });
  }
}
export const net = new Net();
