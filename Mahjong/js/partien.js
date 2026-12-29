// Gespielte Runden: aufzeichnen, exakt nachspielen, jeden eigenen Zug bewerten. Ohne Oberfläche.
// Gespeichert (js/speicher.js) werden nur Mauer und Antworten aller vier Plätze, alles andere ergibt sich beim Nachspielen.
import { Partie, lage as alsLage } from './spiel.js';
import { abstand, bewertung, idVon, kandidaten, probe, verdichte } from './probe.js';

export const packe = a => (a.art === 'abwurf' ? a.stein : a.art === 'weiter' ? -1 : a);
const entpacke = x => (typeof x !== 'number' ? x : x < 0 ? { art: 'weiter' } : { art: 'abwurf', stein: x });

// ---------- Nachspielen ----------
// Jeder Moment ist eine Entscheidung von Platz 0: Lage davor, was zur Wahl stand, was er getan hat, was seit dem letzten Mal passiert ist.
export async function nachspielen(r) {
  const momente = []; let k = 0, seit = [];
  const p = new Partie({ spieler: r.spieler.map(s => ({ ...s })), regeln: r.regeln, stand: { ...r.stand },
    frage: async (q, a, x) => {
      if (k >= r.antworten.length) throw new Error('Aufzeichnung zu kurz');
      const t = entpacke(r.antworten[k++]);
      if (q === 0) { momente.push({ nr: momente.length, art: a.art, anfrage: structuredClone(a), antwort: t, id: idVon(t), lage: alsLage(x), seit }); seit = []; }
      return t;
    },
    zeige: async e => { if (e.art === 'abwurf' || e.art === 'ruf') seit.push({ art: e.art, platz: e.platz, stein: e.stein, ruf: e.ruf }); } });
  const ergebnis = await p.hand(r.mauer.slice());
  return { momente, ergebnis, seit };
}

// ---------- Bewerten ----------
// Alles, was einen Vergleich wert ist, auf jeden Fall die eigene Wahl.
export function moeglich(m) {
  const a = m.anfrage, l = [];
  if (a.art === 'zug') { l.push(...kandidaten(m.lage), ...a.kongs.map(kong => ({ art: 'kong', kong }))); if (a.kannHu) l.push({ art: 'hu' }); if (m.antwort.art === 'abwurf' && !l.includes(m.antwort.stein)) l.push(m.antwort.stein); }
  else { l.push({ art: 'weiter' }); for (const f of a.folgen) l.push({ art: 'folge', mit: f }); if (a.drilling) l.push({ art: 'drilling' }); if (a.kong) l.push({ art: 'kong' }); if (a.hu) l.push({ art: 'hu' }); }
  return l;
}
const STUFEN = [400, 1000, 2000], VERDACHT = 1.5, KLAR = 4;
// Erst 400 Durchgänge. Sieht die Wahl dann auch nur etwas schlechter aus, wird bis 1000 und bis 2000 nachgerechnet, damit nicht der Zufall einen Fehler erfindet.
export async function pruefeZug(m, regeln, melde = () => {}) {
  const l = moeglich(m), ruf = m.art === 'ruf' ? { von: m.anfrage.von, stein: m.anfrage.stein } : null;
  if (m.antwort.art === 'hu') return { fertig: true, art: 'gut', d: 0, best: 'hu', werte: [] };                       // gewonnen
  if (m.anfrage.raub) return { fertig: true, art: 'schlecht', d: 0, best: 'hu', werte: [] };                             // Vierling rauben und nicht wollen
  if (l.length < 2) return { fertig: true, art: 'gut', d: 0, best: m.id, werte: [] };
  const offen = w => { const { best } = bewertung(w, m.id), ich = w.find(x => x.id === m.id), v = abstand(best, ich); return best !== ich && v.d >= VERDACHT * v.fehler; };
  const klar = w => { const v = abstand(bewertung(w, m.id).best, w.find(x => x.id === m.id)); return !offen(w) || v.d >= KLAR * v.fehler; };
  let stufe = 0;
  const w = await probe(m.lage, l, { regeln, ruf, saat: 1, anzahl: STUFEN.at(-1), sekunden: 60, melde: (_, n) => melde(n, STUFEN[stufe]), genug: (w, n) => { if (n !== STUFEN[stufe]) return false; if (stufe ? klar(w) : !offen(w)) return true; stufe++; return false; } });
  return { fertig: true, ...kurzurteil(w, m.id), regel: REGEL, werte: verdichte(w) };
}
const REGEL = 2, kurzurteil = (w, id) => { const x = bewertung(w, id); return { art: x.art, d: Math.round(x.d), rueck: Math.round(x.rueck || 0), best: x.best.id }; };
// Urteile nach einer älteren Regel: aus den gespeicherten Zahlen neu fällen, oder null, wenn zu wenig gerechnet wurde.
export function erneuert(x, id) {
  if (x.regel === REGEL || !x.werte.length) return x;
  const best = bewertung(x.werte, id).best, ich = x.werte.find(y => y.id === id), v = abstand(best, ich);
  return best !== ich && ich.n < STUFEN.at(-1) && v.d >= VERDACHT * v.fehler && v.d < KLAR * v.fehler ? null : { ...x, ...kurzurteil(x.werte, id), regel: REGEL };
}
export function bilanz(r) {
  const l = Object.values(r.urteile || {});
  return { n: l.length, gut: l.filter(x => x.art === 'gut').length, mittel: l.filter(x => x.art === 'mittel').length, schlecht: l.filter(x => x.art === 'schlecht').length, d: l.reduce((a, x) => a + x.d, 0) };
}
