// Rechenkern: Wie weit ist eine Hand vom Warten (聽牌) entfernt, welche Steine helfen, wie wahrscheinlich kommen sie?
import { ARTEN } from './steine.js';

// Je Farbe: für jede Zahl fertiger Sätze m (0–5) und p = 0/1 (Augenpaar) die größte Zahl angefangener Sätze.
// Ergebnis als Feld [p*6+m], -1 = geht nicht. Zwischengespeichert, weil dieselben Farben ständig wiederkommen.
const speicher = [new Map(), new Map()];
function gruppe(c, ab, laenge, ehre) {
  let schluessel = 0;
  for (let i = 0; i < laenge; i++) schluessel = schluessel * 5 + c[ab + i];
  const karte = speicher[ehre ? 1 : 0];
  let best = karte.get(schluessel);
  if (best) return best;
  best = new Int8Array(12).fill(-1);
  const d = Array.from({ length: laenge + 2 }, (_, i) => (i < laenge ? c[ab + i] : 0));
  (function weiter(i, m, p, t) {
    while (i < laenge && d[i] === 0) i++;
    if (i >= laenge) { const k = p * 6 + m; if (t > best[k]) best[k] = t; return; }
    if (d[i] >= 3) { d[i] -= 3; weiter(i, m + 1, p, t); d[i] += 3; }
    if (d[i] >= 2) {
      d[i] -= 2;
      if (!p) weiter(i, m, 1, t);
      if (m + t < 5) weiter(i, m, p, t + 1);
      d[i] += 2;
    }
    if (!ehre) {
      if (d[i + 1] && d[i + 2]) { d[i]--; d[i + 1]--; d[i + 2]--; weiter(i, m + 1, p, t); d[i]++; d[i + 1]++; d[i + 2]++; }
      if (m + t < 5) for (const w of [1, 2]) if (d[i + w]) { d[i]--; d[i + w]--; weiter(i, m, p, t + 1); d[i]++; d[i + w]++; }
    }
    const rest = d[i]; d[i] = 0; weiter(i + 1, m, p, t); d[i] = rest;   // übrige Steine dieser Art bleiben einzeln
  })(0, 0, 0, 0);
  karte.set(schluessel, best);
  return best;
}

// Schritte bis zum Warten: 0 = wartet (聽牌), -1 = fertig (胡). offen = Zahl der bereits ausgelegten Sätze.
export function schritte(c, offen = 0) {
  const s = 5 - offen;
  let a = gruppe(c, 0, 9, false);
  for (const [ab, l, e] of [[9, 9, false], [18, 9, false], [27, 7, true]]) {
    const b = gruppe(c, ab, l, e), n = new Int8Array(12).fill(-1);
    for (let p = 0; p < 2; p++) for (let m = 0; m <= s; m++) {
      const x = a[p * 6 + m]; if (x < 0) continue;
      for (let q = 0; p + q < 2; q++) for (let k = 0; m + k <= s; k++) {
        const y = b[q * 6 + k]; if (y < 0) continue;
        const z = (p + q) * 6 + m + k; if (x + y > n[z]) n[z] = x + y;
      }
    }
    a = n;
  }
  let best = 0;
  for (let p = 0; p < 2; p++) for (let m = 0; m <= s; m++) {
    const t = a[p * 6 + m]; if (t < 0) continue;
    best = Math.max(best, 2 * m + Math.min(t, s - m) + p);
  }
  return 2 * s - best;
}

export const istFertig = (c, offen = 0) => schritte(c, offen) === -1;

// Welche Steine bringen eine Hand (16 Steine, bzw. 3 weniger je offenem Satz) einen Schritt weiter?
// rest[i] = wie viele Steine der Art i noch nicht sichtbar sind.
export function hilfreich(c, offen = 0, rest = null) {
  const s = schritte(c, offen), steine = [];
  let summe = 0;
  for (let i = 0; i < ARTEN; i++) {
    if (c[i] >= 4) continue;
    c[i]++;
    const besser = schritte(c, offen) < s;
    c[i]--;
    if (besser) { const n = rest ? Math.max(0, rest[i]) : 4 - c[i]; steine.push({ stein: i, n }); summe += n; }
  }
  return { schritte: s, steine, summe };
}
export const wartet = (c, offen = 0) => (schritte(c, offen) === 0 ? hilfreich(c, offen).steine.map(x => x.stein) : []);

// Chance, in k Zügen mindestens einen von u hilfreichen Steinen zu ziehen, wenn n Steine ungesehen sind.
export function chance(u, n, k = 1) {
  if (n <= 0) return 0;
  let nicht = 1;
  for (let j = 0; j < k; j++) nicht *= Math.max(0, n - u - j) / Math.max(1, n - j);
  return 1 - nicht;
}

// Alle Abwürfe einer Hand mit 17 Steinen, bester zuerst: wenigste Schritte, dann die meisten hilfreichen Steine.
export function abwuerfe(c, offen = 0, rest = null) {
  const ungesehen = rest ? rest.reduce((s, x) => s + Math.max(0, x), 0) : 136 - c.reduce((s, x) => s + x, 0);
  const l = [];
  for (let i = 0; i < ARTEN; i++) {
    if (!c[i]) continue;
    const frei = rest || Int8Array.from(c, x => 4 - x);
    c[i]--;
    const h = hilfreich(c, offen, frei);
    c[i]++;
    l.push({ stein: i, schritte: h.schritte, steine: h.steine.filter(x => x.n > 0), summe: h.summe, p1: chance(h.summe, ungesehen, 1), p3: chance(h.summe, ungesehen, 3) });
  }
  return l.sort((a, b) => a.schritte - b.schritte || b.summe - a.summe || b.stein - a.stein);
}

// Alle Zerlegungen einer fertigen verdeckten Hand in Sätze und ein Paar: [{ paar, saetze: [{ art: 'folge'|'drilling', stein }] }]
export function zerlegungen(c, offen = 0) {
  const erg = [], saetze = [], d = Int8Array.from(c), brauche = 5 - offen;
  (function weiter(i, paar) {
    while (i < ARTEN && !d[i]) i++;
    if (i >= ARTEN) { if (paar >= 0 && saetze.length === brauche) erg.push({ paar, saetze: saetze.map(s => ({ ...s })) }); return; }
    if (d[i] >= 3) { d[i] -= 3; saetze.push({ art: 'drilling', stein: i }); weiter(i, paar); saetze.pop(); d[i] += 3; }
    if (i < 27 && i % 9 < 7 && d[i + 1] && d[i + 2]) {
      d[i]--; d[i + 1]--; d[i + 2]--; saetze.push({ art: 'folge', stein: i }); weiter(i, paar); saetze.pop(); d[i]++; d[i + 1]++; d[i + 2]++;
    }
    if (paar < 0 && d[i] >= 2) { d[i] -= 2; weiter(i, i); d[i] += 2; }
  })(0, -1);
  return erg;
}

// Eine bestmögliche Aufteilung der Hand in Blöcke, zum Anzeigen: [{ art: 'satz'|'paar'|'halb'|'einzeln', steine: [...] }]
export function bloecke(c, offen = 0) {
  const s = 5 - offen, gruppen = [[0, 9, false], [9, 9, false], [18, 9, false], [27, 7, true]].map(([ab, laenge, ehre]) => {
    const best = Array(12).fill(null), d = Array.from({ length: laenge + 2 }, (_, i) => (i < laenge ? c[ab + i] : 0)), weg = [];
    (function weiter(i, m, p, t) {
      while (i < laenge && !d[i]) i++;
      if (i >= laenge) { const k = p * 6 + m; if (!best[k] || t > best[k].t) best[k] = { t, weg: weg.map(b => ({ art: b[0], steine: b[1].map(x => x + ab) })) }; return; }
      const nimm = (art, steine, a, b, e) => { steine.forEach(x => d[x]--); weg.push([art, steine]); weiter(i, a, b, e); weg.pop(); steine.forEach(x => d[x]++); };
      if (d[i] >= 3) nimm('satz', [i, i, i], m + 1, p, t);
      if (!ehre && d[i + 1] && d[i + 2]) nimm('satz', [i, i + 1, i + 2], m + 1, p, t);
      if (d[i] >= 2) { if (!p) nimm('paar', [i, i], m, 1, t); if (m + t < 5) nimm('halb', [i, i], m, p, t + 1); }
      if (!ehre && m + t < 5) for (const w of [1, 2]) if (d[i + w]) nimm('halb', [i, i + w], m, p, t + 1);
      const rest = d[i]; d[i] = 0; for (let k = 0; k < rest; k++) weg.push(['einzeln', [i]]);
      weiter(i + 1, m, p, t); weg.length -= rest; d[i] = rest;
    })(0, 0, 0, 0);
    return best;
  });
  let best = null, wert = -1;
  (function kombi(g, m, p, t, wahl) {
    if (g === 4) { const w = 2 * m + Math.min(t, s - m) + p; if (w > wert) { wert = w; best = wahl; } return; }
    gruppen[g].forEach((x, k) => { const q = Math.floor(k / 6), n = k % 6; if (x && p + q < 2 && m + n <= s) kombi(g + 1, m + n, p + q, t + x.t, [...wahl, x]); });
  })(0, 0, 0, 0, []);
  const rang = { satz: 0, paar: 1, halb: 2, einzeln: 3 };
  return best.flatMap(x => x.weg).sort((a, b) => rang[a.art] - rang[b.art] || a.steine[0] - b.steine[0]);
}
