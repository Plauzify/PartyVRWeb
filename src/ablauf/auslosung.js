// Vor jeder Runde wird ausgelost: Welche Art von Minispiel kommt, und wer spielt mit wem?
// Eine Trommel mit den Arten dreht sich und rastet ein, danach fallen die Namen in ihre Teams.
import { W, v3, clamp } from '../kern/welt.js';
import { Board, TITLE } from '../kern/text.js';
import { play } from '../kern/ton.js';
import { rig } from '../kern/rig.js';
import { net } from '../netz/netz.js';
import { nameOf } from '../figuren/leute.js';
import { FORM, TEAMS } from '../spiele/spiel.js';

const REIHE = ['alle', 'zwei', 'drei'], WIE = { alle: 'Keine Freunde, kein Erbarmen.', zwei: 'Zwei Paare, ausgewürfelt.', drei: 'Drei jagen einen. Oder umgekehrt.', team: 'Euer Team gegen alle anderen.' };
/** art: {form, teams}. S: Spiel, falls es gleich mit angesagt wird. vorn(board, x, y, z): Tafel vor den Spieler hängen (Spielbrett), sonst steht sie im Raum */
export async function auslosung(scope, art, S = null, vorn = null) {
  const T = art.teams, fest = net.rules.teams > 0, me = net.mySlot(), n = T.length, H = 1.02; let dreh = 0, namen = 0, da = fest ? 1 : 0; const ziel = REIHE.indexOf(art.form) + 3 * 5;
  const b = new Board(1.9, H, b => {
    const g = b.g, r = b.res; b.text(da ? FORM[art.form] : 'Was wird gespielt?', 0.95, 0.045, { size: da ? 0.15 : 0.085, font: TITLE, align: 'center', fit: 1.7 });
    if (!da) { // Trommel: drei Zeilen laufen durch, die mittlere zählt
      const x = 0.33 * r, y = 0.2 * r, w = 1.24 * r, h = 0.66 * r; g.save(); g.beginPath(); g.rect(x, y, w, h); g.fillStyle = '#e9e9e9'; g.fill(); g.clip(); const k0 = Math.floor(dreh), f = dreh - k0; for (let k = -2; k <= 2; k++) { const m = k - f, a = m * 0.62, q = Math.cos(a); if (q <= 0.05) continue; const Y = y + h / 2 + Math.sin(a) * h * 0.62; g.save(); g.translate(x + w / 2, Y); g.scale(1, q); g.fillStyle = `rgba(10,10,10,${clamp(q * 1.3 - 0.2)})`; g.font = `${0.15 * r}px Titel`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(FORM[REIHE[(((k0 + k) % 3) + 3) % 3]], 0, 0, w * 0.92); g.restore(); }
      const l = g.createLinearGradient(0, y, 0, y + h); l.addColorStop(0, 'rgba(0,0,0,.75)'); l.addColorStop(0.35, 'rgba(0,0,0,0)'); l.addColorStop(0.65, 'rgba(0,0,0,0)'); l.addColorStop(1, 'rgba(0,0,0,.75)'); g.fillStyle = l; g.fillRect(x, y, w, h); g.restore(); g.lineWidth = 5; g.strokeStyle = '#f0f0f0'; g.strokeRect(x, y, w, h); g.fillStyle = '#f0f0f0'; for (const e of [-1, 1]) { const X = e < 0 ? x : x + w; g.beginPath(); g.moveTo(X - e * 0.03 * r, y + h / 2); g.lineTo(X + e * 0.075 * r, y + h / 2 - 0.05 * r); g.lineTo(X + e * 0.075 * r, y + h / 2 + 0.05 * r); g.fill(); } return;
    }
    b.text(S ? S.titel : WIE[art.form], 0.95, 0.225, { size: S ? 0.085 : 0.05, font: S ? TITLE : undefined, align: 'center', fit: 1.7 }); const w = 1.72 / n; let z = 0;
    T.forEach((M, t) => { const X = 0.09 + t * w, ich = M.includes(me); g.lineWidth = ich ? 6 : 2.5; g.strokeStyle = ich ? '#fff' : '#777'; g.strokeRect((X + 0.015) * r, 0.36 * r, (w - 0.03) * r, 0.52 * r); const kopf = art.form === 'drei' ? (t ? 'Allein' : 'Die drei') : art.form === 'team' ? TEAMS[t] : art.form === 'zwei' ? `Team ${t + 1}` : ''; if (kopf) b.text(kopf, X + w / 2, 0.385, { size: 0.055, align: 'center', tone: 0.7, fit: w - 0.06 }); const h = Math.min(0.13, 0.4 / M.length); M.forEach((i, k) => { if (z++ < namen) b.text(nameOf(i), X + w / 2, 0.5 + k * h - (M.length === 1 ? -0.06 : 0), { size: Math.min(0.1, h * 0.8), font: TITLE, align: 'center', fit: w - 0.07 }); }); });
    if (T.some(M => M.length === 2 && M.includes(me))) b.text(`Du spielst mit ${nameOf(T.find(M => M.includes(me)).find(i => i !== me))}.`, 0.95, 0.915, { size: 0.045, align: 'center' });
  }, { res: 520 });
  b.enabled = false; b.mesh.material.depthTest = false; b.mesh.renderOrder = 45; if (vorn) vorn(b, 0, 1.62, -1.75); else { const y = rig.yaw; b.position.copy(rig.head).add(v3(-Math.sin(y) * 1.75, -0.02, -Math.cos(y) * 1.75)); b.rotation.y = y; W.scene.add(b); } const off = scope.onStop(() => b.free());
  if (!da) { play('rattern', { vol: 0.6 }); let l = 0; await scope.tween(2.7, k => { dreh = ziel * k; const q = Math.floor(dreh + 0.5); if (q !== l) { l = q; play('tick', { vol: 0.4, rate: 1.1 }); } b.redraw(); }, t => 1 - (1 - t) ** 3); play('fanfare', { vol: 0.45 }); await scope.wait(0.35); da = 1; }
  const N = T.flat().length; while (namen < N) { namen++; b.redraw(); play('hacken', { vol: 0.35, rate: 1.2 }); await scope.wait(fest || art.form === 'alle' ? 0.09 : 0.32); } await scope.wait(S ? 2.2 : 2.6); scope.offs.delete(off); b.free();
}
