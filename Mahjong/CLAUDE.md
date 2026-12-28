# Mahjong (Taiwan, 16 Steine)

Statische Seite ohne Framework, live unter https://kiliankochfun.github.io/Fun/Mahjong/. `npm test` prüft alles.

- `js/steine.js` Steine als Zahlen · `js/hand.js` Schritte bis zum Warten, hilfreiche Steine, Blöcke · `js/tai.js` Punkte
- `js/spiel.js` Ablauf einer Runde (ohne Oberfläche, fragt jeden Platz über `frage`) · `js/gegner.js` Charaktere und Gefahr
- `js/app.js` Start und Bausteine · `js/tisch.js` Spieltisch · `js/trainer.js` Abwerfen, Warten · `js/seiten.js`, `js/formen.js` Regeln, Stellungen
- Neue Stellung: Zeile in `js/formen.js`. Der Test rechnet nach, ob sie wirklich auf das wartet, was dasteht.
- Hausregeln: Standardwerte in `js/tai.js`, Nutzer ändern sie auf der Regelseite (nur im Browser gespeichert).
- Bilder: FluffyStuff/riichi-mahjong-tiles (CC0). 白 und Blumen zeichnet `stil.css`.
- Chinesisch mit Zhuyin, kein Pinyin.
