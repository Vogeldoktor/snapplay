// Blatt lesen und Aufgaben weiterentwickeln. In Claude direkt, sonst über die eigene Serverfunktion api/ki.js.
import { clean } from './packs.js';
import { TONGUE, scanPrompt, itemsPrompt } from './prompts.js';
import { tx, fixed, ui } from './lang.js';
import * as account from './account.js';
let sample = null, caps = null;
export const ready = (async () => { if (!window.claude) { await account.ready; return account.canRead(); } try { sample = await window.claude.use?.('sample') || null; caps = sample ? await sample.limits().catch(() => null) : null; } catch { sample = null; } return !!sample; })();
export const can = () => sample ? { text: true, photo: !!caps?.images, max: Math.min(10, caps?.images?.maxCount || 0) } : account.canRead() ? { text: true, photo: true, max: 10 } : { text: false, photo: false, max: 0 };
export async function toImage(file) {
  const load = b => new Promise((res, rej) => { const i = new Image(), u = URL.createObjectURL(b); i.onload = () => { res(i); setTimeout(() => URL.revokeObjectURL(u), 5000); }; i.onerror = () => { URL.revokeObjectURL(u); rej(new Error('bild')); }; i.src = u; });
  let img; try { img = await load(file); } catch (e) {
    if (!/hei[cf]/i.test(file.type + file.name)) throw e;
    if (!window.heic2any) await new Promise((r, j) => { const s = document.createElement('script'); s.src = 'lib/heic2any.min.js'; s.onload = r; s.onerror = j; document.head.append(s); });
    const b = await window.heic2any({ blob: file, toType: 'image/jpeg', quality: .85 }); img = await load(Array.isArray(b) ? b[0] : b);
  }
  const k = Math.min(1, 1500 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
  return { canvas: c, blob: await new Promise(r => c.toBlob(r, 'image/jpeg', .85)) };
}
// Vercel nimmt höchstens 4,5 MB je Anfrage an. Base64 braucht ein Drittel mehr, darum dürfen alle Seiten zusammen 3 MB haben.
const ROOM = 3e6;
async function fit(blobs) {
  for (const [side, q] of [[1500, .7], [1300, .6], [1100, .5], [900, .45]]) {
    if (blobs.reduce((n, b) => n + b.size, 0) <= ROOM) break;
    blobs = await Promise.all(blobs.map(async b => { const i = await createImageBitmap(b), k = Math.min(1, side / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); i.close(); return new Promise(r => c.toBlob(r, 'image/jpeg', q)); }));
  }
  return blobs;
}
const base64 = b => new Promise((r, j) => { const f = new FileReader(); f.onload = () => r(f.result.slice(f.result.indexOf(',') + 1)); f.onerror = () => j(new Error('bild')); f.readAsDataURL(b); });
async function ask(kind, args, blobs, opt) {
  if (sample) return sample.json(kind === 'scan' ? scanPrompt({ ...args, images: blobs.length }) : itemsPrompt(args), { ...opt, images: blobs.length ? blobs : undefined });
  const images = await Promise.all((await fit(blobs)).map(base64));
  let r; try { r = await fetch('api/ki', { method: 'POST', signal: opt.signal, headers: { 'content-type': 'application/json', authorization: `Bearer ${await account.token()}` }, body: JSON.stringify({ kind, ...args, images }) }); } catch (e) { throw opt.signal?.aborted ? { code: 'cancelled' } : { code: 'offline' }; }
  const v = await r.json().catch(() => null);
  if (!r.ok) throw { code: v?.code || (r.status === 413 ? 'gross' : 'server') };
  return v.result;
}
export async function scan(blobs, text, grade, signal, onText, doc = '') {
  const v = await ask('scan', { text, grade, doc, fixed: fixed(), ui: ui() }, blobs, { signal, onText });
  const s = (x, n) => typeof x === 'string' ? x.trim().slice(0, n) : '';
  const modules = (Array.isArray(v?.modules) ? v.modules : []).slice(0, 8).map(m => ({ title: s(m.title, 60), subject: s(m.subject, 30), lang: s(m.lang, 30), tongue: fixed() || (TONGUE[m.tongue] ? m.tongue : ''), level: Number.isInteger(m.level) && m.level > 0 && m.level < 11 ? m.level : 0, goal: s(m.goal, 200), stumble: s(m.stumble, 200), content: s(m.content, 1400) })).filter(m => m.title);
  if (!v?.ok || !modules.length) throw { code: 'leer' };
  return { title: s(v.title, 60) || modules[0].title, modules };
}
export async function items(m, grade, signal, onText) {
  m = { ...m, tongue: fixed() || m.tongue }; // die feste Wahl gilt auch für Themen, die vorher gelesen wurden
  const v = await ask('items', { m, grade }, [], { signal, onText, cache: false });
  const raw = Array.isArray(v) ? v : v?.items, list = clean(m.tongue && m.tongue !== 'de' && Array.isArray(raw) ? raw.map(o => ({ ...o, l: m.tongue })) : raw);
  if (list.length < 5) throw { code: 'invalid_json' };
  return list;
}
export const say = e => tx({ anmelden: 'Eigene Blätter gehen, sobald deine Eltern im Menü unter «Für Eltern» angemeldet sind.', tageslimit: 'Für heute sind genug neue Blätter gelesen. Morgen geht es weiter. Die fertigen Übungen gehen trotzdem.', offline: 'Keine Verbindung zum Internet. Die fertigen Übungen gehen trotzdem.', nicht_bereit: 'Blätter lesen ist noch nicht eingerichtet. Die fertigen Übungen gehen trotzdem.', not_granted: 'Ohne deine Erlaubnis kann ich das Blatt nicht lesen. Die fertigen Übungen gehen trotzdem.', sampling_disabled: 'Blätter lesen ist für dieses Konto ausgeschaltet. Die fertigen Übungen gehen trotzdem.', rate_limited: 'Gerade ist zu viel los. Versuch es in ein paar Minuten nochmals.', images_unavailable: 'Fotos gehen hier nicht. Tipp das Thema ein, unter «Datei oder Thema».', image_rejected: 'Mit diesem Bild klappt es nicht. Nimm ein anderes Foto.', kaputt: 'Diese Datei lässt sich nicht öffnen. Speichere sie nochmals oder fotografiere das Blatt.', gesperrt: 'Dieses PDF ist mit einem Passwort geschützt. Fotografiere das Blatt stattdessen.', alt: 'Das ist ein altes Word-Format (.doc). Speichere es als PDF oder .docx und versuch es nochmals.', format: 'Dieses Dateiformat kenne ich nicht. Es gehen PDF, Word (.docx), PowerPoint, OpenDocument, Text und Bilder.', gross: 'Diese Datei ist zu gross. Nimm nur die Seiten, die du üben willst.', scan: 'In dieser Datei stecken nur Bilder, und die kann ich hier nicht lesen. Tipp das Thema ein, unter «Datei oder Thema».', leer: 'Darauf habe ich keine Aufgaben gefunden. Nimm ein anderes Blatt, oder fotografiere es gerade und bei gutem Licht.', refused: 'Dazu kann ich keine Übung bauen. Probier ein anderes Thema.', invalid_json: 'Das Blatt hat sich verknittert. Versuch es nochmals.', session_expired: 'Du musst dich neu bei Claude anmelden.' }[e?.code] || 'Da ist etwas schiefgegangen. Versuch es nochmals.');
