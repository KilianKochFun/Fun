import test from 'node:test'; import assert from 'node:assert/strict';
import { lies, zaehle, alleSteine, mische, liste } from '../js/steine.js'; import { wartet, bloecke, schritte, hilfreich, chance } from '../js/hand.js'; import { FORMEN } from '../js/formen.js';
test('Stellungen warten auf das, was dasteht', () => { for (const f of FORMEN) { const h = lies(f.hand), offen = (16 - h.length) / 3; assert.deepEqual(wartet(zaehle(h), offen), lies(f.warten), f.name); } });
test('Zahlen in den Faustregeln', () => {
  const partner = z => [1, 2, 3, 4, 5, 6, 7, 8, 9].reduce((s, x) => s + (x === z ? 3 : Math.abs(x - z) <= 2 ? 4 : 0), 0);
  assert.deepEqual([1, 2, 3, 7, 8, 9].map(partner), [11, 15, 19, 19, 15, 11]);
  assert.equal(Math.round(chance(20, 119) * 100), 17); assert.equal(Math.round(chance(20, 119, 3) * 100), 43);
  assert.deepEqual(['45p 東東', '46p 東東', '12p 東東', '55p 88p', '5p'].map(t => hilfreich(zaehle(lies(t)), (16 - lies(t).length) / 3).summe), [8, 4, 4, 4, 3]);
});
test('Blöcke passen zu den Schritten', () => {
  let same = 5; const zufall = () => (same = (same * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 300; n++) { const o = n % 3, c = zaehle(mische(alleSteine(false), zufall).slice(0, 16 - 3 * o)), b = bloecke(c, o);
    assert.deepEqual(b.flatMap(x => x.steine).sort((x, y) => x - y), liste(c)); const z = a => b.filter(x => x.art === a).length;
    assert.equal(2 * (5 - o) - 2 * z('satz') - Math.min(z('halb'), 5 - o - z('satz')) - z('paar'), schritte(c, o)); }
});
