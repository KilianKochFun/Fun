import { liste, zaehle, hanzi } from './steine.js';
import { bloecke, hilfreich, wartet, chance } from './hand.js';
import { brett } from './brett.js';
import { erklaerung, holeLage, kandidaten, pruefe, rechne, urteil } from './erklaere.js';
import { daten, kopf, mehrzahl, prozent, regeln, sichere, stein, steine, tischwahl, wahl as wahlknoepfe, wertmarke, fach, zaehleMit } from './app.js';

const blockzeile = (c, offen = 0) => `<div class="bloecke">${bloecke(c, offen).map(b => `<span class="block ${b.art}">${steine(b.steine)}</span>`).join('')}</div>`;
export const helfer = l => `<span class="helfer">${l.filter(x => x.n).map(x => `<span>${stein(x.stein)}<sub>${x.n}</sub></span>`).join('')}</span>`;

// ---------- Abwerfen ----------
// Echte Lagen aus simulierten Runden. Während du überlegst, wird die Lage im Hintergrund schon durchgespielt.
export function zeigeAbwurf(app) {
  let stufe = daten.stufeAbwurf || 'leicht', lage = daten.ansehen?.lage || null, wahl = daten.ansehen?.wahl ?? null, u, werte, stand, stopp = [], nr = 0;
  const offen = new Set(), ausSpiel = !!lage; daten.ansehen = null;
  const halt = () => { stopp.forEach(f => f()); stopp = []; };
  addEventListener('hashchange', halt, { once: true });

  async function neu() {
    halt(); const ich = ++nr; lage = null; wahl = null; offen.clear(); male();
    const l = await holeLage(stufe); if (ich !== nr || !app.isConnected) return;
    lage = l; los();
  }
  function los() {
    u = pruefe(lage); werte = []; stand = { n: 0, fertig: false };
    const teile = new Map(), laufend = new Set(), rechneMit = liste => { const ich = nr, k = teile.size; teile.set(k, []); laufend.add(k); stand.fertig = false;
      stopp.push(rechne(lage, liste, regeln(), e => { if (ich !== nr || !app.isConnected) return halt(); teile.set(k, e.werte); werte = [...teile.values()].flat(); if (e.fertig) laufend.delete(k); if (!k) stand.n = e.n; stand.fertig = !laufend.size;
        if (wahl !== null && (e.fertig || e.n % 200 === 0)) { bewerte(); male(); } })); };
    los.mehr = i => { if (!werte.some(w => w.stein === i) && !erste.includes(i)) rechneMit([i]); };
    const erste = kandidaten(lage); rechneMit(erste); if (wahl !== null) los.mehr(wahl);
    male();
  }
  let gezaehlt = false;
  function bewerte() { const x = urteil(u, werte, wahl, stand); if (x && stand.fertig && !gezaehlt && !ausSpiel) { gezaehlt = true; zaehleMit('abwurf', x.art === 'gut'); } }
  const male = () => {
    if (!app.isConnected) return;
    const oben = `${kopf(ausSpiel && lage ? 'Dein Abwurf' : 'Abwerfen')}${wahl === null || !ausSpiel ? wahlleiste() : ''}`;
    if (!lage) { app.innerHTML = `${oben}<p class="frage">Runde wird gespielt …</p>`; return; }
    const s = u.s, c = Int8Array.from(s.hand), fertig = wahl !== null, x = fertig ? urteil(u, werte, wahl, stand) : null, best = x?.best;
    if (s.gezogen !== null) c[s.gezogen]--;
    const eins = (i, k = '') => { const knopf = stein(i, { knopf: true, klasse: `${fertig ? '' : k} ${fertig ? (i === best ? 'richtig' : i === wahl ? (x && x.art !== 'gut' ? 'falsch' : 'gewaehlt') : '') : ''}`, attr: fertig ? 'disabled' : '' });
      return fertig ? `<span class="platz ${k}">${knopf}${wertmarke(u.von(i), u.l[0])}</span>` : knopf; };
    app.innerHTML = `${oben}${brett(u.p, { dran: 0, warnung: fertig })}
      <div class="hand">${liste(c).map(i => eins(i)).join('')}${s.gezogen !== null ? eins(s.gezogen, 'neu') : ''}</div>
      ${fertig ? `<p class="leise">Unter jedem Stein, was nach dem Abwurf gilt: oben die ${fach('schritte', 'Schritte')} bis zum Warten, darunter die ${fach('hilfreich', 'hilfreichen Steine')}.</p><p class="urteil ${x?.art || ''}" role="status">${x ? x.text : `Ich spiele die Lage gerade durch … ${stand.n || ''}`}</p><div class="aktionen"><button type="button" class="haupt" data-tu="neu">Nächste Lage</button></div>${erklaerung(u, wahl, werte, stand, offen)}`
        : `<p class="frage">${s.gezogen !== null ? `Du hast ${stein(s.gezogen, { klasse: 'klein' })} gezogen.` : 'Du hast gerufen.'} Was wirfst du ab?</p>`}
      <div class="hilfen">${tischwahl()}</div>`;
  };
  const wahlleiste = () => wahlknoepfe('stufe', [['leicht', 'Früh'], ['mittel', 'Mitte'], ['schwer', 'Gefährlich']], stufe);
  app.addEventListener('toggle', e => { const id = e.target.dataset?.id; if (id) e.target.open ? offen.add(id) : offen.delete(id); }, true);
  app.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.stufe) { stufe = daten.stufeAbwurf = b.dataset.stufe; sichere(); gezaehlt = false; return neu(); }
    if (b.dataset.tisch) { daten.tisch = b.dataset.tisch; sichere(); return male(); }
    if (b.dataset.tu === 'neu') { gezaehlt = false; neu(); return scrollTo({ top: 0 }); }
    if (b.dataset.stein && wahl === null) { wahl = Number(b.dataset.stein); los.mehr(wahl); bewerte(); male(); }
  });
  lage ? los() : neu();
}

// ---------- Warten ----------
export function neueWartung(groesse) {
  for (;;) {
    const f = Math.floor(Math.random() * 3) * 9, c = zaehle([]), saetze = (groesse - 1) / 3;
    const p = Math.floor(Math.random() * 9); c[f + p] += 2;
    for (let k = 0; k < saetze; k++) if (Math.random() < .3) c[f + Math.floor(Math.random() * 9)] += 3; else { const a = Math.floor(Math.random() * 7); c[f + a]++; c[f + a + 1]++; c[f + a + 2]++; }
    if (c.some(x => x > 4)) continue;
    const l = liste(c); c[l[Math.floor(Math.random() * l.length)]]--;
    const w = wartet(c, 5 - saetze);
    if (w.length && (groesse < 7 || w.length > 1 || Math.random() < .25)) return { c, w, f, offen: 5 - saetze };
  }
}
export function zeigeWarten(app) {
  let groesse = daten.groesseWarten || 4, auf, wahlen, geprueft;
  const neu = () => { auf = neueWartung(groesse); wahlen = new Set(); geprueft = false; male(); };
  function male() {
    const richtig = geprueft && wahlen.size === auf.w.length && auf.w.every(i => wahlen.has(i));
    const h = hilfreich(auf.c, auf.offen);
    const palette = Array.from({ length: 9 }, (_, k) => auf.f + k).map(i => {
      const an = wahlen.has(i), soll = auf.w.includes(i);
      return stein(i, { knopf: true, klasse: geprueft ? (soll ? (an ? 'richtig' : 'fehlt') : an ? 'falsch' : 'blass') : an ? 'gewaehlt' : '', attr: `aria-pressed="${an}" ${geprueft ? 'disabled' : ''}` });
    }).join('');
    const loesung = () => `<p class="urteil ${richtig ? 'gut' : 'schlecht'}" role="status">${richtig ? 'Richtig.' : `Es sind ${mehrzahl(auf.w.length, 'Sorte', 'Sorten')}: <span lang="zh-Hant">${auf.w.map(hanzi).join('、')}</span>`}</p>
      <button type="button" class="haupt" data-tu="neu">Nächste</button>
      <p>${mehrzahl(h.summe, 'Stein macht', 'Steine machen')} fertig, etwa <b>${prozent(chance(h.summe, 120))}</b> pro Zug.</p>
      <ol class="deutung">${auf.w.map(i => { const d = Int8Array.from(auf.c); d[i]++; return `<li>${stein(i, { klasse: 'klein' })}<small>4 − ${auf.c[i]} = <b>${4 - auf.c[i]}</b></small>${blockzeile(d, auf.offen)}</li>`; }).join('')}</ol>`;
    app.innerHTML = `${kopf('Warten')}${wahlknoepfe('groesse', [[4, '4 Steine'], [7, '7'], [10, '10'], [13, '13']], groesse)}
      <p class="frage">Welche Steine machen diese Hand fertig?${auf.offen ? ` <span class="leise">Die anderen ${auf.offen === 1 ? 'drei Steine sind schon ein fertiger Satz' : `${auf.offen} Sätze sind schon fertig`}.</span>` : ''}</p>
      <div class="hand">${steine(liste(auf.c))}</div><div class="palette">${palette}</div>
      ${geprueft ? loesung() : `<button type="button" class="haupt" data-tu="pruefen" ${wahlen.size ? '' : 'disabled'}>Prüfen</button>`}`;
  }
  app.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.groesse) { groesse = daten.groesseWarten = Number(b.dataset.groesse); sichere(); return neu(); }
    if (b.dataset.tu === 'neu') { neu(); return scrollTo({ top: 0 }); }
    if (b.dataset.tu === 'pruefen') { geprueft = true; zaehleMit('warten', wahlen.size === auf.w.length && auf.w.every(i => wahlen.has(i))); return male(); }
    if (b.dataset.stein && !geprueft) { const i = Number(b.dataset.stein); wahlen.has(i) ? wahlen.delete(i) : wahlen.add(i); male(); }
  });
  neu();
}
