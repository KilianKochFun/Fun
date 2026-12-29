import test from 'node:test'; import assert from 'node:assert/strict';
import { alleSteine, farbe, hanzi, mische, zaehle } from '../js/steine.js'; import { abwuerfe, hilfreich, istFertig, schritte, zerlegungen } from '../js/hand.js'; import { wuerfel } from '../js/probe.js';
import { abwurfAufgaben, fertigAufgaben, folgenMit, rolle, rufAufgaben, rufgrund, rufrat, saetzeIn, satzAufgaben, steinAufgaben, VORSPRUNG, warteAufgaben } from '../js/aufgaben.js';
const z = wuerfel(12), N = 60, mal = f => { for (let k = 0; k < N; k++) f(); }, ok4 = l => assert.ok(zaehle(l).every(n => n <= 4));
test('Steine: der gesuchte kommt genau einmal vor', () => mal(() => { const l = steinAufgaben(z); assert.ok(l.length >= 6); for (const a of l) { assert.equal(a.steine.filter(i => i === a.richtig[0]).length, 1); assert.equal(new Set(a.steine).size, a.steine.length); assert.ok(a.steine.length >= 4 && a.steine.every(i => i >= 0 && i < 34)); } }));
test('Sätze: Antwort stimmt mit der Regel überein', () => mal(() => { for (const a of satzAufgaben(z)) { if (a.typ === 'drei') { assert.deepEqual(saetzeIn(a.hand), [a.richtig]); continue; }
  const h = a.hand, gleich = new Set(h).size === 1, folge = h.length === 3 && h[2] < 27 && farbe(h[0]) === farbe(h[2]) && h[1] === h[0] + 1 && h[2] === h[0] + 2; assert.equal(a.richtig[0], folge ? 'folge' : gleich ? (h.length === 3 ? 'drilling' : 'paar') : 'nichts'); } }));
test('Fertig: gegen die Zerlegung geprüft', () => mal(() => { for (const a of fertigAufgaben(z)) { ok4(a.hand); const c = zaehle(a.hand); assert.equal(a.hand.length, 17 - 3 * a.offen); assert.equal(zerlegungen(c, a.offen).length > 0, a.richtig[0] === 'ja'); } }));
test('Warten: genau die Steine, die fertig machen, und alle stehen zur Auswahl', () => mal(() => { const l = warteAufgaben(z); assert.equal(l.length, 6); for (const a of l) { ok4(a.hand); assert.ok(a.richtig.length); assert.ok(a.richtig.every(i => a.palette.includes(i)));
  for (const i of a.palette) { const c = zaehle(a.hand); if (c[i] < 4) { c[i]++; assert.equal(istFertig(c, a.offen), a.richtig.includes(i)); } } } }));
test('Abwerfen: richtige Steine lassen am meisten offen, falsche klar weniger', () => mal(() => { for (const a of abwurfAufgaben(z)) { ok4(a.hand); const l = abwuerfe(zaehle(a.hand), a.offen); for (const x of l) { if (a.richtig.includes(x.stein)) assert.ok(x.schritte === l[0].schritte && l[0].summe - x.summe <= 1); else assert.ok(x.schritte > l[0].schritte || l[0].summe >= VORSPRUNG * x.summe); assert.ok(rolle(zaehle(a.hand), a.offen, x.stein).length > 10); } } }));

// ---------- Rufen: alles noch einmal mit einer eigenen, langsamen Rechnung direkt nach der Formel ----------
// Schritte = 10 − 2·Sätze − Teilsätze − Paar, Sätze + Teilsätze ≤ 5, kleinster Wert über alle Zerlegungen
function formel(c, offen) {
  const d = Int8Array.from(c); let best = 99;
  (function weiter(i, S, T, P) {
    while (i < 34 && !d[i]) i++;
    if (i >= 34) { best = Math.min(best, 10 - 2 * S - T - P); return; }
    const nimm = (l, ...n) => { l.forEach(x => d[x]--); weiter(i, ...n); l.forEach(x => d[x]++); }, da = k => i < 27 && i % 9 + k < 9 && d[i + k] > 0, platz = S + T < 5;
    if (d[i] > 2 && platz) nimm([i, i, i], S + 1, T, P);
    if (da(1) && da(2) && platz) nimm([i, i + 1, i + 2], S + 1, T, P);
    if (d[i] > 1 && !P) nimm([i, i], S, T, 1);
    if (d[i] > 1 && platz) nimm([i, i], S, T + 1, P);
    for (const k of [1, 2]) if (da(k) && platz) nimm([i, i + k], S, T + 1, P);
    nimm([i], S, T, P);
  })(0, offen, 0, 0);
  return best;
}
const nuetzlich = (c, offen, sicht) => { const s = formel(c, offen); let n = 0; for (let i = 0; i < 34; i++) if (c[i] < 4) { c[i]++; if (formel(c, offen) < s) n += 4 - sicht[i]; c[i]--; } return [s, n]; };
const nachRuf = (c, offen, sicht, weg) => { const d = Int8Array.from(c); weg.forEach(i => d[i]--); let best = null; for (let i = 0; i < 34; i++) if (d[i]) { d[i]--; const x = nuetzlich(d, offen + 1, sicht); d[i]++; if (!best || x[0] < best[0] || (x[0] === best[0] && x[1] > best[1])) best = x; } return best; };
const TESTFALL = () => zaehle(lies('68m 1448p 1289s')), VIER = 12;

test('Schrittzahl: Formel 10 − 2S − T − P', () => {
  for (const [t, offen, soll] of [['123m 456m 789m 123p 456p 東東', 0, -1], ['123m 456m 789m 123p 45p 東東', 0, 0], ['5p', 5, 0], ['45p 東東', 4, 0], ['46p 1s 東', 4, 1], ['68m 1448p 1289s', 2, 2], ['147m 258p 369s 東南西北中發白', 0, 10]]) { const c = zaehle(lies(t)); assert.equal(formel(c, offen), soll, t); assert.equal(schritte(c, offen), soll, t); }
  for (let k = 0; k < 150; k++) { const offen = 1 + k % 4, enge = alleSteine(false).filter(i => k % 3 || i < 12), c = zaehle(mische(enge, z).slice(0, 16 + k % 2 - 3 * offen)); assert.equal(schritte(c, offen), formel(c, offen), c.join('')); }
});
test('Nützliche Steine: 4 minus alles Sichtbare', () => {
  const c = zaehle(lies('45p 東東')); assert.equal(hilfreich(c, 4).summe, 8);
  const rest = Int8Array.from(c, n => 4 - n); rest[11] -= 3; rest[14] -= 1; assert.equal(hilfreich(c, 4, rest).summe, 1 + 3);
  for (let k = 0; k < 40; k++) { const offen = 2 + k % 3, l = mische(alleSteine(false), z), h = zaehle(l.slice(0, 16 - 3 * offen)), sicht = zaehle(l.slice(0, 60)), x = hilfreich(h, offen, Int8Array.from(sicht, n => 4 - n)); assert.deepEqual([x.schritte, x.summe], nuetzlich(h, offen, sicht)); }
});
test('Rufen, Testfall: 碰 mit 33 statt 12 Steinen', () => {
  const c = TESTFALL(), r = rufrat(c, 2, VIER, 3); assert.equal(r.tu, 'drilling'); assert.equal(r.knapp, false);
  assert.deepEqual([r.ohne.schritte, r.ohne.summe], [2, 12]); assert.deepEqual(r.ohne.steine.map(x => hanzi(x.stein)), ['七萬', '三條', '七條']);
  assert.deepEqual([r.wahl.schritte, r.wahl.summe], [2, 33]); assert.ok(['一筒', '八筒'].includes(hanzi(r.wahl.stein)));
  const d = Int8Array.from(c); d[VIER] -= 2; const frei = Int8Array.from(c, (n, i) => 4 - n - (i === VIER)); assert.deepEqual(abwuerfe(d, 3, frei).filter(x => x.schritte === 2 && x.summe === 33).map(x => hanzi(x.stein)).sort(), ['一筒', '八筒'].sort());
  const t = rufgrund(c, VIER, 3, r); assert.match(t, /33 statt 12/); assert.match(t, /offen/); assert.doesNotMatch(t, /nicht näher/);
});
test('Rufen: jede Aufgabe folgt der Regel und ist eindeutig', () => { for (let k = 0; k < 14; k++) for (const a of rufAufgaben(z)) {
  const c = zaehle(a.hand), s = a.stein, sicht = zaehle([...a.hand, s]); ok4([...a.hand, s]); const voll = Int8Array.from(c); voll[s]++;
  if (formel(voll, a.offen) === -1) { assert.deepEqual(a.richtig, ['hu']); continue; }
  const ohne = nuetzlich(c, a.offen, sicht), rufe = []; if (c[s] > 1) rufe.push(['drilling', nachRuf(c, a.offen, sicht, [s, s])]);
  if (a.von === 3) for (const m of folgenMit(c, s)) rufe.push(['folge', nachRuf(c, a.offen, sicht, m)]);
  rufe.sort((x, y) => x[1][0] - y[1][0] || y[1][1] - x[1][1]); const [b] = rufe; let soll = 'weiter';
  if (b && b[1][0] < ohne[0]) soll = b[0]; else if (b && b[1][0] === ohne[0] && b[1][1] > ohne[1]) { assert.ok(b[1][1] >= VORSPRUNG * ohne[1], 'zu knapp gestellt'); soll = b[0]; }
  assert.deepEqual(a.richtig, [soll]); if (b && soll !== 'weiter') for (const x of rufe) if (x[0] !== b[0] && x[1][0] === b[1][0]) assert.ok(b[1][1] >= VORSPRUNG * x[1][1]);
  if (b && b[1][0] === ohne[0] && !(a.von !== 3 && a.rat.verboten)) assert.ok(a.grund.includes(String(b[1][1])) && a.grund.includes(String(ohne[1])), a.grund);
} });
import { readdirSync, readFileSync } from 'node:fs'; import { WOERTER } from '../js/woerter.js'; import { TABELLE } from '../js/tai.js'; import { lies } from '../js/steine.js';
test('Fachwörter: jedes antippbare Wort ist erklärt, jedes Beispiel ergibt Steine', () => {
  const da = new URL('../js/', import.meta.url), quellen = readdirSync(da).map(f => readFileSync(new URL(f, da), 'utf8')).join('\n'), ids = [...quellen.matchAll(/fach\('([a-z]+)'/g)].map(m => m[1]);
  assert.ok(ids.length > 15); for (const id of ids) assert.ok(WOERTER[id], id); for (const t of TABELLE) assert.ok(WOERTER['tai-' + t.id]);
  for (const [id, w] of Object.entries(WOERTER)) { assert.equal(w.length, 5, id); assert.ok(w[0] && w[3], id); assert.equal(!w[1], !w[2], id); for (const b of w[4]) assert.ok(lies(b).length, id); } });
