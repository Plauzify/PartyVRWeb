// Rauchzwang: Wer drei Runden lang nicht am Joint gezogen hat, bekommt am Wagen Besuch, der erst geht, wenn geraucht ist.
// Zehn Varianten, ausgewürfelt mit brett.rng, also überall gleich. Alles hängt im Wagen (Fahrtrichtung -z) und räumt sich am Ende selbst weg.
// Ablauf: kommen (1,7 s), anbieten, ab 6 s drängen, ab 14 s bedrohlich, nach 25 s wird der Rauch ins Gesicht geblasen. Das Ergebnis kommt über net.ask.
import * as THREE from 'three';
import { W, Scope, v3, clamp, damp, lerp, rand, ease } from '../kern/welt.js';
import { make, raw, point, info } from '../kern/modelle.js';
import { ink } from '../kern/tusche.js';
import { HandModel } from '../kern/hand.js';
import { Label } from '../kern/text.js';
import { play } from '../kern/ton.js';
import { fx } from '../kern/effekte.js';
import { rig } from '../kern/rig.js';
import { FINGER, belt, breath, jointModel, lighterModel } from '../kern/guertel.js';
import { trip } from '../kern/trip.js';
import { net } from '../netz/netz.js';
import { leute } from '../figuren/leute.js';

const FRIST = 25, TAU = Math.PI * 2, Y = v3(0, 1, 0), sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, sin = Math.sin, cos = Math.cos;
const A = v3(), B = v3(), C = v3(), D = v3(), Q = new THREE.Quaternion(), M = new THREE.Matrix4();

/** Weicher Schlauch im Tusche-Format: n Ringe zu je seg Punkten, jedes Bild neu gelegt. radius(u), flach: [breit, dick] */
class Schlauch {
  constructor(n, seg, radius, o = {}) {
    this.n = n; this.seg = seg; this.r = radius; this.fl = o.flach ?? [1, 1]; const N = n * (seg + 1), pos = new Array(N * 3).fill(0), nrm = [], ix = []; for (let i = 0; i < N; i++) nrm.push(0, 1, 0); for (let i = 1; i < n; i++) for (let j = 0; j < seg; j++) { const q = (i - 1) * (seg + 1) + j, r = q + seg + 1; ix.push(q, r, q + 1, q + 1, r, r + 1); }
    this.g = raw(pos, nrm, ix, o.ton ?? 0.42, null, o.linie ?? 1); const c = this.g.attributes.aC.array; for (let i = 0; i < N; i++) { c[i * 4 + 2] = (o.glanz ?? 0.4) * 255; if (o.ringe && Math.floor(i / (seg + 1)) % 2) c[i * 4] = o.ringe * 255; } this.m = new THREE.Mesh(this.g, ink()); const l = new THREE.Mesh(this.g, ink({ outline: true })); this.m.add(l);
      this.m.frustumCulled = l.frustumCulled = false; this.m.userData.own = l.userData.own = true; this.p = Array.from({ length: n }, () => v3());
  }
  /** f(u, ziel) liefert den Ort für u = 0…1 */
  lege(f, up = Y) {
    const { n, seg, p } = this, P = this.g.attributes.position.array, N1 = this.g.attributes.aN.array, H = this.g.attributes.aH.array; for (let i = 0; i < n; i++) f(i / (n - 1), p[i]); const X = C.copy(up);
    for (let i = 0; i < n; i++) { A.subVectors(p[Math.min(n - 1, i + 1)], p[Math.max(0, i - 1)]).normalize(); if (Math.abs(A.dot(X)) > 0.97) X.set(A.y, A.z, A.x); B.crossVectors(A, X).normalize(); X.crossVectors(B, A).normalize(); const r = this.r(i / (n - 1));
      for (let j = 0; j <= seg; j++) { const a = j / seg * TAU, c = cos(a), s = sin(a), q = i * (seg + 1) + j; D.set(0, 0, 0).addScaledVector(B, c / this.fl[0]).addScaledVector(X, s / this.fl[1]).normalize(); for (const [k, x] of [[0, 'x'], [1, 'y'], [2, 'z']]) { P[q * 3 + k] = p[i][x] + (B[x] * c * this.fl[0] + X[x] * s * this.fl[1]) * r; N1[q * 4 + k] = H[q * 4 + k] = D[x] * 127; } } }
    for (const k of ['position', 'aN', 'aH']) this.g.attributes[k].needsUpdate = true;
  }
}
/** Kurve durch vier Stützen */
const bogen = (a, b, c, d) => (u, o) => { const v = 1 - u; return o.set(0, 0, 0).addScaledVector(a, v * v * v).addScaledVector(b, 3 * v * v * u).addScaledVector(c, 3 * v * u * u).addScaledVector(d, u * u * u); };
/** Arm aus zwei Gliedern (hängen nach -y, 1 lang) und einer Hand, die im Ursprung greift */
class Arm {
  constructor(root, o) { this.o = { l1: 0.34, l2: 0.34, dick: 0.4, gr: 1, hand: 'z_khand', glied: 'rt_glied', ...o }; const g = () => { const m = make(this.o.glied); root.add(m); return m; }; this.a = g(); this.b = g(); this.h = make(this.o.hand); this.h.scale.setScalar(this.o.gr); root.add(this.h); }
  zeig(an) { this.a.visible = this.b.visible = this.h.visible = an; }
  /** Schulter S, Griffpunkt H, Ellbogen drückt nach pol. dreh rollt die Hand um ihre Achse */
  setz(S, H, pol, dreh = 0) {
    const { l1, l2, dick, gr } = this.o, hl = 0.155 * gr, d = v3().subVectors(H, S), L = clamp(d.length(), 0.05, 9), max = (l1 + l2) * 0.995, k = Math.max(1, (L - hl * 0.9) / max), a = l1 * k, b = l2 * k; d.normalize(); const wr = v3().copy(H), E = v3(); // zu weit weg: der Arm wird unheimlich lang
    for (let i = 0; i < 2; i++) { const w = v3().subVectors(wr, S), l = clamp(w.length(), 0.04, a + b), n = w.normalize(), c = clamp((a * a + l * l - b * b) / (2 * a * l), -1, 1), po = v3().copy(pol).addScaledVector(n, -pol.dot(n)).normalize(); E.copy(S).addScaledVector(n, c * a).addScaledVector(po, Math.sqrt(1 - c * c) * a); wr.copy(H).addScaledVector(v3().subVectors(E, H).normalize(), hl); }
    const leg = (m, p, q) => { const w = v3().subVectors(q, p), l = w.length(); m.position.copy(p); m.quaternion.setFromUnitVectors(v3(0, -1, 0), w.multiplyScalar(1 / Math.max(l, 1e-4))); m.scale.set(dick, l, dick); }; leg(this.a, S, E); leg(this.b, E, wr); this.h.position.copy(H); M.lookAt(wr, H, Y); this.h.quaternion.setFromRotationMatrix(M).multiply(Q.setFromAxisAngle(v3(0, 0, 1), dreh));
      this.E = E; this.W = wr;
  }
}

/** Gemeinsames Gerüst: Raum, angebotenes Rauchzeug, Sprechen, Phasen */
class Szene {
  constructor(S, brett, i) {
    this.S = S; this.i = i; this.w = brett.wagen[i]; this.root = new THREE.Group(); this.root.position.x = this.w.seite?.(i) ?? 0; this.w.add(this.root); this.s = this.root.position.x > 0.05 ? 1 : -1; this.ich = i === net.mySlot() && !net.auto; this.k = 0; this.t = 0; this.druck = 0; this.phase = 'komm'; this.weg = false; this.toene = [];
    this.gabe = null; this.ziel = v3(0, 1.3, -0.6); this.dreh = new THREE.Euler(); this.auge = v3(0, 1.62, 0.1); this.mund = v3(); this.wort = new Label('', { size: 0.05, bill: true, top: true, width: 0.62, font: 'Text' }); this.wort.renderOrder = 48; this.root.add(this.wort); this.wortZeit = 0;
    S.onStop(() => { for (const t of this.toene) t?.stop?.(); this.wort.free(); this.root.traverse(o => { if (o.isMesh && o.userData.own) o.geometry.dispose(); }); this.root.removeFromParent(); }); S.tick(dt => this.lauf(dt));
  }
  /** Joint anlegen. Er glimmt auf, sobald er da ist, sonst zöge der Rauchfaden einen Strich durch die Anfahrt */
  joint() { this.gabe = new THREE.Group(); const j = jointModel(1, 1); this.gabe.add(j); this.gabe.j = j; j.glimm.netz = true; this.root.add(this.gabe); return this.gabe; }
  mundstueck() { this.gabe = new THREE.Group(); this.gabe.add(make('z_mund')); this.root.add(this.gabe); return this.gabe; }
  welt(p, o = v3()) { return this.root.localToWorld(o.copy(p)); }
  hier(p, o = v3()) { return this.root.worldToLocal(o.copy(p)); }
  ton(name, o = {}, p = this.sprich) { return play(name, { at: this.welt(p ?? this.ziel), ...o }); }
  schleife(name, o = {}) { const t = this.ton(name, { loop: true, ...o }); this.toene.push(t); return t; }
  sagt(text, s = 3.4) { this.wort.set(text); this.wortMass = this.wort.scale.clone(); this.wortZeit = s; }
  lauf(dt) {
    this.t += dt; this.w.updateMatrixWorld(); const h = this.hier(leute.head(this.i)); if (Number.isFinite(h.x)) this.auge.lerp(h, 1 - Math.exp(-(this.t < 0.1 ? 99 : 4) * dt)); // folgt dem Kopf träge, damit nichts am Gesicht klebt
    this.mund.set(this.auge.x, this.auge.y - 0.095, this.auge.z - 0.085); if ((this.wortZeit -= dt) < 0) this.wort.set(''); this.druck = this.phase === 'bitte' ? clamp((this.t0() - 5) / 17) : this.phase === 'gewalt' ? 1 : this.druck;
    // Wohin mit dem Angebot: erst eine Armlänge vor den Mund, dann rückt es näher, stupst und zittert
    const d = this.druck, ab = lerp(0.46, 0.255, sm(0, 0.8, d)) - 0.05 * sm(0.55, 0.95, d) * Math.max(0, sin(this.t * 3.1)) ** 3, z = this.ziel; z.set(this.mund.x + (0.05 * sin(this.t * 0.9) + 0.012 * d * sin(this.t * 11)) * (1 - 0.4 * d), this.mund.y - 0.06 + 0.02 * sin(this.t * 1.3), this.mund.z - ab);
      this.dreh.set(this.gabe.j ? lerp(0.78, 0.05, sm(0.55, 1, d)) : -0.12, 0.12 * sin(this.t * 0.8), 0); this.akt(this.t, dt, this.k, d);
    const g = this.gabe; g.visible = !this.weg && this.k > 0.02; const heiss = g.visible && (this.k > 0.75 || this.phase === 'dank' && this.k > 0.2); if (g.j && heiss !== !!this.glut) { this.glut = heiss; g.j.brennt(heiss); } if (this.phase === 'gewalt') { z.copy(this.mund); z.z -= 0.035;
      } if (this.halter) { this.hier(leute.handAt(this.i, this.halter), z).add(A.subVectors(this.mund, z).setLength(0.07)); g.position.lerp(z, 1 - Math.exp(-22 * dt)); M.lookAt(this.mund, g.position, Y); g.quaternion.slerp(Q.setFromRotationMatrix(M), 1 - Math.exp(-14 * dt)); } else { g.position.lerp(z, this.eng ? 1 : 1 - Math.exp(-(this.phase === 'gewalt' ? 13 : 9) * dt));
      g.quaternion.slerp(Q.setFromEuler(this.dreh), 1 - Math.exp(-9 * dt)); }
    this.nach?.(this.t, dt, this.k, d); if (this.wort.visible) { const p = this.sprich ?? this.ziel, a = this.auge; this.wort.position.set(p.x, Math.min(p.y, a.y + (this.hoch ?? 0.16) * Math.hypot(p.x - a.x, p.z - a.z)), p.z); if (this.wortMass) this.wort.scale.copy(this.wortMass).multiplyScalar(clamp(this.wort.position.distanceTo(a) / 0.95, 0.5, 1.25)); }
  }
  t0() { return this.t - (this.tBitte ?? this.t); }
}

const rauchwolke = (z, p, n = 1) => { for (let q = 0; q < n; q++) { const v = v3(rand(-0.14, 0.14), rand(-0.05, 0.16), 0.75).applyQuaternion(z.root.getWorldQuaternion(Q)).multiplyScalar(rand(0.5, 1)); fx.smoke(z.welt(p), v, 0.07, 1.5, 0.93, 0.5); } };
/** Die Varianten. bau(z) stellt auf und setzt z.akt(t, dt, k, druck), wahlweise z.nach (nach der Gabe) und z.sprich (Ort der Stimme). texte: Ankunft, Bitte, Drängen, Drohung, Dank, Zwang */
const ARTEN = [
  { id: 'handschuhfach', texte: ['', 'Nimm. Er brennt schon.', 'Der Arm wird müde. Die Geduld auch.', 'Wir haben noch mehr Arme.', 'Geht doch.', 'Dann eben so.'],
    bau(z) {
      const x = 0.27 * -z.s, F = new THREE.Group(), kl = make('z_klappe'), S1 = v3(x, 0.9, -0.47); F.position.set(x, 0.9, -0.44); F.rotation.x = -0.18; F.add(make('z_fach')); kl.position.set(0, -0.06, 0.01); F.add(kl); z.root.add(F); z.joint(); const a = new Arm(z.root, {}), b = new Arm(z.root, { l1: 0.3, l2: 0.3 }), fz = lighterModel(); z.root.add(fz); fz.visible = false;
        z.sprich = v3(x * 0.4, 1.36, -0.72); let auf = false, an = 0; const S2 = v3(x + 0.05 * z.s, 0.88, -0.47), H = v3(), P = v3(0.75 * -z.s, 0.55, -0.35), P2 = v3(0.2 * -z.s, 0.8, -0.5);
      z.akt = (t, dt, k, d) => { F.scale.setScalar(Math.max(0.001, sm(0, 0.18, k))); kl.rotation.x = 1.45 * sm(0.12, 0.4, k) + 0.08 * sin(t * 9) * d; if (k > 0.14 && !auf) { auf = true; z.ton('knarz', { vol: 0.6, rate: 1.5 }); } z.ziel.lerp(A.set(x, 0.92, -0.62), 1 - sm(0.3, 1, k)); a.zeig(k > 0.24); };
      z.nach = (t, dt, k, d) => { H.set(0, 0, -0.052).applyQuaternion(z.gabe.quaternion).add(z.gabe.position); if (z.weg) H.set(z.auge.x + 0.16 * -z.s, z.auge.y - 0.3 + 0.03 * sin(t * 7), z.auge.z - 0.5); if (z.weg && k < 1) H.lerp(S1, 1 - k); a.setz(S1, H, P, 0.3 * sin(t * 1.7) + (d > 0.4 ? 0.12 * sin(t * 17) : 0)); const m = sm(0.3, 0.45, d) * k; b.zeig(m > 0.02); fz.visible = m > 0.02;
        if (m > 0.02) { H.set(z.auge.x + 0.24 * z.s + 0.03 * sin(t * 1.1), z.auge.y - 0.24, z.auge.z - 0.52).lerp(S2, 1 - m); b.setz(S2, H, P2, 1.2); fz.position.copy(H).add(A.set(0, 0.01, 0)); fz.rotation.set(0, 0.3 * z.s, 0.1 * sin(t * 2)); const q = Math.floor(t * 0.62) % 2 === 1; if (q !== an) { an = q; fz.flame.visible = q; } } };
    } },
  { id: 'haendler', texte: ['Psst.', 'Der Erste geht aufs Haus.', 'Ich steh hier, bis du ziehst.', 'Drei Runden nüchtern. Das spricht sich herum.', 'Angenehme Fahrt.', 'Mund auf, Augen zu.'],
    bau(z) {
      const g = new THREE.Group(), m = make('z_dealer'), fl = make('z_mantel'); g.add(m); fl.position.set(-0.05 * z.s, 1.2, 0.17); g.add(fl); z.root.add(g); z.joint();
        const a = new Arm(z.root, { glied: 'z_aermel', hand: 'z_lhand', dick: 0.35, l1: 0.3, l2: 0.3 }), b = new Arm(g, { glied: 'z_aermel', hand: 'z_lhand', dick: 0.35, l1: 0.27, l2: 0.27 });
        const S1 = v3(), H = v3(), P = v3(z.s * 0.6, -0.8, 0), nm = z.s < 0 ? 'schulterR' : 'schulterL', SL = point('z_dealer', nm), SR = point('z_dealer', nm === 'schulterR' ? 'schulterL' : 'schulterR'), MU = point('z_dealer', 'mund'); z.sprich = v3(); let klopf = 0;
      z.akt = (t, dt, k, d) => { const e = ease.out(k), x = z.s * lerp(3.4, 1.06 - 0.1 * d, e); g.position.set(x, -0.06 + 0.035 * Math.abs(sin(t * 6)) * (1 - e), lerp(-1.7, -0.42, e)); g.rotation.set(0.1 + 0.13 * d, -z.s * (Math.PI / 2 - 0.42) , -0.02 * z.s + 0.03 * sin(t * 0.9)); g.updateMatrix(); S1.copy(SL).applyMatrix4(g.matrix);
        z.sprich.copy(MU).applyMatrix4(g.matrix).lerp(A.set(z.mund.x, z.mund.y, z.mund.z - 0.5), 0.42).add(A.set(0, 0.16, -0.1)); z.ziel.lerp(A.copy(S1).add(B.set(-z.s * 0.12, -0.3, 0.12)), 1 - sm(0.6, 1, k)); if (k > 0.7 && (klopf -= dt) < 0 && z.phase !== 'dank') { klopf = lerp(5.5, 2.2, d); z.ton('klopfen', { vol: 0.5 + 0.4 * d }, S1); } const o = sm(0.12, 0.4, d); fl.visible = o > 0.01;
        fl.scale.set(Math.max(0.01, o), 1, 1); fl.rotation.set(0.04, z.s * -(0.5 - 0.35 * o), 0); fl.scale.x *= -z.s; };
      z.nach = (t, dt, k, d) => { H.set(0, 0, -0.05).applyQuaternion(z.gabe.quaternion).add(z.gabe.position); if (z.weg) H.copy(S1).add(A.set(-z.s * 0.3, -0.05 + 0.04 * sin(t * 5), 0.2)); a.setz(S1, H, P, 0.15 * sin(t * 2.1)); const o = sm(0.12, 0.4, d); B.set(-z.s * lerp(0.2, 0.36, o), lerp(0.95, 1.1, o), lerp(0.24, 0.3, o)); b.setz(SR, v3().copy(B), v3(-z.s * 0.8, -0.6, -0.2), 0); };
    } },
  { id: 'kraehe', texte: ['Krah!', 'Dein Lenkrad. Erst ziehen, dann fahren.', 'Krah. Ohne Rauch kein Rad.', 'Ich kenne jemanden mit einer Schrottpresse.', 'Krah. Bitte sehr.', 'Schnabel an Mund. Letztes Mittel.'],
    bau(z) {
      z.eng = true; const K = 1.75, g = new THREE.Group(), r = make('kraeheRumpf'), F = [1, -1].map(s => { const p = new THREE.Group(), m = make('kraeheFluegel'); if (s < 0) m.rotation.y = Math.PI; p.add(m); p.position.set(0.03 * s, 0.03, -0.02); if (s < 0) m.position.z = 0.0; g.add(p); return p; }), rad = make('lenkrad'); g.add(r); g.scale.setScalar(K); z.root.add(g, rad); z.joint();
        z.sprich = v3(); let da = false, krah = 3; const P0 = v3(), n = z.s;
      z.akt = (t, dt, k, d) => { // erst das Lenkrad greifen, dann damit vor die Nase
        const k1 = sm(0, 0.45, k), k2 = sm(0.5, 1, k); if (!da && k > 0.42) { da = true; z.ton('kraehe', { vol: 0.8 }); z.ton('metall', { vol: 0.5, rate: 1.3 }); } P0.set(lerp(n * 3.5, 0, k1), lerp(4.2, 1.03, k1), lerp(-3.5, -0.2, k1)); const flug = 1 - 0.55 * k2 * (z.phase === 'bitte' ? 1 : 0.3);
          if (k2 > 0) P0.lerp(A.set(z.mund.x + 0.02 * sin(t), z.mund.y - 0.03 + 0.03 * sin(t * 2.4), z.ziel.z - 0.4), k2); if (z.phase === 'gewalt') P0.z = z.mund.z - 0.42; g.position.lerp(P0, 1 - Math.exp(-9 * dt)); g.rotation.set(-0.12 + 0.05 * sin(t * 2.4), Math.PI + 0.12 * sin(t * 0.8), 0.07 * sin(t * 1.3)); const w = 0.28 + 0.72 * sin(t * (9 + 7 * flug)) * (0.5 + 0.5 * flug);
          F[0].rotation.z = w; F[1].rotation.z = -w; z.ziel.set(0, 0.004, -0.2).applyEuler(g.rotation).multiplyScalar(K).add(g.position); z.ziel.z += 0.055 * sm(0.5, 1, d); z.dreh.set(0.1, 1.35 * (1 - sm(0.45, 0.9, d)), 0); if (z.phase === 'bitte') z.ziel.x += 0.03 * (1 - sm(0.45, 0.9, d));
        const hält = z.phase !== 'dank' || k > 0.93; if (hält && k > 0.42) { rad.position.copy(g.position).add(A.set(0, -0.235, 0.0)); rad.rotation.set(0.5 + 0.1 * sin(t * 2), 0, 0.12 * sin(t * 1.7) + 0.5 * d * sin(t * 6)); rad.visible = true; } else if (z.phase === 'dank') { rad.position.lerp(A.set(0, 0.83, -0.12), 1 - Math.exp(-6 * dt)); rad.rotation.set(-0.35, 0, rad.rotation.z * 0.9);
          rad.visible = k > 0.35; } else rad.visible = false; if ((krah -= dt) < 0 && k > 0.9) { krah = lerp(5, 1.8, d); z.ton('kraehe', { vol: 0.4 + 0.4 * d, rate: rand(0.85, 1.2) }); } z.sprich.copy(g.position).add(A.set(0, 0.36, 0)); };
      z.schleife('flattern', { vol: 0.35 });
    } },
  { id: 'doktor', schlauch: true, texte: ['Der Nächste, bitte.', 'Tief einatmen. Das ist Medizin.', 'Du hältst den Betrieb auf.', 'Dann eben als Spritze. Die ist größer.', 'Der Patient spricht an.', 'Narkose.'],
    bau(z) {
      const g = new THREE.Group(), m = make('z_doktor'); g.add(m); z.root.add(g); z.mundstueck(); const sl = new Schlauch(30, 9, u => 0.0165 * (1 + 0.08 * sin(u * 190)), { ton: 0.16, ringe: 0.34, glanz: 0.4 }); z.root.add(sl.m);
        const o = { glied: 'z_aermel', hand: 'z_ghand', dick: 0.35, l1: 0.3, l2: 0.3 }, a = new Arm(z.root, o), b = new Arm(z.root, o), sp = make('spritze'), s = -z.s, n = s > 0 ? 'schulterL' : 'schulterR', S1 = v3(), S2 = v3(), H = v3(), X = v3(), Z1 = v3(), MU = v3(); sp.scale.setScalar(2.1); z.root.add(sp); z.sprich = v3(); let hauch = 0;
        const atem = z.schleife('roecheln', { vol: 0.55, ref: 1.2 });
      z.akt = (t, dt, k, d) => { const e = ease.out(k); g.position.set(s * lerp(3.2, 1.06 - 0.08 * d, e), -0.06 + 0.03 * Math.abs(sin(t * 5)) * (1 - e), lerp(-2, -0.46, e)); g.rotation.set(0.07 + 0.12 * d, -s * (Math.PI / 2 - 0.45), 0.02 * sin(t * 1.85)); g.updateMatrix(); S1.copy(point('z_doktor', n === 'schulterL' ? 'schulterR' : 'schulterL')).applyMatrix4(g.matrix);
        S2.copy(point('z_doktor', n)).applyMatrix4(g.matrix); MU.copy(point('z_doktor', 'schlauch')).applyMatrix4(g.matrix); z.sprich.copy(MU).lerp(A.set(z.mund.x, z.mund.y, z.mund.z - 0.5), 0.42).add(A.set(0, 0.2, -0.1)); atem.rate(1 + 0.5 * d); atem.move(z.welt(MU)); z.ziel.lerp(A.copy(S2).add(B.set(-s * 0.2, -0.25, 0.1)), 1 - sm(0.6, 1, k)); };
      z.nach = (t, dt, k, d) => { const G = z.gabe; X.set(0, 0, -0.12).applyQuaternion(G.quaternion).add(G.position); Z1.set(0, 0, -1).applyQuaternion(G.quaternion); sl.lege(bogen(MU, v3(0, -0.12, 0.34).applyEuler(g.rotation).add(MU), v3().copy(X).addScaledVector(Z1, 0.32).add(A.set(0, -0.22, 0)), X)); H.copy(X).addScaledVector(Z1, 0.05).add(A.set(0, -0.004, 0));
        if (z.halter) H.lerp(S2, 0.35).add(A.set(-s * 0.1, 0.12, 0)); a.setz(S2, H, v3(s * 0.7, -0.7, 0), 0); const q = sm(0.5, 0.72, d) * k; H.set(z.auge.x + s * 0.34, z.auge.y + 0.02 + 0.03 * sin(t * 1.4), z.auge.z - 0.42).lerp(A.copy(S1).add(B.set(-s * 0.1, -0.42, 0.18)), 1 - q); b.setz(S1, H, v3(-s * 0.2, -0.9, -0.4), 0); sp.visible = q > 0.05; sp.position.copy(H).add(A.set(0, 0.015, 0));
        sp.rotation.set(0.25, Math.PI - s * 0.35 + 0.08 * sin(t * 8) * d, 0); if (k > 0.8 && !z.weg && (hauch -= dt) < 0) { hauch = 0.12; if (sin(t * 1.85) > 0) fx.smoke(z.welt(G.position), v3(0, 0.08, 0.16).applyQuaternion(z.root.getWorldQuaternion(Q)), 0.022, 1.1, 0.9, 0.4); } };
    } },
  { id: 'hand', texte: ['', 'Das ist deine Hand. Sie hört nur nicht mehr auf dich.', 'Sie weiß, was dir fehlt.', 'Sie hat viel Zeit. Du nicht.', 'Sie winkt zum Abschied.', 'Sie hat gewonnen.'],
    bau(z) {
      const h = new HandModel(z.s < 0 ? 'L' : 'R', net.slots[z.i].who), g = new THREE.Group(); g.add(h); z.root.add(g); z.joint(); h.pose = 'kippe';
        const G0 = new THREE.Matrix4().compose(FINGER(z.s < 0 ? 'L' : 'R'), new THREE.Quaternion().setFromEuler(new THREE.Euler(1.05, 0, 0)), v3(1, 1, 1)).invert(), DR = new THREE.Matrix4().makeRotationFromQuaternion(h.haut.quaternion).invert(), n = z.s, RO = new THREE.Matrix4(); let tropf = 0, lauf = 0; z.sprich = v3();
      z.akt = (t, dt, k, d) => { // krabbelt über die Armatur und richtet sich dann auf
        const k1 = sm(0, 0.6, k), k2 = sm(0.6, 1, k); z.ziel.lerp(A.set(n * lerp(0.75, 0.16, k1), 1.13 + 0.012 * Math.abs(sin(t * 13)), -0.5), 1 - k2); if (k2 < 1) z.dreh.set(lerp(-0.9, 0.7, k2), 0.12 * sin(t * 13) * (1 - k2), 0); else z.dreh.set(lerp(0.7, 0.05, sm(0.55, 1, d)) + 0.05 * sin(t * 1.1), 0.16 * sin(t * 0.7), 0.2 * sin(t * 0.9) + 0.06 * d * sin(t * 15));
          if (k1 < 1 && k1 > 0 && (lauf -= dt) < 0) { lauf = 0.12; z.ton('tick', { vol: 0.35, rate: rand(1.2, 1.6) }, z.ziel); } z.sprich.set(z.ziel.x, z.ziel.y + 0.34, z.ziel.z - 0.1); h.pose = z.phase === 'dank' ? 'flach' : z.weg ? 'zeigen' : 'kippe'; h.update(dt); if ((tropf -= dt) < 0) { tropf = rand(0.5, 1.4); fx.tropfen(z.welt(A.set(0, 0, 0.27).applyMatrix4(g.matrix)), z.w.position.y); } };
      z.nach = (t, dt, k) => { M.compose(z.gabe.position, z.gabe.quaternion, B.set(1, 1, 1)).multiply(RO.makeRotationZ((Math.PI - 0.55 * n) * sm(0.55, 0.95, k))).multiply(G0).multiply(DR); g.matrixAutoUpdate = false; g.matrix.copy(M); if (z.phase === 'dank') g.matrix.multiply(M.makeRotationZ(0.5 * sin(t * 9))); void dt; };
    } },
  { id: 'zunge', texte: ['Hmmm.', 'Leck nicht. Zieh.', 'Ich schmecke, wie nüchtern du bist.', 'Gleich probiere ich dich.', 'Köstlich.', 'Mahlzeit.'],
    bau(z) {
      const m = make('z_maul'), G = new THREE.Group(); G.position.set(0, 1.0, -0.5); G.rotation.x = -0.25; G.add(m); z.root.add(G); z.joint(); const zu = new Schlauch(26, 12, u => (0.044 - 0.016 * u) * (1 - 0.75 * sm(0.93, 1, u)) * (1 + 0.05 * sin(u * 34)), { ton: 0.56, glanz: 0.95, flach: [1, 0.42] }); z.root.add(zu.m); z.sprich = v3(0, 1.28, -0.55); const a = v3(0, 0.99, -0.54), e = v3();
        let schmatz = 1.5;
      z.akt = (t, dt, k, d) => { const s = sm(0, 0.3, k) * (1 + 0.55 * d); G.scale.set(s, s * (0.55 + 0.45 * sm(0.2, 0.45, k) + 0.1 * sin(t * 5.3) * (0.3 + d)), s).clampScalar(0.001, 9); zu.m.visible = k > 0.28; z.ziel.lerp(A.set(0, 1.0, -0.52), 1 - sm(0.32, 1, k)); z.dreh.set(-0.15 + 0.12 * sin(t * 1.9), 0.18 * sin(t * 1.3), 0.25 * sin(t * 1.1));
        if ((schmatz -= dt) < 0 && k > 0.5) { schmatz = lerp(4.2, 1.5, d); z.ton('platsch', { vol: 0.3 + 0.25 * d, rate: rand(1.3, 1.7) }); } };
      z.nach = (t, dt, k, d) => { // die Spitze legt sich von unten um den Joint
        const g = z.gabe; if (z.weg) e.set(z.mund.x + 0.2 * sin(t * 1.7), z.mund.y - 0.1 + 0.08 * sin(t * 2.6), z.mund.z - 0.42 + 0.06 * sin(t * 1.1)); else e.set(0, -0.012, -0.03).applyQuaternion(g.quaternion).add(g.position); const f = bogen(a, v3(0.1 * sin(t * 1.4), 1.0 - 0.1, -0.24), v3(e.x + 0.12 * sin(t * 1.9 + 1), e.y - 0.17, e.z - 0.16), e), q = 0.012 + 0.02 * d;
          zu.lege((u, o) => { f(u, o); o.x += q * sin(u * 9 - t * 5) * u * (1 - u) * 4; o.y += q * cos(u * 8 - t * 4.2) * u * (1 - u) * 3; }); void dt; void k; };
    } },
  { id: 'wasserpfeife', schlauch: true, texte: ['Blubb.', 'Drei Schläuche. Einer genügt.', 'Sie haben dich schon gerochen.', 'Einer findet immer den Weg.', 'Blubb. Danke.', 'Alle drei zugleich.'],
    bau(z) {
      const p = make('z_pfeife'), G = new THREE.Group(); G.position.set(0, 0.93, -0.98); G.add(p); z.root.add(G); z.mundstueck(); const T = [z.gabe, make('z_mund'), make('z_mund')], N = [0, 1, 2].map(() => { const s = new Schlauch(28, 8, u => 0.0115 * (1 + 0.1 * sin(u * 170)), { ton: 0.24, ringe: 0.7, glanz: 0.5 }); z.root.add(s.m); return s; }); z.root.add(T[1], T[2]);
        z.sprich = v3(0, 1.86, -1.0); const R = [0, 1, 2].map(i => point('z_pfeife', 'rohr' + i)), X = v3(), Z1 = v3(), O = [v3(0, 1.2, -0.7), v3(0.5, 1.2, -0.7), v3(-0.5, 1.2, -0.7)]; let puff = 0; const bl = z.schleife('blubbern', { vol: 0.5, ref: 1 }); z.mehr = [T[1], T[2]];
      z.akt = (t, dt, k, d) => { const s = ease.back(sm(0, 0.5, k)); const gr = clamp((z.auge.y + 0.1 - 0.93) / 0.63, 0.7, 1.2); G.scale.setScalar(Math.max(0.001, s * gr)); G.rotation.set(0, 0.15 * sin(t * 0.8), 0.05 * d * sin(t * 13)); bl.vol(0.35 + 0.5 * d); z.ziel.lerp(A.set(0, 1.25, -0.8), 1 - sm(0.45, 1, k));
        if (k > 0.6 && (puff -= dt) < 0) { puff = 0.16; fx.smoke(z.welt(A.set(0, G.position.y + 0.63 * s * gr, -0.98)), v3(0, 0.2, 0), 0.04, 1.6, 0.88, 0.42); if (!z.weg) fx.smoke(z.welt(T[Math.floor(rand(0, 3))].position), v3(0, 0.08, 0), 0.018, 0.9, 0.9, 0.4); } };
      z.nach = (t, dt, k, d) => { // die beiden anderen wiegen sich wie Schlangen und kommen langsam näher
        for (let i = 0; i < 3; i++) { const g = T[i]; if (i) { const s = i === 1 ? 1 : -1; O[i].set(z.mund.x + s * lerp(0.42, 0.2, d) + 0.07 * sin(t * 1.3 + i * 2), z.mund.y + 0.02 + 0.09 * sin(t * 1.7 + i), z.mund.z - lerp(0.55, 0.3, d) + 0.06 * sin(t * 1.1 + i)); if (z.phase === 'gewalt') O[i].set(z.mund.x + s * 0.03, z.mund.y, z.mund.z - 0.05);
          O[i].lerp(A.set(s * 0.2, 1.1, -0.85), 1 - sm(0.45, 1, k)); g.position.lerp(O[i], 1 - Math.exp(-7 * dt)); g.visible = k > 0.3; M.lookAt(z.mund, g.position, Y); g.quaternion.slerp(Q.setFromRotationMatrix(M), 1 - Math.exp(-7 * dt)); }
          G.updateMatrix(); X.copy(R[i]).applyMatrix4(G.matrix); Z1.copy(R[i]).setY(0).normalize().applyEuler(G.rotation); const e = v3(0, 0, -0.118).applyQuaternion(g.quaternion).add(g.position), v = v3(0, 0, -0.34).applyQuaternion(g.quaternion).add(e); v.y -= 0.16; N[i].m.visible = k > 0.3; N[i].lege(bogen(X, v3().copy(X).addScaledVector(Z1, 0.3).add(A.set(0, -0.12, 0)), v, e)); } };
    } },
  { id: 'richter', texte: ['Ruhe im Saal!', 'Im Namen des Qualms ergeht folgendes Urteil.', 'Drei Runden nüchtern gefahren. Schuldig in allen Punkten.', 'Die Strafe ist sofort anzutreten. Letzte Mahnung.', 'Die Akte ist geschlossen.', 'Das Urteil wird vollstreckt.'],
    bau(z) {
      const G = new THREE.Group(), m = make('z_richter'), ro = make('z_rolle'), ha = make('z_hammer'); G.add(m); ro.position.set(0.14 * z.s, 0.37, 0.235); G.add(ro); G.position.set(0, 0.88, -1.12); z.root.add(G, ha); z.joint(); const o = { glied: 'z_aermel', hand: 'z_khand', dick: 0.26, l1: 0.26, l2: 0.26, gr: 0.95 }, a = new Arm(z.root, o), b = new Arm(z.root, o), S1 = v3(), S2 = v3(), H = v3();
        z.sprich = v3(0, 2.08, -1.12); z.hoch = 0.33; let schlag = 0, war = 0, gr = 1;
      z.akt = (t, dt, k, d) => { const s = ease.back(sm(0, 0.45, k)); gr = clamp((z.auge.y + 0.1 - 0.88) / 0.8, 0.7, 1.12); G.scale.setScalar(Math.max(0.001, s * gr)); G.rotation.set(0.05 + 0.08 * d, 0.05 * sin(t * 1.1), 0); G.updateMatrix(); S1.copy(point('z_richter', z.s < 0 ? 'schulterR' : 'schulterL')).applyMatrix4(G.matrix);
        S2.copy(point('z_richter', z.s < 0 ? 'schulterL' : 'schulterR')).applyMatrix4(G.matrix); ro.scale.set(1, 0.25 + 1.05 * sm(0.05, 0.9, d), 1); z.ziel.lerp(A.copy(S1).add(B.set(0, -0.1, 0.25)), 1 - sm(0.5, 1, k)); for (const x of [a, b]) x.zeig(k > 0.3); ha.visible = k > 0.3; };
      z.nach = (t, dt, k, d) => { H.set(0, 0, -0.05).applyQuaternion(z.gabe.quaternion).add(z.gabe.position); if (z.weg) H.copy(S1).add(A.set(z.s * 0.12, 0.35, 0.2)); a.setz(S1, H, v3(z.s * 0.7, -0.6, 0.1), 0.1 * sin(t * 2)); schlag += dt * lerp(0.42, 1.5, d); const f = schlag % 1, h = f < 0.82 ? sm(0, 0.7, f) : 1 - sm(0.82, 0.9, f);
        if (war < 0.88 && f >= 0.88) { z.ton('bonk', { vol: 0.35 + 0.45 * d, rate: 0.8 }); fx.puff(z.welt(A.set(-z.s * 0.2, G.position.y + 0.39 * gr, -0.95)), 3, 0.03); } war = f; H.set(-z.s * 0.21, G.position.y + 0.43 * gr + 0.28 * h, -1.0 + 0.04 * h); b.setz(S2, H, v3(-z.s * 0.9, -0.3, -0.2), 0); ha.position.copy(H); ha.rotation.set(0.15 + 1.1 * h, -z.s * 0.4, 0); };
    } },
  { id: 'kuckucksuhr', texte: ['', 'Kuckuck. Es ist Zeit.', 'Es ist immer noch Zeit.', 'Fünf vor zwölf. Zieh.', 'Feierabend.', 'Zwölf.'],
    bau(z) {
      const G = new THREE.Group(), T = [1, -1].map(s => { const p = new THREE.Group(), m = make('z_tuer'); if (s < 0) m.scale.x = 1; p.add(m); p.position.set(-0.042 * s, 0.27, 0.133); p.s = s; if (s < 0) { m.rotation.z = Math.PI; } G.add(p); return p; }), Z = [make('z_zeiger'), make('z_zeiger')], ku = make('z_kuckuck'), K = 1.25; G.add(make('z_uhr')); Z[1].scale.set(1.2, 0.7, 1);
        Z.forEach((x, i) => { x.position.set(0, 0.125, 0.146 + i * 0.003); G.add(x); }); G.position.set(0, 1.0, -0.98); z.root.add(G, ku); z.joint(); ku.scale.setScalar(K); const fe = new Schlauch(90, 5, () => 0.0032, { ton: 0.8, glanz: 0.9, linie: 0.7 }); z.root.add(fe.m); z.sprich = v3(0, 1.95, -1.0); z.hoch = 0.34; let ruf = 1.2, uhr = 0, tick = 0;
        const O = v3(), E = v3(), R1 = v3(), U1 = v3();
      z.akt = (t, dt, k, d) => { const s = ease.back(sm(0, 0.4, k)) * 1.25; G.position.y = z.auge.y - 0.36; G.scale.setScalar(Math.max(0.001, s)); G.rotation.set(0, 0, 0.03 * sin(t * 3) + 0.06 * d * sin(t * 14)); const auf = sm(0.4, 0.52, k); T[0].rotation.y = -2.1 * auf; T[1].rotation.y = 2.1 * auf; uhr += dt * (0.6 + 7 * d * d);
        if (z.phase === 'gewalt') uhr = damp(uhr, Math.ceil(uhr / TAU) * TAU, 5, dt); Z[0].rotation.z = -uhr; Z[1].rotation.z = -uhr / 12; if ((tick -= dt * lerp(1.2, 5, d)) < 0) { tick = 1; z.ton('tick', { vol: 0.4 }); }
        if (k > 0.55 && (ruf -= dt) < 0) { ruf = lerp(5.5, 1.9, d); z.ton('kuckuck', { vol: 0.6, rate: 1 + 0.12 * d }); } const vor = 1 - 0.55 * sm(0.86, 1, 1 - ruf / 5.5) * (ruf < 0.35 ? 1 : 0); O.set(0, 0.27, 0.1).multiplyScalar(s).add(G.position); z.ziel.lerp(O, 1 - sm(0.52, 1, k) * vor); z.dreh.set(-0.08 + 0.06 * sin(t * 6) * d, 0.1 * sin(t * 1.3), 0.12 * sin(t * 2.2)); };
      z.nach = (t, dt, k) => { ku.visible = fe.m.visible = k > 0.5; const g = z.gabe; if (z.weg) { ku.position.lerp(A.set(z.mund.x, z.mund.y + 0.02, z.mund.z - 0.52), 1 - Math.exp(-6 * dt)); ku.rotation.set(0.1 * sin(t * 5), 0, 0.3 * sin(t * 2)); } else { ku.quaternion.copy(g.quaternion); ku.position.set(0, 0, -0.058).applyQuaternion(g.quaternion).add(g.position);
        } E.set(0, -0.012, -0.17 * K).applyQuaternion(ku.quaternion).add(ku.position); if (z.phase === 'dank' && k < 0.6) ku.position.lerp(O, 0.2); const d = R1.subVectors(E, O), L = d.length(); d.multiplyScalar(1 / Math.max(L, 1e-3)); U1.crossVectors(d, Y).normalize(); const V1 = v3().crossVectors(U1, d), w = 0.022 + 0.01 * clamp(0.6 - L);
        fe.lege((u, o) => { const a = u * TAU * 11; o.copy(O).lerp(E, u).addScaledVector(U1, cos(a) * w).addScaledVector(V1, sin(a) * w - 0.12 * L * u * (1 - u)); }, d); };
    } },
  { id: 'angel', texte: ['', 'Da oben angelt jemand. Beiß an.', 'Der Köder wird nachgelegt.', 'Gleich zieht er die Schnur ein. Mit dir.', 'Petri Heil.', 'Angebissen.'],
    bau(z) {
      const n = 4, H = Array.from({ length: n }, () => { const h = make('z_haken'); z.root.add(h); return h; }), L = H.map(() => { const s = new Schlauch(10, 4, () => 0.0022, { ton: 0.95, glanz: 0, linie: 0.4 }); z.root.add(s.m); return s; }), koeder = ['', 'schaedel', 'auge_klein', 'knochen'].map((id, i) => { if (!i) return null;
        const m = make(id), s = 0.13 / Math.max(...info(id).span), c = info(id).lo.map((l, k) => (l + info(id).span[k] / 2) * -s), g = new THREE.Group(); m.scale.setScalar(s); m.position.set(...c); g.add(m); z.root.add(g); return g; }); z.joint(); z.sprich = v3(); const P0 = H.map(() => v3(0, 6, -0.6)); let surr = 0;
      z.akt = (t, dt, k, d) => { const p = 0.1 * sin(t * 1.55) * (1 - 0.5 * d), zieh = sm(0.6, 1, d) * 0.05 * Math.max(0, sin(t * 5)); z.ziel.x += p; z.ziel.y += zieh; z.ziel.lerp(A.set(z.mund.x, z.mund.y + 4.5, z.mund.z - 0.6), 1 - ease.out(k)); z.dreh.set(lerp(0.75, 0.05, sm(0.55, 1, d)) + 0.1 * sin(t * 1.55 + 1), 0.35 * sin(t * 0.8) * (1 - d), 0.14 * sin(t * 1.55));
        z.sprich.set(z.ziel.x, Math.min(z.ziel.y + 0.42, 3), z.ziel.z - 0.05); if (k > 0.05 && k < 0.95 && (surr -= dt) < 0) { surr = 0.11; z.ton('tick', { vol: 0.3, rate: 2.1 }, z.ziel); } };
      z.nach = (t, dt, k, d) => { H.forEach((h, i) => { const m = i ? sm(0.18 + i * 0.16, 0.4 + i * 0.16, d) * (z.phase === 'dank' ? k : 1) : 1; h.visible = L[i].m.visible = i ? m > 0.01 : k > 0.02; if (koeder[i]) koeder[i].visible = h.visible; if (!h.visible) return;
        if (i) P0[i].set(z.mund.x + [0, 0.36, -0.38, 0.12][i] + 0.05 * sin(t * 1.3 + i * 2), z.mund.y + [0, 0.05, 0.12, 0.34][i] + 0.03 * sin(t * 1.1 + i) + (1 - ease.out(m)) * 4, z.mund.z - [0, 0.5, 0.56, 0.62][i]); else P0[0].copy(z.weg ? A.set(z.mund.x + 0.1, z.mund.y + 0.1 + (1 - k) * 4, z.mund.z - 0.5) : A.set(0, 0, -0.045).applyQuaternion(z.gabe.quaternion).add(z.gabe.position));
          // Der Bogen des Hakens trägt den Köder, die Öse zeigt zur Schnur
          h.rotation.set(0, 0.25 + 0.5 * i, 0.12 * sin(t * 1.55 + i)); A.set(0.05, -0.252, 0).applyEuler(h.rotation); h.position.copy(P0[i]).sub(A); if (koeder[i]) { koeder[i].position.copy(P0[i]).add(A.set(0, -0.045, 0)); koeder[i].rotation.set(0.2 * sin(t + i), t * 0.5 + i, 0); } const o = h.position;
            L[i].lege((u, q) => q.set(o.x + 0.25 * sin(t * 0.6 + i) * u * u, o.y + u * 11, o.z - 0.4 * u * u + 0.03 * sin(u * 20 + t * 3) * u)); }); void dt; };
    } },
];
/** Namen der Varianten in Würfelreihenfolge, für Prüfungen */
export const ZWANG = ARTEN.map(a => a.id), szene = { z: null };
const gehabt = new WeakMap();

/** Rauchzwang für Platz i. Läuft auf allen Geräten zugleich und endet überall gleich ('selbst' oder 'zwang'). fest: Nummer der Variante, nur für Prüfungen */
export async function rauchzwang(scope, brett, i, fest = null) {
  const alt = gehabt.get(brett) ?? [], frei = ARTEN.map((_, n) => n).filter(n => !alt.includes(n)), wurf = brett.rng.pick(frei), nr = fest ?? wurf; gehabt.set(brett, [...alt, nr].slice(-7));
  szene.nr = nr; const S = new Scope(scope), z = szene.z = new Szene(S, brett, i), V = ARTEN[nr], X = V.texte; let aus = 'selbst';
  try {
    V.bau(z); z.gabe.position.copy(z.ziel); if (X[0]) S.wait(0.5).then(() => z.sagt(X[0], 1.6), () => {});
    // Wer den Joint nimmt oder den Schlauch hält, sehen alle
    S.onStop(net.on('zwang', d => { if (d.i !== i) return; if (d.w === 'nimm') { if (V.schlauch) z.halter = d.s; else z.weg = true; } else { z.halter = null; z.weg = false; } }));
    await S.tween(1.7, k => { z.k = k; }, k => k); z.k = 1; z.phase = 'bitte'; z.tBitte = z.t; z.sagt(X[1], 4); S.wait(7.5).then(() => z.phase === 'bitte' && z.sagt(X[2], 3.6), () => {}); S.wait(15).then(() => z.phase === 'bitte' && z.sagt(X[3], 4), () => {});
    aus = await net.ask(S, i, () => mensch(S, z, V), async () => { await S.wait(rand(2, 3)); return 'selbst'; });
    z.halterAlt = z.halter; const bot = net.isBot(i);
    if (aus === 'zwang') { await gewalt(S, z, X); if (z.ich && !trip.k) trip.zug(0.9); }
    else if (bot) { z.phase = 'gewalt'; await S.wait(0.7); if (z.gabe.j) z.gabe.j.zug = 1; play('zug', { at: z.welt(z.mund), vol: 0.6, rate: 0.8 }); await S.wait(0.8); if (z.gabe.j) z.gabe.j.zug = 0; aushauchen(S, z); }
    if (bot) roteAugen(scope, i); z.phase = 'dank'; z.halter = null; z.weg = z.weg || !!z.gabe.j && z.ich === false && !bot; z.sagt(aus === 'zwang' ? X[4] : X[4], 1.8); await S.wait(0.5); await S.tween(1.9, k => { z.k = 1 - k; }, ease.in);
  } finally { S.stop(); }
  return aus;
}
/** Rote Augen beim Bot, so lange der Rausch dauern würde. Das Bewegen der Bots macht der Gastgeber, er verteilt es mit der Haltung. */
function roteAugen(scope, i) { const b = leute.body[i]; if (!b) return; const alt = b.extra, neu = b.extra = [0, 1, 0, 36, 0, 1]; scope.wait(30).then(() => { if (b.extra === neu) b.extra = alt ?? null; }, () => {}); }
/** Rauch aus dem Mund des Platzes, drei Atemstöße lang */
function aushauchen(S, z) { let t = 0; const off = S.tick(dt => { t += dt; if (t > 1.3) return off(); if (Math.random() < dt * 24) breath(z.welt(z.mund), v3(0, -0.12, -1).applyQuaternion(z.root.getWorldQuaternion(Q))); }); play('pust', { at: z.welt(z.mund), vol: 0.6 }); }
/** Zeit um: Das Rauchzeug sitzt am Mund, der Rauch kommt von allein */
async function gewalt(S, z, X) {
  z.phase = 'gewalt'; z.halter = null; z.weg = false; if (z.ich) for (const h of rig.hands) if (belt.rauch[h.side]?.zwang) belt.lass(h); z.sagt(X[5], 2.2); play('trommel', { at: z.welt(z.ziel), vol: 0.8 }); await S.wait(0.55); if (z.gabe.j) z.gabe.j.zug = 1; play('dampf', { at: z.welt(z.mund), vol: 0.7, rate: 0.9 }); if (z.ich) for (const h of rig.hands) h.buzz?.(0.6, 500);
  let t = 0, n = 0; await S.until(() => { t += W.dt; while (n < t * 26) { n++; rauchwolke(z, A.copy(z.mund).add(B.set(rand(-0.05, 0.05), rand(-0.04, 0.02), -0.12))); } return t > 1.15; }); if (z.gabe.j) z.gabe.j.zug = 0; play('ohh', { at: z.welt(z.mund), vol: 0.5, rate: 0.9 }); aushauchen(S, z);
}
/** Der Mensch am Zug: greifen oder den Mund hinhalten, dann ziehen. Der eigene Joint vom Gürtel zählt auch. */
async function mensch(S, z, V) {
  const gurt = belt.enabled, z0 = trip.zuege, tEnde = FRIST - 0.6; belt.enabled = true; S.onStop(() => { if (!gurt) belt.enabled = false; }); let zug = 0, halt = null, joint = false, tipp = null; const melde = (w, s) => net.send('zwang', { i: z.i, w, s });
  const hinweis = () => { if (tipp) return; tipp = new Label(rig.xr ? V.schlauch ? 'Greif den Schlauch, führ ihn an den Mund und zieh' : 'Greif den Joint, führ ihn an den Mund und zieh' : 'Halte 3 gedrückt und zieh', { size: 0.04, top: true, bill: true }); z.root.add(tipp); S.onStop(() => tipp?.free()); }; S.wait(2.6).then(hinweis, () => {});
  // Wo ein Zug möglich ist: Mundende des Angebots nah am Mund, am Bildschirm Taste 3
  const alle = [z.gabe, ...(z.mehr ?? [])], ort = v3(); let laut = false;
  const fertig = await S.until(() => {
    const m = belt.mouth, t = z.t0(); if (tipp) { tipp.position.set(z.mund.x, z.mund.y - 0.33, z.mund.z - 0.62); tipp.visible = t < 12 || t > 18; }
    if (trip.zuege > z0) return 'selbst';
    if (joint) { const r = belt.rauch[halt.side]; if (r?.obj !== joint) { joint = null; halt = null; z.weg = false; melde('lass'); } } else if (halt && (rig.xr ? halt.gripUp || !halt.gripHeld && halt.gripHeld !== undefined : false)) { halt = null; z.halter = null; melde('lass'); }
    if (rig.xr && !halt) for (const h of rig.hands) {
      if (!h.gripDown || h.item || h.busy) continue; const nah = alle.find(g => g.getWorldPosition(ort).distanceTo(h.palm) < 0.17 || g.localToWorld(ort.set(0, 0, -0.07)).distanceTo(h.palm) < 0.17); if (!nah || h.gadget) continue; h.buzz(0.5, 40); play('klick', { at: h.pos, vol: 0.5 }); halt = h;
      if (V.schlauch) { z.halter = h.side; if (nah !== z.gabe) { z.gabe.position.copy(nah.position); z.gabe.quaternion.copy(nah.quaternion); } } else { belt.nimm(h, 'joint'); const r = belt.rauch[h.side]; r.stage = 2; r.zwang = true; r.obj.brennt(true); joint = r.obj; z.weg = true; } melde('nimm', h.side); break;
    }
    const dran = !joint && (rig.xr ? alle.some(g => g.getWorldPosition(ort).distanceTo(m) < 0.115) : rig.keys.has('Digit3')); if (z.gabe.j) z.gabe.j.zug = dran ? 1 : 0;
    if (dran) { if (!laut) { laut = true; play('zug', { at: m, vol: 0.7, rate: 0.8 }); } zug += W.dt; for (const h of rig.hands) h.buzz?.(0.06, 15); if (!rig.xr) z.ziel.copy(z.mund); } else { if (zug > 0.45) { return 'zog'; } zug = 0; laut = false; } if (zug > 1.6) return 'zog'; return null;
  }, tEnde);
  if (z.gabe.j) z.gabe.j.zug = 0; tipp?.free(); tipp = null; if (fertig === 'zog') { trip.zug(1); belt.exhale = 1.9; belt.waitOut = 0.4; } return fertig ? 'selbst' : 'zwang';
}
