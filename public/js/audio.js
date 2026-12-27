// Klang ohne Dateien: Geräusche, Rufe der Wesen und Vorlesen. Die Musik steht in music.js.
import { band, lageFor } from './music.js';
let ac, out, B, world = 'tiefsee', lage = 'entdecken', art = 'an', timer; export let muted = false; export { lageFor };
export function start() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } out = ac.createGain(); out.gain.value = muted ? 0 : .5; const c = ac.createDynamicsCompressor(); out.connect(c).connect(ac.destination); B = band(ac, out); B.art(art, 0); B.welt(world, ac.currentTime); B.stimmung(lage, ac.currentTime); } if (ac.state === 'suspended') ac.resume().catch(() => {}); if (!timer) timer = setInterval(() => { if (ac.state === 'running' && !muted) B.plan(ac.currentTime, ac.currentTime + .3); }, 80); }
export function mute(m) { muted = m; if (out) out.gain.setTargetAtTime(m ? 0 : .5, ac.currentTime, .05); }
const now = () => ac.currentTime;
// Solange vorgelesen wird, tritt die Musik zurück. Eine Stimme von aussen meldet sich mit dem Ereignis sp:voice
const leise = on => { if (B) B.leise(on, now()); }; addEventListener('sp:voice', e => leise(!!e.detail?.on));
export const setWorld = w => { world = w.id; B?.welt(world, now()); };
// Was gerade geschieht: entdecken, atmen, rechnen, lesen, staunen (siehe LAGEN in music.js)
export const mood = (l, vorn) => { lage = l; B?.stimmung(l, now(), vorn); };
export const setMusic = a => { art = a || 'an'; B?.art(art, now()); };
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume().catch(() => {}); });
const hz = m => 440 * 2 ** ((m - 69) / 12);
function tone(f, t, len, vol, type = 'sine', dest = out, to) { const o = ac.createOscillator(), g = ac.createGain(), l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = type === 'sine' ? 6000 : 1700; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(l).connect(g).connect(dest); o.start(t); o.stop(t + len + .05); }
function noise(t, len, vol, f0, f1, q = 1) { const b = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f).connect(g).connect(out); s.start(t); }
const at = f => (...a) => { if (ac && !muted && ac.state === 'running') f(ac.currentTime, ...a); };
export const sfx = {
  tap: at(t => noise(t, .05, .25, 2600, 1400, 2)), fold: at(t => { noise(t, .22, .5, 1400, 4200, .8); noise(t + .1, .08, .3, 5000, 2500, 2); }),
  ok: at((t, n = 0) => [n, n + 1].forEach((k, i) => tone(B.ton(k), t + i * .08, .6, .16, 'triangle'))),
  // Richtige Antwort: der nächste Takt der Weltmelodie
  takt: at(t => B.takt(t)),
  no: at(t => { noise(t, .22, .14, 700, 300, .7); tone(233, t, .22, .12); tone(196, t + .13, .34, .12); }), whoosh: at(t => noise(t, .5, .32, 300, 2400, .8)), pick: at((t, n = 0) => tone(B.ton(n), t, .3, .13, 'triangle')),
  crumple: at(t => { for (let i = 0; i < 7; i++) noise(t + i * .05 + Math.random() * .03, .07, .42, 1500 + Math.random() * 3000, 900, 2); }), win: at(t => { [0, 1, 2, 3, 4].forEach((k, i) => tone(B.ton(k), t + i * .11, .9, .15, 'triangle')); }),
};
// Rufe der Bewohner
const CALL = {
  wal: t => { tone(180, t, 1.5, .3, 'sine', out, 420); tone(420, t + 1.2, 1.4, .25, 'sine', out, 150); }, blub: t => [0, .12, .22].forEach((d, i) => tone(300 + i * 160, t + d, .12, .25, 'sine', out, 700 + i * 200)), glas: t => [0, 4, 7, 12].forEach((k, i) => tone(hz(84 + k), t + i * .06, .8, .14)),
  brumm: t => { tone(110, t, .7, .35, 'sawtooth', out, 75); tone(165, t + .1, .5, .15, 'triangle', out, 110); }, bruell: t => { noise(t, 1.1, .7, 260, 130, .8); tone(150, t, 1.1, .45, 'sawtooth', out, 55); }, meck: t => { for (let i = 0; i < 6; i++) tone(430, t + i * .07, .06, .25, 'sawtooth', out, 380); }, miau: t => { tone(480, t, .22, .25, 'triangle', out, 820); tone(820, t + .2, .4, .25, 'triangle', out, 420); },
  ruf: t => { tone(1500, t, .3, .16, 'triangle', out, 950); tone(1400, t + .34, .4, .14, 'triangle', out, 800); }, gong: t => { tone(196, t, 2, .4); tone(294, t, 1.6, .2); tone(523, t, .9, .1); }, puff: t => noise(t, .9, .5, 500, 220, .6), pfiff: t => { tone(2300, t, .14, .2, 'sine', out, 2700); tone(2300, t + .2, .14, .2, 'sine', out, 2700); }, funk: t => { noise(t, .12, .2, 2600, 2600, 4); [880, 880, 1175].forEach((f, i) => tone(f, t + .1 + i * .13, .08, .16, 'square')); }, bimm: t => [0, .35].forEach(d => { tone(988, t + d, .6, .22); tone(1976, t + d, .3, .08); }),
};
export const call = at((t, k) => (CALL[k] || CALL.glas)(t));
sfx.wow = at(t => { [0, 1, 2, 3].forEach((k, i) => tone(B.ton(k) / 2, t + i * .09, 2.4, .2, 'triangle')); noise(t, 1.6, .3, 200, 3000, .6); tone(55, t, 1.8, .5, 'sine', out, 38); });
sfx.bang = at(t => { noise(t, .7, .28, 900, 160, .5); });
// Vorlesen für alle, die noch langsam lesen
const syn = window.speechSynthesis; let wach, spricht;
const TON = { de: ['de-DE', 'de-CH', ' mal ', '$1 geteilt durch $2', ' minus ', ' gibt?', ' Lücke '], fr: ['fr-FR', 'fr-CH', ' fois ', '$1 divisé par $2', ' moins ', ' égale ?', ', … ,'], it: ['it-IT', 'it-CH', ' per ', '$1 diviso $2', ' meno ', ' fa?', ', … ,'], en: ['en-GB', 'en-US', ' times ', '$1 divided by $2', ' minus ', ' equals?', ', … ,'] };
export function speak(text, lang = 'de') {
  if (!syn || muted) return;
  try {
    syn.cancel(); leise(false); const T = TON[lang] || TON.de, u = new SpeechSynthesisUtterance(String(text).replace(/·/g, T[2]).replace(/(\d) ?: ?(\d)/g, T[3]).replace(/[−–](?= ?\d)/g, T[4]).replace(/=\s*(\?|…|$)/, T[5]).replace(/_+|…/g, T[6])); u.lang = T[0]; u.rate = .92;
    const v = syn.getVoices().filter(v => v.lang.startsWith(T[0].slice(0, 2))); u.voice = v.find(v => v.lang === T[1]) || v[0] || null; if (!v.length && lang !== 'de' && syn.getVoices().length) return; spricht = u; u.onend = u.onerror = () => { if (spricht === u) leise(false); }; clearTimeout(wach); leise(true); wach = setTimeout(leise, 3000 + u.text.length * 110, false); syn.speak(u);
  } catch { /* Gerät ohne Stimme */ }
}
export const hush = () => { try { syn?.cancel(); leise(false); } catch { /* egal */ } };
