import test from 'node:test'; import assert from 'node:assert/strict';
import { wartet } from '../js/hand.js'; import { Partie, ausLage, lage } from '../js/spiel.js'; import { entscheide, CHARAKTERE } from '../js/gegner.js';
import { frisch, risiko, suji } from '../js/risiko.js'; import { durchgang, kandidaten, neueLage, probe, verteile, wuerfel } from '../js/probe.js'; import { STANDARD } from '../js/tai.js'; import { lies, summe } from '../js/steine.js';
const z = wuerfel(3);
test('跟打: seit dem letzten Abwurf liegen gebliebene Steine sind nie der Gewinnstein', async () => {
  let n = 0; const typen = Object.keys(CHARAKTERE);
  for (let i = 0; i < 300; i++) { const p = new Partie({ spieler: [0, 1, 2, 3].map(k => ({ typ: typen[(i + k) % 5] })), zufall: z, frage: async (q, a, x) => {
    if (a.art === 'zug') for (let j = 0; j < 4; j++) if (j !== q) { const w = wartet(x.spieler[j].hand, x.spieler[j].offen.length), f = frisch(x, j); if (w.length) { n++; assert.ok(!w.some(s => f.has(s))); } }
    return entscheide(q, a, x); } }); await p.hand(); }
  assert.ok(n > 1000);
});
test('筋 zählt nur in derselben Farbe', () => { const s = t => ({ geworfen: lies(t) }), i = t => lies(t)[0];
  assert.deepEqual([suji(i('1p'), s('4p')), suji(i('7p'), s('4p')), suji(i('7m'), s('4p')), suji(i('5p'), s('2p')), suji(i('5p'), s('28p')), suji(i('9p'), s('1s')), suji(i('東'), s('4p'))], [2, 2, 0, 1, 2, 0, 0]); });
test('Verteilen ändert nichts Sichtbares und verliert keinen Stein', async () => {
  for (const stufe of ['leicht', 'mittel', 'schwer']) for (let k = 0; k < 6; k++) {
    const l = await neueLage(stufe, z), v = verteile(l, z), a = ausLage(l), b = ausLage(v);
    assert.deepEqual(v.spieler[0], l.spieler[0]); assert.equal(a.rest(), b.rest());
    b.spieler.forEach((s, j) => { assert.equal(summe(s.hand), summe(a.spieler[j].hand)); assert.deepEqual(s.offen, a.spieler[j].offen); });
    const alle = new Int8Array(42); for (const s of b.spieler) { s.hand.forEach((n, i) => { alle[i] += n; }); s.abwurf.concat(s.blumen).forEach(i => alle[i]++); s.offen.forEach(o => (o.art === 'folge' ? [0, 1, 2] : Array(o.art === 'drilling' ? 3 : 4).fill(0)).forEach(d => alle[o.stein + d]++)); } b.mauer.forEach(i => alle[i]++);
    assert.ok(alle.every((n, i) => n === (i < 34 ? 4 : 1)), alle.join());
    const e = await durchgang(v, kandidaten(l)[0], 5, STANDARD); assert.ok(Number.isFinite(e.punkte)); assert.deepEqual(lage(ausLage(l)), l);
  }
});
test('Gefahr aus der Tabelle passt zur Simulation', async () => {
  let t = 0, s = 0, n = 0;
  for (let k = 0; k < 40; k++) { const l = await neueLage('schwer', z), i = kandidaten(l)[0], w = await probe(l, [i], { regeln: STANDARD, saat: k, anzahl: 40 }); n += 40; t += 40 * risiko(i, ausLage(l), 0).gesamt; s += w[0].sofort; }
  assert.ok(Math.abs(t - s) < .4 * t, `Tabelle ${(100 * t / n).toFixed(1)} %, Simulation ${(100 * s / n).toFixed(1)} %`);
});
