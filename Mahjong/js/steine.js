// Steine als Zahlen: 0–8 萬, 9–17 筒, 18–26 條, 27–30 東南西北, 31–33 中發白,
// 34–37 春夏秋冬, 38–41 梅蘭竹菊. Eine Hand ist ein Zählfeld der Länge 34 (ohne Blumen).
export const ARTEN = 34;
export const ZIFFERN = '一二三四五六七八九';
export const WINDE = ['東', '南', '西', '北'];
export const WINDE_DE = ['Ost', 'Süd', 'West', 'Nord'];
const DRACHEN = ['中', '發', '白'], DRACHEN_DE = ['Rot', 'Grün', 'Weiß'];
const BLUMEN = [...'春夏秋冬梅蘭竹菊'];
const BLUMEN_DE = ['Frühling', 'Sommer', 'Herbst', 'Winter', 'Pflaume', 'Orchidee', 'Bambus', 'Chrysantheme'];

export const istEhre = i => i >= 27 && i < 34;
export const istBlume = i => i >= 34;
export const farbe = i => (i < 27 ? Math.floor(i / 9) : 3);
export const zahl = i => (i < 27 ? i % 9 + 1 : 0);

export function hanzi(i) {
  if (i < 27) return ZIFFERN[i % 9] + '萬筒條'[farbe(i)];
  if (i < 31) return WINDE[i - 27];
  if (i < 34) return DRACHEN[i - 31];
  return BLUMEN[i - 34];
}
export function name(i) {
  if (i < 27) return `${zahl(i)} ${['Zahlen', 'Kreise', 'Bambus'][farbe(i)]}`;
  if (i < 31) return `${WINDE_DE[i - 27]}wind`;
  if (i < 34) return `${DRACHEN_DE[i - 31]}er Drache`;
  return BLUMEN_DE[i - 34];
}
export const bild = i => (i < 27 ? 'mps'[farbe(i)] + zahl(i) : i < 33 ? 'z' + (i - 26) : null);

export const leer = () => new Int8Array(ARTEN);
export function zaehle(liste) { const c = leer(); for (const i of liste) c[i]++; return c; }
export function liste(c) { const l = []; for (let i = 0; i < ARTEN; i++) for (let k = 0; k < c[i]; k++) l.push(i); return l; }
export const summe = c => { let s = 0; for (let i = 0; i < ARTEN; i++) s += c[i]; return s; };

// Kurzschreibweise für Tests und Stellungen: "123m 55p 78s 東東"
export function lies(text) {
  const l = [];
  for (const [, z, f, e] of text.matchAll(/(\d+)([mps])|([東南西北中發白春夏秋冬梅蘭竹菊])/g)) {
    if (e) l.push(27 + '東南西北中發白春夏秋冬梅蘭竹菊'.indexOf(e));
    else for (const d of z) l.push('mps'.indexOf(f) * 9 + Number(d) - 1);
  }
  return l;
}

export function mische(liste, zufall = Math.random) {
  for (let i = liste.length - 1; i > 0; i--) { const j = Math.floor(zufall() * (i + 1)); [liste[i], liste[j]] = [liste[j], liste[i]]; }
  return liste;
}
export function alleSteine(mitBlumen = true) {
  const l = [];
  for (let i = 0; i < ARTEN; i++) l.push(i, i, i, i);
  if (mitBlumen) for (let i = 34; i < 42; i++) l.push(i);
  return l;
}
