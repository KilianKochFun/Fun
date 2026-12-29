// Merkregeln: Übersicht und je Regel eine Seite mit Erklärung, Zahlen und Aufgaben.
import { AUSNAHME, MERKREGELN } from './merkregeln.js';
import { WARTEN } from './wert.js';
import { statistik } from './speicher.js';
import { fach, kopf, mehrzahl, stein, steine, wertmarke, zaehleMit } from './app.js';

const stand = id => { const x = statistik('merken-' + id); return x.n ? `${x.gut} von ${x.n} richtig` : 'noch nicht geübt'; };
export function zeigeMerken(app, id) {
  const nr = MERKREGELN.findIndex(r => r.id === id); if (nr >= 0) return regel(app, MERKREGELN[nr], MERKREGELN[nr + 1]);
  app.innerHTML = `${kopf('Merkregeln')}<p>Die wichtigsten Regeln, der Reihe nach. Jede mit Grund und Aufgaben.</p>
    <ol class="runden merkliste">${MERKREGELN.map(r => `<li><a href="#/merken/${r.id}"><span><b>${r.titel}</b><small>${r.kurz}</small><small>${stand(r.id)}</small></span></a></li>`).join('')}</ol>`;
}

// Tabelle zu „Wind oder Zahl?“: Es fehlt immer genau ein Stein, die Spalten sagen, wie viele es davon noch gibt.
const ZEILEN = [['Wind oder Drachen', 'ehre'], ['1 oder 9', 'rand'], ['2 oder 8', 'zwei'], ['3 bis 7', 'mitte']];
const tabelle = phase => `<table class="zahlen gut"><thead><tr><th rowspan="2" scope="col">Du brauchst noch einen</th><th colspan="3" scope="colgroup">Davon gibt es noch</th></tr><tr>${[3, 2, 1].map(n => `<th scope="col">${n}</th>`).join('')}</tr></thead><tbody>${ZEILEN.map(([n, k]) => `<tr><th scope="row">${n}</th>${[3, 2, 1].map(da => WARTEN[phase][k][da - 1][0]).map(x => `<td style="--g:${x}%">${x} %</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const reihe = l => `<span class="klein-reihe">${steine(l)}</span>`;
const zahlenDazu = () => { const { paar, folge, wind, wartet } = AUSNAHME, w = WARTEN.früh; return `<h3>So oft gewinnst du früh in der Runde</h3>${tabelle('früh')}
  <p>Beispiel: Du behältst ${reihe([wind])} und eins liegt schon auf dem Tisch. Dann gibt es noch 2, und du gewinnst ${w.ehre[1][0]} % der Runden.</p>
  <details class="schritt"><summary><b>Später in der Runde</b><span>Mitte und Ende</span></summary><div><h3>Mitte, noch 30 Steine zum Ziehen</h3>${tabelle('mitte')}<h3>Spät, noch 12 Steine zum Ziehen</h3>${tabelle('spät')}
  <p>Ein Wind, von dem noch keiner liegt, ist später schwächer als einer, von dem schon einer liegt. Vermutlich hält dann jemand ein Paar davon fest.</p><p class="leise">Gemessen in Runden der Computergegner, auf etwa 1 bis 5 Prozentpunkte genau.</p></div></details>
  <div class="ausnahme"><h3>Anders bei ${fach('zweiseiten', 'zwei Seiten')}</h3><p>Manchmal sind erst vier Sätze fertig, und du hast diese fünf Steine übrig:</p><p>${reihe([...paar, ...folge])} ${reihe([wind])}</p>
  <p>Hier wirfst du den Wind ab. Dann ist ${reihe(paar)} dein Paar, und ${reihe(folge)} gewinnt mit ${reihe([wartet[0]])} oder ${reihe([wartet[1]])} (früh in ${w.seiten[0]} % der Runden). Behältst du den Wind und wirfst ${reihe([paar[0]])} ab, sind es nur ${w.ehre[2][0]} %.</p></div>`; };

function regel(app, r, naechste) {
  let a, antwort, n = 0, gut = 0; const offen = new Set();
  const neu = () => { a = r.aufgabe(Math.random); antwort = null; male(); };
  const liegt = o => (o.liegt === undefined ? '' : `<small>${o.liegt ? `${mehrzahl(o.liegt, 'liegt', 'liegen')} schon` : 'liegt noch keiner'}</small>`);
  function male() {
    const da = antwort !== null, best = a.optionen.map(o => o.wert).filter(Boolean).reduce((x, y) => (!x || y.schritte < x.schritte ? y : x), null);
    app.innerHTML = `${kopf(r.titel, '', '#/merken')}${r.lage ? `<p>${r.lage}</p>` : ''}<div class="merksatz"><p><b>${r.regel}</b></p><p>${r.warum}</p></div>${r.tabelle ? zahlenDazu() : ''}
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
