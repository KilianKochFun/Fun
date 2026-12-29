// Gespielte Runden ansehen: links der Tisch vor jeder eigenen Entscheidung, daneben die Bewertung.
import { hanzi, liste } from './steine.js';
import { abwuerfe, hilfreich } from './hand.js';
import { ausLage } from './spiel.js';
import { brett } from './brett.js';
import { CHARAKTERE } from './gegner.js';
import { abstand, anzahl, gleichauf, schnitt } from './probe.js';
import { erklaerung, pruefe, punkterechnung, urteilstext } from './erklaere.js';
import { rufgrund, rufrat } from './aufgaben.js';
import { aktuell, bilanz, nachspielen } from './partien.js';
import { aendere, alle, hole, istPartien } from './speicher.js';
import { konto } from './konto.js';
import { daten, fach, kopf, sichere, stein, tischwahl, wert, wertmarke } from './app.js';

const RUF = { folge: '吃', drilling: '碰', kong: '槓', ankong: '槓', hu: '胡' };
const zh = t => `<span class="zeichen" lang="zh-Hant">${t}</span>`;
const zeit = t => new Date(t).toLocaleString('de-DE', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
const ausgang = r => { const e = r.ergebnis; return e.art === 'leer' ? 'Unentschieden' : e.sieger === 0 ? 'Gewonnen' : e.zahler === 0 ? 'Gewinnstein abgeworfen' : `${zh(CHARAKTERE[r.spieler[e.sieger].typ].name)} gewinnt`; };
const plus = n => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(Math.round(n))}`;
const satzbilanz = b => [`${b.gut} gut`, b.mittel && `${b.mittel} etwas schwächer`, b.schlecht && `${b.schlecht} klar schlechter`].filter(Boolean).join(', ');

export function zeigePartien(app, id) { id ? runde(app, id) : uebersicht(app); }

function uebersicht(app) {
  const male = () => {
    const l = alle().reverse();
    app.innerHTML = `${kopf('Meine Partien')}<p>Jede zu Ende gespielte Runde wird hier gespeichert. Tipp eine an, dann siehst du sie Zug für Zug mit Bewertung.</p>
      ${l.length ? `<ol class="runden">${l.map(r => { const b = bilanz(r), p = r.ergebnis.zahlungen[0]; return `<li><a href="#/partien/${r.id}"><span><b>${ausgang(r)}</b><small>${zeit(r.zeit)}, gegen ${r.spieler.slice(1).map(s => zh(CHARAKTERE[s.typ].name)).join(' ')}</small><small>${b.n ? `${satzbilanz(b)}${b.n < r.zuege ? `, ${r.zuege - b.n} noch offen` : ''}` : 'noch nicht bewertet'}</small></span><strong class="${p < 0 ? 'minus' : p ? 'plus' : ''}">${plus(p)}</strong></a></li>`; }).join('')}</ol><p class="leise">${konto() ? 'Die letzten 60 Runden, gleich auf allen Geräten, auf denen du angemeldet bist.' : 'Die letzten 60 Runden, nur in diesem Browser. <a href="#/konto">Melde dich an</a>, dann sind sie auf Handy und Laptop gleich.'}</p>`
        : '<p class="frage">Noch keine Runde gespeichert.</p><a class="knopf" href="#/spiel">Eine Runde spielen</a>'}`;
  };
  const neu = e => { if (istPartien(e.key)) male(); }; addEventListener('storage', neu); addEventListener('hashchange', () => removeEventListener('storage', neu), { once: true });   // in einem anderen Fenster fertig gespielt
  male();
}

async function runde(app, id) {
  const r = hole(id); let nach = null;
  try { nach = r && await nachspielen(r); } catch {}
  if (!app.isConnected) return;
  if (!nach || !nach.momente.length) { app.innerHTML = `${kopf('Partie', '', '#/partien')}<p>${r ? 'Diese Runde lässt sich nicht mehr nachspielen.' : 'Diese Runde ist nicht mehr gespeichert.'}</p>`; return; }
  const { momente } = nach, urteile = r.urteile ||= {}, stand = {}, offen = new Set(), pruefungen = new Map(); let i = 0;
  for (const k in urteile) if (!aktuell(urteile[k])) delete urteile[k];   // nach einer älteren Regel gefällt: neu rechnen
  const u = m => { if (!pruefungen.has(m.nr)) pruefungen.set(m.nr, pruefe(m.lage)); return pruefungen.get(m.nr); };

  // ---------- Bewerten im Hintergrund, der angezeigte Zug zuerst ----------
  const laeuft = new Set(), arbeiter = [];
  const naechster = () => [momente[i], ...momente].find(m => !urteile[m.nr] && !laeuft.has(m.nr));
  function gib(w) {
    const m = naechster(); if (!m) { w.terminate(); return; }
    laeuft.add(m.nr); w.postMessage({ art: 'zug', moment: { art: m.art, anfrage: m.anfrage, antwort: m.antwort, id: m.id, lage: m.lage }, regeln: r.regeln });
    w.onmessage = ({ data: e }) => {
      if (!app.isConnected) return;
      if (!e.fertig) { stand[m.nr] = e; if (m === momente[i]) { const x = app.querySelector('.laeuft'); if (x) x.textContent = `${e.n} von ${e.von}`; } return; }
      const { fertig, ...x } = e; urteile[m.nr] = x; laeuft.delete(m.nr); aendere(l => { const y = l.find(z => z.id === id); if (y) { (y.urteile ||= {})[m.nr] = x; y.geaendert = Date.now(); } });
      m === momente[i] ? male() : leiste(); gib(w);
    };
  }
  const start = () => { for (let k = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 1)); k > 0 && naechster(); k--) { const w = new Worker(new URL('./rechner.js', import.meta.url), { type: 'module' }); arbeiter.push(w); gib(w); } };
  const taste = e => { if (e.target.closest?.('input') || document.querySelector('dialog')) return; if (e.key === 'ArrowLeft') geh(i - 1); if (e.key === 'ArrowRight') geh(i + 1); };
  addEventListener('keydown', taste); addEventListener('hashchange', () => { arbeiter.forEach(w => w.terminate()); removeEventListener('keydown', taste); }, { once: true });

  // ---------- Darstellung ----------
  const nenne = x => (typeof x === 'number' ? zh(hanzi(x)) : x === 'weiter' ? 'Nicht rufen' : x.startsWith('folge') ? `${zh('吃')} mit ${zh(x.split('-').slice(1).map(k => hanzi(+k)).join(''))}` : x.includes('kong-') ? `${zh('槓')} mit ${zh(hanzi(+x.split('-')[1]))}` : zh(RUF[x]));
  const zeichen = m => (m.antwort.art === 'abwurf' ? stein(m.antwort.stein) : `<span class="ruf" lang="zh-Hant">${m.antwort.art === 'weiter' ? '過' : RUF[m.antwort.art]}</span>`);
  const beschreibe = m => (m.antwort.art === 'abwurf' ? `${hanzi(m.antwort.stein)} abgeworfen` : m.antwort.art === 'weiter' ? `${hanzi(m.anfrage.stein)} nicht gerufen` : RUF[m.antwort.art]);
  const marke = x => (!x ? '…' : x.art === 'gut' ? '✓' : `−${x.d}`);
  const leisteninhalt = () => { const b = bilanz(r), schlimm = Math.max(0, ...Object.values(urteile).map(x => x.d));
    return `<p class="bilanz">${b.n < momente.length ? `Bewertet: ${b.n} von ${momente.length} Zügen${b.n ? ` (${satzbilanz(b)})` : ''}.` : `<b>${b.gut} von ${b.n} Zügen gut</b>${b.mittel || b.schlecht ? `, ${[b.mittel && `${b.mittel} etwas schwächer`, b.schlecht && `${b.schlecht} klar schlechter`].filter(Boolean).join(', ')}` : ''}.`}${b.d ? ` Liegen gelassen: etwa ${b.d} Punkte.` : ''}</p>
      <div class="zuege">${momente.map(m => { const x = urteile[m.nr]; return `<button type="button" class="${x?.art || ''}" data-zug="${m.nr}" aria-current="${m.nr === i}" aria-label="Zug ${m.nr + 1}: ${beschreibe(m)}${x ? `, ${x.art === 'gut' ? 'gut' : `${x.d} Punkte schlechter`}` : ''}">${zeichen(m)}<small>${marke(x)}</small></button>`; }).join('')}</div>
      <p class="leise">✓ ist gut, eine Minuszahl sagt, wie viele Punkte der Zug im Schnitt gegenüber dem besten kostet. Die Rechnung steht bei jedem Zug unten.${momente.some(m => m.antwort.art === 'weiter') ? ` ${zh('過')} heißt: nicht gerufen.` : ''}</p>
      ${schlimm ? `<button type="button" class="klein" data-tu="schlimm">Zum teuersten Zug</button>` : ''}`; };
  const leiste = () => { const x = app.querySelector('.leiste'); if (x) x.innerHTML = leisteninhalt(); };
  const wer = p => (p ? `<span class="kopfbild" data-typ="${r.spieler[p].typ}" lang="zh-Hant">${CHARAKTERE[r.spieler[p].typ].name[1]}</span>` : '<span class="kopfbild">Du</span>');
  const zuletzt = m => (m.seit.length ? `<p class="seit"><span class="leise">Davor:</span> ${m.seit.map(e => `<span>${wer(e.platz)}${e.art === 'ruf' ? `<b lang="zh-Hant">${RUF[e.ruf]}</b>` : ''}${stein(e.stein)}</span>`).join('')}</p>` : '');

  // Wie weit wäre die Hand nach jeder Möglichkeit?
  function danach(m, x) {
    const s = u(m).s, h = Int8Array.from(s.hand), rest = u(m).rest, t = m.anfrage.stein;
    if (x === 'hu') return { schritte: -1, summe: 0 };
    if (typeof x === 'number') return u(m).von(x);
    if (x === 'weiter') return hilfreich(h, s.offen.length, rest);
    if (x.includes('kong')) { const k = x === 'kong' ? t : +x.split('-')[1], neu = !x.startsWith('kong-'); h[k] = 0; return hilfreich(h, s.offen.length + (neu ? 1 : 0), rest); }
    (x === 'drilling' ? [t, t] : x.split('-').slice(1).map(Number)).forEach(k => h[k]--);
    return abwuerfe(h, s.offen.length + 1, rest)[0];
  }
  function tabelle(m, x) {
    const l = [...x.werte].sort((a, b) => schnitt(b) - schnitt(a)), w = new Map(l.map(y => [y.id, danach(m, y.id)])), best = [...w.values()].filter(y => y.schritte >= 0).reduce((a, b) => (b.schritte < a.schritte ? b : a), { schritte: 99 });
    const p = (y, f) => { const q = y[f] / anzahl(y); return q > 0 && q < .005 ? 'unter 1 %' : `${Math.round(100 * q)} %`; };
    return `<table class="probe"><thead><tr><th></th><th>danach</th><th>gewinnt</th><th>zahlt</th><th>Punkte</th></tr></thead><tbody>${l.map(y => `<tr class="${y.id === m.id ? 'deine' : ''}"><td>${nenne(y.id)}${y.id === m.id ? ' <small>du</small>' : ''}</td><td>${w.get(y.id).schritte < 0 ? 'gewonnen' : wert(w.get(y.id), best)}</td><td>${p(y, 'sieg')}</td><td>${p(y, 'zahlt')}</td><td><b>${plus(schnitt(y))}</b></td></tr>`).join('')}</tbody></table>
      <p class="leise">Danach: links die ${fach('schritte', 'Schritte')} bis zum Warten, rechts die ${fach('hilfreich', 'hilfreichen Steine')}. Punkte: so viel gewinnst oder verlierst du im Schnitt.</p>
      ${l.length > 1 && typeof m.id !== 'number' ? punkterechnung([l[0], l.find(y => y.id === m.id && y !== l[0]) || l[1]], nenne, r.regeln) : ''}`;
  }
  // Woher das Urteil kommt: simuliert, von wem gespielt, wie genau
  function herkunft(m, x) {
    if (!x?.werte.length) return '';
    const ich = x.werte.find(y => y.id === m.id), best = x.werte.find(y => y.id === x.best), f = best !== ich && 2 * abstand(best, ich).fehler;
    return `<p class="leise">Simuliert: ${anzahl(ich)}-mal zu Ende gespielt, die verdeckten Steine jedes Mal neu verteilt. Für dich spielt ab hier das Programm ${zh(CHARAKTERE.lao.name)} weiter.${f ? ` Der Abstand ist auf etwa ±\u00a0${Math.round(f)} Punkte genau.` : ''}</p>`;
  }
  function begruendung(m, x) {
    if (m.antwort.art === 'hu') return `<p>${m.art === 'zug' ? 'Selbst gezogen, alle drei anderen zahlen.' : 'Mit diesem Stein sind fünf Sätze und ein Paar komplett.'}</p>`;
    if (m.art === 'zug') { const w = (x?.werte || []).filter(y => typeof y.id === 'number'), mehr = x?.werte.length > w.length, s = { n: w[0] ? anzahl(w[0]) : 0, fertig: !!x };
      return `${mehr ? tabelle(m, x) : ''}${erklaerung(u(m), m.antwort.art === 'abwurf' ? m.antwort.stein : null, w, s, offen, r.regeln)}`; }
    const s = u(m).s, c = Int8Array.from(s.hand), rat = rufrat(c, s.offen.length, m.anfrage.stein, m.anfrage.von, u(m).rest), art = String(x?.best ?? '').split('-')[0], einig = !x || art === rat.tu || x.art === 'gut' && m.antwort.art === rat.tu;
    const y = x?.werte.find(w => w.id === (rat.tu === 'folge' ? `folge-${rat.mit.join('-')}` : rat.tu)), gleich = y && gleichauf(abstand(x.werte.find(w => w.id === x.best), y));
    return `<p>${einig ? '' : 'Nur nach Tempo gerechnet sieht es anders aus: '}${rufgrund(c, m.anfrage.stein, m.anfrage.von, rat).replace(' Beides ist in Ordnung.', '')}${einig ? '' : gleich ? ' Zu Ende gespielt macht es aber keinen klaren Unterschied.' : ' Zu Ende gespielt bringt das aber weniger Punkte.'}</p>${x?.werte.length ? tabelle(m, x) : ''}`;
  }
  function male() {
    if (!app.isConnected) return;
    const m = momente[i], x = urteile[m.nr], s = u(m).s, c = Int8Array.from(s.hand), neu = m.art === 'zug' ? s.gezogen : null; if (neu !== null) c[neu]--;
    const zug = m.art === 'zug', schon = new Set(), eins = (k, klasse = '') => { const erster = !schon.has(k); schon.add(k); return `<span class="platz ${klasse}">${stein(k, { klasse: !erster ? '' : x && k === x.best ? 'richtig' : k === m.antwort.stein && zug ? (x && x.art !== 'gut' ? 'falsch' : 'gewaehlt') : '' })}${zug ? wertmarke(u(m).von(k), u(m).l[0]) : ''}</span>`; };
    const satz = !x ? `Wird gerade bewertet … <span class="laeuft">${stand[m.nr] ? `${stand[m.nr].n} von ${stand[m.nr].von}` : ''}</span>` : m.antwort.art === 'hu' ? 'Gewonnen.' : !x.werte.length ? (x.art === 'gut' ? 'Hier gab es nichts zu wählen.' : `Mit ${zh('胡')} hättest du hier gewonnen.`) : urteilstext({ ...x, best: { id: x.best } }, m.id, nenne(x.best));
    app.innerHTML = `${kopf(`${ausgang(r)} <small>${zeit(r.zeit)}</small>`, '', '#/partien')}
      <div class="nachlese"><div class="leiste">${leisteninhalt()}</div><div class="lage">${zuletzt(m)}${brett(u(m).p, { dran: 0, warnung: true })}
        ${zug ? '' : `<div class="angebot"><span>${CHARAKTERE[r.spieler[m.anfrage.von].typ].name} ${m.anfrage.raub ? 'macht einen Vierling' : 'wirft ab'}</span>${stein(m.anfrage.stein)}</div>`}
        <div class="hand">${liste(c).map(k => eins(k)).join('')}${neu !== null ? eins(neu, 'neu') : ''}</div></div>
      <div class="bewertung"><p class="deinzug">Du: <b>${zug && m.antwort.art === 'abwurf' ? `${zh(hanzi(m.antwort.stein))} abgeworfen` : m.antwort.art === 'weiter' ? 'nicht gerufen' : `${zh(RUF[m.antwort.art])} gerufen`}</b></p><p class="urteil ${x?.art || ''}" role="status">${satz}</p>${herkunft(m, x)}${begruendung(m, x)}
        <div class="hilfen">${tischwahl()}</div></div></div>
      <nav class="blaettern"><button type="button" data-zug="${i - 1}" ${i ? '' : 'disabled'} aria-label="Voriger Zug">←</button><span>Zug ${i + 1} von ${momente.length}</span>${i < momente.length - 1 ? `<button type="button" class="haupt" data-zug="${i + 1}" aria-label="Nächster Zug">→</button>` : '<a class="knopf" href="#/spiel">Weiter spielen</a>'}</nav>`;
  }
  function geh(k) { if (k < 0 || k >= momente.length || k === i) return; i = k; male(); }
  app.addEventListener('toggle', e => { const d = e.target.dataset?.id; if (d) e.target.open ? offen.add(d) : offen.delete(d); }, true);
  app.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
    if (d.zug) return geh(Number(d.zug));
    if (d.tu === 'schlimm') return geh(momente.reduce((a, m) => ((urteile[m.nr]?.d || 0) > (urteile[a]?.d || 0) ? m.nr : a), 0));
    if (d.tisch) { daten.tisch = d.tisch; sichere(); male(); }
  });
  male(); start();
}
