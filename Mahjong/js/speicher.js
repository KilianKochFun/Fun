// Alles, was die Seite sich merkt (localStorage). Ohne Konto unter „mahjong“ und „mahjong-partien“, mit Konto
// jeweils mit „:<Nutzer>“ dahinter. Das Hochladen macht js/konto.js, was dabei zusammengehört, steht hier.
const NAME = 'mahjong', PARTIEN = 'mahjong-partien', HOECHSTENS = 60;
const grund = () => ({ ziffern: true, zaehler: true, gefahr: false, tempo: 'mittel', tisch: 'ordentlich', gegner: ['xin', 'kuai', 'wen'], regeln: {}, stat: {}, stand: null });
let zusatz = '';
const lies = name => { try { return JSON.parse(localStorage.getItem(name)); } catch { return null; } };
const schreib = (name, x) => { try { localStorage.setItem(name, JSON.stringify(x)); return true; } catch { return false; } };

// Diese Teile gehören ins Konto, der Rest (Tempo, Ansicht, Hilfen) bleibt auf dem Gerät. zeiten: wann zuletzt geändert.
const TEILE = { einstieg: d => d.einstieg || {}, spiel: d => ({ stand: d.stand, gegner: d.gegner }), regeln: d => d.regeln, stat: d => d.stat };
const abbild = d => Object.fromEntries(Object.entries(TEILE).map(([t, f]) => [t, JSON.stringify(f(d))]));
const LEER = abbild(grund());
function lade(name) {
  const d = { ...grund(), ...lies(name) }; d.zeiten ||= {};
  for (const [t, j] of Object.entries(abbild(d))) if (j !== LEER[t]) d.zeiten[t] ||= Date.now();   // Stand aus der Zeit vor dem Konto
  return d;
}
export const daten = lade(NAME);
let vorher = abbild(daten), beiAenderung = () => {};
export const setzeBeiAenderung = f => { beiAenderung = f; };
const tausche = d => { for (const k of Object.keys(daten)) delete daten[k]; Object.assign(daten, d); vorher = abbild(daten); };

export function sichere() {
  for (const [t, j] of Object.entries(abbild(daten))) if (j !== vorher[t]) { vorher[t] = j; daten.zeiten[t] = Date.now(); }
  schreib(NAME + zusatz, daten); beiAenderung();
}
// Übungen zählt jedes Gerät für sich, gezeigt wird die Summe. So geht nichts verloren, wenn zwei Geräte ohne Netz üben.
export function statistik(was) { const s = { n: 0, gut: 0 }; for (const x of [daten.stat, ...Object.values(daten.andere || {})]) if (x[was]) { s.n += x[was].n; s.gut += x[was].gut; } return s; }

// ---------- Partien: immer frisch lesen, damit zwei offene Fenster sich nicht überschreiben ----------
export const alle = () => lies(PARTIEN + zusatz) || [];
export const istPartien = schluessel => schluessel === PARTIEN + zusatz;
const legeAb = (name, l) => { l = l.sort((a, b) => (a.id < b.id ? -1 : 1)).slice(-HOECHSTENS); while (!schreib(name, l)) { if (l.length < 2) return false; l = l.slice(Math.ceil(l.length / 4)); } return true; };   // voll: die ältesten weg
export function aendere(f) { const l = alle(); f(l); const ok = legeAb(PARTIEN + zusatz, l); beiAenderung(); return ok; }
export const hole = id => alle().find(r => r.id === id) || null;

// ---------- Zusammenführen ----------
// Haben beide einen Zug bewertet, gilt die neuere Regel (regel, siehe partien.js).
const urteileVereint = (a = {}, b = {}) => { const u = { ...b, ...a }; for (const k in a) if (b[k] && (b[k].regel || 0) > (a[k].regel || 0)) u[k] = b[k]; return u; };
export const vereint = (a, b) => ({ ...b, ...a, urteile: urteileVereint(a.urteile, b.urteile), geaendert: Math.max(a.geaendert || a.zeit, b.geaendert || b.zeit) });
const mehrUrteile = (a, b) => Object.entries(a.urteile || {}).some(([k, x]) => !b.urteile?.[k] || (x.regel || 0) > (b.urteile[k].regel || 0));

// Konto wechseln (null = ohne). Beim Anmelden zieht alles mit um, was ohne Konto entstanden ist.
export function wechsle(nutzer) {
  zusatz = nutzer ? ':' + nutzer : '';
  const d = lade(NAME + zusatz), roh = nutzer && lies(NAME), ohne = roh && lade(NAME), l = nutzer && lies(PARTIEN);
  if (nutzer) d.geraet ||= Math.random().toString(36).slice(2, 10);
  if (ohne) {
    for (const [was, x] of Object.entries(ohne.stat)) { const s = d.stat[was] ||= { n: 0, gut: 0 }; s.n += x.n; s.gut += x.gut; d.zeiten.stat = Date.now(); }
    if (Object.keys(ohne.einstieg || {}).length) { d.einstieg = { ...d.einstieg, ...ohne.einstieg }; d.zeiten.einstieg = Date.now(); }
    for (const [t, felder] of [['spiel', ['stand', 'gegner']], ['regeln', ['regeln']]]) if ((ohne.zeiten[t] || 0) > (d.zeiten[t] || 0)) { for (const f of felder) d[f] = ohne[f]; d.zeiten[t] = ohne.zeiten[t]; }
    for (const f of ['ziffern', 'zaehler', 'gefahr', 'tempo', 'tisch']) d[f] = ohne[f];
  }
  if (nutzer && schreib(NAME + zusatz, d) && roh) localStorage.removeItem(NAME);
  tausche(d);
  if (l?.length) { const m = new Map(alle().map(r => [r.id, r])); for (const r of l) m.set(r.id, m.has(r.id) ? vereint(r, m.get(r.id)) : r); if (legeAb(PARTIEN + zusatz, [...m.values()])) localStorage.removeItem(PARTIEN); }
}

// ---------- Für den Abgleich: jedes Stück mit Schlüssel und Zeitpunkt ----------
const gesehenName = () => `mahjong-gesehen${zusatz}`;
export const gesehen = () => lies(gesehenName()) || {};
export const merkeGesehen = neu => schreib(gesehenName(), { ...gesehen(), ...neu });
const teilSchluessel = t => (t === 'stat' ? `stat:${daten.geraet}` : t);
export function stuecke() {
  const s = {};
  for (const [t, f] of Object.entries(TEILE)) if (daten.zeiten[t]) s[teilSchluessel(t)] = { wert: f(daten), zeit: daten.zeiten[t] };
  for (const r of alle()) { const { geaendert, ...wert } = r; s[`partie:${r.id}`] = { wert, zeit: geaendert || r.zeit }; }
  return s;
}
// Zeilen vom Server übernehmen: [{ schluessel, wert, zeit }]. Gibt zurück, ob sich hier etwas geändert hat.
// Zusammengeführtes bekommt immer eine neue Zeit, sonst holt es das andere Gerät nicht.
export function nimm(zeilen) {
  let neu = false; const partien = new Map(), jetzt = Date.now(), gemerkt = {};
  for (const { schluessel: k, wert: w, zeit } of zeilen) {
    gemerkt[k] = zeit;
    if (k.startsWith('partie:')) partien.set(w.id, { ...w, geaendert: zeit });
    else if (k.startsWith('stat:')) { if (k !== `stat:${daten.geraet}`) { (daten.andere ||= {})[k.slice(5)] = w; neu = true; } }
    else if (k === 'einstieg') {
      const mehr = Object.keys(w).some(x => !daten.einstieg?.[x]), fehlt = Object.keys(daten.einstieg || {}).some(x => !w[x]);
      daten.einstieg = { ...w, ...daten.einstieg }; daten.zeiten.einstieg = fehlt ? Math.max(jetzt, zeit + 1) : zeit; neu ||= mehr;
    } else if ((k === 'spiel' || k === 'regeln') && zeit > (daten.zeiten[k] || 0)) { if (k === 'spiel') Object.assign(daten, { stand: w.stand, gegner: w.gegner }); else daten.regeln = w; daten.zeiten[k] = zeit; neu = true; }
  }
  vorher = abbild(daten); schreib(NAME + zusatz, daten);
  if (partien.size) {
    const l = new Map(alle().map(r => [r.id, r]));
    for (const [id, r] of partien) { const hier = l.get(id); if (!hier || mehrUrteile(r, hier)) neu = true; l.set(id, !hier ? r : { ...vereint(hier, r), geaendert: mehrUrteile(hier, r) ? Math.max(jetzt, r.geaendert + 1) : r.geaendert }); }
    legeAb(PARTIEN + zusatz, [...l.values()]);
  }
  merkeGesehen(gemerkt);
  return neu;
}

globalThis.document && addEventListener('storage', e => { if (e.key === NAME + zusatz && e.newValue) tausche(lade(e.key)); });   // zweites Fenster offen
