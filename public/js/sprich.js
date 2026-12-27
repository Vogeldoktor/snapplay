// Macht aus Schultext gesprochenen Text: Zahlen, Brüche, Rechenzeichen und Lücken so, wie eine Lehrperson sie vorliest.
// Läuft im Browser (Stimme des Geräts) und auf dem Server (api/stimme.js).
const D1 = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn'], D10 = ['', '', 'zwanzig', 'dreissig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig'];
const F1 = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'], F10 = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'septante', 'huitante', 'nonante'];
// k: es folgt noch etwas (hunderteins, aber einhundert)
function deZahl(n, k) {
  if (n < 20) return n === 1 && k ? 'ein' : D1[n];
  if (n < 100) return (n % 10 ? deZahl(n % 10, true) + 'und' : '') + D10[Math.floor(n / 10)];
  if (n < 1000) return deZahl(Math.floor(n / 100), true) + 'hundert' + (n % 100 ? deZahl(n % 100, k) : '');
  if (n < 1e6) return deZahl(Math.floor(n / 1000), true) + 'tausend' + (n % 1000 ? deZahl(n % 1000, k) : '');
  const m = Math.floor(n / 1e6); return (m === 1 ? 'eine Million' : deZahl(m, true) + ' Millionen') + (n % 1e6 ? ' ' + deZahl(n % 1e6, k) : '');
}
// Westschweizer Zählweise: septante, huitante, nonante
function frZahl(n) {
  if (n < 20) return F1[n];
  if (n < 100) return F10[Math.floor(n / 10)] + (n % 10 === 1 ? ' et un' : n % 10 ? '-' + F1[n % 10] : '');
  if (n < 1000) { const h = Math.floor(n / 100); return (h > 1 ? F1[h] + ' ' : '') + 'cent' + (h > 1 && !(n % 100) ? 's' : '') + (n % 100 ? ' ' + frZahl(n % 100) : ''); }
  if (n < 1e6) { const t = Math.floor(n / 1000); return (t > 1 ? frZahl(t).replace(/cents$/, 'cent') + ' ' : '') + 'mille' + (n % 1000 ? ' ' + frZahl(n % 1000) : ''); }
  const m = Math.floor(n / 1e6); return frZahl(m) + (m > 1 ? ' millions' : ' million') + (n % 1e6 ? ' ' + frZahl(n % 1e6) : '');
}
const deBruch = (a, b) => {
  const N = b === 2 ? (a === 1 ? 'Halb' : 'Halbe') : b === 3 ? 'Drittel' : b === 7 ? 'Siebtel' : b === 8 ? 'Achtel' : b < 20 ? D1[b] + 'tel' : deZahl(b) + 'stel';
  return a === 1 && b === 2 ? 'ein halb' : `${deZahl(a, true)} ${N[0].toUpperCase() + N.slice(1)}`;
};
const deOrd = n => ({ 1: 'erste', 3: 'dritte', 7: 'siebte', 8: 'achte' })[n] || deZahl(n) + (n < 20 ? 'te' : 'ste');
const frOrd = n => (n % 10 === 5 && n !== 15 ? frZahl(n) + 'u' : n % 10 === 9 ? frZahl(n).replace(/f$/, 'v') : frZahl(n).replace(/e$/, '')) + 'ième';
const frBruch = (a, b) => `${frZahl(a)} ${b === 2 ? 'demi' : b === 3 ? 'tiers' : b === 4 ? 'quart' : frOrd(b)}${a > 1 && b !== 3 ? 's' : ''}`;
const L = {
  de: { frage: 'Wie viel gibt', zahl: deZahl, bruch: deBruch, komma: ' Komma ', mal: ' mal ', durch: ' geteilt durch ', plus: ' plus ', minus: ' minus ', gleich: ' gleich ', gibt: ' gibt?', kleiner: ' kleiner als ', groesser: ' grösser als ', prozent: ' Prozent', grad: ' Grad', wurzel: 'Wurzel aus ', hoch: ' hoch ', luecke: ' Lücke ', oder: ' oder ', E: { km: 'Kilometer', cm: 'Zentimeter', mm: 'Millimeter', m: 'Meter', kg: 'Kilogramm', g: 'Gramm', dl: 'Deziliter', ml: 'Milliliter', l: 'Liter', min: 'Minuten', h: 'Stunden' } },
  fr: { frage: 'Combien font', zahl: frZahl, bruch: frBruch, komma: ' virgule ', mal: ' fois ', durch: ' divisé par ', plus: ' plus ', minus: ' moins ', gleich: ' égale ', gibt: ' égale combien ?', kleiner: ' plus petit que ', groesser: ' plus grand que ', prozent: ' pour cent', grad: ' degrés', wurzel: 'racine de ', hoch: ' puissance ', luecke: ', … ,', oder: ' ou ', E: { km: 'kilomètres', cm: 'centimètres', mm: 'millimètres', m: 'mètres', kg: 'kilos', g: 'grammes', dl: 'décilitres', ml: 'millilitres', l: 'litres', min: 'minutes', h: 'heures' } },
  it: { frage: 'Quanto fa', mal: ' per ', durch: ' diviso ', plus: ' più ', minus: ' meno ', gleich: ' uguale ', gibt: ' fa?', kleiner: ' minore di ', groesser: ' maggiore di ', prozent: ' per cento', grad: ' gradi', wurzel: 'radice di ', hoch: ' alla ', luecke: ', … ,', oder: ' o ' },
  en: { frage: 'What is', mal: ' times ', durch: ' divided by ', plus: ' plus ', minus: ' minus ', gleich: ' equals ', gibt: ' equals what?', kleiner: ' less than ', groesser: ' greater than ', prozent: ' percent', grad: ' degrees', wurzel: 'the square root of ', hoch: ' to the power of ', luecke: ', … ,', oder: ' or ' },
};
const HOCH = '⁰¹²³⁴⁵⁶⁷⁸⁹', TIEF = '₀₁₂₃₄₅₆₇₈₉';
export const SPRACHEN = Object.keys(L);
export function sprich(text, lang = 'de') {
  const T = L[lang] || L.de, z = T.zahl || (n => String(n));
  let s = String(text ?? '').normalize('NFC').replace(/\u00a0|\u202f/g, ' ').replace(/(\d)[’'](?=\d{3})/g, '$1').replace(/(\d) (?=\d{3}(?!\d))/g, '$1');
  const frage = T.frage && s.match(/^\s*([\d(][^=?!]*?)\s*=\s*(?:\?|…|_+)\s*$/); if (frage && !/\p{L}{2}/u.test(frage[1])) return `${T.frage} ${sprich(frage[1], lang)}${T === L.fr ? ' ' : ''}?`; // 7 · 8 = ? wird eine ganze Frage
  s = s.replace(/[₀-₉]/g, c => ` ${TIEF.indexOf(c)} `).replace(/([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, x => T.hoch + (x[0] === '⁻' ? T.minus : '') + [...x.replace('⁻', '')].map(c => HOCH.indexOf(c)).join('') + ' ');
  if (T === L.de) s = s.replace(/\bFr\.(?= ?\d)|(?<=\d ?)Fr\./g, 'Franken').replace(/(\d+)er(?=-\p{L})/gu, (x, n) => (n === '1' ? 'einser' : deZahl(+n) + 'er'))
    .replace(/(\b(?:am|vom|zum|dem|den|in der|aus der) )?\b(\d{1,2})\. (?=(Klasse|Gruppe|Stufe|Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember))/g, (x, vor = '', n) => `${vor}${deOrd(+n)}${vor ? 'n' : ''} `)
    .replace(/\b1 (?=\p{Lu}\p{Ll})/gu, 'ein ')
    .replace(/(?<![\d+·:=−-] ?)\b(1[1-9])(\d\d)\b(?! ?[\d+·:=−%-])/g, (x, a, b) => `${D1[a]}hundert${+b ? deZahl(+b) : ''}`);
  if (T === L.fr) s = s.replace(/\bFr\.(?= ?\d)|(?<=\d ?)Fr\./g, 'francs').replace(/\b1(er|re|ère)\b/g, (x, e) => e === 'er' ? 'premier' : 'première').replace(/\b(\d{1,3})(?:e|ème)\b/g, (x, n) => frOrd(+n));
  if (T.E) s = s.replace(/(\d) ?(km|cm|mm|kg|dl|ml|min|m|g|l|h)(?![\p{L}\d’'])/gu, (x, n, e) => `${n} ${T.E[e]}`);
  if (T.bruch) s = s.replace(/(\d+) ?[/⁄] ?(\d+)/g, (x, a, b) => +b > 1 && +b < 1000 ? T.bruch(+a, +b) : `${a}${T.durch}${b}`);
  s = s.replace(/√ ?/g, T.wurzel).replace(/[·×]|(?<=\d) ?\*(?= ?\d)/g, T.mal).replace(/(\d|\bx) ?[:÷] ?(?=\d)/g, `$1${T.durch}`)
    .replace(/(^|[\s(=])[−–-](?= ?[\dx])/g, `$1${T.minus}`).replace(/(?<=[\dx)] ?)[−–](?= ?[\d(x])/g, T.minus).replace(/−/g, T.minus).replace(/(?<=\d)-(?=\d)/g, T.minus).replace(/\+/g, T.plus)
    .replace(/=\s*(\?|…|_+|$)/g, T.gibt).replace(/=/g, T.gleich).replace(/</g, T.kleiner).replace(/>/g, T.groesser).replace(/ ?%/g, T.prozent).replace(/ ?° ?C?\b|°/g, T.grad)
    .replace(/_+|…|\.{3,}/g, T.luecke).replace(/(\p{L}{2,}) ?\/ ?(?=\p{L}{2,})/gu, `$1${T.oder}`);
  if (T.zahl) s = s.replace(/(\d+)[.,](\d+)/g, (x, a, b) => z(+a) + T.komma + (b.length < 3 && b[0] !== '0' && T === L.fr ? z(+b) : [...b].map(c => z(+c)).join(' '))).replace(/\d+(?=(\p{L}?))/gu, (x, n) => (x.length > 9 ? [...x].map(c => z(+c)).join(' ') : z(+x)) + (n ? ' ' : ''));
  if (T !== L.fr) s = s.replace(/ (?=[?:;])/g, '');
  return s.replace(/[()[\]{}«»„“”"|#*]/g, ' ').replace(/\s+/g, ' ').replace(/ ([.,!])/g, '$1').replace(/([,.])(?:\s*[,])+/g, '$1').replace(/^[\s,.]+/, '').trim();
}
