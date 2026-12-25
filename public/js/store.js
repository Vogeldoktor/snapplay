// Merkt sich alles nur im Browser. Fehler kommen in die Knüllkiste und tauchen nach 1, 3 und 7 Tagen wieder auf.
const KEY = 'snapplay.v2', base = { grade: 0, sound: true, slow: false, len: 6, world: 'tiefsee', seen: {}, flights: {}, stars: {}, figs: [], box: [], streak: 0, last: '', days: 0, today: 0, best: 0, met: {}, gold: {}, paint: '', trail: 0, voice: null, final: false, recent: [], trips: [], intro: false };
export let S = { ...base }; try { S = { ...base, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* ohne Speicher spielbar */ }
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* voll oder gesperrt */ } };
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
