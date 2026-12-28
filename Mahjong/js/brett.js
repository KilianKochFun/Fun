// Der Tisch von oben: vier Hände, Mauer, Auslagen, Abwürfe in der Mitte (geordnet oder als Haufen).
import { WINDE } from './steine.js';
import { TOT, steineVon } from './spiel.js';
import { CHARAKTERE } from './gegner.js';
import { wartetWohl } from './risiko.js';
import { daten, prozent, stein, steine } from './app.js';

const rauschen = (a, b) => { const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x); };
const RICHTUNG = [[0, 1], [1, 0], [0, -1], [-1, 0]];   // unten, rechts, oben, links
const ORT = ['du', 'rechts', 'oben', 'links'];

const satz = (o, verdeckt) => (o.art === 'ankong' ? `<span class="satz">${verdeckt ? '<i class="zu"></i>'.repeat(4) : `<i class="zu"></i>${steine([o.stein, o.stein])}<i class="zu"></i>`}</span>` : `<span class="satz">${steine(steineVon(o))}</span>`);

// Jeder Abwurf sucht sich im Haufen einen freien Fleck, eher auf der Seite, von der er kommt. Gleiche Runde, gleiches Bild.
function haufen(p) {
  const SP = 10, ZE = 8, frei = new Set(Array.from({ length: SP * ZE }, (_, i) => i)), letzter = p.letzterAbwurf;
  return p.fluss.map((f, k) => {
    const [zx, zy] = RICHTUNG[f.platz]; let best = 0, wert = Infinity;
    for (const z of frei) { const x = (z % SP + .5) / SP * 2 - 1, y = (Math.floor(z / SP) + .5) / ZE * 2 - 1, w = Math.hypot(x - zx * .45, y - zy * .45) + 1.1 * rauschen(f.nr + 1, z + p.nummer * 7); if (w < wert) { wert = w; best = z; } }
    frei.delete(best);
    const x = (best % SP + .5 + .3 * (rauschen(f.nr, 501) - .5)) / SP * 100, y = (Math.floor(best / SP) + .5 + .3 * (rauschen(f.nr, 502) - .5)) / ZE * 100, w = -90 * f.platz + 150 * (rauschen(f.nr, 503) - .5);
    return stein(f.stein, { klasse: letzter && k === p.fluss.length - 1 ? 'letzter' : '', attr: `style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;rotate:${w.toFixed(0)}deg"` });
  }).join('');
}

export function brett(p, { dran = null, blase = null, warnung = daten.gefahr, tisch = daten.tisch } = {}) {
  const wild = tisch === 'wild', rest = Math.max(0, p.mauer.length - p.vorn), weg = 144 - rest;
  const seiten = p.spieler.map((s, k) => {
    const letzter = p.letzterAbwurf?.platz === k, n = s.offen.reduce((a, o) => a + (o.art === 'folge' || o.art === 'drilling' ? 3 : 4), 0) + s.blumen.length + .6 * s.offen.length;
    // Mauer: 18 Stapel je Seite, wird reihum abgetragen
    const stapel = Array.from({ length: 18 }, (_, i) => { const nr = ((k + 4 - p.geber) % 4 * 18 + i) * 2, da = nr + 1 >= weg ? (nr >= weg ? 2 : 1) : 0; return `<i class="${['weg', 'halb', ''][da]}"></i>`; }).join('');
    return `<div class="seite" style="--k:${k}">
      ${k ? `<div class="ruecken">${'<i></i>'.repeat(s.hand.reduce((a, b) => a + b, 0))}</div>` : ''}
      <div class="auslage" style="--b:min(4.4cqi, ${(60 / Math.max(1, n)).toFixed(2)}cqi)">${s.offen.map(o => satz(o, k > 0)).join('')}${s.blumen.length ? `<span class="satz">${steine([...s.blumen].sort((a, b) => a - b))}</span>` : ''}</div>
      <div class="mauer">${stapel}</div>
      ${wild ? '' : `<div class="fluss">${s.abwurf.map((i, n, l) => stein(i, { klasse: letzter && n === l.length - 1 ? 'letzter' : '' })).join('')}</div>`}</div>`;
  }).join('');
  const leute = p.spieler.map((s, k) => { const w = k && warnung ? wartetWohl(s) : 0, geber = k === p.geber;
    return `<div class="person ${ORT[k]}${dran === k ? ' dran' : ''}"><span class="kopfbild" ${k ? `data-typ="${s.typ}" title="${CHARAKTERE[s.typ].kurz}"` : ''} lang="zh-Hant">${k ? CHARAKTERE[s.typ].name[1] : 'Du'}</span><span class="wind${geber ? ' geber' : ''}" lang="zh-Hant" title="${geber ? 'Geber' : ''}">${WINDE[p.wind(k)]}</span>${p.spieler.some(x => x.punkte) ? `<small>${s.punkte}</small>` : ''}${w >= .08 ? `<em>${prozent(w)}</em>` : ''}</div>`; }).join('');
  return `<div class="brett${wild ? ' wild' : ''}"><div class="filz">${seiten}
    ${wild ? `<div class="haufen">${haufen(p)}</div>` : `<div class="kompass"><b lang="zh-Hant">${WINDE[p.runde]}</b><span>noch ${Math.max(0, rest - TOT)}</span></div>`}
    ${leute}${blase ? `<span class="blase ${ORT[blase.platz]}" lang="zh-Hant">${blase.text}</span>` : ''}</div></div>`;
}
