// Gegenstände, die man wirklich benutzt: aus dem Flachmann trinken, den Bonuswürfel aus der Kiste nehmen und dazuwerfen, Schüsse mit dem Handspiegel zurückwerfen.
// Jede Funktion läuft auf allen Geräten, endet nach einer Höchstzeit von selbst und geht überall gleich aus: Der Besitzer meldet nur, dass er fertig ist.
import * as THREE from 'three';
import { W, v3, rand, clamp, damp } from '../kern/welt.js';
import { make, info, point } from '../kern/modelle.js';
import { fx } from '../kern/effekte.js';
import { play } from '../kern/ton.js';
import { rig } from '../kern/rig.js';
import { belt } from '../kern/guertel.js';
import { O } from '../kern/optionen.js';
import { net } from '../netz/netz.js';
import { leute, nameOf } from '../figuren/leute.js';
import { belebt, sm } from './waffen-leben.js';
import { hol, SPUR, wunde } from './waffen-treffer.js';

const A = v3(), B = v3(), C = v3(), Q = new THREE.Quaternion(), QX = new THREE.Quaternion(), X1 = v3(1, 0, 0), HOCH = v3(0, 1, 0), M4 = new THREE.Matrix4(), NULL = v3(), ray = new THREE.Raycaster(), V2 = new THREE.Vector2();
const eigen = i => i === net.mySlot() && !net.auto, boden = b => (x, z, y) => b.bahn.flaeche(x, z, y);

/** Flachmann ansetzen und trinken. In der Brille führt man ihn zum Mund, am Bildschirm hält man die Maustaste. Höchstens 9 Sekunden */
export async function trinken(b, i) {
  const S = b.scope, ich = eigen(i), H = O.hand === 'links' ? rig.L : rig.R, mund = point('flachmann', 'mund'), w = belebt(i, 'flachmann', 1, { hand: ich ? H : null, boden: boden(b) }), K = w.T.kappe; let offen = 0;
  if (ich) H.hold(w.g, 'griff'); else leute.f[i].hold('R', w.g, 'griff'); const weg = S.onStop(() => { if (H.item === w.g) H.hold(null); w.g.removeFromParent(); if (leute.body[i]) leute.body[i].R = null; }); play('kork', { at: ich ? H.palm : leute.head(i), vol: 0.6 });
  // Die Kappe klappt am Scharnier weg, bei allen
  const kappe = S.tick(dt => { offen = damp(offen, 1, 9, dt); K.rotation.z = 2.1 * offen; });
  b.ruf('Flachmann', ich ? rig.xr ? 'Führ ihn zum Mund und trink' : 'Maustaste halten und trinken' : `${nameOf(i)} setzt an`, 1.8); let schluck = 0;
  const gluck = p => { schluck++; play('s_schluck', { at: p, vol: 0.7, rate: 1.06 - 0.05 * schluck }); fx.sparks(p, 3, 0.008, 0.9, 0.8); };
  await net.ask(S, i, async () => {
    let t = 0, k = 0; await S.until(() => {
      const m = belt.mouth; let nah;
      if (rig.xr) { w.lage(); nah = w.welt(mund, A).distanceTo(m) < 0.15; } else { // Bildschirm: Hand und Flasche wandern zum Mund
        nah = H.held && k > 0.9; k = damp(k, H.held ? 1 : 0, 8, W.dt); const g = w.g, e = g.parent; if (e) { e.updateWorldMatrix(true, false); Q.setFromRotationMatrix(rig.cam.matrixWorld).multiply(QX.setFromAxisAngle(X1, 0.35 + 1.15 * k)); A.set(0.02, -0.075, -0.16).applyMatrix4(rig.cam.matrixWorld).sub(B.copy(mund).applyQuaternion(Q)); e.worldToLocal(A); g.position.copy(A).multiplyScalar(sm(0, 1, k)); g.quaternion.identity().slerp(Q.premultiply(QX.setFromRotationMatrix(M4.copy(e.matrixWorld).invert())), sm(0, 1, k)); }
      }
      if (nah && offen > 0.7) { t += W.dt; if (t > 0.1 + schluck * 0.42) { gluck(m); H.buzz(0.35, 90); } } return schluck >= 3 && t > 1.15;
    }, 9); return 1;
  }, async () => { // Bot: Hand an den Mund, dreimal schlucken
    const f = leute.f[i], G = leute.body[i], sitz = f.parent; let t = 0; await S.until(() => { t += W.dt; const e = sm(0.15, 0.7, t) * (1 - sm(1.9, 2.3, t)); sitz.worldToLocal(leute.head(i, C)); G.R = { p: v3(C.x + 0.12 - 0.09 * e, C.y - 0.42 + 0.3 * e, C.z - 0.36 + 0.12 * e), d: v3(-0.25 * e, 0.05 + 0.95 * e, -1 + 0.62 * e).normalize(), pose: 'griff' }; if (t > 0.75 + schluck * 0.4 && schluck < 3) gluck(leute.head(i, A)); return t > 2.35; }); G.R = null; return 1;
  });
  kappe(); S.offs.delete(weg); weg(); const p = leute.head(i, v3()); play('huepf', { at: p }); fx.glanz(p, 0.35, 8, 0.07); if (ich) for (const h of rig.hands) h.buzz(0.5, 120);
}

/** Bonuswürfel: Er springt aus einer kleinen Kiste, man greift ihn und wirft ihn zu den anderen aufs Armaturenbrett. Höchstens 8 Sekunden */
export async function dazuwerfen(b, i) {
  const S = b.scope, ich = eigen(i), w = b.wagen[i], x0 = w.seite(i), g = make('wuerfel'), k = make('kiste'), s = 0.12 / Math.max(...info('kiste').span), ziel = v3(x0, 1.13, -0.34), ruh = v3(x0 + 0.24, 1.2, -0.38), kist = v3(x0 + 0.24, 0.98, -0.4); let t = 0, frei = true, griff = null;
  g.scale.setScalar(0.075); k.scale.setScalar(0.001); k.position.copy(kist); w.add(g, k); const weg = S.onStop(() => { g.removeFromParent(); k.removeFromParent(); if (griff) { griff.pose = null; griff.busy = false; } if (leute.body[i]) leute.body[i].R = null; });
  const huepft = S.tick(dt => { t += dt; k.scale.setScalar(s * Math.max(0.01, sm(0, 0.25, t))); if (!frei) return; const e = sm(0.2, 0.6, t); g.visible = t > 0.2; g.position.lerpVectors(kist, ruh, e); g.position.y += 0.1 * Math.sin(e * Math.PI) + 0.012 * Math.sin(t * 2.4) * e; g.rotation.set(t * 1.3, t * 1.9, 0); }); play('pop', { at: w.localToWorld(v3().copy(kist)), vol: 0.6 });
  b.ruf('Bonuswürfel', ich ? rig.xr ? 'Greif ihn und wirf ihn zu den anderen' : 'Würfel anklicken und loslassen' : `${nameOf(i)} wirft einen Würfel mehr`, 1.8);
  const r = await net.ask(S, i, async () => {
    let v = null; await S.until(() => {
      if (griff) { g.position.copy(w.worldToLocal(A.set(0, 0.012, -0.085).applyQuaternion(griff.quat).add(griff.pos))); g.rotation.x += griff.vel.z * W.dt * 3; if (!griff.any || !griff.active) { B.copy(griff.vel); v = [g.position.toArray().map(z => +z.toFixed(2)), clamp(B.length() * 0.12, 0.1, 0.5)]; } return v; }
      if (t < 0.45) return; g.getWorldPosition(A); for (const h of rig.hands) { if (!h.active || h.item || h.gadget || !h.anyDown) continue; let nah; if (rig.xr) nah = Math.min(h.palm.distanceTo(A), h.tip.distanceTo(A)) < 0.17; else { if (h !== rig.R) continue; ray.setFromCamera(V2.set(rig.mouse.x, rig.mouse.y), rig.cam); nah = ray.ray.distanceToPoint(A) < 0.13; } if (nah) { griff = h; frei = false; h.pose = 'griff'; h.busy = true; h.buzz(0.6, 40); play('wuerfel', { at: A, vol: 0.4 }); break; } }
    }, 8); return v ?? [ruh.toArray(), 0.22];
  }, async () => { const f = leute.f[i], G = leute.body[i], sitz = f.parent; let u = 0; await S.until(() => { u += W.dt; const e = sm(0.5, 0.8, u); G.R = { p: sitz.worldToLocal(w.localToWorld(v3().copy(ruh))).add(v3(-0.06 * e, 0.04 + 0.1 * e, 0.08)), d: v3(0, -0.1, -1).normalize(), pose: u > 0.45 ? 'griff' : 'offen' }; return u > 0.95; }); G.R = null; return [ruh.toArray(), 0.22]; });
  if (griff) { griff.pose = null; griff.busy = false; griff = null; } frei = false; const von = v3(...r[0]), hoch = r[1]; play('wurf', { at: w.localToWorld(v3().copy(von)), vol: 0.5 });
  await S.tween(0.42, e => { g.position.lerpVectors(von, ziel, e); g.position.y += Math.sin(e * Math.PI) * hoch; g.rotation.set(e * 9, e * 7, 2 * e); }); g.getWorldPosition(A); play('wuerfel', { at: A, vol: 0.7 }); fx.puff(A, 5, 0.05); fx.glanz(A, 0.16, 7, 0.06); if (ich) for (const h of rig.hands) h.buzz(0.4, 50);
  await S.tween(0.3, e => { g.position.copy(ziel); g.position.y += 0.07 * Math.sin(e * Math.PI) * (1 - e); g.rotation.set(9 + e * 2, 7 + e, 2 - 2 * e); k.scale.setScalar(s * Math.max(0.001, 1 - e)); }); huepft(); S.offs.delete(weg); weg();
}

/** Der Handspiegel von sp wirft den Angriff id auf an zurück: hochreißen, blitzen, das Geschoss fliegt zurück und der Spiegel springt. Dauert knapp eine Sekunde, fragt niemanden */
export async function spiegeln(b, sp, an, id, D) {
  const S = b.scope, w = b.wagen[sp], ich = eigen(sp), G = leute.body[sp], halter = new THREE.Group(), m = make('spiegel'), c = v3(), z = v3(), glas = v3(); halter.add(m); m.position.set(0, -0.05, 0); W.scene.add(halter); const weg = S.onStop(() => { halter.removeFromParent(); if (G) G.L = null; });
  const stell = e => { leute.head(sp, c); leute.head(an, z); C.copy(z).sub(c).normalize(); glas.copy(c).addScaledVector(C, 0.5); glas.y += (ich ? -0.44 : -0.32) + 0.24 * e; halter.position.copy(glas); halter.scale.setScalar(Math.max(0.01, e) * (ich ? 0.95 : 1.25)); M4.lookAt(z, glas, HOCH); halter.quaternion.setFromRotationMatrix(M4); if (net.isBot(sp) && leute.f[sp]?.parent) { const s = leute.f[sp].parent; G.L = { p: s.worldToLocal(A.copy(glas)).clone().add(v3(0, -0.2, 0)), d: v3(0, 0.95, -0.3), pose: 'griff' }; } }; play('s_messer', { at: w.mitte(), vol: 0.5, rate: 1.3 });
  await S.tween(0.28, stell); fx.flash(glas, 0.34); fx.glanz(glas, 0.3, 7, 0.12); fx.ring(glas, 0.5, 0.25); play('w_quer', { at: glas, vol: 0.9, rate: 0.8, ref: 5 }); if (ich) for (const h of rig.hands) h.buzz(1, 140);
  // Was angeflogen kam, fliegt zurück
  const flug = D.ding && !D.feuer ? hol(D.lenkt ? 'kraeheRumpf' : D.ding) : null, von = glas.clone(), nach = z.clone().add(v3(0, -0.35, 0)), V = nach.clone().sub(von), dauer = clamp(V.length() / 34, 0.22, 0.5), alt = von.clone(), Z = { n: 0, boden: b.bahn.flaeche(von.x, von.z, von.y) }, H = D.g ? Math.min(1.4, V.length() * 0.06) : 0, tempo = V.clone().divideScalar(dauer); if (flug) { flug.scale.setScalar(D.s); W.scene.add(flug); }
  await S.tween(dauer, e => { stell(1); A.lerpVectors(von, nach, e); A.y += Math.sin(e * Math.PI) * H; Z.n -= W.dt; if (flug) { flug.position.copy(A); M4.lookAt(NULL, V, HOCH); flug.quaternion.setFromRotationMatrix(M4); if (D.spin) (D.flach ? flug.rotateY(e * dauer * D.spin) : flug.rotateX(-e * dauer * D.spin)); if (W.dt > 0) SPUR[D.ding]?.(flug, alt, B.copy(A), tempo, Z); } else if (D.feuer) fx.flamme(A, B.copy(V).normalize().multiplyScalar(4), 0.3, 0.35); alt.copy(flug ? flug.position : A); }, k => k); flug?.removeFromParent();
  if (D.boom) { fx.boom(nach, D.boom); play('kawumm', { at: nach, ref: 6 }); } else if (D.dmg) wunde(b, { ...D, kugeln: 0, auto: false }, nach, V, 'brust', b.bahn.flaeche(nach.x, nach.z, nach.y)); else fx.puff(nach, 6, 0.12);
  // Der Spiegel ist hin
  play('klirr', { at: glas, ref: 4 }); fx.splitter(glas, C.copy(V).normalize(), 14, 0.045, 0.95, Z.boden, 2.6); await S.tween(0.2, e => { stell(1 - 0.9 * e); }); S.offs.delete(weg); weg(); void id;
}
