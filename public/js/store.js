// Merkt sich alles im Browser. Mit Eltern-Konto gleicht account.js den Stand zusätzlich mit der Datenbank ab.
// Fehler kommen in die Knüllkiste und tauchen nach 1, 3 und 7 Tagen wieder auf.
const KEY = 'snapplay.v2', WHO = 'snapplay.kind', base = { grade: 0, lang: '', sound: true, music: 'an', slow: false, len: 6, world: 'tiefsee', seen: {}, flights: {}, stars: {}, figs: [], box: [], streak: 0, last: '', days: 0, today: 0, best: 0, met: {}, gold: {}, paint: '', trail: 0, voice: null, final: false, recent: [], trips: [], plan: null, intro: false, t: 0 };
const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, put = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* voll oder gesperrt, ohne Speicher spielbar */ } };
// Jedes Kind hat einen eigenen Stand. Ohne Konto gibt es genau einen.
export let kid = get(WHO); const key = () => kid ? `${KEY}.${kid.id}` : KEY;
export let S = { ...base, ...get(key()) };
let heard = () => {}; export const onSave = f => heard = f;
const print = () => JSON.stringify({ ...S, t: 0 }); let last = print();
export const save = () => { const now = print(); if (now === last) return; last = now; S.t = Date.now(); put(key(), S); heard(); };
export const replace = data => { S = { ...base, ...data }; last = print(); put(key(), S); };
export function use(k, data) { kid = k; put(WHO, k); S = { ...base, ...(data || get(key())) }; last = print(); put(key(), S); }
export const forget = id => put(id ? `${KEY}.${id}` : KEY, null);
// Zwei Stände desselben Kindes zusammenlegen, wenn auf zwei Geräten gespielt wurde. Gesammeltes geht nie verloren.
export function merge(a, b) {
  const [n, o] = (a.t || 0) >= (b.t || 0) ? [a, b] : [b, a], m = { ...base, ...o, ...n };
  for (const k of ['seen', 'flights', 'stars', 'met', 'gold']) { m[k] = { ...o[k] }; for (const [i, v] of Object.entries(n[k] || {})) m[k][i] = Math.max(Number(v) || 0, Number(m[k][i]) || 0); }
  m.figs = [...new Set([...(n.figs || []), ...(o.figs || [])])]; for (const k of ['days', 'best']) m[k] = Math.max(n[k] || 0, o[k] || 0); m.intro = !!(n.intro || o.intro); m.grade = n.grade || o.grade || 0;
  if ((o.last || '') > (n.last || '')) { m.last = o.last; m.today = o.today; } else if (o.last === n.last) m.today = Math.max(n.today || 0, o.today || 0);
  m.box = [...(n.box || []), ...(o.box || []).filter(x => !(n.box || []).some(y => y.k === x.k))].slice(0, 60);
  m.trips = [...(n.trips || []), ...(o.trips || []).filter(x => !(n.trips || []).some(y => y.title === x.title))].slice(0, 12);
  m.plan = n.plan || o.plan || null;
  return m;
}
export const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const plus = n => { const d = new Date(); d.setDate(d.getDate() + n); return day(d); };
const id = o => o.t + '|' + (o.s || o.q) + '|' + (o.a ?? o.b ?? '') + (o.z ? '|' + o.z : '');
const GAP = [1, 3, 7];
export function learn(o, ok) {
  const k = id(o), i = S.box.findIndex(x => x.k === k);
  if (!ok) { const e = { k, o: { ...o, src: undefined }, lv: 0, due: plus(1) }; if (i >= 0) S.box[i] = e; else S.box.unshift(e); S.box = S.box.slice(0, 60); }
  else if (i >= 0 && S.box[i].due <= day()) { const e = S.box[i]; e.lv++; if (e.lv >= GAP.length) S.box.splice(i, 1); else e.due = plus(GAP[e.lv]); }
}
export const due = () => S.box.filter(x => x.due <= day()).map(x => x.o);
// Flugtage werden gezählt, nie zurückgesetzt. Eine Pause kostet nichts.
export function flown() { const t = day(); if (S.last !== t) { S.days++; S.today = 0; S.last = t; } S.today++; }
export function trip(m) { S.trips = [m, ...S.trips.filter(x => x.title !== m.title)].slice(0, 12); }
// Flugcode: Aufgaben als Text weitergeben
export async function pack(m) { const b = new Blob([JSON.stringify(m)]).stream().pipeThrough(new CompressionStream('deflate-raw')), a = new Uint8Array(await new Response(b).arrayBuffer()); let s = ''; a.forEach(x => s += String.fromCharCode(x)); return 'SNAP-' + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, ''); }
export async function unpack(c) { const s = atob(c.trim().replace(/^SNAP-/, '').replace(/-/g, '+').replace(/_/g, '/')), a = Uint8Array.from(s, x => x.charCodeAt(0)); return JSON.parse(await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()); }
