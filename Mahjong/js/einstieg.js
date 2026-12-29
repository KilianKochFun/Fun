// Einstieg: sieben kurze Lektionen. Jede hat eine Erklärung, ein paar Aufgaben mit sofortiger Begründung, dann die nächste.
import { hanzi, lies, name, zaehle, zahl, farbe } from './steine.js';
import { abwuerfe, bloecke, istFertig } from './hand.js';
import { abwurfAufgaben, abwurfgrund, fertigAufgaben, rolle, rufAufgaben, satzAufgaben, steinAufgaben, warteAufgaben } from './aufgaben.js';
import { daten, fach, kopf, mehrzahl, sichere, stein, steine } from './app.js';
import { zeigeGefuehrt } from './tisch.js';
import { helfer } from './trainer.js';

const s = (t, klasse = '') => `<span class="reihe ${klasse}">${steine(lies(t), { ziffern: false })}</span>`;
const zeile = (t, text) => `<div class="lehrzeile${lies(t).length === 1 ? ' eng' : ''}">${s(t)}<span>${text}</span></div>`;
const zh = (zeichen, zhuyin) => `<span class="wort" lang="zh-Hant">${zeichen}<small>${zhuyin}</small></span>`;

export const LEKTIONEN = [
  { titel: 'Die Steine', kurz: 'Was ist was?', bild: '1s 5p 中', aufgaben: steinAufgaben, text: () => `<p>Es gibt drei Farben. Jede geht von 1 bis 9, und jeden Stein gibt es viermal.</p>
    ${zeile('159m', `${zh('萬', 'ㄨㄢˋ')} Oben steht die Zahl.`)}${zeile('159p', `${zh('筒', 'ㄊㄨㄥˇ')} Kreise zählen.`)}${zeile('159s', `${zh('條', 'ㄊㄧㄠˊ')} Bambusstäbe zählen. Die 1 ist ein Vogel.`)}
    <p>Dazu kommen Steine ohne Zahl:</p>${zeile('東南西北', 'Die vier Winde.')}${zeile('中發白', 'Die drei Drachen. Der weiße ist nur ein Rahmen.')}
    <p>Und acht ${fach('blume', 'Blumen')}. Die legst du nur beiseite und ziehst einen neuen Stein.</p>` },
  { titel: 'Sätze und Paare', kurz: 'Was gehört zusammen?', bild: '345p', aufgaben: satzAufgaben, text: () => `<p>Du sammelst ${fach('satz', 'Sätze')}. Ein Satz besteht aus drei Steinen, und es gibt zwei Arten:</p>
    ${zeile('456p', '<b>Folge:</b> drei Nachbarn in derselben Farbe.')}${zeile('發發發', '<b>Drilling:</b> dreimal derselbe Stein.')}<p>Dazu brauchst du genau ein Paar:</p>${zeile('88s', '<b>Paar:</b> zweimal derselbe Stein.')}
    <p>Winde und Drachen haben keine Reihenfolge. Sie gehen nur als Drilling oder Paar.</p>` },
  { titel: 'Fertig oder nicht?', kurz: 'Fünf Sätze und ein Paar', bild: '88s', aufgaben: fertigAufgaben, text: () => `<p>Gewonnen hat, wer zuerst <b>fünf Sätze und ein Paar</b> hat. Das sind 17 Steine:</p>
    <div class="beispiel">${['123m', '456p', '789s', '東東東', '555p', '88s'].map(t => `<span class="block ${t === '88s' ? 'paar' : 'satz'}">${steine(lies(t))}</span>`).join('')}</div>
    <p>Auf der Hand hast du immer 16. Der 17. Stein ist der, mit dem du gewinnst.</p><p>Manche Sätze liegen schon offen vor dir. Dann ist die Hand kleiner, und du musst nur noch den Rest anschauen.</p>` },
  { titel: 'Warten', kurz: 'Welcher Stein fehlt noch?', bild: '45p', aufgaben: warteAufgaben, text: () => `<p><b>Du wartest</b> ${zh('聽牌', 'ㄊㄧㄥ ㄆㄞˊ')} heißt: Dir fehlt nur noch ein einziger Stein, dann hast du gewonnen. Ob du ihn selbst ziehst oder ein anderer ihn abwirft, ist egal.</p>
    <p>Beispiel, die anderen vier Sätze sind schon fertig:</p><div class="beispiel"><span class="block halb">${steine(lies('45p'))}</span><span class="block paar">${steine(lies('東東'))}</span></div>
    <p>Das Paar steht. Aus 四筒五筒 fehlt noch ein Satz. Das geht mit ${stein(11, { klasse: 'klein' })} oder mit ${stein(14, { klasse: 'klein' })}. Du wartest also auf zwei Sorten.</p>` },
  { titel: 'Abwerfen', kurz: 'Welchen Stein brauchst du nicht?', bild: '北', aufgaben: abwurfAufgaben, text: () => `<p>Bist du dran, ziehst du einen Stein und wirfst einen ab. Wirf den weg, der dir am wenigsten hilft.</p>
    <p>Behalte, was schon zusammenpasst: Sätze, Paare und Nachbarn. Von den Einzelnen gehen zuerst die, die schwer Partner finden. So viele Steine machen aus ihnen etwas Brauchbares:</p>
    ${zeile('北', '<b>3</b> Wind oder Drache, nur derselbe Stein hilft')}${zeile('1p', '<b>11</b> eine 1 oder 9')}${zeile('2p', '<b>15</b> eine 2 oder 8')}${zeile('5p', '<b>19</b> alles von 3 bis 7')}
    <p>Hier geht es nur um deine eigene Hand. Was die anderen vorhaben, kommt später.</p>` },
  { titel: 'Rufen', kurz: 'Wann nimmst du einen fremden Stein?', bild: '中中', aufgaben: rufAufgaben, text: () => `<p>Wirft ein anderer etwas ab, darfst du es manchmal nehmen:</p>
    <div class="lehrzeile eng">${zh('吃', 'ㄔ')}<span><b>Folge.</b> Nur beim Abwurf von <b>links</b>, also vom Spieler direkt vor dir.</span></div>
    <div class="lehrzeile eng">${zh('碰', 'ㄆㄥˋ')}<span><b>Drilling.</b> Du hast schon zwei davon. Geht bei jedem.</span></div>
    <div class="lehrzeile eng">${zh('胡', 'ㄏㄨˊ')}<span><b>Gewonnen.</b> Es war genau der Stein, auf den du wartest. Geht bei jedem.</span></div>
    <p>Der Satz liegt danach offen, und du wirfst einen Stein ab. Ruf, wenn du danach näher dran bist, oder wenn dir danach deutlich mehr Steine helfen. Sonst lass es: Offene Sätze sehen alle.</p>` },
  { titel: 'Deine erste Runde', kurz: 'Langsam und mit Erklärung', bild: '東 發', text: () => `<p>Jetzt eine ganze Runde gegen drei Anfänger. Bei jedem Zug steht dabei, was ich tun würde und warum. Du darfst auch anders spielen.</p>
    <p>So liest du den Tisch:</p><ul><li>Unten bist du. Nach dir kommt der Spieler rechts, dann gegenüber, dann links.</li><li>In der Mitte liegt, was abgeworfen wurde, bei jedem auf seiner Seite.</li><li>Die grünen Reihen sind die ${fach('mauer', 'Mauer')}, von dort wird gezogen.</li><li>Offene Sätze und ${fach('blume', 'Blumen')} liegen vor den Spielern.</li></ul>
    <p>Nicht jede Runde hat einen Sieger. Es kommt nur darauf an, den Ablauf einmal zu sehen.</p>` },
];

const stand = () => (daten.einstieg ||= {});
export const geschafft = () => LEKTIONEN.filter((_, k) => stand()[k + 1]).length;
export const naechsteLektion = () => LEKTIONEN.findIndex((_, k) => !stand()[k + 1]) + 1;   // 0 = alle fertig

export function zeigeEinstieg(app, nr) {
  const n = Number(nr); LEKTIONEN[n - 1] ? lektion(app, n) : uebersicht(app);
}
function uebersicht(app) {
  const jetzt = naechsteLektion();
  app.innerHTML = `${kopf('Einstieg')}<p>Sieben kurze Lektionen, ohne Vorwissen. Punktierte Wörter kannst du antippen, dann steht da, was sie bedeuten.</p>
  <ol class="lektionen">${LEKTIONEN.map((l, k) => `<li class="${k + 1 === jetzt ? 'jetzt' : ''}"><a href="#/einstieg/${k + 1}"><i>${stand()[k + 1] ? '✓' : k + 1}</i><span><b>${l.titel}</b>${l.kurz}</span>${s(l.bild)}</a></li>`).join('')}</ol>`;
}

// ---------- Eine Lektion ----------
function lektion(app, n) {
  const l = LEKTIONEN[n - 1], oben = rechts => kopf(l.titel, rechts, '#/einstieg');
  const fertig = () => { stand()[n] = true; sichere(); };
  let liste, k, antwort, auswahl, wieder;

  const erklaeren = () => { app.innerHTML = `${oben(`<span class="rest">${n} von ${LEKTIONEN.length}</span>`)}<div class="lehre">${l.text()}</div><button type="button" class="haupt gross" data-tu="los">${l.aufgaben ? 'Üben' : 'Runde beginnen'}</button>`; };
  const los = () => { if (!l.aufgaben) return zeigeGefuehrt(app, fertig); liste = l.aufgaben().map(a => ({ ...a })); k = 0; wieder = 0; frage(); };
  const frage = () => { antwort = null; auswahl = new Set(); male(); scrollTo(0, 0); };
  const richtig = () => { const r = liste[k].richtig; return liste[k].typ === 'abwurf' ? r.includes(antwort[0]) : antwort.length === r.length && antwort.every(x => r.includes(x)); };

  function gib(x) {
    antwort = x; const a = liste[k];
    a.gut = richtig(); if (!a.gut && !a.nochmal) { liste.push({ ...a, nochmal: true }); wieder++; }   // einmal später wiederholen
    male(); app.querySelector('.urteil')?.scrollIntoView({ block: 'nearest' });
  }
  function schluss() {
    fertig(); const eigene = liste.filter(a => !a.nochmal), gut = eigene.filter(a => a.gut).length;
    app.innerHTML = `${oben()}<p class="urteil gut">Geschafft</p><p>${gut === eigene.length ? 'Alles gleich beim ersten Mal richtig.' : `${gut} von ${eigene.length} gleich beim ersten Mal richtig.`}</p>
      <div class="aktionen"><a class="knopf haupt" href="#/einstieg/${n + 1}">Weiter: ${LEKTIONEN[n].titel}</a><button type="button" data-tu="los">Nochmal üben</button></div>`;
    scrollTo(0, 0);
  }

  function male() {
    const a = liste[k], da = antwort !== null;
    app.innerHTML = `${oben(`<span class="rest">${k + 1} von ${liste.length}</span>`)}<div class="balken"><i style="width:${100 * (k + (da ? 1 : 0)) / liste.length}%"></i></div>${ANSICHT[a.typ](a)}
      ${da ? `<p class="urteil ${a.gut ? 'gut' : 'schlecht'}" role="status">${a.gut ? 'Richtig.' : 'Nicht ganz.'}</p><div class="grund">${GRUND[a.typ](a)}</div><button type="button" class="haupt gross" data-tu="weiter">Weiter</button>` : ''}`;
  }

  // ---------- Darstellung je Aufgabenart ----------
  const offen = m => (m ? `<p class="fertige"><span>${mehrzahl(m, 'Satz', 'Sätze')} hast du schon:</span>${'<span class="satz"><i class="zu"></i><i class="zu"></i><i class="zu"></i></span>'.repeat(m)}</p>` : '');
  const reihe = (h, inhalt) => `<div class="hand">${h.map(inhalt || (i => stein(i))).join('')}</div>`;
  const farbig = (x, r) => (antwort === null ? (auswahl.has(x) ? 'gewaehlt' : '') : r ? 'richtig' : antwort.includes(x) ? 'falsch' : '');
  const zu = () => (antwort === null ? '' : 'disabled');
  const optionen = a => `<div class="optionen">${a.optionen.map(([id, t, z]) => `<button type="button" data-wahl="${id}" ${zu()} class="${antwort === null ? '' : a.richtig.includes(id) ? 'richtig' : antwort.includes(id) ? 'falsch' : ''}">${z ? `<b lang="zh-Hant">${z}</b> ` : ''}${t}</button>`).join('')}</div>`;
  const pruefen = `<button type="button" class="haupt gross" data-tu="pruefen"`;
  const ANSICHT = {
    waehle: a => `<p class="frage">Wo ist ${hanzi(a.frage)}? <span class="leise">${name(a.frage)}</span></p><div class="grossesteine">${a.steine.map(i => stein(i, { knopf: true, ziffern: false, klasse: farbig(i, a.richtig.includes(i)), attr: `${zu()} ${antwort === null ? 'aria-label="Stein"' : ''}` })).join('')}</div>`,
    wahl: a => `<p class="frage">${a.frage}</p>${offen(a.offen)}${a.hand.length < 4 ? `<div class="grossesteine">${steine(a.hand)}</div>` : reihe(a.hand)}${optionen(a)}`,
    drei: a => `<p class="frage">${a.frage}</p><div class="hand">${a.hand.map((i, nr) => stein(i, { knopf: true, klasse: antwort === null ? (auswahl.has(nr) ? 'gewaehlt' : '') : dreiFarbe(a, i, nr), attr: `data-nr="${nr}" ${zu()}` })).join('')}</div>${antwort === null ? `${pruefen} ${auswahl.size === 3 ? '' : 'disabled'}>Prüfen</button>` : ''}`,
    warten: a => `<p class="frage">${a.frage}</p>${offen(a.offen)}${reihe(a.hand)}<div class="palette">${a.palette.map(i => stein(i, { knopf: true, klasse: antwort === null ? farbig(i) : a.richtig.includes(i) ? (antwort.includes(i) ? 'richtig' : 'fehlt') : antwort.includes(i) ? 'falsch' : 'blass', attr: zu() })).join('')}</div>${antwort === null ? `${pruefen} ${auswahl.size ? '' : 'disabled'}>Prüfen</button>` : ''}`,
    abwurf: a => `<p class="frage">${a.frage}</p>${offen(a.offen)}${reihe(a.hand, i => stein(i, { knopf: true, klasse: farbig(i, a.richtig.includes(i)), attr: zu() }))}`,
    ruf: a => `<div class="angebot"><span>${a.frage}</span>${stein(a.stein)}</div><p class="leise">Deine Hand:</p>${offen(a.offen)}${reihe(a.hand)}${optionen(a)}`,
  };
  const dreiFarbe = (a, i, nr) => { const rest = [...a.richtig]; let gruen = false; a.hand.forEach((x, m) => { const p = rest.indexOf(x); if (p >= 0) { rest.splice(p, 1); if (m === nr) gruen = true; } }); return gruen ? 'richtig' : auswahl.has(nr) ? 'falsch' : ''; };
  const blockreihe = b => `<div class="bloecke">${b.map(x => `<span class="block ${x.art}">${steine(x.steine)}</span>`).join('')}</div>`;
  const GRUND = {
    waehle: a => { const x = antwort[0]; return `${a.gut ? '' : `<p>Das war ${hanzi(x)} (${name(x)}).</p>`}${a.grund ? `<p>${a.grund}</p>` : ''}`; },
    wahl: a => `<p>${a.grund}</p>${a.bloecke ? blockreihe(a.bloecke) : ''}`,
    drei: a => `<p>${a.grund}</p>`,
    warten: a => `<p>${a.richtig.length === 1 ? 'Nur eine Sorte macht' : `${a.richtig.length} Sorten machen`} die Hand fertig. ${mehrzahl(a.anzahl, 'solcher Stein ist', 'solche Steine sind')} noch im Spiel.</p><ol class="deutung">${a.richtig.map(i => { const c = zaehle(a.hand); c[i]++; return `<li>${stein(i, { klasse: 'klein' })}${blockreihe(bloecke(c, a.offen))}</li>`; }).join('')}</ol>`,
    abwurf: a => { const c = zaehle(a.hand), x = antwort[0], best = a.liste[0], ich = a.liste.find(y => y.stein === x), nimm = a.gut ? ich : best, auch = a.richtig.filter(i => i !== nimm.stein);
      return `${a.gut ? '' : `<p>${rolle(c, a.offen, x)} ${ich.schritte > best.schritte ? `Ohne ihn bist du einen ${fach('schritte', 'Schritt')} weiter weg (${ich.schritte} statt ${best.schritte}).` : `Ohne ihn helfen dir nur ${ich.summe} statt ${best.summe} Steine.`}</p>`}
        <p>${a.gut ? '' : 'Besser: '}${abwurfgrund(c, a.offen, nimm.stein)}${auch.length ? ` Genauso gut: ${auch.map(hanzi).join(', ')}.` : ''}</p>
        <p>Danach ${nimm.schritte ? `fehl${nimm.schritte === 1 ? 't' : 'en'} noch <b>${nimm.schritte}</b> ${fach('schritte', nimm.schritte === 1 ? 'Schritt' : 'Schritte')}` : `${fach('warten', 'wartest')} du`}, ${fach('hilfreich', 'hilfreiche Steine')}: <b>${nimm.summe}</b>${nimm.steine.length > 8 ? `, verteilt auf ${nimm.steine.length} Sorten` : ''}</p>${nimm.steine.length > 8 ? '' : helfer(nimm.steine)}`; },
    ruf: a => `<p>${a.grund}</p>${a.rat.wahl ? rufvergleich(a.rat) : ''}${a.richtig[0] === 'weiter' ? '' : blockreihe(rufbild(a))}`,
  };
  // Beide Möglichkeiten nebeneinander: Schritte und welche Steine helfen, die kleine Zahl sagt wie viele es davon noch gibt
  const rufvergleich = r => `<ul class="gegen">${[['Nicht rufen', r.ohne], [`${r.wahl.tu === 'folge' ? '吃' : '碰'}, dann ${hanzi(r.wahl.stein)} abwerfen`, r.wahl]].map(([t, x]) => `<li><b>${t}</b><span>${x.schritte ? `noch ${x.schritte} ${fach('schritte', x.schritte === 1 ? 'Schritt' : 'Schritte')}` : `du ${fach('warten', 'wartest')}`}, <b>${x.summe}</b> ${fach('hilfreich', x.summe === 1 ? 'Stein hilft' : 'Steine helfen')}</span>${helfer(x.steine)}</li>`).join('')}</ul>`;
  // Die Hand nach dem Ruf, in Blöcken
  function rufbild(a) {
    const c = zaehle(a.hand); if (a.richtig[0] === 'hu') { c[a.stein]++; return bloecke(c, a.offen); }
    const weg = a.richtig[0] === 'folge' ? a.rat.mit : [a.stein, a.stein]; weg.forEach(i => c[i]--);
    return [{ art: 'satz', steine: [...weg, a.stein].sort((x, y) => x - y) }, ...bloecke(c, a.offen + 1)];
  }

  app.onclick = e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
    if (d.tu === 'los') return los();
    if (d.tu === 'weiter') { k++; return k < liste.length ? frage() : schluss(); }
    if (!liste || antwort !== null) return;
    const a = liste[k];
    if (d.tu === 'pruefen') return a.typ === 'drei' ? gibDrei(a) : gib([...auswahl]);
    if (d.wahl) return gib([d.wahl]);
    if (d.nr !== undefined) { const nr = Number(d.nr); auswahl.has(nr) ? auswahl.delete(nr) : auswahl.size < 3 && auswahl.add(nr); return male(); }
    if (d.stein !== undefined) { const i = Number(d.stein); if (a.typ !== 'warten') return gib([i]); auswahl.has(i) ? auswahl.delete(i) : auswahl.add(i); male(); }
  };
  function gibDrei(a) {   // gleiche Steine sind austauschbar, darum die Sorten vergleichen
    const w = [...auswahl].map(nr => a.hand[nr]).sort((x, y) => x - y), gut = w.join() === a.richtig.join();
    gib(gut ? a.richtig : [-1]);
  }
  erklaeren();
}
