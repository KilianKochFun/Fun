import test from 'node:test'; import assert from 'node:assert/strict';
import { Partie } from '../js/spiel.js'; import { STANDARD } from '../js/tai.js'; import { entscheide } from '../js/gegner.js';
import { lies, zaehle } from '../js/steine.js'; import { erneuert, nachspielen, packe, moeglich, pruefeZug } from '../js/partien.js'; import { abstand, bewertung, durchgang, idVon, probe, verdichte, verteile, wuerfel } from '../js/probe.js';

// Eine Runde wie am Tisch aufzeichnen
async function spiele(saat) {
  const typen = ['lao', 'xin', 'kuai', 'wen'], stand = { geber: saat % 4, serie: 0, runde: 1, nummer: 3 }, r = { spieler: typen.map(typ => ({ typ, punkte: 0 })), regeln: STANDARD, stand: { ...stand }, antworten: [] };
  const p = new Partie({ spieler: typen.map(typ => ({ typ })), stand, zufall: wuerfel(saat), frage: async (q, a, x) => { const t = entscheide(q, a, x); r.antworten.push(packe(t)); return t; }, zeige: async (e, x) => { if (e.art === 'start') r.mauer = x.mauer.slice(); } });
  const e = await p.hand(); return { r: JSON.parse(JSON.stringify(r)), e };
}
test('Aufgezeichnete Runden laufen beim Nachspielen genau gleich', async () => {
  for (let s = 1; s <= 25; s++) {
    const { r, e } = await spiele(s), n = await nachspielen(r);
    assert.deepEqual(n.ergebnis, e);
    for (const m of n.momente) {
      const h = m.lage.spieler[0], soll = 16 - 3 * h.offen.length + (m.art === 'zug' ? 1 : 0); assert.equal(h.hand.reduce((a, b) => a + b, 0), soll);
      assert.ok(m.antwort.art === 'hu' || moeglich(m).map(idVon).includes(m.id), m.id);
      if (m.art === 'ruf' && !m.anfrage.raub) assert.equal(m.lage.spieler[m.anfrage.von].geworfen.at(-1), m.anfrage.stein);
    }
  }
});
test('Jede Möglichkeit lässt sich zu Ende spielen, auch Rufe und Vierlinge', async () => {
  const gesehen = new Set();
  for (let s = 1; s <= 60; s++) {
    const { r } = await spiele(s), { momente } = await nachspielen(r);
    for (const m of momente) {
      const l = moeglich(m); if (l.length < 2 || m.anfrage.raub || (m.art === 'zug' && !m.anfrage.kongs.length && !m.anfrage.kannHu && s > 4)) continue;
      const v = verteile(m.lage, wuerfel(s)), ruf = m.art === 'ruf' ? { von: m.anfrage.von, stein: m.anfrage.stein } : null;
      for (const t of l) { const x = await durchgang(v, t, 5, STANDARD, ruf); assert.ok(Number.isFinite(x.punkte)); if (t.art === 'hu' && m.art === 'zug') assert.ok(x.sieg && x.punkte > 0); gesehen.add(typeof t === 'number' ? 'abwurf' : t.kong?.art || t.art); }
    }
  }
  // 槓 aus der Hand ist selten, darum eine gestellte Lage: vier 發 und gerade gezogen
  const { r } = await spiele(2), { momente } = await nachspielen(r), m = structuredClone(momente.find(x => x.art === 'zug')), s = m.lage.spieler[0];
  s.hand = Array.from(zaehle(lies('發發發發 123m 456m 789p 23s 55p'))); s.offen = []; s.gezogen = lies('發')[0]; m.anfrage.kongs = [{ art: 'ankong', stein: s.gezogen }];
  const x = await pruefeZug({ ...m, antwort: { art: 'abwurf', stein: s.gezogen }, id: s.gezogen }, STANDARD);
  assert.equal(x.best, `ankong-${s.gezogen}`); assert.equal(x.art, 'schlecht');   // ein geschenkter Satz und ein Stein extra
  for (const x of ['abwurf', 'weiter', 'folge', 'drilling', 'hu']) assert.ok(gesehen.has(x), x);
});
test('Verdichtete Ergebnisse geben dasselbe Urteil', async () => {
  const { r } = await spiele(3), { momente } = await nachspielen(r), m = momente.find(x => x.art === 'zug');
  const w = await probe(m.lage, moeglich(m), { regeln: STANDARD, anzahl: 60 }), k = JSON.parse(JSON.stringify(verdichte(w)));
  for (const x of w) { const a = bewertung(w, x.id, w[0].id), b = bewertung(k, x.id, w[0].id); assert.equal(a.best.id, b.best.id); assert.ok(Math.abs(abstand(w[0], x).d - abstand(k[0], k.find(y => y.id === x.id)).d) < .06); }
});
test('Gewinnen gilt immer als gut, Verzichten ist schlechter', async () => {
  for (let s = 1; s < 80; s++) {
    const { r } = await spiele(s), { momente } = await nachspielen(r), m = momente.find(x => x.antwort.art === 'hu' && !x.anfrage.raub); if (!m) continue;
    assert.equal((await pruefeZug(m, STANDARD)).art, 'gut');
    const w = await probe(m.lage, [{ art: 'hu' }, m.art === 'ruf' ? { art: 'weiter' } : moeglich(m)[0]], { regeln: STANDARD, anzahl: 80, ruf: m.art === 'ruf' ? { von: m.anfrage.von, stein: m.anfrage.stein } : null });
    assert.ok(abstand(w[0], w[1]).d > 0); return;
  }
  assert.fail('keine gewonnene Runde');
});
test('Das Urteil passt immer zur Tabelle', () => {
  const w = (id, m, streu = 200) => ({ id, punkte: Array.from({ length: 400 }, (_, k) => m + (k % 2 ? streu : -streu) * (typeof id === 'string' && id === 'drilling' ? 1 : .2)) });
  // Der Fall vom 29.12.2026: 碰 +48, nicht rufen +24, noch nicht gesichert. Wer 碰 gerufen hat, hat die beste Wahl getroffen
  const l = [w('drilling', 48), w('weiter', 24)]; assert.equal(bewertung(l, 'drilling', 'weiter').best.id, 'drilling');
  const x = bewertung(l, 'weiter', 'weiter'); assert.equal(x.best.id, 'drilling'); assert.equal(x.art, 'gut'); assert.equal(Math.round(x.rueck), 24);
  // Alte Urteile: klare werden neu gefällt, unsichere neu gerechnet
  const alt = { art: 'gut', d: 0, best: 'weiter', werte: verdichte(l) }; assert.equal(erneuert(alt, 'drilling').best, 'drilling'); assert.equal(erneuert(alt, 'weiter'), null);
});
