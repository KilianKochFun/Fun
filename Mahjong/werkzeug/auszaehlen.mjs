// Zählt in Runden der Computergegner aus, was in js/risiko.js und js/wert.js steht. Nach jeder größeren Änderung an js/gegner.js neu laufen lassen.
//   node werkzeug/auszaehlen.mjs runden <saat> <sekunden> > a.json      (mehrere gleichzeitig, je andere Saat)
//   node werkzeug/auszaehlen.mjs warten <saat> <sekunden> > w.json      (wie gut ist welches Warten)
//   node werkzeug/auszaehlen.mjs zeige a.json b.json …                   (Tabellen zum Einsetzen)
import { readFileSync } from 'node:fs';
import { wuerfel } from '../js/probe.js'; import { Partie, TOT, ausLage, lage } from '../js/spiel.js'; import { CHARAKTERE, entscheide } from '../js/gegner.js'; import { STANDARD } from '../js/tai.js';
import { mische } from '../js/steine.js'; import { abwuerfe, schritte, wartet } from '../js/hand.js'; import { frisch, suji } from '../js/risiko.js'; import { klasse, warteWert } from '../js/wert.js';
const [, , was, ...rest] = process.argv, typen = Object.keys(CHARAKTERE), T = {}, plus = (k, ...w) => { const t = T[k] ||= w.map(() => 0); w.forEach((x, i) => { t[i] += x; }); };
const tisch = (z, n, frage) => new Partie({ spieler: mische([...typen], z).slice(0, 4).map(typ => ({ typ })), regeln: STANDARD, zufall: z, stand: { geber: n % 4, runde: 0, nummer: 1 }, frage });
const offene = s => Math.min(4, s.offen.filter(o => o.art !== 'ankong').length);

if (was === 'runden') {
  const z = wuerfel(+rest[0]), ende = Date.now() + 1000 * rest[1]; let n = 0; const fit = [];
  while (Date.now() < ende) {
    const l = [], p = tisch(z, n++, async (q, a, x) => {
      const y = entscheide(q, a, x);
      if (a.art === 'zug') {
        const h = x.spieler[q].hand, sicht = x.sichtbar(q);
        x.spieler.forEach((s, j) => { if (j === q) return;
          const r = schritte(s.hand, s.offen.length), k = `${offene(s)} ${Math.min(17, s.geworfen.length)}`; plus('W ' + k, 1, r === 0 ? 1 : 0); plus('S ' + k, 1, r);
          if (r !== 0) return; const w = new Set(wartet(s.hand, s.offen.length)), f = frisch(x, j);
          for (let i = 0; i < 34; i++) if (h[i] && !f.has(i)) { const kl = i >= 27 ? 'ehre' : ['rand', 'zwei', 'drei', 'mitte', 'mitte', 'mitte', 'drei', 'zwei', 'rand'][i % 9]; plus(s.geworfen.includes(i) ? (i >= 27 ? 'T fluss ehre' : `T fluss ${suji(i, s)}`) : `T ${kl} ${suji(i, s)} ${Math.min(4, sicht[i])}`, 1, w.has(i) ? 1 : 0); } });
        if (y.art === 'abwurf' && !CHARAKTERE[x.spieler[q].typ].fehler && z() < .3) { const s = x.spieler[q], w = abwuerfe(s.hand, s.offen.length, x.ungesehen(q)).find(b => b.stein === y.stein); if (w.schritte <= 4) l.push([q, w.schritte, w.schritte ? w.summe : +warteWert(w.steine).toFixed(2), x.rest() - TOT]); }
      }
      return y;
    });
    const e = await p.hand(); plus('Runden', 1, e.art === 'leer' ? 1 : 0);
    if (e.art !== 'leer') { plus('Gewinn', 1, e.zahlungen[e.sieger]); if (e.zahler != null) plus('Treffer', 1, -e.zahlungen[e.zahler]); }
    for (const [q, ...f] of l) fit.push([...f, e.sieger === q ? 1 : 0]);
  }
  console.log(JSON.stringify({ T, fit }));
}

// Eine Hand, die nur auf ziel wartet: Wie oft gewinnt sie, wie viele Punkte bringt das? 3 Tai: 160 von einem, 540 von allen.
if (was === 'warten') {
  class Halt extends Error {} const z = wuerfel(+rest[0]), ende = Date.now() + 1000 * rest[1]; let n = 0;
  const spiele = async (l, ziel, saat) => { let erst = true, w = null, e = null; const weg = h => h.findIndex((c, k) => c && !ziel.includes(k));
    const p = ausLage(l, { regeln: STANDARD, zufall: wuerfel(saat), frage: async (q, a, x) => {
      if (q === 0) { if (a.art !== 'zug') return { art: 'weiter' }; const s = x.spieler[0]; if (!erst && ziel.includes(s.gezogen)) { w = 'selbst'; throw new Halt(); } const g = s.gezogen; erst = false; return { art: 'abwurf', stein: g != null && s.hand[g] && !ziel.includes(g) ? g : weg(s.hand) }; }
      const y = entscheide(q, a, x); if (y.art === 'abwurf' && ziel.includes(y.stein)) { w = 'abwurf'; throw new Halt(); } return y; } });
    try { e = await p.lauf(0, false); } catch (f) { if (!(f instanceof Halt)) throw f; }
    return [1, w ? 1 : 0, w === 'selbst' ? 1 : 0, w === 'selbst' ? 540 : w ? 160 : e.zahlungen[0]]; };
  while (Date.now() < ende) {
    const [phase, noch] = [['1 früh', 46], ['2 mitte', 30], ['3 spät', 12]][Math.floor(z() * 3)]; let g = null;
    const p = tisch(z, n++, async (q, a, x) => { if (q === 0 && a.art === 'zug' && x.rest() - TOT <= noch) { g = lage(x); throw new Halt(); } return entscheide(q, a, x); });
    try { await p.hand(); } catch (e) { if (!(e instanceof Halt)) throw e; } if (!g) continue;
    const un = ausLage(g).ungesehen(0), h = g.spieler[0].hand;
    for (let t = 0; t < 34; t++) if (h[t] === 1 && un[t] && z() < (t >= 27 ? 1 : klasse(t) === 'mitte' ? .25 : .5)) plus(`${phase} ${klasse(t)} ${un[t]}`, ...await spiele(g, [t], n * 50 + t));
    for (let t = 0; t < 27; t++) if (t % 9 <= 5 && h[t + 1] && h[t + 2] && !h[t] && !h[t + 3] && un[t] + un[t + 3] >= 3 && z() < .4) plus(`${phase} beidseitig ${un[t] + un[t + 3] >= 5 ? '5-8' : '3-4'}`, ...await spiele(g, [t, t + 3], n * 50 + t + 40));
  }
  console.log(JSON.stringify({ T, fit: [] }));
}

if (was === 'zeige') {
  const D = rest.map(f => JSON.parse(readFileSync(f, 'utf8'))), fit = D.flatMap(d => d.fit); for (const d of D) for (const k in d.T) plus(k, ...d.T[k]);
  const q = (k, f = 100, mind = 150) => (T[k]?.[0] >= mind ? Math.round(10 * f * T[k][1] / T[k][0]) / 10 : null);
  if (T.Runden) {
    console.log('Runden', T.Runden[0], 'unentschieden', q('Runden'), '% · Gewinn', q('Gewinn', 1), '· Treffer', q('Treffer', 1));
    for (const [name, k, f] of [['WARTET', 'W', 100], ['SCHRITTE', 'S', 1]]) console.log(name, JSON.stringify([0, 1, 2, 3, 4].map(o => { const r = Array.from({ length: 18 }, (_, i) => q(`${k} ${o} ${i}`, f)); const a = r.findIndex(x => x !== null); return r.map((x, i) => x ?? (i < a ? r[a] : r.slice(0, i).findLast(y => y !== null))); })).replaceAll('],', '],\n  '));
    for (const k of ['ehre', 'rand', 'zwei', 'drei', 'mitte']) console.log('TREFFER', k, JSON.stringify((k === 'ehre' ? [0] : [0, 1, 2]).map(s => [1, 2, 3, 4].map(n => q(`T ${k} ${s} ${n}`)))));
    console.log('TREFFER fluss', [0, 1, 2].map(s => q(`T fluss ${s}`)), 'ehre', q('T fluss ehre'));
    // Logistische Anpassung für siegchance: 1, ln(v), noch/10, noch²/1000
    console.log('K', JSON.stringify([0, 1, 2, 3, 4].map(s => { const d = fit.filter(x => x[0] === s).map(([, v, r, y]) => [[1, Math.log(s ? 1 + v : .1 + v), r / 10, r * r / 1000], y]); let b = [0, 0, 0, 0];
      for (let it = 0; it < 25; it++) { const A = [0, 1, 2, 3].map(() => [0, 0, 0, 0, 0]); for (const [x, y] of d) { const p = 1 / (1 + Math.exp(-x.reduce((a, c, i) => a + c * b[i], 0))); for (let i = 0; i < 4; i++) { A[i][4] += (y - p) * x[i]; for (let j = 0; j < 4; j++) A[i][j] += p * (1 - p) * x[i] * x[j]; } }
        for (let i = 0; i < 4; i++) { const t = A[i][i]; for (let j = i; j < 5; j++) A[i][j] /= t; for (let r = 0; r < 4; r++) if (r !== i) { const f = A[r][i]; for (let j = i; j < 5; j++) A[r][j] -= f * A[i][j]; } } b = b.map((c, i) => c + A[i][4]); }
      return b.map(x => +x.toFixed(3)); })));
  }
  for (const k of Object.keys(T).filter(k => /^\d /.test(k)).sort()) { const [n, s, z, p] = T[k], a = s / n; if (n >= 80) console.log(k.padEnd(22), String(n).padStart(6), `gewinnt ${(100 * a).toFixed(0)} % ± ${(200 * Math.sqrt(a * (1 - a) / n)).toFixed(0)}`, `selbst ${(100 * z / n).toFixed(0)}`, `Punkte ${(p / n).toFixed(0)} ± ${(2 * 220 / Math.sqrt(n)).toFixed(0)}`); }
}
