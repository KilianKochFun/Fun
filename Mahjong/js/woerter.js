// Fachwörter zum Antippen. steine: Beispiele in der Kurzschrift von lies(). Reine Daten, damit der Test sie prüfen kann.
import { TABELLE } from './tai.js';
export const WOERTER = {
  satz: ['Satz', '', '', 'Drei Steine, die zusammengehören: eine Folge oder ein Drilling. Zum Gewinnen brauchst du fünf Sätze und ein Paar.', ['456p', '發發發']],
  folge: ['Folge', '順子', 'ㄕㄨㄣˋ ˙ㄗ', 'Drei Nachbarn in derselben Farbe. Geht nur mit den Zahlen, nicht mit Winden oder Drachen.', ['234s']],
  drilling: ['Drilling', '刻子', 'ㄎㄜˋ ˙ㄗ', 'Dreimal derselbe Stein.', ['777m']],
  paar: ['Paar', '眼', 'ㄧㄢˇ', 'Zweimal derselbe Stein. Du brauchst am Ende genau eins, neben den fünf Sätzen.', ['99s']],
  warten: ['Warten', '聽牌', 'ㄊㄧㄥ ㄆㄞˊ', 'Dir fehlt nur noch ein einziger Stein zum Gewinnen. Hier 三筒 oder 六筒: Kommt einer davon, hast du gewonnen, egal ob du ihn ziehst oder ein anderer ihn abwirft.', ['45p', '東東']],
  zweiseiten: ['Zwei Seiten', '兩面', 'ㄌㄧㄤˇ ㄇㄧㄢˋ', 'Zwei Nachbarn, die links und rechts passen. Zu 三筒四筒 fehlt 二筒 oder 五筒, beide machen daraus eine Folge. Du wartest also auf zwei Sorten, zusammen bis zu 8 Steine.', ['34p']],
  einzelstein: ['Einzelner Stein', '單釣', 'ㄉㄢ ㄉㄧㄠˋ', 'Alle fünf Sätze sind fertig, nur das Paar fehlt noch. Du hältst einen Stein und brauchst genau denselben noch einmal. Davon gibt es höchstens drei.', ['北']],
  schritte: ['Schritte', '向聽', 'ㄒㄧㄤˋ ㄊㄧㄥ', 'So viele passende Steine musst du noch bekommen, bis du wartest. 0 Schritte heißt: Du wartest.', []],
  hilfreich: ['Hilfreiche Steine', '進張', 'ㄐㄧㄣˋ ㄓㄤ', 'Steine, die dich sofort einen Schritt weiterbringen, wenn du sie als Nächstes bekommst. Zu 四筒五筒 sind das 三筒 und 六筒. Von jeder Sorte gibt es vier, abgezogen wird, was du schon siehst: in deiner Hand, in offenen Sätzen und unter den Abwürfen.', ['45p']],
  block: ['Block', '搭子', 'ㄉㄚ ˙ㄗ', 'Steine, die schon zusammengehören: ein Satz, ein Paar oder zwei Steine, denen nur noch einer zum Satz fehlt. Du brauchst sechs Blöcke, fünf Sätze und ein Paar.', ['678m', '46p', '北北']],
  rufen: ['Rufen', '', '', 'Einen Stein nehmen, den ein anderer gerade abgeworfen hat: 吃 für eine Folge, 碰 für einen Drilling, 槓 für einen Vierling, 胡 zum Gewinnen. Der Satz liegt danach offen.', []],
  chi: ['Folge rufen', '吃', 'ㄔ', 'Du nimmst den Abwurf und legst mit zwei eigenen Steinen eine Folge aus. Geht nur beim Spieler links von dir.', ['345s']],
  peng: ['Drilling rufen', '碰', 'ㄆㄥˋ', 'Du hast zwei gleiche und nimmst den dritten. Geht bei jedem Spieler.', ['中中中']],
  gang: ['Vierling', '槓', 'ㄍㄤˋ', 'Vier gleiche Steine, sie zählen als ein Satz. Dafür ziehst du einen Stein nach.', ['8888p']],
  hu: ['Gewonnen', '胡', 'ㄏㄨˊ', 'Mit diesem Stein hast du fünf Sätze und ein Paar.', []],
  geber: ['Geber', '莊家', 'ㄓㄨㄤ ㄐㄧㄚ', 'Fängt die Runde an. Gewinnt oder zahlt er, geht es um etwas mehr. Auf dem Tisch hat er das gelbe Feld.', []],
  mauer: ['Mauer', '牌墩', 'ㄆㄞˊ ㄉㄨㄣ', 'Die verdeckten Steine, von denen reihum gezogen wird. 16 bleiben am Ende liegen, dann ist die Runde ohne Sieger vorbei.', []],
  blume: ['Blume', '花牌', 'ㄏㄨㄚ ㄆㄞˊ', 'Gehört zu keinem Satz. Du legst sie sofort beiseite und ziehst einen anderen Stein. Sie kann am Ende Extrapunkte bringen.', ['春 蘭']],
  tai: ['Tai', '台', 'ㄊㄞˊ', 'Extrapunkte für besondere Hände. Je mehr 台, desto mehr bekommt der Gewinner.', []],
  fangqiang: ['Den Gewinnstein abwerfen', '放槍', 'ㄈㄤˋ ㄑㄧㄤ', 'Ein anderer gewinnt mit deinem Abwurf. Dann zahlst du allein.', []],
  gefahr: ['Gefahr', '', '', 'Die Chance, dass gleich jemand mit genau diesem Abwurf gewinnt. Dann zahlst du allein.', []],
  jin: ['Dreierabstand', '筋', 'ㄐㄧㄣ', '一 四 七, 二 五 八 und 三 六 九 gehören zusammen. Hat jemand 四筒 abgeworfen, wartet er selten beidseitig auf 一筒 oder 七筒.', ['147p']],
  genda: ['Mitlaufen', '跟打', 'ㄍㄣ ㄉㄚˇ', 'Etwas abwerfen, das seit dem letzten Zug eines Gegners schon einmal liegen blieb. Hätte er darauf gewartet, hätte er da gewonnen.', []],
  shengzhang: ['Noch nie gesehen', '生張', 'ㄕㄥ ㄓㄤ', 'Ein Stein, von dem in dieser Runde noch keiner offen liegt. Spät in der Runde sind solche Winde und Drachen gefährlich.', []],
};
for (const t of TABELLE) WOERTER['tai-' + t.id] = [t.name, t.zeichen, t.zhuyin, t.text || 'Selbst gezogen, nicht gerufen.', []];
