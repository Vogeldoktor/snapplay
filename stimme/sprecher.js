// Spricht einen Satz mit Supertonic 3 auf der CPU und gibt ihn als MP3 zurück. Kein Aufruf nach aussen, keine Kosten pro Satz.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as ort from 'onnxruntime-node';
import { Mp3Encoder } from '@breezystack/lamejs';

const DIR = join(process.cwd(), 'stimme', 'modell'), json = f => JSON.parse(readFileSync(join(DIR, f), 'utf8'));
const TEMPO = .86, SCHRITTE = 8, RATE = 44100; // etwas langsamer als normal, damit Kinder mitkommen
const f32 = (a, d) => new ort.Tensor('float32', a, d);

let bereit;
const laden = () => bereit ||= (async () => {
  const opt = { intraOpNumThreads: 1, interOpNumThreads: 1 }, [dauer, text, bild, klang] = await Promise.all(['duration_predictor', 'text_encoder', 'vector_estimator', 'vocoder'].map(f => ort.InferenceSession.create(join(DIR, f + '.onnx'), opt)));
  const c = json('tts.json'), s = json('stimme.json'), t = x => f32(Float32Array.from(x.data.flat(Infinity)), x.dims);
  return { dauer, text, bild, klang, zeichen: json('unicode_indexer.json'), stil: t(s.style_ttl), stilDauer: t(s.style_dp), block: c.ae.base_chunk_size * c.ttl.chunk_compress_factor, tiefe: c.ttl.latent_dim * c.ttl.chunk_compress_factor };
})().catch(e => { bereit = null; throw e; });

// Rauschen aus dem Text abgeleitet: derselbe Satz klingt immer gleich
function rauschen(n, keim) {
  let a = 2166136261; for (const c of keim) a = Math.imul(a ^ c.charCodeAt(0), 16777619);
  const z = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  return Float32Array.from({ length: n }, () => Math.sqrt(-2 * Math.log(1 - z())) * Math.cos(2 * Math.PI * z()));
}

async function welle(satz, lang) {
  const m = await laden(), roh = `<${lang}>${/[.!?;:,]$/.test(satz) ? satz : satz + '.'}</${lang}>`.normalize('NFKD').replace(/[’‘´`]/g, "'").replace(/[–—‑]/g, '-');
  const ids = [...roh].map(c => m.zeichen[c.charCodeAt(0)] ?? -1).filter(i => i >= 0), text_ids = new ort.Tensor('int64', BigInt64Array.from(ids, BigInt), [1, ids.length]), text_mask = f32(new Float32Array(ids.length).fill(1), [1, 1, ids.length]);
  const sek = (await m.dauer.run({ text_ids, style_dp: m.stilDauer, text_mask })).duration.data[0] / TEMPO, lang_ = Math.floor(sek * RATE), n = Math.ceil(lang_ / m.block);
  const { text_emb } = await m.text.run({ text_ids, style_ttl: m.stil, text_mask }), latent_mask = f32(new Float32Array(n).fill(1), [1, 1, n]), total_step = f32(Float32Array.of(SCHRITTE), [1]);
  let x = f32(rauschen(m.tiefe * n, roh), [1, m.tiefe, n]);
  for (let i = 0; i < SCHRITTE; i++) x = (await m.bild.run({ noisy_latent: x, text_emb, style_ttl: m.stil, text_mask, latent_mask, total_step, current_step: f32(Float32Array.of(i), [1]) })).denoised_latent;
  return (await m.klang.run({ latent: x })).wav_tts.data.subarray(0, lang_);
}

// Stille am Rand kürzen, Lautheit angleichen, weich ein- und ausblenden
function fein(w) {
  let a = 0, b = w.length - 1; while (a < b && Math.abs(w[a]) < .008) a++; while (b > a && Math.abs(w[b]) < .008) b--;
  a = Math.max(0, a - 1300); b = Math.min(w.length, b + 5300); const o = w.slice(a, b); let e = 0, top = 0, k = 0;
  for (const v of o) { if (Math.abs(v) > .01) { e += v * v; k++; } top = Math.max(top, Math.abs(v)); }
  const g = Math.min(.12 / Math.sqrt(e / (k || 1) || 1), .89 / (top || 1)), r = 900;
  for (let i = 0; i < o.length; i++) o[i] *= g * Math.min(1, i / r, (o.length - 1 - i) / r);
  return o;
}

let reihe = Promise.resolve(); // einer nach dem anderen, sonst bremsen sich die Sätze gegenseitig
export function sprecher(satz, lang) {
  const p = reihe.then(async () => {
    const w = fein(await welle(satz, lang)), s = Int16Array.from(w, v => Math.max(-1, Math.min(1, v)) * 32767), enc = new Mp3Encoder(1, RATE, 64), out = [];
    for (let i = 0; i < s.length; i += 1152) out.push(Buffer.from(enc.encodeBuffer(s.subarray(i, i + 1152)))); out.push(Buffer.from(enc.flush()));
    return Buffer.concat(out);
  });
  reihe = p.catch(() => {}); return p;
}
