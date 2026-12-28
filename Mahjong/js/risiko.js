// Wie wahrscheinlich gibt ein Abwurf jemandem den Gewinn? Alle Zahlen sind ausgezählt: 44867 Runden der Computergegner untereinander.
import { istEhre } from './steine.js';

// Anteil in %, der schon wartet: Zeile = offene Sätze (0–4), Spalte = eigene Abwürfe bisher (0–17).
export const WARTET = [
  [0, 0, .1, .2, .5, 1, 1.6, 2.3, 3.2, 4.1, 4.9, 5.8, 6.7, 7.6, 8.3, 8.7, 9.1, 10.6],
  [.1, .3, .6, 1.1, 2.1, 3.6, 5.6, 8.2, 11.3, 14.7, 18.5, 22.5, 26.3, 29.7, 32.3, 34, 35, 36.7],
  [1.3, 1.3, 1.9, 2.8, 4, 5.7, 8, 10.6, 13.7, 17.2, 21.1, 25.3, 29.7, 33.9, 37.5, 40.3, 42.4, 44.1],
  [5.4, 5.4, 5.4, 8.5, 10.2, 12, 14.6, 17.9, 21.9, 26.5, 30.9, 34.9, 38.8, 42.7, 46.2, 49.2, 51.7, 54.5],
  [32.7, 32.7, 32.7, 32.7, 32.7, 32.7, 34.4, 38.8, 43.3, 46.2, 49.6, 53.8, 57.7, 61.2, 64.3, 66, 66.8, 68.1]];
// Schritte bis zum Warten im Schnitt, gleiche Einteilung.
export const SCHRITTE = [
  [4.1, 3.9, 3.7, 3.5, 3.2, 3.1, 2.9, 2.7, 2.6, 2.5, 2.4, 2.3, 2.2, 2.1, 2.1, 2, 2, 1.9],
  [3.5, 3.3, 3.1, 2.9, 2.8, 2.6, 2.4, 2.2, 2, 1.9, 1.7, 1.6, 1.4, 1.3, 1.3, 1.2, 1.2, 1.1],
  [2.6, 2.6, 2.5, 2.4, 2.2, 2.1, 2, 1.8, 1.7, 1.6, 1.4, 1.3, 1.2, 1.1, 1, .9, .9, .8],
  [1.8, 1.8, 1.8, 1.7, 1.6, 1.6, 1.5, 1.4, 1.3, 1.2, 1.1, 1, .9, .8, .7, .7, .7, .6],
  [1, 1, 1, 1, 1, 1, .9, .9, .8, .7, .7, .6, .5, .5, .4, .4, .4, .4]];
// Trifft in %, falls er wartet. Spalte = wie viele dieser Art du schon siehst (1–4, deinen eigenen mitgezählt).
export const TREFFER = {
  ehre: [4, 1.6, .1, 0],
  // je Zahl: [ohne 筋, halbes 筋, 筋]
  rand: [[6.8, 4.7, 3.1, 2.5], null, [3.5, 1.5, .7, .4]],        // 1, 9
  zwei: [[9.3, 6.7, 5.1, 3.8], null, [4.6, 2.7, 1.5, 1.1]],      // 2, 8
  drei: [[12.4, 9.7, 7.8, 6.3], null, [8.1, 5.2, 3.4, 2.9]],     // 3, 7
  mitte: [[13, 11, 9.5, 7.8], [11, 8.6, 7.1, 5.8], [7.8, 5.8, 4.4, 3.5]],   // 4, 5, 6
  fluss: [1.9, 1.7, 1],                                          // hat er selbst schon abgeworfen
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
  if (istEhre(stein)) return { quote: (eigen ? .2 : TREFFER.ehre[k]) / 100, eigen, suji: 0 };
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
