import { alleSteine, liste, mische, zaehle, farbe, hanzi, istEhre } from './steine.js';
import { abwuerfe, bloecke, hilfreich, istFertig, wartet, chance } from './hand.js';
import { daten, kopf, mehrzahl, prozent, sichere, stein, steine, wahl, weit, zaehleMit } from './app.js';

const gross = t => t[0].toUpperCase() + t.slice(1);
const blockzeile = (c, offen = 0) => `<div class="bloecke">${bloecke(c, offen).map(b => `<span class="block ${b.art}">${steine(b.steine)}</span>`).join('')}</div>`;
export const helfer = l => `<span class="helfer">${l.map(x => `<span>${stein(x.stein)}<sub>${x.n}</sub></span>`).join('')}</span>`;

// ---------- Abwerfen ----------
// Eine zufällige Hand wird erst ein Stück weitergespielt, damit eine echte Entscheidung übrig bleibt.
export function neueHand(stufe) {
  for (let versuch = 0; ; versuch++) {
    let berg = alleSteine(false);
    if (stufe === 'schwer') { const weg = Math.floor(Math.random() * 3); berg = berg.filter(i => farbe(i) !== weg && (!istEhre(i) || Math.random() < .3)); }
    mische(berg);
    const c = zaehle(berg.splice(0, 17)), ziel = stufe === 'leicht' ? 1 : stufe === 'mittel' ? 2 : 1 + versuch % 2;
    let l = abwuerfe(c);
    for (let n = 0; n < 40 && l[0].schritte > ziel && berg.length; n++) { c[l[0].stein]--; c[berg.pop()]++; l = abwuerfe(c); }
    if (l[0].schritte !== ziel || istFertig(c)) continue;
    const gleich = l.filter(x => x.schritte === ziel);
    const abstand = l[0].summe - (gleich[2]?.summe ?? 0);
    if (versuch > 60 || (gleich.length >= 3 && (stufe === 'leicht' ? abstand >= 5 : abstand >= 2))) return { c, l };
  }
}

export function zeigeAbwurf(app) {
  let stufe = daten.stufeAbwurf || 'leicht', auf, gewaehlt, tipp, alle;
  const neu = () => { auf = neueHand(stufe); auf.neu = zufaelligerStein(auf.c); gewaehlt = null; tipp = alle = false; male(); };
  const zufaelligerStein = c => { const l = liste(c); return l[Math.floor(Math.random() * l.length)]; };
  function urteil() {
    const best = auf.l[0], x = auf.l.find(a => a.stein === gewaehlt), d = best.summe - x.summe;
    if (x.schritte > best.schritte) return ['schlecht', 'Damit bist du einen Schritt weiter weg.'];
    if (!d) return ['gut', 'Beste Wahl.'];
    if (d <= 2) return ['gut', `Fast gleich gut, nur ${mehrzahl(d, 'Stein', 'Steine')} weniger.`];
    return ['mittel', `Das kostet dich ${mehrzahl(d, 'hilfreichen Stein', 'hilfreiche Steine')}.`];
  }
  function zeile(x, k) {
    return `<li class="${x.stein === gewaehlt ? 'deine' : ''}"><div class="wahlstein">${stein(x.stein)}<span>${x.stein === gewaehlt ? 'Du' : k === 0 ? 'Beste' : ''}</span></div>
      <div><strong>${mehrzahl(x.summe, 'Stein hilft', 'Steine helfen')}</strong> · ${weit(x.schritte)}
      <div class="zahlen"><span>nächster Zug <b>${prozent(x.p1)}</b></span><span>in drei Zügen <b>${prozent(x.p3)}</b></span></div>${helfer(x.steine)}</div></li>`;
  }
  function male() {
    const rest = Int8Array.from(auf.c); rest[auf.neu]--;
    const u = gewaehlt === null ? null : urteil();
    let unten = '';
    if (u) {
      const zeigen = alle ? auf.l : [...new Set([auf.l[0], auf.l.find(a => a.stein === gewaehlt), ...auf.l.slice(1, 3)])].sort((a, b) => auf.l.indexOf(a) - auf.l.indexOf(b));
      unten = `<p class="urteil ${u[0]}" role="status">${u[1]}</p><button type="button" class="haupt" data-tu="neu">Nächste Hand</button>
        <ol class="vergleich">${zeigen.map(x => zeile(x, auf.l.indexOf(x))).join('')}</ol>${alle || zeigen.length === auf.l.length ? '' : '<button type="button" data-tu="alle">Alle Abwürfe zeigen</button>'}
        <p class="leise">Gerechnet wird nur das Tempo, also wie schnell du wartest. ${136 - 17} Steine sind für dich unsichtbar.</p>`;
    } else unten = tipp ? `<div class="kasten"><p>${gross(weit(auf.l[0].schritte, true))}. So zerfällt die Hand in Blöcke, du brauchst fünf Sätze und ein Paar:</p>${blockzeile(auf.c)}</div>` : '<button type="button" data-tu="tipp">Tipp</button>';
    app.innerHTML = `${kopf('Abwerfen')}${wahl('stufe', [['leicht', 'Leicht'], ['mittel', 'Mittel'], ['schwer', 'Schwer']], stufe)}
      <p class="frage">Welcher Stein muss weg?</p>
      <div class="hand">${liste(rest).map(i => stein(i, { knopf: true, klasse: i === gewaehlt ? 'gewaehlt' : '', attr: u ? 'disabled' : '' })).join('')}${stein(auf.neu, { knopf: true, klasse: 'neu' + (auf.neu === gewaehlt ? ' gewaehlt' : ''), attr: u ? 'disabled' : '' })}</div>${unten}`;
  }
  app.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.stufe) { stufe = daten.stufeAbwurf = b.dataset.stufe; sichere(); return neu(); }
    if (b.dataset.tu === 'neu') { neu(); return scrollTo({ top: 0 }); }
    if (b.dataset.tu === 'tipp') { tipp = true; return male(); }
    if (b.dataset.tu === 'alle') { alle = true; return male(); }
    if (b.dataset.stein && gewaehlt === null) { gewaehlt = Number(b.dataset.stein); zaehleMit('abwurf', urteil()[0] === 'gut'); male(); }
  });
  neu();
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
      <ol class="deutung">${auf.w.map(i => { const d = Int8Array.from(auf.c); d[i]++; return `<li>${stein(i, { klasse: 'klein' })}${blockzeile(d, auf.offen)}</li>`; }).join('')}</ol>`;
    app.innerHTML = `${kopf('Warten')}${wahl('groesse', [[4, '4 Steine'], [7, '7'], [10, '10'], [13, '13']], groesse)}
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
