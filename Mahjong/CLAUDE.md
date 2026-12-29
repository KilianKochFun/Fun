# Mahjong (Taiwan, 16 Steine)

Statische Seite ohne Framework, live unter https://kiliankochfun.github.io/Fun/Mahjong/. `npm test` prüft alles.

- `js/steine.js` Steine als Zahlen · `js/hand.js` Schritte bis zum Warten, hilfreiche Steine, Blöcke · `js/tai.js` Punkte
- `js/spiel.js` Ablauf einer Runde (ohne Oberfläche, fragt jeden Platz über `frage`) · `js/gegner.js` Charaktere und Gefahr
- `js/risiko.js` ausgezählte Tabellen (wartet, trifft) und 跟打/筋 · `js/probe.js` Lage erzeugen und viele Male zu Ende spielen, läuft in `js/rechner.js` als Worker
- `js/erklaere.js` Begründung zu einem Abwurf, jede Zahl wird aus der Lage berechnet · `js/brett.js` Tisch von oben (geordnet oder durcheinander)
- `js/partien.js` jede Runde aufzeichnen (Mauer und alle Antworten), exakt nachspielen und eigene Züge bewerten, auch Rufe und Vierlinge · `js/nachlese.js` die Seite dazu. Ändert sich, in welcher Reihenfolge `js/spiel.js` fragt oder zieht, laufen alte Aufzeichnungen nicht mehr
- Unter „5. Unterm Strich“ und bei Rufen steht die Punkterechnung (`punkterechnung` in `js/erklaere.js`): Gewinnquote × Gewinn, minus was andere kosten. „zahlt“ zählt nur eigene Abwürfe
- Urteil und Tabelle dürfen sich nie widersprechen: „Beste Wahl“ ist die Zeile mit den meisten Punkten, keine Möglichkeit wird bevorzugt (29.12.2026: „nicht rufen“ galt bei +48 zu +24 als gleich gut). Schlechter heißt ein Zug ab 3 Standardfehlern (`SICHER` in `js/probe.js`), bei Verdacht wird von 400 auf 1000 und 2000 Durchgänge verlängert. Bleibt es offen, steht der Abstand da und dass er Zufall sein kann. Regel geändert: `REGEL` in `js/partien.js` hochzählen, dann werden gespeicherte Urteile neu gerechnet
- Beim Warten zählt nicht nur die Zahl der Steine: Mitte der Runde gewinnt ein Wind mit zwei übrigen 49 %, eine mittlere Zahl mit drei übrigen 30 % (`WARTEN` in `js/wert.js`). Der Text nennt deshalb selbst gezogen und abgeworfen getrennt
- Gegner (`js/gegner.js`) werfen ab, was die meisten Punkte erwarten lässt: Gewinnchance (`siegchance`, `warteWert` in `js/wert.js`) mal Gewinn minus Gefahr. Bis 29.12.2026 stiegen sie bei jeder Drohung aus und gewannen dadurch nur halb so oft. Die Charaktere unterscheiden sich nur in `rufe`, `vorsicht`, `gier`, `fehler`
- Merkregeln: `js/merkregeln.js` (Regeln und Aufgaben, ohne Oberfläche), `js/merken.js` die Seite. Neue Regel = ein Eintrag in `MERKREGELN`, dazu ein Test. Nur eindeutige Fälle fragen, der Grund nennt die gemessenen Zahlen. Jede Regelseite nennt oben die Lage, für die sie gilt. Tabellen für mehrere Phasen gleichwertig mit Schaltern (Früh, Mitte, Spät), nie eine offen und die anderen eingeklappt. „noch 1“ heißt auf der ganzen Seite Schritte, für übrige Exemplare „davon gibt es noch“
- `js/speicher.js` alles Gemerkte und das Zusammenführen · `js/konto.js` Login mit **denselben Zugängen wie die Mandarin-Seite** (Kilian, 29.12.2026), Vorlage ist `js/konto.js` der Mathe-Seite. Keine Registrierung. An- und Abmelden gilt für alle drei Seiten. Tabelle `mahjong_stand`, Migration einspielen wie im Kopf der Datei in `supabase/migrations/`
- Abgleich: Partien und Lektionen werden vereinigt, Übungszähler je Gerät geführt und addiert, Spielstand und Hausregeln vom neueren Gerät. Test mit Testkonto (nie gleichzeitig mit dem der anderen Seiten): `node --env-file=../../Russisch/.env tests/konto.mjs`
- `js/einstieg.js` sieben Lektionen für Anfänger, Aufgaben dazu in `js/aufgaben.js` (ohne Oberfläche, im Test nachgerechnet), Lektion 7 ist `zeigeGefuehrt` in `js/tisch.js`
- Richtig oder falsch in den Übungen „Abwerfen“ und „Rufen“: erst weniger Schritte, bei gleich vielen mindestens `VORSPRUNG` (1,5) mal so viele hilfreiche Steine. Knappere Fälle werden nicht gestellt. Regel in `rufrat`, der Test rechnet sie mit einer eigenen Formel nach
- Wert eines Abwurfs: immer beide Zahlen in zwei Feldern, unter Steinen oben die Schritte und darunter die hilfreichen Steine, im Text nebeneinander (`wertmarke`, `wert` in `js/app.js`). Nie durch Punkt oder Strich ersetzen und nicht mit Komma schreiben, das liest sich wie eine Kommazahl (Kilian, 29.12.2026). Ein schlechterer Abwurf kostet immer genau einen Schritt, hat dann aber meist mehr hilfreiche Steine, darum steht der Vorrang der Schritte dabei.
- `js/woerter.js` Fachwörter. `fach('id', 'Text')` macht ein Wort antippbar, nicht in Knöpfe setzen
- `js/app.js` Start und Bausteine · `js/tisch.js` Spieltisch · `js/trainer.js` Abwerfen, Warten · `js/seiten.js`, `js/formen.js` Regeln, Denken, Stellungen
- Neue Stellung: Zeile in `js/formen.js`. Der Test rechnet nach, ob sie wirklich auf das wartet, was dasteht.
- Hausregeln: Standardwerte in `js/tai.js`, Nutzer ändern sie auf der Regelseite (nur im Browser gespeichert).
- Bilder: FluffyStuff/riichi-mahjong-tiles (CC0). 白 und Blumen zeichnet `stil.css`.
- Chinesisch mit Zhuyin, kein Pinyin.
- Ändert sich das Verhalten der Gegner stark, gelten die Tabellen in `js/risiko.js` und `js/wert.js` nicht mehr. Dann `werkzeug/auszaehlen.mjs` laufen lassen (Anleitung im Kopf), Zahlen einsetzen und `REGEL` in `js/partien.js` hochzählen. Der Test vergleicht sie grob mit der Simulation.
