import { Engine, calm } from './engine.js';
import { WORLDS } from './worlds.js';
import { FIGURES, figure } from './figures.js';
import { worksheet, photoSheet } from './paper.js';
import { PACKS, packsFor, clean, shuffle, TRI } from './packs.js';
import { GAMES, direct, el, knullMesh, filled, rods } from './games.js';
import { album, studio, loadSkin, LOG, LAST, TRAILS, pages, allPages } from './book.js';
import { open, ACCEPT } from './docs.js';
import { S, save, learn, due, flown, trip, pack, unpack } from './store.js';
import { tx, lang, setLang, ui, fixed, langOf } from './lang.js';
import * as audio from './audio.js';
import * as ai from './ai.js';
import * as account from './account.js';
import { THREE, mat } from './geo.js';
const { sfx } = audio, app = document.getElementById('app'), $ = s => app.querySelector(s), live = t => document.getElementById('live').textContent = t;
const I = { doc: '<path d="M6 3h8l5 5v13H6zM14 3v5h5M9 13h7M9 17h5"/>', cam: '<path d="M3 8h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="13.5" r="3.7"/>', go: '<path d="M4 12h15M13 6l6 6-6 6"/>', l: '<path d="M15 5l-7 7 7 7"/>', r: '<path d="M9 5l7 7-7 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', on: '<path d="M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 010 7M19 6a9 9 0 010 12"/>', off: '<path d="M4 9v6h4l5 4V5L8 9zM17 9.5l5 5M22 9.5l-5 5"/>', fig: '<path d="M2 15l10-11 10 11-10-3zM12 12v8"/>', gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>', tip: '<path d="M9 18h6M10 21h4M8.5 14.5a6 6 0 117 0V16h-7z"/>', brush: '<path d="M4 20c3 0 5-1 5-4 0-1.500-1.200-2.500-2.500-2.500C4 13.500 4.5 17 4 20zM9 14L19 3l2 2L11 16"/>', skip: '<path d="M5 5l8 7-8 7zM18 5v14"/>' };
Object.assign(I, { menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', play: '<path d="M7 4.5l12 7.5-12 7.5z"/>', world: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c5 5 5 12 0 17M12 3.5c-5 5-5 12 0 17"/>', home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>' });
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
const ib = (k, label, f) => { const b = el('button', 'ico'); b.innerHTML = svg(k); b.setAttribute('aria-label', label); b.title = label; b.onclick = f; return b; };
const btn = (t, f, cls = 'btn', icon) => { const b = el('button', cls); if (icon) b.innerHTML = svg(icon); b.append(t); b.onclick = f; return b; };
let E, epoch = 0, sweep = null, atHome = false; // Jede Ansicht beginnt mit bump() in der Sprache der Menüs. Was zu einem Blatt gehört, gibt dessen Sprache mit
const bump = (l = ui()) => { setLang(l); atHome = false; sweep?.(); sweep = null; return ++epoch; }; const wait = ms => new Promise(r => setTimeout(r, ms));
const show = (cls, ...kids) => { const s = el('section', 'scr ' + cls); s.append(...kids.filter(Boolean)); app.replaceChildren(s); return s; };
// Das X oben rechts, ein Tipp neben das Blatt oder Escape gehen zurück. Der Tipp daneben zählt nicht beim Doppeltipp, der das Blatt geöffnet hat, und nicht, wenn er nur ein Eingabefeld verlässt
const closable = (s, back) => {
  const t0 = performance.now(); let armed = false;
  s.onpointerdown = e => { armed = e.target === s && performance.now() - t0 > 450 && !document.activeElement?.matches('input'); };
  s.onclick = e => { if (armed && e.target === s) { armed = false; sfx.tap(); back(); } }; s.back = back;
  const z = el('div', 'zu'); z.append(ib('x', tx('Schliessen'), back)); s.prepend(z); return s;
};
addEventListener('keydown', e => { if (e.key === 'Escape' && !e.repeat && !wipe.classList.contains('on')) app.firstElementChild?.back?.(); });
let extra = null; const clearExtra = () => { if (extra) { extra.off?.(); E.drop(extra.o); extra = null; } };
// ---- Welt wechseln: das Papier klappt wie eine Ziehharmonika zu und wieder auf
const wipe = document.getElementById('wipe'); for (let i = 0; i < 6; i++) { const s = el('i'); s.style.transitionDelay = i * 35 + 'ms'; wipe.append(s); }
async function fold(mid) { if (calm) { mid(); return; } wipe.classList.add('on'); void wipe.offsetWidth; wipe.classList.add('shut'); sfx.fold(); await wait(520); mid(); await wait(60); wipe.classList.remove('shut'); await wait(520); wipe.classList.remove('on'); }
// Jeden Tag schaut ein Bewohner vorbei, der noch nicht eingezogen ist
const dayNo = () => { const d = new Date(); return Math.floor((d - d.getTimezoneOffset() * 6e4) / 864e5); };
const guestOf = w => { const n = S.flights[w.id] || 0, L = w.life.map((l, i) => i).filter(i => w.life[i].after > n); return L.length ? L[(dayNo() + WORLDS.indexOf(w)) % L.length] : -1; };
function dress(id) { const w = WORLDS.find(x => x.id === id) || WORLDS[0]; E.setWorld(w.id, { flights: S.flights[w.id] || 0, guest: guestOf(w) }); E.env.visible = E.far.visible = E.zoo.visible = true; const r = document.documentElement.style; r.setProperty('--accent', w.accent); r.setProperty('--on', w.accentInk); r.setProperty('--paper', w.paper); r.setProperty('--ink', w.ink); r.setProperty('--disp', w.font); audio.setWorld(w); S.world = w.id; save(); return w; }
const oops = e => { setLang(ui()); home(ai.say(e)); };
const sheetFor = m => worksheet(m.title, m.items.slice(0, 15).map(o => o.q), E.world.accent);

// ---- Einstieg: ein Blatt, drei Knicke
async function intro() {
  E.setWorld('tiefsee', { flights: 0 }); E.blank('#d9d2c2'); E.auto = false; const P = E.plane.obj; E.plane.fold(0); P.scale.setScalar(1); P.position.set(0, 1.75, 0); E.camera([0, 1.4, 6], [0, 1.2, 0]); E.camP.set(0, 1.4, 6); E.camL.set(0, 1.2, 0); E.wantSpeed = 0;
  let turn = 1.5708, want = 0, cur = 0; const f = (dt, t) => { cur += (want - cur) * (1 - Math.exp(-3.2 * dt)); E.plane.fold(cur); P.rotation.set(turn - .1 - cur * .55, calm ? 0 : Math.sin(t * .7) * .12 + cur * .5, 0); }; E.ticks.add(f);
  const say = el('p'), s = show('intro', say), skip = el('button', 'skip', tx('Überspringen')); s.append(skip); let out = false; skip.onclick = e => { e.stopPropagation(); out = true; s.click(); };
  const tap = () => new Promise(r => s.onclick = r); const line = t => { say.textContent = t; say.style.animation = 'none'; void say.offsetWidth; say.style.animation = ''; };
  s.tabIndex = 0; s.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') s.click(); };
  for (const [t, w] of [[tx('Das ist ein Aufgabenblatt. Tipp es an.'), .3], [tx('Die meisten sehen darin nur Arbeit.'), .6], [tx('Aber es will fliegen.'), 1]]) { line(t); await tap(); audio.start(); if (out) break; want = w; sfx.fold(); await wait(250); }
  if (!out) { line(''); await wait(calm ? 100 : 900); } want = cur = 1; sfx.whoosh();
  await fold(() => { E.ticks.delete(f); E.plane.fold(1); E.pos.set(0, -2, 5); E.auto = true; dress('tiefsee'); S.intro = true; save(); gradePick(true); });
}
// Jede Stufe trägt beide Zählweisen: «2. Klasse» und «4H» (HarmoS, zählt den Kindergarten mit und endet mit 11H)
const grades = pick => {
  const g = el('div', 'grades');
  for (let i = 1; i <= 10; i++) { const b = el('button', S.grade === i ? 'on' : ''); b.setAttribute('aria-pressed', S.grade === i); b.append(el('span', '', lang === 'fr' ? i < 10 ? `${i + 2}e année` : 'ensuite' : `${i}. Klasse`), ' ', el('b', '', i < 10 ? `${i + 2}H` : tx('nach 11H'))); b.onclick = () => { S.grade = i; [...g.children].forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); pick(i); }; g.append(b); }
  return g;
};
const gradeHelp = () => el('p', 'note', tx('4H, 4P und 4e sind die 2. Klasse. Die 1. Sek ist die 7. Klasse.'));
function gradePick(first) {
  setLang(ui());   const g = grades(i => { if (first) S.len = i < 4 ? 4 : 6; save(); sfx.ok(); home(); }), c = el('div', 'sheet'), h = el('h2', '', tx('In welcher Klasse bist du?')), other = el('p', 'note', tx('Tu es en quelle année ?')); other.lang = lang === 'fr' ? 'de' : 'fr';
  c.append(h, other, g, gradeHelp(), first ? el('p', 'note', tx('Du kannst es jederzeit ändern.')) : ''); E.wantSpeed = 8; E.resetCamera(); show('mid', c);
}

// ---- Startbild
let draft = '';
function home(msg = '') {
  bump(); clearExtra(); if (!S.grade) return gradePick(true); atHome = true; E.auto = true; E.plane.obj.visible = true; E.wantSpeed = 9; E.flow = 0; E.focusGoal = 0; audio.mood('entdecken'); E.target.set(E.aspect < .8 ? -.62 : -.2, E.aspect < .8 ? 2.35 : 2.1, .8); E.camera([-1.25, 2.35, 4.3], [.35, 1.05, -4]); const w = E.world;
  // Auf der Startseite steht nur, was zum Losfliegen nötig ist. Alles andere liegt hinter «Menü», «Welt wechseln» und «Übung aussuchen»
  const top = el('div', 'top'), logo = el('div', 'logo'); logo.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1 13L23 3l-8 18-4-7z"/></svg>SnapPlay'; top.append(logo, btn(tx('Menü'), menu, 'btn plain', 'menu'));
  const W = el('div', 'world' + (tx(w.name).length > 8 ? ' long' : '')), say = el('p', 'bubble'), guest = guestOf(w), known = Object.keys(S.met).some(k => k.includes('/')); say.setAttribute('aria-live', 'polite'); say.textContent = guest >= 0 ? tx`Heute zu Besuch: ${tx(w.life[guest].name)}` : known ? '' : tx('Tipp ein Wesen an');
  const at = WORLDS.indexOf(w), go = i => travel(WORLDS[(i + WORLDS.length) % WORLDS.length]); W.append(el('h1', '', tx(w.name)), btn(tx('Welt wechseln'), worlds, 'btn plain'), say);
  // Wischen wechselt die Welt, Ziehen nach oben faltet sie, Antippen begrüsst ihre Bewohner
  let s0 = null; W.onpointerdown = e => { if (e.target.closest('button')) return; s0 = [e.clientX, e.clientY]; try { W.setPointerCapture(e.pointerId); } catch { /* egal */ } };
  W.onpointermove = e => { if (!s0) return; const dx = e.clientX - s0[0], dy = s0[1] - e.clientY; if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx) * .8 && !calm) { E.foldGoal = Math.max(-.35, Math.min(1.25, dy / 260)); E.foldX = Math.max(-.004, Math.min(.004, dx * .00002)); if (E.foldGoal > .8 && !S.met.fold) { S.met.fold = 1; save(); } } };
  const up = e => { if (!s0) return; const dx = e.clientX - s0[0], dy = e.clientY - s0[1]; s0 = null; if (E.foldGoal > .8) { sfx.wow(); E.wow(); } else E.foldGoal = 0; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) go(at + (dx < 0 ? 1 : -1)); else if (Math.hypot(dx, dy) < 12) { audio.start(); const m = E.touch(e.clientX, e.clientY); if (m) greet(m, say); else { E.spark({ x: (e.clientX / innerWidth * 2 - 1) * E.half(9), y: 5 - e.clientY / innerHeight * 7, z: -3 }, 16, 2.4, ['#ffffff', w.accent, w.body], 1.5, 1); sfx.pick(Math.floor(Math.random() * 7)); } } }; W.onpointerup = up; W.onpointercancel = () => { s0 = null; E.foldGoal = 0; };
  const D = el('div', 'sheet dock'), file = picker('photo', 'image/*,.heic,.heif');
  // Der Foto-Knopf ist immer da. Ohne Konto führt er zur Anmeldung, statt die Kamera zu öffnen
  const photo = async () => {
    audio.start(); if (!ai.can().text) { await ai.ready; if (!D.isConnected) return; }
    if (ai.can().text) return stack.length ? collect() : file.click(); if (account.on() && !account.signedIn()) return parents(true);
    err.hidden = false; err.className = 'err'; err.textContent = ai.say({ code: account.on() || window.claude || navigator.onLine ? 'nicht_bereit' : 'offline' }); live(err.textContent);
  };
  const snap = btn(tx('Blatt fotografieren'), photo, 'btn big', 'cam'), d = due().length, ex = btn(tx('Übung aussuchen'), () => { audio.start(); practice(); }, 'btn big two', 'play'), more = btn(tx('Datei oder Thema'), other, 'link'), err = el('p', 'err', msg); err.hidden = !msg; more.hidden = true;
  if (d) ex.append(el('small', '', String(d))), ex.setAttribute('aria-label', tx`Übung aussuchen, ${d} Fehler zum Wiederholen`);
  D.append(err, snap, file, ex, more); const scr = show('home', top, W, D);
  scr.ondragover = e => e.preventDefault(); scr.ondrop = e => { e.preventDefault(); const f = [...e.dataTransfer.files]; if (f.length) collect(f); };
  ai.ready.then(() => { if (!D.isConnected) return; const c = ai.can(); snap.hidden = c.text && !c.photo; more.hidden = !c.text; });
}
const picker = (id, accept) => { const f = el('input'); f.type = 'file'; f.accept = accept; f.multiple = true; f.hidden = true; f.id = id; f.onchange = () => f.files.length && collect([...f.files]); return f; };
const travel = n => { if (wipe.classList.contains('on')) return; if (n === E.world) return home(); audio.start(); fold(() => { dress(n.id); home(); }); };
// Ein Blatt mit einer Liste: Jede Zeile hat ein Wort und sagt in einem Satz, was dahinter liegt
function list(title, ...kids) { bump(); clearExtra(); audio.hush(); E.wantSpeed = 5; E.resetCamera(); const c = el('div', 'sheet'); c.append(el('h2', '', title), ...kids.filter(Boolean)); closable(show('mid', c), () => home()); return c; }
const line = (name, sub, f, icon, cls = '') => { const b = el('button', cls), t = el('span'); if (icon) b.innerHTML = svg(icon); t.append(el('b', '', name), sub ? el('small', '', sub) : ''); b.append(t); b.onclick = f; return b; };
const lines = (...b) => { const L = el('div', 'mods lines'); L.append(...b.filter(Boolean)); return L; };
function menu() {
  const how = () => audio.muted ? tx('ist aus') : tx('ist an'), snd = line(tx('Ton'), how(), () => { audio.start(); audio.mute(!audio.muted); S.sound = !audio.muted; save(); snd.querySelector('svg').outerHTML = svg(audio.muted ? 'off' : 'on'); snd.querySelector('small').textContent = how(); live(tx`Ton ${how()}`); }, audio.muted ? 'off' : 'on');
  list(tx('Menü'), lines(line(tx('Sammlung'), tx('Wesen und Figuren'), () => book(), 'fig'), line(tx('Mein Flieger'), tx('Farben und Spur'), design, 'brush'), snd, line(tx('Einstellungen'), tx('Klasse, Sprache und Tempo'), settings, 'gear'), account.on() && line(tx('Für Eltern'), account.signedIn() ? tx('Kinder und Konto') : tx('Anmelden'), () => parents(), 'home')));
}
function worlds() {
  list(tx('Wohin fliegst du?'), lines(...WORLDS.map(w => { const b = line(tx(w.name), tx(w.motto), () => travel(w), '', w === E.world ? 'on' : ''); b.style.setProperty('--c', w.accent); if (w === E.world) b.setAttribute('aria-current', 'true'); return b; })), el('p', 'note', tx('Auf der Startseite kannst du auch zur Seite wischen.') + (calm ? '' : tx(' Zieh die Welt nach oben, dann faltet sie sich.'))));
}
// Übungen untereinander, das Dringendste zuerst: alte Fehler, eigene Blätter, dann die fertigen Übungen der Klasse
function practice() {
  const d = due(), start = m => { audio.start(); launch(m, practice); }, part = (t, ...b) => { const s = el('div', 'part'); s.append(el('h3', '', t), lines(...b)); return s; };
  list(tx('Übung aussuchen'), d.length && lines(line(d.length === 1 ? tx('1 Fehler glatt streichen') : tx`${d.length} Fehler glatt streichen`, tx('Aus der Knüllkiste'), () => start({ title: tx('Knüllkiste'), subject: tx('Wiederholen'), items: d.slice(0, 16), box: 1 }), '', 'due')),
    (S.trips.length || S.plan) && part(tx('Deine Blätter'), S.plan && line(S.plan.title, tx`Alle ${S.plan.modules.length} Themen`, () => { audio.start(); route(S.plan); }), ...S.trips.slice(0, 3).map(m => line(m.title, m.subject, () => start(m)))),
    part(tx('Fertige Übungen'), ...packsFor(S.grade).sort((a, b) => b.g[0] - a.g[0]).map(p => line(p.name, tx(p.s), () => start(fromPack(p))))));
}
function other() {
  const docs = picker('docs', ACCEPT), row = el('form', 'row'), inp = el('input', 'txt'), lab = el('label', 'lab', tx('Oder sag, was du üben willst')); inp.type = 'text'; inp.id = 'topic'; inp.placeholder = tx('Zum Beispiel: Uhrzeit'); inp.maxLength = 400; inp.value = draft; inp.oninput = () => draft = inp.value; inp.enterKeyHint = 'go';
  const send = btn(tx('Spiele dazu falten'), null); send.type = 'submit'; row.append(lab, send); lab.append(inp); row.onsubmit = e => { e.preventDefault(); if (inp.value.trim()) scan(inp.value.trim()); else inp.focus(); };
  list(tx('Datei oder Thema'), btn(tx('PDF oder Datei öffnen'), () => { audio.start(); docs.click(); }, 'btn big', 'doc'), docs, row);
}
function parents(photo) { bump(); clearExtra(); audio.hush(); E.wantSpeed = 5; E.resetCamera(); closable(show('mid', account.view({ photo, back: () => home(), play: () => home() })), () => home()); }
// Ein anderes Kind oder ein neuerer Stand von einem anderen Gerät
account.onChange(async () => { if (!E) return; audio.mute(!S.sound); audio.setMusic(S.music); E.trailCol = TRAILS[S.trail]?.[0]; await loadSkin(); redraw(); if (atHome) { dress(S.world); home(); } });
function greet(m, say) { const { l, o } = m.userData, k = E.world.id + '/' + l.k, neu = !S.met[k]; audio.call(o.userData.call); S.met[k] = 1; save(); say.className = 'bubble on'; say.replaceChildren(el('b', '', neu ? tx`${tx(l.name)} (neu im Album): ` : `${tx(l.name)}: `), tx(l.fact)); if (voice()) audio.speak(`${tx(l.name)}. ${tx(l.fact)}`, lang); }
const voice = () => S.voice ?? S.grade < 4;
function book(tab) { bump(); clearExtra(); audio.hush(); E.wantSpeed = 5; closable(show('mid', album(tab, { back: () => home(), figures: () => shelf() })), () => home()); }
const redraw = () => E.plane.setSheet(worksheet(tx('Hausaufgaben'), ['3 · 7 =', tx('das oder dass?'), '1/3 + 1/6 =', 'go, went, …', tx('25 % von 80 ='), tx('Wo liegt Chur?')], E.world.accent));
function design() { const tall = E.aspect < .8; bump(); clearExtra(); E.auto = true; E.wantSpeed = 14; E.target.set(tall ? 0 : -2.7, 2.75, tall ? .4 : -.4); E.camera([0, 3.6, 4.4], [0, tall ? -.9 : 2.2, tall ? -1.4 : -2]); closable(show('low', studio({ back: () => home(), changed: redraw, trail: c => E.setTrail(c) })), () => home()); }
const fromPack = p => ({ title: p.name, subject: p.s, pack: p.id, items: p.make(S.grade) });
function settings() {
  const seg = (o, cur, f) => { const s = el('div', 'seg'); o.forEach(([v, t]) => { const b = el('button', v === cur ? 'on' : '', t); b.onclick = () => { f(v); save(); [...s.children].forEach(x => x.classList.toggle('on', x === b)); sfx.tap(); }; s.append(b); }); return s; }, lab = (t, x) => { const l = el('div', 'lab', t); l.append(x); return l; };
  const c = el('div', 'sheet'), g = el('div'), tongue = el('div'); g.style.cssText = tongue.style.cssText = 'display:grid;gap:6px'; g.append(grades(save), gradeHelp());
  // Die Wahl gilt sofort: das Blatt wird in der neuen Sprache neu gezeichnet, die Liste bleibt an ihrer Stelle
  const pick = seg([['', tx('Wie das Blatt')], ['de', 'Deutsch'], ['fr', 'Français']], fixed(), v => { S.lang = v; save(); setLang(ui()); const y = c.scrollTop; settings(); $('.sheet').scrollTop = y; }); pick.classList.add('tongue'); tongue.append(pick, el('p', 'note', tx({ '': tx('Die Anweisungen folgen der Sprache des Blatts.'), de: tx('Menüs und Anweisungen sind immer auf Deutsch. Schon gelesene Blätter bleiben, wie sie sind.'), fr: tx('Menüs und Anweisungen sind immer auf Französisch. Schon gelesene Blätter bleiben, wie sie sind.') }[fixed()])));
  const klang = lab(tx('Musik'), seg([['an', tx('An')], ['natur', tx('Nur Natur')], ['aus', tx('Aus')]], S.music, v => { S.music = v; audio.start(); audio.setMusic(v); })); klang.append(el('p', 'note', tx('Beim Lesen und Merken wird es fast still, beim Rechnen bleibt ein ruhiger Puls. Mit jeder richtigen Antwort wächst die Melodie.')));
  const code = el('input'); code.id = 'code'; code.type = 'text'; code.placeholder = 'SNAP-…'; code.setAttribute('aria-label', tx('Flugcode')); code.style.cssText = 'flex:1;height:48px;padding:0 12px;border:2px solid;background:#fff;color:#111;font-size:16px;user-select:text;-webkit-user-select:text'; const er = el('p', 'err'), rw = el('div', 'acts'); rw.append(code, btn(tx('Laden'), async () => { try { const m = await unpack(code.value), items = clean(m.items); if (items.length < 3) throw 0; launch({ title: String(m.title || tx('Flugcode')).slice(0, 60), subject: String(m.subject || '').slice(0, 30), items }); } catch { er.textContent = tx('Dieser Code ist unvollständig. Kopier ihn nochmals ganz.'); } }, 'btn alt'));
  const share = document.createElement('claude-share'); c.append(el('h2', '', tx('Einstellungen')), lab(tx('Klasse'), g), lab(tx('Sprache'), tongue), lab(tx('Tempo'), seg([[false, tx('Normal')], [true, tx('Mehr Zeit')]], S.slow, v => S.slow = v)), lab(tx('Vorlesen (Computerstimme)'), seg([[true, tx('An')], [false, tx('Aus')]], voice(), v => { S.voice = v; if (!v) audio.hush(); })), klang, lab(tx('Flugcode von jemandem'), rw), er, share, btn(tx('Fertig'), () => home())); closable(show('mid', c), () => home());
}

// ---- Sammlung
function shelf(start) {
  bump(); clearExtra(); E.plane.obj.visible = false; E.wantSpeed = 5; E.camera([0, 1.6, 6.4], [0, 1.2, -4]); let i = typeof start === 'number' ? start : Math.max(0, FIGURES.findIndex(f => S.figs.includes(f.id))); const nm = el('div', 'figname'), h = el('h1'), p = el('p'); nm.append(h, p); let vy = .5, px = null;
  const put = k => { i = (k + FIGURES.length) % FIGURES.length; clearExtra(); const f = FIGURES[i], has = S.figs.includes(f.id), w = WORLDS.find(x => x.id === f.w), o = new THREE.Group(), m = figure(f.id, !has, S.gold[f.w]); o.add(m); o.position.set(0, f.id === 'langhals' ? .1 : .9, 0); o.scale.setScalar(E.aspect < .8 ? .62 : .8); E.fx.add(o); const t = (dt, t) => { o.rotation.y += vy * dt; vy += (.5 - vy) * dt; m.userData.tick(t); }; E.ticks.add(t); extra = { o, off: () => E.ticks.delete(t) }; h.textContent = has ? tx(f.name) : '? ? ?'; const second = FIGURES.findIndex(x => x.w === f.w) !== i; p.textContent = has ? tx`Gefaltet in der Welt ${tx(w.name)}` : second ? tx`${tx(w.name)}: 3 Flüge oder ein Flug mit 3 Sternen` : tx`${tx(w.name)}: ein Flug`; };
  const top = el('div', 'top'), nav = el('div', 'nav'); top.append(ib('x', tx('Zurück'), () => book('figuren')), el('div', 'logo', tx`${S.figs.length} von ${FIGURES.length} gefaltet`)); nav.style.cssText = 'margin:auto auto 0;padding:0 0 4vh'; nav.append(ib('l', tx('Vorige Figur'), () => put(i - 1)), nm, ib('r', tx('Nächste Figur'), () => put(i + 1))); nm.style.width = 'min(62vw,440px)';
  const s = show('', top, nav); s.onpointerdown = e => px = e.clientX; s.onpointermove = e => { if (px !== null) { vy = (e.clientX - px) * .5; px = e.clientX; } }; s.onpointerup = () => px = null; put(i);
}

// ---- Blatt lesen, dabei frei fliegen
let ctl; const made = new Map();
const itemsFor = m => { if (!made.has(m)) { const p = ai.items(m, S.grade, ctl?.signal); p.catch(() => made.delete(m)); made.set(m, p); } return made.get(m); };
function freeFlight(text, stop) {
  bump(); const my = epoch; E.wantSpeed = 17; E.resetCamera(); const c = el('div', 'sheet dock'), h = el('b', '', text), bar = el('div', 'scanbar'), n = el('p', 'note', tx('Eine KI liest mit und kann sich irren. Flieg solange durch die Ringe.')); bar.append(el('i')); c.append(h, bar, n, btn(tx('Abbrechen'), stop, 'btn alt')); const pad = el('div', 'full'), s = show('low', pad, c); c.style.zIndex = 2; c.style.maxHeight = 'none'; let got = 0;
  const rings = Array.from({ length: 4 }, (_, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(.75, .09, 5, 10), mat({ basic: true, color: E.world.accent, fog: false })); m.position.set((Math.random() - .5) * 3, 1 + Math.random() * 2, -20 - i * 16); E.fx.add(m); return m; }), R = () => Math.min(2.6, E.half(6.4) * .85);
  const f = dt => { rings.forEach(m => { m.position.z += E.speed * dt; m.rotation.z += dt; if (m.position.z > 0 && !m.userData.d) { m.userData.d = 1; if (Math.hypot(m.position.x - E.pos.x, m.position.y - E.pos.y) < .85) { E.burst(m.position, 24, 4); sfx.pick(got++); m.visible = false; n.textContent = tx`${got} ${got === 1 ? tx('Ring') : tx('Ringe')} erwischt`; } } if (m.position.z > 8) { m.position.set((Math.random() - .5) * 2 * R(), .6 + Math.random() * 2.6, -56); m.userData.d = 0; m.visible = true; } }); if (my !== epoch) { E.ticks.delete(f); rings.forEach(m => E.drop(m)); } }; E.ticks.add(f);
  pad.onpointermove = e => { E.target.set((e.clientX / innerWidth * 2 - 1) * R(), 3.6 - e.clientY / innerHeight * 4, 0); }; return { say: t => { h.textContent = t; live(t); }, s };
}
// ---- Blätter sammeln: Fotos und Dateien kommen auf einen Stapel, erst der Knopf darunter macht Spiele daraus.
// Der Stapel bleibt nur im Arbeitsspeicher und so lange, bis das Lesen geklappt hat. Nach einer Panne muss niemand neu fotografieren.
const MOST = 10; let stack = [], drawStack = () => {}, queue = Promise.resolve();
const many = n => n === 1 ? tx('1 Blatt') : tx`${n} Blättern`;
async function collect(files = [], msg = '') {
  audio.start(); await ai.ready; const can = ai.can(); if (!can.text) return oops({ code: 'not_granted' });
  const most = can.photo ? Math.min(MOST, can.max) : 0, used = () => stack.reduce((n, s) => n + s.pages.length, 0), full = () => stack.length >= MOST || (most > 0 && used() >= most);
  const pile = el('div', 'pile'), err = el('p', 'err'), cam = picker('photo', 'image/*,.heic,.heif'), docs = picker('docs', ACCEPT), tell = t => { err.textContent = t; err.hidden = !t; if (t) live(t); };
  const more = btn(tx('Noch ein Blatt'), () => { audio.start(); cam.click(); }, 'btn alt', 'cam'), file = btn(tx('Datei'), () => { audio.start(); docs.click(); }, 'btn alt', 'doc'), go = btn('', () => scan('', stack), 'btn big'), acts = el('div', 'acts'); acts.append(more, file); more.hidden = !can.photo;
  list(tx('Deine Blätter'), pile, err, cam, docs, acts, go); tell(msg);
  drawStack = () => {
    if (!pile.isConnected) return; const at = pile.scrollTop;
    pile.replaceChildren(...stack.map((s, i) => { const t = el('div', 'leaf' + (s.busy ? ' busy' : '')), x = ib('x', tx`Blatt ${i + 1} entfernen`, () => { stack = stack.filter(y => y !== s); sfx.tap(); tell(''); drawStack(); }); if (s.thumb) t.append(s.thumb); else t.insertAdjacentHTML('beforeend', svg('doc')); t.append(el('b', '', String(i + 1)), s.pages.length > 1 ? el('small', '', tx`${s.pages.length} Seiten`) : '', x); return t; })); pile.scrollTop = at;
    const busy = stack.some(s => s.busy); go.disabled = busy || !stack.length; go.textContent = busy ? tx('Einen Moment …') : stack.length ? tx`Spiele aus ${many(stack.length)}` : tx('Noch kein Blatt da'); more.disabled = file.disabled = busy || full();
  };
  const fresh = files.slice(0, Math.max(0, MOST - stack.length)).map(f => ({ f, busy: true, pages: [], text: '' })), limit = tx`Mehr als ${MOST} Seiten gehen nicht auf einmal.`; stack.push(...fresh); drawStack(); if (fresh.length < files.length) tell(limit);
  // Nacheinander öffnen, damit grosse Fotos den Speicher nicht sprengen
  for (const s of fresh) await (queue = queue.then(async () => {
    if (!stack.includes(s)) return; const room = most - used(), drop = t => { stack = stack.filter(y => y !== s); tell(t); };
    try {
      if (most && room < 1) drop(limit);
      else {
        const d = await open(s.f, room); s.pages = d.pages.slice(0, room); s.text = d.text || '';
        if (!s.pages.length && s.text.length < 15) drop(ai.say({ code: can.photo ? 'leer' : d.pages.length ? 'images_unavailable' : 'scan' })); else if (d.total > s.pages.length && s.pages.length) tell(tx`Diese Datei ist lang. Ich nehme die ersten ${s.pages.length} Seiten.`);
        if (s.pages[0]) { const c = s.pages[0].canvas, k = 240 / Math.max(c.width, c.height), t = s.thumb = el('canvas'); t.width = Math.round(c.width * k); t.height = Math.round(c.height * k); t.getContext('2d').drawImage(c, 0, 0, t.width, t.height); }
      }
    } catch (e) { drop(ai.say(e?.message === 'bild' ? { code: 'image_rejected' } : e)); }
    s.busy = false; delete s.f; drawStack();
  }));
  if (fresh.length && pile.isConnected) { pile.scrollTop = pile.scrollHeight; if (stack.length) live(stack.length === 1 ? tx('1 Blatt bereit') : tx`${stack.length} Blätter bereit`); }
}
async function scan(text, sheets = []) {
  audio.start(); await ai.ready; const can = ai.can(), back = msg => sheets.length ? collect([], msg) : home(msg); if (!can.text) return oops({ code: 'not_granted' }); ctl?.abort(); ctl = new AbortController(); const sig = ctl.signal, stop = () => { ctl.abort(); back(); }, n = sheets.length; const ui = freeFlight(n > 1 ? tx('Deine Blätter werden entknittert …') : n ? tx('Dein Blatt wird entknittert …') : tx('Ich falte dir etwas dazu …'), stop);
  try {
    // Der Server liest 9000 Zeichen Text. Ist es mehr, bekommt jedes Dokument gleich viel Platz, damit keines ganz wegfällt
    const im = sheets.flatMap(s => s.pages), docs = sheets.filter(s => s.text), long = docs.reduce((k, s) => k + s.text.length + 20, 0) > 9000, doc = docs.map(s => (n > 1 ? `--- Blatt ${sheets.indexOf(s) + 1}\n` : '') + (long ? s.text.slice(0, Math.floor(9000 / docs.length) - 20) : s.text)).join('\n\n');
    if (im[0]) E.plane.setSheet(photoSheet(im[0].canvas)); else if (doc) E.plane.setSheet(worksheet(tx('Dein Blatt'), doc.split('\n').filter(Boolean).slice(0, 15).map(x => x.slice(0, 46)), E.world.accent));
    ui.say(n > 1 ? tx`Ich lese deine ${n} Blätter` : im.length > 1 ? tx`${im.length} Seiten: ich lese sie durch` : n ? tx('Ich lese dein Blatt') : tx`Ich überlege mir etwas zu «${text.slice(0, 40)}»`); const plan = await ai.scan(im.map(x => x.blob), text, S.grade, sig, () => ui.say(tx('Gefunden! Ich sortiere die Themen')), doc); if (sig.aborted) return; plan.photo = !!n; plan.sheets = n; plan.at = Date.now();
    if (plan.modules.length === 1) return build(plan.modules[0], ui, plan);
    // Die Themen bleiben gespeichert, ohne Fotos. So lassen sich später auch die übrigen spielen, ohne neu zu fotografieren
    if (n) { S.plan = { ...plan, photo: undefined }; save(); } stack = []; route(plan, '', true);
  } catch (e) { if (sig.aborted || e?.code === 'cancelled') return; setLang(ui()); back(ai.say(e?.message === 'bild' ? { code: 'image_rejected' } : e)); }
}
async function build(m, ui, plan) {
  const back = msg => plan.modules.length > 1 ? route(plan, msg) : stack.length ? collect([], msg) : home(msg), sig = ctl.signal, multi = plan.modules.length > 1;
  const old = multi && S.trips.find(t => t.plan === plan.at && t.title === m.title); if (old) return launch({ ...old, photo: plan.photo }, () => route(plan));
  ui ||= freeFlight('', () => { ctl.abort(); made.delete(m); back(); }); setLang(langOf({ tongue: m.tongue })); ui.say(tx`Ich falte Spiele zu «${m.title}»`);
  try { const items = await itemsFor(m); if (sig.aborted) return; const t = { title: m.title, subject: m.subject, goal: m.goal, items, plan: plan.at }; trip(t); save(); stack = []; launch({ ...t, photo: plan.photo }, multi ? () => route(plan) : home); } catch (e) { if (!sig.aborted && e?.code !== 'cancelled') { if (!multi) setLang(ui()); back(ai.say(e)); } }
}
const mixes = new Map();
function mixOf(plan) { // alle Themen in einem Flug. Der Server liest 4500 Zeichen Inhalt, jedes Thema bekommt gleich viel davon
  if (mixes.has(plan.at)) return mixes.get(plan.at);
  const M = plan.modules, n = M.length, same = k => M.every(m => m[k] === M[0][k]) ? M[0][k] : '', title = M.some(m => m.title === plan.title) ? tx('Alles gemischt') : plan.title;
  const mix = { title, subject: tx('Gemischt'), lang: same('lang'), tongue: same('tongue'), level: M[0].level, goal: plan.sheets > 1 ? tx('Alles von deinen Blättern gemischt') : tx('Alles vom Blatt gemischt'), stumble: M.map(m => (m.stumble || '').slice(0, Math.floor(1300 / n) - 1)).filter(Boolean).join(' '), content: M.map(m => `${m.subject}, ${m.title}: ${m.content.slice(0, Math.floor(4500 / n) - 96)}`).join('\n') };
  mixes.set(plan.at, mix); return mix;
}
function route(plan, msg = '', first) {
  const tongue = plan.modules.every(m => m.tongue === plan.modules[0].tongue) ? plan.modules[0].tongue : ''; bump(langOf({ tongue })); if (!ctl || ctl.signal.aborted) ctl = new AbortController(); const c = el('div', 'sheet'), L = el('div', 'mods'), mix = mixOf(plan), err = el('p', 'err', msg), several = plan.sheets > 1; err.hidden = !msg;
  plan.modules.forEach(m => { const b = el('button'); b.append(el('b', '', m.title), el('small', '', [m.subject, m.goal].filter(Boolean).join(': '))); if (m.stumble) b.append(el('em', '', m.stumble)); b.onclick = () => build(m, null, plan); L.append(b); });
  // Bei mehreren Blättern steht «Alles gemischt» zuoberst, denn darum hat das Kind sie zusammen fotografiert
  const all = btn(tx('Alles gemischt'), () => build(mix, null, plan), several ? 'btn big' : 'btn'); if (first) itemsFor(several ? mix : plan.modules[0]).catch(() => {});
  c.append(el('h2', '', plan.title), el('p', '', several ? tx`${plan.modules.length} Themen auf ${plan.sheets} Blättern gefunden. Womit fliegst du los?` : tx`${plan.modules.length} Themen gefunden. Womit fliegst du los?`), err, ...(several ? [all, L] : [L, all]), btn(tx('Zurück'), () => { ctl.abort(); home(); }, 'btn alt')); show('mid', c);
}

// ---- Abflug
function launch(m, back = home) {
  bump(langOf(m)); E.focusGoal = 0; audio.mood('entdecken'); if (!m.photo) E.plane.setSheet(sheetFor(m)); let mode = 0; const w = E.world, ch = (S.flights[w.id] || 0) % 3; E.wantSpeed = 6; E.target.set(.7, 3, .4); E.camera([1.3, 2.7, 4.6], [.1, .2, -5]);
  const seg = (o, cur, f) => { const s = el('div', 'seg'); o.forEach(([v, t]) => { const b = el('button', v === cur ? 'on' : '', t); b.onclick = () => { f(v);[...s.children].forEach(x => x.classList.toggle('on', x === b)); sfx.tap(); }; s.append(b); }); return s; };
  const c = el('div', 'sheet res'), tags = el('div', 'tags');[...new Set(m.items.map(o => o.skill))].slice(0, 5).forEach(t => tags.append(el('span', '', t))); const acts = el('div', 'acts'), cp = btn(tx('Code kopieren'), async () => { try { await navigator.clipboard.writeText(await pack({ title: m.title, subject: m.subject, items: m.items })); cp.textContent = tx('Code kopiert. Schick ihn jemandem.'); } catch { cp.textContent = tx('Kopieren geht hier nicht'); } }, 'link');
  const rule = el('p', 'note'); rule.hidden = true; acts.append(btn(tx('Zurück'), () => back(), 'btn alt'), btn(tx('Abheben'), () => { audio.start(); mode === 1 ? duel(m) : solo(m, mode === 2); }, 'btn big')); c.append(el('h2', '', m.title), m.goal ? el('p', '', m.goal) : '', tags, el('p', 'story', tx(w.story[ch])), seg([[4, tx('Kurz')], [6, tx('Normal')], [9, tx('Lang')]], S.len, v => { S.len = v; save(); }), seg(S.grade > 3 ? [[0, tx('Allein')], [1, tx('Zu zweit')], [2, tx('Meisterflug')]] : [[0, tx('Allein')], [1, tx('Zu zweit')]], 0, v => { mode = v; rule.textContent = v === 2 ? tx('Knappe Zeit, keine Tipps, längerer Endkampf. Höchstens zwei Fehler: deine Figuren werden golden.') : v === 1 ? tx('Nacheinander am gleichen Gerät, mit denselben Aufgaben.') : ''; rule.hidden = !v; }), rule, acts, cp); closable(show('low', c), () => back());
}
// ---- Ein Flug: Stationen, dann der Knüll
async function flight(m, who, given, master) {
  const my = bump(langOf(m)), alive = () => my === epoch, never = new Promise(() => {}); await document.fonts?.load?.('700 40px Lexend').catch(() => {}); const plan = given || direct(m.items, S.len, S.recent); S.recent = [...S.recent, ...plan.map(p => p[0])].slice(-14); const st = { seen: 0, right: 0, miss: [], skills: {}, run: 0, top: 0, bad: 0, plan }; const small = S.grade < 4, german = !/Engl|Franz|Ital|Fran[cç]|Angl/i.test(m.subject || ''); E.onBang = () => sfx.bang();
  const hud = el('div', 'hud'), way = el('div', 'way'), ask = el('div', 'sheet ask'), field = el('div', 'field'); const marks = [...plan, 0].map(() => { const i = el('i'); way.append(i); return i; }); let curHint = null, skipIt = null; const tip = ib('tip', tx('Tipp'), () => { if (curHint) { sfx.tap(); curHint(); } });
  tip.hidden = !!master; hud.append(ib('x', tx('Flug beenden'), () => { audio.hush(); home(); }), way, tip, ib('skip', tx('Überspringen'), () => skipIt?.())); const scr = show('play', hud, ask, field); E.auto = true; E.plane.obj.visible = true; E.flow = 0;
  audio.vonBlatt(!m.pack);
  const stage = async (kind, list, idx) => {
    const G = GAMES[kind], lage = audio.lageFor(kind, list); let dead = false, still = false; E.focusGoal = 0; audio.mood('atmen'); const bin = []; const end = sweep = () => { dead = true; curHint = null; bin.splice(0).forEach(f => f()); }; marks[idx].classList.add('now'); E.resetCamera(); ask.style.visibility = 'hidden';
    const b = el('div', 'brief'); b.append(el('h2', '', tx(G.name)), el('p', '', tx(small ? G.k : G.how)), el('div', 'hand ' + (G.g === 'spin' ? '' : G.g))); const fresh = !S.seen[kind]; if (fresh) b.append(el('small', '', tx('Antippen zum Starten'))); scr.append(b); live(tx(G.name) + '. ' + tx(G.how)); if (voice() && fresh) audio.speak(`${tx(G.name)}. ${tx(G.k)}`, lang); if (voice()) audio.bald(list.filter(o => o?.q && (o.l || german)).map(o => [o.q, o.l || 'de'])); await Promise.race([new Promise(r => { b.onclick = r; skipIt = r; }), fresh ? never : wait(small ? 1900 : 1100)]); b.remove(); if (!alive()) return never; S.seen[kind] = 1; ask.style.visibility = '';
    const ui = el('div', 'full'); field.append(ui); if (G.box) ui.style.position = 'absolute'; let before = [st.seen, st.right]; const g = v => dead || !alive() ? never : v;
    const c = { ui, e: E, master, patient: !master && (S.slow || S.grade < 5), slow: S.slow || S.grade < 3, time: t => t * (master ? .62 : S.slow ? 1.7 : S.grade < 3 ? 1.45 : S.grade < 5 ? 1.15 : 1), q: (t, o) => { E.focusGoal = 1; audio.mood(lage); ask.textContent = t; if (o?.z) ask.append(rods(o.z)); const spoken = voice() && (o?.l || german), l = o?.l || 'de'; ask.classList.toggle('long', t.length > 60); ask.style.animation = 'none'; void ask.offsetWidth; ask.style.animation = ''; live(t); ask.onclick = spoken ? () => audio.speak(t, l) : null; if (spoken) audio.speak(t, l); },
      on: (t, ev, f) => { t.addEventListener(ev, f); const off = () => t.removeEventListener(ev, f); bin.push(off); return off; }, tick: f => { E.ticks.add(f); const off = () => E.ticks.delete(f); bin.push(off); return off; }, trash: o => bin.push(() => E.drop(o)), wait: ms => wait(ms).then(() => g()), hint: f => { if (master) return; curHint = f; if (st.bad > 1) { setTimeout(() => { if (curHint === f && !dead) { f(); c.flash(tx('Ich helfe dir')); } }, 1400); } },
      flash: t => { const f = el('div', 'flash', t); scr.append(f); setTimeout(() => f.remove(), 1000); },
      mark: (o, ok, sub, quiet) => { if (dead || !alive()) return; const src = o.src || o, boss = kind === 'knull'; const count = !boss || who === undefined; if (count) st.seen++; if (ok) { if (count) st.right++; st.run++; st.bad = 0; st.top = Math.max(st.top, st.run); } else { st.run = 0; st.bad++; if (!boss && !st.miss.some(x => x.o === src && x.sub === sub)) st.miss.push({ o: src, sub }); } const k = st.skills[o.skill] ||= [0, 0]; k[ok ? 0 : 1]++; if (who === undefined) { learn(src, ok && !st.miss.some(x => x.o === src)); save(); } E.flow = Math.min(4, st.run / 2); still = quiet; if (!quiet) ok ? sfx.takt() : sfx.no(); },
      good: async t => { if (still) sfx.takt(); E.focusGoal = .4; const P = [tx('Sitzt'), tx('Genau'), tx('Stark'), tx('Sauber'), tx('Jawohl')], big = st.run === 5 || (st.run > 5 && st.run % 8 === 0); if (big) { st.wow = 1; c.flash(tx('Die Welt faltet sich')); sfx.wow(); E.focusGoal = 0; audio.mood('staunen'); E.wow(); E.boost(1); await wait(calm ? 900 : 3000); return g(); } if (t !== '') c.flash(t || P[Math.floor(Math.random() * P.length)]); await wait(small ? 750 : 560); return g(); },
      bad: async (o, sub, sol) => { curHint = null; const v = el('div', 'sheet verdict'); v.setAttribute('role', 'dialog'); v.append(el('h3', '', sub ? tx`Nicht «${sub}», sondern:` : tx('Fast. So stimmt es:')), el('b', 'sol', sol || o.a || ''), o.why ? el('p', '', o.why) : ''); const go = btn(tx('Weiter'), null, 'btn big'); v.append(go); scr.append(v); go.focus({ preventScroll: true }); live(tx`Richtig ist ${sol || o.a}. ${o.why || ''}`); if (voice() && (o.l || german)) audio.speak(o.l ? `${sol || o.a}. ${o.why || ''}` : `Richtig ist: ${sol || o.a}. ${o.why || ''}`, o.l || 'de'); await new Promise(r => go.onclick = r); v.remove(); return g(); } };
    if (typeof window.__sp === 'object') window.__sp.c = c; const skipP = new Promise(r => skipIt = () => { sfx.whoosh(); r(); });
    try { await Promise.race([G.f(c, list), skipP]); } catch (err) { console.error(kind, err); } if (!alive()) return never; end(); sweep = null; ui.remove(); scr.querySelector('.verdict')?.remove(); E.auto = true; E.target.set(0, 1, 0); const d = st.seen - before[0], r = st.right - before[1]; marks[idx].classList.remove('now'); marks[idx].classList.add(d && r === d ? 'ok' : 'mix');
  };
  // Zur Halbzeit eine kurze Pause zum Staunen, falls die Welt sich in diesem Flug noch nicht gefaltet hat. Antippen geht weiter
  const pause = async () => { E.focusGoal = 0; E.resetCamera(); ask.style.visibility = 'hidden'; audio.mood('staunen'); const p = el('button', 'pause'); p.append(el('h2', '', tx('Kurz staunen')), el('small', '', tx('Antippen fliegt weiter'))); scr.append(p); live(tx('Kurz staunen. Antippen fliegt weiter.')); E.wow(); await Promise.race([new Promise(r => { p.onclick = r; skipIt = r; }), wait(5500)]); p.remove(); return alive() ? 0 : never; };
  for (let i = 0; i < plan.length; i++) { if (plan.length > 3 && i === Math.ceil(plan.length / 2) && !st.wow) await pause(); await stage(plan[i][0], plan[i][1], i); }
  const boss = shuffle(st.miss).slice(0, master ? 6 : 4), pool = shuffle(m.items.filter(o => o.t !== 'sort' || o.i.length)); while (boss.length < (master ? 6 : 3) && pool.length) { const o = pool.pop(); if (!boss.some(b => b.o === o)) boss.push({ o }); } await stage('knull', boss, plan.length); st.pct = st.seen ? st.right / st.seen : 0; st.stars = !st.seen ? 0 : st.pct >= .9 ? 3 : st.pct >= .65 ? 2 : 1; return st;
}
async function solo(m, master) {
  let r; await fold(() => r = flight(m, undefined, undefined, master)); const st = await r, w = E.world, news = [], a = FIGURES.filter(f => f.w === w.id); st.master = master;
  if (st.seen) {
    const n0 = S.flights[w.id] || 0, before = allPages(); S.flights[w.id] = n0 + 1; S.stars[w.id] = Math.max(S.stars[w.id] || 0, st.stars); flown(); const add = f => { if (!S.figs.includes(f.id)) { S.figs.push(f.id); news.push(f); } }; add(a[0]); if (!news.length && (S.flights[w.id] >= 3 || st.stars === 3)) add(a[1]);
    st.moved = w.life.filter(l => l.after === n0 + 1); if (n0 < 4) st.page = tx(LOG[w.id][n0]); if (before < 20 && allPages() === 20) st.last = tx(LAST); if (st.top > S.best) { st.record = S.best > 0; S.best = st.top; } if (master && st.seen - st.right <= 2 && !S.gold[w.id]) { S.gold[w.id] = 1; st.gold = true; } save(); if (st.moved.length) dress(w.id);
  }
  result(m, st, news[0] || (st.gold ? a[0] : null));
}
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5l3.2 6.9 7.4.9-5.5 5.1 1.5 7.4L12 18.1l-6.6 3.7 1.5-7.4L1.4 9.3l7.4-.9z"/></svg>';
function result(m, st, fig) {
  bump(langOf(m)); E.focusGoal = 0; audio.mood('staunen', true); E.wantSpeed = 5; E.camera([0, 1.7, 6.4], [0, -.4, -4]); const w = E.world; if (fig) { E.plane.obj.visible = false; const o = figure(fig.id, false, S.gold[w.id]); o.position.set(0, fig.id === 'langhals' || fig.id === 'steinbock' ? 1.6 : 2.2, 0); let k = 0; const t = (dt, t) => { k = Math.min(1, k + dt); o.scale.setScalar(.55 * (1 - (1 - k) ** 3)); o.rotation.y += dt * (1 + 9 * (1 - k)); o.userData.tick(t); }; E.fx.add(o); E.ticks.add(t); extra = { o, off: () => E.ticks.delete(t) }; E.burst(new THREE.Vector3(0, 2.2, 0), 80, 6); sfx.win(); } else E.target.set(0, 2.4, 1);
  const c = el('div', 'sheet res'), s = el('div', 'strs'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', tx`${st.stars} von 3 Sternen`); s.innerHTML = STAR.repeat(3);[...s.children].forEach((x, i) => { if (i < st.stars) { x.classList.add('on'); x.style.animationDelay = .25 + i * .22 + 's'; } }); const K = Object.entries(st.skills), sit = K.filter(([, v]) => !v[1]).map(x => x[0]), wob = K.filter(([, v]) => v[1]).map(x => x[0]);
  c.append(s, el('h2', '', !st.seen ? tx('Nur durchgeflogen') : st.gold ? tx('Gold gefaltet!') : fig ? tx`${tx(fig.name)} gefaltet!` : ['', tx('Gelandet'), tx('Gut geflogen'), tx('Perfekter Flug')][st.stars])); const line = (a, b, l) => { const p = el('p', 'got'); p.append(el(b, '', a), ' ' + l.slice(0, 4).join(', ')); c.append(p); }; if (sit.length) line(tx('Das sitzt:'), 'b', sit); if (wob.length) line(tx('Kommt morgen wieder:'), 'em', wob); if (st.moved?.length) line(tx('Neu eingezogen:'), 'b', st.moved.map(l => tx(l.name))); if (st.record) line(tx('Neue Bestserie:'), 'b', [tx`${st.top} richtige am Stück`]);
  if (st.page) { const p = el('div', 'page'); p.append(el('small', '', tx`Logbuch, Seite ${allPages()} von 20`), el('p', '', st.page)); c.append(p); } if (st.last) { const p = el('div', 'page'); p.append(el('small', '', tx('Letzte Seite')), el('p', '', st.last)); c.append(p); }
  if (S.today === 3) { const g = w.life[guestOf(w)]; c.append(el('p', 'note', tx`Drei Flüge heute, das reicht deinem Kopf gut. ${g ? tx('Morgen schaut jemand anderes vorbei.') : tx('Bis morgen.')}`)); }
  if (st.miss.length) { const d = el('details'), u = el('ul'); d.append(el('summary', '', tx('Kurz nachschauen'))); st.miss.slice(0, 8).forEach(({ o, sub }) => { const li = el('li'); li.append(el('b', '', o.t === 'sort' && sub ? `${sub}: ${o.c[(o.i.find(x => x[0] === sub) || [0, 0])[1]]}` : o.t === 'pairs' ? o.p.map(p => p.join(' = ')).join(', ') : o.t === 'order' ? o.i.join(' → ') : o.t === 'multi' ? o.r.join(', ') : o.t === 'fill' ? filled(o) : o.t === 'pyr' ? TRI.map(([a, b, c]) => `${o.b[a]} + ${o.b[b]} = ${o.b[c]}`).join(', ').replace(/-/g, '−') : `${o.q} ${String(o.a).replace('.', ',')}`)); if (o.why) li.append(el('div', '', o.why)); u.append(li); }); d.append(u); c.append(d); }
  const next = WORLDS[(WORLDS.indexOf(w) + 1) % WORLDS.length], again = () => m.pack ? { ...fromPack(PACKS.find(p => p.id === m.pack)) } : m, acts = el('div', 'acts'); acts.append(btn(tx('Fertig'), () => home(), 'btn alt'), !st.master && S.grade > 3 && st.pct >= .85 && !S.gold[w.id] ? btn(tx('Jetzt als Meisterflug'), () => { clearExtra(); solo(again(), true); }, 'btn alt') : btn(tx('Neu gemischt'), () => { clearExtra(); launch(again()); }, 'btn alt'), btn(tx`Weiter: ${tx(next.name)}`, () => fold(() => { clearExtra(); dress(next.id); launch(again()); }), 'btn')); c.append(acts); show('low', c);
}
async function duel(m) {
  const pass = (h, t, b) => new Promise(r => { bump(langOf(m)); const c = el('div', 'sheet'); c.append(el('h2', '', h), el('p', '', t), btn(b, r, 'btn big')); show('mid', c); }); await pass(tx('Spieler 1 fliegt zuerst'), tx('Gleiche Aufgaben, gleiche Spiele. Wer mehr auf Anhieb weiss, gewinnt.'), tx('Ich bin bereit')); let r; await fold(() => r = flight(m, 0)); const a = await r; await pass(tx('Gerät weitergeben'), tx('Spieler 2 ist dran. Noch nichts verraten!'), tx('Ich bin bereit')); await fold(() => r = flight(m, 1, a.plan)); const b = await r; bump(langOf(m)); E.focusGoal = 0; audio.mood('staunen', true); sfx.win(); E.burst(new THREE.Vector3(0, 2, 0), 100, 7); const d = Math.round(a.pct * 100) - Math.round(b.pct * 100), c = el('div', 'sheet res'), v = el('div', 'vs');[a, b].forEach((s, i) => { const x = el('div', (i ? -d : d) > 0 ? 'win' : ''); x.append(tx`Spieler ${i + 1}`, el('b', '', tx`${s.right} von ${s.seen}`), tx('auf Anhieb')); v.append(x); }); const acts = el('div', 'acts'); acts.append(btn(tx('Fertig'), () => home(), 'btn alt'), btn(tx('Revanche'), () => duel(m))); c.append(el('h2', '', !d ? tx('Unentschieden') : tx`Spieler ${d > 0 ? 1 : 2} gewinnt`), v, acts); show('low', c);
}
// ---- Los
try { E = new Engine(document.getElementById('gl')); } catch (e) { console.error(e); document.getElementById('boot').textContent = tx('Dieses Gerät kann die 3D-Welt nicht zeigen. Probier einen anderen Browser.'); }
if (E) {
  setLang(ui());
  audio.mute(!S.sound); audio.setMusic(S.music); if (/[?&]test/.test(location.search)) window.__sp = { E, S, home, launch, flight, solo, book, design, voice, result, PACKS, fromPack, dress, FIGURES, shelf, route, WORLDS, GAMES, scan }; document.getElementById('boot').remove(); addEventListener('pointerdown', () => audio.start(), { once: true });
  await loadSkin();
  await Promise.race([document.fonts?.load?.('700 40px Lexend').catch(() => {}), wait(1500)]); E.plane.setSheet(worksheet(tx('Hausaufgaben'), ['3 · 7 =', tx('das oder dass?'), '1/3 + 1/6 =', 'go, went, …', tx('25 % von 80 ='), tx('Wo liegt Chur?')]));
  E.trailCol = TRAILS[S.trail]?.[0]; if (S.intro) { dress(S.world); home(); account.ready.then(() => account.fresh && account.canRead() && atHome && parents()); } else intro(); account.sync();
}
