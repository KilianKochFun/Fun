// Rechenkern: Wie weit ist eine Hand vom Warten (聽牌) entfernt, welche Steine helfen, wie wahrscheinlich kommen sie?
import { ARTEN } from './steine.js';

// Je Farbe: für jede Zahl fertiger Sätze m (0–5) und p = 0/1 (Augenpaar) die größte Zahl angefangener Sätze,
// als Feld [p*6+m], -1 = geht nicht. Es gibt nur wenige verschiedene Felder, deshalb bekommt jedes eine Nummer.
// Damit ist auch das Zusammensetzen der Farben nur noch Nachschlagen.
const FARBEN = [[0, 9, 0], [9, 9, 0], [18, 9, 0], [27, 7, 1]], HOCH = Array.from({ length: 9 }, (_, i) => 5 ** i);
const felder = [], nummern = new Map(), speicher = [new Map(), new Map()], paare = new Map(), urteile = new Map();
function nummer(feld) {
  const k = feld.join();
  if (!nummern.has(k)) { nummern.set(k, felder.length); felder.push(feld); }
  return nummern.get(k);
}
function schluessel(c, ab, laenge) { let k = 0; for (let i = 0; i < laenge; i++) k += c[ab + i] * HOCH[i]; return k; }
function gruppe(k, laenge, ehre) {
  let n = speicher[ehre].get(k);
  if (n !== undefined) return n;
  const best = new Int8Array(12).fill(-1), d = Array(laenge + 2).fill(0);
  for (let i = 0, x = k; i < laenge; i++, x = Math.floor(x / 5)) d[i] = x % 5;
  (function weiter(i, m, p, t) {
    while (i < laenge && d[i] === 0) i++;
    if (i >= laenge) { const z = p * 6 + m; if (t > best[z]) best[z] = t; return; }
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
  speicher[ehre].set(k, n = nummer(best));
  return n;
}
function zusammen(a, b) {
  const k = a < b ? a * 65536 + b : b * 65536 + a;
  let n = paare.get(k);
  if (n !== undefined) return n;
  const x = felder[a], y = felder[b], best = new Int8Array(12).fill(-1);
  for (let p = 0; p < 2; p++) for (let m = 0; m < 6; m++) if (x[p * 6 + m] >= 0) for (let q = 0; p + q < 2; q++) for (let l = 0; m + l < 6; l++) {
    const t = y[q * 6 + l], z = (p + q) * 6 + m + l;
    if (t >= 0 && x[p * 6 + m] + t > best[z]) best[z] = Math.min(9, x[p * 6 + m] + t);
  }
  paare.set(k, n = nummer(best));
  return n;
}
function urteil(n, offen) {
  const k = n * 6 + offen;
  let u = urteile.get(k);
  if (u !== undefined) return u;
  const s = 5 - offen, x = felder[n];
  let best = 0;
  for (let p = 0; p < 2; p++) for (let m = 0; m <= s; m++) if (x[p * 6 + m] >= 0) best = Math.max(best, 2 * m + Math.min(x[p * 6 + m], s - m) + p);
  urteile.set(k, u = 2 * s - best);
  return u;
}
const gruppen = c => FARBEN.map(([ab, l, e]) => gruppe(schluessel(c, ab, l), l, e));

// Schritte bis zum Warten: 0 = wartet (聽牌), -1 = fertig (胡). offen = Zahl der bereits ausgelegten Sätze.
export function schritte(c, offen = 0) {
  const [a, b, d, e] = gruppen(c);
  return urteil(zusammen(zusammen(a, b), zusammen(d, e)), offen);
}

export const istFertig = (c, offen = 0) => schritte(c, offen) === -1;

// Welche Steine bringen eine Hand (16 Steine, bzw. 3 weniger je offenem Satz) einen Schritt weiter?
// rest[i] = wie viele Steine der Art i noch nicht sichtbar sind.
export function hilfreich(c, offen = 0, rest = null) {
  const g = gruppen(c), ab = zusammen(g[0], g[1]), cd = zusammen(g[2], g[3]), s = urteil(zusammen(ab, cd), offen), steine = [];
  let summe = 0;
  FARBEN.forEach(([start, laenge, ehre], f) => {
    const andere = f < 2 ? zusammen(cd, g[1 - f]) : zusammen(ab, g[5 - f]), k = schluessel(c, start, laenge);
    for (let j = 0; j < laenge; j++) {
      const i = start + j;
      if (c[i] >= 4 || urteil(zusammen(andere, gruppe(k + HOCH[j], laenge, ehre)), offen) >= s) continue;
      const n = rest ? Math.max(0, rest[i]) : 4 - c[i];
      steine.push({ stein: i, n }); summe += n;
    }
  });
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
