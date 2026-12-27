// Vorlesestimme. GET spricht nur Sätze aus Wörtern der App, ohne Anmeldung, und bleibt im Zwischenspeicher von Vercel.
// POST spricht beliebige Sätze aus eigenen Blättern, nur für angemeldete Eltern. Es wird nichts gespeichert oder protokolliert.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { sprich, SPRACHEN } from '../public/js/sprich.js';
import { sprecher } from '../stimme/sprecher.js';

export const maxDuration = 30;
const MAX = 300, TAG = 1500; // Zeichen pro Satz, Sätze pro Konto und Tag
const fail = (status, code) => Response.json({ code }, { status, headers: { 'cache-control': 'no-store' } });
const woerter = s => s.normalize('NFC').toLowerCase().match(/\p{L}+/gu) || [];

let bekannt;
const ausDerApp = t => { bekannt ||= new Set(['packs', 'games', 'worlds', 'main', 'fr'].flatMap(f => { try { return woerter(readFileSync(join(process.cwd(), 'public', 'js', f + '.js'), 'utf8')); } catch { return []; } })); return woerter(t).every(w => bekannt.has(w)) && !/\d{8}/.test(t); };

const wer = new Map(); // Anmeldung zehn Minuten merken
async function konto(token) {
  const e = process.env, url = e.SUPABASE_URL || e.NEXT_PUBLIC_SUPABASE_URL, apikey = e.SUPABASE_PUBLISHABLE_KEY || e.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || e.SUPABASE_ANON_KEY || e.NEXT_PUBLIC_SUPABASE_ANON_KEY, k = wer.get(token);
  if (k && k.bis > Date.now()) return k.id; if (!url || !apikey) return '';
  const r = await fetch(`${url}/auth/v1/user`, { headers: { apikey, authorization: `Bearer ${token}` } }); if (!r.ok) return ''; const { id } = await r.json();
  if (wer.size > 500) wer.clear(); wer.set(token, { id, bis: Date.now() + 6e5 }); return id || '';
}
const zahl = new Map();
const zuViel = id => { const k = `${new Date().toISOString().slice(0, 10)} ${id}`; if (zahl.size > 5000) zahl.clear(); zahl.set(k, (zahl.get(k) || 0) + 1); return zahl.get(k) > TAG; };

async function antwort(t, l, cache) {
  if (typeof t !== 'string' || !t.trim() || t.length > MAX || !SPRACHEN.includes(l)) return fail(400, 'server');
  const satz = sprich(t, l); if (!/\p{L}/u.test(satz)) return fail(400, 'server');
  try { return new Response(await sprecher(satz, l), { headers: { 'content-type': 'audio/mpeg', 'cache-control': cache } }); } catch (e) { console.error('stimme', e?.name || 'Fehler', e?.message || ''); return fail(503, 'nicht_bereit'); }
}
export async function GET(request) {
  const q = new URL(request.url).searchParams, t = q.get('t') || '';
  if (/cross-site|same-site/.test(request.headers.get('sec-fetch-site') || '') || t.length > MAX || !ausDerApp(t)) return fail(403, 'unbekannt');
  return antwort(t, q.get('l'), 'public, max-age=31536000, s-maxage=31536000, immutable');
}
export async function POST(request) {
  const token = (request.headers.get('authorization') || '').replace(/^Bearer /, ''); if (!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)) return fail(401, 'anmelden');
  let b; try { b = await request.json(); } catch { return fail(400, 'server'); }
  let id; try { id = await konto(token); } catch { return fail(503, 'nicht_bereit'); }
  return !id ? fail(401, 'anmelden') : zuViel(id) ? fail(429, 'tageslimit') : antwort(b?.t, b?.l, 'private, no-store');
}
