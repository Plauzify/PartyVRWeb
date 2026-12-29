# Gummibande

Ein schwarz-weißes Horror-Partyspiel für bis zu vier Leute, das direkt im Browser der Meta Quest 3 läuft. Nichts installieren: Seite öffnen, Raum teilen, **In VR spielen** drücken.

**Spielen:** https://plauzify.github.io/PartyVRWeb/

## So geht es los

1. Die Seite im Browser der Quest öffnen und das Mikrofon erlauben, dann läuft der Voicechat.
2. Eine Person drückt **Raum eröffnen** und gibt den fünfstelligen Code oder den Link weiter. Die anderen geben den Code ein und drücken **Beitreten**.
3. Alle drücken **In VR spielen**. In der Lobby stellt die Gastgeberin oder der Gastgeber Karte, Runden und Spielart ein und startet.

Freie Plätze übernehmen Bots, man kann also auch allein spielen. Ohne Brille geht es über **Ohne Brille am Bildschirm spielen** mit Maus und Tastatur.

## Steuerung

| Quest-Controller | Wirkung |
| --- | --- |
| Greiftaste | Dinge greifen, auch die Zigaretten (links am Gürtel), das Feuerzeug (rechts) und den Joint (Mitte) |
| Zeigefinger-Taste | Auswählen, schießen, Feuerzeug zünden |
| A oder X halten | Mittelfinger |
| B | Menü: Mikrofon, Lautstärken, Augenhöhe neu messen, Spiel verlassen |
| Y | Auf dem Spielbrett: Karte, Punkte und Sicht von oben (Tastatur: Tab), sonst Menü |
| Stick hineindrücken | Die Blickrichtung wird wieder zu vorn |

Rauchen: Schachtel am Gürtel greifen, Zigarette an den Mund halten, Feuerzeug zünden und dranhalten. Der Joint geht genauso: Drei Züge, dann siehst du die Welt eine Minute lang bunt und die anderen sehen deine roten Augen. So lange dauert es auch, bis der nächste am Gürtel steckt.

## Was drin ist

- **Fünf Spielbretter** mit rund 100 Feldern und vielen Abzweigungen: Rummel des Grauens, Villa Blutrausch, Blutige Bucht, Fleischfabrik, Höllenkessel.
- **28 Minispiele**, überwiegend Geschick und Action (Werfen, Schießen, Ausweichen, Klettern, Balancieren, Fahren), dazu ein paar mit Gedächtnis, Wissen und Glück. Kurze laufen als Best of 3. Vor jedem Spiel läuft im Kino ein kurzer Film, daneben stehen Ziel und Tastenbelegung. Erst wenn alle bereit sind, geht es hinein.
- **Drei Spielarten:** ganzes Brettspiel, Minispiel-Abend, einzelne Minispiele üben.
- **17 Waffen** und allerlei Hinterhältiges, jede mit sichtbaren Geschossen. Gewürfelt wird, indem man die Würfel wirklich wirft.
- **Alles schwarz-weiß**, nur Blut ist dunkelrot. Wer das nicht mag, stellt es im Menü auf Schwarz.
- **Voicechat** mit räumlichem Klang, die Stimmen kommen aus den Köpfen der Figuren.

## Technik

Statische Seite ohne Bauschritt: Three.js und WebXR für die Darstellung, PeerJS für die Verbindung. Die Geräte sprechen direkt miteinander, der öffentliche PeerJS-Dienst vermittelt nur den Raumcode. Wer den Raum eröffnet hat, hält ihn offen. Geht diese Person, endet die Partie.

Modelle und Texturen entstehen aus Quelltext, die Klänge sind aus dem Godot-Vorgänger des Spiels umgewandelt. Werkzeuge dazu und zum Prüfen liegen in `tools/`:

```
npm install
npm start                  # örtlicher Server
node tools/modelle.mjs     # Modelle neu backen (assets/*.pak)
node tools/fern.mjs        # vereinfachte Fassungen für die Ferne
node tools/ton.mjs ORDNER  # WAV-Dateien aus ORDNER in kleine MP3 wandeln
node tools/vr.mjs lobby    # Durchlauf mit nachgestellter Quest 3
node tools/filme.mjs       # Erklärfilme der Minispiele neu aufnehmen
node tools/kann.mjs        # jedes Minispiel mit nachgestellten Controllern
node tools/netz.mjs        # drei Geräte in einem Raum, samt Stimme
```

Lizenz: MIT. Three.js und PeerJS stehen ebenfalls unter MIT, die Schriften Jolly Lodger unter der SIL Open Font License und Special Elite unter der Apache-Lizenz 2.0.
