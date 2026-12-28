// Computergegner. Alle rechnen mit denselben Zahlen wie der Trainer, gewichten sie aber nach Charakter.
import { ARTEN, istEhre, farbe } from './steine.js';
import { abwuerfe, schritte } from './hand.js';

export const CHARAKTERE = {
  kuai: { name: '阿快', zhuyin: 'ㄚ ㄎㄨㄞˋ', kurz: 'Hat es eilig', text: 'Ruft fast alles und gewinnt oft, aber billig.', rufe: 1, vorsicht: .15, gier: 0, fehler: 0 },
  wen: { name: '阿穩', zhuyin: 'ㄚ ㄨㄣˇ', kurz: 'Spielt sicher', text: 'Ruft selten und wirft nichts Gefährliches, sobald jemand kurz vor dem Gewinn aussieht.', rufe: .35, vorsicht: 1, gier: .1, fehler: 0 },
  da: { name: '阿大', zhuyin: 'ㄚ ㄉㄚˋ', kurz: 'Will groß gewinnen', text: 'Sammelt eine Farbe oder Drillinge. Achte darauf, welche Farbe nie abgeworfen wird.', rufe: .7, vorsicht: .3, gier: 1, fehler: 0 },
  xin: { name: '阿新', zhuyin: 'ㄚ ㄒㄧㄣ', kurz: 'Fängt gerade an', text: 'Wirft öfter mal das Falsche ab.', rufe: .6, vorsicht: .05, gier: 0, fehler: .4 },
  lao: { name: '阿老', zhuyin: 'ㄚ ㄌㄠˇ', kurz: 'Kann alles', text: 'Schnell, wenn es geht, vorsichtig, wenn es sein muss.', rufe: .85, vorsicht: .6, gier: .3, fehler: 0 },
};

// Wie bedrohlich wirkt ein Spieler? Viele Auslagen und eine lange Runde heißen: Er wartet vermutlich schon.
export function drohung(s) {
  const offen = s.offen.filter(o => o.art !== 'ankong').length;
  return Math.min(1, .05 + offen * .17 + Math.max(0, s.geworfen.length - 5) * .05);
}
// Grobe Schätzung von 0 (sicher) bis 1, dass ein Abwurf jemandem zum Gewinn verhilft.
export function gefahr(stein, partie, platz, sicht = partie.sichtbar(platz)) {
  let gut = 1;
  partie.spieler.forEach((s, j) => {
    if (j === platz) return;
    let r;
    if (s.geworfen.includes(stein)) r = .06;
    else if (istEhre(stein)) r = [.7, .7, .3, .06, 0][sicht[stein]];
    else { const z = stein % 9; r = (z === 0 || z === 8 ? .45 : z === 1 || z === 7 ? .65 : .85) * (1 - .12 * (sicht[stein] - 1)); }
    const farben = new Set(s.offen.filter(o => o.stein < 27).map(o => farbe(o.stein)));
    if (s.offen.length >= 2 && farben.size === 1 && stein < 27) r *= farben.has(farbe(stein)) ? 1.25 : .7;
    gut *= 1 - Math.min(1, r) * drohung(s) * .6;
  });
  return 1 - gut;
}

// Dieselbe Schätzung als Wahrscheinlichkeit. Geeicht an 7900 Runden zwischen den Gegnern (rund 400000 Abwürfe).
export const gefahrInProzent = g => .16 * g * g;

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
    if (schritte(h, s.offen.length + (k.art === 'ankong' ? 1 : 0)) <= vorher && (k.art === 'ankong' || c.vorsicht < .9)) return { art: 'kong', kong: k };
  }
  const sicht = partie.sichtbar(platz), rest = Int8Array.from(sicht, x => Math.max(0, 4 - x));
  const l = abwuerfe(s.hand, s.offen.length, rest), min = l[0].schritte;
  if (c.fehler && partie.zufall() < c.fehler) return { art: 'abwurf', stein: l[Math.floor(partie.zufall() * Math.min(5, l.length))].stein };
  const gef = l.map(x => gefahr(x.stein, partie, platz, sicht));
  const druck = Math.max(...partie.spieler.map((x, j) => (j === platz ? 0 : drohung(x))));
  // Aussteigen: Wer noch weit weg ist und eine echte Drohung sieht, wirft nur noch das Sicherste.
  if (min >= 1 && druck * c.vorsicht > (min >= 2 ? .3 : .5)) return { art: 'abwurf', stein: l[gef.indexOf(Math.min(...gef))].stein };
  const plan = c.gier >= 1 ? lieblingsfarbe(s) : null;
  let best = null, wert = -Infinity;
  l.forEach((x, k) => {
    let w = -(x.schritte - min) * 40 + x.summe - gef[k] * c.vorsicht * 60;
    if (plan && plan.n >= 10 && min > 0 && x.stein < 27 && farbe(x.stein) !== plan.f) w += 45;
    if (istEhre(x.stein) && s.hand[x.stein] >= 2) w -= 6 * c.gier;
    if (w > wert) { wert = w; best = x.stein; }
  });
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
