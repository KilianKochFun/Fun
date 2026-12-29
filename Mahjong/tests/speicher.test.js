import test from 'node:test'; import assert from 'node:assert/strict';
// Zwei Geräte mit eigenem Speicher und ein Server, der nur Zeilen kennt. Abgleich wie in js/konto.js.
const kiste = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), m }; };
async function geraet(name) { const ls = kiste(); globalThis.localStorage = ls; const s = await import(`../js/speicher.js?${name}`); return { ls, tu: f => { globalThis.localStorage = ls; return f(s); } }; }
function abgleich(g, server) { return g.tu(s => { const k = s.gesehen(), neu = s.nimm([...server].filter(([x, z]) => z.zeit !== k[x]).map(([schluessel, z]) => ({ schluessel, ...structuredClone(z) }))), schon = s.gesehen();
  const hoch = Object.entries(s.stuecke()).filter(([x, y]) => y.zeit !== schon[x]); for (const [x, y] of hoch) server.set(x, structuredClone(y)); s.merkeGesehen(Object.fromEntries(hoch.map(([x, y]) => [x, y.zeit]))); return { neu, hoch: hoch.map(x => x[0]) }; }); }
const partie = (id, zeit, urteile = {}) => ({ id, zeit, urteile, ergebnis: { zahlungen: [0, 0, 0, 0] } });

test('Zwei Geräte: Partien, Bewertungen, Zähler, Lektionen und Spielstand kommen zusammen', async () => {
  const a = await geraet('a'), b = await geraet('b'), server = new Map();
  a.tu(s => { s.daten.stat.warten = { n: 5, gut: 3 }; s.daten.einstieg = { 1: true }; s.daten.tempo = 'schnell'; s.sichere(); s.aendere(l => { l.push(partie('m1', 1000)); }); s.wechsle('k'); });
  assert.equal(a.ls.getItem('mahjong'), null); assert.equal(a.ls.getItem('mahjong-partien'), null);   // ist umgezogen
  a.tu(s => { assert.equal(s.alle().length, 1); assert.equal(s.daten.tempo, 'schnell'); });
  b.tu(s => { s.daten.stat.warten = { n: 2, gut: 2 }; s.daten.einstieg = { 2: true }; s.sichere(); s.aendere(l => { l.push(partie('m2', 2000)); }); s.wechsle('k'); });
  abgleich(a, server); assert.ok(abgleich(b, server).neu); assert.ok(abgleich(a, server).neu);
  for (const g of [a, b]) g.tu(s => { assert.deepEqual(s.alle().map(r => r.id), ['m1', 'm2']); assert.deepEqual(s.statistik('warten'), { n: 7, gut: 5 }); assert.deepEqual(s.daten.einstieg, { 1: true, 2: true }); });
  b.tu(s => assert.equal(s.daten.tempo, 'mittel'));                    // Tempo bleibt Sache des Geräts
  // Beide bewerten gleichzeitig verschiedene Züge derselben Runde
  const z = Date.now(); a.tu(s => s.aendere(l => { l[0].urteile[0] = { art: 'gut', d: 0 }; l[0].geaendert = z + 1; })); b.tu(s => s.aendere(l => { l[0].urteile[1] = { art: 'schlecht', d: 20 }; l[0].geaendert = z + 2; }));
  for (const g of [a, b, a, b]) abgleich(g, server);
  for (const g of [a, b]) g.tu(s => assert.deepEqual(Object.keys(s.hole('m1').urteile), ['0', '1']));
  // Nach neuerer Regel bewertet: gilt auf beiden, auch gegen ein älteres Urteil, das schon da ist
  b.tu(s => s.aendere(l => { l[0].urteile[0] = { art: 'schlecht', d: 9, regel: 3 }; l[0].geaendert = Date.now() + 5; })); for (const g of [b, a, b]) abgleich(g, server);
  for (const g of [a, b]) g.tu(s => assert.equal(s.hole('m1').urteile[0].d, 9));
  // Danach ist Ruhe: nichts mehr zu holen, nichts mehr zu schicken
  for (const g of [a, b]) assert.deepEqual(abgleich(g, server), { neu: false, hoch: [] });
  // Der neuere Spielstand gewinnt
  a.tu(s => { s.daten.stand = { runde: 1 }; s.sichere(); }); await new Promise(r => setTimeout(r, 5)); b.tu(s => { s.daten.stand = { runde: 2 }; s.sichere(); });
  for (const g of [a, b, a]) abgleich(g, server); for (const g of [a, b]) g.tu(s => assert.equal(s.daten.stand.runde, 2));
  // Abmelden: hier ist es leer, im Konto bleibt alles
  a.tu(s => { s.wechsle(null); assert.equal(s.alle().length, 0); assert.equal(s.statistik('warten').n, 0); s.wechsle('k'); assert.equal(s.alle().length, 2); assert.equal(s.statistik('warten').n, 7); });
});
test('Höchstens 60 Partien, alte vom Server verdrängen keine neuen', async () => {
  const a = await geraet('c'); a.tu(s => { s.wechsle('k'); s.aendere(l => { for (let i = 0; i < 60; i++) l.push(partie(`n${String(i).padStart(2, '0')}`, i + 1)); }); s.nimm([{ schluessel: 'partie:a1', wert: partie('a1', 1), zeit: 1 }]); assert.equal(s.alle().length, 60); assert.equal(s.hole('a1'), null); assert.ok(s.hole('n59')); });
});
