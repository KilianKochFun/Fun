import { bild, hanzi, istBlume, lies, name, zahl } from './steine.js';
import { STANDARD } from './tai.js';
import { zeigeTisch } from './tisch.js';
import { zeigeAbwurf, zeigeWarten } from './trainer.js';
import { zeigeDenken, zeigeFormen, zeigeRegeln } from './seiten.js';
import { geschafft, LEKTIONEN, naechsteLektion, zeigeEinstieg } from './einstieg.js';
import { WOERTER } from './woerter.js';
import { zeigePartien } from './nachlese.js';
import { alle } from './partien.js';

// ---------- Speicher (nur in diesem Browser) ----------
const SCHLUESSEL = 'mahjong';
let gespeichert = {};
try { gespeichert = JSON.parse(localStorage.getItem(SCHLUESSEL)) || {}; } catch {}
export const daten = { ziffern: true, zaehler: true, gefahr: false, tempo: 'mittel', tisch: 'ordentlich', gegner: ['xin', 'kuai', 'wen'], regeln: {}, stat: {}, stand: null, ...gespeichert };
export function sichere() { try { localStorage.setItem(SCHLUESSEL, JSON.stringify(daten)); } catch {} }
addEventListener('storage', e => { if (e.key === SCHLUESSEL && e.newValue) Object.assign(daten, JSON.parse(e.newValue)); });   // zweites Fenster offen: Stand übernehmen
export const regeln = () => ({ ...STANDARD, ...daten.regeln });
export function zaehleMit(was, gut) { const s = daten.stat[was] ||= { n: 0, gut: 0 }; s.n++; if (gut) s.gut++; sichere(); }

// ---------- Bausteine ----------
export function stein(i, { klasse = '', knopf = false, attr = '', ziffern = daten.ziffern } = {}) {
  const inhalt = istBlume(i) ? `<b class="${i < 38 ? 'rot' : 'gruen'}">${hanzi(i)}</b><small>${(i - 34) % 4 + 1}</small>`
    : (bild(i) ? `<img src="steine/${bild(i)}.svg" alt="" draggable="false">` : '<i class="weiss"></i>') + (ziffern && zahl(i) ? `<small>${zahl(i)}</small>` : '');
  return knopf ? `<button type="button" class="stein ${klasse}" data-stein="${i}" aria-label="${name(i)}" ${attr}>${inhalt}</button>`
    : `<span class="stein ${klasse}" role="img" aria-label="${name(i)}" ${attr}>${inhalt}</span>`;
}
export const steine = (l, o) => l.map(i => stein(i, o)).join('');
export const prozent = p => p < .001 ? 'unter 0,1\u00a0%' : `${p < .1 ? (100 * p).toFixed(1).replace('.', ',') : Math.round(100 * p)}\u00a0%`;
export const mehrzahl = (n, ein, viele) => `${n} ${n === 1 ? ein : viele}`;
export const weit = (s, lang) => (s < 0 ? 'fertig' : s === 0 ? (lang ? `du ${fach('warten', 'wartest')}` : 'wartet (聽牌)') : lang ? `noch ${s} ${fach('schritte', s === 1 ? 'Schritt' : 'Schritte')}, bis du ${fach('warten', 'wartest')}` : `noch ${mehrzahl(s, 'Schritt', 'Schritte')}`);
// Wert eines Abwurfs, immer beide Zahlen in zwei Feldern: Schritte bis zum Warten, hilfreiche Steine. Unter Steinen übereinander, im Text nebeneinander
const paar = x => `<i>${x.schritte}</i><b>${x.summe}</b>`, vorn = (x, best) => (x.schritte === best.schritte ? ' vorn' : '');
export const wert = (x, best) => `<span class="wert${vorn(x, best)}" role="img" aria-label="${weit(x.schritte)}, ${x.summe} helfen">${paar(x)}</span>`;
export const wertmarke = (x, best) => `<sub class="wert${vorn(x, best)}" role="img" aria-label="${weit(x.schritte)}, ${x.summe} helfen">${paar(x)}</sub>`;
// Fachwort zum Antippen. Nicht in Knöpfe setzen.
export const fach = (id, text) => `<span class="fach" role="button" tabindex="0" data-fach="${id}">${text}</span>`;
export const kopf = (titel, rechts = '', zurueck = '#/') => `<header class="kopf"><a class="zurueck" href="${zurueck}" aria-label="Zurück">←</a><h1>${titel}</h1>${rechts}</header>`;
export const wahl = (was, werte, jetzt) => `<div class="wahl" role="group">${werte.map(([w, t]) => `<button type="button" data-${was}="${w}" aria-pressed="${w === jetzt}">${t}</button>`).join('')}</div>`;

export const tischwahl = () => wahl('tisch', [['ordentlich', 'Geordnet'], ['wild', 'Durcheinander']], daten.tisch);

// ---------- Startseite ----------
function start(app) {
  const s = w => { const x = daten.stat[w]; return x?.n ? `<em>${Math.round(100 * x.gut / x.n)} % von ${x.n}</em>` : ''; };
  const sp = daten.stat.spiel, partien = alle().length;
  const karte = ([ziel, titel, text, l, stat, farbe]) => `<li style="--farbe:${farbe}"><a href="#/${ziel}"><span><b>${titel}</b>${text}${stat}</span><span class="faecher" aria-hidden="true">${steine(l)}</span></a></li>`;
  const n = geschafft(), dran = naechsteLektion();
  const einstieg = ['einstieg', 'Einstieg', dran ? (n ? `Weiter mit: ${LEKTIONEN[dran - 1].titel}` : 'Fang hier an, ganz ohne Vorwissen') : 'Alle Lektionen geschafft', [18, 13, 31], `<em>${n} von ${LEKTIONEN.length} Lektionen</em>`, '#86dcb4'];
  const ueben = [
    ['spiel', 'Spielen', 'Gegen drei Gegner', [31, 32, 33], sp?.n ? `<em>${sp.gut} von ${mehrzahl(sp.n, 'Runde', 'Runden')} gewonnen</em>` : '', '#b7a2ff'],
    ['partien', 'Meine Partien', 'Nachspielen mit Bewertung', [29, 5, 22], partien ? `<em>${mehrzahl(partien, 'Runde', 'Runden')} gespeichert</em>` : '', '#9fdcf2'],
    ['warten', 'Warten', 'Welcher Stein fehlt noch?', [12, 13, 14], s('warten'), '#ffd15c'],
    ['abwurf', 'Abwerfen', 'Echte Lagen, mit Gefahr und Rechnung', [3, 4, 27], s('abwurf'), '#ff9d85'],
  ], lesen = [
    ['regeln', 'Regeln', 'Ablauf, Punkte, Wörter', [34, 38, 30], '', '#cfd3e0'],
    ['formen', 'Stellungen', 'Bekannte Formen beim Warten', [20, 20, 23], '', '#93c5ff'],
    ['denken', 'Denken', 'Muster, Tabellen, Faustregeln', [6, 9, 30], '', '#f2a7d6'],
  ];
  app.innerHTML = `<header class="kopf"><a class="zurueck" href="../" aria-label="Zu Kilians Seiten">←</a><h1>Mahjong <span lang="zh-Hant">麻將</span></h1></header>
  <ul class="karten">${karte(einstieg)}</ul><h2>Üben und spielen</h2><ul class="karten">${ueben.map(karte).join('')}</ul><h2>Nachschlagen</h2><ul class="karten">${lesen.map(karte).join('')}</ul>
  <p class="leise">Taiwan-Version mit 16 Steinen und Blumen. Dein Stand bleibt in diesem Browser.</p>`;
}

// ---------- Fachwörter ----------
function zeigeWort(id) {
  const [titel, zeichen, zhuyin, text, bsp] = WOERTER[id], d = document.createElement('dialog');
  d.className = 'wortzettel';
  d.innerHTML = `<h2>${titel}${zeichen ? ` <span class="wort" lang="zh-Hant">${zeichen}<small>${zhuyin}</small></span>` : ''}</h2><p>${text}</p>${bsp.length ? `<div class="beispiel">${bsp.map(t => `<span class="block">${steine(lies(t))}</span>`).join('')}</div>` : ''}<button type="button" class="haupt">Alles klar</button>`;
  d.onclick = e => { if (e.target === d || e.target.closest('button')) d.close(); }; d.onclose = () => d.remove();
  document.body.append(d); d.showModal();
}
const wortAn = e => { const f = e.target.closest?.('[data-fach]'); if (!f || (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ')) return; e.preventDefault(); e.stopPropagation(); zeigeWort(f.dataset.fach); };
addEventListener('click', wortAn, true); addEventListener('keydown', wortAn, true);

const SEITEN = { einstieg: zeigeEinstieg, spiel: zeigeTisch, partien: zeigePartien, abwurf: zeigeAbwurf, warten: zeigeWarten, denken: zeigeDenken, formen: zeigeFormen, regeln: zeigeRegeln };
function weiche() {
  const alt = document.getElementById('app'), app = alt.cloneNode(false);   // neues Element: alte Ereignisse sind weg
  alt.replaceWith(app);
  const [seite, unter] = location.hash.replace(/^#\/?/, '').split('/');
  app.className = seite || 'start';
  (SEITEN[seite] || start)(app, unter);
  scrollTo(0, 0);
}
for (let i = 0; i < 33; i++) new Image().src = `steine/${bild(i)}.svg`;   // vorladen, sonst blitzen leere Steine auf
addEventListener('hashchange', weiche);
weiche();
