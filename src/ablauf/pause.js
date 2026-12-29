// Menü während des Spiels: B am rechten Controller (außerhalb der Fahrt auch Y), Esc an der Tastatur
import { W } from '../kern/welt.js';
import { settings } from './tafeln.js';
import { rig } from '../kern/rig.js';
import { play } from '../kern/ton.js';
import { net } from '../netz/netz.js';
import { v3 } from '../kern/welt.js';

export class Pause {
  toggle() { this.board ? this.close() : this.open(); }
  open() {
    const inM = this.inMatch(), b = this.board = settings([['zu', 'Weiter'], ['weg', inM ? (net.isHost ? 'Partie beenden' : 'Partie verlassen') : 'Zurück zum Browser']]); play('klick'); b.mesh.renderOrder = 80; b.mesh.material.depthTest = false; b.vorrang = true;
    const k = rig.scale.x, y = rig.yaw; b.scale.setScalar(k); b.position.copy(rig.head).add(v3(-Math.sin(y), -0.08, -Math.cos(y)).multiplyScalar(0.95 * k)); b.rotation.y = y; W.scene.add(b); let sure = false;
    if (rig.seatObj) { b.position.copy(rig.worldToLocal(b.position)); b.rotation.y = y - rig.rotation.y; b.scale.setScalar(1); rig.add(b); }
    b.onExtra = id => { if (id === 'zu') return this.close(); if (inM && !sure) { sure = true; b.draw = (d => t => { d(t); t.button('weg', 'Wirklich beenden?', 0.07, t.h - 0.13, t.w - 0.14, 0.075, { on: true }); })(b.draw); b.redraw(); return; } this.close(); this.onQuit(); };
  }
  close() { this.board?.free(); this.board = null; }
}
