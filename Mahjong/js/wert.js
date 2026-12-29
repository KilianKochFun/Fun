// Wie gut ist eine Hand? Ausgezählt in Runden der Computergegner, ohne Oberfläche.
// Beim Warten zählt nicht nur, wie viele Steine es noch gibt, sondern auch, wie leicht die anderen sie abwerfen.
import { istEhre } from './steine.js';

// Wartewert je Stein, Spalte = wie viele noch da sind (1–4). 1 = so gut wie ein Wind, von dem noch zwei da sind.
export const WARTEWERT = { ehre: [.65, 1, .9, .9], rand: [.5, .8, .9, .95], zwei: [.35, .65, .8, .85], mitte: [.2, .5, .65, .75] };
// Gemessen: Man wartet nur auf diesen Stein. Je [gewonnen in %, Punkte im Schnitt], Spalte = noch 1, 2, 3 da. Früh heißt noch 46 Steine in der Mauer, Mitte 30, spät 12.
export const WARTEN = {
  früh: { seiten: [78, 195], ehre: [[47, 79], [65, 128], [66, 124]], rand: [[46, 72], [61, 111], [63, 120]], zwei: [[35, 27], [50, 80], [53, 105]], mitte: [[29, 22], [39, 60], [42, 86]] },
  mitte: { seiten: [59, 125], ehre: [[36, 44], [49, 84], [43, 62]], rand: [[34, 29], [47, 68], [42, 56]], zwei: [[26, 8], [36, 38], [36, 53]], mitte: [[20, -11], [27, 22], [30, 37]] },
  spät: { seiten: [36, 61], ehre: [[26, 17], [33, 36], [26, 21]], rand: [[23, 9], [27, 21], [21, 14]], zwei: [[15, -12], [21, 11], [19, 14]], mitte: [[10, -21], [17, -1], [15, 3]] },
};
export const klasse = i => (istEhre(i) ? 'ehre' : i % 9 === 0 || i % 9 === 8 ? 'rand' : i % 9 === 1 || i % 9 === 7 ? 'zwei' : 'mitte');
export const warteWert = steine => steine.reduce((a, t) => a + (t.n > 0 ? WARTEWERT[klasse(t.stein)][Math.min(4, t.n) - 1] : 0), 0);

// Chance, die Runde zu gewinnen: Zeile = Schritte (0–4), v = Wartewert oder hilfreiche Steine, noch = Steine in der Mauer.
const K = [[-2.379, 1.14, .974, -.814], [-6.007, .803, 1.033, -.559], [-8.444, .6, 1.678, -1.073], [-11.773, .553, 2.505, -1.688], [-15.766, .588, 3.512, -2.503]];
export function siegchance(schritte, v, noch) {
  const [a, b, c, d] = K[Math.min(4, schritte)], p = 1 / (1 + Math.exp(-(a + b * Math.log(schritte ? 1 + v : .1 + v) + c * noch / 10 + d * noch * noch / 1000)));
  return p * .4 ** Math.max(0, schritte - 4);
}
export const GEWINN = 244, TREFFERKOSTEN = 138;   // Punkte im Schnitt
