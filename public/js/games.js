// Vierzehn Mechaniken. Jede bekommt Aufgaben-Bausteine und den Kontext c: Bühne, Oberfläche, Rückmeldung.
import { THREE, mat } from './geo.js';
import { calm } from './engine.js';
import { picture } from './backdrop.js';
import { shuffle, toChoice, R, TRI } from './packs.js';
import { sfx } from './audio.js';
import { tx } from './lang.js';
export const el = (tag, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== '') e.textContent = text; if (tag === 'button') e.type = 'button'; return e; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = t => 1 - (1 - t) ** 3;
export const fmt = v => (Math.round(v * 1000) / 1000).toString().replace('.', ',').replace('-', '−');
const opts = (o, n = 4) => shuffle([o.a, ...o.w.slice(0, n - 1)]);
// Tasten 1 bis 4 wählen Antworten
const keys = (c, f) => c.on(window, 'keydown', e => { const i = '1234'.indexOf(e.key); if (e.key && i >= 0) f(i); });
function tween(c, ms, f) { return new Promise(r => { let t = 0; const stop = c.tick(dt => { t += dt * 1000; const k = clamp(t / ms, 0, 1); f(k); if (k >= 1) { stop(); r(); } }); }); }

async function flug(c, list) {
  const e = c.e; e.wantSpeed = 15; e.target.set(0, 1, 0); const row = el('div', 'lanes'); c.ui.append(row);
  for (const o of list) {
    c.q(o.q, o); const A = opts(o, c.master && o.w.length > 2 && e.aspect > .9 ? 4 : 3), n = A.length, lw = Math.min(e.half(6.4) * (n === 2 ? .9 : .66), 2.6), X = A.map((_, i) => (i - (n - 1) / 2) * lw), g = new THREE.Group(); e.fx.add(g); c.trash(g);
    const cards = A.map((a, i) => { const h = lw * .62, k = e.card(a, lw * .9, h); k.position.set(X[i], 1.05, 0); const ring = new THREE.Mesh(new THREE.TorusGeometry(lw * .5, .07, 4, { tiefsee: 12, orbit: 6, urzeit: 7, gipfel: 4, nacht: 8 }[e.world.id]), mat({ basic: true, color: e.world.accent, fog: false })); ring.position.copy(k.position); g.add(k, ring); return k; });
    row.replaceChildren(); let lane = Math.floor((n - 1) / 2), chosen = false; const btn = A.map((a, i) => { const b = el('button', 'lane', a); b.onclick = () => { aim(i); if (chosen === i) return; chosen = i; sfx.whoosh(); e.boost(.75); }; row.append(b); return b; });
    const aim = i => { lane = clamp(i, 0, n - 1); e.target.x = X[lane]; btn.forEach((b, k) => b.classList.toggle('on', k === lane)); }; aim(lane);
    const offs = [c.on(c.ui, 'pointermove', ev => { if (ev.buttons && ev.target === c.ui) { const x = (ev.clientX / innerWidth * 2 - 1) * e.half(6.4) * 1.15; e.target.x = clamp(x, X[0], X[n - 1]); const i = X.reduce((b, v, k) => Math.abs(v - e.target.x) < Math.abs(X[b] - e.target.x) ? k : b, 0); if (i !== lane) { lane = i; chosen = false; sfx.tap(); btn.forEach((b, k) => b.classList.toggle('on', k === lane)); } } }), c.on(c.ui, 'pointerup', () => aim(lane)),
      c.on(window, 'keydown', ev => { if (ev.key === 'ArrowLeft') { chosen = false; aim(lane - 1); } if (ev.key === 'ArrowRight') { chosen = false; aim(lane + 1); } if (ev.key === 'ArrowUp' || ev.key === 'Enter') chosen = lane; }), keys(c, i => i < n && btn[i].click())];
    c.hint(() => { const i = A.findIndex((a, k) => a !== o.a && !btn[k].disabled); if (i >= 0) { btn[i].disabled = true; cards[i].visible = false; if (lane === i) aim(A.findIndex((_, k) => !btn[k].disabled)); } });
    const T = c.time(5.5 + (o.q.length + A.join('').length) * .06), z0 = -64; let z = z0;
    await new Promise(r => { const stop = c.tick(dt => { const fast = chosen !== false; z += -z0 / T * dt * (fast ? 5.5 : 1); if (!fast && c.patient) z = Math.min(z, -21); e.wantSpeed = fast ? 42 : c.patient && z > -21.1 ? 7 : 13; g.position.z = z; cards.forEach((k, i) => { k.rotation.y = calm ? 0 : Math.sin(z * .2 + i) * .1; }); if (z > -.6) { stop(); r(); } }); });
    offs.forEach(f => f()); const hit = X.reduce((b, v, k) => Math.abs(v - e.pos.x) < Math.abs(X[b] - e.pos.x) && !btn[k].disabled ? k : b, lane), ok = A[hit] === o.a; e.wantSpeed = ok ? 18 : 4; btn.forEach((b, i) => { b.disabled = true; if (A[i] === o.a) b.classList.add('ok'); else if (i === hit) b.classList.add('no'); });
    const p = cards[hit].getWorldPosition(new THREE.Vector3()); cards[hit].visible = false; if (ok) { e.burst(p, 46, 5); e.barrel(); } else { cards[A.indexOf(o.a)].userData.draw('ok'); e.shake = 1; }
    c.mark(o, ok); ok ? await c.good() : await c.bad(o, A[hit]); e.drop(g);
  }
}

async function schleuder(c, list) {
  const e = c.e; e.wantSpeed = 3; e.target.set(0, -.5, 1.6); e.camera([0, 1.7, 7.4], [0, 1.5, -6]);
  const dots = Array.from({ length: 12 }, (_, i) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.1 - i * .004, 0), new THREE.MeshBasicMaterial({ color: e.world.accent, fog: false })); m.visible = false; e.fx.add(m); return m; }); dots.forEach(c.trash);
  const tip = el('div', 'tip', tx('Zieh irgendwo nach unten und lass los')); c.ui.append(tip);
  for (const o of list) {
    c.q(o.q, o); const A = opts(o, 4), W = e.half(13), wide = e.aspect > .9, cw = wide ? 3.3 : W * .92, ch = wide ? 1.5 : 1.35;
    const at = A.map((_, i) => wide ? [(i - (A.length - 1) / 2) * 3.6, 2.4 + (i % 2) * 1.5] : [(i % 2 ? 1 : -1) * W * .48, 4.3 - Math.floor(i / 2) * 2.3 - (i % 2) * .8]);
    const cards = A.map((a, i) => { const k = e.card(a, cw, ch); k.position.set(at[i][0], at[i][1], -6); e.fx.add(k); c.trash(k); return k; });
    let on = true; const bob = c.tick((dt, t) => cards.forEach((k, i) => { if (!calm && !k.userData.hit) { k.position.y = at[i][1] + Math.sin(t * 1.3 + i * 2) * .16; k.rotation.z = Math.sin(t * .9 + i) * .04; } }));
    c.hint(() => { const k = cards.find((k, i) => k.visible && A[i] !== o.a); if (k) k.visible = false; });
    let done = false;
    while (!done) {
      const land = await new Promise(res => {
        let s = null, L = null, sel = -1; const offs = [];
        const show = v => { const k = cards.findIndex(q => q.visible && Math.abs(q.position.x - v.x) < cw / 2 && Math.abs(q.position.y - v.y) < ch / 2 + .15); if (k !== sel) { if (cards[sel]) cards[sel].userData.draw(); if (cards[k]) { cards[k].userData.draw('sel'); sfx.tap(); } sel = k; } dots.forEach((d, i) => { const t = (i + 1) / 12; d.visible = true; d.position.set(v.x * t, THREE.MathUtils.lerp(-.4, v.y, t) + Math.sin(t * Math.PI) * 1.1, 1.6 - 7.6 * t); }); };
        const end = v => { offs.forEach(f => f()); dots.forEach(d => d.visible = false); res(v); };
        offs.push(c.on(c.ui, 'pointerdown', ev => { s = [ev.clientX, ev.clientY]; try { c.ui.setPointerCapture(ev.pointerId); } catch { /* Test */ } }), c.on(c.ui, 'pointermove', ev => { if (!s) return; const dx = (s[0] - ev.clientX) / innerHeight, dy = (ev.clientY - s[1]) / innerHeight; if (dy < .03) { L = null; dots.forEach(d => d.visible = false); return; } L = { x: clamp(dx * 17, -W, W), y: -1 + dy * 24 }; e.plane.obj.userData.pull = dy; e.target.set(-L.x * .1, -.5 - dy, 1.6 + dy * 3); show(L); }),
          c.on(c.ui, 'pointerup', () => { s = null; e.target.set(0, -.5, 1.6); if (L) end(L); }), keys(c, i => cards[i]?.visible && end({ x: cards[i].position.x, y: cards[i].position.y })));
      });
      tip.classList.add('gone'); sfx.whoosh(); e.auto = false; const P = e.plane.obj, from = P.position.clone(); P.scale.setScalar(.62);
      let last = from.clone(); await tween(c, 620, t => { const q = new THREE.Vector3().lerpVectors(from, new THREE.Vector3(land.x, land.y, -6), t); q.y += Math.sin(t * Math.PI) * 1.1; P.position.copy(q); P.rotation.set(Math.atan2(q.y - last.y, .5), -(land.x) * .1, Math.sin(t * 9) * .3); last = q; });
      const i = cards.findIndex(k => k.visible && Math.abs(k.position.x - land.x) < cw / 2 + .1 && Math.abs(k.position.y - land.y) < ch / 2 + .3);
      if (i < 0) { c.flash(tx('Vorbei! Nochmal.')); await tween(c, 350, t => P.position.z = -6 - t * 20); } else { done = true; const ok = A[i] === o.a, k = cards[i]; k.userData.hit = 1; if (ok) { e.burst(k.position, 60, 6); k.visible = false; } else { k.userData.draw('no'); cards[A.indexOf(o.a)].visible = true; cards[A.indexOf(o.a)].userData.draw('ok'); e.shake = 1; } c.mark(o, ok); e.pos.set(0, -4, 6); e.auto = true; ok ? await c.good() : await c.bad(o, A[i]); }
      e.pos.set(0, -3, 6); e.auto = true;
    }
    bob(); cards.forEach(k => e.drop(k));
  }
}

// Trägerwesen je Welt: dieselben gerechneten Bilder wie in der Kulisse
const TRAGER = { tiefsee: 'qualle', orbit: 'sternqualle', urzeit: 'ei', gipfel: 'ballon0', nacht: 'lampion' }, bilder = {};
function bild(n, h) { // gerechnetes Bild als Fläche, h hoch
  const t = bilder[n] ||= (() => { const t = new THREE.TextureLoader().load(picture(n)); t.colorSpace = THREE.SRGBColorSpace; t.userData.keep = 1; return t; })(), g = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false })), fit = () => { const i = t.image; if (i?.width) m.scale.set(h * i.width / i.height, h, 1); }; m.scale.set(h, h, 1); fit(); m.onBeforeRender = fit; g.add(m); return g;
}
const body = e => { const n = TRAGER[e.world.id]; return bild(n, n === 'ei' ? 2.3 : 3.2); };
async function schwarm(c, [o]) {
  const e = c.e; e.wantSpeed = 5; e.target.set(0, -1.7, 2.4); e.camera([0, 1.5, 7.4], [0, 1.5, -6]); c.q(o.q, o);
  const A = shuffle([...o.r, ...o.w]), W = e.half(13), wide = e.aspect > .9, cols = wide ? 4 : 2, rows = Math.ceil(A.length / cols), cw = wide ? 2.7 : W * .84, gap = wide ? 3 : W * .96, rh = wide ? 2.7 : Math.min(2, 7.6 / rows);
  const left = el('div', 'tip', ''); c.ui.append(left); let open = o.r.length, clean = true; const say = () => left.textContent = tx`Noch ${open} zu finden`; say();
  const B = A.map((a, i) => { const g = new THREE.Group(), b = body(e), k = e.card(a, cw * .92, Math.min(.92, rh * .5)); b.scale.setScalar(rh * .46); k.position.z = rh * .62; g.add(b, k); const x = (i % cols - (cols - 1) / 2) * gap, y = 1.9 + ((rows - 1) / 2 - Math.floor(i / cols)) * rh; g.position.set(x, y - 14, -6); g.userData = { x, y, k, b, a, i }; e.fx.add(g); c.trash(g); return g; });
  let t0 = 0; c.tick((dt, t) => { t0 += dt; B.forEach(g => { const u = g.userData, k = ease(clamp(t0 * 1.2 - u.i * .08, 0, 1)); if (u.away) { g.position.y += dt * 9; g.scale.multiplyScalar(1 - dt * 1.5); return; } g.position.set(u.x + (calm ? 0 : Math.sin(t * .8 + u.i * 1.7) * .1), u.y - 14 * (1 - k) + (calm ? 0 : Math.sin(t * 1.1 + u.i) * .13), -6); u.b.rotation.z = calm ? 0 : Math.sin(t * .7 + u.i) * .08; }); });
  c.hint(() => { const g = B.find(g => !g.userData.away && !o.r.includes(g.userData.a)); if (g) g.userData.away = 1; });
  const miss = await new Promise(res => { let wrong = null; const hit = g => { const u = g?.userData; if (!u || u.away || u.no) return; if (o.r.includes(u.a)) { u.away = 1; u.k.userData.draw('ok'); e.burst(g.position, 22, 4); sfx.ok(o.r.length - open); open--; say(); if (!open) res(wrong); } else { u.no = 1; clean = false; wrong ||= u.a; u.k.userData.draw('no'); sfx.no(); e.shake = .7; } };
    c.on(c.ui, 'pointerdown', ev => { const p = e.pick(ev, B.flatMap(g => g.userData.away ? [] : [g.userData.k, ...g.userData.b.children])); if (p) hit(B.find(g => g === p.object.parent || g === p.object.parent.parent)); }); c.schwarm = hit; c.bodies = B; });
  c.mark(o, clean, o.r[0]); clean ? await c.good(tx('Alle gefunden')) : await c.bad(o, miss, o.r.join(', '));
}

async function weiche(c, [o]) {
  const e = c.e; e.wantSpeed = 12; e.target.set(0, 2.6, -1); c.q(o.q, o); const wrap = el('div', 'sorter'), bins = o.c.map((t, i) => { const b = el('button', 'bin b' + i); b.append(el('span', '', t)); return b; }), mid = el('div', 'steg'); wrap.append(mid, ...bins); c.ui.append(wrap); let first = null, n = 0;
  for (const it of o.i) {
    const k = el('div', 'scard', it[0]); if (it[0].length > 18) k.classList.add('long'); mid.append(k); requestAnimationFrame(() => k.classList.add('in'));
    const pick = await new Promise(res => { let s = null, dx = 0; const offs = [], end = v => { offs.forEach(f => f()); res(v); };
      offs.push(c.on(k, 'pointerdown', ev => { s = ev.clientX; k.style.transition = 'none'; try { k.setPointerCapture(ev.pointerId); } catch { /* Test */ } }), c.on(k, 'pointermove', ev => { if (s === null) return; dx = ev.clientX - s; k.style.transform = `translate(${dx}px, ${Math.abs(dx) * .12}px) rotate(${dx * .06}deg)`; bins.forEach((b, i) => b.classList.toggle('on', i ? dx > 50 : dx < -50)); }), c.on(k, 'pointerup', () => { s = null; k.style.transition = ''; bins.forEach(b => b.classList.remove('on')); if (Math.abs(dx) > 70) end(dx > 0 ? 1 : 0); else k.style.transform = ''; }), ...bins.map((b, i) => c.on(b, 'click', () => end(i))), c.on(window, 'keydown', ev => { if (ev.key === 'ArrowLeft') end(0); if (ev.key === 'ArrowRight') end(1); }));
      c.hint(() => { bins[it[1]].classList.add('hint'); setTimeout(() => bins[it[1]].classList.remove('hint'), 900); }); });
    const ok = pick === it[1]; c.mark(o, ok, it[0], true); e.target.x = it[1] ? 1 : -1; if (ok) sfx.ok(n++ % 4); else { sfx.no(); first ||= it; } bins[it[1]].classList.add(ok ? 'ok' : 'fix'); if (!ok) k.classList.add('no');
    if (!ok) await c.wait(650); k.style.transform = `translate(${it[1] ? 40 : -40}vw, 34vh) rotate(${it[1] ? 30 : -30}deg) scale(.2)`; k.style.opacity = 0; await c.wait(280); k.remove(); bins.forEach(b => b.classList.remove('ok', 'fix'));
  }
  e.target.x = 0; wrap.remove(); first ? await c.bad(o, null, `${first[0]}: ${o.c[first[1]]}`) : await c.good(tx('Alles sortiert'));
}

async function turm(c, list) {
  const e = c.e; e.wantSpeed = 3;
  for (const o of list) {
    c.q(o.q, o); const w = Math.min(4.6, e.half(11) * 1.25), h = .92, row = el('div', 'chips'); c.ui.append(row); const g = new THREE.Group(); g.position.set(0, -1.1, -4.2); e.fx.add(g); c.trash(g);
    const base = bild('sockel', w * .62); base.position.set(0, -.82 - w * .16, -.3); g.add(base); let n = 0, ok = true, wrong = null; e.target.set(e.aspect < .9 ? 1.1 : 2.6, .6, -2); e.camera([0, 1.7, 6.6], [0, 1, -5]);
    const add = async t => { const k = e.card(t, w, h * .94), box = new THREE.Mesh(new THREE.BoxGeometry(w, h * .94, .8), mat({ color: e.world.accent, fog: false })); box.position.z = -.42; const s = new THREE.Group(); s.add(box, k); g.add(s); const y = n * h - .05, tw = (R(0, 10) - 5) * .008; n++; e.target.y = .3 + n * h * .8; e.camera([0, 1.7 + n * .32, 6.6 + n * .35], [0, .6 + n * .36, -5]); await tween(c, 430, q => { s.position.y = y + (1 - q * q) * 6; s.rotation.y = (1 - q) * .8 + tw; }); sfx.pick(n); e.shake = .15; e.burst(new THREE.Vector3(0, y - 1.4, -3.6), 8, 2); };
    const chips = shuffle(o.i).map(t => { const b = el('button', 'chip', t); row.append(b); return b; });
    c.hint(() => { const b = chips.find(b => b.textContent === o.i[n]); b?.classList.add('hint'); setTimeout(() => b?.classList.remove('hint'), 900); });
    while (n < o.i.length) { const b = await new Promise(r => chips.forEach(b => b.onclick = () => r(b))); chips.forEach(b => b.onclick = null); if (b.textContent === o.i[n]) { b.classList.add('used'); b.disabled = true; await add(b.textContent); } else { ok = false; wrong ||= b.textContent; b.classList.add('no'); sfx.no(); e.shake = .6; await c.wait(350); b.classList.remove('no'); } }
    c.mark(o, ok, wrong); e.burst(new THREE.Vector3(0, 2, -3), 40, 5); row.remove(); ok ? await c.good(tx('Der Turm steht')) : await c.bad(o, wrong, o.i.join(' → ')); e.drop(g);
  }
}

async function netz(c, list) {
  const e = c.e; e.wantSpeed = 7; e.target.set(0, 2.9, -1.5);
  for (const o of list) {
    c.q(o.q, o); const L = [...o.a], N = L.length, wrap = el('div', 'net'), slots = el('div', 'slots'), ring = el('div', 'ring'), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline'); svg.append(line); ring.append(svg); wrap.append(slots, ring); c.ui.append(wrap); slots.style.setProperty('--n', N);
    const S = L.map(() => { const s = el('span'); slots.append(s); return s; }); let mix; do mix = shuffle(L); while (mix.join('') === o.a && N > 2);
    const B = mix.map((ch, i) => { const a = i / N * Math.PI * 2 - Math.PI / 2, b = el('button', 'letter', ch); b.style.left = 50 + Math.cos(a) * 38 + '%'; b.style.top = 50 + Math.sin(a) * 38 + '%'; if (N > 8) b.classList.add('small'); ring.append(b); return b; });
    let path = [], given = 0, tries = 0, drag = null; const draw = () => { S.forEach((s, i) => { s.textContent = path[i] ? path[i].textContent : i < given ? L[i] : ''; s.className = path[i] ? 'on' : i < given ? 'given' : ''; }); B.forEach(b => b.classList.toggle('on', path.includes(b))); const r = ring.getBoundingClientRect(), pts = path.map(b => { const q = b.getBoundingClientRect(); return `${q.x + q.width / 2 - r.x},${q.y + q.height / 2 - r.y}`; }); if (drag && path.length) pts.push(`${drag[0] - r.x},${drag[1] - r.y}`); line.setAttribute('points', pts.join(' ')); };
    const push = b => { if (!b || path.includes(b)) { if (b && path[path.length - 2] === b) { path.pop(); draw(); } return; } if (path.length < N) { path.push(b); sfx.pick(path.length - 1); draw(); } };
    draw(); c.hint(() => { given = Math.min(N - 1, given + 1); path = []; draw(); });
    const ok = await new Promise(res => {
      const check = () => { drag = null; if (path.length < N) { draw(); return; } const w = path.map(b => b.textContent).join(''); if (w === o.a) return res(tries < 1 && given < N / 2); tries++; slots.classList.add('shake'); sfx.no(); setTimeout(() => { slots.classList.remove('shake'); path = []; if (tries > 1) given = Math.min(N - 1, given + 1); draw(); }, 450); if (tries >= 4) res(false); };
      const find = ev => document.elementFromPoint(ev.clientX, ev.clientY)?.closest?.('.letter');
      c.on(ring, 'pointerdown', ev => { ev.preventDefault(); const b = find(ev); if (b) { if (path.length === N) path = []; if (path[path.length - 1] === b && path.length) { path.pop(); draw(); return; } push(b); drag = [ev.clientX, ev.clientY]; draw(); } }); c.on(window, 'pointermove', ev => { if (!drag) return; drag = [ev.clientX, ev.clientY]; const b = find(ev); if (b) push(b); draw(); }); c.on(window, 'pointerup', () => { if (drag) check(); }); B.forEach(b => c.on(b, 'keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); push(b); check(); } }));
    });
    S.forEach((s, i) => { s.textContent = L[i]; s.className = 'ok'; }); c.mark(o, ok); e.burst(new THREE.Vector3(0, 2.4, 0), 40, 5); await c.wait(300); ok ? await c.good() : await c.bad(o, null, o.a); wrap.remove();
  }
}

async function lampe(c, list) {
  const e = c.e; e.wantSpeed = 2.5; e.target.set(0, -1.2, 1); const dark = el('div', 'dark'); c.ui.append(dark);
  for (const o of list) {
    c.q(o.q, o); const box = el('div', 'tokens'), T = o.k.map(t => { const b = el('button', 'tok', t); box.append(b); return b; }), go = el('button', 'btn big', tx('Leuchte die Stelle an')); go.disabled = true; dark.append(box); c.ui.append(go); let sel = null;
    const light = (x, y) => { dark.style.setProperty('--x', x + 'px'); dark.style.setProperty('--y', y + 'px'); }; const pick = b => { if (b === sel || !b) return; sel = b; sfx.tap(); T.forEach(t => t.classList.toggle('on', t === b)); go.disabled = false; go.textContent = tx`«${b.textContent}» ist falsch`; };
    light(innerWidth * .3, innerHeight * .4); const offs = [c.on(dark, 'pointermove', ev => { light(ev.clientX, ev.clientY); if (ev.buttons) pick(document.elementFromPoint(ev.clientX, ev.clientY)?.closest?.('.tok')); }), c.on(dark, 'pointerdown', ev => { light(ev.clientX, ev.clientY); pick(ev.target.closest?.('.tok')); }), ...T.map(b => c.on(b, 'focus', () => { const r = b.getBoundingClientRect(); light(r.x + r.width / 2, r.y + r.height / 2); pick(b); }))];
    c.hint(() => { const i = T.findIndex((t, k) => k !== o.x && !t.disabled); if (i >= 0) { T[i].disabled = true; T[i].classList.add('ok'); } });
    await new Promise(r => go.onclick = () => sel && r()); offs.forEach(f => f()); const ok = T.indexOf(sel) === o.x; dark.classList.add('lit'); T[o.x].classList.add('swap'); T[o.x].textContent = o.a; c.mark(o, ok); go.remove(); if (ok) e.burst(new THREE.Vector3(0, 1.4, 0), 40, 5); else sel.classList.add('no'); await c.wait(500); ok ? await c.good(tx('Erwischt')) : await c.bad(o, null, tx`«${o.k[o.x]}» wird zu «${o.a}»`); box.remove(); dark.classList.remove('lit');
  }
}

async function lot(c, list) {
  const e = c.e; e.wantSpeed = 6; e.camera([0, 1.4, 6.6], [0, 1.4, -8]);
  for (const o of list) {
    c.q(o.q, o); const wrap = el('div', 'gauge'), scale = el('div', 'scale'), pin = el('div', 'pin'), val = el('b'), foot = el('div', 'lotfoot'), minus = el('button', 'btn sq', '−'), plus = el('button', 'btn sq', '+'), go = el('button', 'btn big', tx('Hier!')); minus.setAttribute('aria-label', tx('eins tiefer')); plus.setAttribute('aria-label', tx('eins höher'));
    for (let i = 0; i <= 20; i++) { const t = el('i', i % 5 ? '' : 'maj'); t.style.bottom = i * 5 + '%'; if (i % 5 === 0) t.append(el('span', '', fmt(o.min + (o.max - o.min) * i / 20))); scale.append(t); } pin.append(val); wrap.append(scale, pin); foot.append(minus, go, plus); c.ui.append(wrap, foot);
    const n = Math.round((o.max - o.min) / o.step), end = Math.round((o.a - o.min) / o.step); let k = Math.round(n / 2), last = -1; if (k === end) k = Math.max(0, k - Math.ceil(n / 8));
    const put = v => { k = clamp(Math.round(v), 0, n); if (k === last) return; if (last >= 0) sfx.tap(); last = k; val.textContent = fmt(o.min + k * o.step) + (o.unit || ''); pin.style.bottom = k / n * 100 + '%'; const r = wrap.getBoundingClientRect(), ry = 1 - (r.bottom - k / n * r.height) / innerHeight * 2, v3 = new THREE.Vector3(0, ry, .5).unproject(e.cam).sub(e.cam.position), s = -e.cam.position.z / v3.z; e.target.set(.35, clamp(e.cam.position.y + v3.y * s, -3.5, 6), 0); }; put(k);
    const drag = ev => { const r = wrap.getBoundingClientRect(); put((r.bottom - ev.clientY) / r.height * n); }; const offs = [c.on(c.ui, 'pointerdown', ev => { if (!foot.contains(ev.target)) drag(ev); }), c.on(c.ui, 'pointermove', ev => { if (ev.buttons && !foot.contains(ev.target)) drag(ev); }), c.on(window, 'keydown', ev => { if (ev.key === 'ArrowUp') put(k + 1); if (ev.key === 'ArrowDown') put(k - 1); })]; minus.onclick = () => put(k - 1); plus.onclick = () => put(k + 1);
    c.hint(() => { const z = el('div', 'zone'), a = clamp(end - n * .15 + (R(0, 10) - 5) / 50 * n, 0, n * .7); z.style.bottom = a / n * 100 + '%'; z.style.height = '30%'; scale.append(z); });
    await new Promise(r => go.onclick = r); offs.forEach(f => f()); foot.remove(); const near = /schätz|ungefähr|etwa|estim|environ|à peu près/i.test(o.q) ? Math.max(1, n * .05) : 0, ok = Math.abs(k - end) <= near; const m = el('div', 'pin real'); m.append(el('b', '', fmt(o.a) + (o.unit || ''))); m.style.bottom = end / n * 100 + '%'; wrap.append(m); c.mark(o, ok); if (ok) e.burst(e.plane.obj.position, 40, 5); await c.wait(450); ok ? await c.good(tx('Punktlandung')) : await c.bad(o, null, fmt(o.a) + (o.unit || '')); wrap.remove();
  }
}

async function tresor(c, list) {
  const e = c.e; e.wantSpeed = 5; e.target.set(0, 2.9, -1);
  for (const o of list) {
    c.q(o.q, o); const wrap = el('div', 'safe'), row = el('div', 'wheels'), go = el('button', 'btn big', tx('Öffnen')), n = Math.max(2, o.a.length), want = o.a.padStart(n, '0'); wrap.append(row, go); c.ui.append(wrap);
    const D = Array.from({ length: n }, (_, k) => { const col = el('div', 'wheel'), up = el('button', 'nud', '▲'), dn = el('button', 'nud', '▼'), v = el('div', 'reel'); up.setAttribute('aria-label', tx`Stelle ${k + 1} höher`); dn.setAttribute('aria-label', tx`Stelle ${k + 1} tiefer`); for (let i = 0; i < 10; i++) v.append(el('span', '', String(i))); col.append(up, v, dn); row.append(col); const get = () => clamp(Math.round(v.scrollTop / (v.clientHeight || 1)), 0, 9), set = x => v.scrollTo({ top: ((x + 10) % 10) * v.clientHeight, behavior: calm ? 'auto' : 'smooth' }); up.onclick = () => { set(get() + 1); sfx.tap(); }; dn.onclick = () => { set(get() - 1); sfx.tap(); }; let l = 0; v.onscroll = () => { const g = get(); if (g !== l) { l = g; sfx.tap(); } }; return { get, set, col }; });
    c.on(window, 'keydown', ev => { if (/^\d$/.test(ev.key) && wrap.isConnected) { const cur = D.map(d => d.t ?? d.get()); cur.shift(); cur.push(+ev.key); D.forEach((d, i) => { d.t = cur[i]; d.set(cur[i]); }); } if (ev.key === 'Enter' && wrap.isConnected && document.activeElement?.className !== 'nud') go.click(); });
    let h = 0; c.hint(() => { if (h < n) { const i = n - 1 - h++; D[i].set(+want[i]); D[i].col.classList.add('ok'); } }); let ok = false, tries = 0;
    for (;;) { await new Promise(r => go.onclick = r); const v = D.map(d => d.get()).join(''); if (v === want) { ok = !tries && h < n; break; } tries++; row.classList.add('shake'); sfx.no(); setTimeout(() => row.classList.remove('shake'), 400); if (tries > 1) break; c.flash(tx('Noch zu. Rechne nochmals nach.')); }
    D.forEach((d, i) => { d.set(+want[i]); d.col.classList.add('ok'); }); c.mark(o, ok); wrap.classList.add('open'); if (tries < 2) e.burst(new THREE.Vector3(0, 1, 0), 60, 6); await c.wait(500); ok ? await c.good(tx('Offen')) : await c.bad(o, null, o.a); wrap.remove();
  }
}

async function sternbild(c, [o]) {
  const e = c.e; e.wantSpeed = 4; e.target.set(0, -1.6, 1.5); c.q(o.q, o); const wrap = el('div', 'stars'), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); wrap.append(svg); c.ui.append(wrap); const P = o.p, mk = (t, i, s) => { const b = el('button', 'star s' + s, t); b.style.setProperty('--dx', (s ? -1 : 1) * [0, 10, 3, 12, 5][i] + 'px'); b.dataset.t = t; b.append(el('i')); return b; };
  const L = shuffle(P).map((p, i) => mk(p[0], i, 0)), Rr = shuffle(P).map((p, i) => mk(p[1], i, 1)), cl = el('div', 'col'), cr = el('div', 'col'); cl.append(...L); cr.append(...Rr); wrap.append(cl, cr);
  const dot = b => { const r = b.querySelector('i').getBoundingClientRect(), w = wrap.getBoundingClientRect(); return [r.x + r.width / 2 - w.x, r.y + r.height / 2 - w.y]; }, ln = cls => { const l = document.createElementNS('http://www.w3.org/2000/svg', 'path'); l.setAttribute('class', cls); svg.append(l); return l; }, path = (l, a, b) => { const m = (b[0] - a[0]) * .4; l.setAttribute('d', `M${a}C${a[0] + m},${a[1]} ${b[0] - m},${b[1]} ${b}`); };
  let from = null, left = P.length, first = null; const live = ln('live');
  c.hint(() => { const p = P.find(p => !L.find(b => b.dataset.t === p[0]).disabled); if (!p) return; for (const b of [L.find(b => b.dataset.t === p[0]), Rr.find(b => b.dataset.t === p[1])]) { b.classList.add('hint'); setTimeout(() => b.classList.remove('hint'), 1100); } });
  await new Promise(res => {
    const join = (a, b) => { if (!a || !b || a.disabled || b.disabled) return; if (Rr.includes(a)) [a, b] = [b, a]; if (Rr.includes(a) || L.includes(b)) return; const p = P.find(p => p[0] === a.dataset.t), ok = p[1] === b.dataset.t; const l = ln(ok ? 'ok' : 'no'); path(l, dot(a), dot(b)); if (ok) { a.disabled = b.disabled = true; a.classList.add('ok'); b.classList.add('ok'); sfx.ok(P.length - left); c.mark(o, a.dataset.miss !== '1', a.dataset.t, true); if (!--left) res(); } else { a.dataset.miss = '1'; first ||= p; sfx.no(); a.classList.add('no'); b.classList.add('no'); setTimeout(() => { l.remove(); a.classList.remove('no'); b.classList.remove('no'); }, 600); } };
    const clear = () => { from?.classList.remove('on'); from = null; live.setAttribute('d', ''); }; let moved = false, start = null;
    c.on(wrap, 'pointerdown', ev => { const b = ev.target.closest('.star'); if (!b || b.disabled) return; ev.preventDefault(); if (from && from !== b && L.includes(from) !== L.includes(b)) { join(from, b); clear(); return; } clear(); from = b; b.classList.add('on'); start = [ev.clientX, ev.clientY]; moved = false; sfx.pick(L.indexOf(b) + 1); });
    c.on(window, 'pointermove', ev => { if (!from || !start) return; if (Math.hypot(ev.clientX - start[0], ev.clientY - start[1]) > 12) moved = true; if (moved) { const w = wrap.getBoundingClientRect(); path(live, dot(from), [ev.clientX - w.x, ev.clientY - w.y]); } });
    c.on(window, 'pointerup', ev => { if (from && moved) { const b = document.elementFromPoint(ev.clientX, ev.clientY)?.closest?.('.star'); if (b && b !== from) join(from, b); clear(); } start = null; });
    [...L, ...Rr].forEach(b => c.on(b, 'keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); if (from && from !== b) { join(from, b); clear(); } else { from = b; b.classList.add('on'); } } }));
  });
  wrap.classList.add('done'); e.burst(new THREE.Vector3(0, 1, 0), 50, 6); await c.wait(450); wrap.remove(); first ? await c.bad(o, null, first.join(' = ')) : await c.good(tx('Alles verbunden'));
}

async function memory(c, [o]) {
  const e = c.e; e.wantSpeed = 5; e.target.set(0, -1.7, 1.6); c.q(o.q.replace(/^Verbinde/, 'Finde zusammen:').replace(/^Relie/, 'Retrouve ensemble :'), o); const g = el('div', 'memo'); c.ui.append(g); const K = shuffle(o.p.flatMap((p, i) => [[p[0], i], [p[1], i]])).map(([t, i], n) => { const b = el('button', 'mc'), a = el('span', 'mb'), f = el('span', 'mf', t); b.append(a, f); b.setAttribute('aria-label', tx`verdeckte Karte ${n + 1}`); b.dataset.i = i; g.append(b); return b; });
  const flip = (b, on) => { b.classList.toggle('up', on); b.setAttribute('aria-label', on ? b.textContent : tx('verdeckte Karte')); }; K.forEach(b => flip(b, true)); c.flash(tx('Merk dir die Karten')); await c.wait(c.slow ? 6000 : 3800); K.forEach(b => flip(b, false)); sfx.fold(); let left = o.p.length, turns = 0;
  c.hint(() => { const r = K.filter(b => !b.disabled && !b.classList.contains('up')); r.forEach(b => flip(b, true)); setTimeout(() => r.forEach(b => !b.disabled && flip(b, false)), 1200); });
  while (left) { const pick = () => new Promise(r => K.forEach(b => b.onclick = () => { if (!b.disabled && !b.classList.contains('up')) r(b); })); const a = await pick(); flip(a, true); sfx.pick(1); const b = await pick(); flip(b, true); sfx.pick(3); K.forEach(k => k.onclick = null); turns++; if (a.dataset.i === b.dataset.i) { await c.wait(250); a.disabled = b.disabled = true; a.classList.add('ok'); b.classList.add('ok'); sfx.ok(o.p.length - left); left--; c.mark(o, true, o.p[a.dataset.i][0], true); } else { await c.wait(c.slow ? 1500 : 950); flip(a, false); flip(b, false); } }
  e.burst(new THREE.Vector3(0, 1, 0), 50, 6); await c.wait(350); g.remove(); await c.good(turns <= o.p.length + 1 ? tx('Elefantengedächtnis') : tx('Alle Paare gefunden'));
}

// Zehnerstäbe und Einerwürfel als Bild zur Frage
export function rods(n) { const z = Math.floor(n / 10), e = n % 10, w = el('div', 'rods'); w.setAttribute('role', 'img'); w.setAttribute('aria-label', tx`${z} Zehnerstäbe und ${e} Einerwürfel`); for (let i = 0; i < z; i++) w.append(el('i', 'rod')); const u = el('div', 'units'); for (let i = 0; i < e; i++) u.append(el('i')); w.append(u); return w; }
export const filled = o => { let n = 0; return o.s.replace(/…/g, () => o.a[n++]); };

async function pyramide(c, list) {
  const e = c.e, wide = e.aspect > .9; e.wantSpeed = 3; e.target.set(0, -2.6, 2.4); e.camera([0, 1.5, 7.2], [0, 1.3, -6]);
  for (const o of list) {
    c.q(o.q, o); const w = Math.min(2.3, e.half(12) * .62), h = w * .56, g = new THREE.Group(), mi = v => String(v).replace('-', '−'), at = [[-1, 0], [0, 0], [1, 0], [-.5, 1], [.5, 1], [0, 2]]; g.position.set(0, wide ? .9 : 1.9, -5); e.fx.add(g); c.trash(g);
    const known = o.b.map((_, i) => o.g.includes(i)), S = o.b.map((v, i) => { const s = new THREE.Group(), box = new THREE.Mesh(new THREE.BoxGeometry(w * .95, h * .93, w * .5), mat({ color: known[i] ? e.world.bodyDark : e.world.accent, emissive: e.world.accent, emissiveIntensity: known[i] ? .05 : .45, fog: false })); box.position.z = -w * .26; s.add(box); s.position.set(at[i][0] * w, at[i][1] * h, 0); s.userData = { y: at[i][1] * h, box }; g.add(s); return s; });
    const face = (i, t, st) => { const s = S[i]; if (s.userData.k) e.drop(s.userData.k); const k = s.userData.k = e.card(t, w * .93, h * .9); k.position.z = .02; if (st) k.userData.draw(st); s.add(k); }; o.b.forEach((v, i) => face(i, known[i] ? mi(v) : '?'));
    if (!calm) c.tick((dt, t) => { g.rotation.y = Math.sin(t * .6) * .16; S.forEach((s, i) => { s.position.y = s.userData.y + Math.sin(t * 1.4 + i * 1.7) * .05; s.rotation.z = Math.sin(t * 1.1 + i * 2) * .012; }); });
    const solvable = i => !known[i] && TRI.some(T => T.includes(i) && T.every(k => k === i || known[k])), pad = el('div', 'pad'), neg = o.b.some(v => v < 0), K = [...'1234567890'].map(d => el('button', 'chip', d)), del = el('button', 'chip', '⌫'), sig = el('button', 'chip', '−'), ok = el('button', 'btn', tx('Setzen')); del.setAttribute('aria-label', tx('Löschen')); sig.setAttribute('aria-label', tx('Minus')); pad.append(...K, ...(neg ? [sig] : []), del, ok); c.ui.append(pad);
    let cur = -1, txt = '', clean = true, miss = 0; const choose = i => { if (cur >= 0 && !known[cur]) face(cur, '?'); cur = i; txt = ''; miss = 0; if (i >= 0) face(i, '?', 'sel'); }, put = d => { if (d === 'x') txt = txt.slice(0, -1); else if (d === '−') txt = txt[0] === '−' ? txt.slice(1) : '−' + txt; else if (txt.replace('−', '').length < 4) txt += d; sfx.tap(); face(cur, txt || '?', 'sel'); }, next = () => choose([5, 4, 3, 2, 1, 0].filter(solvable).pop() ?? -1); next();
    c.want = () => cur < 0 ? '' : mi(o.b[cur]); K.forEach(b => b.onclick = () => put(b.textContent)); del.onclick = () => put('x'); sig.onclick = () => put('−');
    c.hint(() => { const v = mi(o.b[cur]); txt = v.slice(0, Math.min(v.length, txt && v.startsWith(txt) ? txt.length + 1 : 1)); face(cur, txt, 'sel'); });
    await new Promise(res => {
      const set = async () => { if (!txt || cur < 0) return; const i = cur, right = txt === mi(o.b[i]); if (!right && miss++ < 1) { clean = false; sfx.no(); e.shake = .6; face(i, txt, 'no'); txt = ''; await c.wait(500); if (cur === i && !txt) face(i, '?', 'sel'); return; } known[i] = true; cur = -1; face(i, mi(o.b[i]), 'ok'); S[i].userData.box.material.color.set('#1f9d63'); if (right) { sfx.pick(known.filter(Boolean).length); e.burst(S[i].getWorldPosition(new THREE.Vector3()), 26, 4); } else sfx.no(); if (known.every(Boolean)) res(); else next(); };
      ok.onclick = set; c.on(window, 'keydown', ev => { if (!pad.isConnected) return; if (/^\d$/.test(ev.key)) put(ev.key); else if (ev.key === 'Backspace') put('x'); else if (ev.key === '-' && neg) put('−'); else if (ev.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON') set(); });
      c.on(c.ui, 'pointerdown', ev => { if (ev.target !== c.ui) return; const hit = e.pick(ev, S.flatMap(s => s.children)), i = S.findIndex(s => s === hit?.object.parent); if (i >= 0 && solvable(i)) { choose(i); sfx.tap(); } });
    });
    c.mark(o, clean); pad.remove(); if (!calm) await tween(c, 700, k => { g.rotation.x = -k * .25; g.position.z = -5 + Math.sin(k * Math.PI) * 1.4; }); const sol = TRI.map(([a, b, d]) => `${mi(o.b[a])} + ${mi(o.b[b])} = ${mi(o.b[d])}`).join(', '); clean ? await c.good(tx('Die Mauer steht')) : await c.bad(o, null, sol); e.drop(g);
  }
}

async function bruecke(c, list) {
  const e = c.e; e.wantSpeed = 6; e.target.set(0, -1.9, 1.8);
  for (const o of list) {
    c.q(o.q, o); const wrap = el('div', 'bridge'), deck = el('div', 'steg'), tray = el('div', 'planks'), G = []; if (o.l) deck.lang = o.l; o.s.split('…').forEach((t, i) => { if (i) { const g = el('span', 'gap'); g.style.setProperty('--n', Math.max(3, ...o.a.map(x => x.length), ...o.w.map(x => x.length))); G.push(g); deck.append(g); } t.split(/(\s+)/).forEach(w => w.trim() ? deck.append(el('span', 'wd', w)) : w && deck.append(' ')); });
    const B = shuffle([...o.a, ...o.w]).map(t => { const b = el('button', 'chip plank', t); tray.append(b); return b; }); wrap.append(deck, tray); c.ui.append(wrap); let left = G.length, ok = true, wrong = null, tries = 0; const mark = () => { G.forEach(g => g.classList.remove('now')); G.find(g => !g.dataset.v)?.classList.add('now'); }; mark();
    c.hint(() => { const b = B.find(b => !b.disabled && !o.a.includes(b.textContent)); if (b) { b.disabled = true; b.classList.add('used'); } });
    await new Promise(res => {
      const lay = async (b, g) => { if (!g || g.dataset.v || b.disabled) return; const i = G.indexOf(g); if (b.textContent === o.a[i]) { g.dataset.v = 1; g.textContent = b.textContent; g.classList.add('ok'); b.disabled = true; b.classList.add('used'); sfx.pick(i + 2); e.boost(.5); mark(); if (!--left) res(); return; } ok = false; wrong ||= b.textContent; sfx.no(); e.shake = .5; b.classList.add('no'); setTimeout(() => b.classList.remove('no'), 450); if (++tries > 2) res(); };
      B.forEach(b => { let s = null; c.on(b, 'pointerdown', ev => { if (b.disabled) return; s = [ev.clientX, ev.clientY]; try { b.setPointerCapture(ev.pointerId); } catch { /* Test */ } b.classList.add('drag'); }); c.on(b, 'pointermove', ev => { if (s) b.style.translate = `${ev.clientX - s[0]}px ${ev.clientY - s[1]}px`; }); const up = ev => { if (!s) return; const far = Math.hypot(ev.clientX - s[0], ev.clientY - s[1]) > 14; s = null; b.classList.remove('drag'); b.style.translate = ''; if (!far) return; b.dataset.drag = 1; setTimeout(() => delete b.dataset.drag, 60); const g = G.filter(g => !g.dataset.v).map(g => { const r = g.getBoundingClientRect(); return [Math.max(r.x - ev.clientX, ev.clientX - r.right, 0) + Math.max(r.y - ev.clientY, ev.clientY - r.bottom, 0), g]; }).sort((a, b) => a[0] - b[0])[0]; if (g && g[0] < 60) lay(b, g[1]); }; c.on(b, 'pointerup', up); c.on(b, 'pointercancel', up); b.onclick = () => { if (!b.dataset.drag) lay(b, G.find(g => !g.dataset.v)); }; });
    });
    G.forEach((g, i) => { g.textContent = o.a[i]; g.classList.remove('now'); g.classList.add('ok'); }); tray.remove(); c.mark(o, ok, wrong); if (ok) { e.burst(new THREE.Vector3(0, 1.6, 0), 50, 6); e.barrel(); } await c.wait(500); ok ? await c.good(tx('Die Brücke hält')) : await c.bad(o, wrong, filled(o)); wrap.remove();
  }
}

export function knullMesh(size = 1.9) {
  // Zerknülltes Papier: unregelmässige, scharf geknickte Flächen. Was tiefer liegt, ist dunkler
  const g = new THREE.IcosahedronGeometry(1, 11), p = g.attributes.position, n = p.count, A = new Float32Array(n * 4), C = new Float32Array(n * 3), V = new THREE.Vector3(), seen = new Map(); let seed = 11; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, dir = () => new THREE.Vector3(R() - .5, R() - .5, R() - .5).normalize();
  const big = Array.from({ length: 26 }, () => [dir(), .88 + R() * .14]), folds = [[2.4, .10], [3.1, .085], [4.3, .06], [5.6, .045]].map(([f, h]) => [dir().multiplyScalar(f), R() * 9, h]), falt = x => Math.abs((x - Math.floor(x)) * 2 - 1) - .5;
  for (let i = 0; i < n; i++) {
    V.fromBufferAttribute(p, i).normalize(); const key = [V.x, V.y, V.z].map(v => Math.round(v * 1e3)).join(); let q = seen.get(key);
    if (!q) { V.x += (R() - .5) * .10; V.y += (R() - .5) * .10; V.z += (R() - .5) * .10; V.normalize(); let r = 1.14, d = 0; for (const [q, h] of big) { const c = V.dot(q); if (c > .3) r = Math.min(r, h / c); } for (const [q, o, h] of folds) d += h * falt(V.dot(q) * .5 + o); d += (R() - .5) * .055; seen.set(key, q = [V.x, V.y, V.z, r + d, Math.max(.5, Math.min(1, .88 + d * 2.2))]); }
    A.set(q.slice(0, 4), i * 4); C.set([q[4], q[4] * .985, q[4] * .95], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); const M = mat({ color: '#fbf4e4', emissive: '#6b5a48', emissiveIntensity: .16, fog: false }); M.vertexColors = true; const m = new THREE.Mesh(g, M);
  m.userData.smooth = s => { for (let i = 0; i < n; i++) { const k = i * 4, r = THREE.MathUtils.lerp(A[k + 3], 1, s) * size; p.setXYZ(i, A[k] * r, A[k + 1] * r, A[k + 2] * r); } p.needsUpdate = true; g.computeVertexNormals(); }; m.userData.smooth(0); return m;
}
async function knull(c, list) {
  const e = c.e; e.wantSpeed = 20; e.target.set(0, -1.9, 2.4); e.camera([0, 1.3, 7], [0, 1.2, -4]); const S = e.aspect > .9 ? 1.9 : Math.min(1.75, e.half(10.4) * .62), g = new THREE.Group(), ball = knullMesh(S); g.add(ball); g.position.set(0, 1.4, -40); e.fx.add(g); c.trash(g); let vx = 0, vy = 0, down = null, sz = 1; sfx.crumple();
  const bar = el('div', 'tip', tx('Dreh den Knüll und tipp auf die Antwort')); c.ui.append(bar);
  c.tick((dt, t) => { if (!down) { vx *= 1 - 2.5 * dt; vy *= 1 - 2.5 * dt; g.rotation.y += (vx + (calm ? 0 : .22)) * dt; g.rotation.x += (-g.rotation.x * 2 + vy) * dt; } g.scale.setScalar(sz * (1 + (calm ? 0 : Math.sin(t * 2.2) * .015))); }); await tween(c, 900, k => g.position.z = -40 + 36.6 * ease(k)); e.shake = 1; let done = 0;
  for (const src of list) {
    const o = toChoice(src.o, src.sub), A = opts(o, 4), n = Math.max(3, A.length); c.q(o.q, o); const w = Math.min(S * 1.28, 2.4), cards = A.map((a, i) => { const k = e.card(a, w, w * .56), th = i / n * Math.PI * 2, ph = (i % 2 ? .22 : -.18); k.material.side = THREE.FrontSide; k.position.set(Math.sin(th) * Math.cos(ph), Math.sin(ph), Math.cos(th) * Math.cos(ph)).multiplyScalar(S * 1.13); k.lookAt(k.position.clone().multiplyScalar(2)); g.add(k); return k; });
    c.hint(() => { const k = cards.find((k, i) => k.visible && A[i] !== o.a); if (k) k.visible = false; });
    const pick = await new Promise(res => { let s, mv = 0, lt = 0; const offs = [], end = i => { offs.forEach(f => f()); down = null; res(i); }; offs.push(c.on(c.ui, 'pointerdown', ev => { down = s = [ev.clientX, ev.clientY]; mv = 0; lt = performance.now(); vx = vy = 0; }), c.on(window, 'pointermove', ev => { if (!down) return; const dx = ev.clientX - s[0], dy = ev.clientY - s[1], now = performance.now(), d = Math.max(.008, (now - lt) / 1000); lt = now; mv += Math.abs(dx) + Math.abs(dy); g.rotation.y += dx * .011; g.rotation.x = clamp(g.rotation.x + dy * .006, -.7, .7); vx = clamp(dx * .011 / d, -7, 7); s = [ev.clientX, ev.clientY]; }), c.on(window, 'pointerup', ev => { if (!down) return; down = null; if (mv < 10) { vx = 0; const h = e.pick(ev, [...cards.filter(k => k.visible), ball]); const i = cards.indexOf(h?.object); if (i >= 0) end(i); } }), c.on(window, 'keydown', ev => { if (ev.key === 'ArrowLeft') vx = -4; if (ev.key === 'ArrowRight') vx = 4; if (ev.key === 'Enter') { const v = new THREE.Vector3(); end(cards.map((k, i) => [k.visible ? k.getWorldPosition(v).z : -99, i]).sort((a, b) => b[0] - a[0])[0][1]); } }), keys(c, i => cards[i]?.visible && end(i))); c.pickKnull = end; });
    const ok = A[pick] === o.a; cards[pick].userData.draw(ok ? 'ok' : 'no'); c.mark(src.o, ok, src.sub); if (ok) { done++; sfx.crumple(); const s0 = sz, a = (done - 1) / list.length, b = done / list.length; e.burst(new THREE.Vector3(0, 1.6, -1), 60, 7); tween(c, 500, k => { ball.userData.smooth(a + (b - a) * k); sz = s0 - .1 * k; }); await c.good(done === list.length ? tx('Glatt gestrichen') : ''); } else { e.shake = 1.2; sfx.crumple(); await c.bad(o, A[pick]); } cards.forEach(k => e.drop(k));
  }
  sfx.win(); e.burst(new THREE.Vector3(0, 1.4, -2), 120, 9); await tween(c, 700, k => { g.scale.setScalar(Math.max(.001, 1 - k)); g.rotation.y += .3; });
}

export const GAMES = {
  flug: { k: 'Flieg durch das richtige Tor!', f: flug, name: 'Durchflug', how: 'Steuere durch das richtige Tor. Antippen gibt Schub.', g: 'side', d3: 1 }, schleuder: { k: 'Ziehen, zielen, loslassen!', f: schleuder, name: 'Schleuder', how: 'Nach unten ziehen, zielen, loslassen.', g: 'pull', d3: 1 }, schwarm: { k: 'Tipp alle richtigen an!', f: schwarm, name: 'Schwarm', how: 'Tippe alle richtigen an. Lass die falschen ziehen.', g: 'tap', d3: 1 },
  weiche: { k: 'Links oder rechts?', box: 1, f: weiche, name: 'Weiche', how: 'Wische jede Karte auf die richtige Seite.', g: 'side' }, turm: { k: 'Bau den Turm der Reihe nach!', f: turm, name: 'Turmbau', how: 'Tippe die Teile der Reihe nach an. Das erste kommt nach unten.', g: 'tap', d3: 1 }, netz: { k: 'Fahr das Wort ab!', box: 1, f: netz, name: 'Buchstabennetz', how: 'Fahre mit dem Finger durch die Buchstaben.', g: 'draw' }, lampe: { k: 'Finde den Fehler!', f: lampe, name: 'Taschenlampe', how: 'Leuchte alles ab und stell den Fehler.', g: 'draw' },
  lot: { k: 'Wie hoch ist es?', box: 1, f: lot, name: 'Echolot', how: 'Zieh den Flieger auf die richtige Höhe.', g: 'up' }, tresor: { k: 'Knack das Schloss!', box: 1, f: tresor, name: 'Zahlenschloss', how: 'Rechne es aus und dreh die Räder.', g: 'up' }, sternbild: { k: 'Verbinde, was passt!', box: 1, f: sternbild, name: 'Sternbild', how: 'Zieh Linien zwischen dem, was zusammengehört.', g: 'draw' }, memory: { k: 'Finde die Paare!', box: 1, f: memory, name: 'Gedächtnisflug', how: 'Merk dir die Karten, dann finde die Paare.', g: 'tap' },
  pyramide: { k: 'Rechne die Steine aus!', f: pyramide, name: 'Schwebemauer', how: 'Rechne aus, was auf den leeren Steinen steht.', g: 'tap', d3: 1 }, bruecke: { k: 'Leg das richtige Wort hinein!', box: 1, f: bruecke, name: 'Wortbrücke', how: 'Zieh die passenden Wörter in die Lücken.', g: 'draw' },
  knull: { k: 'Dreh ihn und tipp die Antwort!', f: knull, name: 'Der Knüll', how: 'Alles, was vorhin gehakt hat, steckt in ihm. Streich ihn glatt.', g: 'spin', d3: 1 },
};
// Regie: verteilt Bausteine auf Mechaniken. Zuletzt gespielte kommen hinten dran, 3D und Fingerspiel wechseln sich ab.
export function direct(items, n, recent = []) {
  const by = t => shuffle(items.filter(o => o.t === t)), ch = items.filter(o => o.t === 'choice'), pool = [], num = shuffle(ch.filter(o => /^\d{1,4}$/.test(o.a))), used = new Set();
  const isNum = num.length >= 5 ? num.slice(0, 2) : []; if (isNum.length) { pool.push(['tresor', isNum]); isNum.forEach(o => used.add(o)); }
  const pr = by('pairs'); let two = shuffle(['sternbild', 'memory']); if (recent.lastIndexOf(two[0]) > recent.lastIndexOf(two[1])) two.reverse(); pr.slice(0, 2).forEach((o, i) => pool.push([two[i], [o]]));
  by('order').slice(0, 1).forEach(o => pool.push(['turm', [o]])); by('sort').slice(0, 1).forEach(o => pool.push(['weiche', [o]])); by('multi').slice(0, 1).forEach(o => pool.push(['schwarm', [o]]));
  const w = by('word').slice(0, 2), f = by('fix').slice(0, 2), nb = by('number').slice(0, 2); if (w.length) pool.push(['netz', w]); if (f.length) pool.push(['lampe', f]); if (nb.length) pool.push(['lot', nb]);
  const py = by('pyr').slice(0, 2), fi = by('fill').slice(0, 2); if (py.length) pool.push(['pyramide', py]); if (fi.length) pool.push(['bruecke', fi]);
  const rest = ch.filter(o => !used.has(o)); while (rest.length < 5 && items.some(o => o.t !== 'choice')) rest.push(toChoice(shuffle(items.filter(o => o.t !== 'choice'))[0]));
  const flights = []; if (rest.length) flights.push(['flug', rest.slice(0, 3)]); if (rest.length > 3) flights.push(['schleuder', rest.slice(3, 5)]); if (rest.length > 6 && n > 7) flights.push(['flug', rest.slice(5, 8)]); if (Math.random() < .5 && flights[1]) [flights[0][0], flights[1][0]] = [flights[1][0], flights[0][0]];
  const age = k => { const i = recent.lastIndexOf(k); return i < 0 ? 99 : recent.length - i; }; pool.sort((a, b) => age(b[0]) + Math.random() * 4 - age(a[0]) - Math.random() * 4);
  const pickd = [...flights.slice(0, n > 5 ? 3 : 1)]; pickd.push(...pool.slice(0, Math.max(0, n - 1 - pickd.length)));
  const out = [], A = shuffle(pickd.filter(s => GAMES[s[0]].d3)), B = shuffle(pickd.filter(s => !GAMES[s[0]].d3)); while (A.length || B.length) { const last = out[out.length - 1], src = !out.length ? (A.length ? A : B) : GAMES[last[0]].d3 ? (B.length ? B : A) : (A.length ? A : B); out.push(src.shift()); }
  return out;
}
