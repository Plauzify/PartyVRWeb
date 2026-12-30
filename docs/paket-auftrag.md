# Auftrag für ein Minispielpaket

Lies zuerst ganz: `docs/helfer.md`, `docs/minispiele.md` und die dort genannten Vorbilder, dann dein Paket in `docs/ideen-1.md` (A, Z) oder `docs/ideen-2.md` (D, T). Schau auch kurz, was in deinem Ordner schon fertig ist: Dein Spiel darf keinem anderen gleichen, weder in der Handlung der Hände noch im Ort.

Dir gehören nur: die Spieldateien deines Pakets in `src/spiele/<form>/`, `src/spiele/<form>/_<kürzel>*.js`, `tools/dinge/<kürzel>.mjs`, `assets/<kürzel>.pak`, `tools/koennen/<form>/<deine dateien>.js`, `assets/filme/<deine filme>.webm`, `tmp/<kürzel>/`.

Mach ein Spiel nach dem anderen ganz fertig (bauen, prüfen nach allen fünf Punkten, Bilder ansehen, nachbessern), nicht alle halb. Schreib einfach das nächste, wenn eins steht, bis alle fertig sind. Die Idee ist eine Vorgabe für die Handlung der Hände, die Einzelheiten darfst du besser machen. Gern gewalttätig, mit hochwertiger Kulisse und eigenen detaillierten Modellen.

Schüsse und Würfe auf Menschen werden mit `figur(i, a, b, dicke)` aus `src/kern/treffer.js` geprüft (echte Körperform, meldet Kopf, Brust, Bauch, Arm, Bein), Hindernisse halten sie auf (`wand` in `spiel.js` oder eine eigene `Trefferwelt`).

- **alle** (Ordner `alle`, `static form = 'alle'`): jeder gegen jeden mit echter Einwirkung aufeinander.
- **zwei** (Ordner `zwei`, `static form = 'zwei'`): Die beiden Partner brauchen einander wirklich. Wo es sich ohne Krampf anbietet, auch mit drei und vier Teams spielbar machen (`static maxTeams`, Prüfung mit `--teams=3,4`).
- **drei** (Ordner `drei`, `static form = 'drei'`): Der Einzelne hat jedes Mal eine ganz andere, mächtige Rolle mit eigenem Blick auf das Geschehen, die drei müssen zusammenarbeiten. Beide Seiten machen Spaß und sind ausgewogen (35 bis 65 Prozent Siege bei Bots, `--mal=6`). `textSolo` und `tastenSolo` sind Pflicht. Die Spielweise in `tools/koennen/drei/` kann beide Rollen (`g.solo === h.me` prüfen, `kann.mjs … --allein` testet den Einzelnen).
- **team** (Ordner `team`, `static form = 'team'`): läuft mit zwei, drei und vier Zweierteams, also vier, sechs und acht Leuten. Alle drei Größen funktionieren, bleiben flüssig und sind fair (`probe.mjs` prüft ohne `--teams` alle drei). Kulisse und Aufstellung wachsen mit. Partner haben getrennte Aufgaben, Übergaben, gemeinsamen Takt, müssen reden, dazu direkte Einwirkung auf die anderen Teams.

Schlussbericht: Tabelle Titel, geprüft mit welchem Ergebnis (bei `drei` mit Siegverteilung, bei `team` für 2, 3 und 4 Teams), bekannte Schwächen, dazu Fehler oder Wünsche am Gerüst (`spiel.js` und andere fremde Dateien) mit genauer Stelle.

# Die 28 alten Spiele überarbeiten (Pakete R1 bis R3)

Die alten Spiele stehen in Sammeldateien und stammen aus der Zeit vor dem neuen Gerüst. Ihre Ideen bleiben, sie sollen aber neben den neuen nicht abfallen: gewalttätiger, detaillierter, mit mehr Einwirkung aufeinander.

- **R1** (Kürzel `mgr1`): `src/spiele/kampf.js` (Friedhofsschicht, Watschenmann, Hau den Toten, Schlachttakt, Kanonendonner) und `src/spiele/werfen.js` (Apfelschuss, Säulenheilige, Messerwerfer, Tickt bei dir)
- **R2** (Kürzel `mgr2`): `src/spiele/arena.js` (Sägewerk, Dünnes Eis, Autoscooter, Tauziehen) und `src/spiele/bewegung.js` (Der Schlund, Sargfahrt, Höllenflug, Drahtseilakt, Wenn sie guckt, Rollstuhlrennen)
- **R3** (Kürzel `mgr3`): `src/spiele/fummeln.js` (Endkontrolle, Heißer Draht, Tellertanz, Raucherpause, Spiegelgeist) und `src/spiele/kopf.js` (Knochenxylophon, Falltür-Quiz, Blinder Griff, Schierlingsbecher)

Dir gehören die genannten Spieldateien, `tools/dinge/<kürzel>.mjs`, `assets/<kürzel>.pak` (höchstens 1,4 MB), `tools/koennen/<form>/…` für diese Titel, deren Filme in `assets/filme/`, `tmp/<kürzel>/`. Titel und Klassen bleiben, der Eintrag in `src/spiele/liste.js` auch.

Für jedes Spiel:
1. Erst spielen lassen (`probe.mjs --bilder`, `kann.mjs`) und Bilder ansehen: Was ist kahl, klein, schwer zu verstehen, zahm, zu kurz?
2. **Kulisse** neu und reich: Vordergrund, Mitte, Ferne, eigenes Licht, Leben im Hintergrund, zwei bis fünf eigene neue Modelle je Spiel.
3. **Gewalt und Folgen**: Wer verliert, bei dem sieht man es: Blut, Stücke, Stümpfe, Asche, zerquetschte Dinge. Mitspieler dürfen einander stören, wo es passt.
4. **Echte Treffer**: Schüsse und Würfe nach der wahren Körperform (`figur` aus `src/kern/treffer.js`), Hindernisse halten sie auf, sichtbare Geschosse.
5. **Länge**: 60 bis 100 Sekunden am Stück oder drei bis fünf Runden. Steigerung gegen Ende.
6. **Texte** nach dem Muster in `docs/minispiele.md` (`text`, `tasten`), genau und kurz, sie müssen zum neuen Ablauf passen.
7. Alle fünf Prüfungen aus `docs/minispiele.md`, Film neu aufnehmen.
Schlussbericht wie oben.
