// Gespielte Runden: aufzeichnen, exakt nachspielen, jeden eigenen Zug bewerten. Ohne Oberfläche.
// Gespeichert werden nur Mauer und Antworten aller vier Plätze, alles andere ergibt sich beim Nachspielen.
import { Partie, ausLage, lage as alsLage } from './spiel.js';
import { abstand, bewertung, idVon, kandidaten, probe, verdichte } from './probe.js';
import { abwuerfe } from './hand.js';

const SCHLUESSEL = 'mahjong-partien', HOECHSTENS = 60;
export const packe = a => (a.art === 'abwurf' ? a.stein : a.art === 'weiter' ? -1 : a);
const entpacke = x => (typeof x !== 'number' ? x : x < 0 ? { art: 'weiter' } : { art: 'abwurf', stein: x });

// ---------- Speicher: immer frisch lesen, damit zwei offene Fenster sich nicht überschreiben ----------
export function alle() { try { return JSON.parse(localStorage.getItem(SCHLUESSEL)) || []; } catch { return []; } }
export function aendere(f) {
  let l = alle(); l = f(l) || l; l = l.slice(-HOECHSTENS);
  for (;;) try { localStorage.setItem(SCHLUESSEL, JSON.stringify(l)); return true; } catch { if (l.length < 2) return false; l = l.slice(Math.ceil(l.length / 4)); }   // voll: die ältesten weg
}
export const hole = id => alle().find(r => r.id === id) || null;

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
export const lieber = m => (m.art === 'ruf' ? 'weiter' : abwuerfe(Int8Array.from(m.lage.spieler[0].hand), m.lage.spieler[0].offen.length, ausLage(m.lage).ungesehen(0))[0].stein);
const ERST = 400, DANN = 1000, VERDACHT = 1.5;
// Erst 400 Durchgänge. Sieht die Wahl dann auch nur etwas schlechter aus, wird bis 1000 nachgerechnet, damit nicht der Zufall einen Fehler erfindet.
export async function pruefeZug(m, regeln, melde = () => {}) {
  const l = moeglich(m), ruf = m.art === 'ruf' ? { von: m.anfrage.von, stein: m.anfrage.stein } : null;
  if (m.antwort.art === 'hu') return { fertig: true, art: 'gut', d: 0, best: 'hu', werte: [] };                       // gewonnen
  if (m.anfrage.raub) return { fertig: true, art: 'schlecht', d: 0, best: 'hu', werte: [] };                             // Vierling rauben und nicht wollen
  if (l.length < 2) return { fertig: true, art: 'gut', d: 0, best: m.id, werte: [] };
  const lieb = lieber(m), klar = w => { const { best } = bewertung(w, m.id, lieb), ich = w.find(x => x.id === m.id), v = abstand(best, ich); return best === ich || v.d < VERDACHT * v.fehler; };
  let soll = ERST;
  const w = await probe(m.lage, l, { regeln, ruf, saat: 1, anzahl: DANN, sekunden: 45, melde: (_, n) => melde(n, soll), genug: (w, n) => { if (n !== ERST) return false; if (klar(w)) return true; soll = DANN; return false; } });
  const x = bewertung(w, m.id, lieb);
  return { fertig: true, art: x.art, d: Math.round(x.d), best: x.best.id, werte: verdichte(w) };
}
export function bilanz(r) {
  const l = Object.values(r.urteile || {});
  return { n: l.length, gut: l.filter(x => x.art === 'gut').length, mittel: l.filter(x => x.art === 'mittel').length, schlecht: l.filter(x => x.art === 'schlecht').length, d: l.reduce((a, x) => a + x.d, 0) };
}
