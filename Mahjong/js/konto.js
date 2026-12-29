// Konto: dieselben Zugänge wie auf der Mandarin- und der Mathe-Seite (gleiches Supabase-Projekt, js/konto.js dort
// ist die Vorlage). Die Seiten liegen unter derselben Adresse (kiliankochfun.github.io), deshalb teilen sie sich
// im Browser auch die Anmeldung: einmal anmelden gilt für alle, abmelden auch. Ohne Konto wird von Supabase nichts geladen.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
import { gesehen, merkeGesehen, nimm, setzeBeiAenderung, stuecke, wechsle } from './speicher.js';

const SITZUNG = `sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token`;
let nutzer = null;            // { id, email }
let zustand = 'aus';          // 'aus' | 'läuft' | 'gleich' | 'fehler'
let melde = () => {};         // (neuerStand) → Seite neu zeichnen
let clientLaedt = null;

export const konto = () => nutzer && { ...nutzer, zustand };

function client() {
  clientLaedt ||= import('https://esm.sh/@supabase/supabase-js@2').then(({ createClient }) => {
    const c = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    c.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT' && nutzer) { setze(null); melde(true); } });
    return c;
  }).catch(err => { clientLaedt = null; throw err; });
  return clientLaedt;
}

function setze(u) {
  nutzer = u && { id: u.id, email: u.email };
  zustand = u ? 'läuft' : 'aus';
  wechsle(nutzer?.id || null);
}

// Sofort aus dem Browser lesen, wer angemeldet ist; abgeglichen wird im Hintergrund.
export function start(beiNeuem) {
  melde = beiNeuem;
  try { const u = JSON.parse(localStorage.getItem(SITZUNG))?.user; if (u?.id) setze(u); } catch {}
  setzeBeiAenderung(() => spaeter(3000));
  addEventListener('online', () => spaeter(0));
  document.addEventListener('visibilitychange', () => spaeter(0));   // beim Weggehen und beim Zurückkommen
  spaeter(0);
}

let uhr = null, laeuft = null, nochmal = false;
function spaeter(ms) { if (!nutzer) return; clearTimeout(uhr); uhr = setTimeout(() => abgleich(), ms); }

// Holen, zusammenführen, hochladen, was hier neuer ist. Nie zwei gleichzeitig.
export function abgleich() {
  if (!nutzer) return Promise.resolve();
  if (laeuft) { nochmal = true; return laeuft; }
  laeuft = einmal().finally(() => { laeuft = null; if (nochmal) { nochmal = false; spaeter(0); } });
  return laeuft;
}

async function einmal() {
  const { id } = nutzer;
  let neu = false;
  try {
    const c = await client();
    const { data: { session }, error: sitzungsfehler } = await c.auth.getSession();
    if (sitzungsfehler) throw sitzungsfehler;      // etwa kein Netz: angemeldet bleiben
    if (session?.user.id !== id) {                 // in einem anderen Tab ab- oder umgemeldet
      if (nutzer?.id === id) { setze(session?.user || null); melde(true); spaeter(0); }
      return;
    }
    // Erst nur Schlüssel und Zeitpunkte, dann die Stücke, die hier noch niemand gesehen hat. Von den Partien die letzten 60.
    const T = () => c.from('mahjong_stand'), gut = ({ data, error }) => { if (error) throw error; return data; };
    const liste = [...gut(await T().select('schluessel, zeit').not('schluessel', 'like', 'partie:%')), ...gut(await T().select('schluessel, zeit').like('schluessel', 'partie:%').order('schluessel', { ascending: false }).limit(60))];
    const kenne = gesehen(), fehlt = liste.filter(z => Date.parse(z.zeit) !== kenne[z.schluessel]).map(z => z.schluessel), zeilen = [];
    for (let k = 0; k < fehlt.length; k += 20) zeilen.push(...gut(await T().select('schluessel, wert, zeit').in('schluessel', fehlt.slice(k, k + 20))));
    if (nutzer?.id !== id) return;
    neu = nimm(zeilen.map(z => ({ ...z, zeit: Date.parse(z.zeit) })));
    const schon = gesehen(), hoch = Object.entries(stuecke()).filter(([k, x]) => x.zeit !== schon[k]);
    for (let k = 0; k < hoch.length; k += 10) {
      const teil = hoch.slice(k, k + 10);
      gut(await T().upsert(teil.map(([schluessel, x]) => ({ user_id: id, schluessel, wert: x.wert, zeit: new Date(x.zeit).toISOString() }))));
      if (nutzer?.id !== id) return;
      merkeGesehen(Object.fromEntries(teil.map(([k, x]) => [k, x.zeit])));
    }
    zustand = 'gleich';
  } catch (err) { console.warn('Abgleich:', err.message || err); if (nutzer?.id === id) zustand = 'fehler'; }
  melde(neu);
}

export async function anmelden(email, password) {
  let c;
  try { c = await client(); } catch { throw new Error('Keine Verbindung. Bitte später nochmal versuchen.'); }
  const { data, error } = await c.auth.signInWithPassword({ email, password });
  if (error) throw new Error(/invalid login/i.test(error.message) ? 'E-Mail oder Passwort stimmt nicht.' : /fetch|network/i.test(error.message) ? 'Keine Verbindung. Bitte später nochmal versuchen.' : error.message);
  setze(data.user);
  await abgleich();
}

export async function abmelden() {
  await abgleich();
  try { await (await client()).auth.signOut({ scope: 'local' }); } catch {}
  localStorage.removeItem(SITZUNG);                // ohne Netz räumt signOut nicht selbst auf
  setze(null);
}
