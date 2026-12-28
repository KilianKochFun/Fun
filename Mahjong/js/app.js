import { bild, hanzi, istBlume, name, zahl } from './steine.js';
import { STANDARD } from './tai.js';
import { zeigeTisch } from './tisch.js';
import { zeigeAbwurf, zeigeWarten } from './trainer.js';
import { zeigeDenken, zeigeFormen, zeigeRegeln } from './seiten.js';

// ---------- Speicher (nur in diesem Browser) ----------
const SCHLUESSEL = 'mahjong';
let gespeichert = {};
try { gespeichert = JSON.parse(localStorage.getItem(SCHLUESSEL)) || {}; } catch {}
export const daten = { ziffern: true, zaehler: true, gefahr: false, tempo: 'mittel', tisch: 'ordentlich', gegner: ['xin', 'kuai', 'wen'], regeln: {}, stat: {}, stand: null, ...gespeichert };
export function sichere() { try { localStorage.setItem(SCHLUESSEL, JSON.stringify(daten)); } catch {} }
export const regeln = () => ({ ...STANDARD, ...daten.regeln });
export function zaehleMit(was, gut) { const s = daten.stat[was] ||= { n: 0, gut: 0 }; s.n++; if (gut) s.gut++; sichere(); }

// ---------- Bausteine ----------
export function stein(i, { klasse = '', knopf = false, attr = '' } = {}) {
  const inhalt = istBlume(i) ? `<b class="${i < 38 ? 'rot' : 'gruen'}">${hanzi(i)}</b><small>${(i - 34) % 4 + 1}</small>`
    : (bild(i) ? `<img src="steine/${bild(i)}.svg" alt="" draggable="false">` : '<i class="weiss"></i>') + (daten.ziffern && zahl(i) ? `<small>${zahl(i)}</small>` : '');
  return knopf ? `<button type="button" class="stein ${klasse}" data-stein="${i}" aria-label="${name(i)}" ${attr}>${inhalt}</button>`
    : `<span class="stein ${klasse}" role="img" aria-label="${name(i)}" ${attr}>${inhalt}</span>`;
}
export const steine = (l, o) => l.map(i => stein(i, o)).join('');
export const prozent = p => p < .001 ? 'unter 0,1\u00a0%' : `${p < .1 ? (100 * p).toFixed(1).replace('.', ',') : Math.round(100 * p)}\u00a0%`;
export const mehrzahl = (n, ein, viele) => `${n} ${n === 1 ? ein : viele}`;
export const weit = (s, lang) => (s < 0 ? 'fertig' : s === 0 ? 'wartet (聽牌)' : `noch ${mehrzahl(s, 'Schritt', 'Schritte')}${lang ? ', bis du wartest' : ''}`);
export const kopf = (titel, rechts = '') => `<header class="kopf"><a class="zurueck" href="#/" aria-label="Zur Übersicht">←</a><h1>${titel}</h1>${rechts}</header>`;
export const wahl = (was, werte, jetzt) => `<div class="wahl" role="group">${werte.map(([w, t]) => `<button type="button" data-${was}="${w}" aria-pressed="${w === jetzt}">${t}</button>`).join('')}</div>`;

export const tischwahl = () => wahl('tisch', [['ordentlich', 'Geordnet'], ['wild', 'Durcheinander']], daten.tisch);

// ---------- Startseite ----------
function start(app) {
  const s = w => { const x = daten.stat[w]; return x?.n ? `<em>${Math.round(100 * x.gut / x.n)} % von ${x.n}</em>` : ''; };
  const sp = daten.stat.spiel;
  const karten = [
    ['spiel', 'Spielen', 'Gegen drei Gegner', [31, 32, 33], sp?.n ? `<em>${sp.gut} von ${mehrzahl(sp.n, 'Runde', 'Runden')} gewonnen</em>` : '', '#b7a2ff'],
    ['abwurf', 'Abwerfen', 'Echte Lagen, mit Rechnung und Grund', [3, 4, 27], s('abwurf'), '#ff9d85'],
    ['warten', 'Warten', 'Welche Steine machen fertig?', [12, 13, 14], s('warten'), '#ffd15c'],
    ['denken', 'Denken', 'Muster, Tabellen, Faustregeln', [6, 9, 30], '', '#f2a7d6'],
    ['formen', 'Stellungen', 'Bekannte Formen beim Warten', [20, 20, 23], '', '#93c5ff'],
    ['regeln', 'Regeln', 'Ablauf, Punkte, Wörter', [34, 38, 30], '', '#86dcb4'],
  ];
  app.innerHTML = `<header class="kopf"><a class="zurueck" href="../" aria-label="Zu Kilians Seiten">←</a><h1>Mahjong <span lang="zh-Hant">麻將</span></h1></header>
  <ul class="karten">${karten.map(([ziel, titel, text, l, stat, farbe]) => `<li style="--farbe:${farbe}"><a href="#/${ziel}"><span><b>${titel}</b>${text}${stat}</span><span class="faecher" aria-hidden="true">${steine(l)}</span></a></li>`).join('')}</ul>
  <p class="leise">Taiwan-Version mit 16 Steinen und Blumen. Dein Stand bleibt in diesem Browser.</p>`;
}

const SEITEN = { spiel: zeigeTisch, abwurf: zeigeAbwurf, warten: zeigeWarten, denken: zeigeDenken, formen: zeigeFormen, regeln: zeigeRegeln };
function weiche() {
  const alt = document.getElementById('app'), app = alt.cloneNode(false);   // neues Element: alte Ereignisse sind weg
  alt.replaceWith(app);
  const seite = location.hash.replace(/^#\/?/, '');
  app.className = seite || 'start';
  (SEITEN[seite] || start)(app);
  scrollTo(0, 0);
}
addEventListener('hashchange', weiche);
weiche();
