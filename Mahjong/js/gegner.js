// Computergegner. Alle werfen ab, was nach js/wert.js und js/risiko.js die meisten Punkte erwarten lässt, und gewichten nach Charakter.
// rufe: wie gern er ruft · vorsicht: wie teuer ihm ein Treffer vorkommt (1 = so teuer, wie er ist) · gier: sammelt eine Farbe · fehler: Anteil zufälliger Abwürfe
import { ARTEN, istEhre, farbe } from './steine.js';
import { abwuerfe, schritte } from './hand.js';
import { TOT } from './spiel.js';
import { frisch, trefferquote, wartetWohl } from './risiko.js';
import { GEWINN, TREFFERKOSTEN, siegchance, warteWert } from './wert.js';

export const CHARAKTERE = {
  kuai: { name: '阿快', zhuyin: 'ㄚ ㄎㄨㄞˋ', kurz: 'Hat es eilig', text: 'Ruft fast alles und gewinnt oft, aber billig.', rufe: 1, vorsicht: .3, gier: 0, fehler: 0 },
  wen: { name: '阿穩', zhuyin: 'ㄚ ㄨㄣˇ', kurz: 'Spielt sicher', text: 'Ruft selten und wirft nichts Gefährliches, sobald jemand kurz vor dem Gewinn aussieht.', rufe: .35, vorsicht: 3, gier: .1, fehler: 0 },
  da: { name: '阿大', zhuyin: 'ㄚ ㄉㄚˋ', kurz: 'Will groß gewinnen', text: 'Sammelt eine Farbe oder Drillinge. Achte darauf, welche Farbe nie abgeworfen wird.', rufe: .7, vorsicht: .7, gier: 1, fehler: 0 },
  xin: { name: '阿新', zhuyin: 'ㄚ ㄒㄧㄣ', kurz: 'Fängt gerade an', text: 'Wirft öfter mal das Falsche ab.', rufe: .6, vorsicht: .3, gier: 0, fehler: .25 },
  lao: { name: '阿老', zhuyin: 'ㄚ ㄌㄠˇ', kurz: 'Kann alles', text: 'Schnell, wenn es geht, vorsichtig, wenn es sein muss.', rufe: .85, vorsicht: 1, gier: .3, fehler: 0 },
};

// Lohnt sich eine Farbe? Zahl der Steine in der stärksten Farbe plus Ehren.
function lieblingsfarbe(s) {
  const n = [0, 0, 0, 0];
  for (let i = 0; i < ARTEN; i++) n[farbe(i)] += s.hand[i];
  for (const o of s.offen) n[farbe(o.stein)] += 3;
  const f = [0, 1, 2].reduce((a, b) => (n[b] > n[a] ? b : a));
  return { f, n: n[f] + n[3] };
}

export function entscheide(platz, a, partie) {
  const s = partie.spieler[platz], c = CHARAKTERE[s.typ];
  if (a.kannHu || a.hu) return { art: 'hu' };
  return a.art === 'zug' ? zug(platz, a, partie, s, c) : ruf(platz, a, partie, s, c);
}

function zug(platz, a, partie, s, c) {
  for (const k of a.kongs) {
    const vorher = Math.min(...abwuerfe(s.hand, s.offen.length).map(x => x.schritte));
    const h = Int8Array.from(s.hand); h[k.stein] -= k.art === 'ankong' ? 4 : 1;
    if (schritte(h, s.offen.length + (k.art === 'ankong' ? 1 : 0)) <= vorher && (k.art === 'ankong' || c.vorsicht < 2)) return { art: 'kong', kong: k };
  }
  const sicht = partie.sichtbar(platz), rest = Int8Array.from(sicht, x => Math.max(0, 4 - x)), noch = partie.rest() - TOT;
  const l = abwuerfe(s.hand, s.offen.length, rest), min = l[0].schritte;
  if (c.fehler && partie.zufall() < c.fehler) return { art: 'abwurf', stein: l[Math.floor(partie.zufall() * Math.min(5, l.length))].stein };
  // Erwartete Punkte: Gewinnchance mal Gewinn, minus Gefahr mal Kosten. Einen Schritt zurück geht es nur aus Vorsicht.
  const chance = x => siegchance(x.schritte, x.schritte ? x.summe : warteWert(x.steine), noch), vorn = Math.max(...l.filter(x => x.schritte === min).map(chance));
  const gegner = partie.spieler.flatMap((t, j) => (j === platz ? [] : [{ t, w: wartetWohl(t), sicher: frisch(partie, j) }]));
  const plan = c.gier >= 1 && min > 0 ? lieblingsfarbe(s) : null;
  let best = null, wert = -Infinity;
  for (const x of l) {
    let gut = 1; for (const g of gegner) if (!g.sicher.has(x.stein)) gut *= 1 - g.w * trefferquote(x.stein, g.t, sicht[x.stein]).quote;
    let w = (x.schritte === min ? chance(x) : Math.min(chance(x), vorn * .5 ** (x.schritte - min))) * GEWINN * gut - (1 - gut) * TREFFERKOSTEN * c.vorsicht;
    if (plan && plan.n >= 10 && x.stein < 27 && farbe(x.stein) !== plan.f) w += 12;
    if (istEhre(x.stein) && s.hand[x.stein] >= 2) w -= 5 * c.gier;
    if (w > wert) { wert = w; best = x.stein; }
  }
  return { art: 'abwurf', stein: best };
}

function ruf(platz, a, partie, s, c) {
  const jetzt = schritte(s.hand, s.offen.length);
  const nach = weg => { const h = Int8Array.from(s.hand); weg.forEach(i => h[i]--); return abwuerfe(h, s.offen.length + 1)[0].schritte; };
  const plan = c.gier >= 1 ? lieblingsfarbe(s) : null;
  const passt = i => !plan || plan.n < 10 || istEhre(i) || farbe(i) === plan.f;
  const wichtig = a.stein >= 31 || a.stein === 27 + partie.wind(platz) || a.stein === 27 + partie.runde;
  // Wer schon gerufen hat oder fast fertig ist, ruft leichter weiter.
  const lust = nachher => c.rufe + (s.offen.length ? .25 : 0) + (nachher === 0 ? .4 : 0) + (wichtig ? .4 : 0) >= .75;
  if (a.drilling && passt(a.stein)) {
    const n = nach([a.stein, a.stein]);
    if (n < jetzt && lust(n)) return { art: a.kong && c.rufe > .5 ? 'kong' : 'drilling' };
  }
  let best = null, wert = jetzt;
  for (const f of a.folgen) if (passt(a.stein) && !(plan && plan.n < 10)) { const n = nach(f); if (n < wert && lust(n)) { wert = n; best = f; } }
  return best ? { art: 'folge', mit: best } : { art: 'weiter' };
}
