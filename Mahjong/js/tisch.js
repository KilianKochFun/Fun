import { WINDE, hanzi, liste, zaehle } from './steine.js';
import { abwuerfe, bloecke, chance, hilfreich, schritte } from './hand.js';
import { Partie, lage as alsLage, steineVon } from './spiel.js';
import { brett } from './brett.js';
import { erklaerung, kandidaten, pruefe, rechne } from './erklaere.js';
import { risiko } from './risiko.js';
import { CHARAKTERE, entscheide } from './gegner.js';
import { daten, fach, kopf, mehrzahl, prozent, regeln, sichere, stein, steine, tischwahl, wahl, weit, wert, wertmarke, zaehleMit } from './app.js';
import { helfer } from './trainer.js';
import { abwurfgrund, rufgrund, rufrat, VON } from './aufgaben.js';
import { packe } from './partien.js';
import { aendere } from './speicher.js';

const PAUSE = { ruhig: 1300, mittel: 650, schnell: 220 };
const RUF = { folge: '吃', drilling: '碰', kong: '槓', ankong: '暗槓', hu: '胡' };
class Weg extends Error {}   // Seite verlassen: laufende Partie still beenden

export function zeigeTisch(app) { daten.stand ? spiele(app) : waehle(app); }

// ---------- Gegner wählen ----------
function waehle(app) {
  let l = [...daten.gegner];
  const male = () => {
    app.innerHTML = `${kopf('Spielen')}<p class="frage">Wer spielt mit? <span class="leise">Drei auswählen.</span></p>
    <ul class="leute">${Object.entries(CHARAKTERE).map(([id, c]) => `<li><button type="button" data-wer="${id}" aria-pressed="${l.includes(id)}"><span class="kopfbild" data-typ="${id}" lang="zh-Hant">${c.name[1]}</span><span><b lang="zh-Hant">${c.name}</b> <small lang="zh-Hant">${c.zhuyin}</small><br>${c.kurz}. <span class="leise">${c.text}</span></span></button></li>`).join('')}</ul>
    <button type="button" class="haupt" data-tu="los" ${l.length === 3 ? '' : 'disabled'}>Los</button>`;
  };
  app.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.wer) { const id = b.dataset.wer; l = l.includes(id) ? l.filter(x => x !== id) : [...l, id].slice(-3); male(); }
    if (b.dataset.tu === 'los') { daten.gegner = l; daten.stand = { punkte: [0, 0, 0, 0], geber: Math.floor(Math.random() * 4), serie: 0, runde: 0, nummer: 0 }; sichere(); spiele(app); }
  };
  male();
}

// Letzte Lektion im Einstieg: eine Runde gegen drei Anfänger, jeder Zug mit Rat. Der gespeicherte Spielstand bleibt unberührt.
export function zeigeGefuehrt(app, fertig) { spiele(app, fertig); }

// ---------- Partie ----------
async function spiele(app, lehre = null) {
  const { punkte, ...stand } = lehre ? { punkte: [0, 0, 0, 0], geber: 0, serie: 0, runde: 0, nummer: 0 } : daten.stand;
  const hilfen = lehre ? { zaehler: false, gefahr: false, tempo: 'ruhig', tisch: 'ordentlich' } : daten;
  const leute = [null, ...(lehre ? ['xin', 'xin', 'xin'] : daten.gegner)].map((typ, k) => ({ typ, name: !typ ? 'Du' : lehre ? VON[k] : CHARAKTERE[typ].name, punkte: punkte[k] }));
  let anfrage = null, antworte = null, gewaehlt = null, meldung = '', fehler = [], ergebnis = null, blase = null, hilfe = null, aufnahme = null;
  const offen = new Set();

  const partie = new Partie({
    spieler: leute, regeln: regeln(), stand,
    frage: async (p, a) => { const x = p ? entscheide(p, a, partie) : await new Promise(ok => { anfrage = a; antworte = ok; gewaehlt = null; blase = null; male(); }); aufnahme.antworten.push(packe(x)); return x; },
    zeige: async e => {
      if (!app.isConnected) throw new Weg();
      if (e.art === 'start') aufnahme.mauer = partie.mauer.slice();
      const wer = e.platz !== undefined ? spieler[e.platz].name : '';
      blase = null;
      if (e.art === 'abwurf') meldung = lehre && e.platz ? `${wer} wirft ${hanzi(e.stein)} ab.` : '';
      if (e.art === 'ruf') { blase = { platz: e.platz, text: RUF[e.ruf] }; if (e.platz) meldung = `${wer}: ${RUF[e.ruf]} ${hanzi(e.stein)}`; }
      if (e.art === 'ueberstimmt' && e.platz === 0) meldung = `${spieler[e.durch].name} war mit ${RUF[e.mit]} vor dir dran.`;
      if (e.art === 'blume' && partie.spieler.some(s => s.geworfen.length)) meldung = `${e.platz ? wer : 'Du'}: Blume ${hanzi(e.stein)}`;
      if (e.art === 'ende' || (e.art === 'zieht' && e.platz) || (e.art === 'blume' && !meldung)) return;
      male();
      const t = PAUSE[hilfen.tempo];
      const warte = e.art === 'ruf' ? (e.platz ? t * 1.6 : t * .5) : e.art === 'abwurf' ? (e.platz ? t : t * .4) : e.art === 'ueberstimmt' && !e.platz ? t * 2 : 0;
      if (warte) await new Promise(ok => setTimeout(ok, warte));
    },
  });

  const spieler = partie.spieler;

  const gib = a => { const f = antworte; if (!f) return; aufnahme.zuege++; anfrage = antworte = null; gewaehlt = null; hilfe?.stopp(); hilfe = null; f(a); };
  const analyse = () => abwuerfe(spieler[0].hand, spieler[0].offen.length, partie.ungesehen(0));
  const unsichtbar = () => partie.ungesehen(0).reduce((a, b) => a + b, 0);

  // ---------- Darstellung ----------
  const satz = o => {
    const l = o.art === 'ankong' ? null : steineVon(o);
    return `<span class="satz">${l ? steine(l) : `<span class="stein zu"></span>${steine([o.stein, o.stein])}<span class="stein zu"></span>`}</span>`;
  };
  const punktfarbe = g => (g < .005 ? 'gruen' : g < .02 ? 'gelb' : 'rot');

  function handreihe(l, gef) {
    const s = spieler[0], amZug = anfrage?.art === 'zug', c = Int8Array.from(s.hand), neu = s.gezogen;
    if (neu !== null) c[neu]--;
    const eins = (i, klasse = '') => {
      const x = l?.find(a => a.stein === i);
      const marke = (hilfen.zaehler && x ? wertmarke(x, l[0]) : '') + (hilfen.gefahr && gef ? `<i class="punkt ${punktfarbe(gef.get(i))}"></i>` : '');
      return `<span class="platz ${klasse}">${stein(i, { knopf: true, klasse: gewaehlt === i ? 'gewaehlt' : lehre && amZug && !anfrage.kannHu && l[0].stein === i ? 'rat' : '', attr: amZug ? '' : 'disabled' })}${marke}</span>`;
    };
    return `<div class="hand ${amZug ? 'aktiv' : ''}">${liste(c).map(i => eins(i)).join('')}${neu !== null ? eins(neu, 'neu') : ''}</div>`;
  }

  // Alle Steine, die weiterhelfen würden, liegen schon offen: Darum steht dort eine 0
  const tot = h => `Weiter bringen würde dich nur ${h.steine.map(t => hanzi(t.stein)).join(', ') || 'ein Stein, den du schon viermal hast'}, davon ist aber keiner mehr da. Du musst umbauen.`;
  const totOhne = i => { const c = Int8Array.from(spieler[0].hand); c[i]--; return tot(hilfreich(c, spieler[0].offen.length, partie.ungesehen(0))); };

  function info(l, gef) {
    if (lehre) return rat(l);
    const s = spieler[0], offen = s.offen.length;
    if (anfrage?.art === 'zug') {
      if (gewaehlt === null) return daten.zaehler ? `<p>${weit(l[0].schritte, true)}. Unter jedem Stein steht, was nach dem Abwurf gilt: oben die ${fach('schritte', 'Schritte')} bis zum Warten, darunter wie viele ${fach('hilfreich', 'hilfreiche Steine')} es noch gibt. Weniger Schritte gehen vor, die sind farbig. Die untere Zahl vergleichst du nur bei gleich vielen Schritten.</p>` : '<p>Du bist dran. Stein antippen.</p>';
      const x = l.find(a => a.stein === gewaehlt), schlechter = x.schritte > l[0].schritte;
      return `<p>${daten.zaehler ? `Ohne ${hanzi(gewaehlt)}: ${weit(x.schritte, true)}${schlechter ? ', <em>ein Schritt zurück</em>' : ''}. ${x.summe ? `${mehrzahl(x.summe, 'Stein hilft', 'Steine helfen')}, ${prozent(x.p1)} im nächsten Zug, ${prozent(x.p3)} in drei.` : totOhne(gewaehlt)}` : `Ohne ${hanzi(gewaehlt)}?`}${daten.gefahr ? ` Gefahr etwa ${prozent(gef.get(gewaehlt))}.` : ''}</p>${daten.zaehler ? helfer(x.steine) : ''}`;
    }
    if (!daten.zaehler) return '';
    const h = hilfreich(s.hand, offen, partie.ungesehen(0)), n = schritte(s.hand, offen);
    if (n < 0) return `<p>${weit(n)}</p>`;
    if (!h.summe) return `<p>${tot(h)}</p>`;
    return `<p>${weit(n, true)}. ${mehrzahl(h.summe, 'Stein hilft', 'Steine helfen')}, ${prozent(chance(h.summe, unsichtbar()))} je Zug.</p>${helfer(h.steine)}`;
  }

  // Ein bis zwei Sätze zu dem, was gerade ansteht
  function rat(l) {
    const s = spieler[0], offen = s.offen.length;
    if (anfrage?.art === 'zug') {
      if (anfrage.kannHu) return `<p><b>Fertig!</b> Mit ${hanzi(s.gezogen)} hast du fünf Sätze und ein Paar. Drück auf 胡.</p>`;
      const x = l[0], erster = !s.geworfen.length, danach = x.schritte ? `Danach ${x.schritte === 1 ? 'fehlt dir noch ein Schritt' : `fehlen dir noch ${x.schritte} Schritte`}, bis du ${fach('warten', 'wartest')}.` : x.summe ? `Danach ${fach('warten', 'wartest')} du auf ${x.steine.map(t => hanzi(t.stein)).join(', ')}.` : totOhne(x.stein);
      return `${erster && s.blumen.length ? `<p>Deine ${s.blumen.length === 1 ? `${fach('blume', 'Blume')} liegt` : `${fach('blume', 'Blumen')} liegen`} schon beiseite, dafür hast du Ersatz bekommen.</p>` : ''}
        <p>${s.gezogen !== null ? `Du hast ${hanzi(s.gezogen)} gezogen. ` : 'Du hast gerufen, jetzt musst du etwas abwerfen. '}Ich würde <b>${hanzi(x.stein)}</b> abwerfen.</p><p>${abwurfgrund(s.hand, offen, x.stein)} ${danach}</p>${x.schritte < 3 ? helfer(x.steine) : ''}
        ${anfrage.kongs.length ? `<p class="leise">Mit ${fach('gang', '槓')} legst du vier gleiche als einen Satz hin und ziehst nach. Das kannst du hier auch lassen.</p>` : ''}`;
    }
    if (anfrage) {
      const c = Int8Array.from(s.hand), t = rufrat(c, offen, anfrage.stein, anfrage.von, partie.ungesehen(0)), was = { hu: '胡', drilling: '碰', folge: '吃' }[t.tu];
      return `<p>${was ? `Ich würde <b>${was}</b> rufen.` : 'Ich würde <b>nicht rufen</b>.'} ${rufgrund(c, anfrage.stein, anfrage.von, t)}</p>`;
    }
    if (!s.geworfen.length) return '<p>Die anderen sind dran.</p>';
    const h = hilfreich(s.hand, offen, partie.ungesehen(0));
    if (!h.summe) return `<p>${tot(h)}</p>`;
    return h.schritte === 0 ? `<p><b>Du ${fach('warten', 'wartest')}</b> auf ${h.steine.filter(t => t.n).map(t => hanzi(t.stein)).join(', ')}. Kommt so einer, hast du gewonnen.</p>${helfer(h.steine)}` : `<p>Noch ${mehrzahl(h.schritte, 'Schritt', 'Schritte')}, bis du ${fach('warten', 'wartest')}.${h.schritte < 3 ? ` Diese Steine bringen dich näher:</p>${helfer(h.steine)}` : '</p>'}`;
  }

  function knoepfe() {
    const a = anfrage; if (!a) return '';
    const s = spieler[0], k = (tu, text, extra = '', klasse = '') => `<button type="button" class="${klasse}" data-tu="${tu}" ${extra}>${text}</button>`;
    // Was bringt der Ruf? Beste Lage nach Ruf und Abwurf.
    const bringt = (weg, wort) => {
      if (lehre) return `<small>${wort}</small>`;
      if (!hilfen.zaehler) return '';
      const h = Int8Array.from(s.hand); weg.forEach(i => h[i]--);
      const x = abwuerfe(h, s.offen.length + 1, partie.ungesehen(0))[0];
      return `<small>${weit(x.schritte)}, ${x.summe} helfen</small>`;
    };
    if (a.art === 'zug') return [a.kannHu ? k('hu', '胡 <small>gewonnen</small>', '', 'haupt') : '', ...a.kongs.map((x, i) => k('eigenkong', `槓 ${hanzi(x.stein)}`, `data-i="${i}"`)), gewaehlt !== null ? k('abwurf', `${hanzi(gewaehlt)} abwerfen`, '', a.kannHu ? '' : 'haupt') : '', hilfe || lehre ? '' : k('erklaere', 'Erklären')].join('');
    return [a.hu ? k('hu', '胡 <small>gewonnen</small>', '', 'haupt') : '',
      a.kong ? k('ruf', '槓', 'data-ruf="kong"') : '', a.drilling ? k('ruf', `碰 ${bringt([a.stein, a.stein], 'Drilling')}`, 'data-ruf="drilling"') : '',
      ...a.folgen.map((f, i) => k('folge', `<span class="mini">吃 ${steine([...f, a.stein].sort((x, y) => x - y))}</span>${bringt(f, 'Folge')}`, `data-i="${i}"`)), k('weiter', a.hu ? 'Auslassen' : 'Nicht rufen')].join('');
  }

  function male() {
    if (!app.isConnected) return;
    const amZug = anfrage?.art === 'zug', l = amZug ? analyse() : null;
    const gef = amZug && hilfen.gefahr ? new Map(l.map(x => [x.stein, risiko(x.stein, partie, 0).gesamt])) : null;
    const rufstein = anfrage?.art === 'ruf' ? `<div class="angebot"><span>${spieler[anfrage.von].name} ${anfrage.raub ? 'macht einen Vierling' : 'wirft ab'}</span>${stein(anfrage.stein)}</div>` : '';
    app.innerHTML = `${lehre ? kopf('Deine erste Runde', '', '#/einstieg') : kopf(`<span lang="zh-Hant">${WINDE[partie.runde]}風</span> <small>Runde ${partie.nummer}</small>`, daten.tisch === 'wild' ? `<span class="rest">noch ${Math.max(0, partie.rest() - 16)}</span>` : '')}
      ${brett(partie, { dran: anfrage ? 0 : partie.dran, blase, warnung: hilfen.gefahr, tisch: hilfen.tisch })}
      <p class="meldung" role="status">${meldung}</p>
      ${handreihe(l, gef)}${rufstein}<div class="aktionen">${knoepfe()}</div><div class="info">${hilfe ? erklaerung(hilfe.u, gewaehlt, hilfe.werte, hilfe.stand, offen) : info(l, gef)}</div>
      ${lehre ? '' : `<div class="hilfen"><button type="button" data-hilfe="zaehler" aria-pressed="${daten.zaehler}">Chancen</button><button type="button" data-hilfe="gefahr" aria-pressed="${daten.gefahr}">Gefahr</button><button type="button" data-hilfe="ziffern" aria-pressed="${daten.ziffern}">Ziffern</button>${tischwahl()}${wahl('tempo', [['ruhig', 'Ruhig'], ['mittel', 'Mittel'], ['schnell', 'Schnell']], daten.tempo)}</div>`}`;
  }

  // Jeden eigenen Abwurf mit dem schnellsten vergleichen, für die Nachlese.
  function merke(i) {
    const l = analyse(), x = l.find(a => a.stein === i), best = l[0];
    const schritt = x.schritte - best.schritte, verlust = schritt ? 100 * schritt + best.summe : best.summe - x.summe;
    if (schritt || verlust >= 4) fehler.push({ hand: liste(spieler[0].hand), x, best, schritt, verlust, lage: alsLage(partie), sicherer: risiko(best.stein, partie, 0).gesamt - risiko(i, partie, 0).gesamt > .008 });
  }

  function lehrende() {
    const ort = p => VON[p].toLowerCase();
    const e = ergebnis, g = e.art === 'sieg' ? spieler[e.sieger] : null, c = g && Int8Array.from(g.hand);
    const text = !g ? `Die ${fach('mauer', 'Mauer')} ist leer, niemand hat gewonnen. Das kommt etwa in jeder dritten Runde vor.`
      : e.blumensieg ? 'Das war ein Sieg durch Blumen, das kommt fast nie vor.'
      : e.sieger === 0 ? (e.zahler === null ? 'Du hast den letzten Stein selbst gezogen. Dann zahlen alle drei anderen.' : `Der Spieler ${ort(e.zahler)} hat deinen letzten Stein abgeworfen und zahlt.`)
      : e.zahler === 0 ? `Dein Abwurf ${hanzi(e.stein)} war genau der Stein, auf den der Spieler ${ort(e.sieger)} gewartet hat. Das heißt ${fach('fangqiang', '放槍')}, und du zahlst allein. Wie man das vermeidet, übst du später unter Abwerfen.`
      : e.zahler === null ? 'Der letzte Stein war selbst gezogen, alle anderen zahlen.' : `Der letzte Stein kam vom Spieler ${ort(e.zahler)}. Du zahlst nichts.`;
    app.innerHTML = `${kopf(g ? (e.sieger ? `${g.name} gewinnt` : 'Du gewinnst!') : 'Kein Sieger', '', '#/einstieg')}<p>${text}</p>
      ${g && !e.blumensieg ? `<div class="bloecke">${g.offen.map(satz).join('')}${bloecke(c, g.offen.length).map(b => `<span class="block ${b.art}">${steine(b.steine)}</span>`).join('')}</div><p>Fünf Sätze und ein Paar. Wie viel das wert ist, sagen die ${fach('tai', '台')}, die stehen unter Regeln.</p>` : ''}
      <p>Damit kennst du den ganzen Ablauf. Übe am besten noch ein, zwei geführte Runden und spiel dann ohne Hilfe. Dort kannst du Chancen und Gefahr einblenden.</p>
      <div class="aktionen"><button type="button" class="haupt" data-tu="naechste">Noch eine geführte Runde</button><a class="knopf" href="#/spiel">Richtig spielen</a><a class="knopf" href="#/einstieg">Zu den Lektionen</a></div>`;
    scrollTo(0, 0);
  }

  function endseite() {
    if (lehre) return lehrende();
    const e = ergebnis, s = e.art === 'sieg' ? spieler[e.sieger] : null;
    const l = fehler.sort((a, b) => b.verlust - a.verlust).slice(0, 3);
    const wie = !s ? '' : e.zahler === null ? 'selbst gezogen' : e.blumensieg ? `${spieler[e.zahler].name} zahlt` : e.zahler ? `Abwurf von ${spieler[e.zahler].name}` : 'dein Abwurf';
    const c = s && Int8Array.from(s.hand); if (s && e.stein !== null) c[e.stein]--;
    app.innerHTML = `${kopf(s ? (e.sieger ? `${s.name} gewinnt` : 'Du gewinnst') : 'Unentschieden')}
      ${s ? `<p>${wie}</p><div class="siegerhand">${s.offen.map(satz).join('')}<span class="satz">${steine(liste(c))}</span>${e.stein !== null ? `<span class="satz">${stein(e.stein, { klasse: 'richtig' })}</span>` : ''}</div>
        <table class="tai"><tbody>${e.posten.map(p => `<tr><td><span class="wort" lang="zh-Hant">${p.zeichen}<small>${p.zhuyin}</small></span></td><td>${p.id ? fach('tai-' + p.id, p.name) : p.name}${p.mal > 1 ? ` × ${p.mal}` : ''}</td><td>${p.tai}</td></tr>`).join('') || '<tr><td colspan="2">Keine Extras</td><td>0</td></tr>'}
        ${e.geberTai && (e.sieger === e.geber || e.zahler === null || e.zahler === e.geber) ? `<tr><td><span class="wort" lang="zh-Hant">莊家<small>ㄓㄨㄤ ㄐㄧㄚ</small></span></td><td>Geber${e.serie ? `, ${e.serie}. Mal in Folge` : ''}${e.zahler === null && e.sieger !== e.geber ? ` (nur für ${spieler[e.geber].name})` : ''}</td><td>+${e.geberTai}</td></tr>` : ''}</tbody></table>`
        : `<p>Die Mauer ist leer. ${e.wartend.map((w, p) => (w ? spieler[p].name : '')).filter(Boolean).join(', ') || 'Niemand'} ${e.wartend.filter(Boolean).length > 1 ? 'haben' : 'hat'} gewartet.</p>`}
      <ul class="konto">${spieler.map((x, p) => `<li><span lang="zh-Hant">${x.name}</span><b class="${e.zahlungen[p] < 0 ? 'minus' : e.zahlungen[p] ? 'plus' : ''}">${e.zahlungen[p] > 0 ? '+' : ''}${e.zahlungen[p]}</b><small>${x.punkte}</small></li>`).join('')}</ul>
      <div class="aktionen"><button type="button" class="haupt" data-tu="naechste">Nächste Runde</button><a class="knopf" href="#/partien/${aufnahme.id}">Züge auswerten</a><button type="button" data-tu="aufhoeren">Andere Gegner</button></div>
      ${l.length ? `<section><h2>Deine teuersten Abwürfe</h2><p class="leise">Hinter jedem Stein links die ${fach('schritte', 'Schritte')} bis zum Warten, rechts die ${fach('hilfreich', 'hilfreichen Steine')}.</p><ol class="fehler">${l.map(f => `<li><div class="reihe">${f.hand.map(i => stein(i, { klasse: i === f.x.stein ? 'falsch' : i === f.best.stein ? 'richtig' : '' })).join('')}</div>
        <p>${hanzi(f.x.stein)} ${wert(f.x, f.best)} statt ${hanzi(f.best.stein)} ${wert(f.best, f.best)}: ${f.schritt ? 'ein Schritt zurück' : `${f.x.summe} statt ${f.best.summe} hilfreiche Steine`}.${f.sicherer ? ' Dafür war es sicherer.' : ''}</p><button type="button" data-ansehen="${fehler.indexOf(f)}">Am Tisch ansehen</button></li>`).join('')}</ol></section>` : ''}`;
    scrollTo(0, 0);
  }

  app.onclick = e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    const d = b.dataset;
    if (d.hilfe) { daten[d.hilfe] = !daten[d.hilfe]; sichere(); return male(); }
    if (d.tisch) { daten.tisch = d.tisch; sichere(); return male(); }
    if (d.ansehen) { const f = fehler[d.ansehen]; daten.ansehen = { lage: f.lage, wahl: f.x.stein }; location.hash = '#/abwurf'; return; }
    if (d.tempo) { daten.tempo = d.tempo; sichere(); return male(); }
    if (d.tu === 'aufhoeren') { daten.stand = null; sichere(); return waehle(app); }
    if (d.tu === 'naechste') return runde();
    if (!anfrage) return;
    const wirf = i => { merke(i); gib({ art: 'abwurf', stein: i }); };
    if (d.stein) { const i = Number(d.stein); if (gewaehlt === i) return wirf(i); gewaehlt = i; return male(); }
    if (d.tu === 'abwurf') return wirf(gewaehlt);
    if (d.tu === 'erklaere') {
      const l = alsLage(partie), h = hilfe = { u: pruefe(l), werte: [], stand: { n: 0 }, stopp: () => {} };
      h.stopp = rechne(l, [...new Set([...kandidaten(l), ...(gewaehlt === null ? [] : [gewaehlt])])], regeln(), x => { if (hilfe !== h || !app.isConnected) return h.stopp(); h.werte = x.werte; h.stand = { n: x.n, fertig: x.fertig }; if (x.fertig || x.n === 400) male(); });
      return male();
    }
    if (d.tu === 'hu') return gib({ art: 'hu' });
    if (d.tu === 'weiter') { if (anfrage.hu) meldung = '過水: Bis zu deinem nächsten Abwurf gewinnst du nur mit einem selbst gezogenen Stein.'; return gib({ art: 'weiter' }); }
    if (d.tu === 'eigenkong') return gib({ art: 'kong', kong: anfrage.kongs[d.i] });
    if (d.tu === 'folge') return gib({ art: 'folge', mit: anfrage.folgen[d.i] });
    if (d.tu === 'ruf') return gib({ art: d.ruf });
  };

  app.addEventListener('toggle', e => { const id = e.target.dataset?.id; if (id) e.target.open ? offen.add(id) : offen.delete(id); }, true);

  async function runde() {
    fehler = []; meldung = ''; ergebnis = null; partie.regeln = regeln();
    aufnahme = { id: Date.now().toString(36), zeit: Date.now(), spieler: spieler.map(({ typ, punkte }) => ({ typ, punkte })), regeln: partie.regeln, stand: { geber: partie.geber, serie: partie.serie, runde: partie.runde, nummer: partie.nummer }, antworten: [], zuege: 0 };
    try { ergebnis = await partie.hand(); } catch (e) { if (e instanceof Weg) return; throw e; }
    if (!app.isConnected) return;
    if (lehre) lehre();
    else { daten.stand = { punkte: spieler.map(s => s.punkte), geber: partie.geber, serie: partie.serie, runde: partie.runde, nummer: partie.nummer }; zaehleMit('spiel', ergebnis.sieger === 0); const { art, sieger, zahler, zahlungen } = ergebnis; aufnahme.ergebnis = { art, sieger, zahler, zahlungen }; aendere(x => { x.push(aufnahme); }); }
    endseite();
  }
  runde();
}
