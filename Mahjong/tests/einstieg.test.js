import test from 'node:test'; import assert from 'node:assert/strict';
import { zaehle, farbe } from '../js/steine.js'; import { abwuerfe, istFertig, schritte, zerlegungen } from '../js/hand.js'; import { wuerfel } from '../js/probe.js';
import { abwurfAufgaben, fertigAufgaben, folgenMit, rolle, rufAufgaben, saetzeIn, satzAufgaben, steinAufgaben, warteAufgaben } from '../js/aufgaben.js';
const z = wuerfel(12), N = 60, mal = f => { for (let k = 0; k < N; k++) f(); }, ok4 = l => assert.ok(zaehle(l).every(n => n <= 4));
test('Steine: der gesuchte kommt genau einmal vor', () => mal(() => { const l = steinAufgaben(z); assert.ok(l.length >= 6); for (const a of l) { assert.equal(a.steine.filter(i => i === a.richtig[0]).length, 1); assert.equal(new Set(a.steine).size, a.steine.length); assert.ok(a.steine.length >= 4 && a.steine.every(i => i >= 0 && i < 34)); } }));
test('Sätze: Antwort stimmt mit der Regel überein', () => mal(() => { for (const a of satzAufgaben(z)) { if (a.typ === 'drei') { assert.deepEqual(saetzeIn(a.hand), [a.richtig]); continue; }
  const h = a.hand, gleich = new Set(h).size === 1, folge = h.length === 3 && h[2] < 27 && farbe(h[0]) === farbe(h[2]) && h[1] === h[0] + 1 && h[2] === h[0] + 2; assert.equal(a.richtig[0], folge ? 'folge' : gleich ? (h.length === 3 ? 'drilling' : 'paar') : 'nichts'); } }));
test('Fertig: gegen die Zerlegung geprüft', () => mal(() => { for (const a of fertigAufgaben(z)) { ok4(a.hand); const c = zaehle(a.hand); assert.equal(a.hand.length, 17 - 3 * a.offen); assert.equal(zerlegungen(c, a.offen).length > 0, a.richtig[0] === 'ja'); } }));
test('Warten: genau die Steine, die fertig machen, und alle stehen zur Auswahl', () => mal(() => { const l = warteAufgaben(z); assert.equal(l.length, 6); for (const a of l) { ok4(a.hand); assert.ok(a.richtig.length); assert.ok(a.richtig.every(i => a.palette.includes(i)));
  for (const i of a.palette) { const c = zaehle(a.hand); if (c[i] < 4) { c[i]++; assert.equal(istFertig(c, a.offen), a.richtig.includes(i)); } } } }));
test('Abwerfen: die richtigen Steine lassen wirklich am meisten offen', () => mal(() => { for (const a of abwurfAufgaben(z)) { ok4(a.hand); const l = abwuerfe(zaehle(a.hand), a.offen); for (const x of l) { if (a.richtig.includes(x.stein)) assert.ok(x.schritte === l[0].schritte && l[0].summe - x.summe <= 1); else assert.ok(x.schritte > l[0].schritte || l[0].summe - x.summe >= 3); assert.ok(rolle(zaehle(a.hand), a.offen, x.stein).length > 10); } } }));
test('Rufen: erlaubt und sinnvoll', () => mal(() => { for (const a of rufAufgaben(z)) { const c = zaehle(a.hand), r = a.richtig[0], v = schritte(c, a.offen); ok4([...a.hand, a.stein]);
  if (r === 'folge') { assert.equal(a.von, 3); const f = folgenMit(c, a.stein); assert.ok(f.some(m => { const d = Int8Array.from(c); m.forEach(i => d[i]--); return abwuerfe(d, a.offen + 1)[0].schritte < v; })); }
  if (r === 'drilling') { assert.ok(c[a.stein] >= 2); const d = Int8Array.from(c); d[a.stein] -= 2; assert.ok(abwuerfe(d, a.offen + 1)[0].schritte < v); }
  c[a.stein]++; assert.equal(r === 'hu', istFertig(c, a.offen)); } }));
import { readdirSync, readFileSync } from 'node:fs'; import { WOERTER } from '../js/woerter.js'; import { TABELLE } from '../js/tai.js'; import { lies } from '../js/steine.js';
test('Fachwörter: jedes antippbare Wort ist erklärt, jedes Beispiel ergibt Steine', () => {
  const da = new URL('../js/', import.meta.url), quellen = readdirSync(da).map(f => readFileSync(new URL(f, da), 'utf8')).join('\n'), ids = [...quellen.matchAll(/fach\('([a-z]+)'/g)].map(m => m[1]);
  assert.ok(ids.length > 15); for (const id of ids) assert.ok(WOERTER[id], id); for (const t of TABELLE) assert.ok(WOERTER['tai-' + t.id]);
  for (const [id, w] of Object.entries(WOERTER)) { assert.equal(w.length, 5, id); assert.ok(w[0] && w[3], id); assert.equal(!w[1], !w[2], id); for (const b of w[4]) assert.ok(lies(b).length, id); } });
