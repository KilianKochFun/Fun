// Merkregeln: Übersicht und je Regel eine Seite mit Erklärung, Zahlen und Aufgaben.
import { MERKREGELN } from './merkregeln.js';
import { WARTEN } from './wert.js';
import { statistik } from './speicher.js';
import { fach, kopf, mehrzahl, stein, steine, wertmarke, zaehleMit } from './app.js';

const stand = id => { const x = statistik('merken-' + id); return x.n ? `${x.gut} von ${x.n} richtig` : 'noch nicht geübt'; };
export function zeigeMerken(app, id) {
  const nr = MERKREGELN.findIndex(r => r.id === id); if (nr >= 0) return regel(app, MERKREGELN[nr], MERKREGELN[nr + 1]);
  app.innerHTML = `${kopf('Merkregeln')}<p>Die wichtigsten Regeln, der Reihe nach. Jede mit Grund und Aufgaben.</p>
    <ol class="runden merkliste">${MERKREGELN.map(r => `<li><a href="#/merken/${r.id}"><span><b>${r.titel}</b><small>${r.kurz}</small><small>${stand(r.id)}</small></span></a></li>`).join('')}</ol>`;
}

const ZEILEN = [['', 'seiten'], ['Wind, Drache', 'ehre'], ['1 oder 9', 'rand'], ['2 oder 8', 'zwei'], ['3 bis 7', 'mitte']];
const tabelle = () => `<details class="schritt"><summary><b>Alle Zahlen dazu</b><span>so oft gewinnst du</span></summary><div><p>${fach('zweiseiten', 'Zwei Seiten')} heißt: Du hast zwei Nachbarn wie <span class="klein-reihe">${steine([11, 12])}</span> und gewinnst mit <span class="klein-reihe">${steine([10])}</span> oder <span class="klein-reihe">${steine([13])}</span>. Alle anderen Zeilen sind ein ${fach('einzelstein', 'einzelner Stein')}: Dir fehlt nur das Paar, und du brauchst genau denselben Stein noch einmal.</p>${Object.entries(WARTEN).map(([phase, t]) => `<h3>${{ früh: 'Früh, noch 46 Steine', mitte: 'Mitte, noch 30 Steine', spät: 'Spät, noch 12 Steine' }[phase]}</h3>
  <table class="zahlen gut"><thead><tr><th>Du wartest auf</th><th>noch 1</th><th>noch 2</th><th>noch 3</th></tr></thead><tbody>${ZEILEN.map(([n, k]) => (k === 'seiten' ? `<tr><th>${fach('zweiseiten', 'zwei Seiten')}</th><td colspan="3" style="--g:${t.seiten[0]}%">${t.seiten[0]} % <small>(noch 5 bis 8)</small></td></tr>` : `<tr><th>${n}</th>${t[k].map(x => `<td style="--g:${x[0]}%">${x[0]} %</td>`).join('')}</tr>`)).join('')}</tbody></table>`).join('')}
  <p class="leise">Gemessen in Runden der Computergegner, auf etwa 1 bis 5 Prozentpunkte genau. Dein eigener Stein ist schon abgezogen.</p></div></details>`;

function regel(app, r, naechste) {
  let a, antwort, n = 0, gut = 0; const offen = new Set();
  const neu = () => { a = r.aufgabe(Math.random); antwort = null; male(); };
  const liegt = o => (o.liegt === undefined ? '' : `<small>${o.liegt ? `${mehrzahl(o.liegt, 'liegt', 'liegen')} schon` : 'liegt noch keiner'}</small>`);
  function male() {
    const da = antwort !== null, best = a.optionen.map(o => o.wert).filter(Boolean).reduce((x, y) => (!x || y.schritte < x.schritte ? y : x), null);
    app.innerHTML = `${kopf(r.titel, '', '#/merken')}<div class="merksatz"><p><b>${r.regel}</b></p><p>${r.warum}</p></div>${r.tabelle ? tabelle() : ''}
      <p class="frage">${a.frage} <span class="leise">${a.hinweis}</span></p>
      <div class="paarwahl">${a.optionen.map((o, k) => `<button type="button" data-wahl="${k}" ${da ? 'disabled' : ''} class="${!da ? '' : k === a.richtig ? 'richtig' : k === antwort ? 'falsch' : ''}"><span>${o.steine.map(i => `<span class="platz">${stein(i)}${o.wert ? wertmarke(o.wert, best) : ''}</span>`).join('')}</span>${liegt(o)}</button>`).join('')}</div>
      ${da ? `<p class="urteil ${antwort === a.richtig ? 'gut' : 'schlecht'}" role="status">${antwort === a.richtig ? 'Richtig.' : 'Nicht ganz.'}</p><p>${a.grund}</p><div class="aktionen"><button type="button" class="haupt" data-tu="neu">Nächste Aufgabe</button>${naechste ? `<a class="knopf" href="#/merken/${naechste.id}">Weiter: ${naechste.titel}</a>` : ''}</div>` : ''}
      <p class="leise">${n ? `Diesmal ${gut} von ${n} richtig.` : ''}</p>`;
    app.querySelectorAll('details').forEach(d => { d.open = offen.has('t'); });
  }
  app.addEventListener('toggle', e => { if (e.target.matches?.('details')) e.target.open ? offen.add('t') : offen.delete('t'); }, true);
  app.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.tu === 'neu') return neu();
    if (b.dataset.wahl !== undefined) { antwort = Number(b.dataset.wahl); n++; const ok = antwort === a.richtig; if (ok) gut++; zaehleMit('merken-' + r.id, ok); male(); app.querySelector('.urteil').scrollIntoView({ block: 'nearest' }); }
  });
  neu();
}
