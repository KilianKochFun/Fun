import test from 'node:test'; import assert from 'node:assert/strict';
import { lies, zaehle, liste, alleSteine, mische, hanzi } from '../js/steine.js';
import { schritte, wartet, hilfreich, abwuerfe, chance, zerlegungen, istFertig } from '../js/hand.js';
const H = t => zaehle(lies(t));
let same = 7; const zufall = () => (same = (same * 16807) % 2147483647) / 2147483647;

test('fertige und wartende Hände', () => {
  assert.equal(schritte(H('123m 456m 789m 123p 456p 東東')), -1);
  assert.equal(schritte(H('123m 456m 789m 123p 45p 東東')), 0);
  assert.deepEqual(wartet(H('123m 456m 789m 123p 45p 東東')).map(hanzi), ['三筒', '六筒']);
  assert.deepEqual(wartet(H('123m 456m 789m 123p 456p 中')).map(hanzi), ['中']);
  assert.equal(schritte(H('45p 東東'), 4), 0);
});
test('unabhängige Probe: Schritte per Ausprobieren', () => {
  // fertig <=> es gibt eine Zerlegung; wartet <=> ein Stein macht fertig; ein Schritt <=> ziehen + abwerfen führt zum Warten
  const fertig = (c, o) => zerlegungen(c, o).length > 0;
  const warte = (c, o) => { for (let i = 0; i < 34; i++) if (c[i] < 4) { c[i]++; const f = fertig(c, o); c[i]--; if (f) return true; } return false; };
  const eins = (c, o) => { for (let i = 0; i < 34; i++) if (c[i] < 4) { c[i]++; for (let j = 0; j < 34; j++) if (c[j] && j !== i) { c[j]--; const w = warte(c, o); c[j]++; if (w) { c[i]--; return true; } } c[i]--; } return false; };
  const zahl = {};
  for (let n = 0; n < 260; n++) {
    const o = 2 + n % 3, enge = n % 2 ? alleSteine(false).filter(i => i < 9 || i > 30) : alleSteine(false).filter(i => i < 18);
    const c = zaehle(mische(enge, zufall).slice(0, 16 - 3 * o)), s = schritte(c, o);
    const soll = warte(c, o) ? 0 : eins(c, o) ? 1 : 2;
    assert.equal(Math.min(s, 2), soll, liste(c).map(hanzi).join(' ')); zahl[soll] = (zahl[soll] || 0) + 1;
  }
  assert.ok(zahl[0] > 10 && zahl[1] > 30 && zahl[2] > 10, JSON.stringify(zahl));
});
test('Zerlegung und Schritte sind sich einig', () => {
  for (let n = 0; n < 400; n++) { const c = zaehle(mische(alleSteine(false).filter(i => i < 9 || i > 31), zufall).slice(0, 17)); assert.equal(istFertig(c), zerlegungen(c).length > 0); }
});
test('Zählen und Chancen', () => {
  const h = hilfreich(H('123m 456m 789m 123p 45p 東東')); assert.equal(h.summe, 3 + 4);
  assert.ok(Math.abs(chance(8, 119) - 8 / 119) < 1e-12);
  assert.ok(Math.abs(chance(8, 119, 3) - (1 - 111 * 110 * 109 / (119 * 118 * 117))) < 1e-12);
  const a = abwuerfe(H('123m 456m 789m 123p 45p 東東 9s')); assert.equal(hanzi(a[0].stein), '九條'); assert.equal(a[0].schritte, 0); assert.equal(a[0].summe, 7);
});
test('schnell genug für die Gegner', () => {
  const t = performance.now(); for (let n = 0; n < 60; n++) abwuerfe(zaehle(mische(alleSteine(false), zufall).slice(0, 17)));
  const ms = (performance.now() - t) / 60; assert.ok(ms < 60, `${ms.toFixed(1)} ms je Hand`); console.log(`Abwurf-Analyse: ${ms.toFixed(1)} ms`);
});

// Die Texte sagen „ein Schritt zurück“: mehr als einen kostet ein Abwurf nie
test('Ein Abwurf ist höchstens einen Schritt schlechter als der beste', () => {
  for (let n = 0; n < 300; n++) {
    const berg = Array.from({ length: 136 }, (_, i) => i % 34), c = new Int8Array(34);
    for (let k = 0; k < 17; k++) c[berg.splice(Math.floor(Math.random() * berg.length), 1)[0]]++;
    const l = abwuerfe(c, 0);
    for (const x of l) assert.ok(x.schritte - l[0].schritte <= 1);
  }
});
