// Merkregeln: Übersicht und je Regel eine Seite mit Erklärung, Zahlen und Aufgaben.
import { AUSNAHME, LAGE, MERKREGELN, trifft } from './merkregeln.js';
import { WARTEN } from './wert.js';
import { statistik } from './speicher.js';
import { fach, kopf, mehrzahl, stein, steine, wahl, wertmarke, zaehleMit } from './app.js';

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
const zusammen = l => reihe(l.flat());
const lage = () => `<div class="lage"><div><p><b>15 Steine sind fertig</b>, das sind fünf Sätze.</p><p class="saetze">${LAGE.saetze.map(reihe).join('')}</p></div><div class="uebrig"><p><b>2 sind übrig</b></p><p>${zusammen(LAGE.uebrig)}</p></div></div>
  <p>Du hast gerade gezogen und hältst 17 Steine. <b>Dir fehlt nur noch das Paar.</b> Einen der zwei übrigen Steine wirfst du ab. Vom anderen brauchst du noch einen zweiten, dann hast du gewonnen.</p>`;
const PHASEN = [['früh', 'Früh'], ['mitte', 'Mitte'], ['spät', 'Spät']], MAUER = { früh: 46, mitte: 30, spät: 12 };
const zahlenDazu = phase => `<h3>So oft gewinnst du</h3>${wahl('phase', PHASEN, phase)}${tabelle(phase)}
  <p class="leise">Gemessen, wenn noch ${MAUER[phase]} Steine zum Ziehen da sind, auf etwa 1 bis 5 Prozentpunkte genau. In diese Lage kommst du meistens in der Mitte (${LAGE.wann.mitte} %) oder spät (${LAGE.wann.spät} %), selten früh (${LAGE.wann.früh} %).</p>`;
const andererFall = phase => { const { paar, folge, wind, wartet } = AUSNAHME, w = WARTEN[phase]; return `<section class="ausnahme"><h3>Anderer Fall: ${fach('zweiseiten', 'zwei Seiten')}</h3><p>Hier sind erst vier Sätze fertig, und du hast fünf Steine übrig:</p><p>${reihe([...paar, ...folge])} ${reihe([wind])}</p>
  <p>Wirf den Wind ab. Dann ist ${reihe(paar)} dein Paar, und ${reihe(folge)} gewinnt mit ${reihe([wartet[0]])} oder ${reihe([wartet[1]])}, ${{ früh: 'früh', mitte: 'in der Mitte', spät: 'spät' }[phase]} in ${w.seiten[0]} % der Runden. Behältst du den Wind und wirfst ${reihe([paar[0]])} ab, sind es ${w.ehre[2][0]} %.</p></section>`; };

const GEFAHR = [['Wind oder Drache', 27], ['1 oder 9', 0], ['2 oder 8', 1], ['3 oder 7', 2], ['4, 5 oder 6', 4]];
const gefahrDazu = () => `<h3>So oft gewinnt er mit deinem Abwurf</h3><table class="zahlen gut gefahr"><thead><tr><th rowspan="2" scope="col">Du wirfst ab</th><th colspan="3" scope="colgroup">Davon liegen schon</th></tr><tr>${[0, 1, 2].map(n => `<th scope="col">${n}</th>`).join('')}</tr></thead><tbody>${GEFAHR.map(([n, i]) => `<tr><th scope="row">${n}</th>${[0, 1, 2].map(l => trifft(i, l + 1)).map(x => `<td style="--g:${x * 6}%">${x < .5 ? 'fast nie' : `${Math.round(x)} %`}</td>`).join('')}</tr>`).join('')}</tbody></table>
  <p class="leise">Gemessen in Runden der Computergegner, wenn er wartet und den Stein selbst noch nicht abgeworfen hat.</p>`;

function regel(app, r, naechste) {
  let a, antwort, n = 0, gut = 0, phase = 'mitte';
  const neu = () => { a = r.aufgabe(Math.random); antwort = null; male(); };
  const liegt = o => (o.liegt === undefined ? '' : `<small>${o.liegt ? `${mehrzahl(o.liegt, 'liegt', 'liegen')} schon` : 'liegt noch keiner'}</small>`);
  function male() {
    const da = antwort !== null, best = a.optionen.map(o => o.wert).filter(Boolean).reduce((x, y) => (!x || y.schritte < x.schritte ? y : x), null);
    app.innerHTML = `${kopf(r.titel, '', '#/merken')}${r.tabelle ? lage() : r.gefahr ? '<p>Ein Gegner wartet wohl schon: Ihm fehlt nur noch ein Stein. Wirfst du genau den ab, gewinnt er und du zahlst.</p>' : ''}<div class="merksatz"><p><b>${r.regel}</b></p><p>${r.warum}</p></div>${r.tabelle ? zahlenDazu(phase) : r.gefahr ? gefahrDazu() : ''}
      <p class="frage">${a.frage} <span class="leise">${a.hinweis}</span></p>
      <div class="paarwahl">${a.optionen.map((o, k) => `<button type="button" data-wahl="${k}" ${da ? 'disabled' : ''} class="${!da ? '' : k === a.richtig ? 'richtig' : k === antwort ? 'falsch' : ''}"><span>${o.steine.map(i => `<span class="platz">${stein(i)}${o.wert ? wertmarke(o.wert, best) : ''}</span>`).join('')}</span>${liegt(o)}</button>`).join('')}</div>
      ${da ? `<p class="urteil ${antwort === a.richtig ? 'gut' : 'schlecht'}" role="status">${antwort === a.richtig ? 'Richtig.' : 'Nicht ganz.'}</p><p>${a.grund}</p><div class="aktionen"><button type="button" class="haupt" data-tu="neu">Nächste Aufgabe</button>${naechste ? `<a class="knopf" href="#/merken/${naechste.id}">Weiter: ${naechste.titel}</a>` : ''}</div>` : ''}
      <p class="leise">${n ? `Diesmal ${gut} von ${n} richtig.` : ''}</p>${r.tabelle ? andererFall(phase) : ''}`;
  }
  app.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.tu === 'neu') return neu();
    if (b.dataset.phase) { phase = b.dataset.phase; male(); return app.querySelector(`[data-phase="${phase}"]`).focus({ preventScroll: true }); }
    if (b.dataset.wahl !== undefined) { antwort = Number(b.dataset.wahl); n++; const ok = antwort === a.richtig; if (ok) gut++; zaehleMit('merken-' + r.id, ok); male(); app.querySelector('.urteil').scrollIntoView({ block: 'nearest' }); }
  });
  neu();
}
