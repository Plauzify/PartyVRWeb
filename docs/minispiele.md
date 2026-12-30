# Minispiele bauen

Vorher `docs/helfer.md` lesen. Vorbilder: `src/spiele/alle/mitternachtsduell.js` (Schießen, Herzen, Runden) und `src/spiele/zwei/schinkenvolley.js` (Laufen, gemeinsamer Ball, Punkte fürs Team). Beide komplett lesen, dazu `src/spiele/spiel.js` (Gerüst, jede Funktion ist kommentiert), `lauf.js` (zu Fuß), `gemein.js` (gemeinsame Dinge), `src/kern/kulisse.js`. In den alten Sammeldateien (`arena.js`, `kampf.js`, `werfen.js`, `bewegung.js`, `fummeln.js`) stehen weitere gute Beispiele für Greifen, Fahrzeuge (`leute.anchor`, `rig.seatOn`), Klettern (`rig.shift`), Fliegen.

## Eine Datei je Spiel
`src/spiele/<form>/<datei>.js` mit genau einer exportierten Klasse, die `Spiel` oder `Lauf` erweitert. Der Prüfserver findet sie sofort, kein Eintrag nötig. Dateien mit `_` am Anfang gelten als Hilfsdateien und dürfen von mehreren Spielen des Pakets benutzt werden (`_mga1.js`).
Eigene Modelle: `tools/dinge/<paket>.mjs` → `node tools/modelle.mjs <paket>` → `assets/<paket>.pak`, geladen über `static paket = 'mga1'` (auch Liste). Höchstens 1,2 MB je Paket. Jedes Spiel soll mindestens zwei bis fünf eigene, detaillierte Modelle bekommen, die sein Thema tragen. Vorhandene Modelle (`dinge, waffen, kulisse, spielzeug, autos, bauten, grusel, kolosse`) dürfen als Umgebung dazu. Namen neuer Modelle mit dem Paketkürzel beginnen (`mga1_waage`).

## Statische Angaben (als einfache Zeichenketten, ein Skript liest sie aus dem Text)
```js
static titel = 'Mitternachtsduell'; static form = 'alle'; // 'zwei' | 'drei' | 'team'
static art = 'Duell'; static runden = 3; static zeit = 40; static musik = 'spuk'; // fabrik finale kirmes menue pirat spiel1 spiel2 spiel3 spuk vulkan
static einheit = 'Punkte'; static guertel = false; // Gürtel nur an, wenn Hände an der Hüfte nicht stören
static letzte = true;   // es gewinnt, wer als Letzter lebt (Spieler oder Team)
static beiZeit = 1;     // dieses Team gewinnt, wenn die Zeit um ist (3 gegen 1: 0 die drei, 1 der Einzelne)
static maxTeams = 4;    // nur bei form 'zwei', wenn es auch mit 3 und 4 Teams geht
static aktiv = false;   // nur bei ruhigen Denk- oder Merkspielen
static text = { ziel, links, rechts, koerper, punkte, tipp };       // je ein bis zwei genaue Sätze
static textSolo = { … }; static tastenSolo = [ … ];                  // 3 gegen 1: für den Einzelnen, beide sind Pflicht
static tasten = [['B', 'greif', 'Messer nehmen'], ['L', 'stick', 'Laufen']]; // L R B · greif trigger stick hand · höchstens vier Zeilen, Text höchstens 32 Zeichen
static film = { ab: 6, folge: true, k: [[x, y, z, zielx, ziely, zielz, öffnung], [ … ]] }; // zwei Kameras relativ zu Platz 0 (Blick nach -z), müssen das Spiel erklären
```
Dauer: ein Durchgang 60 bis 100 Sekunden, oder drei bis fünf kurze Runden von 12 bis 45 Sekunden. `zeit` ist die Obergrenze einer Runde.

## Ablauf
`build()` einmal (Kulisse, Aufstellung, `this.on(...)`, `munition`), `werkzeug()` Werkzeug in die Hände, `neu(runde)` vor jeder Runde alles zurücksetzen (auf allen Geräten gleich, Zufall nur aus `this.rng`), dann je Bild: `ich(i, dt)` für den Menschen an diesem Gerät, `bot(i, dt, b)` für jeden Bot, `immer(dt)` für Anzeige und Bewegung auf jedem Gerät, `fertig()` beendet die Runde früher, `ende()` nach der Runde, `weg()` beim Verlassen. `this.t` ist die gemeinsame Spielzeit: Alles, was sich als Funktion von `this.t` rechnen lässt, braucht kein Netz.

Aufstellung: `reihe, kreis, paare, gegenueber, teamkreis` oder eigene `_st(i, ort, blick)`. `this.w(i, x, y, z)` ist ein Ort am Platz i. Riesen und Zwerge: `gross(i, k)` in `build()`.

## Netz: Wer rechnet was?
- Jedes Gerät rechnet seinen eigenen Menschen, der Gastgeber alle Bots. `net.runs(i)` sagt, ob dieses Gerät Platz i rechnet. Punkte mit `add(i, n)` und `set(i, v)` nur dort, `teamAdd(t, n)`, `wunde`, `sieg(t)` wirken überall (nur einmal rufen: dort, wo der Auslöser gerechnet wird).
- Gemeinsame Dinge (Ball, Kiste, Bombe, die mehrere anfassen): `Koerper` aus `gemein.js`. Gemeinsame Entscheidungen, die niemandem gehören (Wellen, Tore, Zufall mitten im Spiel): nur wenn `this.chef`, dann per `this.send('name', daten)`, und alle führen es in `this.on('name', …)` aus.
- Wer zuerst zugreift: `treffer(name, fn)`, die erste Meldung zählt überall gleich.
- `send` kommt auch bei dir selbst an, aber erst einen Augenblick später. Alles, was andere sehen sollen (Werkzeug in der Hand, Schuss, Treffer, Tür auf), muss über `send` oder `Koerper` oder die Haltung laufen. Stetige Werte höchstens 15-mal je Sekunde senden.
- Der Rang entsteht aus den Punkten, die am Ende verschickt werden. Beide Geräte müssen dasselbe Ergebnis haben.

## Hände und VR
- `rig.L/R`: `pos, quat, palm, tip, dir, vel, down/up/held` (Trigger), `any/anyDown/anyUp` (Trigger oder Greiftaste), `stick`, `buzz(stärke, ms)`, `item`. `this.H` ist die Haupthand (Linkshänder!), `this.N` die andere. Greifen über `this.greif(obj, {r, pose, pos, rot, can, onGrab, onHold, onDrop})`, Werkzeug über `this.hand(i, seite, 'modell', pose)`.
- Gut ist, was es nur in VR gibt: ausholen, zielen, ziehen, drehen, kurbeln, kippen, balancieren, ducken, lehnen, mit beiden Händen halten, hinschauen, hinhören, den Partner wirklich ansehen und mit ihm reden. Kein Spiel, das nur aus Trigger drücken besteht.
- Alles Wichtige liegt zwischen 0,6 und 1,9 m Höhe und höchstens 65 cm vor dem Körper. Augenhöhe ist 1,6 m, auch im Sitzen. Niemand muss wirklich springen oder sich umdrehen (drehen geht mit dem rechten Stick, wenn `rig.walk` gesetzt ist).
- Keine künstliche Beschleunigung der Sicht ohne ruhenden Bezug (Wagen, Rahmen, Griffe), keine Drehung der Sicht ohne Zutun, kein Rollen des Horizonts.
- Waffen feuern sichtbare Geschosse (`munition`, `feuer`). Man muss wirklich zielen: keine Zielhilfe über drei Grad, Treffer nach echter Form, Hindernisse halten Kugeln auf (`wand`).
- Jede Handlung bekommt Antwort: Vibration, Ton am richtigen Ort (`play(name, {at, vol, rate})`), Teilchen, Blut.

## Bots
Bots spielen glaubhaft und sichtbar mit: Hände führen (`b.L/b.R = {p, d, pose}`), Kopf (`b.H = {x, y, z}`), laufen (`_bgeh`). Können hängt an `this.skill` (0,42 bis 0,88). Sie machen Fehler, reagieren mit 0,3 bis 0,7 s Verzug und dürfen nichts wissen, was ein Mensch nicht sehen kann. Bei 3 gegen 1 und in Teams spielen sie jede Rolle, auch als Partner eines Menschen: nicht im Weg stehen, zuspielen, nicht alles allein erledigen.

## Teams
- `zwei`: vier Leute, `this.teams = [[a, b], [c, d]]`. `drei`: `teams[0]` sind die drei, `this.solo` ist der Einzelne. Er braucht andere Aufgabe, anderen Platz, eigene Texte. Ausgewogen: Bei Bots gegen Bots soll jede Seite 35 bis 65 Prozent gewinnen (`--mal=6`).
- `team`: zwei, drei oder vier Zweierteams, also 4, 6 oder 8 Leute. Kulisse und Aufstellung wachsen mit (`this.teams.length`). Muss mit allen drei Größen laufen und flüssig bleiben.
- Partner brauchen einander wirklich: getrennte Aufgaben, Übergaben, gemeinsamer Takt.

## Aussehen
Jedes Spiel hat einen eigenen Ort mit eigener Stimmung, sofort zu unterscheiden, mit Vordergrund, Mitte und Ferne, eigener Beleuchtung (`mood({sun, shade, fog: [ton, nah, fern, 1]})`, `lamp`), Leben im Hintergrund (Dinge, die sich weich bewegen, Zuschauer, Tiere, Dampf). Gern gewalttätig und eklig: Blut, Stücke (`fx.fetzen`, `zerfetz(i)`), Funken, Rauch. Die Anzeigetafel (`hudAt`) hängt frei sichtbar hinter dem Geschehen und verdeckt nichts, nichts steht davor.
Zeichenaufrufe sparen: `Batch` für feste Modelle, `many` für viele gleiche bewegte, `fest(gruppe)` verschmilzt eigene kleine Körper (box, cyl …) zu einem Netz. `Batch.fern` und Fernfassungen laufen von selbst. Ziel unter 100 Aufrufe, unter 400.000 Dreiecke.

## Prüfen (Pflicht für jedes Spiel)
1. `node tools/probe.mjs "=Titel" --bilder --zeit=3,15 --ordner=tmp/<kürzel>`: Bots spielen es durch, keine Fehler, sinnvolle Punkte. Bilder mit Read ansehen, auch von außen (`--blick=x,y,z,yaw,pitch`), und so lange nachbessern, bis es wirklich gut aussieht und man versteht, was los ist.
2. `node tools/probe.mjs "=Titel" --mal=6 --gleich=2 --tempo=6` bei `drei`, `zwei` und `team`: Ausgewogenheit.
3. `node tools/zuzweit.mjs "=Titel"` und noch einmal mit `--gegner`: zwei verbundene Geräte, beide kommen zum selben Ergebnis. Höchstens etwa 40 Nachrichten je Sekunde.
4. Spielweise für einen Menschen in `tools/koennen/<form>/<datei>.js` schreiben (siehe die beiden Vorbilder; Helfer `h`: `hand(seite, ort, richtung)`, `knopf(seite, an, 'trigger'|'squeeze')`, `zug`, `wurf`, `kopfHoch(y)`, `L0`, `blick(yaw, pitch)`, `stick`, `gehe(x, z)`, `bild()`, `V.warte(s)`, `rig`, `w`, `me`) und `node tools/kann.mjs "=Titel" --ordner=tmp/<kürzel>`: Mit nachgestellten Quest-Controllern muss man punkten. Bei `drei` zusätzlich `--allein` für die Rolle des Einzelnen. Das Bild zeigt die Sicht des Menschen: Greift die Hand richtig? Sieht man, was man tun soll?
5. `node tools/filme.mjs "=Titel" --bogen --ordner=tmp/<kürzel>`: Film für die Erklärung, Bilder ansehen, Kameras anpassen.
Mehrere Titel gehen in einem Aufruf (`"=Eins" "=Zwei"`), das ist schneller. Aber jede Prüfung unter zwei Minuten halten.

Geräusche in `assets/ton`: blitz blut boing bonk brodeln dampf donner engel falsch fanfare feuer feuerzeug flattern frech glocke glut hacken herz heuler hover huepf hupe jubel kawumm kichern klick klirr knarz knochen kork kraehe metall minus motor muenze nachladen nagel ohh pfeil pfiff_hoch pfiff_runter platsch pop pust quietsch rakete rattern reifen richtig saege salve schrei schritt0–5 schrot schuss stern stimme0–5 tick tock traurig treffer trommel wind wuerfel wurf zombie zug. Tonhöhe über `rate` macht vieles daraus.

Nachrichten nicht 'los' oder 'raus' nennen, wenn du eigene mit `on(...)` anlegst: Das Gerüst nutzt diese Namen.
