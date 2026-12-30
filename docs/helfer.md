# Regeln für alle, die gleichzeitig an Gummibande bauen

Gummibande ist ein Partyspiel für die Meta Quest 3 im Browser (Three.js 0.188, WebXR, kein Build-Schritt, reine ES-Module). Wurzel: das Hauptverzeichnis des Repositorys.

## Zusammenarbeit
- Es arbeiten viele Helfer im selben Ordner. Ändere nur Dateien, die dir gehören (steht in deinem Auftrag). Alles andere nur lesen. Brauchst du dort eine Änderung, schreib sie genau in deinen Schlussbericht und bau so lange einen Umweg in deiner Datei.
- Kein `git add`, `commit`, `push`, `checkout`, `stash`, `reset`. Nichts löschen, was du nicht selbst angelegt hast. Keine fremden Prozesse beenden, niemals `taskkill` auf Edge oder Node insgesamt.
- Zwischendateien nach `tmp/<dein Kürzel>/` (git ignoriert den Ordner).
- Prüfprogramme holen sich selbst einen freien Platz (`tools/platz.mjs`). Steht dort „warte auf freie Prüfplätze“, ist das normal. Höchstens `--gleich=2`, nie zwei Prüfungen gleichzeitig starten, jede einzelne unter zwei Minuten halten.
- Hängt etwas zweimal an derselben Stelle: anderen Weg nehmen, nicht endlos probieren. Lieber neun fertige Dinge und ein ehrlich gemeldetes Problem als zehn halbe.
- Nicht nachfragen, selbst entscheiden. Keine weiteren Helfer starten.

## Stil (vom Auftraggeber, streng)
- Schwarz-Weiß wie ein sehr alter, gruseliger Zeichentrickfilm: ruhige klare Flächen, saubere Tuschekonturen, schlanke detaillierte Formen, kein Knuddel-Look. Gern abgefuckt, blutig, unheimlich.
- Einzige Farbe: dunkles Rot, nur für Blut und blutige Dinge (`KIND.blood` im Modell, `blood: true` bei Körpern, `fx.blood`). Nichts leuchtet rot. Einzige Ausnahme ist die Rauschsicht.
- Kein Flackern, kein Filmkorn, keine Schraffur, die mit dem Blick wandert, nichts wippt zur Musik. Bewegung ist weich und hat ein Gewicht.
- Nichts hängt dauerhaft vor den Augen. Tafeln sind immer lesbar und verdecken nichts.
- Text im Spiel ist Deutsch: ruhig, präzise, ganze Sätze, du-Form, keine Emojis, keine Werbesprache, kein Gedankenstrich als Satzbaustein.
- Kein Hinweis auf Selbstverletzung oder Erhängen als Spielhandlung, nichts Sexuelles, keine echten Personen. Cartoon-Gewalt mit viel Blut ist erwünscht.

## Code
- Kommentare und Namen auf Deutsch wie im Bestand, kurz und sachlich. Dichte Schreibweise ist hier üblich, aber höchstens etwa 400 Zeichen je Zeile, damit man es noch lesen kann.
- Nichts Neues installieren, keine fremden Dateien laden. Alle Modelle entstehen mit dem eigenen Werkzeug (`tools/modell/`, `tools/dinge/*.mjs`), alle Texturen in `src/kern/texturen.js`.
- Leistung: Die Quest 3 braucht 72 Bilder je Sekunde für zwei Augen. Ganze Szene unter 500.000 Dreiecken und unter 120 Zeichenaufrufen (`many`, `Batch` benutzen). In Bildschritten nichts anlegen, was sich vermeiden lässt.
- Netz: Alle Geräte rechnen dieselbe Partie mit demselben Startwert (`Rng`). Was der Zufall entscheidet und alle sehen müssen, kommt aus dem gemeinsamen Rng, reine Zierde darf `rand()` nehmen.

## Modelle bauen
`tools/dinge/<paket>.mjs` exportiert `default { name: () => Model }`. `node tools/modelle.mjs <paket>` schreibt `assets/<paket>.pak`. Ansehen:
`node tools/bild.mjs "tools/werkstatt.html?paket=X&m=a,b&dreh=25&hoch=10&spalten=4&linie=0.0014&zoom=1" tmp/<kürzel>/x.png 1800 1100`, danach das Bild mit Read anschauen und nachbessern.
Vorbilder für guten Detailgrad: `tools/dinge/waffen.mjs`, `grusel.mjs`, `figuren.mjs`. Bausteine: `K.box/cyl/torus/tube/lathe/prism/sheet/ball`, `new Form(k).ball/cone/tube/box/…/mirror/warp` (Distanzfeld, organisch), `m.add(g, {tone, gloss, kind, bones, line, h, tris}, pos, rotGrad)`, `m.stroke` (Tuschelinie auf der Oberfläche), `m.at(pos, rot, maßstab, fn)`, `m.point(name, pos)`, `skull`, `klecks`, `spritzer`. Maßstab bei `m.at` ist eine Zahl, nie eine Liste.

## Schlussbericht
Kurz auf Deutsch: was fertig ist, was geprüft wurde (Befehl und Ergebnis), was fehlt oder schwach ist, welche Änderungen du in fremden Dateien brauchst.

Eigene Felder eines Spiels nicht `gr` oder `start` nennen: Die Namen sind in `Spiel` vergeben.
