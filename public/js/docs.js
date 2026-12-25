// PDFs und Dokumente öffnen, alles auf dem Gerät. Ergebnis: Seitenbilder zum Anschauen und der Text dazu.
import { toImage } from './ai.js';
export const ACCEPT = 'application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.oasis.opendocument.text,application/rtf,text/plain,text/markdown,text/html,image/*,.pdf,.docx,.pptx,.odt,.rtf,.txt,.md,.html,.heic,.heif';
const fail = code => { throw { code }; };
const tidy = t => t.replace(/[ \t\u00a0]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();

let lib = null;
async function pdf(buf, max) {
  lib ||= import('../lib/pdf.min.js').then(m => { m.GlobalWorkerOptions.workerSrc = new URL('../lib/pdf.worker.min.js', import.meta.url).href; return m; });
  const L = await lib.catch(e => { lib = null; throw e; }), task = L.getDocument({ data: new Uint8Array(buf), isEvalSupported: false });
  let d; try { d = await task.promise; } catch (e) { fail(e?.name === 'PasswordException' ? 'gesperrt' : 'kaputt'); }
  const pages = [], text = [], n = Math.min(d.numPages, Math.max(max, 1));
  try {
    for (let i = 1; i <= (max ? n : Math.min(d.numPages, 10)); i++) {
      const p = await d.getPage(i), tc = await p.getTextContent(); text.push(tc.items.map(x => x.str + (x.hasEOL ? '\n' : ' ')).join(''));
      if (max) { const v = p.getViewport({ scale: 1 }), c = document.createElement('canvas'), w = p.getViewport({ scale: 1500 / Math.max(v.width, v.height) }); c.width = Math.round(w.width); c.height = Math.round(w.height); await p.render({ canvasContext: c.getContext('2d'), viewport: w, background: '#fff' }).promise; pages.push({ canvas: c, blob: await new Promise(r => c.toBlob(r, 'image/jpeg', .85)) }); }
      p.cleanup();
    }
  } finally { task.destroy(); }
  return { pages, text: tidy(text.join('\n\n')), total: d.numPages };
}

// Word, PowerPoint und LibreOffice sind ZIP-Dateien mit XML darin
async function unzip(buf) {
  const v = new DataView(buf), u8 = new Uint8Array(buf), out = new Map(); let e = buf.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) fail('kaputt');
  for (let i = 0, p = v.getUint32(e + 16, true), n = v.getUint16(e + 10, true); i < n && v.getUint32(p, true) === 0x02014b50; i++) {
    const how = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), full = v.getUint32(p + 24, true), nl = v.getUint16(p + 28, true), at = v.getUint32(p + 42, true), name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl)); p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    out.set(name, { full, read: async () => { if (full > 4e7) fail('gross'); const s = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), raw = u8.slice(s, s + size); return how === 0 ? raw : new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); } });
  }
  return out;
}
// XML zu Text: Absätze werden Zeilen, Tabellenzellen mit | getrennt
function plain(xml) {
  let o = ''; const walk = n => { if (n.nodeType === 3) { if (/^(t|p|h|span|a)$/.test(n.parentNode.localName)) o += n.data; return; } const k = n.localName; if (k === 'del' || k === 'tracked-changes' || k === 'Fallback') return; if (k === 'tab') o += ' '; if (k === 'br' || k === 'line-break') o += '\n'; if (k === 's') o += ' '; for (const c of n.childNodes) walk(c); if (k === 'p' || k === 'h' || k === 'tr' || k === 'table-row') o += '\n'; if (k === 'tc' || k === 'table-cell') o = o.trimEnd() + ' | '; };
  walk(new DOMParser().parseFromString(xml, 'application/xml').documentElement); return o;
}
async function office(buf, max) {
  const z = await unzip(buf), names = [...z.keys()], str = async n => new TextDecoder().decode(await z.get(n).read()), num = n => +(n.match(/(\d+)\.xml$/)?.[1] || 0);
  const xml = z.has('word/document.xml') ? ['word/document.xml'] : z.has('content.xml') ? ['content.xml'] : names.filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => num(a) - num(b)); if (!xml.length) fail('format');
  const text = []; for (const n of xml) text.push(plain(await str(n))); const pages = [];
  for (const n of names.filter(n => /^(word\/media|ppt\/media|Pictures)\/.+\.(png|jpe?g|webp|gif)$/i.test(n) && z.get(n).full > 8000)) { if (pages.length >= max) break; try { const i = await toImage(new File([await z.get(n).read()], n)); if (Math.min(i.canvas.width, i.canvas.height) > 150) pages.push(i); } catch { /* Bild nicht lesbar */ } }
  return { pages, text: tidy(text.join('\n\n')) };
}
function rtf(s) {
  let g; do { g = s; s = s.replace(/\{\\(?:\*|fonttbl|colortbl|stylesheet|info|pict)[^{}]*\}/g, '').replace(/\{((?!\\(?:\*|fonttbl|colortbl|stylesheet|info|pict))[^{}]*)\}/g, '$1'); } while (s !== g);
  return s.replace(/\\par[d]?\b ?/g, m => m.startsWith('\\pard') ? '' : '\n').replace(/\\(?:line|row)\b ?/g, '\n').replace(/\\(?:tab|cell)\b ?/g, ' | ').replace(/\\u(-?\d+) ?(?:\\'[0-9a-f]{2}|\?)?/g, (_, n) => String.fromCharCode((+n + 65536) % 65536)).replace(/\\'([0-9a-f]{2})/g, (_, h) => new TextDecoder('windows-1252').decode(new Uint8Array([parseInt(h, 16)]))).replace(/\\[a-z]+-?\d* ?/g, '').replace(/[{}]/g, '');
}
const decode = buf => { const u = new Uint8Array(buf); if (u[0] === 255 && u[1] === 254) return new TextDecoder('utf-16le').decode(u); try { return new TextDecoder('utf-8', { fatal: true }).decode(u); } catch { return new TextDecoder('windows-1252').decode(u); } };

// Android liefert manchmal weder Endung noch Typ. Darum entscheidet der Anfang der Datei.
export async function open(file, max) {
  if (file.size > 6e7) fail('gross');
  if (/^image\//.test(file.type) || /\.(jpe?g|png|webp|gif|hei[cf]|bmp)$/i.test(file.name)) return { pages: [await toImage(file)], text: '' };
  const buf = await file.arrayBuffer(), h = String.fromCharCode(...new Uint8Array(buf.slice(0, 1024)));
  if (h.includes('%PDF-')) return pdf(buf, max);
  if (h.startsWith('PK')) return office(buf, max);
  if (h.startsWith('{\\rtf')) return { pages: [], text: tidy(rtf(decode(buf))) };
  if (/^(\xff\xd8|\x89PNG|GIF8|RIFF)/.test(h) || /^.{4}ftyp(hei|mif|msf)/s.test(h)) return { pages: [await toImage(new File([buf], file.name + '.heic', { type: file.type }))], text: '' };
  if (h.startsWith('\xd0\xcf\x11\xe0')) fail('alt');
  const t = decode(buf); if (/\0/.test(t.slice(0, 2000))) fail('format');
  if (/\.html?$/i.test(file.name) || /html/.test(file.type)) { const d = new DOMParser().parseFromString(t.replace(/<\/(p|div|li|h\d|tr)>|<br\s*\/?>/gi, '$&\n'), 'text/html'); d.querySelectorAll('script,style').forEach(x => x.remove()); return { pages: [], text: tidy(d.body.textContent) }; }
  return { pages: [], text: tidy(t) };
}
