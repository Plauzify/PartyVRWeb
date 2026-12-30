# Sparsam bauen (gilt für die Pakete A3 bis T5 und geht dem ausführlichen Auftrag vor)

Der Nutzer will mit wenig Volumen fertig werden. Güte entsteht beim Schreiben, nicht durch viele Prüfrunden. Richtwert: höchstens etwa 60 Werkzeugaufrufe für zehn Spiele.

1. **Lesen, einmal und gebündelt in ein bis zwei Aufrufen:** `docs/helfer.md`, `docs/minispiele.md`, `docs/paket-auftrag.md` (nur der erste Teil), aus `docs/ideen-*.md` nur den Abschnitt deines Pakets (mit `sed`/`awk` ausschneiden), dazu ein fertiges Spiel deiner Form als Vorbild samt seiner Datei in `tools/dinge/` und `tools/koennen/`. Danach nicht weiter im Code herumlesen, nur gezielt mit `grep`.
2. **Modelle zuerst, alle in einem Zug:** `tools/dinge/<kürzel>.mjs` mit den Modellen aller zehn Spiele, einmal bauen. Vorhandene Pakete mitbenutzen (kulisse, grusel, monster, waffen, spielzeug, dinge), zwei bis vier eigene Modelle je Spiel genügen.
3. **Spiele in Zweier- bis Fünfergruppen schreiben:** jede Datei in einem Zug vollständig, mit Text, Tasten, reicher Kulisse, sichtbaren Folgen und dem kurzen Skript in `tools/koennen/<form>/`. Gemeinsames in `_<kürzel>.js`.
4. **Je Gruppe ein gemeinsamer Lauf** von `probe.mjs` (mehrere Titel, `--gleich=2`, mit Bildern) und `kann.mjs`, Ausgaben kürzen (`| cut -c1-200 | tail`), alle Bilder auf **einen** Bogen, einmal ansehen. Alle Fehler gesammelt beheben, noch ein Lauf nur für die geänderten. Fertig.
5. **Nicht machen:** keine Filme (nehme ich auf), kein `zuzweit.mjs` (prüfe ich), keine Balance-Reihen über `--mal=3` hinaus, kein Feinschliff an Dingen, die funktionieren, keine Einzelbilder ansehen.
6. Alle zehn müssen entstehen. Wird es knapp, lieber jedes Spiel einfacher als eines weglassen.
7. **Bericht höchstens 12 Zeilen:** je Titel gut oder welcher Fehler offen ist, dazu nötige Änderungen an fremden Dateien.
