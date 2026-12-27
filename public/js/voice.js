// Vorlesen. Eigene Blätter und Übungen spricht die sanfte Stimme vom Server (api/stimme.js).
// Ist sie nicht erreichbar, etwa offline oder in Claude, springt die beste Stimme des Geräts ein.
import * as account from './account.js';
import { sprich } from './sprich.js';

const syn = window.speechSynthesis, SPR = { de: ['de-CH', 'de-DE'], fr: ['fr-CH', 'fr-FR'], it: ['it-CH', 'it-IT'], en: ['en-GB', 'en-US'] };
const melde = on => dispatchEvent(new CustomEvent('sp:voice', { detail: { on } })); // die Musik wird leiser, solange jemand spricht
let ctx, quelle, nr = 0, pause = 0, eigen = false;
const wecken = () => { try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume().catch(() => {}); } catch { /* ohne Ton */ } };
addEventListener('pointerdown', wecken); addEventListener('keydown', wecken);
document.addEventListener('visibilitychange', () => { if (document.hidden) still(); });

// Texte aus eigenen Blättern gehen nur angemeldet und nie in der Adresse zum Server
export const vonBlatt = b => { eigen = !!b; };

// ---- Sätze vom Server holen und auf dem Gerät behalten
const NAME = 'snapplay-stimme-1', da = new Map(), key = (t, l) => `${l}|${t}`, url = (t, l) => `api/stimme?l=${l}&v=1&t=${encodeURIComponent(t)}`;
const ablage = async f => { try { return await f(await caches.open(NAME)); } catch { return null; } };
async function laden(t, l, privat) {
  const ort = `https://stimme.snapplay/${encodeURIComponent(key(t, l))}`, alt = await ablage(c => c.match(ort)); if (alt) return alt.arrayBuffer();
  let r = privat && account.signedIn() ? null : await fetch(url(t, l));
  if (!r || r.status === 403) { if (!account.signedIn()) throw { code: 'anmelden' }; r = await fetch('api/stimme', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${await account.token()}` }, body: JSON.stringify({ t, l }) }); }
  if (!r.ok || !/audio/.test(r.headers.get('content-type'))) throw { code: r.status };
  const b = await r.arrayBuffer(); ablage(async c => { await c.put(ort, new Response(b.slice(0), { headers: { 'content-type': 'audio/mpeg' } })); const k = await c.keys(); if (k.length > 500) await Promise.all(k.slice(0, 100).map(x => c.delete(x))); }); return b;
}
function hole(t, l) {
  const k = key(t, l); if (da.has(k)) return da.get(k); if (window.claude || !ctx || Date.now() < pause) return Promise.reject();
  const p = laden(t, l, eigen).then(b => ctx.decodeAudioData(b)); da.set(k, p); if (da.size > 40) da.delete(da.keys().next().value);
  p.catch(e => { da.delete(k); if (e?.code !== 'anmelden' && e?.code !== 403) pause = Date.now() + 60000; }); return p; // Server weg: eine Minute lang nicht mehr fragen
}
const klar = text => String(text ?? '').trim().slice(0, 300);
// Nächste Aufgaben im Voraus holen, damit die Stimme ohne Wartezeit beginnt
let runde = 0;
export async function bald(liste) { const n = ++runde; for (const [t, l] of liste) { if (n !== runde) return; if (klar(t)) await hole(klar(t), SPR[l] ? l : 'de').catch(() => {}); } }

// ---- Stimme des Geräts
const guete = v => (/natural|neural|premium|enhanced|erweitert|siri|online/i.test(v.name) ? 8 : 0) + (/google/i.test(v.name) ? 4 : 0) + (v.localService ? 0 : 2) - (/compact|espeak|eloquence|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley/i.test(v.name) ? 8 : 0);
function geraet(text, lang, n) {
  if (!syn) return melde(false);
  const L = SPR[lang], alle = syn.getVoices(), v = alle.filter(v => v.lang.slice(0, 2).toLowerCase() === lang).sort((a, b) => guete(b) - guete(a) || (L.indexOf(b.lang.replace('_', '-')) >= 0) - (L.indexOf(a.lang.replace('_', '-')) >= 0))[0];
  if (!v && lang !== 'de' && alle.length) return melde(false); // lieber still als Französisch mit deutscher Aussprache
  const u = new SpeechSynthesisUtterance(sprich(text, lang)); u.lang = v?.lang || L[1]; if (v) u.voice = v; u.rate = .9; const aus = () => { if (n === nr) melde(false); }; u.onend = u.onerror = aus; setTimeout(aus, 3000 + u.text.length * 110); syn.speak(u);
}

export function still() { nr++; try { quelle?.stop(); } catch { /* schon zu Ende */ } quelle = null; try { syn?.cancel(); } catch { /* egal */ } melde(false); }
export async function vorlesen(text, lang = 'de') {
  still(); const n = nr, l = SPR[lang] ? lang : 'de', t = klar(text); if (!t) return;
  try {
    const b = await Promise.race([hole(t, l), new Promise((_, no) => setTimeout(no, 7000))]); if (n !== nr) return;
    if (ctx.state !== 'running') throw 0; const s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.onended = () => { if (n === nr) { quelle = null; melde(false); } }; quelle = s; melde(true); s.start();
  } catch { if (n === nr) { melde(true); try { geraet(t, l, n); } catch { melde(false); } } }
}
