// Eltern-Konto: Anmelden per Link, Kinder mit Spitznamen, Abgleich des Spielstands. In Claude und ohne Datenbank bleibt alles aus.
import { el } from './games.js';
import { tx } from './lang.js';
import * as store from './store.js';

let sb = null, ki = false, user = null, kids = [];
let changed = () => {}; export const onChange = f => changed = f; // wird gerufen, wenn sich der Spielstand von aussen geändert hat
export const on = () => !!sb;
export const signedIn = () => !!user;
export const canRead = () => !!user && ki;
export const token = async () => (await sb.auth.getSession()).data.session?.access_token || '';
export const fresh = /[#&]access_token=/.test(location.hash); // gerade über den Link aus der Mail gekommen

export const ready = window.claude ? Promise.resolve() : (async () => {
  try {
    const c = await fetch('api/config').then(r => r.ok ? r.json() : null); if (!c?.url) return; ki = c.ki;
    await new Promise((r, j) => { const s = document.createElement('script'); s.src = 'lib/supabase.min.js'; s.onload = r; s.onerror = j; document.head.append(s); });
    sb = window.supabase.createClient(c.url, c.key, { auth: { flowType: 'implicit' } }); user = (await sb.auth.getSession()).data.session?.user || null;
    sb.auth.onAuthStateChange((_, s) => { user = s?.user || null; });
  } catch { /* offline: der Stand im Browser reicht zum Spielen */ }
})();

// ---- Abgleich. rev zählt die Fassungen in der Datenbank. Stimmt sie noch, wird überschrieben, sonst zuerst zusammengelegt.
const META = 'snapplay.abgleich'; let meta = {}; try { meta = JSON.parse(localStorage.getItem(META)) || {}; } catch { /* leer */ }
const keep = () => { try { localStorage.setItem(META, JSON.stringify(meta)); } catch { /* egal */ } };
let edits = 0, timer = 0, running = null;
store.onSave(() => { if (!store.kid) return; edits++; (meta[store.kid.id] ||= { rev: 0 }).dirty = true; keep(); clearTimeout(timer); timer = setTimeout(sync, 4000); });
addEventListener('visibilitychange', () => { if (document.hidden && store.kid && meta[store.kid.id]?.dirty) sync(); });
addEventListener('online', () => sync());

export const sync = () => running ||= run().catch(e => console.warn('Abgleich', e?.message || e)).finally(() => { running = null; });
async function run() {
  await ready; if (!sb || !user || !store.kid) return; const id = store.kid.id, m = meta[id] ||= { rev: 0 };
  const { data: row, error } = await sb.from('kids').select('rev,data').eq('id', id).maybeSingle(); if (error) throw error; if (store.kid?.id !== id) return;
  if (!row) { leave(id); changed(); return; }
  if (row.rev !== m.rev) { store.replace(m.dirty ? store.merge(store.S, row.data) : row.data); m.rev = row.rev; keep(); changed(); }
  for (let i = 0; m.dirty && i < 3; i++) {
    const at = edits, { data, error } = await sb.from('kids').update({ data: store.S, rev: m.rev + 1, updated_at: new Date().toISOString() }).eq('id', id).eq('rev', m.rev).select('rev'); if (error) throw error;
    if (data.length) { m.rev = data[0].rev; if (edits === at) m.dirty = false; keep(); return; }
    const { data: now, error: e2 } = await sb.from('kids').select('rev,data').eq('id', id).maybeSingle(); if (e2) throw e2; if (!now || store.kid?.id !== id) return;
    store.replace(store.merge(store.S, now.data)); m.rev = now.rev; keep(); changed();
  }
}
function leave(id) { store.forget(id); delete meta[id]; keep(); if (store.kid?.id === id) store.use(null); }
async function pick(k) { await running; await sync(); store.use({ id: k.id, name: k.nickname }, meta[k.id] ? undefined : {}); await sync(); changed(); }
async function add(name) {
  // Der erste Stand ohne Konto geht an das erste Kind über
  const adopt = !store.kid && store.S.grade > 0, data = adopt ? { ...store.S } : { intro: true };
  const { data: k, error } = await sb.from('kids').insert({ nickname: name, data }).select('id,nickname,rev').single(); if (error) throw error;
  await running; await sync(); if (adopt) store.forget(); meta[k.id] = { rev: k.rev }; keep(); store.use({ id: k.id, name: k.nickname }, data); changed();
}

// ---- Ansicht für die Eltern
export function view({ back, play, photo }) { // photo: der Foto-Knopf hat hierher geführt
  const box = el('div', 'sheet'), note = t => el('p', 'note', t), err = el('p', 'err'); err.setAttribute('role', 'alert');
  const button = (t, f, cls = 'btn') => { const b = el('button', cls, t); b.type = 'button'; b.onclick = async () => { b.disabled = true; err.textContent = ''; try { await f(b); } catch (e) { console.warn(e?.message || e); err.textContent = say(e); } b.disabled = false; }; return b; };
  const say = e => /not authorized/i.test(e?.message) ? tx('An diese Adresse darf die App noch keine Mails schicken.') : e?.status === 429 || /rate limit/i.test(e?.message) ? tx('Es wurden gerade zu viele Mails verschickt. Versuch es in einer Stunde nochmals.') : tx('Das hat nicht geklappt. Prüf die Verbindung und versuch es nochmals.');
  const field = (type, label, max) => { const i = el('input', 'txt'); i.type = type; i.placeholder = label; i.setAttribute('aria-label', label); i.maxLength = max; return i; };
  const form = (input, label, f) => { const r = el('form', 'acts'), b = button(label, async () => { if (!input.value.trim()) return input.focus(); await f(input.value.trim()); }); r.append(input, b); r.onsubmit = e => { e.preventDefault(); b.click(); }; return r; };
  // Löschen geht nur mit eingetipptem Wort, damit es keinem Kind aus Versehen passiert
  const danger = (label, text, f) => { const d = el('details'), i = field('text', tx('löschen'), 10); d.append(el('summary', '', label), note(tx`${text} Tipp zur Bestätigung das Wort «löschen» ein.`), form(i, tx('Endgültig löschen'), async v => { if (v.toLowerCase() !== tx('löschen')) return i.focus(); await f(); })); return d; };

  const login = () => {
    const mail = field('email', tx('E-Mail der Eltern'), 120); mail.autocomplete = 'email';
    box.replaceChildren(el('h2', '', tx('Für Eltern')), el('p', '', photo ? tx('Zum Fotografieren braucht es einmal ein Eltern-Konto. Danach macht SnapPlay aus euren Aufgabenblättern Spiele.') : tx('Mit einem Konto liest SnapPlay eigene Aufgabenblätter, und der Spielstand ist auf jedem Gerät da.')),
      form(mail, tx('Link schicken'), async email => { const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname } }); if (error) throw error; box.replaceChildren(el('h2', '', tx('Schau in deine Mails')), el('p', '', tx`Wir haben einen Link an ${email} geschickt. Öffne ihn auf dem Gerät, auf dem gespielt wird.`), button(tx('Zurück'), back, 'btn alt')); }),
      err, note(tx('Gespeichert werden deine E-Mail-Adresse, ein Spitzname je Kind und der Spielstand. Fotos liest eine KI (Claude von Anthropic), SnapPlay speichert sie nicht. Fotografiere möglichst keine Namen mit. Eine KI kann sich irren.')), button(tx('Zurück'), back, 'btn alt'));
  };
  const family = async () => {
    const { data, error } = await sb.from('kids').select('id,nickname').order('created_at'); if (error) { box.replaceChildren(el('h2', '', tx('Für Eltern')), err, button(tx('Abmelden'), out, 'btn alt'), button(tx('Zurück'), back, 'btn alt')); err.textContent = say(error); return; } kids = data;
    const list = el('div', 'mods'); kids.forEach(k => { const b = button('', async () => { await pick(k); play(); }, store.kid?.id === k.id ? 'on' : ''); b.append(el('b', '', k.nickname), el('small', '', store.kid?.id === k.id ? tx('spielt gerade') : tx('antippen zum Spielen'))); list.append(b); });
    const cur = kids.find(k => k.id === store.kid?.id);
    box.replaceChildren(el('h2', '', tx('Wer spielt?')), kids.length ? list : el('p', '', tx('Leg für jedes Kind einen Spitznamen an, bitte nicht den vollen Namen.')),
      form(field('text', tx('Spitzname'), 20), tx('Kind hinzufügen'), async v => { await add(v); play(); }), err,
      cur ? danger(tx`${cur.nickname} löschen`, tx('Der Spielstand ist danach weg.'), async () => { const { error } = await sb.from('kids').delete().eq('id', cur.id); if (error) throw error; leave(cur.id); changed(); await family(); }) : '',
      danger(tx('Konto löschen'), tx('Alle Kinder und Spielstände sind danach weg.'), async () => { const { error } = await sb.rpc('delete_account'); if (error) throw error; await out(true); }),
      note(tx`Angemeldet als ${user.email}`), button(tx('Abmelden'), () => out(), 'btn alt'), button(tx('Zurück'), back, 'btn alt'));
  };
  async function out(gone) {
    if (gone !== true) { clearTimeout(timer); await running; await sync(); if (Object.values(meta).some(m => m.dirty)) throw new Error('Stand noch nicht gesichert'); }
    [...new Set([...kids.map(k => k.id), ...Object.keys(meta)])].forEach(leave); await sb.auth.signOut({ scope: 'local' }); user = null; kids = []; changed(); login();
  }
  user ? family() : login(); return box;
}
