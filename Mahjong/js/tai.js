// Punkte (台). Die Werte folgen der Tabelle auf https://zh.wikibooks.org/wiki/臺灣麻將 und sind einstellbar,
// weil in Taiwan jede Runde ihre eigenen Hausregeln hat.
import { ARTEN, istEhre, farbe } from './steine.js';
import { zerlegungen, wartet } from './hand.js';

// id, Zeichen, Zhuyin, deutscher Name, 台, Erklärung
export const TABELLE = [
  ['geber', '莊家', 'ㄓㄨㄤ ㄐㄧㄚ', 'Geber', 1, 'Gewinnt oder zahlt der Geber, zählt es zwischen ihm und dem anderen 1 mehr.'],
  ['serie', '連莊', 'ㄌㄧㄢˊ ㄓㄨㄤ', 'Serie des Gebers', 2, 'Für jede Runde, die der Geber schon in Folge Geber geblieben ist.'],
  ['menqing', '門清', 'ㄇㄣˊ ㄑㄧㄥ', 'Verdeckte Hand', 1, 'Nichts gerufen, der letzte Stein kommt von einem anderen.'],
  ['zimo', '自摸', 'ㄗˋ ㄇㄛ', 'Selbst gezogen', 1, 'Den letzten Stein selbst gezogen. Alle drei zahlen.'],
  ['buqiu', '門清自摸', 'ㄇㄣˊ ㄑㄧㄥ ㄗˋ ㄇㄛ', 'Verdeckt und selbst gezogen', 3, 'Beides zusammen zählt 3 statt 1 + 1.'],
  ['pinghu', '平胡', 'ㄆㄧㄥˊ ㄏㄨˊ', 'Nur Folgen', 2, 'Fünf Folgen und ein Paar, keine Winde, Drachen oder Blumen, beidseitig gewartet, nicht selbst gezogen.'],
  ['quanqiu', '全求人', 'ㄑㄩㄢˊ ㄑㄧㄡˊ ㄖㄣˊ', 'Alles gerufen', 2, 'Fünf Sätze ausgelegt, der letzte Stein kommt von einem anderen.'],
  ['banqiu', '半求人', 'ㄅㄢˋ ㄑㄧㄡˊ ㄖㄣˊ', 'Halb gerufen', 1, 'Fünf Sätze ausgelegt, den letzten Stein selbst gezogen.'],
  ['duting', '獨聽', 'ㄉㄨˊ ㄊㄧㄥ', 'Nur eine Sorte hilft', 1, 'Auf genau eine Steinsorte gewartet.'],
  ['quanfeng', '圈風', 'ㄑㄩㄢ ㄈㄥ', 'Rundenwind', 1, 'Drilling aus dem Wind der Runde.'],
  ['menfeng', '門風', 'ㄇㄣˊ ㄈㄥ', 'Eigener Wind', 1, 'Drilling aus dem Wind deines Platzes.'],
  ['sanyuan', '三元牌', 'ㄙㄢ ㄩㄢˊ ㄆㄞˊ', 'Drachen', 1, 'Je Drilling aus 中, 發 oder 白.'],
  ['zhenghua', '正花', 'ㄓㄥˋ ㄏㄨㄚ', 'Eigene Blume', 1, 'Je Blume, die zu deinem Platz gehört (Ost: 春 梅, Süd: 夏 蘭, West: 秋 竹, Nord: 冬 菊).'],
  ['huagang', '花槓', 'ㄏㄨㄚ ㄍㄤˋ', 'Vier Blumen', 2, 'Alle vier Jahreszeiten oder alle vier Pflanzen. Die eigene Blume darin zählt nicht extra.'],
  ['baxian', '八仙過海', 'ㄅㄚ ㄒㄧㄢ ㄍㄨㄛˋ ㄏㄞˇ', 'Alle acht Blumen', 8, 'Gewinnt sofort.'],
  ['qiqiangyi', '七搶一', 'ㄑㄧ ㄑㄧㄤˇ ㄧ', 'Sieben rauben die achte', 8, 'Du hast sieben Blumen, ein anderer zieht die achte. Gewinnt sofort.'],
  ['qianggang', '搶槓', 'ㄑㄧㄤˇ ㄍㄤˋ', 'Vierling geraubt', 1, 'Dein letzter Stein ist der, mit dem jemand seinen Drilling zum Vierling macht.'],
  ['gangshang', '槓上開花', 'ㄍㄤˋ ㄕㄤˋ ㄎㄞ ㄏㄨㄚ', 'Gewinn nach Vierling', 1, 'Mit dem Ersatzstein nach einem Vierling gewonnen.'],
  ['haidi', '海底撈月', 'ㄏㄞˇ ㄉㄧˇ ㄌㄠ ㄩㄝˋ', 'Letzter Stein gezogen', 1, 'Mit dem letzten Stein der Mauer gewonnen.'],
  ['hedi', '河底撈魚', 'ㄏㄜˊ ㄉㄧˇ ㄌㄠ ㄩˊ', 'Letzter Abwurf', 1, 'Mit dem letzten Abwurf der Runde gewonnen.'],
  ['anke3', '三暗刻', 'ㄙㄢ ㄢˋ ㄎㄜˋ', 'Drei verdeckte Drillinge', 2, 'Selbst gezogen, nicht gerufen.'],
  ['anke4', '四暗刻', 'ㄙˋ ㄢˋ ㄎㄜˋ', 'Vier verdeckte Drillinge', 5, ''],
  ['anke5', '五暗刻', 'ㄨˇ ㄢˋ ㄎㄜˋ', 'Fünf verdeckte Drillinge', 8, ''],
  ['pengpeng', '碰碰胡', 'ㄆㄥˋ ㄆㄥˋ ㄏㄨˊ', 'Nur Drillinge', 4, 'Fünf Drillinge (oder Vierlinge) und ein Paar.'],
  ['hunyise', '混一色', 'ㄏㄨㄣˋ ㄧ ㄙㄜˋ', 'Eine Farbe mit Ehren', 4, 'Nur eine Farbe, dazu Winde oder Drachen.'],
  ['qingyise', '清一色', 'ㄑㄧㄥ ㄧ ㄙㄜˋ', 'Reine Farbe', 8, 'Nur eine Farbe, sonst nichts.'],
  ['ziyise', '字一色', 'ㄗˋ ㄧ ㄙㄜˋ', 'Nur Ehren', 16, 'Nur Winde und Drachen.'],
  ['xiaosanyuan', '小三元', 'ㄒㄧㄠˇ ㄙㄢ ㄩㄢˊ', 'Kleine drei Drachen', 4, 'Zwei Drachen-Drillinge und das Paar aus dem dritten.'],
  ['dasanyuan', '大三元', 'ㄉㄚˋ ㄙㄢ ㄩㄢˊ', 'Große drei Drachen', 8, 'Drei Drachen-Drillinge.'],
  ['xiaosixi', '小四喜', 'ㄒㄧㄠˇ ㄙˋ ㄒㄧˇ', 'Kleine vier Winde', 8, 'Drei Wind-Drillinge und das Paar aus dem vierten. Eigene Winde zählen dazu.'],
  ['dasixi', '大四喜', 'ㄉㄚˋ ㄙˋ ㄒㄧˇ', 'Große vier Winde', 16, 'Vier Wind-Drillinge.'],
  ['tianhu', '天胡', 'ㄊㄧㄢ ㄏㄨˊ', 'Himmlischer Gewinn', 32, 'Der Geber hat schon beim Austeilen gewonnen.'],
  ['dihu', '地胡', 'ㄉㄧˋ ㄏㄨˊ', 'Irdischer Gewinn', 16, 'Mit dem allerersten eigenen Stein gewonnen, bevor jemand gerufen hat.'],
].map(([id, zeichen, zhuyin, name, tai, text]) => ({ id, zeichen, zhuyin, name, tai, text }));

export const STANDARD = Object.freeze({ grund: 100, jeTai: 20, ...Object.fromEntries(TABELLE.map(t => [t.id, t.tai])) });

// lage: { hand (mit Siegstein), sieg, offen, selbst, blumen, platz, runde, letzter, nachKong, raub, erster, blumensieg }
// offen: [{ art: 'folge'|'drilling'|'kong'|'ankong', stein }]. Geber und Serie kommen erst beim Bezahlen dazu.
export function werte(lage, regeln = STANDARD) {
  if (lage.blumensieg) return fertig([[lage.blumensieg, 1]], regeln);
  const { hand, sieg, offen, selbst, platz, runde } = lage, blumen = lage.blumen || [];
  const fest = [];
  const gerufen = offen.filter(s => s.art !== 'ankong').length;
  if (lage.erster) fest.push([lage.erster, 1]);
  else if (!gerufen && selbst) fest.push(['buqiu', 1]);
  else if (!gerufen) fest.push(['menqing', 1]);
  else if (selbst && gerufen < 5) fest.push(['zimo', 1]);
  if (gerufen === 5) { fest.push(selbst ? ['zimo', 1] : ['quanqiu', 1]); if (selbst) fest.push(['banqiu', 1]); }
  if (lage.raub) fest.push(['qianggang', 1]);
  if (lage.nachKong && selbst) fest.push(['gangshang', 1]);
  if (lage.letzter && !lage.erster) fest.push([selbst ? 'haidi' : 'hedi', 1]);

  let eigene = 0;
  for (const ab of [34, 38]) {
    const satz = blumen.filter(b => b >= ab && b < ab + 4);
    if (satz.length === 4) fest.push(['huagang', 1]);
    else if (satz.includes(ab + platz)) eigene++;
  }
  if (eigene) fest.push(['zhenghua', eigene]);

  const vorher = Int8Array.from(hand); vorher[sieg]--;
  const warten = wartet(vorher, offen.length);
  if (warten.length === 1 && gerufen < 5) fest.push(['duting', 1]);

  // Farben
  const farben = new Set(); let ehren = false;
  const merke = i => { if (istEhre(i)) ehren = true; else farben.add(farbe(i)); };
  for (let i = 0; i < ARTEN; i++) if (hand[i]) merke(i);
  offen.forEach(s => merke(s.stein));
  if (!farben.size) fest.push(['ziyise', 1]);
  else if (farben.size === 1) fest.push([ehren ? 'hunyise' : 'qingyise', 1]);

  let best = null;
  for (const z of zerlegungen(hand, offen.length)) {
    // Der Siegstein kann zu verschiedenen Sätzen gehören. Es zählt die Deutung mit den meisten 台.
    const orte = z.saetze.map((s, k) => (s.art === 'drilling' ? s.stein === sieg : sieg >= s.stein && sieg <= s.stein + 2) ? k : -1).filter(k => k >= 0);
    if (z.paar === sieg) orte.push(-1);
    for (const ort of orte) {
      const l = [...fest];
      const alle = [...z.saetze, ...offen];
      const drei = alle.filter(s => s.art !== 'folge');
      const verdeckt = z.saetze.filter((s, k) => s.art === 'drilling' && (selbst || k !== ort)).length + offen.filter(s => s.art === 'ankong').length;
      if (verdeckt >= 3) l.push(['anke' + verdeckt, 1]);
      if (drei.length === 5) l.push(['pengpeng', 1]);
      if (!drei.length && !ehren && !blumen.length && !selbst && ort >= 0) {
        const a = z.saetze[ort].stein;
        if ((sieg === a && a % 9 + 2 < 8) || (sieg === a + 2 && a % 9 > 0)) l.push(['pinghu', 1]);
      }
      const drachen = drei.filter(s => s.stein >= 31).length, winde = drei.filter(s => s.stein >= 27 && s.stein < 31);
      if (drachen === 3) l.push(['dasanyuan', 1]);
      else if (drachen === 2 && z.paar >= 31) l.push(['xiaosanyuan', 1]);
      else if (drachen) l.push(['sanyuan', drachen]);
      if (winde.length === 4) l.push(['dasixi', 1]);
      else {
        if (winde.length === 3 && z.paar >= 27 && z.paar < 31) l.push(['xiaosixi', 1]);
        if (winde.some(s => s.stein === 27 + runde)) l.push(['quanfeng', 1]);
        if (winde.some(s => s.stein === 27 + platz)) l.push(['menfeng', 1]);
      }
      const e = fertig(l, regeln);
      if (!best || e.summe > best.summe) best = { ...e, zerlegung: z };
    }
  }
  return best;
}
function fertig(l, regeln) {
  const posten = l.map(([id, mal]) => ({ ...TABELLE.find(t => t.id === id), mal, tai: regeln[id] * mal })).filter(p => p.tai);
  return { posten, summe: posten.reduce((s, p) => s + p.tai, 0) };
}
