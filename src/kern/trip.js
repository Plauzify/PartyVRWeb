// Der Rausch nach dem Joint: Farben, atmende Welt und Hall. Nur für den, der geraucht hat, die anderen sehen bloß rote Augen.
// Alles wechselt langsam und weich, nichts blitzt. Die Helligkeit bleibt erhalten, damit Text und Spiel lesbar bleiben.
import { U } from './tusche.js';
import { tick, damp, clamp } from './welt.js';
import { hall } from './ton.js';

/** So lange wirkt ein Joint, und so lange wächst der nächste am Gürtel nach */
export const DAUER = 60;
class Trip {
  constructor() { this.rest = 0; this.soll = 0; this.k = 0; this.rot = 0; this.welle = 0; this.ruhig = false; }
  init() { tick(dt => this.update(dt)); }
  /** Ein Zug: staerke 0…1 */
  zug(staerke) { this.soll = Math.max(this.soll, staerke); this.rest = DAUER; }
  get bereit() { return this.rest <= 0; }
  aus() { this.rest = this.soll = this.k = this.rot = 0; }
  update(dt) {
    this.rest = Math.max(0, this.rest - dt); if (!this.rest) this.soll = 0;
    const ziel = this.soll * clamp(this.rest / 9); this.k = damp(this.k, ziel, ziel > this.k ? 0.55 : 1.2, dt); if (this.k < 0.004 && !ziel) this.k = 0;
    this.rot = damp(this.rot, this.rest > 0 ? this.soll : 0, this.rest > 0 ? 0.9 : 0.25, dt); if (this.rot < 0.02 && !this.soll) this.rot = 0;
    this.welle = damp(this.welle, this.ruhig ? 0 : 1, 1.5, dt);
    U.uTrip.value = this.k; U.uTripW.value = this.k * this.welle; if (this.k) U.uTripT.value += dt; hall(this.k);
  }
}
export const trip = new Trip();
