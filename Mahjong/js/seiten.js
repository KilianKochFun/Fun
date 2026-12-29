import { lies, zaehle } from './steine.js';
import { chance, hilfreich } from './hand.js';
import { TREFFER, WARTET } from './risiko.js';
import { GEWINN, TREFFERKOSTEN } from './wert.js';
import { FORMEN, REGELN } from './formen.js';
import { STANDARD, TABELLE } from './tai.js';
import { daten, kopf, mehrzahl, prozent, regeln, sichere, steine } from './app.js';

const w = (zeichen, zhuyin) => `<span class="wort" lang="zh-Hant">${zeichen}<small>${zhuyin}</small></span>`;

// ---------- Stellungen ----------
export function zeigeFormen(app) {
  app.innerHTML = `${kopf('Stellungen')}
  <section><h2>Worauf wartet die Form?</h2><p class="leise">Erst selbst überlegen, dann antippen.</p>
  <div class="formen">${FORMEN.map(f => {
    const h = lies(f.hand), offen = (16 - h.length) / 3, n = hilfreich(zaehle(h), offen).summe;
    return `<details class="form"><summary><span class="titel">${f.name}${f.zeichen ? ` ${w(f.zeichen, f.zhuyin)}` : ''}</span><span class="reihe">${steine(h)}</span></summary>
      <div class="antwort"><span class="reihe">${steine(lies(f.warten))}</span><b>${mehrzahl(n, 'Stein', 'Steine')}</b></div><p>${f.text}</p></details>`;
  }).join('')}</div></section>`;
}

// ---------- Denken ----------
const FRAGEN = [
  ['Wie weit bin ich?', '向聽', 'ㄒㄧㄤˋ ㄊㄧㄥ', 'Blöcke zählen: fünf Sätze und ein Paar sind sechs. Daraus folgt, wie viele Schritte bis zum Warten fehlen.'],
  ['Was hält am meisten offen?', '進張', 'ㄐㄧㄣˋ ㄓㄤ', 'Für jeden Abwurf die Steine zählen, die danach helfen. Was schon auf dem Tisch liegt, abziehen.'],
  ['Wer wartet schon?', '聽牌', 'ㄊㄧㄥ ㄆㄞˊ', 'Offene Sätze und Zahl der Abwürfe sagen am meisten.'],
  ['Wie gefährlich ist der Stein?', '放槍', 'ㄈㄤˋ ㄑㄧㄤ', 'Chance, dass jemand wartet, mal Chance, dass er genau darauf wartet.'],
  ['Weiter oder aussteigen?', '下車', 'ㄒㄧㄚˋ ㄔㄜ', 'Nicht zu früh aufgeben: Ein Computerspieler, der bei jeder Drohung ausstieg, gewann 15 % der Runden. Derselbe ohne Aussteigen gewann 30 %. Erst wenn du spät noch zwei oder mehr Schritte weg bist, zählt nur noch Sicherheit.'],
];
const MUSTER = [
  ['Mitlaufen', '跟打', 'ㄍㄣ ㄉㄚˇ', '', 'Was seit dem letzten Abwurf eines Gegners liegen blieb, ist gegen ihn völlig sicher. Seine Hand hat sich seitdem nicht geändert, er hätte sonst gewonnen. Das gilt auch für seinen eigenen letzten Abwurf.'],
  ['Selbst abgeworfen', '熟張', 'ㄕㄨˊ ㄓㄤ', '', 'Was ein Gegner früher abgeworfen hat, ist gegen ihn fast sicher. Anders als in Japan darf er darauf gewinnen, es kommt nur selten vor.'],
  ['Dreierabstand', '筋', 'ㄐㄧㄣ', '147p', 'Wer 四筒 abwirft, hält kaum 二三 oder 五六. Beidseitig auf 一 oder 七 wartet er dann selten. Randstein mit 筋: Treffer nur noch halb so oft.'],
  ['Wand', '壁', 'ㄅㄧˋ', '7777p', 'Siehst du alle vier 七筒, kann niemand mehr eine Folge mit 八筒 oder 九筒 bauen. Beide treffen dann nur noch als Paar oder Drilling.'],
  ['Noch nie gesehen', '生張', 'ㄕㄥ ㄓㄤ', '發', 'Ein Drache oder Wind, von dem noch keiner liegt, wird spät in der Runde gefährlich. Liegt schon einer, sinkt die Gefahr auf weniger als die Hälfte, bei zweien fast auf null.'],
  ['Block auflösen', '拆搭', 'ㄔㄞ ㄉㄚ', '89p', 'Sieben Blöcke sind einer zu viel. Löse den auf, für den am wenigsten Steine übrig sind. Bei Gleichstand den, dessen beide Steine ungefährlich sind, denn du wirfst beide nacheinander ab.'],
  ['Doppeltes Loch', '', '', '357p', 'Drei Steine, zwei Löcher: 四 und 六 helfen, zusammen 8 Steine. So gut wie beidseitig, bis du dich festlegen musst.'],
];
export function zeigeDenken(app) {
  const p = x => (x === null ? '' : prozent(x / 100)), t = TREFFER;
  app.innerHTML = `${kopf('Denken')}<p>Kurz und mit Aufgaben stehen die wichtigsten Regeln unter <a href="#/merken">Merkregeln</a>.</p>
  <section><h2>Fünf Fragen vor jedem Abwurf</h2><ol class="fragen">${FRAGEN.map(([f, a, b, x]) => `<li><b>${f}</b> ${w(a, b)}<br>${x}</li>`).join('')}</ol><p>Genau diese fünf Schritte rechnet dir <a href="#/abwurf">Abwerfen</a> für jede Lage vor.</p></section>
  <section><h2>Muster</h2><div class="formen">${MUSTER.map(([n, a, b, h, x]) => `<div class="form muster"><span class="titel">${n}${a ? ` ${w(a, b)}` : ''}</span>${h ? `<span class="reihe">${steine(lies(h))}</span>` : ''}<p>${x}</p></div>`).join('')}</div></section>
  <section><h2>Wartet er schon?</h2><table class="zahlen"><thead><tr><th>Offene Sätze</th>${[3, 6, 9, 12, 15].map(n => `<th>${n}</th>`).join('')}</tr></thead><tbody>${WARTET.map((r, k) => `<tr><th>${k}</th>${[3, 6, 9, 12, 15].map(n => k >= 3 && n === 3 ? '<td></td>' : `<td style="--g:${r[n]}%">${p(r[n])}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="leise">Spalten: seine Abwürfe bisher.</p></section>
  <section><h2>Trifft der Stein, falls er wartet?</h2><table class="zahlen"><thead><tr><th></th><th>sonst</th><th>筋</th><th>selbst abgeworfen</th></tr></thead><tbody>
    ${[['1 oder 9', t.rand], ['2 oder 8', t.zwei], ['3 oder 7', t.drei], ['4, 5, 6', t.mitte]].map(([n, r]) => `<tr><th>${n}</th><td style="--g:${5 * r[0][0]}%">${p(r[0][0])}</td><td style="--g:${5 * r[2][0]}%">${p(r[2][0])}</td><td>${p(t.fluss[0])}</td></tr>`).join('')}
    <tr><th>Wind, Drache</th><td style="--g:${5 * t.ehre[0]}%">${p(t.ehre[0])}</td><td></td><td>${p(.2)}</td></tr></tbody></table>
    <p>Beispiel: Ein Gegner mit drei offenen Sätzen und 12 Abwürfen wartet in ${p(WARTET[3][12])} der Fälle. Deine 五筒 trifft dann zu ${p(t.mitte[0][0])}. Zusammen ${prozent(WARTET[3][12] * t.mitte[0][0] / 1e4)}.</p></section>
  <section><h2>Was kostet Risiko?</h2><p>Ein Gewinn bringt im Schnitt ${GEWINN} Punkte, ein Treffer kostet ${TREFFERKOSTEN}. Ein Abwurf mit 5 % Gefahr kostet dich also rund ${Math.round(TREFFERKOSTEN / 20)} Punkte. Das lohnt sich, wenn er deine Gewinnchance um mindestens 3 Prozentpunkte hebt.</p>
    <p class="leise">Alle Zahlen sind ausgezählt, aus Runden der Computergegner mit 底 100 und 台 20.</p></section>
  <section><h2>Hilfreiche Steine in Prozent</h2><table class="zahlen"><thead><tr><th>Steine</th><th>1 Zug</th><th>3 Züge</th><th>6 Züge</th></tr></thead><tbody>${[4, 8, 12, 16, 20, 30].map(n => `<tr><th>${n}</th>${[1, 3, 6].map(k => `<td style="--g:${70 * chance(n, 80, k)}%">${prozent(chance(n, 80, k))}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="leise">Bei 80 unsichtbaren Steinen, etwa Mitte der Runde. Gerechnet mit 1 − (80−n)/80 · (79−n)/79 · …</p></section>
  <section><h2>Faustregeln</h2><dl class="regeln">${REGELN.map(([a, x]) => `<dt>${a}</dt><dd>${x}</dd>`).join('')}</dl></section>`;
}

// ---------- Regeln ----------
export function zeigeRegeln(app) {
  const r = regeln();
  const feld = (id, name) => `<input type="number" min="0" max="999" inputmode="numeric" data-regel="${id}" value="${r[id]}" aria-label="${name}">`;
  app.innerHTML = `${kopf('Regeln')}
  <section><h2>Ziel</h2><p>17 Steine: fünf Sätze und ein Paar ${w('眼', 'ㄧㄢˇ')}. Ein Satz ist eine Folge ${w('順子', 'ㄕㄨㄣˋ ˙ㄗ')} aus drei Nachbarn einer Farbe oder ein Drilling ${w('刻子', 'ㄎㄜˋ ˙ㄗ')}.</p>
    <div class="beispiel">${['123m', '456p', '789s', '東東東', '555p', '88s'].map(t => `<span class="block">${steine(lies(t))}</span>`).join('')}</div></section>
  <section><h2>Steine</h2><p>144 Stück. Je viermal: 1 bis 9 in ${w('萬', 'ㄨㄢˋ')} ${w('筒', 'ㄊㄨㄥˇ')} ${w('條', 'ㄊㄧㄠˊ')}, die vier Winde und die drei Drachen. Dazu acht Blumen.</p>
    <div class="beispiel">${['159m', '159p', '159s', '東南西北', '中發白'].map(t => `<span class="block">${steine(lies(t))}</span>`).join('')}<span class="block">${steine([34, 39])}</span></div></section>
  <section><h2>Ablauf</h2><ul>
    <li>Der Geber ${w('莊家', 'ㄓㄨㄤ ㄐㄧㄚ')} fängt mit 17 Steinen an, die anderen haben 16. Danach reihum: ziehen, abwerfen. Als Nächstes kommt der Spieler rechts.</li>
    <li>Eine Blume legst du sofort aus und ziehst Ersatz.</li>
    <li>Fehlt nur noch ein Stein, wartest du ${w('聽牌', 'ㄊㄧㄥ ㄆㄞˊ')}.</li>
    <li>Liegen nur noch 16 Steine in der Mauer, endet die Runde ohne Sieger ${w('流局', 'ㄌㄧㄡˊ ㄐㄩˊ')}.</li>
    <li>Gewinnt der Geber oder niemand, bleibt er Geber. Sonst wird es der Nächste.</li></ul></section>
  <section><h2>Rufen</h2><p>Du darfst einen fremden Abwurf nehmen. Der Satz liegt dann offen.</p><ul>
    <li>${w('吃', 'ㄔ')} Folge, nur vom Spieler direkt vor dir.</li>
    <li>${w('碰', 'ㄆㄥˋ')} Drilling, von jedem.</li>
    <li>${w('槓', 'ㄍㄤˋ')} Vierling. Du ziehst einen Ersatzstein, der Vierling zählt als ein Satz.</li>
    <li>${w('胡', 'ㄏㄨˊ')} Gewinn, von jedem. Geht vor 碰 und 槓, die gehen vor 吃.</li>
    <li>${w('過水', 'ㄍㄨㄛˋ ㄕㄨㄟˇ')} Lässt du 胡 aus, kannst du bis zu deinem nächsten Abwurf nicht durch einen Abwurf gewinnen.</li></ul></section>
  <section><h2>Bezahlen</h2><p>${w('底', 'ㄉㄧˇ')} plus ${w('台', 'ㄊㄞˊ')} mal Wert. Wer den Gewinnstein abwirft ${w('放槍', 'ㄈㄤˋ ㄑㄧㄤ')}, zahlt allein. Selbst gezogen zahlen alle drei.</p>
    <p class="felder"><label>底 ${feld('grund', 'Grundbetrag')}</label><label>je 台 ${feld('jeTai', 'Betrag je Tai')}</label><span>Beispiel mit 3 台: <b data-beispiel></b></span></p></section>
  <section><h2>台</h2><p>Jede Runde in Taiwan hat ihre eigenen Hausregeln. Trag hier ein, was bei euch gilt, das Spiel rechnet dann damit. 0 schaltet einen Eintrag ab.</p>
    <table class="tai"><tbody>${TABELLE.map(t => `<tr><td>${w(t.zeichen, t.zhuyin)}</td><td><b>${t.name}</b>${t.text ? `<br><span class="leise">${t.text}</span>` : ''}</td><td>${feld(t.id, t.name)}</td></tr>`).join('')}</tbody></table>
    <button type="button" data-tu="standard">Standardwerte</button>
    <p class="leise">Standard nach <a href="https://zh.wikibooks.org/wiki/臺灣麻將">zh.wikibooks, 臺灣麻將</a>. Bilder der Steine: <a href="https://github.com/FluffyStuff/riichi-mahjong-tiles">FluffyStuff</a> (CC0).</p></section>`;
  const beispiel = () => { const x = regeln(); app.querySelector('[data-beispiel]').textContent = `${x.grund} + 3 · ${x.jeTai} = ${x.grund + 3 * x.jeTai}`; };
  beispiel();
  app.addEventListener('change', e => {
    const id = e.target.dataset.regel; if (!id) return;
    const n = Math.min(999, Math.max(0, Math.round(Number(e.target.value)) || 0));
    e.target.value = n;
    if (n === STANDARD[id]) delete daten.regeln[id]; else daten.regeln[id] = n;
    sichere(); beispiel();
  });
  app.addEventListener('click', e => { if (e.target.closest('[data-tu="standard"]')) { daten.regeln = {}; sichere(); const y = scrollY; zeigeRegeln(app); scrollTo(0, y); } });
}
