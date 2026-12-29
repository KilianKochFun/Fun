// Merkregeln: kurze Regeln mit Aufgaben. Ohne Oberfläche, damit tests/merkregeln.test.js alles nachrechnen kann.
// Neue Regel: ein Eintrag in MERKREGELN. aufgabe(z) liefert { frage, hinweis, optionen: [{ steine, liegt?, wert? }, …], richtig, grund }, nur eindeutige Fälle.
import { hanzi, mische } from './steine.js';
import { TREFFER } from './risiko.js';
import { WARTEN, klasse } from './wert.js';

const zu = (n, z) => Math.floor(z() * n), eins = (l, z) => l[zu(l.length, z)], punkte = x => `${x < 0 ? '−' : '+'}${Math.abs(x)}`;
const gemischt = (z, frage, hinweis, gut, schlecht, grund) => { const optionen = mische([gut, schlecht], z); return { frage, hinweis, optionen, richtig: optionen.indexOf(gut), grund }; };
export const KLAR = 20;   // so viele Punkte müssen zwei Warten auseinanderliegen, damit gefragt wird

function zahlen(z) {
  const s = 1 + zu(3, z), n = 6 + zu(16, z), a = zu(34, z); let b; do b = zu(34, z); while (b === a);
  if (z() < .5) { const gut = { steine: [a], wert: { schritte: s - 1, summe: s === 1 ? 2 + zu(6, z) : n } }, schlecht = { steine: [b], wert: { schritte: s, summe: gut.wert.summe + 8 + zu(16, z) } };
    return gemischt(z, 'Welchen Stein wirfst du ab?', 'Unter jedem Stein steht, was nach dem Abwurf gilt.', gut, schlecht, `Ohne ${hanzi(a)} fehlt dir ein Schritt weniger. Die ${schlecht.wert.summe} hilfreichen Steine bei ${hanzi(b)} bringen dich erst dorthin, wo du mit ${hanzi(a)} schon bist.`); }
  const gut = { steine: [a], wert: { schritte: s, summe: Math.ceil(n * 1.5) + zu(8, z) } }, schlecht = { steine: [b], wert: { schritte: s, summe: n } };
  return gemischt(z, 'Welchen Stein wirfst du ab?', 'Unter jedem Stein steht, was nach dem Abwurf gilt.', gut, schlecht, `Gleich viele Schritte, aber ${gut.wert.summe} statt ${n} hilfreiche Steine.`);
}

const auf = (f, l) => l.map(k => f * 9 + k - 1), namen = l => l.map(hanzi).join(' oder ');
function seiten(z) {
  const f = zu(3, z), g = zu(3, z), a = 2 + zu(6, z), gut = { steine: auf(f, [a, a + 1]), wartet: auf(f, [a - 1, a + 2]) };
  const b = 1 + zu(7, z), art = zu(3, z), schlecht = art === 0 ? { steine: auf(g, [b, b + 2]), wartet: auf(g, [b + 1]), name: 'Loch' } : art === 1 ? (z() < .5 ? { steine: auf(g, [1, 2]), wartet: auf(g, [3]), name: 'Rand' } : { steine: auf(g, [8, 9]), wartet: auf(g, [7]), name: 'Rand' }) : (w => ({ steine: [w], wartet: [w], name: 'Einzelstein' }))(27 + zu(7, z));
  if (schlecht.steine.some(i => gut.steine.includes(i) || gut.wartet.includes(i))) return seiten(z);
  return gemischt(z, 'Auf welche Form wartest du lieber?', 'Alles andere in deiner Hand ist fertig. Von den Steinen liegt noch keiner.', gut, schlecht,
    `${gut.steine.map(hanzi).join('')} wartet auf ${namen(gut.wartet)}, zusammen 8 Steine. ${schlecht.steine.map(hanzi).join('')} wartet nur auf ${namen(schlecht.wartet)}, das sind ${art === 2 ? 3 : 4}.`);
}

// Die Lage zu „Wind oder Zahl?“: 17 Steine, fünf Sätze fertig, zwei einzelne übrig. wann = in wie viel % der Fälle früh, Mitte, spät (15.300 Runden der Computergegner).
export const LAGE = { saetze: [[0, 1, 2], [4, 5, 6], [15, 16, 17], [20, 21, 22], [31, 31, 31]], uebrig: [27, 10], wann: { früh: 11, mitte: 46, spät: 43 } };
// Anderer Fall: vier Sätze fertig, dazu Paar + zwei Nachbarn + ein Wind. Dann muss der Wind weg.
export const AUSNAHME = { paar: [10, 10], folge: [11, 12], wind: 27, wartet: [10, 13] };
export const wartenAuf = (i, noch, phase) => WARTEN[phase][klasse(i)][noch - 1];
// Der Merksatz als Rechnung: Soll man die Zahl t (noch n da) statt des Windes (noch w da) behalten?
export const lieberZahl = (w, t, n, phase) => phase !== 'spät' && w === 1 && n >= 2 && klasse(t) === 'rand';
const PHASENTEXT = { früh: 'Es ist früh in der Runde.', mitte: 'Es ist Mitte der Runde.', spät: 'Es ist spät in der Runde.' };
function wind(z) {
  for (const zahlBleibt = z() < .4; ;) {
    const w = 27 + zu(7, z), t = zu(27, z), lw = zu(3, z), lt = zu(3, z), phase = eins(['früh', 'mitte', 'mitte', 'spät', 'spät'], z), a = wartenAuf(w, 3 - lw, phase), b = wartenAuf(t, 3 - lt, phase), zahl = lieberZahl(3 - lw, t, 3 - lt, phase);
    if (zahl !== zahlBleibt || (zahl ? b[1] - a[1] : a[1] - b[1]) < KLAR || Math.sign(a[1] - b[1]) !== Math.sign(a[0] - b[0])) continue;
    const bleibt = zahl ? t : w, weg = zahl ? w : t, [x, y] = zahl ? [b, a] : [a, b], ohne = i => ({ steine: [i], liegt: i === w ? lw : lt });
    return gemischt(z, 'Alles andere ist fertig. Welchen von den zwei übrigen wirfst du ab?', PHASENTEXT[phase], ohne(weg), ohne(bleibt),
      `Von ${hanzi(w)} gibt es noch ${3 - lw}, von ${hanzi(t)} noch ${3 - lt}. Mit ${hanzi(bleibt)} gewinnst du etwa ${x[0]} % der Runden (${punkte(x[1])} Punkte im Schnitt), mit ${hanzi(weg)} ${y[0]} % (${punkte(y[1])}).`);
  }
}

const TREFFERART = i => (i >= 27 ? 'ehre' : ['rand', 'zwei', 'drei', 'mitte', 'mitte', 'mitte', 'drei', 'zwei', 'rand'][i % 9]);
export const trifft = (i, sichtbar) => (i >= 27 ? TREFFER.ehre : TREFFER[TREFFERART(i)][0])[sichtbar - 1];
function sicher(z) {
  for (;;) {
    const a = z() < .6 ? 27 + zu(7, z) : zu(27, z), b = zu(34, z), la = zu(3, z), lb = zu(3, z), x = trifft(a, la + 1), y = trifft(b, lb + 1);
    if (a === b || y < 2 * x || y - x < 2) continue;
    const q = p => (p < .5 ? 'fast nie' : `in ${String(p).replace('.', ',')} % der Fälle`);
    return gemischt(z, 'Ein Gegner wartet wohl schon. Welcher Stein ist sicherer?', 'Er hat beide noch nicht abgeworfen.', { steine: [a], liegt: la }, { steine: [b], liegt: lb },
      `Wenn er wartet, trifft ${hanzi(a)} ${q(x)}, ${hanzi(b)} ${q(y)}.${a >= 27 && la ? ' Auf einen Wind oder Drachen kann er nur mit einem Paar oder als Einzelstein warten, und dafür sind kaum noch welche da.' : ''}`);
  }
}

export const MERKREGELN = [
  { id: 'zahlen', titel: 'Erst Schritte, dann Steine', kurz: 'Solange du noch nicht wartest', aufgabe: zahlen,
    regel: 'Nimm den Abwurf mit weniger Schritten. Bei gleich vielen den mit mehr hilfreichen Steinen.',
    warum: 'Ein Schritt weniger heißt, dass dir ein passender Stein weniger fehlt. Beide Zahlen stehen beim Spielen unter jedem Stein, oben die Schritte, unten die hilfreichen Steine.' },
  { id: 'seiten', titel: 'Zwei Seiten vor einer', kurz: 'Welche Form du stehen lässt', aufgabe: seiten,
    regel: 'Lass zwei Nachbarn stehen, die auf beiden Seiten passen, zum Beispiel 三筒四筒. Loch, Rand und Einzelstein sind schwächer.',
    warum: `Auf zwei Seiten helfen bis zu 8 Steine statt 3 oder 4. Mitte der Runde gewinnst du damit ${WARTEN.mitte.seiten[0]} %, mit einem einzelnen Stein höchstens ${Math.max(...['ehre', 'rand', 'zwei', 'mitte'].flatMap(k => WARTEN.mitte[k].map(x => x[0])))} %.` },
  { id: 'wind', titel: 'Wind oder Zahl?', kurz: 'Fünf Sätze fertig, zwei Steine übrig', aufgabe: wind, tabelle: true,
    regel: 'Behalte den Wind oder Drachen und wirf die Zahl ab. Ausnahme: Vom Wind gibt es nur noch einen und du hast eine 1 oder 9, von der es noch mindestens zwei gibt. Dann behalte die Zahl, außer es ist schon spät.',
    warum: 'Du gewinnst auch, wenn ein anderer deinen Stein abwirft. Einen einzelnen Wind oder Drachen braucht kaum jemand, eine 5 passt in drei verschiedene Folgen und bleibt oft auf der Hand.' },
  { id: 'sicher', titel: 'Was ist sicher?', kurz: 'Wenn ein Gegner wohl schon wartet', aufgabe: sicher, gefahr: true,
    regel: 'Zwei Dinge zählen: welcher Stein es ist und wie viele davon schon liegen. Winde und Drachen sind sicherer als 1 und 9, die sind sicherer als 2 und 8, und 3 bis 7 sind am gefährlichsten. Je mehr davon schon liegen, desto sicherer.',
    warum: 'Auf eine Zahl kann er mit einer Folge warten, dafür braucht er keinen zweiten davon. Auf einen Wind oder Drachen wartet er nur mit genau demselben Stein in der Hand. Liegen schon zwei und du hast einen, bleibt dafür nur noch ein einziger.' },
];
