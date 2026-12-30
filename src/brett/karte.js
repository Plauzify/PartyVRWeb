// Grundlage jeder Karte. Eine Karte ist eine Klasse in src/brett/karten/<id>.js, die diese hier erweitert und überschreibt, was sie braucht.
// b ist das Brett (src/brett/brett.js), i ein Platz (im Teammodus der Vertreter des Teams), f ein Feld aus bahn.felder.
export class Karte {
  id = ''; name = ''; about = ''; musik = 'spuk'; seed = 1; start = 'A';
  /** Kreuzungen: [x, z] liegt auf dem Gelände, [x, y, z] in fester Höhe */
  knoten = {};
  /** Wege, alle in Fahrtrichtung: {von, nach, punkte: [[x, z] oder [x, y, z] …], name, id?, frei?, breite?, stoff?, rand?, stuetze?, eigen?}
   *  frei: schwebt (Brücke, Rampe, Dach), das Gelände darunter bleibt, wie es ist. eigen: Die Karte zeichnet Fahrbahn und Rand selbst. */
  wege = [];
  /** Beutel der gewöhnlichen Felder, ein Buchstabe je Feld (siehe ART in bahn.js, dazu eigene) */
  mischung = 'bbbbbbbrrreeegpkkdg';
  /** Sonderfelder: Art → [Anzahl, Mindestabstand in m] */
  setze = { s: [4, 20], t: [4, 15], m: [2, 13], w: [2, 13], p: [3, 8] };
  /** Felder an fester Stelle: [Weg-Kennung, wievieltes Feld (negativ von hinten), Art, Zusatz]. Der Zusatz steht danach in f.zusatz, bei 'e' ist er der Name des Ereignisses */
  fest = [];
  sterne = 7;
  /** Eigene Feldarten: Buchstabe → {name, text, hell, mal(g, vorn, hinten)}; gemalt wird in ±100 um die Mitte. Höchstens fünf */
  arten = {};
  /** Ereignisse für die Ereignisfelder: Name → {titel, lauf: async (b, i, f) => {}} */
  ereignisse = {};
  // Aussehen
  nass; boden = ['erde', 0.5]; strasse = ['pflaster', 0.75]; himmel = {}; licht = { sun: [0.4, 0.75, 0.35], shade: 0.52, fog: [0.28, 36, 130, 1] };
  gelaende = 236; weite = 172; berge = true; laterne = 'laterne'; randton = 0.86; dichte = 0; streu = []; gaeste = 30; graeber = []; bauten = []; leben = {}; schattenmass = [0, 0, 0, 92];
  brett = null; bahn = null;
  /** Höhe des Geländes ohne Wege */
  land() { return 0; }
  /** Kulisse setzen. h: {setz, flach, belege, haelt, b, g, r, bahn} (siehe Bahn.bau) */
  kulisse() {}
  /** Jedes Bild, solange man auf der Karte ist. Nur Aussehen, t ist die gemeinsame Uhr */
  takt() {}
  /** Ist dieser Weg befahrbar? true oder ein kurzer Grund, der am Wegweiser steht. Muss auf allen Geräten gleich sein */
  offen() { return true; }
  /** Einmal zu Beginn, wenn alle in den Wagen sitzen: Besonderheiten der Karte vorführen */
  async anfang() {}
  /** Vor jeder Runde */
  async runde() {}
  /** Hält der Wagen auf diesem Feld an, obwohl noch Schritte übrig sind? */
  haelt() { return false; }
  /** Beim Überfahren von f (auch beim Landen, davor). Ergebnis 'halt' beendet die Fahrt */
  async vorbei() {}
  /** Auf f gelandet. true: erledigt, sonst gilt die gewöhnliche Wirkung */
  async landen() { return false; }
  /** Nach dem Zug von i */
  async danach() {}
  /** Was nur diese Karte weiß und alle gleich wissen müssen (geht jede Runde zum Abgleich an alle) */
  stand() { return null; }
  setzStand() {}
  /** Eigene Zeichen auf der Minikarte. X(p), Y(p): Ort in Tafelpunkten, s: Punkte je Meter */
  malKarte() {}
  /** Eigene Meldungen fürs Extrablatt: [Kürzel, Überschrift, Text, Runden, async b => {}] */
  meldungen = [];
  weg() {}
}
