import test from 'node:test'; import assert from 'node:assert/strict';
import { lies, zaehle, leer } from '../js/steine.js'; import { werte, STANDARD } from '../js/tai.js';
import { Partie, steineVon } from '../js/spiel.js'; import { entscheide, CHARAKTERE } from '../js/gegner.js';
const L = (t, sieg, x = {}) => werte({ hand: zaehle(lies(t)), sieg: lies(sieg)[0], offen: [], selbst: false, blumen: [], platz: 1, runde: 0, ...x });
const ids = e => e.posten.map(p => p.id).sort();
const D = (t, art = 'drilling') => ({ art, stein: lies(t)[0] });

test('Tai: einfache Hände', () => {
  let e = L('123m 456m 789p 234s 456s 55p', '4s'); assert.deepEqual(ids(e), ['menqing', 'pinghu']); assert.equal(e.summe, 3);
  assert.deepEqual(ids(L('123m 456m 789p 234s 456s 55p', '4s', { selbst: true })), ['buqiu']);
  assert.deepEqual(ids(L('123m 456m 789p 234s 456s 55p', '7p')), ['duting', 'menqing']);          // Randlücke 89 wartet nur auf 7
  assert.deepEqual(ids(L('123m 456m 789p 234s 456s 55p', '4s', { blumen: [34] })), ['menqing']);   // fremde Blume: kein 平胡
  assert.deepEqual(ids(L('123m 456m 789p 234s 456s 55p', '4s', { blumen: [35] })), ['menqing', 'zhenghua']);
});
test('Tai: Winde, Drachen, Drillinge', () => {
  assert.deepEqual(ids(L('123m 45m 55p 東東東 南南南 發發發 6m', '6m')), ['anke3', 'menfeng', 'menqing', 'quanfeng', 'sanyuan']);
  assert.deepEqual(ids(L('111m 555p 999s 南南', '南', { offen: [D('2m'), D('3p')], selbst: true })), ['anke3', 'duting', 'pengpeng', 'zimo']);
  const drei = L('111m 555p 99s 南南 9s', '9s', { offen: [D('2m'), D('3p')] }); assert.ok(!ids(drei).includes('anke3'));   // durch Abwurf fertig = nicht verdeckt
  assert.ok(ids(L('中中中 發發發 白白 123m 456m 789m', '9m')).includes('xiaosanyuan'));
  const g = ids(L('中中中 發發發 白白白 123m 45m 99p 6m', '6m')); assert.ok(g.includes('dasanyuan') && !g.includes('sanyuan'));
  assert.ok(ids(L('東東東 南南南 西西西 北北 123m 456m', '6m')).includes('xiaosixi'));
  assert.ok(ids(L('東東東 南南南 西西西 北北北 123m 55m', '5m')).includes('dasixi'));
});
test('Tai: Farben und ganz gerufen', () => {
  assert.ok(ids(L('123m 456m 789m 111m 99m 東東東', '東')).includes('hunyise'));
  assert.ok(ids(L('123m 456m 789m 111m 999m 55m', '5m')).includes('qingyise'));
  const z = ids(L('東東東 南南南 西西西 中中中 發發發 白白', '白')); assert.ok(z.includes('ziyise') && z.includes('pengpeng'));
  const o = [D('1m', 'folge'), D('4p', 'folge'), D('2s', 'folge'), D('9s'), D('1p')];
  assert.deepEqual(ids(L('55m', '5m', { offen: o })), ['quanqiu']); assert.deepEqual(ids(L('55m', '5m', { offen: o, selbst: true })), ['banqiu', 'zimo']);
  assert.deepEqual(ids(L('123m 45m 789p 234s 55p 6m', '6m', { offen: [D('9s', 'ankong')], selbst: true })), ['buqiu']);
  assert.equal(werte({ blumensieg: 'baxian' }).summe, 8);
});
test('viele Partien nur mit Gegnern: Steine und Punkte bleiben erhalten', async () => {
  let same = 99; const zufall = () => (same = (same * 16807) % 2147483647) / 2147483647;
  const typen = Object.keys(CHARAKTERE), stat = {}; let leerung = 0, zuege = 0, tai = 0, siege = 0, haende = 0;
  const t0 = performance.now();
  for (let g = 0; g < 40; g++) {
    const sp = [0, 1, 2, 3].map(k => typen[(g + k) % 5]);
    const partie = new Partie({ spieler: sp.map(typ => ({ typ })), zufall, frage: async (p, a, x) => entscheide(p, a, x) });
    for (let h = 0; h < 12; h++) {
      const e = await partie.hand(); haende++;
      const alle = leer(); let blumen = 0;
      for (const s of partie.spieler) { for (let i = 0; i < 34; i++) alle[i] += s.hand[i]; s.abwurf.forEach(i => alle[i]++); s.offen.forEach(o => steineVon(o).forEach(i => alle[i]++)); blumen += s.blumen.length; }
      for (const i of partie.mauer.slice(partie.vorn)) i < 34 ? alle[i]++ : blumen++;
      const raub = e.art === 'sieg' && e.zahler !== null;
      assert.ok(alle.every(x => x === 4), `Steine: ${alle} ${JSON.stringify({ ...e, posten: 0, zerlegung: 0 })} ${raub}`); assert.equal(blumen, 8);
      assert.equal(e.zahlungen.reduce((a, b) => a + b, 0), 0);
      zuege += partie.spieler.reduce((s, x) => s + x.geworfen.length, 0);
      if (e.art === 'leer') leerung++; else { siege++; tai += e.summe; }
      sp.forEach((typ, p) => { const x = stat[typ] ||= { h: 0, s: 0, z: 0, p: 0 }; x.h++; x.p += e.zahlungen[p]; if (e.sieger === p) x.s++; if (e.zahler === p) x.z++; });
    }
  }
  console.log(`${haende} Runden in ${((performance.now() - t0) / 1000).toFixed(1)} s, leer ${(100 * leerung / haende).toFixed(0)} %, Abwürfe je Runde ${(zuege / haende).toFixed(0)}, Tai im Schnitt ${(tai / siege).toFixed(1)}`);
  for (const [t, x] of Object.entries(stat)) console.log(`${t}: gewinnt ${(100 * x.s / x.h).toFixed(0)} %, zahlt ${(100 * x.z / x.h).toFixed(0)} %, Punkte je Runde ${(x.p / x.h).toFixed(0)}`);
  assert.ok(stat.lao.p / stat.lao.h > stat.xin.p / stat.xin.h);
});
test('Vorrang: 胡 vor 碰 vor 吃, der Nächste gewinnt', async () => {
  const p = new Partie({ spieler: [{}, {}, {}, {}], frage: async (q, a) => (a.hu ? { art: 'hu' } : a.drilling ? { art: 'drilling' } : a.folgen.length ? { art: 'folge', mit: a.folgen[0] } : { art: 'weiter' }) });
  const setze = h => p.spieler.forEach((s, k) => Object.assign(s, { hand: zaehle(lies(h[k])), offen: [], blumen: [], abwurf: [], geworfen: [], gesperrt: false }));
  p.mauer = Array(60).fill(0); p.vorn = 0; const f = lies('5m')[0];
  setze(['', '46m', '55m', '']); assert.equal((await p.reaktion(0, f, false)).art, 'drilling');
  setze(['', '46m', '', '46m']); assert.deepEqual((await p.reaktion(0, f, false)).platz, 1);
  const w = '46m 123p 456p 789p 123s 東東'; setze(['', '55m', w, w]); assert.deepEqual([(await p.reaktion(0, f, false)).platz, STANDARD.jeTai], [2, 20]);
});
