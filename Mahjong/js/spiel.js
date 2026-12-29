// Eine Partie zu viert. Plätze 0–3, gespielt wird 0 → 1 → 2 → 3 (jeweils nach rechts).
// Wer dran ist, wird über frage(platz, anfrage, partie) gefragt, Mensch oder Gegner. zeige(ereignis, partie) meldet, was passiert.
import { alleSteine, mische, istBlume, leer } from './steine.js';
import { istFertig, schritte } from './hand.js';
import { werte, STANDARD } from './tai.js';

export const TOT = 16;   // so viele Steine bleiben liegen (鐵八墩)

export class Partie {
  constructor({ spieler, regeln = STANDARD, zufall = Math.random, frage, zeige = async () => {}, stand = {} }) {
    this.spieler = spieler.map(s => ({ punkte: 0, ...s }));
    Object.assign(this, { regeln, zufall, frage, zeige, geber: 0, serie: 0, runde: 0, nummer: 0, ...stand });
  }
  wind(p) { return (p - this.geber + 4) % 4; }
  rest() { return this.mauer.length - this.vorn; }
  gesamt() { return this.spieler.reduce((n, s) => n + s.geworfen.length, 0); }
  // Was ein Spieler sieht: eigene Hand, alle Auslagen, alle Abwürfe.
  sichtbar(p) {
    const c = Int8Array.from(this.spieler[p].hand);
    for (const s of this.spieler) {
      for (const i of s.abwurf) c[i]++;
      for (const o of s.offen) for (const i of steineVon(o)) if (o.art !== 'ankong' || s === this.spieler[p]) c[i]++;
    }
    return c;
  }
  ungesehen(p) { return Int8Array.from(this.sichtbar(p), x => Math.max(0, 4 - x)); }

  async nimm(p, hinten = false) {
    const s = this.spieler[p];
    let t = hinten ? this.mauer.pop() : this.mauer[this.vorn++];
    while (istBlume(t)) { s.blumen.push(t); await this.zeige({ art: 'blume', platz: p, stein: t }, this); t = this.mauer.pop(); }
    s.hand[t]++; s.gezogen = t;
    return t;
  }
  blumensieg() {
    for (let p = 0; p < 4; p++) if (this.spieler[p].blumen.length === 8) return { sieger: p, zahler: null, art: 'baxian' };
    for (let p = 0; p < 4; p++) if (this.spieler[p].blumen.length === 7) {
      const q = this.spieler.findIndex((s, k) => k !== p && s.blumen.length === 1);
      if (q >= 0) return { sieger: p, zahler: q, art: 'qiqiangyi' };
    }
    return null;
  }

  async hand(mauer = mische(alleSteine(), this.zufall)) {
    this.mauer = mauer; this.vorn = 0; this.nummer++; this.gerufen = false; this.letzterAbwurf = null; this.fluss = []; this.alle = [];
    for (const s of this.spieler) Object.assign(s, { hand: leer(), offen: [], blumen: [], abwurf: [], geworfen: [], gezogen: null, gesperrt: false });
    await this.zeige({ art: 'start' }, this);
    for (let k = 0; k < 4; k++) for (let n = 0; n < 16; n++) await this.nimm((this.geber + k) % 4);
    for (const s of this.spieler) s.gezogen = null;
    return this.lauf(this.geber);
  }
  // Spielt ab hier zu Ende. ziehen = false: Platz dran hat schon 17 Steine und muss abwerfen.
  // gezogen = true: Er hat gerade gezogen und darf auch 胡 oder 槓 sagen.
  async lauf(dran, ziehen = true, gezogen = false) {
    let hinten = false, nachKong = false;
    for (;;) {
      const s = this.spieler[dran];
      this.dran = dran;
      let kannHu = false, letzter = false;
      if (ziehen) {
        if (!gezogen) {
          if (this.rest() <= TOT) return this.ende({ art: 'leer' });
          await this.nimm(dran, hinten);
          const b = this.blumensieg();
          if (b) return this.gewinn({ sieger: b.sieger, zahler: b.zahler, blumensieg: b.art });
          await this.zeige({ art: 'zieht', platz: dran }, this);
        }
        gezogen = false; letzter = this.rest() <= TOT;
        kannHu = istFertig(s.hand, s.offen.length);
      } else s.gezogen = null;
      const kongs = ziehen && !letzter ? this.eigeneKongs(dran) : [];
      const a = await this.frage(dran, { art: 'zug', kannHu, kongs }, this);

      if (a.art === 'hu' && kannHu) {
        const erster = !this.gerufen && !s.geworfen.length && !s.offen.length ? (dran === this.geber ? 'tianhu' : 'dihu') : null;
        return this.gewinn({ sieger: dran, zahler: null, stein: s.gezogen, nachKong, letzter, erster });
      }
      if (a.art === 'kong' && kongs.some(k => k.art === a.kong.art && k.stein === a.kong.stein)) {
        const { art, stein } = a.kong;
        this.gerufen = true;
        if (art === 'ankong') { s.hand[stein] -= 4; s.offen.push({ art: 'ankong', stein }); }
        else {
          const raub = await this.reaktion(dran, stein, true);
          if (raub) { s.hand[stein]--; return this.gewinn({ sieger: raub.platz, zahler: dran, stein, raub: true }); }
          s.hand[stein]--; s.offen.find(o => o.art === 'drilling' && o.stein === stein).art = 'kong';
        }
        s.gezogen = null;
        await this.zeige({ art: 'ruf', platz: dran, ruf: 'kong', stein }, this);
        ziehen = true; hinten = true; nachKong = true;
        continue;
      }
      if (a.art !== 'abwurf' || !s.hand[a.stein]) throw new Error('Ungültiger Zug: ' + JSON.stringify(a));

      s.hand[a.stein]--; s.abwurf.push(a.stein); s.geworfen.push(a.stein); s.gezogen = null; s.gesperrt = false;
      nachKong = false; hinten = false;
      this.letzterAbwurf = { platz: dran, stein: a.stein }; this.fluss.push({ platz: dran, stein: a.stein, nr: this.gesamt() }); this.alle.push({ platz: dran, stein: a.stein });
      await this.zeige({ art: 'abwurf', platz: dran, stein: a.stein }, this);
      const r = await this.reaktion(dran, a.stein, false);
      if (!r) { dran = (dran + 1) % 4; ziehen = true; continue; }
      s.abwurf.pop(); this.fluss.pop();
      if (r.art === 'hu') return this.gewinn({ sieger: r.platz, zahler: dran, stein: a.stein, letzter: this.rest() <= TOT });
      const n = this.spieler[r.platz];
      this.gerufen = true; this.letzterAbwurf = null;
      if (r.art === 'folge') { r.mit.forEach(i => n.hand[i]--); n.offen.push({ art: 'folge', stein: Math.min(a.stein, ...r.mit), gerufen: a.stein, von: dran }); }
      else { n.hand[a.stein] -= r.art === 'kong' ? 3 : 2; n.offen.push({ art: r.art, stein: a.stein, gerufen: a.stein, von: dran }); }
      n.gezogen = null;
      await this.zeige({ art: 'ruf', platz: r.platz, ruf: r.art, stein: a.stein, von: dran }, this);
      dran = r.platz; ziehen = hinten = nachKong = r.art === 'kong';
    }
  }

  eigeneKongs(p) {
    const s = this.spieler[p], l = [];
    for (let i = 0; i < 34; i++) if (s.hand[i] === 4) l.push({ art: 'ankong', stein: i });
    for (const o of s.offen) if (o.art === 'drilling' && s.hand[o.stein]) l.push({ art: 'kong', stein: o.stein });
    return l;
  }
  // Was dürfte Platz p mit diesem Abwurf machen?
  rufe(p, von, stein, nurHu) {
    const s = this.spieler[p], h = s.hand, m = { hu: false, drilling: false, kong: false, folgen: [] };
    h[stein]++; m.hu = !s.gesperrt && istFertig(h, s.offen.length); h[stein]--;
    if (nurHu || this.rest() <= TOT) return m;
    m.drilling = h[stein] >= 2; m.kong = h[stein] === 3;
    if (p === (von + 1) % 4 && stein < 27) {
      const z = stein % 9;
      for (const [x, y] of [[-2, -1], [-1, 1], [1, 2]]) if (z + x >= 0 && z + y < 9 && h[stein + x] && h[stein + y]) m.folgen.push([stein + x, stein + y]);
    }
    return m;
  }
  // Alle dürfen gleichzeitig antworten. Vorrang: 胡 (der Nächste in der Reihe), dann 碰/槓, dann 吃.
  async reaktion(von, stein, nurHu) {
    const antworten = [];
    for (let k = 1; k < 4; k++) {
      const p = (von + k) % 4, m = this.rufe(p, von, stein, nurHu);
      if (!m.hu && !m.drilling && !m.folgen.length) continue;
      const a = await this.frage(p, { art: 'ruf', stein, von, raub: nurHu, ...m }, this);
      if (m.hu && a.art !== 'hu') this.spieler[p].gesperrt = true;   // 過水: erst nach dem eigenen Abwurf wieder
      const erlaubt = a.art === 'hu' ? m.hu : a.art === 'folge' ? m.folgen.some(f => f[0] === a.mit[0] && f[1] === a.mit[1]) : a.art === 'weiter' || m[a.art];
      if (!erlaubt) throw new Error('Ungültiger Ruf: ' + JSON.stringify(a));
      if (a.art !== 'weiter') antworten.push({ platz: p, ...a });
    }
    const w = antworten.find(a => a.art === 'hu') || antworten.find(a => a.art !== 'folge') || antworten[0] || null;
    for (const a of antworten) if (a !== w) await this.zeige({ art: 'ueberstimmt', platz: a.platz, ruf: a.art, durch: w.platz, mit: w.art }, this);
    return w;
  }

  async gewinn({ sieger, zahler, stein = null, blumensieg = null, ...extra }) {
    const s = this.spieler[sieger];
    if (stein !== null && zahler !== null) s.hand[stein]++;
    const w = werte({ hand: s.hand, sieg: stein, offen: s.offen, selbst: zahler === null, blumen: s.blumen, platz: this.wind(sieger), runde: this.runde, blumensieg, ...extra }, this.regeln);
    const geberTai = this.regeln.geber + this.serie * this.regeln.serie;
    const zahlungen = [0, 0, 0, 0];
    for (const p of zahler === null ? [0, 1, 2, 3].filter(p => p !== sieger) : [zahler]) {
      const tai = w.summe + (p === this.geber || sieger === this.geber ? geberTai : 0);
      const betrag = this.regeln.grund + this.regeln.jeTai * tai;
      zahlungen[p] -= betrag; zahlungen[sieger] += betrag;
    }
    return this.ende({ art: 'sieg', sieger, zahler, stein, blumensieg, ...w, geberTai, zahlungen });
  }
  async ende(e) {
    e = { zahlungen: [0, 0, 0, 0], geber: this.geber, serie: this.serie, runde: this.runde, ...e };
    e.zahlungen.forEach((z, p) => { this.spieler[p].punkte += z; });
    e.wartend = this.spieler.map(s => schritte(s.hand, s.offen.length) <= 0);
    // Der Geber bleibt, wenn er gewinnt oder niemand gewinnt.
    if (e.art === 'leer' || e.sieger === this.geber) this.serie++;
    else { this.serie = 0; this.geber = (this.geber + 1) % 4; if (this.geber === 0) this.runde = (this.runde + 1) % 4; }
    await this.zeige({ art: 'ende', ergebnis: e }, this);
    return e;
  }
}
export function steineVon(o) {
  if (o.art === 'folge') return [o.stein, o.stein + 1, o.stein + 2];
  return Array(o.art === 'drilling' ? 3 : 4).fill(o.stein);
}

// Eine Lage als einfache Daten, zum Speichern, Verschicken und Weiterspielen.
export function lage(p) {
  return { mauer: p.mauer.slice(), vorn: p.vorn, geber: p.geber, serie: p.serie, runde: p.runde, nummer: p.nummer, gerufen: p.gerufen, fluss: p.fluss.map(f => ({ ...f })), alle: p.alle.map(f => ({ ...f })), letzterAbwurf: p.letzterAbwurf,
    spieler: p.spieler.map(s => ({ ...s, hand: Array.from(s.hand), offen: s.offen.map(o => ({ ...o })), blumen: s.blumen.slice(), abwurf: s.abwurf.slice(), geworfen: s.geworfen.slice() })) };
}
export function ausLage(l, rest = {}) {
  const { spieler, mauer, vorn, gerufen, fluss, alle, letzterAbwurf, geber, serie, runde, nummer } = structuredClone(l);
  const p = new Partie({ spieler, stand: { geber, serie, runde, nummer }, ...rest });
  Object.assign(p, { mauer, vorn, gerufen, fluss, alle, letzterAbwurf });
  for (const s of p.spieler) s.hand = Int8Array.from(s.hand);
  return p;
}
