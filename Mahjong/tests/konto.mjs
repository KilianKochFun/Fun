// Login und Abgleich im echten Browser, mit dem Testkonto der Mandarin-Seite (nie gleichzeitig mit deren Tests oder denen der Mathe-Seite).
// Aufruf: node --env-file=../../Russisch/.env tests/konto.mjs
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { createRequire } from 'node:module';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from '../js/config.js'; import { Partie } from '../js/spiel.js'; import { STANDARD } from '../js/tai.js'; import { entscheide } from '../js/gegner.js'; import { packe } from '../js/partien.js'; import { wuerfel } from '../js/probe.js';

const WURZEL = path.resolve(new URL('../..', import.meta.url).pathname), { chromium } = createRequire(path.join(WURZEL, '../Russisch/package.json'))('playwright-core');
const KEY = process.env.SUPABASE_SECRET_KEY, MAIL = 'test-harness@example.invalid', BILDER = process.env.TEST_BILDER;
if (!KEY) { console.error('SUPABASE_SECRET_KEY fehlt (Aufruf siehe oben)'); process.exit(1); }
const api = async (p, method = 'GET', body, key = KEY) => { const r = await fetch(SUPABASE_URL + p, { method, headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }); if (!r.ok) throw new Error(`${method} ${p.split('?')[0]}: ${r.status}`); return r.json().catch(() => null); };
const passwort = 'T-' + crypto.randomBytes(18).toString('base64url'), { users } = await api('/auth/v1/admin/users?per_page=200'), alt = users.find(u => u.email === MAIL);
const { id } = alt ? await api(`/auth/v1/admin/users/${alt.id}`, 'PUT', { password: passwort, email_confirm: true }) : await api('/auth/v1/admin/users', 'POST', { email: MAIL, password: passwort, email_confirm: true });
const zeilen = async () => Object.fromEntries((await api(`/rest/v1/mahjong_stand?user_id=eq.${id}&select=schluessel,wert`)).map(z => [z.schluessel, z.wert])), leere = () => api(`/rest/v1/mahjong_stand?user_id=eq.${id}`, 'DELETE');
await leere();

// Eine kurze aufgezeichnete Runde
async function runde(saat) {
  const typen = [null, 'xin', 'kuai', 'wen'], stand = { geber: 0, serie: 0, runde: 0, nummer: 0 }, r = { id: (Date.now() + saat).toString(36), zeit: Date.now() + saat, spieler: typen.map(typ => ({ typ, punkte: 0 })), regeln: STANDARD, stand, antworten: [], zuege: 0 };
  const p = new Partie({ spieler: typen.map(typ => ({ typ: typ || 'lao' })), stand, zufall: wuerfel(saat), frage: async (q, a, x) => { const t = entscheide(q, a, x); r.antworten.push(packe(t)); if (!q) r.zuege++; return t; }, zeige: async (e, x) => { if (e.art === 'start') r.mauer = x.mauer.slice(); } });
  const { art, sieger, zahler, zahlungen } = await p.hand(); return { ...r, ergebnis: { art, sieger, zahler, zahlungen } };
}
const TYPEN = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(WURZEL, p); if (!f.startsWith(WURZEL + path.sep) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPEN[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise(r => server.listen(0, '127.0.0.1', r)); const HERKUNFT = `http://127.0.0.1:${server.address().port}/`, URL0 = `${HERKUNFT}Mahjong/`;

let schlecht = 0; const ok = (x, t) => { if (!x) schlecht++; console.log((x ? '  ✓ ' : '  ✗ ') + t); }, browser = await chromium.launch(), konsole = [];
async function geraet(breite, vorher = {}) {
  const k = await browser.newContext({ viewport: { width: breite, height: 800 } }), s = await k.newPage(); s.fremd = 0; s.setDefaultTimeout(15000);
  s.on('request', r => { if (!r.url().startsWith(HERKUNFT) && !/^(data|blob):/.test(r.url())) s.fremd++; }); s.on('pageerror', e => konsole.push(e.message));
  await s.goto(URL0); await s.evaluate(v => { for (const [n, x] of Object.entries(v)) localStorage.setItem(n, JSON.stringify(x)); }, vorher); await s.reload(); await s.waitForSelector('.karten'); return s;
}
const gehe = async (s, hash, warte) => { await s.evaluate(h => { location.hash = h; }, hash); await s.waitForSelector(warte); }, fuss = (s, text) => s.waitForFunction(t => document.querySelector('.fuss')?.textContent.includes(t), text);
const anmelden = async (s, pw) => { await gehe(s, '#/konto', 'form'); await s.fill('[name=mail]', MAIL); await s.fill('[name=passwort]', pw); await s.click('form button'); };
const bild = async (s, n) => { if (BILDER) await s.screenshot({ path: `${BILDER}/konto-${n}.png`, fullPage: true }); }, partien = async s => { await gehe(s, '#/partien', '.runden'); return s.locator('.runden li').count(); };

try {
  const r1 = await runde(3), r2 = await runde(5);
  const laptop = await geraet(1000, { mahjong: { stat: { warten: { n: 4, gut: 3 } }, einstieg: { 1: true }, stand: { punkte: [10, -10, 0, 0], geber: 1, serie: 0, runde: 0, nummer: 2 } }, 'mahjong-partien': [r1] });
  ok(laptop.fremd === 0 && await laptop.locator('.fuss').innerText() === 'Dein Stand bleibt nur in diesem Browser.', 'ohne Konto geht keine Anfrage nach außen'); await bild(laptop, 'ohne');
  await anmelden(laptop, 'falsch-' + passwort); await laptop.waitForSelector('[role=alert]'); ok((await laptop.locator('[role=alert]').innerText()).includes('stimmt nicht') && await laptop.inputValue('[name=mail]') === MAIL, 'falsches Passwort: Meldung, E-Mail bleibt stehen');
  await anmelden(laptop, passwort); await laptop.waitForSelector('.karten'); await fuss(laptop, 'im Konto gespeichert');
  let z = await zeilen(); ok(z[`partie:${r1.id}`]?.antworten.length === r1.antworten.length && z.einstieg?.[1] && z.spiel?.stand.nummer === 2, 'was vorher gespielt war, ist mit ins Konto gezogen');
  ok((await laptop.innerText('.karten')).length > 0 && (await laptop.innerText('#app')).includes('75 % von 4'), 'die Zahlen auf der Startseite bleiben');

  const handy = await geraet(390, { 'mahjong-partien': [r2] }); await gehe(handy, '#/konto', 'form'); await bild(handy, 'handy'); ok(await handy.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Anmeldeseite passt aufs Handy');
  await anmelden(handy, passwort); await handy.waitForSelector('.karten'); await fuss(handy, 'im Konto gespeichert'); await bild(handy, 'start');
  ok((await handy.innerText('#app')).includes('75 % von 4') && await partien(handy) === 2, 'das Handy hat beide Partien und dieselben Zahlen'); await bild(handy, 'partien');
  await laptop.reload(); await laptop.waitForSelector('.karten'); await fuss(laptop, 'im Konto gespeichert'); ok(await partien(laptop) === 2, 'der Laptop hat die Partie vom Handy, noch angemeldet');

  await gehe(laptop, `#/partien/${r2.id}`, '.zuege'); await laptop.waitForFunction(() => document.querySelectorAll('.zuege .gut, .zuege .mittel, .zuege .schlecht').length >= 3); await gehe(laptop, '#/', '.karten'); await laptop.waitForTimeout(4500);
  await handy.reload(); await gehe(handy, '#/', '.karten'); await fuss(handy, 'im Konto gespeichert'); await gehe(handy, `#/partien/${r2.id}`, '.zuege'); ok(await handy.locator('.zuege .gut, .zuege .mittel, .zuege .schlecht').count() >= 3, 'am Laptop bewertete Züge sind am Handy sofort da'); await gehe(handy, '#/', '.karten');

  await laptop.context().setOffline(true); await laptop.evaluate(async () => { const s = await import('/Mahjong/js/speicher.js'); s.daten.einstieg[3] = true; s.sichere(); }); await fuss(laptop, 'sobald wieder Verbindung');
  ok(!(await zeilen()).einstieg[3], 'ohne Netz bleibt eine Änderung erst einmal hier'); await laptop.context().setOffline(false); await fuss(laptop, 'im Konto gespeichert'); ok((await zeilen()).einstieg[3], 'mit Netz wird sie nachgereicht');

  await gehe(laptop, '#/konto', '[data-tu=ab]'); await bild(laptop, 'konto'); await laptop.click('[data-tu=ab]'); await fuss(laptop, 'nur in diesem Browser'); await gehe(laptop, '#/partien', '.frage'); ok(true, 'nach dem Abmelden sind die Partien hier weg');
  ok(Object.keys(await zeilen()).filter(k => k.startsWith('partie:')).length === 2, 'im Konto ist noch alles da');
  const fremd = await api('/rest/v1/mahjong_stand?select=schluessel&limit=1', 'GET', undefined, SUPABASE_ANON_KEY).then(x => x.length, () => 0); ok(fremd === 0, 'ohne Anmeldung gibt die Datenbank nichts heraus');
} catch (e) { schlecht++; console.log('  ✗ Abbruch:', e.message.split('\n')[0]); }
await leere(); await browser.close(); server.close();
if (konsole.length) console.log('Fehler im Browser:', konsole.slice(0, 5));
console.log(schlecht || konsole.length ? `FEHLER: ${schlecht}` : 'Alles grün.'); process.exit(schlecht || konsole.length ? 1 : 0);
