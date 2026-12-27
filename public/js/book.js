// Album: Bewohner mit echten Fakten, Logbuch der Geschichte, eigener Flieger.
import { WORLDS } from './worlds.js';
import { PLACES } from './places.js';
import { picture } from './backdrop.js';
import { FIGURES } from './figures.js';
import { S, save } from './store.js';
import { el } from './games.js';
import { tx } from './lang.js';
import { skin } from './paper.js';

// Das Logbuch von M.: jeder Flug bringt eine Seite. Nach allen zwanzig kommt die letzte.
export const LOG = {
  tiefsee: ['Falls das jemand findet: Ich bin M., vierzehn Jahre alt, und ich habe heute mein Aufgabenblatt weggeworfen. Es ist mir nachgeschwommen.', 'Hinter dem Walgerippe steht eine Tür. Dahinter ist mein altes Klassenzimmer, nur unter Wasser. An der Tafel steht noch die Aufgabe, bei der ich aufgegeben habe.', 'Die Quallen leuchten heller, wenn man etwas ausprobiert. Auch wenn es falsch ist. Ich habe es dreimal geprüft.', 'Ganz unten lag ein Papierknäuel, gross wie ein Auto. Ich kenne die Handschrift darauf. Es ist meine.'],
  orbit: ['Die Treppe führt nach oben, bis man wieder unten ist. Wer so etwas baut, muss sich verrechnet haben. Es ist die schönste Treppe, die ich kenne.', 'Funkspruch um 3:14 Uhr: «Frage nicht verstanden, bitte wiederholen.» Ich habe geantwortet, dass ich sie auch nicht verstehe. Danach klang die Stimme richtig freundlich.', 'Ich weiss jetzt, wovon der Knüll wächst. Nicht von Fehlern. Er wächst, wenn man das Blatt danach zerknüllt.', 'Vom Ringplaneten aus sieht mein Fehler sehr klein aus. Ich habe trotzdem nochmals nachgerechnet. Es war ein Vorzeichen.'],
  urzeit: ['Hier schweben Berge. Offenbar hat ihnen niemand gesagt, dass das nicht geht.', 'Ein Triceratops hat das Matheheft aus meinem Rucksack gezogen. Er hat es nicht gefressen. Er hat darin geblättert.', 'Als man das Iguanodon ausgrub, setzte man ihm den Daumen auf die Nase. Jahrzehntelang. Heute steht im Museum die verbesserte Fassung, und niemand lacht über die erste.', 'Der Knüll hat mich angeschaut. Er hat gezittert. Ich glaube, er hat mehr Angst vor mir als ich vor ihm.'],
  gipfel: ['Der Fluss fliegt hier einen Looping. Ich bin ihm zweimal gefolgt und kam beide Male früher an, als ich losgeflogen war.', 'In dem Haus mit den Ballonen wohnt niemand. Auf dem Tisch liegen Blätter voller Radierspuren. Kein einziges ist zerknüllt.', 'Über mir hängen Berge mit der Spitze nach unten. Von dort oben gesehen fliege ich kopfüber.', 'Ich habe die Lawine glatt gestrichen. Es war mein Blatt aus der achten Klasse. Die Lösung stand schon halb da. Ich hatte nur zu früh aufgehört.'],
  nacht: ['Eine Stadt, die sich über sich selbst faltet. In jedem gelben Fenster sitzt jemand und weiss gerade nicht weiter. Ich habe gewinkt. Viele haben zurückgewinkt.', 'Die Katze kennt den Weg und verrät nichts. Ich mag das an ihr.', 'Ich schreibe jetzt selbst Aufgaben. Keine gemeinen. Solche, bei denen man merkt, dass man etwas kann.', 'Schau dir die Schrift auf deinem nächsten Arbeitsblatt gut an. Mehr verrate ich nicht.'],
};
export const LAST = 'Die Schrift kam dir schon die ganze Zeit bekannt vor. M. ist längst erwachsen. M. schreibt die Blätter, die du nach Hause bringst, und hofft jedes Mal, dass keines zerknüllt wird.';
export const pages = id => Math.min(4, S.flights[id] || 0);
export const allPages = () => WORLDS.reduce((n, w) => n + pages(w.id), 0);

export const TRAILS = [[null, 'Weltfarbe', 0], ['#ffffff', 'Kreide', 1], [['#ff4f8a', '#ffd23f'], 'Zuckerwatte', 3], [['#38e0ff', '#b06bff'], 'Neon', 6], [['#7dff8a', '#38e0c8'], 'Nordlicht', 10], [['#ffb400', '#ff3d1f'], 'Lava', 15]];
export const total = () => Object.values(S.flights).reduce((a, b) => a + b, 0);

// Bild eines Wesens; bei Vögeln das erste Feld des Bilderbogens
const bild = (w, k) => { const p = PLACES[w][k]?.[0], i = el('i', 'bild'); if (!p?.f) return ''; i.style.backgroundImage = `url(${picture([].concat(p.f)[0])})`; if (p.atlas) { i.style.backgroundSize = `${p.atlas[0] * 100}% ${p.atlas[1] * 100}%`; i.style.backgroundPosition = '0 0'; } return i; };
export function album(tab, { back, figures }) {
  const box = el('div', 'sheet album'), head = el('div', 'seg'), body = el('div', 'alb'), met = WORLDS.reduce((n, w) => n + w.life.filter(l => S.met[w.id + '/' + l.k]).length, 0), all = WORLDS.reduce((n, w) => n + w.life.length, 0), n = allPages();
  const views = {
    tiere: () => { body.append(el('p', 'note', tx('Tipp auf der Startseite ein Wesen an, dann steht es hier.'))); for (const w of WORLDS) { const f = S.flights[w.id] || 0; body.append(el('h3', '', tx(w.name))); const L = el('ul', 'zoo'); for (const l of w.life) { const has = S.met[w.id + '/' + l.k], li = el('li', has ? 'has' : ''); li.style.setProperty('--c', w.accent); li.append(has ? bild(w.id, l.k) : '', el('b', '', has || l.after <= f ? tx(l.name) : '? ? ?'), el('span', '', has ? tx(l.fact) : l.after <= f ? tx('Wohnt schon hier. Noch nicht angetippt.') : tx`Zieht nach ${l.after} ${l.after === 1 ? tx('Flug') : tx('Flügen')} ein.`)); L.append(li); } body.append(L); } },
    logbuch: () => { if (!n) body.append(el('p', '', tx('Noch leer. Nach jedem Flug findest du eine Seite, die jemand vor dir geschrieben hat.'))); for (const w of WORLDS) { const k = pages(w.id); if (!n) break; body.append(el('h3', '', tx`${tx(w.name)}, ${k} von 4`)); LOG[w.id].slice(0, k).forEach(t => body.append(el('p', 'page', tx(t)))); } if (n === 20) body.append(el('h3', '', tx('Letzte Seite')), el('p', 'page', tx(LAST))); },
    figuren: () => { body.append(el('p', '', tx`${S.figs.length} von ${FIGURES.length} Figuren gefaltet, ${Object.keys(S.gold).length} von ${WORLDS.length} Welten vergoldet.`), el('p', 'note', tx('Gold gibt es für einen Meisterflug mit höchstens zwei Fehlern.'))); const b = el('button', 'btn', tx('Figuren ansehen')); b.onclick = figures; body.append(b); },
  };
  const names = { tiere: tx`Wesen ${met}/${all}`, logbuch: tx`Logbuch ${n}/20`, figuren: tx`Figuren ${S.figs.length}/${FIGURES.length}` };
  const show = t => { body.replaceChildren(); views[t](); body.scrollTop = 0;[...head.children].forEach(b => b.classList.toggle('on', b.dataset.t === t)); };
  for (const t in views) { const b = el('button', '', names[t]); b.dataset.t = t; b.onclick = () => show(t); head.append(b); }
  const go = el('button', 'btn alt', tx('Zurück')); go.onclick = back; box.append(head, body, go); show(tab || 'tiere'); return box;
}

// Eigener Flieger: mit dem Finger auf das Blatt malen, das später fliegt
export function studio({ back, changed, trail }) {
  const box = el('div', 'sheet studio'), cv = el('canvas'), g = cv.getContext('2d'); cv.width = 362; cv.height = 512; cv.setAttribute('aria-label', tx('Malfläche für deinen Flieger')); if (skin.img) g.drawImage(skin.img, 0, 0, 362, 512);
  const cols = ['#ff3d5a', '#ff9f1c', '#ffd23f', '#2ec27e', '#28c7e8', '#3f6bff', '#a04bff', '#14161c', '#ffffff'], pal = el('div', 'pal'); let col = cols[0], last = null, mode = 0;
  const names = [tx('Rot'), tx('Orange'), tx('Gelb'), tx('Grün'), tx('Türkis'), tx('Blau'), tx('Violett'), tx('Schwarz'), tx('Weiss')]; cols.forEach((c, i) => { const b = el('button', i ? '' : 'on'); b.style.background = c; b.setAttribute('aria-label', names[i]); b.onclick = () => { col = c; [...pal.children].forEach(x => x.classList.toggle('on', x === b)); }; pal.append(b); });
  const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 362, (e.clientY - r.top) / r.height * 512]; };
  const dot = (a, b) => { for (const m of mode ? [0, 1] : [0]) { const X = x => m ? 362 - x : x; g.strokeStyle = col; g.lineWidth = 20; g.lineCap = 'round'; g.beginPath(); g.moveTo(X(a[0]), a[1]); g.lineTo(X(b[0]) + .01, b[1]); g.stroke(); } };
  cv.onpointerdown = e => { cv.setPointerCapture?.(e.pointerId); last = at(e); dot(last, last); }; cv.onpointermove = e => { if (!last) return; const p = at(e); dot(last, p); last = p; }; cv.onpointerup = cv.onpointercancel = () => { if (last) store(); last = null; };
  const store = () => { S.paint = cv.toDataURL('image/png'); save(); loadSkin().then(changed); };
  const row = el('div', 'acts'), mir = el('button', 'btn alt', tx('Spiegeln: aus')), clr = el('button', 'btn alt', tx('Neues Blatt')), ok = el('button', 'btn', tx('Fertig')); mir.onclick = () => { mode = 1 - mode; mir.textContent = mode ? tx('Spiegeln: an') : tx('Spiegeln: aus'); }; clr.onclick = () => { g.clearRect(0, 0, 362, 512); S.paint = ''; save(); skin.img = null; changed(); }; ok.onclick = back; row.append(mir, clr, ok);
  const tr = el('div', 'trs'), have = total(); TRAILS.forEach(([c, name, need], i) => { const b = el('button', S.trail === i ? 'on' : ''), s = el('i'); s.style.background = Array.isArray(c) ? `linear-gradient(90deg,${c.join()})` : c || 'var(--accent)'; b.append(s, el('span', '', need > have ? tx`ab ${need} Flügen` : tx(name))); b.disabled = need > have; b.onclick = () => { S.trail = i; save(); trail(c); [...tr.children].forEach(x => x.classList.toggle('on', x === b)); }; tr.append(b); });
  const wrap = el('div', 'paint'); wrap.append(cv, pal); box.append(el('h2', '', tx('Dein Flieger')), wrap, el('b', '', tx('Leuchtspur')), tr, row); return box;
}
export const loadSkin = () => new Promise(r => { if (!S.paint) { skin.img = null; return r(); } const i = new Image(); i.onload = () => { skin.img = i; r(); }; i.onerror = () => r(); i.src = S.paint; });
