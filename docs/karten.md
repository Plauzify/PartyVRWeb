# Karten bauen

Vorher `docs/helfer.md` lesen. Danach diese Dateien ganz: `src/brett/karte.js` (Grundklasse, jedes Feld und jeder Haken ist kommentiert), `src/brett/bahn.js` (macht aus der Karte die Welt), `src/brett/brett.js` (Ablauf), `src/brett/ereignisse.js` (Vorbilder für Ereignisse), `src/brett/waffen.js` (`einsatz`), `src/brett/leben.js` (Schwärme, Kolosse, Arme). `src/brett/karten/_probe.js` zeigt Brücke, sperrbares Tor, Drehweg, eigenes Feld, eigenes Ereignis.

## Was eine Karte ist
Eine Karte ist ein eigener Ort mit eigener Mechanik wie in Mario Party. Wer sie einmal gespielt hat, erzählt davon: „die mit dem Zug“, „die im Bauch“. Sie ersetzt alles Frühere, nichts von den alten Karten wird übernommen, auch keine alten Aufbauten als Hauptsache.

Pflicht für jede Karte:
- **Hauptmechanik**, die das ganze Brett verändert und die man von fast überall sieht (Zug, steigende Säure, Uhrzeiger als Brücke …). Sie läuft nach klaren Regeln, die man in zwei Sätzen erklären kann, und man kann sie zum eigenen Vorteil nutzen oder anderen damit schaden.
- **Verzweigungen**: mindestens 9 Kreuzungen, davon mindestens 6 mit echter Wahl, 16 bis 24 Wege, 120 bis 165 Felder, mindestens drei Höhenlagen, mindestens eine Strecke, die über oder unter einer anderen verläuft. Keine Sackgassen (`tools/karten.mjs` prüft das), auch nicht, wenn Wege gesperrt oder verlegt sind. Der Weg vom Start zu jedem Sternplatz soll 12 bis 45 Felder lang sein.
- **Bequemlichkeit**: mindestens eine Abkürzung mit Preis oder Risiko, mindestens ein Beförderungsmittel (Zug, Aufzug, Boot, Seil), ein Ort, an dem man sich heilen kann, zwei bis fünf Läden, gut lesbare Wegnamen.
- **Ein oder zwei eigene Feldarten** (`arten`), höchstens fünf.
- **Mindestens sieben eigene Ereignisse** (`ereignisse`), davon die meisten fest an ihrem Ort (`fest: [['A-B', 4, 'e', 'name']]`), sodass man am Ort sieht, was droht: Das Fallbeil hängt über dem Feld, der Kran steht daneben. Mindestens drei Ereignisse, bei denen alle etwas mit ihren Händen tun (`b.jeder(ui, bot)`): ducken, fangen, ziehen, kurbeln, schießen, festhalten. Mindestens zwei, die andere Wagen treffen, und eins, das selten und gewaltig ist.
- **Drei eigene Meldungen** fürs Extrablatt (`meldungen`).
- **Zehn bis fünfzehn Animationen**, die immer laufen, auch wenn nichts passiert, dazu die der Ereignisse. Weich, mit Gewicht, nie im Takt der Musik. Ein Koloss oder Wahrzeichen, das man von überall sieht und das lebt.
- **Deckung**: Aufbauten halten Schüsse auf. Es soll freie Schussbahnen über 20 bis 45 m geben und Ecken, hinter denen man sicher ist. Bewegte große Dinge kommen mit `haelt(obj, id)` in die Trefferwelt.
- **Kurze Vorstellung** in `anfang(b)`: höchstens 12 Sekunden, zeigt Hauptmechanik und Besonderheit (am besten aus der Riesensicht: `await b.riesig(true)`, `b.ansage`, zeigen, `await b.riesig(false)`).
- Eigene Zeichen auf der Minikarte (`malKarte`), wenn sich etwas bewegt oder sperrt.

## Dateien
- `src/brett/karten/<id>.js`: `export default class extends Karte`. Mehrere Dateien sind erlaubt (`<id>-ereignisse.js`).
- Eigene Modelle: `tools/dinge/<id>.mjs` → `node tools/modelle.mjs <id>` → `assets/<id>.pak`, höchstens 2,6 MB. In der Klasse `static paket = '<id>'` und dazu `export const paket = '<id>'`. Namen der Modelle beginnen mit einem Kürzel der Karte. Fernfassungen für große Modelle: im eigenen Paket als `name~` mitliefern (grobes Netz, ein Fünftel der Dreiecke), dann nimmt `Batch` sie von selbst.
- Eigene Texturen (Boden, Fahrbahn): eigene Datei `src/brett/karten/<id>-stoff.js`, dort mit `eigen('<id>_boden', (g, r, o) => {…})` anmelden (1024 × 1024 Punkte, `r` ist ein Rng, muss kacheln), siehe `src/kern/texturen.js`. Kein Pflaster und keine Erde wie bei den anderen.
- Eigene Geräusche: `tools/klang-<id>.mjs` nach dem Muster von `tools/klang.mjs`, Namen `k_<id>_…`, höchstens zehn, zusammen unter 400 KB. Die Musik wählt man aus: `fabrik kirmes pirat spuk vulkan spiel1 spiel2 spiel3`.
- Eintrag in `src/brett/karten.js` macht der Koordinator. Zum Prüfen genügt überall die Kennung statt der Nummer.

## Regeln für den Ablauf (wichtig, sonst laufen die Geräte auseinander)
- Alles in `anfang, runde, vorbei, landen, danach, ereignisse, meldungen` läuft auf allen Geräten gleich und nacheinander. Zufall nur aus `b.rng`. Entscheidungen und Leistungen von Spielern kommen über `b.wahl, b.waehle, b.entscheid, b.jeder, einsatz` und sind danach überall bekannt. Nie abhängig von `rig`, Uhrzeit oder Bildrate rechnen, was Münzen, Felder oder Leben ändert.
- Zustand der Karte (`stand()`, `setzStand(s)`): alles, was sich im Spiel ändert, klein und als einfache Daten. `setzStand` muss das Aussehen passend dazu herstellen.
- `takt(dt, t)` ist nur Aussehen. `t` ist die gemeinsame Uhr in Sekunden: Bewegungen als Funktion von `t` rechnen, dann sehen alle dasselbe.
- `scope.tween(sek, fn, ease)`, `scope.wait`, `scope.until` für Abläufe. Alles, was in die Szene gehängt wird, wieder entfernen, auch bei Abbruch (`scope.onStop`).
- Im Teammodus sitzen zwei Leute in einem Wagen. `i` ist der Vertreter des Wagens. `b.team(i)` sind alle darin, `b.gruppen` ein Vertreter je Wagen, `b.andere(i)` Vertreter der Gegner, `b.gegner(i)` alle gegnerischen Leute, `b.name(i)` der Name, `b.verb(i, 'fährt', 'fahren')` Name mit passendem Verb, `b.mein(i)` ob das eigene Gerät dazugehört. Münzen und Leben immer nur einmal je Wagen ändern.
- Ein Ereignis dauert 5 bis 18 Sekunden, ein großes höchstens 25. Wer nicht dran ist, soll etwas zu sehen oder zu tun haben.

Nützlich: `b.geld(i, n)`, `await b.leben(i, n, von)`, `b.ding(j, id)`, `await b.dinge(i, () => b.tuete.ding())`, `await b.sprung(i, feld)` (versetzen mit Blende), `b.stelleAlle()`, `await b.ansage(titel, text, sek)`, `b.ruf(…)` (hält nicht auf), `await b.wahl(i, titel, text, [['Ja'], ['Nein', 'Zusatz', gesperrt]], botNummer)`, `await b.waffe(i, 'pistole', {n: 3})` (Waffe schenken und sofort schießen lassen), `b._brand(i, sek)`, `b.wagen[i]` (`position, mitte(y), seite(i), stell(feld), setz(ort, richtung), localToWorld`), `b.P[i]` (`feld, coins, stars, hp, items`), `b.bahn` (`felder[f].pos/dir/s/weg/art/zusatz`, `weg(id)`, `ort(weg, s, quer)`, `ziele(a, n)`, `schritte(a, z)`, `naechst`, `flaeche(x, z, y)`, `verlege`), `b.huelle.strahl(a, b)`.

Eigene Bewegung eines Wagens (Aufzug, Zug, Katapult): `w.setz(ort, richtung)` je Bild, danach `b.P[i].feld = ziel; w.stell(ziel)`. Der Fahrer sitzt darin: nie schneller als 9 m/s ohne Blende, keine Drehung über 60 Grad je Sekunde, kein Rollen, Beschleunigung weich. Für wilde Flüge erst `rig.iris` schließen oder aus der Riesensicht zeigen.

Beispiel, alle mit den Händen:
```js
schaufeln: { titel: 'Kohlen nachlegen', lauf: async (b, i) => {
  await b.ansage('Kohlen nachlegen', 'Pumpt mit beiden Fäusten auf und ab. Jeder Hub bringt eine Münze.', 2.2);
  const r = await b.jeder(async i => { let n = 0, hoch = false; const t0 = W.t; await b.scope.until(() => { const y = (rig.L.palm.y + rig.R.palm.y) / 2 - rig.head.y; if (y > -0.25) hoch = true; if (hoch && y < -0.55) { hoch = false; n++; for (const h of rig.hands) h.buzz(0.6, 60); } return W.t - t0 > 7; }); return n; },
    async () => { await b.scope.wait(7); return b.scope && Math.round(6 + Math.random() * 6); });
  for (const k of b.gruppen) b.geld(k, Math.min(15, b.team(k).reduce((a, j) => a + (r[j] | 0), 0)));
} }
```
Ohne Brille (Maus, `!rig.xr`) muss jede Aufgabe auch irgendwie gehen, sie darf nur nie hängen bleiben: immer eine Höchstzeit.

## Aufbau der Welt
Einheiten sind Meter, der Wagen ist etwa 1,3 × 3,4 m, Augenhöhe im Wagen 1,6 m. Die Karte liegt um den Ursprung, Wege innerhalb von etwa 85 m. Bis 24 m Höhe ist gut, darüber nur Kulisse.
- `knoten: {A: [x, z]}` auf dem Gelände oder `[x, y, z]` in fester Höhe. `wege` in Fahrtrichtung, Kurven mit mindestens 7 m Radius, Steigung höchstens 25 %. `frei: true` für Brücken, Rampen, Balkone, Stege (das Gelände bleibt darunter), `stoff: ['dielen', 0.6]`, `rand: false | 'modell'`, `stuetze: false | 'modell'`, `eigen: true`, wenn die Karte die Fahrbahn selbst zeichnet oder der Weg sich bewegt (`verlege`). Wege mit unterschiedlichem Stoff machen die Orientierung leicht.
- `land(x, z)` ist die Höhe des Geländes, Wege ebnen es von selbst ein. Darf auch Becken, Schluchten, Terrassen, einen ganzen Riesenleib formen.
- `kulisse(h)`: `h.setz(id, x, z, dreh, groesse, y)` festes Modell (kommt samt Trefferzone in den Sammelaufruf), `h.b` ist der `Batch`, `h.belege(x, z, radius)` hält Streugut fern, `h.g` ist die Gruppe für alles Bewegte, `h.haelt(obj, idOderGeometrie)` macht Bewegtes schussfest, `h.rauch(ort, staerke)` Rauchfahne. Bewegte Teile in `this` merken und in `takt` bewegen.
- `streu`, `dichte`, `gaeste`, `bauten`, `leben`, `laterne`, `haus(f, seite, setz)` (Laden und Rad selbst gestalten) siehe `karte.js`. Eigene Läden, eigene Laternen, eigene Geländer machen viel aus.
- `licht: {sun, shade, fog: [ton, nah, fern, 1]}`, `himmel` (siehe `sky` in `kulisse.js`), `sichtweite` (Meter, ab der Festes wegfällt, üblich 130 bis 170).

Jede Gegend der Karte braucht ein eigenes Gesicht: fünf bis sieben Orte mit Namen, an denen man sofort weiß, wo man ist. Vordergrund mit feinen Einzelheiten am Wegrand, Mitte mit großen Aufbauten, Ferne mit Silhouette. Neue Modelle: 25 bis 45, davon mindestens fünf große, aufwendige. Vorhandene Pakete (`kulisse, grusel, spielzeug, dinge, monster, kolosse`) dürfen als Beiwerk dazu, das Gesicht der Karte sind die neuen.

Leistung: von jedem Feld aus höchstens 110 Zeichenaufrufe und 420.000 Dreiecke (`tools/karten.mjs` zeigt beides). Aufbau der Karte unter 1,5 Sekunden.

## Prüfen
Alles mit der Kennung der Karte, Bilder mit Read ansehen und so lange nachbessern, bis es wirklich stark aussieht. Bilder aus der Sicht des Fahrers zählen am meisten.
1. `node tools/karten.mjs <id> --felder=2,18,34,50,66,82,98,114 --blick=x,y,z,yaw,pitch;…` → `tmp/k<id>-a.png` (von oben), `-f…`, `-v…`.
2. `node tools/brett.mjs <id> --ohne --runden=5 --tempo=8 --max=75 --teams=0,4 --bilder=10,25,40` (ohne Minispiele, geht schnell).
3. `node tools/vr.mjs stationen e:<ereignis> e:<ereignis> … --karte=<id>` (bis fünf auf einmal), auch einmal mit `--teams=3`: nachgestellte Quest, jedes Ereignis läuft, Bilder `tmp/y-e-<ereignis>-0.png`.
4. `node tools/doppelbrett.mjs <id> --teams=0,3`: zwei verbundene Geräte rechnen dieselbe Partie. Steht dort „Stand vom Gastgeber übernommen“ oder „verschieden“, rechnet etwas nicht gleich, dann suchen und beheben.
5. `node tools/treffer.mjs <id>`: Trefferzonen der Kulisse gegen das Sichtbare, über 90 % Übereinstimmung.
Jede Prüfung unter zwei Minuten, nie zwei gleichzeitig.
