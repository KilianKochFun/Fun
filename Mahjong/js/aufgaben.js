// Aufgaben für den Einstieg. Reine Rechnung ohne Oberfläche, damit tests/einstieg.test.js alles nachprüfen kann.
import { alleSteine, farbe, hanzi, istEhre, lies, liste, mische, zaehle, zahl } from './steine.js';
import { abwuerfe, bloecke, hilfreich, istFertig, schritte, wartet } from './hand.js';

const zu = (n, z) => Math.floor(z() * n), eins = (l, z) => l[zu(l.length, z)];
const viele = (n, ein, mehr) => `${n} ${n === 1 ? ein : mehr}`;
const art = i => (i < 31 ? 'Wind' : 'Drache');

// ---------- 1 Steine ----------
export function steinAufgaben(z = Math.random) {
  const falsche = i => { const l = i < 27 ? [i % 9 + (i + 9) % 27 - (i + 9) % 9, i % 9 + (i + 18) % 27 - (i + 18) % 9, ...(i % 9 ? [i - 1] : []), ...(i % 9 < 8 ? [i + 1] : []), i - i % 9 + (i % 9 + 4) % 9] : [27, 28, 29, 30, 31, 32, 33].filter(x => x !== i); return mische([...new Set(l)].filter(x => x !== i), z).slice(0, 5); };
  const gesucht = [zu(9, z), 9 + zu(9, z), 19 + zu(8, z), 18, 31 + zu(3, z), 27 + zu(4, z), 9 + zu(9, z)];
  return mische([...new Set(gesucht)], z).map(i => ({ typ: 'waehle', frage: i, steine: mische([i, ...falsche(i)], z), richtig: [i],
    grund: i === 18 ? 'Die 一條 ist der Vogel, alle anderen 條 sind Bambusstäbe.' : i === 33 ? 'Der weiße Drache ist nur ein leerer Rahmen.' : i >= 27 ? '' : `${'萬筒條'[farbe(i)]} sind ${['die Steine mit dem roten Zeichen unten', 'die Kreise', 'die Bambusstäbe'][farbe(i)]}. Hier sind es ${zahl(i)}.` }));
}

// ---------- 2 Sätze ----------
export const ARTEN_TEXT = [['folge', 'Folge'], ['drilling', 'Drilling'], ['paar', 'Paar'], ['nichts', 'Nichts davon']];
const GRUPPEN = [
  ['345p', 'folge', 'Drei Nachbarn in derselben Farbe.'], ['789s', 'folge', 'Drei Nachbarn in derselben Farbe.'], ['123m', 'folge', 'Drei Nachbarn in derselben Farbe.'],
  ['777s', 'drilling', 'Dreimal derselbe Stein.'], ['中中中', 'drilling', 'Dreimal derselbe Stein. Mit Winden und Drachen geht nur das.'],
  ['55p', 'paar', 'Zweimal derselbe Stein. Du brauchst genau eins davon.'], ['北北', 'paar', 'Zweimal derselbe Stein. Du brauchst genau eins davon.'],
  ['東南西', 'nichts', 'Winde haben keine Reihenfolge. Sie gehen nur als Drilling oder Paar.'], ['中發白', 'nichts', 'Drachen haben keine Reihenfolge. Sie gehen nur als Drilling oder Paar.'],
  ['3m 4p 5s', 'nichts', 'Die Zahlen passen, aber es sind drei verschiedene Farben.'], ['246s', 'nichts', 'Zwischen den Zahlen sind Lücken.'], ['19p 1p', 'nichts', 'Nach der 9 geht es nicht mit der 1 weiter.'],
];
export function satzAufgaben(z = Math.random) {
  const zieh = (a, n) => mische(GRUPPEN.filter(g => g[1] === a), z).slice(0, n);
  const erste = mische([...zieh('folge', 1), ...zieh('drilling', 1), ...zieh('paar', 1), ...zieh('nichts', 3)], z).map(([t, r, grund]) => ({ typ: 'wahl', frage: 'Was ist das?', hand: lies(t), optionen: ARTEN_TEXT, richtig: [r], grund }));
  return [...erste, finde(z), finde(z), finde(z)];
}
const istSatz = l => { const [a, b, c] = [...l].sort((x, y) => x - y); return (a === b && b === c) || (c < 27 && farbe(a) === farbe(c) && b === a + 1 && c === a + 2); };
export function saetzeIn(l) { const s = new Map(); for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) for (let c = b + 1; c < l.length; c++) { const x = [l[a], l[b], l[c]].sort((p, q) => p - q); if (istSatz(x)) s.set(x.join(), x); } return [...s.values()]; }
function finde(z) {
  for (;;) {
    const l = mische(alleSteine(false), z).slice(0, 7), s = saetzeIn(l);
    if (s.length === 1 && l.filter(i => i < 27).length >= 5) return { typ: 'drei', frage: 'Tippe die drei Steine an, die einen Satz bilden.', hand: l.sort((a, b) => a - b), richtig: s[0], grund: s[0][0] === s[0][2] ? 'Dreimal derselbe Stein: ein Drilling.' : 'Drei Nachbarn in derselben Farbe: eine Folge.' };
  }
}

// ---------- 3 Fertig? ----------
function fertigeHand(offen, z) {
  for (;;) {
    const c = zaehle([]), p = zu(34, z); c[p] += 2;
    for (let k = offen; k < 5; k++) if (z() < .3) c[zu(34, z)] += 3; else { const a = zu(3, z) * 9 + zu(7, z); c[a]++; c[a + 1]++; c[a + 2]++; }
    if (c.every(n => n <= 4)) return c;
  }
}
export function fertigAufgaben(z = Math.random) {
  const ja = mische([true, false, true, false, z() < .5, z() < .5], z);
  return [3, 3, 2, 2, 1, 0].map((offen, k) => {
    let c = fertigeHand(offen, z);
    while (!ja[k]) {   // einen Stein austauschen, sodass genau einer fehlt
      const d = Int8Array.from(c), l = liste(d); d[eins(l, z)]--; const i = zu(34, z); if (d[i] < 4) d[i]++;
      if (schritte(d, offen) === 0) { c = d; break; }
    }
    const b = bloecke(c, offen), halb = b.filter(x => x.art === 'halb')[0], paar = b.some(x => x.art === 'paar'), n = 5 - offen;
    return { typ: 'wahl', frage: 'Ist diese Hand fertig?', hand: liste(c), offen, optionen: [['ja', 'Fertig'], ['nein', 'Noch nicht']], richtig: [ja[k] ? 'ja' : 'nein'], bloecke: b,
      grund: ja[k] ? `${viele(n, 'Satz', 'Sätze')} und ein Paar${offen ? `, dazu ${viele(offen, 'offener Satz', 'offene Sätze')}` : ''}. Zusammen fünf Sätze und ein Paar.` : !paar ? 'Es fehlt das Paar.' : halb ? `${halb.steine.map(hanzi).join('')} ist noch kein Satz.` : 'Ein Satz ist noch nicht fertig.' };
  });
}

// ---------- 4 Warten ----------
const WARTEFORMEN = [[['45', 1], '45'], [['46', 1], '46'], [['12', 1], '12'], [['55', '88'], '5588'], [['5'], '5'], [['2345'], '2345']];
export function warteAufgaben(z = Math.random) {
  const l = WARTEFORMEN.map(([[a, b]]) => {
    const f = zu(3, z) * 9, zahlen = [...a].map(Number), rand = a === '12', d = rand ? 0 : zu(10 - Math.max(...zahlen) - (a === '2345' ? 0 : 0), z) - (Math.min(...zahlen) - 1 ? zu(Math.min(...zahlen), z) : 0);
    let form = zahlen.map(n => n + d); if (rand && z() < .5) form = [8, 9];
    if (form.some(n => n < 1 || n > 9) || (a === '45' && (form[0] < 2 || form[1] > 8))) form = zahlen;
    const hand = form.map(n => f + n - 1);
    if (b === 1) { const e = 27 + zu(7, z); hand.push(e, e); }
    if (b === '88') { const e = 27 + zu(7, z); hand.push(e, e); }
    return aufgabe(hand, f);
  });
  return l;
  function aufgabe(hand, f) {
    const c = zaehle(hand), offen = (16 - hand.length) / 3, w = wartet(c, offen);
    const palette = [...Array.from({ length: 9 }, (_, k) => f + k), ...new Set(hand.filter(istEhre))];
    return { typ: 'warten', frage: 'Welcher Stein fehlt noch? Es können mehrere sein.', hand: liste(c), offen, palette, richtig: w, anzahl: hilfreich(c, offen).summe };
  }
}

// ---------- 5 Abwerfen ----------
// Wozu gehört der Stein in dieser Hand?
export function rolle(c, offen, i) {
  if (istEhre(i)) return c[i] === 1 ? `${hanzi(i)} steht allein. Ein ${art(i)} passt in keine Folge, er braucht zwei gleiche.` : c[i] === 2 ? `${hanzi(i)}${hanzi(i)} ist ein Paar.` : `${hanzi(i)} ist ein fertiger Drilling.`;
  const nah = [-2, -1, 1, 2].filter(d => zahl(i) + d >= 1 && zahl(i) + d <= 9 && c[i + d]);
  if (c[i] === 1 && !nah.length) return `${hanzi(i)} steht allein, ohne Nachbarn${zahl(i) === 1 || zahl(i) === 9 ? ', und liegt am Rand' : ''}.`;
  const b = bloecke(c, offen).find(x => x.steine.includes(i) && x.art !== 'einzeln');
  if (!b) return `${hanzi(i)} ist übrig: Seine Nachbarn stecken schon in anderen Blöcken.`;
  if (b.art === 'satz') return `${hanzi(i)} gehört zu ${b.steine.map(hanzi).join('')}, das ist schon ein Satz.`;
  if (b.steine[0] === b.steine[1]) return `${hanzi(i)} gehört zu einem Paar.`;
  const [x, y] = b.steine, fehlt = y - x === 2 ? [x + 1] : [x - 1, y + 1].filter(k => k >= 0 && farbe(k) === farbe(x));
  return `${hanzi(i)} gehört zu ${hanzi(x)}${hanzi(y)}, dafür hilft ${fehlt.map(hanzi).join(' oder ')}.`;
}
// Warum genau dieser Stein? Für den empfohlenen Abwurf.
const zaehlung = (c, offen) => { const n = { satz: 0, paar: 0, halb: 0 }; for (const b of bloecke(c, offen)) if (b.art !== 'einzeln') n[b.art]++; return n; };
export function abwurfgrund(c, offen, i) {
  const r = rolle(c, offen, i); if (/steht allein/.test(r)) return r;
  const d = Int8Array.from(c); d[i]--; const v = zaehlung(c, offen), n = zaehlung(d, offen), alle = v.satz + v.paar + v.halb;
  if (n.satz === v.satz && n.paar === v.paar && n.halb >= v.halb) return `${hanzi(i)} ist übrig: Auch ohne ihn bleiben alle deine Blöcke heil.`;
  if (alle > 6 - offen) return `Du hast ${alle} Blöcke, brauchst aber nur noch ${6 - offen}. Der mit ${hanzi(i)} bringt am wenigsten.`;
  return `Ohne ${hanzi(i)} bleiben dir die meisten hilfreichen Steine.`;
}
// So viel mehr hilfreiche Steine braucht etwas, damit es klar besser ist. Aufgaben mit kleinerem Abstand werden nicht gestellt.
export const VORSPRUNG = 1.5;
export function gute(l) { return l.filter(x => x.schritte === l[0].schritte && x.summe >= l[0].summe - 1).map(x => x.stein); }
const zuKnapp = l => { const ok = gute(l); return l.some(x => x.schritte === l[0].schritte && !ok.includes(x.stein) && l[0].summe < VORSPRUNG * x.summe); };
export function abwurfAufgaben(z = Math.random) {
  return [3, 3, 2, 2, 1, 0].map((offen, k) => {
    for (;;) {
      const berg = mische(alleSteine(false), z), c = zaehle(berg.splice(0, 17 - 3 * offen)), ziel = 1 + zu(2, z); let l = abwuerfe(c, offen);
      for (let n = 0; n < 30 && l[0].schritte > ziel; n++) { c[l[0].stein]--; c[berg.pop()]++; l = abwuerfe(c, offen); }
      if (l[0].schritte !== ziel) continue;
      const ok = gute(l);
      if (ok.length > 3 || !l[0].summe || zuKnapp(l) || (k < 2 && !ok.some(i => istEhre(i) && c[i] === 1)) || (k > 1 && ok.some(istEhre))) continue;
      return { typ: 'abwurf', frage: 'Welchen Stein wirfst du ab?', hand: liste(c), offen, richtig: ok, liste: l };
    }
  });
}

// ---------- 6 Rufen ----------
export const VON = ['', 'Rechts', 'Gegenüber', 'Links'];
export const folgenMit = (c, i) => (i >= 27 ? [] : [[-2, -1], [-1, 1], [1, 2]].filter(([x, y]) => zahl(i) + x >= 1 && zahl(i) + y <= 9 && c[i + x] && c[i + y]).map(([x, y]) => [i + x, i + y]));
// Rufen oder nicht? Verglichen wird, was danach herauskommt: zuerst die Schritte bis zum Warten, bei gleich vielen die hilfreichen Steine.
// Nach einem Ruf zählt der beste Abwurf. rest = noch nicht sichtbare Steine je Sorte, ohne Angabe sieht man nur Hand und Abwurf.
// Rückgabe: tu, mit (eigene Steine für die Folge), ohne = Lage ohne Ruf, wahl = der beste erlaubte Ruf, knapp = nicht eindeutig,
// verboten = eine Folge wäre richtig, der Abwurf kam aber nicht von links.
export function rufrat(c, offen, stein, von, rest = null) {
  const h = Int8Array.from(c); h[stein]++;
  if (istFertig(h, offen)) return { tu: 'hu' };
  const frei = rest || Int8Array.from(c, (n, i) => 4 - n - (i === stein)), ohne = hilfreich(c, offen, frei);
  const nach = (tu, weg) => { const d = Int8Array.from(c); weg.forEach(i => d[i]--); return { tu, weg, ...abwuerfe(d, offen + 1, frei)[0] }; };
  const reihe = l => l.sort((x, y) => x.schritte - y.schritte || y.summe - x.summe);
  const drilling = c[stein] >= 2 ? [nach('drilling', [stein, stein])] : [], folgen = reihe(folgenMit(c, stein).map(f => nach('folge', f))).slice(0, 1);
  const lohnt = x => (x.schritte !== ohne.schritte ? x.schritte < ohne.schritte : x.summe > ohne.summe && x.summe >= VORSPRUNG * ohne.summe);
  const offenbar = x => x.schritte !== ohne.schritte || x.summe <= ohne.summe || lohnt(x);
  const [wahl, zweite] = reihe([...drilling, ...(von === 3 ? folgen : [])]), ja = !!wahl && lohnt(wahl);
  // Auch zwischen 碰 und 吃 muss der Abstand klar sein
  const gleichauf = ja && !!zweite && zweite.schritte === wahl.schritte && wahl.summe < VORSPRUNG * zweite.summe;
  return { tu: ja ? wahl.tu : 'weiter', mit: ja && wahl.tu === 'folge' ? wahl.weg : null, ohne, wahl: wahl || null, knapp: !!wahl && !offenbar(wahl) || gleichauf, verboten: von !== 3 && !!folgen[0] && lohnt(folgen[0]) };
}
const weg = n => (n === 0 ? 'fehlt dir nur noch ein Stein, du wartest' : n === 1 ? 'fehlt nur noch ein Schritt, bis du wartest' : `fehlen noch ${n} Schritte, bis du wartest`);
export function rufgrund(c, stein, von, r) {
  if (r.tu === 'hu') return `Mit ${hanzi(stein)} sind fünf Sätze und ein Paar komplett. Gewonnen!`;
  const { ohne, wahl: x } = r;
  if (r.tu !== 'weiter') return x.schritte < ohne.schritte ? `${r.tu === 'folge' ? `Mit ${r.mit.map(hanzi).join('')} wird daraus eine Folge.` : `Du hast ${hanzi(stein)} schon zweimal, das wird ein Drilling.`} Danach ${weg(x.schritte)}. Dafür liegt der Satz offen.`
    : `Gleich viele Schritte, aber ${x.summe} statt ${ohne.summe} Steine helfen dir weiter. Dafür liegt der Satz offen.`;
  if (r.verboten && !r.knapp) return `Eine Folge würde sich lohnen, aber 吃 geht nur beim Abwurf von links. Hier kam er ${von === 1 ? 'von rechts' : 'von gegenüber'}.`;
  if (!x) return 'Der Stein passt zu nichts in deiner Hand.';
  if (x.schritte > ohne.schritte) return `Mit dem Ruf wärst du ${x.schritte - ohne.schritte === 1 ? 'einen Schritt' : `${x.schritte - ohne.schritte} Schritte`} weiter weg. Außerdem läge der Satz offen.`;
  if (r.knapp) return `Knapp: gleich viele Schritte, mit Ruf helfen ${x.summe} statt ${ohne.summe} Steine. Dafür läge der Satz offen. Beides ist in Ordnung.`;
  return x.summe === ohne.summe ? `Gleich viele Schritte und gleich viele hilfreiche Steine (${x.summe}). Mit dem Ruf läge der Satz aber offen.` : `Gleich viele Schritte, aber mit dem Ruf helfen dir nur ${x.summe} statt ${ohne.summe} Steine. Außerdem läge der Satz offen.`;
}
export function rufAufgaben(z = Math.random) {
  const naeher = r => r.tu !== 'hu' && r.wahl && r.wahl.schritte < r.ohne.schritte, passt = {
    folge: r => r.tu === 'folge' && naeher(r), drilling: r => r.tu === 'drilling' && naeher(r), mehr: r => (r.tu === 'folge' || r.tu === 'drilling') && !naeher(r),
    sitz: r => r.tu === 'weiter' && r.verboten && !r.wahl, nutzlos: r => r.tu === 'weiter' && !!r.wahl && !r.verboten, hu: r => r.tu === 'hu',
  };
  return ['folge', 'drilling', ...mische(['sitz', 'nutzlos', 'hu', 'mehr', 'nutzlos'], z)].map(was => {
    for (;;) {
      const offen = 1 + zu(2, z), von = was === 'folge' ? 3 : was === 'sitz' ? 1 + zu(2, z) : 1 + zu(3, z), berg = mische(alleSteine(false), z), c = zaehle(berg.splice(0, 16 - 3 * offen)), ziel = was === 'hu' ? 0 : 1 + zu(2, z);
      for (let n = 0; n < 40 && schritte(c, offen) > ziel; n++) { c[berg.pop()]++; c[abwuerfe(c, offen)[0].stein]--; }
      if (schritte(c, offen) !== ziel) continue;
      for (let k = 0; k < 12; k++) {
        const stein = berg[k], r = rufrat(c, offen, stein, von);
        if (!r.knapp && passt[was](r)) return { typ: 'ruf', frage: `${VON[von]} wirft ab:`, stein, von, hand: liste(c), offen, optionen: [['folge', 'Folge', '吃'], ['drilling', 'Drilling', '碰'], ['hu', 'Gewonnen', '胡'], ['weiter', 'Nicht rufen']], richtig: [r.tu], grund: rufgrund(c, stein, von, r), rat: r };
      }
    }
  });
}
