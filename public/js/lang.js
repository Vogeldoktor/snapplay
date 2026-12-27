// Sprache der App. Texte stehen im Code auf Deutsch, die französische Fassung steht in fr.js. Fehlt dort ein Satz, bleibt er deutsch.
// S.lang ist '' (Anweisungen folgen dem Blatt, Menüs dem Gerät), 'de' oder 'fr' (alles fest in dieser Sprache).
import { S } from './store.js';
import FR from './fr.js';
const HARD = /^(de|fr)$/, device = () => (navigator.languages || [navigator.language]).map(l => String(l).slice(0, 2)).find(l => HARD.test(l)) || 'de';
export const fixed = () => HARD.test(S.lang) ? S.lang : '';
export const ui = () => fixed() || device();
export let lang = ui();
export const setLang = l => { lang = l; document.documentElement.lang = l === 'fr' ? 'fr-CH' : 'de-CH'; };
// Sprache für einen Flug: die feste Wahl, sonst die Sprache, in der die meisten Aufgaben gestellt sind
export function langOf(m) {
  if (fixed()) return fixed(); const L = m.items || []; if (!L.length) return HARD.test(m.tongue) ? m.tongue : ui();
  const n = f => L.filter(f).length, fr = n(o => o.l === 'fr'), de = n(o => !o.l || o.l === 'de'); return fr + de < L.length / 2 ? ui() : fr > de ? 'fr' : 'de';
}
// Vor ? ! : ; und in « » steht im Französischen ein Leerzeichen, an dem die Zeile nicht umbrechen darf
const tight = s => s.replace(/ (?=[?!:;»])/g, '\u00a0').replace(/« /g, '«\u00a0');
// tx('Zurück') oder tx`Noch ${n} zu finden`. Der Schlüssel in fr.js heisst dann 'Noch {0} zu finden'
export function tx(s, ...v) {
  const key = Array.isArray(s) ? s.reduce((a, b, i) => a + `{${i - 1}}` + b) : String(s ?? '');
  return (lang === 'fr' && Object.hasOwn(FR, key) ? tight(FR[key]) : key).replace(/\{(\d)\}/g, (x, i) => i in v ? v[i] : x);
}
