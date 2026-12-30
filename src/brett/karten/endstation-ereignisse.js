// Ereignisse, Meldungen und die Vorstellung der Endstation. Acht davon spielen alle gleichzeitig mit den eigenen Händen.
import * as THREE from 'three';
import { W, v3, clamp, damp, lerp, rand } from '../../kern/welt.js';
import { make, many, point, dispose } from '../../kern/modelle.js';
import { body } from '../../kern/kulisse.js';
import { ink } from '../../kern/tusche.js';
import { Label } from '../../kern/text.js';
import { fx } from '../../kern/effekte.js';
import { play } from '../../kern/ton.js';
import { rig } from '../../kern/rig.js';
import { net } from '../../netz/netz.js';
import { einsatz } from '../waffen.js';
import { Fahrweg } from './endstation-gleis.js';
import { Zug } from './endstation-zug.js';

const { sin, cos, max, min, abs, PI } = Math, A = v3(), B = v3();
const koennen = () => [0.4, 0.62, 0.84][net.rules.skill] ?? 0.62;
/** Bestes Ergebnis je Wagen */
const beste = (b, r) => b.gruppen.map(i => [i, max(0, ...b.team(i).map(j => r[j] | 0))]);
/** Sammelt, was ein Ereignis aufstellt, und räumt es am Ende oder beim Abbruch weg */
const buehne = b => {
  const L = [], frei = () => { for (const o of L) { if (typeof o === 'function') o(); else if (o.free) o.free(); else { o.removeFromParent(); dispose(o); } } L.length = 0; }, off = b.scope.onStop(frei);
  return { dazu(o, wo = null) { L.push(o); wo?.add(o); return o; }, ende() { b.scope.offs.delete(off); frei(); } };
};
/** Hinweis vor dem Wagen */
const tipp = (b, S, text) => S.dazu(b.vorn(new Label(text, { size: 0.085, top: true }), 0, 1.74, -1.7));
/** Bild auf Papier: zeichne(g, w, h) */
const papier = (w, h, zeichne, px = 1400) => { const c = document.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(h * px); zeichne(c.getContext('2d'), c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })); m.userData.noShadow = true; m.free = () => { t.dispose(); m.material.dispose(); m.geometry.dispose(); m.removeFromParent(); }; return m; };
const fahrschein = text => papier(0.19, 0.105, (g, w, h) => {
  g.fillStyle = '#ece7da'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 5; g.strokeRect(9, 9, w - 18, h - 18); g.fillStyle = '#111'; g.fillRect(9, 9, w - 18, 34); g.fillStyle = '#eee'; g.font = '25px Text'; g.textAlign = 'center'; g.fillText('Fahrkarte', w / 2, 35);
    g.fillStyle = '#111'; let s = 48; do g.font = `${s -= 2}px Titel`; while (g.measureText(text).width > w - 34); g.fillText(text, w / 2, 96); g.font = '18px Text'; g.fillText('einfache Fahrt', w / 2, 128);
});
/** Schaffner aus drei Teilen */
function schaffner() { const g = new THREE.Group(), k = make('es_schaffner_kopf'), a = make('es_schaffner_arm'); k.position.copy(point('es_schaffner', 'hals')); a.position.copy(point('es_schaffner', 'schulter')); g.add(make('es_schaffner'), k, a); g.kopf = k; g.arm = a; return g; }
/** Bin ich mit einer Hand an diesem Punkt und drücke zu? */
const greift = (b, p, r = 0.14) => rig.hands.find(h => h.active && !h.item && h.anyDown && b._nah(h, p, r));
const haelt = (b, p, r = 0.16) => rig.hands.find(h => h.active && !h.item && h.any && b._nah(h, p, r));

// --- Fahrkartenkontrolle ---
async function fahrkarte(b) {
  await b.riesig(false); await b.ansage('Fahrkartenkontrolle', 'Der Schaffner nennt ein Ziel. Halt ihm die richtige Karte hoch.', 2.4);
  const Z = Object.values(b.K.HALT).map(h => h.name), r = await b.jeder(async i => {
    const S = buehne(b), w = b.wagen[i], x0 = w.seite(i), s = S.dazu(schaffner(), w), f = b.bahn.flaeche(w.position.x, w.position.z, w.position.y + 0.5) - w.position.y; let gut = 0; s.position.set(x0 * 0.4 - 1.35, f - 2.6, -2.2); s.rotation.y = 0.55; play('knarz', { at: w.mitte(1.5), vol: 0.7, rate: 0.6 });
    await b.scope.tween(0.8, k => { s.position.y = lerp(f - 2.6, f, k); }); const ruf = S.dazu(b.vorn(new Label('', { size: 0.13, top: true }), 0, 2.02, -2.1)), rest = tipp(b, S, '');
    for (let q = 0; q < 3; q++) {
      const C = [...Z].sort(() => Math.random() - 0.5).slice(0, 3), ziel = C[Math.floor(rand(0, 3))], K = C.map((n, k) => { const m = S.dazu(fahrschein(n), w); m.position.set(x0 + (k - 1) * 0.23, 1.16, -0.52); m.rotation.x = -0.62; m.ort = m.position.clone(); return m; }), t0 = W.t,
        T = 4.4 - q * 0.7; ruf.set(`Nach ${ziel}!`); play('s_lach', { at: s.position, vol: 0.35, rate: 0.6 }); let in_ = null, wer = null, wahl = null;
      await b.scope.until(() => {
        const t = W.t - t0; s.kopf.rotation.set(0.22 + 0.06 * sin(t * 2), 0.25 + 0.16 * sin(t * 1.3), 0.12 * sin(t * 0.9)); s.arm.rotation.x = -0.75 - 0.3 * sin(min(1, t / T) * PI * 0.5); rest.set(`${rig.xr ? 'Greif eine Karte und halt sie hoch' : 'Klick die richtige Karte an'} (${Math.max(0, Math.ceil(T - t))})`);
        if (!in_) { for (const [k, m] of K.entries()) { const h = greift(b, m.getWorldPosition(A), 0.13); if (h) { in_ = m; wer = h; m.k = k; h.buzz(0.5, 30); play('s_holz', { at: A, vol: 0.2, rate: 1.7 }); break; } } }
        else if (rig.xr) { if (!wer.any) { in_ = null; for (const m of K) { m.position.copy(m.ort); m.rotation.set(-0.62, 0, 0); } } else { in_.position.copy(w.worldToLocal(A.copy(wer.palm))); in_.position.y += 0.07; in_.rotation.set(-0.15, 0, 0); if (wer.palm.y > rig.head.y - 0.13) wahl = in_.k; } }
        else wahl = in_.k; return wahl !== null || t > T;
      });
      const ok = wahl !== null && C[wahl] === ziel, kopf = rig.head.clone(); if (wahl !== null) { const m = K[wahl], a = m.position.clone(); s.arm.rotation.x = -1.25; await b.scope.tween(0.28, k => { m.position.lerpVectors(a, B.set(x0 * 0.6 - 0.35, 1.62, -1.15), k); m.rotation.x = lerp(-0.4, 0, k); }); }
      play('s_knack', { at: s.localToWorld(A.set(0, 1.6, 1)), vol: 0.9, rate: ok ? 1.3 : 0.7 });
        if (ok) { gut++; play('richtig', { vol: 0.5 }); ruf.set('Gute Reise.'); } else { play('falsch', { vol: 0.5 }); ruf.set(wahl === null ? 'Zu langsam!' : 'Schwarzfahrer!'); fx.blood(kopf.add(v3(-0.12, -0.42, -0.4)), 12, 0.03); for (const h of rig.hands) h.buzz(1, 160); } await b.scope.wait(0.75); for (const m of K) m.free();
    }
    ruf.set(''); rest.set(''); await b.scope.tween(0.6, k => { s.position.y = lerp(f, f - 3.4, k); }); S.ende(); return gut;
  }, async () => { await b.scope.wait(13.5); let n = 0; for (let k = 0; k < 3; k++) if (Math.random() < koennen() + 0.1) n++; return n; });
  for (const [i, n] of beste(b, r)) { if (n) b.geld(i, n * 3); if (n < 3) await b.leben(i, -7 * (3 - n)); }
}

// --- Kofferlawine: Eine Wand aus Koffern hat immer genau eine Lücke ---
async function koffer(b) {
  await b.riesig(false); await b.ansage('Kofferlawine', 'In jeder Wand ist eine Lücke. Bring deinen Kopf hinein.', 2.3); const WELLEN = 7, r = await b.jeder(async i => {
    const S = buehne(b), w = b.wagen[i], ko = many('es_koffer0', 40), kopf0 = w.worldToLocal(rig.head.clone()), F = []; S.dazu(ko.group, w); for (const m of ko.group.children) m.frustumCulled = false; const text = tipp(b, S, rig.xr ? 'Links, rechts, ducken' : 'A und D lehnen, S duckt');
      let weg = 0, k = 0, t = 0; b.scope.wait(3).then(() => text.set(''), () => {});
    await b.scope.until(() => {
      const dt = W.dt; t += dt; if (k < WELLEN && t > k * 1.5) { const l = Math.floor(rand(0, 5)); F.push({ z: -17, l: l === 4 ? 1 : l, v: 8.2 + k * 0.55, r: rand(0, 6), tot: false }); play('rattern', { at: w.localToWorld(v3(0, 1, -9)), vol: 0.6, ref: 6, rate: 0.8 + k * 0.05 }); k++; }
      let n = 0; for (const f of F) { f.z += f.v * dt; const kopf = w.worldToLocal(A.copy(rig.head));
        for (let q = 0; q < 6; q++) { const sp = q % 3 - 1, tief = q > 2, luecke = f.l < 3 ? q === f.l || (q === f.l + 3 && f.l !== 1) : q === 4; if (luecke) continue; const x = kopf0.x + sp * 0.47, y = kopf0.y - 0.02 - (tief ? 0.5 : 0) + 0.05 * sin(t * 7 + q * 2 + f.r);
        if (n < 40 && f.z < 2.5) ko.set(n++, B.set(x, y - 0.24 + max(0, -f.z - 9) * 0.0, f.z), 0.25 * sin(t * 3 + q + f.r), 0.62);
        if (!f.tot && abs(f.z - kopf.z) < 0.2 && abs(x - kopf.x) < 0.3 && abs(y - kopf.y) < 0.24) { f.tot = true; weg++; play('treffer', { at: rig.head, vol: 0.9 }); play('s_holz', { at: rig.head, vol: 0.8, rate: 0.7 }); fx.blood(rig.head.clone().add(v3(0, -0.22, 0)), 10, 0.03); for (const h of rig.hands) h.buzz(1, 170); } } }
      ko.nur(n); while (F.length && F[0].z > 3) F.shift(); return k >= WELLEN && !F.length;
    }, 18); S.ende(); return weg;
  }, async () => { await b.scope.wait(12); let n = 0; for (let k = 0; k < WELLEN; k++) if (Math.random() > koennen() + 0.06) n++; return n; });
  for (const i of b.gruppen) { const n = min(...b.team(i).map(j => r[j] | 0)); if (n) await b.leben(i, -6 * n); else { b.wort(i, 'Heil geblieben'); b.geld(i, 6); } }
}

// --- Kohle schaufeln ---
async function kohle(b) {
  await b.riesig(false); await b.ansage('Kohle schaufeln', 'Der Ofen hat Hunger. Schaufel ihm Kohle ins Maul, so schnell du kannst.', 2.4); const r = await b.jeder(async i => {
    const S = buehne(b), w = b.wagen[i], x0 = w.seite(i), o = S.dazu(make('es_ofen'), w), h0 = S.dazu(new THREE.Group(), w), sch = S.dazu(make('es_schaufel'), W.scene), last = make('es_kohle'), R = rig.R, text = tipp(b, S, ''); let n = 0, t = 0, voll = false, pause = 0, mampf = 0;
      o.scale.setScalar(0.8); h0.position.set(x0 + 0.36, 0.86, -0.36); for (const [x, y, z, s, d] of [[0, 0.05, 0, 0.23, 0], [-0.1, 0, 0.05, 0.18, 2], [0.1, 0, 0.04, 0.19, 4], [0.02, 0, 0.11, 0.17, 1], [0.02, 0.01, -0.09, 0.2, 3]]) { const k = make('es_kohle'); k.position.set(x, y, z);
      k.rotation.y = d; k.scale.setScalar(s); h0.add(k); } text.position.y += 0.34; last.scale.setScalar(0.28); last.position.copy(point('es_schaufel', 'blatt')); sch.add(last); const alt = v3(), v = v3(), blatt = v3(), maul = v3(), haufen = v3(); R.busy = true; const los = b.scope.onStop(() => { R.busy = false; });
    await b.scope.tween(0.7, k => o.position.set(x0 * 0.3, -3 + 3.3 * k, -3.0)); play('feuer', { at: o.getWorldPosition(A).clone(), vol: 0.8 });
    await b.scope.until(() => {
      const dt = W.dt; t += dt; pause -= dt; mampf = damp(mampf, 0, 5, dt); o.scale.set(0.8 + 0.05 * mampf, 0.8 + 0.02 * sin(t * 5) - 0.07 * mampf, 0.8); o.rotation.z = 0.03 * sin(t * 3); o.updateMatrixWorld(true); o.localToWorld(maul.set(0, 1.35, 1.5)); h0.getWorldPosition(haufen);
      sch.position.copy(R.palm); sch.quaternion.copy(R.quat).multiply(UMKEHR); sch.updateMatrixWorld(true); blatt.copy(last.position); sch.localToWorld(blatt); v.copy(blatt).sub(alt).divideScalar(max(dt, 0.004)); alt.copy(blatt); last.visible = voll;
      if (!voll && pause < 0 && (rig.xr ? blatt.distanceTo(haufen) < 0.25 || R.palm.distanceTo(haufen) < 0.2 : b._nah(R, haufen, 0.42))) { voll = true; pause = 0.12; R.buzz(0.6, 60); play('hacken', { at: haufen, vol: 0.6, rate: 0.8 }); }
      if (voll && pause < 0) { A.subVectors(maul, blatt); const d = A.length(); if (rig.xr ? d < 0.75 || v.dot(A) / d > 1.15 : b._nah(R, maul, 1.0)) { voll = false; pause = 0.16; n++; mampf = 1; fx.fly('es_kohle', blatt.clone(), maul.clone(), 1, 0.55, 0.32, 0.3);
        play('s_biss', { at: maul, vol: 0.7, rate: rand(0.8, 1.1), delay: 0.3 }); R.buzz(0.4, 40); if (Math.random() < 0.5) fx.sparks(maul, 6, 0.03, 0.6, 2); } }
      text.set(`${n} ${n === 1 ? 'Schaufel' : 'Schaufeln'} (${max(0, Math.ceil(11 - t))})`); return t > 11;
    }); b.scope.offs.delete(los); R.busy = false; const hoch = o.position.y; await b.scope.tween(0.5, k => { o.position.y = lerp(hoch, -4, k); }); S.ende(); return n;
  }, async () => { await b.scope.wait(12); return Math.round(rand(4, 7) + koennen() * 5); });
  const L = beste(b, r), m = max(...L.map(x => x[1])); for (const [i, n] of L) { if (n < 4) { b.wort(i, 'Ausgespuckt'); await b.leben(i, -10); } else b.geld(i, n === m ? 12 : Math.floor(n / 2)); }
}
const UMKEHR = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.25, PI, 0));

// --- Mutprobe an der Notbremse ---
async function notbremse(b) {
  const v0 = b.rng.range(10, 13.5), a0 = b.rng.range(0.6, 2.6), D0 = 62; await b.riesig(false); await b.ansage('Mutprobe', 'Der Nachtexpress rast auf dich zu. Zieh die Notbremse so spät wie möglich.', 2.5); const r = await b.jeder(async i => {
    const S = buehne(b), w = b.wagen[i], x0 = w.seite(i), z = S.dazu(new Zug(), w), k = S.dazu(new THREE.Group(), w), g = make('es_bremsgriff'), text = tipp(b, S, rig.xr ? 'Greif den Hebel und zieh ihn' : 'Klick auf den Hebel'), f = v3(); k.add(make('es_notbremse'), g); g.position.set(0, 0, 0.04);
      k.position.set(x0 + 0.32, 1.36, -0.56); k.rotation.set(-0.1, -0.35, 0); k.scale.setScalar(0.8); for (const x of [z.tender, z.flach, z.post]) x.visible = false; z.wut = 1;
    const ton = play('k_endstation_fahrt', { at: w.mitte(1), vol: 1, ref: 8, loop: true, rate: 0.8 }), ab = b.scope.onStop(() => ton.stop()); play('k_endstation_pfiff', { at: w.mitte(2), vol: 0.7, rate: 0.7 }); let d = D0, v = v0, zug = 0, t = 0, erg = null, quiet = false;
    await b.scope.until(() => {
      const dt = min(W.dt, 0.05); t += dt; if (!zug) { v += a0 * dt; k.updateMatrixWorld(true); g.getWorldPosition(A); const h = greift(b, A, 0.17);
        if (h) { zug = 0.01; h.buzz(1, 200); play('k_endstation_hebel', { at: A, vol: 1 }); play('s_bremse', { at: w.mitte(1), vol: 1, rate: 0.9 }); text.set(''); } } else { zug = min(1, zug + dt * 5); g.position.y = -0.09 * zug; v = max(0, v - 26 * dt);
        if (!quiet && v > 0) for (const s of [1, -1]) fx.sparks(z.lok.localToWorld(A.set(s, 0.2, 3)), 2, 0.05, 0.4, 5); }
      d -= v * dt; const p = w.localToWorld(f.set(0, 0, -(d + 1.9 + 5))); z.lok.position.set(0, b.bahn.flaeche(p.x, p.z, w.position.y + 1.4) - w.position.y - 0.05, -(d + 1.9 + 5)); z.lok.rotation.set(0, 0, 0.012 * sin(t * 21) * min(1, v / 8)); z.d += v * dt; z.v = v; z.leb(dt, rig.head);
        ton.rate(0.9 + v / 40); ton.move(z.lok.getWorldPosition(A));
      if (d <= 0) { erg = 0; return true; } if (zug && v === 0) { erg = Math.round(d * 10); return true; } return t > 12;
    }); ton.stop(); b.scope.offs.delete(ab); const m = erg ?? 500; if (erg === 0) { play('k_endstation_biss', { vol: 1 }); for (const h of rig.hands) h.buzz(1, 500); fx.blood(rig.head.clone().add(v3(0, -0.2, 0)), 34, 0.05); await rig.iris(b.scope, false, 0.1); z.visible = false;
      await b.scope.wait(0.7); await rig.iris(b.scope, true, 0.4); } else { text.set(`${(m / 10).toFixed(1).replace('.', ',')} Meter`); play('dampf', { at: w.mitte(1), vol: 0.8 });
      for (let q = 0; q < 6; q++) fx.smoke(z.lok.localToWorld(A.set(rand(-1.4, 1.4), 0.6, 5)), B.set(rand(-1, 1), 0.6, 0), 0.8, 1.4, 0.9, 0.7); await b.scope.wait(1.7); }
    S.ende(); return erg === 0 ? -1 : m;
  }, async () => { await b.scope.wait(7); const q = koennen(); return Math.random() > 0.72 + q * 0.2 ? -1 : Math.round(rand(8, 150 * (1.25 - q))); });
  const L = b.gruppen.map(i => { const T = b.team(i).map(j => r[j]).filter(x => x > 0); return [i, T.length ? min(...T) : -1]; }), S = L.filter(x => x[1] > 0).sort((p, q) => p[1] - q[1]);
    if (S[0]) { b.geld(S[0][0], 14); if (S[1]) b.geld(S[1][0], 5); } for (const [i, m] of L) if (m < 0) await b.leben(i, -18); await b.scope.wait(0.4); if (S[0]) await b.ansage('Mutprobe', `${b.name(S[0][0])}: ${(S[0][1] / 10).toFixed(1).replace('.', ',')} Meter vor der Nase`, 1.6);
}

// --- Postraub ---
async function postraub(b, i) {
  await b.riesig(false); const s = b.team(i)[0], w = b.wagen[i], S = buehne(b), g = S.dazu(new THREE.Group(), W.scene), N = 6, a = w.rotation.y, m = w.localToWorld(v3(0, 0, -13.5)), quer = v3(cos(a), 0, -sin(a)), wag = make('es_postwagen'); wag.rotation.y = PI / 2; g.add(wag); g.rotation.y = a;
    const O = Array.from({ length: N }, (_, k) => { const o = new THREE.Group(), q = make('es_postsack'); q.scale.setScalar(1.35); o.add(q); g.add(o); return { o, k, da: true, ab: b.huelle.dazu(o, SACK, { ziel: 'es_sack' + k }) }; }); for (const x of O) S.dazu(() => x.ab()); S.dazu(b.huelle.dazu(wag, 'es_postwagen'));
  const stell = () => { const t = net.now(), p = 7.5 * sin(t * 0.52); g.position.copy(m).addScaledVector(quer, p); g.position.y = b.bahn.flaeche(g.position.x, g.position.z, w.position.y + 1.5) - 0.1;
    for (const x of O) { const k = x.k; x.o.position.set(-3 + k * 1.2, k % 2 ? 3.5 + 0.9 * abs(sin(t * 1.5 + k)) : 1.9 + 0.25 * sin(t * 2.1 + k), k % 2 ? 0 : 1.85); x.o.rotation.y = 0.7 * sin(t * 1.2 + k); x.o.visible = x.da; } g.updateMatrixWorld(true); }; stell(); S.dazu(b.scope.tick(stell));
  b.K.sack = (ziel, p) => { const x = O[+ziel.slice(7)]; if (!x?.da) return; x.da = false; x.ab(); const q = x.o.getWorldPosition(v3()).add(v3(0, 0.4, 0)); fx.fetzen(q, 8, q.y - 2); fx.puff(q, 10, 0.5); fx.fly('muenze', q, w.mitte(1.4), 4, 0.24, 1, 1);
    play('s_schlag', { at: p ?? q, vol: 0.6, rate: 1.3 }); }; S.dazu(() => { b.K.sack = null; });
  await b.ansage('Postraub', `${b.name(i)} hat 8 Schuss. Jeder Postsack bringt 4 Münzen.`, 2.1); const r = await einsatz(b, s, 'pistole', { n: 8, max: 17, marken: false, ziele: O.map(x => () => (x.da ? x : O.find(y => y.da) ?? x).o.getWorldPosition(v3()).add(v3(0, 0.45, 0))) }),
    n = new Set(r.Z).size; await b.scope.wait(0.5); S.ende(); if (n) b.geld(i, 4 * n); await b.ansage(n ? `${n} ${n === 1 ? 'Sack' : 'Säcke'} erbeutet` : 'Nichts erbeutet', n ? `${4 * n} Münzen aus fremden Briefen` : 'Die Post kommt pünktlich an', 1.6);
}
const SACK = new THREE.SphereGeometry(0.55, 10, 8).translate(0, 0.5, 0);

// --- Dampf aus dem Kessel: Einer wird verbrüht, sein Wagen dreht am Ventil dagegen ---
async function dampf(b, i) {
  await b.riesig(false); const j = await b.waehle(i, 'Kesselventil', 'Wem lässt du heißen Dampf unter den Wagen?'); if (j === undefined || j === null || j < 0) return; const w = b.wagen[j], T = 6.5, t0 = W.t; b.ruf('Heißer Dampf', `${b.name(j)}: Dreh das Ventil zu`, 2);
  play('dampf', { at: w.mitte(0.5), vol: 1, ref: 7 }); let an = true, tk = 0; const off = b.scope.tick(() => { if (!an || (tk -= W.dt) > 0) return; tk = 0.05; const e = Math.random() < 0.5 ? 1 : -1; w.localToWorld(A.set(e * 0.85, 0.25, rand(-1.5, 1.5)));
    B.set(e * rand(0.5, 1.6), rand(1.5, 3.4), rand(-0.4, 0.4)); fx.smoke(A, B, rand(0.4, 0.8), rand(0.8, 1.4), 0.95, 0.75); });
  const n = await b.entscheid(j, async (k, zu) => {
    const S = buehne(b), x0 = w.seite(k), rad = S.dazu(make('es_rad'), w), m = S.dazu(make('es_manometer'), w), nadel = body(new THREE.BoxGeometry(0.012, 0.2, 0.01).translate(0, 0.08, 0), 0.03, { line: 0 }),
      text = tipp(b, S, rig.xr ? 'Greif das Rad und dreh es' : 'Halt die Maus am Rad und kreise'); m.add(nadel); nadel.position.z = 0.05; m.position.set(x0 - 0.32, 1.5, -0.68); rad.scale.setScalar(0.24); rad.rotation.set(0, -PI / 2, 0, 'YXZ'); rad.position.set(x0 + 0.05, 1.2, -0.52); let um = 0, alt = null, dreh = 0;
    await b.scope.until(() => {
      const c = rad.getWorldPosition(A).clone(), h = haelt(b, c, 0.34), t = W.t - t0; if (h) { let a;
        if (rig.xr) { const l = w.worldToLocal(B.copy(h.palm)); a = Math.atan2(l.y - rad.position.y, l.x - rad.position.x); } else { const q = B.copy(c).project(rig.cam); a = Math.atan2(rig.mouse.y - q.y, (rig.mouse.x - q.x) * rig.cam.aspect); } if (alt !== null) { let d = a - alt;
        d = Math.atan2(sin(d), cos(d)); if (abs(d) < 1.2) { um += abs(d) / (2 * PI); dreh += d; if (Math.floor(um * 8) !== Math.floor((um - abs(d) / (2 * PI)) * 8)) { h.buzz(0.4, 20); play('knarz', { at: c, vol: 0.25, rate: 1.4 }); } } } alt = a; } else alt = null;
      rad.rotation.x = dreh; nadel.rotation.z = -2.2 + 4.4 * clamp(um / 4) + 0.05 * sin(t * 30); if (zu?.()) return true; return um >= 4 || t > T;
    }); text.set(um >= 4 ? 'Zu!' : 'Zu spät'); if (um >= 4) play('richtig', { vol: 0.5 }); await b.scope.wait(0.5); S.ende(); return min(4, Math.floor(um));
  }, async () => { await b.scope.wait(5.2); return Math.round(clamp(koennen() * 4 + rand(-1.4, 1), 0, 4)); }); an = false; off(); const q = n | 0; if (q >= 4) { b.wort(j, 'Ventil zu'); await b.scope.wait(0.8); } else { b.schrei(j); await b.leben(j, -6 * (4 - q), i); }
}

// --- Greifkran aus dem Nachthimmel ---
async function kran(b, i) {
  await b.riesig(false); const L = b.andere(i), f = b.P[i].feld, K = b.K.HALT.K.f, vor = (() => { let x = f; for (let q = 0; q < 6; q++) { const N = b.bahn.weiter(x); x = N.map(n => n.feld).sort((p, q) => b.bahn.schritte(p, b.bahn.sternfeld) - b.bahn.schritte(q, b.bahn.sternfeld))[0]; } return x; })();
  const n = await b.wahl(i, 'Der Greifkran', 'Er hebt einen Wagen hoch und setzt ihn woanders ab.', [['Mich selbst', '6 Felder weiter, Richtung Stern'], ...L.map(j => [b.name(j), `Zum Kohlenhof, 8 Münzen fallen dir zu`])], () => Math.random() < 0.4 ? 0 : 1 + Math.floor(rand(0, L.length)),
    { def: 0 }), j = n > 0 ? L[n - 1] : i, ziel = n > 0 ? K : vor, w = b.wagen[j], ich = b.mein(j) && !b.riese, S = buehne(b), g = S.dazu(new THREE.Group(), W.scene), H = [0, 1].map(k => { const m = make('es_greifer'); m.rotation.y = k * PI; g.add(m); return m; }),
    tau = body(new THREE.CylinderGeometry(0.06, 0.06, 40, 7).translate(0, 20, 0), 0.05), p = w.position.clone(); g.add(tau); g.scale.setScalar(1.75);
  const zange = q => { H[0].rotation.z = q; H[1].rotation.z = q; }; zange(0.7); g.rotation.y = w.rotation.y + PI / 2; play('k_endstation_dreh', { at: w.mitte(6), vol: 0.9, ref: 9 }); await b.scope.tween(1.5, k => { g.position.set(p.x, p.y + lerp(24, 3.2, k), p.z); });
    play('metall', { at: w.mitte(1.5), vol: 0.9, ref: 6 }); fx.sparks(w.mitte(1.4), 16, 0.05, 0.7, 4); await b.scope.tween(0.25, k => zange(lerp(0.7, 0.05, k))); b.schrei(j);
  const heb = b.scope.tween(2.3, k => { const y = 6.2 * k * k; w.position.set(p.x + 0.2 * sin(k * 9) * k, p.y + y, p.z); w.rotation.z = 0; w.updateMatrixWorld(true); g.position.set(w.position.x, w.position.y + 3.2, w.position.z); }, x => x); if (ich) await b.scope.wait(1.75).then(() => rig.iris(b.scope, false, 0.35)); await heb;
  b.P[j].feld = ziel; w.stell(ziel); const z = w.position.clone(); g.position.set(z.x, z.y + 3.2, z.z); if (!ich) await b.scope.tween(1.3, k => { w.position.set(z.x, z.y + 7 * (1 - k), z.z); w.updateMatrixWorld(true); g.position.y = w.position.y + 3.2; }); w.stell(ziel);
    play('s_schlag', { at: z, vol: 0.9, ref: 6, rate: 0.7 }); fx.puff(w.mitte(0.3), 16, 0.7); zange(0.7); if (ich) await rig.iris(b.scope, true, 0.35);
  await b.scope.tween(1, k => { g.position.y = z.y + 3.2 + 22 * k * k; }, x => x); S.ende(); b.neu = true; if (j !== i) { const m = -b.geld(j, -8); if (m) b.geld(i, m); await b.leben(j, -6, i); }
}

// --- Blinder Passagier ---
async function passagier(b) {
  await b.riesig(false); await b.ansage('Blinde Passagiere', 'An deinem Wagen hängt einer. Dreh dich um und hau ihm auf die Finger.', 2.4); const r = await b.jeder(async i => {
    const S = buehne(b), w = b.wagen[i], x0 = w.seite(i), m = S.dazu(make('es_passagier'), w), PL = [[0, 0.62, 1.25, PI], [-1.02, 0.66, 0.05, PI / 2], [1.02, 0.66, 0.05, -PI / 2], [x0 * 0.5, 0.62, 1.25, PI]].map(q => ({ p: v3(q[0], q[1], q[2]), ry: q[3] })), text = tipp(b, S, '');
      let n = 0, t = 0, wo = 0, seit = 0, hoch = 0, weh = 0; m.scale.setScalar(0.95);
    await b.scope.until(() => {
      const dt = W.dt; t += dt; seit += dt; weh = damp(weh, 0, 4, dt); const q = PL[wo], da = seit > 0.35 && seit < 2.3; hoch = damp(hoch, da ? 1 : 0, 9, dt); m.position.copy(q.p); m.position.y = q.p.y - 1.15 * (1 - hoch);
        m.rotation.set(0.25 * weh + 0.06 * sin(t * 5), q.ry + 0.1 * sin(t * 3), 0.1 * sin(t * 4)); m.scale.set(0.95, 0.95 * (1 - 0.25 * weh), 0.95); m.updateMatrixWorld(true); m.localToWorld(A.set(0, 0.62, 0.16));
      if (seit > 2.7) { wo = (wo + 1 + Math.floor(rand(0, 3))) % 4; seit = 0; play('s_lach', { at: w.localToWorld(PL[wo].p.clone()), vol: 0.6, rate: 1.5, ref: 2 }); }
      if (da && hoch > 0.6 && weh < 0.3) { const h = rig.hands.find(h => h.active && (rig.xr ? min(h.palm.distanceTo(A), h.tip.distanceTo(A)) < 0.27 && (h.vel.length() > 0.5 || h.anyDown) : h.anyDown && b._nah(h, A, 0.5)));
        if (h) { n++; weh = 1; seit = 2.32; h.buzz(1, 90); play('s_schlag', { at: A, vol: 0.8, rate: 1.2 }); play('s_kreisch', { at: A, vol: 0.6, rate: 1.4 }); fx.blood(A.clone(), 9, 0.03); } }
      text.set(`${da ? ['Hinten', 'Links', 'Rechts', 'Hinten'][wo] + '! ' : ''}${n} von 4 (${max(0, Math.ceil(12 - t))})`); return n >= 4 || t > 12;
    }); if (n >= 4) { const a = m.position.clone(), d = v3(a.x || 0.3, 0, a.z).normalize(); await b.scope.tween(0.6, k => { m.position.copy(a).addScaledVector(d, 6 * k).setY(a.y + 5 * k * (1 - k) - 1.5 * k); m.rotation.x = k * 7; }, x => x); } S.ende(); return n;
  }, async () => { await b.scope.wait(10.5); return clamp(Math.round(koennen() * 4 + rand(-1, 1.2)), 0, 4); });
  for (const [i, n] of beste(b, r)) if (n >= 4) b.geld(i, 9); else { b.wort(i, 'Ausgeraubt'); b.geld(i, -2 * (4 - n), true); } await b.scope.wait(0.7);
}

// --- Die toten Loks pfeifen ---
async function ohren(b) {
  const P = [1.8, 5.4 + b.rng.range(-0.6, 0.8), 9.3 + b.rng.range(-0.7, 0.8)]; await b.riesig(false); await b.ansage('Totenpfiff', 'Fang Münzen. Holen die Loks Luft, halt dir beide Ohren zu.', 2.4); const r = await b.jeder(async i => {
    const S = buehne(b), w = b.wagen[i], x0 = w.seite(i), text = tipp(b, S, ''), M = []; let t = 0, k = 0, weg = 0, geld = 0, neu = 0.4, war = -1;
      const ohr = v3(), zu = () => { if (!rig.xr) return rig.keys.has('Space') || rig.mouse.r; const q = rig.cam.getWorldQuaternion(QQ); return [1, -1].every(s => { ohr.set(s * 0.09, -0.02, 0.03).applyQuaternion(q).add(rig.head); return rig.hands.some(h => h.active && min(h.palm.distanceTo(ohr), h.pos.distanceTo(ohr)) < 0.22); }); };
    await b.scope.until(() => {
      const dt = W.dt; t += dt; const p = P[k]; if (p !== undefined) { if (t > p - 1.1 && war < k) { war = k; play('heuler', { at: w.localToWorld(v3(0, 3, -9)), vol: 0.5, rate: 0.6, ref: 8 }); } if (t > p) { const gut = zu(); play('k_endstation_pfiff', { vol: gut ? 0.25 : 1, rate: 0.55 });
        if (!gut) { weg++; for (const h of rig.hands) h.buzz(1, 300); for (const s of [1, -1]) fx.blood(rig.head.clone().add(v3(s * 0.12, -0.1, 0).applyQuaternion(rig.cam.getWorldQuaternion(QQ))), 8, 0.025); } else play('richtig', { vol: 0.35 }); k++; } }
      text.set(p !== undefined && t > p - 1.1 ? rig.xr ? 'Ohren zu!' : 'Ohren zu! Leertaste halten' : `${geld} Münzen`); if ((neu -= dt) < 0 && t < 10.4) { neu = 0.62; const m = S.dazu(make('muenze~'), w); m.scale.setScalar(0.13); m.position.set(x0 + rand(-0.42, 0.42), 1.95, rand(-0.62, -0.42)); m.v = -rand(0.28, 0.5); M.push(m); }
      const taub = !rig.xr && zu(); for (let q = M.length - 1; q >= 0; q--) { const m = M[q]; m.position.y += m.v * dt; m.rotation.y += dt * 4; m.getWorldPosition(A);
        if (!taub && rig.hands.some(h => h.active && b._nah(h, A, 0.13))) { geld++; play('muenze', { at: A, vol: 0.4 }); m.removeFromParent(); M.splice(q, 1); } else if (m.position.y < 0.75) { m.removeFromParent(); M.splice(q, 1); } } return t > 11.2;
    }); S.ende(); return weg * 100 + min(99, geld);
  }, async () => { await b.scope.wait(11.2); let n = 0; for (let k = 0; k < 3; k++) if (Math.random() > koennen() + 0.12) n++; return n * 100 + Math.round(rand(3, 7) + koennen() * 4); });
  for (const i of b.gruppen) { const R = b.team(i).map(j => r[j] | 0), g = max(...R.map(x => x % 100)), n = min(...R.map(x => Math.floor(x / 100))); if (g) b.geld(i, min(12, g)); if (n) await b.leben(i, -9 * n); }
}
const QQ = new THREE.Quaternion();

// --- Geisterzug: selten und riesig ---
/** Geisterhaut: Die Ränder leuchten weiß, die Fläche bleibt durchsichtig */
const geisterhaut = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uA: { value: 1 } },
  vertexShader: 'attribute vec4 aN; varying vec3 n, v; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); v = -p.xyz; n = normalMatrix * aN.xyz; gl_Position = projectionMatrix * p; }',
  fragmentShader: 'varying vec3 n, v; uniform float uA; void main(){ float r = smoothstep(0.08, 0.92, 1.0 - abs(dot(normalize(n), normalize(v)))); gl_FragColor = vec4(vec3(mix(0.55, 1.0, r)), uA * mix(0.3, 0.97, r)); }' });
const TIEFE = new THREE.MeshBasicMaterial({ colorWrite: false });
/** Körper aus Geisterhaut. Zuerst wird nur die Tiefe gezeichnet, damit innen nichts durcheinanderläuft */
const geist = (id, haut) => { const g = new THREE.Group(), x = make(id, { line: false }).geometry, t = new THREE.Mesh(x, TIEFE), h = new THREE.Mesh(x, haut); t.renderOrder = 9; h.renderOrder = 10; for (const m of [t, h]) { m.userData.noShadow = true; m.frustumCulled = false; } g.add(t, h); return g; };
async function geisterzug(b, i) {
  const S = buehne(b), haut = geisterhaut(), gross = geisterhaut(), O = b.gruppen.filter(j => b.bahn.felder[b.P[j].feld].art === 'u'); S.dazu(() => { haut.dispose(); gross.dispose(); });
  const G = [['w', 'so', 'e', 'no'], ['w', 'si', 'e', 'ni']].map((T, n) => {
    const weg = new Fahrweg([...T, ...T]), W_ = [['es_lok~', 5, 3.1], ['es_tender~', 12.6, 1.8], ...[0, 1, 2, 3].map(k => ['es_postwagen~', 21 + k * 8.6, 2.7])].map(([id, ab, achs]) => { const m = geist(id, haut); m.ab = ab; m.achs = achs; m.visible = false; S.dazu(m, W.scene); return m; });
    return { weg, W_, n, L: weg.L / 2 };
  });
  // Die große Lok kommt vom Horizont, reißt das Maul auf und fährt mitten durch den Betrachter
  const lok = S.dazu(new THREE.Group(), W.scene), kiefer = geist('es_lok_kiefer', gross), auge = ink({ tint: 1.15, line: 0 }); kiefer.position.copy(point('es_lok', 'kiefer')); lok.add(geist('es_lok~', gross), kiefer);
    for (const s of ['augeL', 'augeR']) { const a = new THREE.Mesh(make('es_lok_auge', { line: false }).geometry, auge); a.position.copy(point('es_lok', s)); a.scale.setScalar(1.05); a.userData.noShadow = true; lok.add(a); }
  for (const [k, id] of ['es_tender~', 'es_postwagen~', 'es_postwagen~'].entries()) { const m = geist(id, gross); m.position.z = -7.6 - k * 8.4; lok.add(m); } lok.visible = false; lok.scale.setScalar(7);
  await b.riesig(true); const ton = play('k_endstation_fahrt', { vol: 0.8, loop: true, rate: 1.25 }); S.dazu(() => ton.stop()); play('k_endstation_pfiff', { vol: 0.9, rate: 0.5 }); play('donner', { vol: 0.8 }); b.ruf('Der Geisterzug', 'Er fährt auf allen Gleisen zugleich. Kein Übergang ist sicher.', 3.4);
  const kopf = rig.head.clone(), fl = v3(-sin(rig.yaw), 0, -cos(rig.yaw)), hoehe = kopf.y - 2.7 * 7; let q = 0, heul = false; const weh = new Set();
  await b.scope.tween(9.5, k => {
    haut.uniforms.uA.value = clamp(k * 12) * clamp((1 - k) * 8); for (const g of G) {
      const d = 40 + k * g.L * 1.35 + g.n * g.L * 0.5; for (const m of g.W_) { m.visible = k > 0.005 && k < 0.995; g.weg.ort((d - m.ab + m.achs) % g.L, A); g.weg.ort((d - m.ab - m.achs + g.L) % g.L, B); m.position.lerpVectors(A, B, 0.5); m.position.y += 0.7 + 0.3 * sin(k * 40 + m.ab);
        m.rotation.set(-Math.atan2(A.y - B.y, 6), Math.atan2(A.x - B.x, A.z - B.z), 0, 'YXZ'); m.scale.setScalar(1.5); }
      for (const j of O) if (!weh.has(j) && g.W_[0].position.distanceTo(b.wagen[j].position) < 9) { weh.add(j); fx.blood(b.wagen[j].mitte(1.2), 40, 0.12); play('k_endstation_biss', { at: b.wagen[j].position, vol: 1, ref: 30 }); }
    }
    const e = clamp((k - 0.34) / 0.62); lok.visible = e > 0 && e < 1 && b.riese; if (e > 0 && !heul) { heul = true; play('k_endstation_pfiff', { vol: 1, rate: 0.36 }); } const weit = lerp(230, -260, e ** 1.7); lok.position.copy(kopf).addScaledVector(fl, weit);
      lok.position.y = lerp(-26, hoehe, clamp(e * 2.6) ** 0.6); lok.rotation.y = Math.atan2(-fl.x, -fl.z); kiefer.rotation.x = 0.15 + 0.6 * clamp((e - 0.25) * 2.4); gross.uniforms.uA.value = clamp(e * 5) * clamp((1 - e) * 4);
    if ((q -= W.dt) < 0 && lok.visible) { q = 0.06; fx.smoke(A.copy(lok.position).add(v3(rand(-12, 12), rand(0, 8), rand(-9, 9))), B.set(rand(-3, 3), 4, rand(-3, 3)), rand(9, 15), 1.7, 0.92, 0.4); }
  }, x => x); S.ende(); for (const j of O) await b.leben(j, -25);
  if (O.length) { b.geld(i, 5); await b.ansage('Nur kalte Luft', `${O.length === 1 ? 'Einer stand' : O.length + ' standen'} im Weg`, 1.4); } else { for (const j of b.gruppen) b.geld(j, 4); await b.ansage('Nur kalte Luft', 'Niemand stand im Weg. Aus dem Zug fallen Münzen für alle.', 1.8); } await b.riesig(false);
}

async function mission(b, i) { await b.ansage('Bahnhofsmission', 'Heiße Suppe und saubere Verbände', 1.8); play('s_klingel', { at: b.wagen[i].mitte(1.5), vol: 0.5 }); await b.leben(i, 30); b.wort(i, '+30 Leben'); await b.scope.wait(0.9); }

export const EREIGNISSE = {
  fahrkarte: { titel: 'Fahrkartenkontrolle', lauf: fahrkarte }, koffer: { titel: 'Kofferlawine', lauf: koffer }, kohle: { titel: 'Kohle schaufeln', lauf: kohle }, notbremse: { titel: 'Mutprobe an der Notbremse', lauf: notbremse },
  postraub: { titel: 'Postraub', lauf: postraub }, dampf: { titel: 'Kesselventil', lauf: dampf }, kran: { titel: 'Der Greifkran', lauf: kran }, passagier: { titel: 'Blinde Passagiere', lauf: passagier }, ohren: { titel: 'Totenpfiff', lauf: ohren },
    geisterzug: { titel: 'Der Geisterzug', lauf: geisterzug }, mission: { titel: 'Bahnhofsmission', lauf: mission },
};
export const MELDUNGEN = [
  ['es_dampf', 'Volldampf', 'Zwei Runden lang fährt der Nachtexpress nach jedem Zug eine Station weiter', 2, async b => { b.K.z.rot = 1; }],
  ['es_streik', 'Streik im Stellwerk', 'Zwei Runden lang klemmen alle Hebel, und die Weichen stellen sich selbst', 2, async b => { b.K.z.wS = b.rng.int(0, 1); b.K.z.wN = b.rng.int(0, 1); }],
  ['es_frei', 'Freifahrt', 'Zwei Runden lang kostet der Nachtexpress an keinem Bahnsteig etwas', 2, async () => {}],
];

/** Auf dem Übergang, wenn der Zug kommt: Hebel der Draisine auf und ab pumpen. Liefert, ob der Wagen noch wegkommt */
export async function pumpen(b, j, zu) {
  const S = buehne(b), w = b.wagen[j], x0 = w.seite(j), h = S.dazu(make('es_wippe'), w), text = tipp(b, S, ''), T = 6, N = 8, t0 = W.t; h.rotation.y = 0; h.position.set(x0, 1.08, -1.35); h.scale.setScalar(0.92); play('k_endstation_pfiff', { at: b.K.zug.nase(v3()), vol: 0.8, ref: 14, rate: 0.75 }); let n = 0, seite = 0, k = 0;
  await b.scope.until(() => {
    const t = W.t - t0; let y = null; if (rig.xr) { h.updateMatrixWorld(true); const l = rig.hands.filter(q => q.active && q.any).map(q => w.worldToLocal(A.copy(q.palm)).clone()).filter(p => abs(p.x - x0) < 0.62 && p.z < 0 && p.z > -0.95);
      if (l.length) y = (l.reduce((a, p) => a + p.y, 0) / l.length - 1.12) / 0.17; } else { const W_ = rig.keys.has('KeyW') || rig.keys.has('ArrowUp'), S_ = rig.keys.has('KeyS') || rig.keys.has('ArrowDown'); y = W_ ? 1 : S_ ? -1 : clamp(rig.mouse.y * 3.2, -1, 1); }
    if (y !== null) k = damp(k, clamp(y, -1, 1), 22, W.dt); h.rotation.x = -k * 0.24; const s = k > 0.55 ? 1 : k < -0.55 ? -1 : 0; if (s && s !== seite) { seite = s; n++; for (const q of rig.hands) q.buzz(0.5, 40); play('quietsch', { at: w.mitte(1), vol: 0.4, rate: 0.9 + n * 0.05 }); fx.puff(w.mitte(0.2), 3, 0.3); }
    text.set(`${rig.xr ? 'Pack den Hebel und pump' : 'Maus auf und ab'}: ${min(n, N)} von ${N}\nDer Zug kommt (${max(0, Math.ceil(T - t))})`); return n >= N || t > T || zu?.();
  }); if (n >= N) play('richtig', { vol: 0.5 }); S.ende(); return n >= N;
}

/** Zu Beginn: Der Nachtexpress dreht einmal seine Runde, von oben gesehen */
export async function vorstellung(K, b) {
  await b.riesig(true); play('k_endstation_gong', { vol: 0.6 }); b.ruf('Der Nachtexpress', 'Er fährt nach jedem zweiten Zug eine Station weiter. Wer auf dem Übergang steht, wird überfahren.', 6.2); await b.scope.wait(0.8); K.z.rot = 1; await b.scope.wait(0.9); await K.zugfahrt(b, 'H').fertig; K.z.rot = 0;
  await b.ansage('Bahnsteige und Hebel', 'Am Bahnsteig fährst du mit. An den Hebeln stellst du ihm die Weichen.', 2.8); await b.riesig(false);
}

