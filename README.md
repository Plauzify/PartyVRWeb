# Gummibande

Ein schwarz-weißes Horror-Partyspiel für bis zu acht Leute, das direkt im Browser der Meta Quest 3 läuft. Nichts installieren: Seite öffnen, Raum teilen, **In VR spielen** drücken.

**Spielen:** https://plauzify.github.io/PartyVRWeb/

## So geht es los

1. Die Seite im Browser der Quest öffnen und das Mikrofon erlauben, dann läuft der Voicechat.
2. Eine Person drückt **Raum eröffnen** und gibt den fünfstelligen Code oder den Link weiter. Die anderen geben den Code ein und drücken **Beitreten**.
3. Alle drücken **In VR spielen**. In der Lobby stellt die Gastgeberin oder der Gastgeber Karte, Runden, Spielart, Teams und Chaos-Party ein und startet.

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

Rauchen: Schachtel am Gürtel greifen, Zigarette an den Mund halten, Feuerzeug zünden und dranhalten. Der Joint geht genauso: Nach drei Zügen siehst du die Welt etwa 30 Sekunden lang bunt, jedes Mal anders, und die anderen sehen deine roten Augen. Wer drei Runden lang nicht zieht, wird dazu gebracht.

## Was drin ist

- **Sechs Spielbretter**, jedes mit eigenen Wegen, Ereignisfeldern und einer eigenen Mechanik: Im Bauch des Riesen, Pestwinkel, Endstation, Der Walfriedhof, Die Uhrwerk-Kathedrale und Das Marionettentheater.
- **228 Minispiele**, keines doppelt: jeder gegen jeden, zwei gegen zwei, drei gegen einen und eigene für Teams, dazu 28 aus der ersten Fassung. Zu Beginn der Runde wird die Art bestimmt, die Teams werden ausgelost. Vor jedem Spiel läuft ein kurzer Film, daneben stehen Ziel und Tastenbelegung. Erst wenn alle bereit sind, geht es hinein.
- **Teammodus** mit zwei, drei oder vier Teams zu zweit im Doppelsitzer: Münzen, Sterne und 300 Leben teilt sich das Team, Waffen und Würfel hat jeder selbst.
- **Chaos-Party:** Wer vor einem Minispiel am Joint zieht, spielt es im Rausch und bekommt dafür mehr.
- **Monster**, die näher kommen, wenn man nicht hinsieht. Wer sie zu nah heranlässt, bezahlt irgendwann dafür.
- **Drei Spielarten:** ganzes Brettspiel, Minispiel-Abend, einzelne Minispiele üben.
- **Waffen** und allerlei Hinterhältiges mit sichtbaren Geschossen. Man muss selbst zielen, und Hindernisse halten Schüsse auf. Gewürfelt wird, indem man die Würfel wirklich wirft.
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
node tools/paar.mjs        # zwei Menschen in einem Wagen: Monster und Schrecken müssen gleich sein
node tools/keile.mjs       # sucht Modelle, bei denen die Tuschekante schwarze Keile wirft
```

Lizenz: MIT. Three.js und PeerJS stehen ebenfalls unter MIT, die Schriften Jolly Lodger unter der SIL Open Font License und Special Elite unter der Apache-Lizenz 2.0.
