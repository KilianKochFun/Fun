import { WINDE, hanzi, liste, zaehle } from './steine.js';
import { abwuerfe, chance, hilfreich, schritte } from './hand.js';
import { Partie, TOT, steineVon } from './spiel.js';
import { CHARAKTERE, drohung, entscheide, gefahr, gefahrInProzent } from './gegner.js';
import { daten, kopf, mehrzahl, prozent, regeln, sichere, stein, steine, wahl, weit, zaehleMit } from './app.js';
import { helfer } from './trainer.js';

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

// ---------- Partie ----------
async function spiele(app) {
  const { punkte, ...stand } = daten.stand;
  const leute = [null, ...daten.gegner].map((typ, k) => ({ typ, name: typ ? CHARAKTERE[typ].name : 'Du', punkte: punkte[k] }));
  let anfrage = null, antworte = null, gewaehlt = null, meldung = '', fehler = [], ergebnis = null, blase = null;

  const partie = new Partie({
    spieler: leute, regeln: regeln(), stand,
    frage: (p, a) => (p ? Promise.resolve(entscheide(p, a, partie)) : new Promise(ok => { anfrage = a; antworte = ok; gewaehlt = null; male(); })),
    zeige: async e => {
      if (!app.isConnected) throw new Weg();
      const wer = e.platz !== undefined ? spieler[e.platz].name : '';
      blase = null;
      if (e.art === 'abwurf') meldung = '';
      if (e.art === 'ruf') { blase = { platz: e.platz, text: RUF[e.ruf] }; if (e.platz) meldung = `${wer}: ${RUF[e.ruf]} ${hanzi(e.stein)}`; }
      if (e.art === 'ueberstimmt' && e.platz === 0) meldung = `${spieler[e.durch].name} war mit ${RUF[e.mit]} vor dir dran.`;
      if (e.art === 'blume' && partie.spieler.some(s => s.geworfen.length)) meldung = `${e.platz ? wer : 'Du'}: Blume ${hanzi(e.stein)}`;
      if (e.art === 'ende' || (e.art === 'zieht' && e.platz) || (e.art === 'blume' && !meldung)) return;
      male();
      const t = PAUSE[daten.tempo];
      const warte = e.art === 'ruf' ? (e.platz ? t * 1.6 : t * .5) : e.art === 'abwurf' ? (e.platz ? t : t * .4) : e.art === 'ueberstimmt' && !e.platz ? t * 2 : 0;
      if (warte) await new Promise(ok => setTimeout(ok, warte));
    },
  });

  const spieler = partie.spieler;

  const gib = a => { const f = antworte; if (!f) return; anfrage = antworte = null; gewaehlt = null; f(a); };
  const analyse = () => abwuerfe(spieler[0].hand, spieler[0].offen.length, partie.ungesehen(0));
  const unsichtbar = () => partie.ungesehen(0).reduce((a, b) => a + b, 0);

  // ---------- Darstellung ----------
  const satz = o => {
    const l = o.art === 'ankong' ? null : steineVon(o);
    return `<span class="satz">${l ? steine(l) : `<span class="stein zu"></span>${steine([o.stein, o.stein])}<span class="stein zu"></span>`}</span>`;
  };
  const auslage = s => (s.offen.length || s.blumen.length ? `<div class="auslage">${s.offen.map(satz).join('')}${s.blumen.length ? `<span class="satz blumen">${steine([...s.blumen].sort((a, b) => a - b))}</span>` : ''}</div>` : '');
  const abwurfreihe = p => `<div class="fluss">${spieler[p].abwurf.map((i, k, l) => stein(i, { klasse: partie.letzterAbwurf?.platz === p && k === l.length - 1 ? 'letzter' : '' })).join('')}</div>`;
  const schild = p => `<span class="wind${p === partie.geber ? ' geber' : ''}" lang="zh-Hant" title="${p === partie.geber ? 'Geber' : ''}">${WINDE[partie.wind(p)]}</span>`;
  function gegner(p) {
    const s = spieler[p], d = drohung(s);
    return `<section class="gegner${partie.dran === p && !anfrage ? ' dran' : ''}"><div class="wer"><span class="kopfbild" data-typ="${s.typ}" lang="zh-Hant">${s.name[1]}</span><div><b lang="zh-Hant">${s.name}</b> ${schild(p)}<br><small>${s.punkte} · ${['', 'nach dir', 'gegenüber', 'vor dir'][p]}${daten.gefahr && d > .45 ? '<br><em>wartet wohl</em>' : ''}</small></div></div>
      <div class="liegt">${auslage(s)}${abwurfreihe(p)}</div>${blase?.platz === p ? `<span class="blase" lang="zh-Hant">${blase.text}</span>` : ''}</section>`;
  }
  const punktfarbe = g => (g < .12 ? 'gruen' : g < .3 ? 'gelb' : 'rot');

  function handreihe(l, gef) {
    const s = spieler[0], amZug = anfrage?.art === 'zug', c = Int8Array.from(s.hand), neu = s.gezogen;
    if (neu !== null) c[neu]--;
    const eins = (i, klasse = '') => {
      const x = l?.find(a => a.stein === i);
      const marke = (daten.zaehler && x ? `<sub>${x.schritte === l[0].schritte ? x.summe : '·'}</sub>` : '') + (daten.gefahr && gef ? `<i class="punkt ${punktfarbe(gef.get(i))}"></i>` : '');
      return `<span class="platz ${klasse}">${stein(i, { knopf: true, klasse: gewaehlt === i ? 'gewaehlt' : '', attr: amZug ? '' : 'disabled' })}${marke}</span>`;
    };
    return `<div class="hand ${amZug ? 'aktiv' : ''}">${liste(c).map(i => eins(i)).join('')}${neu !== null ? eins(neu, 'neu') : ''}</div>`;
  }

  function info(l, gef) {
    const s = spieler[0], offen = s.offen.length;
    if (anfrage?.art === 'zug') {
      if (gewaehlt === null) return daten.zaehler ? `<p>${weit(l[0].schritte, true)}. Die Zahl unter jedem Stein sagt, wie viele Steine dir nach dem Abwurf weiterhelfen.</p>` : '<p>Du bist dran. Stein antippen.</p>';
      const x = l.find(a => a.stein === gewaehlt), schlechter = x.schritte > l[0].schritte;
      return `<p>${daten.zaehler ? `Ohne ${hanzi(gewaehlt)}: ${weit(x.schritte, true)}${schlechter ? ', <em>ein Schritt zurück</em>' : ''}. ${mehrzahl(x.summe, 'Stein hilft', 'Steine helfen')}, ${prozent(x.p1)} im nächsten Zug, ${prozent(x.p3)} in drei.` : `Ohne ${hanzi(gewaehlt)}?`}${daten.gefahr ? ` Gefahr etwa ${prozent(gefahrInProzent(gef.get(gewaehlt)))}.` : ''}</p>${daten.zaehler ? helfer(x.steine) : ''}`;
    }
    if (!daten.zaehler) return '';
    const h = hilfreich(s.hand, offen, partie.ungesehen(0)), n = schritte(s.hand, offen);
    if (n < 0 || !h.summe) return `<p>${weit(n)}</p>`;
    return `<p>${weit(n, true)}. ${mehrzahl(h.summe, 'Stein hilft', 'Steine helfen')}, ${prozent(chance(h.summe, unsichtbar()))} je Zug.</p>${helfer(h.steine)}`;
  }

  function knoepfe() {
    const a = anfrage; if (!a) return '';
    const s = spieler[0], k = (tu, text, extra = '', klasse = '') => `<button type="button" class="${klasse}" data-tu="${tu}" ${extra}>${text}</button>`;
    // Was bringt der Ruf? Beste Lage nach Ruf und Abwurf.
    const bringt = weg => {
      if (!daten.zaehler) return '';
      const h = Int8Array.from(s.hand); weg.forEach(i => h[i]--);
      const x = abwuerfe(h, s.offen.length + 1, partie.ungesehen(0))[0];
      return `<small>${weit(x.schritte)}, ${x.summe} helfen</small>`;
    };
    if (a.art === 'zug') return [a.kannHu ? k('hu', '胡 <small>gewonnen</small>', '', 'haupt') : '', ...a.kongs.map((x, i) => k('eigenkong', `槓 ${hanzi(x.stein)}`, `data-i="${i}"`)), gewaehlt !== null ? k('abwurf', `${hanzi(gewaehlt)} abwerfen`, '', a.kannHu ? '' : 'haupt') : ''].join('');
    return [a.hu ? k('hu', '胡 <small>gewonnen</small>', '', 'haupt') : '',
      a.kong ? k('ruf', '槓', 'data-ruf="kong"') : '', a.drilling ? k('ruf', `碰 ${bringt([a.stein, a.stein])}`, 'data-ruf="drilling"') : '',
      ...a.folgen.map((f, i) => k('folge', `<span class="mini">吃 ${steine([...f, a.stein].sort((x, y) => x - y))}</span>${bringt(f)}`, `data-i="${i}"`)), k('weiter', a.hu ? 'Auslassen' : 'Nicht rufen')].join('');
  }

  function male() {
    if (!app.isConnected) return;
    const amZug = anfrage?.art === 'zug', l = amZug ? analyse() : null;
    const gef = amZug && daten.gefahr ? new Map(l.map(x => [x.stein, gefahr(x.stein, partie, 0)])) : null;
    const rufstein = anfrage?.art === 'ruf' ? `<div class="angebot"><span>${spieler[anfrage.von].name} ${anfrage.raub ? 'macht einen Vierling' : 'wirft ab'}</span>${stein(anfrage.stein)}</div>` : '';
    app.innerHTML = `${kopf(`<span lang="zh-Hant">${WINDE[partie.runde]}風</span> <small>Runde ${partie.nummer}</small>`, `<span class="rest" title="Steine bis zum Rundenende">noch ${Math.max(0, partie.rest() - TOT)}</span>`)}
      <div class="tisch">${gegner(3)}${gegner(2)}${gegner(1)}
        <section class="mitte${anfrage ? ' dran' : ''}"><div class="wer"><b>Du</b> ${schild(0)} <small>${spieler[0].punkte}</small></div><div class="liegt">${auslage(spieler[0])}${abwurfreihe(0)}</div>${blase?.platz === 0 ? `<span class="blase" lang="zh-Hant">${blase.text}</span>` : ''}</section></div>
      <p class="meldung" role="status">${meldung}</p>
      ${handreihe(l, gef)}${rufstein}<div class="aktionen">${knoepfe()}</div><div class="info">${info(l, gef)}</div>
      <div class="hilfen"><button type="button" data-hilfe="zaehler" aria-pressed="${daten.zaehler}">Chancen</button><button type="button" data-hilfe="gefahr" aria-pressed="${daten.gefahr}">Gefahr</button><button type="button" data-hilfe="ziffern" aria-pressed="${daten.ziffern}">Ziffern</button>${wahl('tempo', [['ruhig', 'Ruhig'], ['mittel', 'Mittel'], ['schnell', 'Schnell']], daten.tempo)}</div>`;
  }

  // Jeden eigenen Abwurf mit dem schnellsten vergleichen, für die Nachlese.
  function merke(i) {
    const l = analyse(), x = l.find(a => a.stein === i), best = l[0];
    const schritt = x.schritte - best.schritte, verlust = schritt ? 100 * schritt + best.summe : best.summe - x.summe;
    if (schritt || verlust >= 4) fehler.push({ hand: liste(spieler[0].hand), x, best, schritt, verlust, sicherer: gefahrInProzent(gefahr(best.stein, partie, 0)) - gefahrInProzent(gefahr(i, partie, 0)) > .008 });
  }

  function endseite() {
    const e = ergebnis, s = e.art === 'sieg' ? spieler[e.sieger] : null;
    const l = fehler.sort((a, b) => b.verlust - a.verlust).slice(0, 3);
    const wie = !s ? '' : e.zahler === null ? 'selbst gezogen' : e.blumensieg ? `${spieler[e.zahler].name} zahlt` : e.zahler ? `Abwurf von ${spieler[e.zahler].name}` : 'dein Abwurf';
    const c = s && Int8Array.from(s.hand); if (s && e.stein !== null) c[e.stein]--;
    app.innerHTML = `${kopf(s ? (e.sieger ? `${s.name} gewinnt` : 'Du gewinnst') : 'Unentschieden')}
      ${s ? `<p>${wie}</p><div class="siegerhand">${s.offen.map(satz).join('')}<span class="satz">${steine(liste(c))}</span>${e.stein !== null ? `<span class="satz">${stein(e.stein, { klasse: 'richtig' })}</span>` : ''}</div>
        <table class="tai"><tbody>${e.posten.map(p => `<tr><td><span class="wort" lang="zh-Hant">${p.zeichen}<small>${p.zhuyin}</small></span></td><td>${p.name}${p.mal > 1 ? ` × ${p.mal}` : ''}</td><td>${p.tai}</td></tr>`).join('') || '<tr><td colspan="2">Keine Extras</td><td>0</td></tr>'}
        ${e.geberTai && (e.sieger === e.geber || e.zahler === null || e.zahler === e.geber) ? `<tr><td><span class="wort" lang="zh-Hant">莊家<small>ㄓㄨㄤ ㄐㄧㄚ</small></span></td><td>Geber${e.serie ? `, ${e.serie}. Mal in Folge` : ''}${e.zahler === null && e.sieger !== e.geber ? ` (nur für ${spieler[e.geber].name})` : ''}</td><td>+${e.geberTai}</td></tr>` : ''}</tbody></table>`
        : `<p>Die Mauer ist leer. ${e.wartend.map((w, p) => (w ? spieler[p].name : '')).filter(Boolean).join(', ') || 'Niemand'} ${e.wartend.filter(Boolean).length > 1 ? 'haben' : 'hat'} gewartet.</p>`}
      <ul class="konto">${spieler.map((x, p) => `<li><span lang="zh-Hant">${x.name}</span><b class="${e.zahlungen[p] < 0 ? 'minus' : e.zahlungen[p] ? 'plus' : ''}">${e.zahlungen[p] > 0 ? '+' : ''}${e.zahlungen[p]}</b><small>${x.punkte}</small></li>`).join('')}</ul>
      <div class="aktionen"><button type="button" class="haupt" data-tu="naechste">Nächste Runde</button><button type="button" data-tu="aufhoeren">Andere Gegner</button></div>
      ${l.length ? `<section><h2>Deine teuersten Abwürfe</h2><ol class="fehler">${l.map(f => `<li><div class="reihe">${f.hand.map(i => stein(i, { klasse: i === f.x.stein ? 'falsch' : i === f.best.stein ? 'richtig' : '' })).join('')}</div>
        <p>${hanzi(f.x.stein)} statt ${hanzi(f.best.stein)}: ${f.schritt ? 'ein Schritt zurück' : `${f.x.summe} statt ${f.best.summe} hilfreiche Steine`}.${f.sicherer ? ' Dafür war es sicherer.' : ''}</p></li>`).join('')}</ol></section>` : ''}`;
    scrollTo(0, 0);
  }

  app.onclick = e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    const d = b.dataset;
    if (d.hilfe) { daten[d.hilfe] = !daten[d.hilfe]; sichere(); return male(); }
    if (d.tempo) { daten.tempo = d.tempo; sichere(); return male(); }
    if (d.tu === 'aufhoeren') { daten.stand = null; sichere(); return waehle(app); }
    if (d.tu === 'naechste') return runde();
    if (!anfrage) return;
    const wirf = i => { merke(i); gib({ art: 'abwurf', stein: i }); };
    if (d.stein) { const i = Number(d.stein); if (gewaehlt === i) return wirf(i); gewaehlt = i; return male(); }
    if (d.tu === 'abwurf') return wirf(gewaehlt);
    if (d.tu === 'hu') return gib({ art: 'hu' });
    if (d.tu === 'weiter') { if (anfrage.hu) meldung = '過水: Bis zu deinem nächsten Abwurf gewinnst du nur mit einem selbst gezogenen Stein.'; return gib({ art: 'weiter' }); }
    if (d.tu === 'eigenkong') return gib({ art: 'kong', kong: anfrage.kongs[d.i] });
    if (d.tu === 'folge') return gib({ art: 'folge', mit: anfrage.folgen[d.i] });
    if (d.tu === 'ruf') return gib({ art: d.ruf });
  };

  async function runde() {
    fehler = []; meldung = ''; ergebnis = null; partie.regeln = regeln();
    try { ergebnis = await partie.hand(); } catch (e) { if (e instanceof Weg) return; throw e; }
    if (!app.isConnected) return;
    daten.stand = { punkte: spieler.map(s => s.punkte), geber: partie.geber, serie: partie.serie, runde: partie.runde, nummer: partie.nummer };
    zaehleMit('spiel', ergebnis.sieger === 0);
    endseite();
  }
  runde();
}
