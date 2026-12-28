import { lies, zaehle } from './steine.js';
import { hilfreich } from './hand.js';
import { FORMEN, REGELN } from './formen.js';
import { STANDARD, TABELLE } from './tai.js';
import { daten, kopf, mehrzahl, regeln, sichere, steine } from './app.js';

const w = (zeichen, zhuyin) => `<span class="wort" lang="zh-Hant">${zeichen}<small>${zhuyin}</small></span>`;

// ---------- Stellungen ----------
export function zeigeFormen(app) {
  app.innerHTML = `${kopf('Stellungen')}
  <section><h2>Worauf wartet die Form?</h2><p class="leise">Erst selbst überlegen, dann antippen.</p>
  <div class="formen">${FORMEN.map(f => {
    const h = lies(f.hand), offen = (16 - h.length) / 3, n = hilfreich(zaehle(h), offen).summe;
    return `<details class="form"><summary><span class="titel">${f.name}${f.zeichen ? ` ${w(f.zeichen, f.zhuyin)}` : ''}</span><span class="reihe">${steine(h)}</span></summary>
      <div class="antwort"><span class="reihe">${steine(lies(f.warten))}</span><b>${mehrzahl(n, 'Stein', 'Steine')}</b></div><p>${f.text}</p></details>`;
  }).join('')}</div></section>
  <section><h2>Faustregeln</h2><dl class="regeln">${REGELN.map(([t, x]) => `<dt>${t}</dt><dd>${x}</dd>`).join('')}</dl></section>`;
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
