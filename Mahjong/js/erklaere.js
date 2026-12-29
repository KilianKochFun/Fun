// Warum dieser Abwurf? Baut aus einer Lage die Begründung mit allen Zahlen. Jede Aussage wird aus der Lage berechnet.
import { hanzi, istEhre, zahl } from './steine.js';
import { abwuerfe, bloecke, chance } from './hand.js';
import { ausLage } from './spiel.js';
import { CHARAKTERE } from './gegner.js';
import { risiko } from './risiko.js';
import { kandidaten, mittel, vergleich } from './probe.js';
import { mehrzahl, prozent, stein, steine, weit, wert, fach } from './app.js';

const ganz = p => (p > 0 && p < .005 ? 'unter 1\u00a0%' : `${Math.round(100 * p)}\u00a0%`);   // Ergebnisse der Durchgänge sind nicht genauer
const punkte = x => `${x > 0 ? '+' : x < 0 ? '−' : ''}${Math.abs(Math.round(x))}`;
const z = (i, k = '') => `<span class="zeichen ${k}" lang="zh-Hant">${hanzi(i)}</span>`;

// Rechnet im Worker, meldet Zwischenstände. Gibt eine Funktion zum Abbrechen zurück.
export function rechne(lage, liste, regeln, melde) {
  const w = new Worker(new URL('./rechner.js', import.meta.url), { type: 'module' });
  w.onmessage = e => { melde(e.data); if (e.data.fertig) w.terminate(); };
  w.postMessage({ art: 'probe', lage, kandidaten: liste, regeln });
  return () => w.terminate();
}
export function holeLage(stufe) {
  return new Promise((ok, nein) => { const w = new Worker(new URL('./rechner.js', import.meta.url), { type: 'module' }); w.onmessage = e => { ok(e.data.lage); w.terminate(); }; w.onerror = nein; w.postMessage({ art: 'lage', stufe }); });
}

export function pruefe(lage) {
  const p = ausLage(lage), s = p.spieler[0], rest = p.ungesehen(0), sicht = p.sichtbar(0), l = abwuerfe(s.hand, s.offen.length, rest);
  for (const x of l) x.risiko = risiko(x.stein, p, 0, sicht);
  return { p, s, rest, sicht, l, unsichtbar: rest.reduce((a, b) => a + b, 0), von: i => l.find(x => x.stein === i) };
}
export { kandidaten };

// Bester Abwurf nach den Durchgängen. Liegt der schnellste praktisch gleichauf, gilt er.
export function bester(u, werte) {
  const l = werte?.filter(w => w.punkte.length >= 60); if (!l?.length) return null;
  const top = l.reduce((a, b) => (mittel(b.punkte) > mittel(a.punkte) ? b : a)), schnell = l.find(w => w.stein === u.l[0].stein);
  if (schnell && schnell !== top) { const v = vergleich(top.punkte, schnell.punkte); if (v.d < 2 * v.fehler || v.d < 2) return schnell; }
  return top;
}
export function urteil(u, werte, wahl, stand) {
  const b = bester(u, werte), w = werte?.find(x => x.stein === wahl); if (!b || !w || !stand.fertig) return null;
  if (b === w) return { art: 'gut', best: b.stein, text: 'Beste Wahl.' };
  const v = vergleich(b.punkte, w.punkte);
  if (v.d < 2 * v.fehler || v.d < 3) return { art: 'gut', best: b.stein, text: `Praktisch gleich gut wie ${z(b.stein)}.` };
  return { art: v.d < 12 ? 'mittel' : 'schlecht', best: b.stein, text: `${z(b.stein)} ist besser, im Schnitt um ${Math.round(v.d)} Punkte je Runde.` };
}

const aufzaehlung = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' und ' + l.at(-1);
function verloren(u, x) {   // hilfreiche Steine, die andere gleich schnelle Abwürfe behalten, dieser aber nicht
  const alle = new Map(); u.l.filter(a => a.schritte === x.schritte).forEach(a => a.steine.forEach(t => alle.set(t.stein, t.n)));
  x.steine.forEach(t => alle.delete(t.stein)); alle.delete(x.stein);
  return [...alle].sort((a, b) => b[1] - a[1]);
}
function rolle(u, x) {
  const i = x.stein, c = u.s.hand, n = u.rest[i];
  if (istEhre(i) && c[i] === 1) return `${z(i)} ist ein einzelner ${i < 31 ? 'Wind' : 'Drache'}. Er passt in keine Folge, und ${n ? `von ihm ${n === 1 ? 'ist nur noch einer' : `sind noch ${n}`} zu sehen` : 'es kommt keiner mehr'}.`.replace(' zu sehen', ' übrig');
  if (!istEhre(i) && c[i] === 1 && [-2, -1, 1, 2].every(d => zahl(i) + d < 1 || zahl(i) + d > 9 || !c[i + d])) return `${z(i)} steht allein, ohne Nachbarn.`;
  const v = verloren(u, x), s = v.reduce((a, b) => a + b[1], 0);
  if (!v.length) return `${z(i)} wird nicht gebraucht: Ohne ihn hilft dir jeder Stein, der dir sonst auch hilft.`;
  return `Ohne ${z(i)} verlierst du ${v.length > 4 ? mehrzahl(v.length, 'Sorte', 'Sorten') : aufzaehlung(v.map(a => z(a[0])))}, zusammen ${mehrzahl(s, 'Stein', 'Steine')}.`;
}
// Wie gut geht es weiter? Hilfreiche Steine nach dem nächsten passenden Zug, im Schnitt.
function danach(u, x) {
  if (x.schritte < 1 || !x.summe) return null;
  const h = Int8Array.from(u.s.hand); h[x.stein]--; let s = 0;
  for (const t of x.steine) { h[t.stein]++; u.rest[t.stein]--; s += t.n * abwuerfe(h, u.s.offen.length, u.rest)[0].summe; h[t.stein]--; u.rest[t.stein]++; }
  return s / x.summe;
}
const wer = (u, j) => `<span lang="zh-Hant">${CHARAKTERE[u.p.spieler[j].typ].name}</span>`;
function gefahrgrund(u, i, r) {
  if (r.frisch) return `Seit seinem letzten Abwurf lag schon ein ${z(i)} da, und er hat nicht gewonnen. Also wartet er nicht darauf (${fach('genda', '跟打')}).`;
  if (r.eigen) return `Er hat ${z(i)} selbst schon abgeworfen.`;
  const n = u.sicht[i];
  if (istEhre(i)) return n >= 3 ? `Du siehst schon ${n}, daraus wird kein Drilling mehr.` : n === 2 ? 'Einer liegt schon, nur ein Paar könnte noch darauf warten.' : `Noch keiner zu sehen (${fach('shengzhang', '生張')}).`;
  const nb = [i - 3, i + 3].filter(a => a >= 0 && Math.floor(a / 9) === Math.floor(i / 9) && u.p.spieler[r.platz].geworfen.includes(a));
  if (r.suji) return `${aufzaehlung(nb.map(a => z(a)))} liegt bei ihm, das nimmt ihm ${r.suji === 2 ? 'die beidseitigen Wartungen' : 'eine der beiden beidseitigen Wartungen'} (${fach('jin', '筋')}).`;
  return `Weder ${z(i)} noch ${aufzaehlung([i - 3, i + 3].filter(a => a >= 0 && Math.floor(a / 9) === Math.floor(i / 9)).map(a => z(a))) || 'ein Nachbar'} liegt bei ihm.`;
}

function warum(u, a, b, wa, wb) {   // a = Empfehlung, b = Vergleich
  const l = [];
  if (b.schritte > a.schritte) l.push(`Ohne ${z(b.stein)} bist du einen Schritt weiter weg (${b.schritte} statt ${a.schritte}).${b.summe > a.summe ? ` Dafür helfen dann zwar ${b.summe} statt ${a.summe} Steine, du brauchst aber auch einen passenden mehr.` : ''}`);
  else if (b.schritte < a.schritte) l.push(`Ohne ${z(b.stein)} wärst du schneller, aber das ist hier zu gefährlich.`);
  else if (Math.abs(a.summe - b.summe) <= Math.max(1, .06 * b.summe)) {
    l.push(a.summe === b.summe ? `Beide lassen dir gleich viele Steine offen: ${a.summe}.` : `Beide sind fast gleich schnell: ${a.summe} und ${b.summe} hilfreiche Steine.`);
    const x = danach(u, a), y = danach(u, b);
    if (x && y && x - y >= 1.5) l.push(`Ohne ${z(a.stein)} geht es danach aber besser weiter: Nach dem nächsten passenden Zug helfen im Schnitt ${Math.round(x)} Steine statt ${Math.round(y)}.`);
  } else if (a.summe > b.summe) l.push(`Ohne ${z(a.stein)} helfen dir ${a.summe} Steine, ohne ${z(b.stein)} nur ${b.summe}.`);
  else l.push(`Schneller wäre ${z(b.stein)}: ${b.summe} statt ${a.summe} hilfreiche Steine.`);
  if (a.schritte <= b.schritte && a.summe >= b.summe) l.push(rolle(u, a));
  const d = b.risiko.gesamt - a.risiko.gesamt, r = (d > 0 ? b : a), g = r.risiko.je[0];
  if (d <= -.006 && (a.schritte < b.schritte || a.summe > b.summe)) l.push(`${z(a.stein)} ist zwar gefährlicher (${prozent(a.risiko.gesamt)} statt ${prozent(b.risiko.gesamt)}), das Tempo wiegt hier aber mehr.`);
  else if (Math.abs(d) >= .006) l.push(`${z(r.stein)} ist gefährlicher (${prozent(r.risiko.gesamt)} statt ${prozent((d > 0 ? a : b).risiko.gesamt)}), vor allem wegen ${wer(u, g.platz)}.`);
  else if (Math.max(a.risiko.gesamt, b.risiko.gesamt) < .01) l.push('Gefährlich ist hier beides kaum.');
  if (wa && wb) { const q = (w, f) => ganz(w[f] / w.punkte.length); l.push(`Zu Ende gespielt gewinnst du mit ${z(a.stein)} ${q(wa, 'sieg')} der Runden und zahlst in ${q(wa, 'zahlt')}, mit ${z(b.stein)} ${q(wb, 'sieg')} und ${q(wb, 'zahlt')}.`);
    const v = vergleich(wa.punkte, wb.punkte); if (v.d < 2 * v.fehler || v.d < 3) l.push('Unterm Strich ist das praktisch gleich gut.');
    const g = w => (w.sieg >= 30 ? w.gewinn / w.sieg : 0); if (g(wa) && g(wb) && g(wa) - g(wb) >= 25) l.push(`Dafür sind deine Gewinne größer: im Schnitt ${Math.round(g(wa))} statt ${Math.round(g(wb))} Punkte.`); }
  return l.join(' ');
}

const block = (id, frage, kurz, inhalt, offen) => `<details class="schritt" data-id="${id}"${offen.has(id) ? ' open' : ''}><summary><b>${frage}</b><span>${kurz}</span></summary><div>${inhalt}</div></details>`;

function rechnung(u, x) {
  const hand = Int8Array.from(u.s.hand); hand[x.stein]--;
  const danach = t => { const h = Int8Array.from(hand); h[t]++; if (x.schritte === 0) return 'gewonnen'; const y = abwuerfe(h, u.s.offen.length, Int8Array.from(u.rest, (n, i) => n - (i === t ? 1 : 0)))[0]; return y.schritte === 0 ? `du wartest auf ${aufzaehlung(y.steine.map(s => z(s.stein)))} (${y.summe})` : `${weit(y.schritte)}, ${y.summe} helfen`; };
  const n = u.unsichtbar, k = x.summe, eigen = i => u.s.hand[i];
  const t0 = x.steine[0], tabelle = `<table class="rechnung"><thead><tr><th>Kommt</th><th>4 − Hand − Tisch</th><th>Danach</th></tr></thead><tbody>${x.steine.map(t => `<tr><td>${stein(t.stein, { klasse: 'klein' })}</td><td>4 − ${eigen(t.stein)} − ${u.sicht[t.stein] - eigen(t.stein)} = <b>${t.n}</b></td><td>${danach(t.stein)}</td></tr>`).join('')}</tbody></table>`;
  return `<h3>Ohne ${stein(x.stein, { klasse: 'klein' })} ${weit(x.schritte)}, ${mehrzahl(k, 'hilfreicher Stein', 'hilfreiche Steine')}</h3>
    ${x.steine.length <= 8 ? tabelle : `<p class="helferreihe">${x.steine.map(t => `<span>${stein(t.stein, { klasse: 'klein' })}<sub>${t.n}</sub></span>`).join('')}</p><p>Je Sorte 4 − deine Hand − Tisch, bei ${z(t0.stein)} also 4 − ${eigen(t0.stein)} − ${u.sicht[t0.stein] - eigen(t0.stein)} = ${t0.n}.</p>`}
    <p>${k} von ${n} unsichtbaren Steinen: <b>${prozent(k / n)}</b> im nächsten Zug. In drei Zügen 1 − ${n - k}/${n} · ${n - k - 1}/${n - 1} · ${n - k - 2}/${n - 2} = <b>${prozent(chance(k, n, 3))}</b>.</p>`;
}

// wahl: der eigene Abwurf (oder null im Spiel). offen: welche Abschnitte aufgeklappt sind.
export function erklaerung(u, wahl, werte, stand, offen) {
  const b = bester(u, werte), hatWahl = wahl !== null && wahl !== undefined;
  const a = u.von(b ? b.stein : u.l[0].stein);
  const zweiter = werte && b ? [...werte].filter(w => w !== b).sort((x, y) => mittel(y.punkte) - mittel(x.punkte))[0]?.stein : u.l[1]?.stein;
  const v = u.von(hatWahl && wahl !== a.stein ? wahl : zweiter ?? u.l[0].stein), w = i => werte?.find(x => x.stein === i && x.punkte.length >= 60);
  const bl = bloecke(u.s.hand, u.s.offen.length), zaehl = f => bl.filter(x => x.art === f).length, saetze = zaehl('satz') + u.s.offen.length, summe = saetze + zaehl('halb') + zaehl('paar');
  const urteilText = summe > 6 ? `Du hast ${summe}, also ${summe === 7 ? 'einen' : summe - 6} zu viel. Löse den schwächsten auf.` : summe === 6 ? 'Die hast du. Meist gehen jetzt zuerst die Einzelsteine.' : `Du hast erst ${summe}. Behalte Einzelsteine, die leicht Nachbarn finden.`;
  const droht = [1, 2, 3].map(j => ({ j, s: u.p.spieler[j], w: u.l[0].risiko.je.find(x => x.platz === j).wartet })).sort((x, y) => y.w - x.w);
  const paar = [a, v].filter((x, k, l) => l.indexOf(x) === k);
  const tabelle = werte?.length && werte[0].punkte.length >= 60 ? `<table class="probe"><thead><tr><th></th><th>gewinnt</th><th>zahlt</th><th>Punkte</th></tr></thead><tbody>${[...werte].sort((x, y) => mittel(y.punkte) - mittel(x.punkte)).map(x => { const n = x.punkte.length; return `<tr class="${x.stein === wahl ? 'deine' : ''}"><td>${stein(x.stein, { klasse: 'klein' })}${x.stein === wahl ? ' <small>du</small>' : ''}</td><td>${ganz(x.sieg / n)}</td><td>${ganz(x.zahlt / n)}</td><td><b>${punkte(mittel(x.punkte))}</b></td></tr>`; }).join('')}</tbody></table>
    <p>Und wer nimmt deinen Abwurf? ${paar.map(x => { const y = w(x.stein); if (!y) return ''; const n = y.punkte.length; return `${z(x.stein)}: 吃 ${ganz(y.folge / n)}, 碰 ${ganz((y.drilling + y.kong) / n)}, 胡 ${ganz(y.sofort / n)}.`; }).join(' ')}</p>
    <p class="leise">Die unsichtbaren Steine werden jedes Mal neu verteilt, passend zu Auslagen und Abwürfen. Für dich spielt danach das Profi-Programm weiter. Menschen spielen anders, ein Unterschied unter 3 Punkten sagt nichts.</p>` : '<p>Wird gerade gerechnet …</p>';
  return `<p class="warum">${warum(u, a, v, w(a.stein), w(v.stein))}</p>
    <div class="schritte">
    ${block('weit', '1. Wie weit bin ich?', weit(u.l[0].schritte), `<div class="bloecke">${bl.map(x => `<span class="block ${x.art}">${steine(x.steine)}</span>`).join('')}</div><p>${u.s.offen.length ? `${mehrzahl(u.s.offen.length, 'Satz liegt', 'Sätze liegen')} schon offen. ` : ''}Grün ist ein fertiger Satz, violett das Paar, grau etwas Angefangenes. Am Ende brauchst du sechs ${fach('block', 'Blöcke')}: fünf Sätze und ein Paar. ${urteilText}</p>`, offen)}
    ${block('tempo', '2. Was hält am meisten offen?', paar.map(x => `${z(x.stein)} ${wert(x, u.l[0])}`).join(' · '), paar.map(x => rechnung(u, x)).join(''), offen)}
    ${block('droht', '3. Wer wartet schon?', droht.map(d => `${wer(u, d.j)} ${prozent(d.w)}`).join(' · '), droht.map(d => { const n = d.s.offen.filter(o => o.art !== 'ankong').length; return `<p>${wer(u, d.j)}: ${n ? mehrzahl(n, 'Satz', 'Sätze') : 'nichts'} offen, ${mehrzahl(d.s.geworfen.length, 'Abwurf', 'Abwürfe')}. In solchen Lagen wartet einer in <b>${prozent(d.w)}</b> der Fälle.</p><p class="helferreihe">${d.s.geworfen.length ? `Seine Abwürfe: ${steine(d.s.geworfen, { klasse: 'klein' })}` : ''}</p>`; }).join('') + '<p class="leise">Ausgezählt in 44.867 Runden der Computergegner. Die ganze Tabelle steht unter <a href="#/denken">Denken</a>.</p>', offen)}
    ${block('gefahr', '4. Wie gefährlich ist der Stein?', paar.map(x => `${z(x.stein)} ${prozent(x.risiko.gesamt)}`).join(' · '), paar.map(x => `<h3>${stein(x.stein, { klasse: 'klein' })} zusammen ${prozent(x.risiko.gesamt)}</h3>${x.risiko.je.map(r => `<p>${wer(u, r.platz)}: ${prozent(r.wartet)} wartet × ${r.quote ? prozent(r.quote) : '0 %'} trifft = <b>${r.risiko ? prozent(r.risiko) : '0 %'}</b>. ${gefahrgrund(u, x.stein, r)}</p>`).join('')}`).join(''), offen)}
    ${block('probe', `5. Unterm Strich`, werte?.[0]?.punkte.length >= 60 ? `${stand.n}-mal zu Ende gespielt${stand.fertig ? '' : ' …'}` : 'rechnet …', tabelle, offen)}</div>`;
}
