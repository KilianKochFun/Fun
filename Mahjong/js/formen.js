// Bekannte Stellungen. Worauf sie warten, rechnet hand.js aus, die Texte prüft tests/formen.test.js.
export const FORMEN = [
  ['雙頭', 'ㄕㄨㄤ ㄊㄡˊ', 'Beidseitig', '45p 東東', '36p', 'Zwei Nachbarn mit Platz auf beiden Seiten. Die beiden Steine liegen immer drei auseinander: 1-4-7, 2-5-8, 3-6-9.'],
  ['中洞', 'ㄓㄨㄥ ㄉㄨㄥˋ', 'Loch in der Mitte', '46p 東東', '5p', 'Nur die Mitte fehlt. Halb so gut wie beidseitig.'],
  ['邊張', 'ㄅㄧㄢ ㄓㄤ', 'Am Rand', '12p 東東', '3p', 'Bei 1-2 und 8-9 geht es nur in eine Richtung.'],
  ['單吊', 'ㄉㄢ ㄉㄧㄠˋ', 'Fehlendes Paar', '5p', '5p', 'Alle Sätze fertig, nur der zweite Paarstein fehlt. Die schlechteste Wartung: höchstens drei Steine.'],
  ['對碰', 'ㄉㄨㄟˋ ㄆㄥˋ', 'Zwei Paare', '55p 88p', '58p', 'Eins wird Drilling, das andere bleibt Paar. Je Paar sind nur noch zwei Steine übrig.'],
  ['', '', 'Vier in einer Reihe', '2345p', '25p', 'Eine Folge ist fertig, der Stein am Ende wartet auf sein Paar. Immer die beiden Enden.'],
  ['三面聽', 'ㄙㄢ ㄇㄧㄢˋ ㄊㄧㄥ', 'Fünf in einer Reihe', '34567p 東東', '258p', 'Zwei beidseitige Wartungen nebeneinander. Vom kleinsten Stein aus in Dreierschritten zählen.'],
  ['', '', 'Sieben in einer Reihe', '2345678p', '258p', 'Zwei Folgen und ein einzelner Stein: die Enden und die Mitte.'],
  ['', '', 'Drilling mit Nachbar', '3334p', '245p', 'Entweder ist 333 fertig und die 4 sucht ihr Paar, oder 33 ist das Paar und 34 wartet beidseitig.'],
  ['', '', 'Drilling mit Lücke', '3335p', '45p', 'Wie eben, nur wartet 35 auf das Loch in der Mitte.'],
  ['', '', 'Drilling und Reihe', '2223456p', '13467p', 'Erst 222 als Satz lesen (3456 wartet auf 3 und 6), dann 22 als Paar (23456 wartet auf 1, 4 und 7).'],
  ['', '', 'Zwei Drillinge mit Brücke', '3334555p', '23456p', 'Liegt ein Stein zwischen zwei Drillingen, hilft alles von eins darunter bis eins darüber.'],
  ['九蓮寶燈', 'ㄐㄧㄡˇ ㄌㄧㄢˊ ㄅㄠˇ ㄉㄥ', 'Neun Lampen', '1112345678999p', '123456789p', 'Alle neun Steine der Farbe machen fertig. Beim Üben gut, im Spiel fast nie.'],
].map(([zeichen, zhuyin, name, hand, warten, text]) => ({ zeichen, zhuyin, name, hand, warten, text }));

export const REGELN = [
  ['Sechs Blöcke zählen', 'Du brauchst fünf Sätze und ein Paar, also sechs Blöcke. Hast du schon sechs, wirf Einzelsteine ab. Hast du sieben, löse den schwächsten Block auf.'],
  ['Was ein Einzelstein wert ist', 'So viele Steine machen aus ihm einen Block: Wind oder Drache 3, eine 1 oder 9 11, eine 2 oder 8 15, alles von 3 bis 7 19. Deshalb gehen Ehren und Ränder zuerst.'],
  ['Lücken vergleichen', 'Beidseitig hilft mit 8 Steinen, Loch und Rand mit 4, ein zweites Paar mit 4. Behalte im Zweifel die beidseitige Form.'],
  ['Prozente im Kopf', 'Am Anfang sind rund 120 Steine unsichtbar. Jeder hilfreiche Stein bringt also gut 0,8 % pro Zug. 20 Steine: etwa 17 % beim nächsten Zug, 43 % in drei Zügen.'],
  ['Rufen oder nicht?', 'Rufen lohnt sich, wenn du danach wirklich einen Schritt weiter bist. Ohne Fortschritt verlierst du nur die verdeckte Hand.'],
  ['Wann es gefährlich wird', 'Drei Auslagen oder mehr als zehn Abwürfe: Rechne damit, dass jemand wartet. Am sichersten ist, was derjenige selbst schon abgeworfen hat.'],
];
