// Wie wahrscheinlich gibt ein Abwurf jemandem den Gewinn? Alle Zahlen sind ausgezählt: 34866 Runden der Computergegner untereinander, mit werkzeug/auszaehlen.mjs.
import { istEhre } from './steine.js';
export const RUNDEN = 38835;

// Anteil in %, der schon wartet: Zeile = offene Sätze (0–4), Spalte = eigene Abwürfe bisher (0–17).
export const WARTET = [
  [0, 0, .1, .4, 1, 2.1, 3.8, 6, 8.4, 11, 13.4, 15.3, 16.9, 17.8, 18, 18.4, 19, 19],
  [.2, .2, .5, 1.7, 3.9, 7.7, 13, 19.4, 26.6, 33.5, 39, 44.6, 48.3, 50.4, 51.5, 52.1, 53, 54.9],
  [1, 1, 1, 4.3, 7.4, 12.8, 18.8, 26.2, 33.4, 39.7, 46, 51.5, 55.5, 58.8, 59.9, 61.2, 60.9, 61.6],
  [14, 14, 14, 14, 20.6, 25.9, 36.4, 43.6, 51.2, 57.1, 61.6, 66.5, 69.3, 71.8, 72.3, 70.1, 67.6, 58.5],
  [77.7, 77.7, 77.7, 77.7, 77.7, 77.7, 77.7, 83.1, 86.6, 90.2, 90.4, 92.5, 90.2, 88.5, 84.7, 83.3, 80.6, 80.6]];
// Schritte bis zum Warten im Schnitt, gleiche Einteilung.
export const SCHRITTE = [
  [4.2, 3.7, 3.3, 2.9, 2.6, 2.3, 2.1, 2, 1.8, 1.8, 1.7, 1.7, 1.7, 1.7, 1.8, 1.8, 1.8, 1.8],
  [3.2, 3.2, 2.8, 2.4, 2.1, 1.8, 1.5, 1.3, 1.1, 1, .9, .8, .8, .7, .8, .8, .8, .7],
  [2.3, 2.3, 2.3, 1.9, 1.6, 1.4, 1.2, 1, .9, .7, .7, .6, .6, .5, .5, .5, .5, .6],
  [1.3, 1.3, 1.3, 1.3, 1.1, .9, .7, .6, .5, .5, .4, .4, .3, .3, .3, .4, .4, .5],
  [.2, .2, .2, .2, .2, .2, .2, .2, .1, .1, .1, .1, .1, .1, .2, .2, .2, .2]];
// Trifft in %, falls er wartet. Spalte = wie viele dieser Art du schon siehst (1–4, deinen eigenen mitgezählt).
export const TREFFER = {
  ehre: [4.6, 2.1, .1, 0],
  // je Zahl: [ohne 筋, halbes 筋, 筋]
  rand: [[8.4, 5.8, 4, 2.8], null, [5.2, 1.9, .3, .1]],        // 1, 9
  zwei: [[9.9, 7.8, 5.9, 4.2], null, [6.4, 4.1, 2, .9]],      // 2, 8
  drei: [[11.8, 10, 8.3, 6.1], null, [8.4, 6.1, 4.3, 2.3]],     // 3, 7
  mitte: [[11.5, 10, 9.1, 6.2], [8.7, 6.9, 5.7, 4.1], [5.5, 3.6, 2.6, 1]],   // 4, 5, 6
  fluss: [.7, .8, .3],                                          // hat er selbst schon abgeworfen
};
const KLASSE = ['rand', 'zwei', 'drei', 'mitte', 'mitte', 'mitte', 'drei', 'zwei', 'rand'];

export function wartetWohl(s) {
  const offen = s.offen.filter(o => o.art !== 'ankong').length;
  return offen >= 5 ? 1 : WARTET[offen][Math.min(17, s.geworfen.length)] / 100;
}
// 筋: Wer die 4 abwirft, hält selten 2-3 oder 5-6. Darum sind 1 und 7 seltener sein Gewinnstein. 0 = nein, 1 = nur auf einer Seite, 2 = ja.
export function suji(stein, s) {
  if (stein >= 27) return 0;
  const z = stein % 9, unten = z >= 3 && s.geworfen.includes(stein - 3), oben = z <= 5 && s.geworfen.includes(stein + 3);
  return z < 3 ? (oben ? 2 : 0) : z > 5 ? (unten ? 2 : 0) : unten + oben;
}
// 跟打: Seit seinem letzten Abwurf hat sich seine Hand nicht geändert. Was seitdem liegen blieb (auch sein eigener Abwurf), ist nicht sein Gewinnstein.
export function frisch(partie, j) {
  const f = new Set();
  for (let k = partie.alle.length - 1; k >= 0; k--) { f.add(partie.alle[k].stein); if (partie.alle[k].platz === j) return f; }
  return new Set();
}
export function trefferquote(stein, s, gesehen) {
  const k = Math.min(3, Math.max(0, gesehen - 1)), eigen = s.geworfen.includes(stein);
  if (istEhre(stein)) return { quote: (eigen ? .0 : TREFFER.ehre[k]) / 100, eigen, suji: 0 };
  const j = suji(stein, s);
  return { quote: (eigen ? TREFFER.fluss[j] : TREFFER[KLASSE[stein % 9]][j][k]) / 100, eigen, suji: j };
}
// { gesamt, je: [{ platz, wartet, quote, eigen, suji, risiko }] }, der gefährlichste Gegner zuerst
export function risiko(stein, partie, platz, sicht = partie.sichtbar(platz)) {
  const je = partie.spieler.flatMap((s, j) => {
    if (j === platz) return [];
    const w = wartetWohl(s), t = trefferquote(stein, s, sicht[stein]), neu = frisch(partie, j).has(stein);
    if (neu) t.quote = 0;
    return [{ platz: j, wartet: w, ...t, frisch: neu, risiko: w * t.quote }];
  }).sort((a, b) => b.risiko - a.risiko);
  return { gesamt: 1 - je.reduce((g, x) => g * (1 - x.risiko), 1), je };
}
