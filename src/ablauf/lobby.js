// Die Lobby: ein Friedhof vor den Toren des Jahrmarkts. Hier treffen sich alle, stellen ein und starten.
import * as THREE from 'three';
import { W, Scope, v3, Rng } from '../kern/welt.js';
import { mood, bakeShadow, noShadow } from '../kern/tusche.js';
import { Batch, dispose } from '../kern/modelle.js';
import { plane, sky } from '../kern/kulisse.js';
import { rig } from '../kern/rig.js';
import { belt } from '../kern/guertel.js';
import { play, music } from '../kern/ton.js';
import { O, save } from '../kern/optionen.js';
import { net } from '../netz/netz.js';
import { leute } from '../figuren/leute.js';
import * as T from './tafeln.js';

export const SPOTS = [[-0.7, 0.35], [0.7, 0.35], [-1.9, -0.15], [1.9, -0.15], [-1.35, 1.25], [1.35, 1.25], [-2.5, 0.95], [2.5, 0.95]];
export function graveyard(root, seed = 5) {
  const b = new Batch(60), r = new Rng(seed); root.add(sky({ moon: [1120, 270, 84], low: 0.36, top: 0.09, seed: 4, turn: 1.85 })); root.add(plane(90, 90, 'gras', { tile: 5, tex: { tone: 0.4 }, round: true })); const p = plane(9.4, 9.4, 'pflaster', { tile: 3, round: true, y: 0.02 }); root.add(p);
  for (let i = 0; i < 26; i++) { const a = r.range(-2.9, 2.9) + Math.PI, d = r.range(6.6, 20); const x = Math.sin(a) * d, z = Math.cos(a) * d; if (Math.abs(x) < 2.6 && z > 0) continue; b.put('grab' + r.int(1, 3), x, 0, z, Math.atan2(-x, -z) + r.range(-0.3, 0.3), r.range(0.95, 1.25)); }
  for (let i = 0; i < 17; i++) { const a = i / 17 * 6.283 + r.range(-0.1, 0.1), d = r.range(14, 26); b.put('baum' + r.int(1, 3), Math.sin(a) * d, 0, Math.cos(a) * d, r.range(0, 6), r.range(1, 1.7)); }
  for (let i = 0; i < 36; i++) { const a = i / 36 * 6.283; b.put('zaun', Math.sin(a) * 11.5, 0, Math.cos(a) * 11.5, a, 1); } for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * 6.283; b.put('zaunpfeiler', Math.sin(a) * 11.5, 0, Math.cos(a) * 11.5, a, 1.1); }
  for (const [x, z, y] of [[-4.6, -3.4, 0.6], [4.6, -3.4, 2.4], [-4.2, 4, -0.5], [4.2, 4, 3.6]]) b.put('laterne', x, 0, z, y); b.put('kutsche', -6.6, 0, -5.6, 0.7); b.put('sarg_offen', 5.4, 0.0, -5.6, -0.5); b.put('sargdeckel', 6.6, 0.3, -5.2, [0, -0.3, -0.9]); b.put('galgen', 7.4, 0, -9.5, -0.6, 1.2); b.put('zelt', -13, 0, -19, 0.6, 1.5); b.put('haus2', 15, 0, -19, -0.6, 1.5); b.put('haus1', 24, 0, -11, -1.1, 1.4); b.put('kerzen', -3.1, 0, -2.6, 0, 1.2); b.put('kerzen', 3.1, 0, -2.6, 2, 1.2); b.put('schaedelhaufen', 3.6, 0, -2.9, -0.5); b.put('fass', -4.0, 0, -2.4, 0); b.put('kiste', -5, 0, -1.7, 0.3); b.put('wegweiser', 5.3, 0, 1.4, -1);
  for (let i = 0; i < 40; i++) { const a = r.range(0, 6.3), d = r.range(5.2, 18); b.put('grasbueschel', Math.sin(a) * d, 0, Math.cos(a) * d, a, r.range(0.8, 1.5)); } root.add(b.build());
}
export class Lobby extends Scope {
  constructor() { super(); this.root = new THREE.Group(); }
  async open() {
    const g = this.root; W.scene.add(g); noShadow(); mood({ sun: [-0.35, 0.75, 0.55], shade: 0.55, light: 0.95, fog: [0.33, 13, 60, 0.95], shadow: 0.12 }); graveyard(g); bakeShadow(W.renderer, g, v3(0, 0, -2), 22);
    const room = this.room = T.room(), rules = this.rules = T.rules(), set = this.set = T.settings(); room.position.set(0, 1.52, -2.15); rules.position.set(-1.38, 1.46, -1.62); rules.rotation.y = 0.72; set.position.set(1.38, 1.46, -1.62); set.rotation.y = -0.72; g.add(room, rules, set);
    this.onStop(() => { room.free(); rules.free(); set.free(); this.pick?.free(); }); room.onPress = id => this.press(id); belt.enabled = true; rig.walk = null; rig.seatOn(null); music('menue');
    this.refresh(); this.place(); net.onChange = () => { this.refresh(); };
  }
  refresh() { leute.sync(); this.room.redraw(); this.rules.redraw(); if (this.mySlot !== net.mySlot()) this.place(); net.slots.forEach((s, i) => { if (net.isBot(i)) leute.put(i, this.spot(i), this.yaw(i), { gest: ['ruhe', 'winken', 'ruhe', 'finger'][i % 4] }); }); this.onRefresh?.(); }
  spot(i) { const [x, z] = SPOTS[i] ?? SPOTS[0]; return v3(x, 0, z); }
  yaw(i) { const p = this.spot(i); return Math.atan2(p.x, p.z + 2.1); }
  place() { this.mySlot = net.mySlot(); rig.place(v3(this.mySlot > 0 ? this.spot(this.mySlot).x * 0.35 : 0, 0, this.mySlot > 0 ? 0.1 + 0.0 : 0), 0); }
  async press(id) {
    const b = this.room; if (id[0] === 't' && id.length === 2) { b.typed = ((b.typed ?? '') + id[1]).slice(0, 5); b.redraw(); return; }
    if (id.startsWith('stumm')) { const { voice } = await import('../netz/stimme.js'); voice.toggle(net.slots[+id[5]]?.owner); b.redraw(); return; }
    if (id === 'wer-' || id === 'wer+') { const s = net.slots[net.mySlot()], d = id === 'wer+' ? 1 : -1; let w = s.who; do w = (w + d + 8) % 8; while (w !== s.who && net.slots.some(x => x !== s && !x.bot && x.who === w)); net.setMe(O.name, w); save(); this.refresh(); return; }
    if (id.startsWith('team')) { net.setTeam(+id[4]); this.refresh(); return; }
    const go = async (txt, f) => { b.info = txt; b.redraw(); try { await f(); b.info = ''; b.keys = false; } catch (e) { play('falsch'); b.info = e.message; if (!net.slots.length) net.local(); } this.refresh(); };
    if (id === 'auf') await go('Raum wird eröffnet …', () => net.host()); else if (id === 'bei') { b.keys = true; b.typed = ''; b.info = ''; b.redraw(); } else if (id === 'del') { b.typed = (b.typed ?? '').slice(0, -1); b.redraw(); } else if (id === 'zu') { b.keys = false; b.info = ''; b.redraw(); } else if (id === 'geh') await go('Verbinde …', () => net.join(b.typed)); else if (id === 'weg') { net.leave(); this.refresh(); }
    else if (id === 'los') this.onStart?.({ mode: net.rules.mode ?? 'brett' }); else if (id === 'ueben') { this.pick?.free(); this.pick = T.gamesBoard(i => this.onStart?.({ mode: 'uebung', game: i }), () => { this.pick.free(); this.pick = null; b.visible = true; }); this.pick.position.set(0, 1.62, -1.95); this.root.add(this.pick); b.visible = false; }
  }
  close() { net.onChange = null; this.stop(); dispose(this.root); noShadow(); }
}
