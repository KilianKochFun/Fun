// Eine Lage viele Male zu Ende spielen. Die unsichtbaren Steine werden jedes Mal neu verteilt, für alle Abwürfe gleich,
// damit der Vergleich nicht vom Kartenglück abhängt.
import { mische } from './steine.js';
import { abwuerfe, schritte, wartet } from './hand.js';
import { Partie, ausLage, lage as alsLage } from './spiel.js';
import { CHARAKTERE, entscheide } from './gegner.js';
import { SCHRITTE, frisch, risiko, suji, wartetWohl } from './risiko.js';

export function wuerfel(a) {   // mulberry32: gleiche Zahl, gleiche Folge
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

// Hände der Gegner passend zu dem, was man sieht: so weit, wie Hände nach so vielen Abwürfen und offenen Sätzen im Schnitt sind.
export function verteile(l, zufall) {
  const p = ausLage(l), rest = p.ungesehen(0), vorrat = [];
  for (const s of p.spieler) for (const o of s.offen) if (o.art === 'ankong' && s !== p.spieler[0]) rest[o.stein] = 0;
  for (let i = 0; i < 34; i++) for (let k = 0; k < rest[i]; k++) vorrat.push(i);
  const weg = new Set(p.spieler.flatMap(s => s.blumen)), blumen = [34, 35, 36, 37, 38, 39, 40, 41].filter(b => !weg.has(b));
  mische(vorrat, zufall);
  for (let j = 1; j < 4; j++) {
    const s = p.spieler[j], offen = s.offen.length, h = s.hand.fill(0), w = wartetWohl(s);
    for (let k = 0; k < 16 - 3 * offen; k++) h[vorrat.pop()]++;
    const zeile = Math.min(4, s.offen.filter(o => o.art !== 'ankong').length), mittel = SCHRITTE[zeile][Math.min(17, s.geworfen.length)];
    const ziel = zufall() < w ? 0 : Math.max(1, Math.floor(mittel / Math.max(.3, 1 - w) + zufall()));
    const tausche = stein => { const k = Math.floor(zufall() * vorrat.length), neu = vorrat[k]; h[neu]++; const raus = stein ?? abwuerfe(h, offen)[0].stein; h[raus]--; vorrat[k] = raus; };
    const besser = () => { for (let n = 0; n < 60 && schritte(h, offen) > ziel; n++) tausche(); };
    besser();
    // Wer wartet, wartet selten auf etwas, das er selbst schon abgeworfen hat (oder auf dessen 筋).
    const neu = frisch(p, j);
    for (let n = 0; n < 12 && ziel === 0; n++) {
      const x = wartet(h, offen);
      if (!x.some(i => neu.has(i)) && !(x.some(i => s.geworfen.includes(i)) && zufall() < .85) && !(x.some(i => suji(i, s) === 2) && zufall() < .4)) break;
      for (let k = 0; k < 3; k++) { let i; do i = Math.floor(zufall() * 34); while (!h[i]); tausche(i); }
      besser();
    }
  }
  p.mauer = mische([...vorrat, ...blumen], zufall); p.vorn = 0;
  p.letzterAbwurf = null;
  return alsLage(p);
}

// Was Platz 0 tun kann: ein Stein (Zahl) heißt abwerfen, sonst eine Antwort wie in spiel.js. id macht sie unterscheidbar.
export const idVon = t => (typeof t === 'number' ? t : t.art === 'abwurf' ? t.stein : t.art === 'folge' ? `folge-${t.mit.join('-')}` : t.kong ? `${t.kong.art}-${t.kong.stein}` : t.art);

// Ein Durchgang: Platz 0 tut tat, danach spielt an seiner Stelle der Profi weiter.
// ruf = { von, stein }: Es geht nicht um den eigenen Zug, sondern um diesen Abwurf. Er wird noch einmal gespielt, damit auch die anderen rufen können.
export async function durchgang(verteilt, tat, saat, regeln, ruf = null) {
  let erst = true, genommen = null; const stein = typeof tat === 'number';
  const p = ausLage(verteilt, { regeln, zufall: wuerfel(saat),
    frage: async (q, a, x) => {
      if (ruf && !p.letzterAbwurf && erst && q === ruf.von) return { art: 'abwurf', stein: ruf.stein };
      if (erst && q === 0) { erst = false; return stein ? { art: 'abwurf', stein: tat } : tat; }
      return entscheide(q, a, x);
    },
    zeige: async e => { if (genommen === null && e.art !== 'abwurf') genommen = e.art === 'ruf' && e.von === 0 ? e.ruf : ''; } });
  p.spieler[0].typ = 'lao';
  if (ruf) { const s = p.spieler[ruf.von]; s.hand[ruf.stein]++; for (const l of [s.abwurf, s.geworfen, p.fluss, p.alle]) l.pop(); p.letzterAbwurf = null; }
  const e = ruf ? await p.lauf(ruf.von, false) : await p.lauf(0, !stein, !stein);
  return { punkte: e.zahlungen[0], sieg: e.sieger === 0, gezogen: e.sieger === 0 && e.zahler === null, zahlt: e.zahler === 0, leer: e.art === 'leer', sofort: genommen === '' && e.zahler === 0 && p.spieler[0].geworfen.length === verteilt.spieler[0].geworfen.length + 1, genommen: genommen || '' };
}

// genug(werte, n): bricht vorher ab, wenn die Sache schon klar ist.
export async function probe(l, kandidaten, { regeln, saat = 1, anzahl = 800, sekunden = 10, melde = () => {}, atme = async () => {}, ruf = null, genug = () => false }) {
  const w = kandidaten.map(tat => ({ id: idVon(tat), stein: idVon(tat), tat, punkte: [], sieg: 0, gezogen: 0, gewinn: 0, zahlt: 0, leer: 0, sofort: 0, folge: 0, drilling: 0, kong: 0 })), ende = Date.now() + 1000 * sekunden;
  for (let k = 0; k < anzahl && Date.now() < ende; k++) {
    const v = verteile(l, wuerfel(saat * 1000003 + k));
    for (const x of w) {
      const e = await durchgang(v, x.tat, saat * 7919 + k, regeln, ruf);
      x.punkte.push(e.punkte); for (const f of ['sieg', 'gezogen', 'zahlt', 'leer', 'sofort']) if (e[f]) x[f]++;
      if (e.sieg) x.gewinn += e.punkte;
      if (e.genommen) x[e.genommen]++;
    }
    if (k % 10 === 9) { melde(w, k + 1); await atme(); }
    if (genug(w, k + 1)) break;
  }
  melde(w, w[0]?.punkte.length ?? 0, true);
  return w;
}
export const mittel = l => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
// Unterschied a − b auf denselben Verteilungen, mit Standardfehler
export function vergleich(a, b) {
  const n = Math.min(a.length, b.length), d = Array.from({ length: n }, (_, k) => a[k] - b[k]), m = mittel(d);
  return { d: m, fehler: n > 1 ? Math.sqrt(d.reduce((s, x) => s + (x - m) ** 2, 0) / (n - 1) / n) : Infinity };
}
// Ergebnisse gibt es roh (punkte: jeder Durchgang) oder verdichtet zum Speichern (n, schnitt, gegen). Beides liest man hierüber.
export const anzahl = w => w.punkte?.length ?? w.n;
export const schnitt = w => (w.punkte ? mittel(w.punkte) : w.schnitt);
export const abstand = (a, b) => (a.punkte ? vergleich(a.punkte, b.punkte) : { d: a.gegen[b.id][0], fehler: a.gegen[b.id][1] });
const kurz = x => Math.round(10 * x) / 10;
export const verdichte = l => l.map(({ punkte, ...w }) => ({ ...w, gewinn: Math.round(w.gewinn), n: punkte.length, schnitt: kurz(mittel(punkte)), gegen: Object.fromEntries(l.map(y => { const v = vergleich(punkte, y.punkte); return [y.id, [kurz(v.d), kurz(v.fehler)]]; })) }));

// Ab wann ist ein Unterschied echt? Darunter kann er Zufall sein, das steht dann auch so da.
export const SICHER = 3;
export const gleichauf = v => v.d < SICHER * v.fehler || v.d < 3;
// Das Beste und wie weit die Wahl davon weg ist. Das Beste ist immer die Zeile mit den meisten Punkten, sonst widerspricht das Urteil der Tabelle.
// Nur ohne Wahl (Rat im Spiel) gilt bei Gleichstand lieber, der schnellste Abwurf. rueck: Rückstand, der noch Zufall sein kann.
export function bewertung(werte, wahl, lieber) {
  const l = (werte || []).filter(w => anzahl(w) >= 60); if (!l.length) return null;
  const top = l.reduce((a, b) => (schnitt(b) > schnitt(a) ? b : a)), gern = l.find(w => w.id === lieber), w = l.find(x => x.id === wahl);
  if (!w) return { best: gern && gern !== top && gleichauf(abstand(top, gern)) ? gern : top, art: null };
  const best = schnitt(w) === schnitt(top) ? w : top; if (w === best) return { best, art: 'gut', d: 0, rueck: 0 };
  const v = abstand(best, w);
  return gleichauf(v) ? { best, art: 'gut', d: 0, rueck: v.d } : { best, art: v.d < 12 ? 'mittel' : 'schlecht', d: v.d };
}

// Welche Abwürfe sind einen Vergleich wert? Die schnellsten und der sicherste.
export function kandidaten(l, mehr = 4) {
  const p = ausLage(l), s = p.spieler[0], x = abwuerfe(s.hand, s.offen.length, p.ungesehen(0)), aus = x.slice(0, mehr - 1).map(a => a.stein);
  const sicher = x.filter(a => !aus.includes(a.stein)).map(a => ({ ...a, r: risiko(a.stein, p, 0).gesamt })).sort((a, b) => a.r - b.r || a.schritte - b.schritte)[0];
  if (sicher) aus.push(sicher.stein);
  return aus;
}

// Eine Lage aus einer echten Runde: vier Gegner spielen, bis Platz 0 vor einer Entscheidung steht, die sich lohnt.
class Halt extends Error {}
const STUFEN = { leicht: [2, 5], mittel: [6, 10], schwer: [8, 15] };
export async function neueLage(stufe, zufall = Math.random) {
  const typen = Object.keys(CHARAKTERE);
  for (let versuch = 0; ; versuch++) {
    const [ab, bis] = STUFEN[stufe], zug = ab + Math.floor(zufall() * (bis - ab + 1)); let gefunden = null;
    const p = new Partie({ spieler: ['lao', ...mische([...typen], zufall).slice(0, 3)].map(typ => ({ typ })), zufall, stand: { geber: Math.floor(zufall() * 4), runde: Math.floor(zufall() * 4), nummer: 1 + Math.floor(zufall() * 90) },
      frage: async (q, a, x) => {
        if (q === 0 && a.art === 'zug' && x.spieler[0].geworfen.length === zug) { if (!a.kannHu && !a.kongs.length && lohnt(x, stufe, versuch > 300)) gefunden = alsLage(x); throw new Halt(); }
        return entscheide(q, a, x);
      } });
    try { await p.hand(); } catch (e) { if (!(e instanceof Halt)) throw e; }
    if (gefunden) return gefunden;
  }
}
function lohnt(p, stufe, egal) {
  const s = p.spieler[0], l = abwuerfe(s.hand, s.offen.length, p.ungesehen(0)), min = l[0].schritte, gleich = l.filter(x => x.schritte === min);
  if (min > (stufe === 'schwer' ? 2 : 3) || gleich.length < 2) return false;
  if (egal) return true;
  const droht = Math.max(...[1, 2, 3].map(j => wartetWohl(p.spieler[j])));
  if (stufe !== 'schwer') return gleich.length >= 3 && l[0].summe - gleich[2].summe >= (stufe === 'leicht' ? 4 : 2) && (stufe === 'mittel' || droht < .08);
  const r = l.map(x => risiko(x.stein, p, 0).gesamt);
  return droht >= .3 && r[0] - Math.min(...r) > .02;
}
