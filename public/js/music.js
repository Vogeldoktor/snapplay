// Musik, die beim Lernen hilft statt stört. Quellen und Begründung: docs/lernumfeld.md
// Solange eine Frage offen ist, steht der Klang still: kein Gesang, keine Melodie, kein Schlagzeug, nur ein liegender Akkord.
// Jede richtige Antwort spielt den nächsten Takt der Weltmelodie. So baut das Kind das Lied selbst, und nach der Landung erklingt es ganz.
const hz = m => 440 * 2 ** ((m - 69) / 12);
const DORISCH = [0, 2, 3, 5, 7, 9, 10], LYDISCH = [0, 2, 4, 6, 7, 9, 11], MIXO = [0, 2, 4, 5, 7, 9, 10], DUR = [0, 2, 4, 5, 7, 9, 11], MOLL = [0, 2, 3, 5, 7, 8, 10];
// root: Grundton (MIDI). bars: Grundstufe des Akkords je Takt. lied: je Takt [Stufe, Schläge], Stufe 7 ist eine Oktave höher
export const LIEDER = {
  tiefsee: { root: 50, scale: DORISCH, tempo: 72, lead: 'glocke', natur: 'meer', bars: [0, 3, 0, 3, 6, 2, 3, 0], lied: [[[4, 2], [7, 2]], [[7, 1], [8, 1], [5, 2]], [[4, 3], [2, 1]], [[3, 2], [5, 2]], [[6, 2], [8, 2]], [[9, 2], [6, 1], [4, 1]], [[5, 2], [3, 2]], [[4, 4]]] },
  orbit: { root: 53, scale: LYDISCH, tempo: 66, lead: 'harfe', natur: 'raum', bars: [0, 1, 0, 4, 5, 2, 1, 0], lied: [[[4, 2], [9, 2]], [[8, 3], [10, 1]], [[9, 2], [7, 2]], [[6, 2], [8, 2]], [[9, 2], [7, 1], [5, 1]], [[6, 2], [4, 2]], [[5, 2], [8, 2]], [[7, 4]]] },
  urzeit: { root: 55, scale: MIXO, tempo: 88, lead: 'marimba', natur: 'bach', bars: [0, 6, 3, 0, 0, 6, 3, 0], lied: [[[0, 1], [2, 1], [4, 1], [2, 1]], [[3, 1], [6, 2], [3, 1]], [[5, 1], [7, 1], [5, 2]], [[4, 3], [2, 1]], [[7, 1], [4, 1], [2, 1], [4, 1]], [[6, 1], [8, 1], [6, 2]], [[5, 1], [7, 1], [3, 2]], [[7, 4]]] },
  gipfel: { root: 50, scale: DUR, tempo: 76, lead: 'floete', natur: 'wind', bars: [0, 4, 5, 3, 0, 4, 3, 0], lied: [[[4, 2], [7, 1], [9, 1]], [[8, 3], [6, 1]], [[7, 2], [9, 2]], [[7, 2], [5, 2]], [[4, 2], [7, 1], [9, 1]], [[11, 2], [8, 2]], [[10, 2], [7, 2]], [[7, 4]]] },
  nacht: { root: 52, scale: MOLL, tempo: 80, lead: 'klavier', natur: 'regen', bars: [0, 3, 6, 2, 5, 3, 4, 0], lied: [[[4, 1.5], [2, .5], [4, 2]], [[5, 1.5], [3, .5], [7, 2]], [[6, 1.5], [3, .5], [8, 2]], [[6, 2], [4, 2]], [[7, 1.5], [9, .5], [7, 2]], [[5, 2], [7, 2]], [[6, 2], [4, 1], [1, 1]], [[2, 2], [0, 2]]] },
};
// Mischpult je Situation. hell: Grenzfrequenz, tempo: fester Puls statt Welttempo, halt: Akkord bleibt liegen, bis eine Antwort stimmt
export const LAGEN = {
  entdecken: { flaeche: .8, puls: .55, lied: .85, natur: .7, hell: 4200 },
  staunen: { flaeche: 1, puls: .9, lied: 1.1, natur: .6, hell: 7000 },
  atmen: { flaeche: .75, puls: 0, lied: 0, natur: .8, hell: 2400, halt: 1 },
  rechnen: { flaeche: .34, puls: .3, lied: 0, natur: .3, hell: 1500, halt: 1, tempo: 62 },
  lesen: { flaeche: .17, puls: 0, lied: 0, natur: .2, hell: 750, halt: 1 },
};
// Welche Lage passt zur Aufgabe? Alles mit Sprache oder Merken braucht am meisten Ruhe, reines Rechnen verträgt einen gleichmässigen Puls.
const MERKEN = new Set(['netz', 'lampe', 'bruecke', 'memory', 'turm']), WORT = /[a-zà-öø-ÿ]{3,}/gi, words = t => (String(t ?? '').match(WORT) || []).length;
export function lageFor(kind, list) {
  if (MERKEN.has(kind)) return 'lesen'; if (kind === 'pyramide') return 'rechnen';
  const zahl = o => { o = o.o || o; if (o.l) return false; const A = [o.a, ...(o.w || []), ...(o.r || []), ...(o.p || []).flat(), ...(o.i || []).flat().filter(x => typeof x === 'string')].filter(x => x !== undefined && !Array.isArray(x)); return A.length > 0 && A.every(a => /\d/.test(a) && words(a) < 2) && words(o.q) <= 8; };
  return list.length && list.every(zahl) ? 'rechnen' : 'lesen';
}
export function band(ac, out) {
  const G = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; }, F = (type, f, q, to) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  // Raum: weicher Nachhall aus gefiltertem Rauschen
  const all = G(1, out), wet = G(.5, all), hall = ac.createConvolver(); hall.connect(wet); { const n = ac.sampleRate * 2.6 | 0, b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const t = i / n; y += (Math.random() * 2 - 1 - y) * (.55 - .45 * t); d[i] = y * (1 - t) ** 3; } } hall.buffer = b; }
  const bus = G(.8, all); bus.connect(hall); const hell = F('lowpass', 4000, .4, bus), L = { flaeche: G(0, hell), puls: G(0, hell), lied: G(0, bus), natur: G(0, all) }, solo = G(.95, bus);
  let W = LIEDER.tiefsee, id = 'tiefsee', lage = 'entdecken', art = 'an', bar = 0, beat = 0, next = 0, held = null, wind = null;
  const deg = (k, o = 0) => W.root + 12 * o + W.scale[(k % 7 + 7) % 7] + 12 * Math.floor(k / 7);
  const env = (g, t, a, v, len) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0004, t + len); };
  const osc = (type, f, t, end, to, cents = 0) => { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = cents; o.connect(to); o.start(t); o.stop(end); return o; };
  const part = (type, f, t, a, v, len, to) => { const g = ac.createGain(); env(g, t, a, v, len); g.connect(to); return osc(type, f, t, t + len + .05, g); };
  const LEAD = {
    glocke(f, t, len, v, to) { const m = ac.createOscillator(), mg = ac.createGain(), l = len + 1.8, o = part('sine', f, t, .006, v, l, to); m.frequency.value = f * 3.01; mg.gain.setValueAtTime(f * 1.1, t); mg.gain.exponentialRampToValueAtTime(1, t + .7); m.connect(mg).connect(o.frequency); m.start(t); m.stop(t + l); part('sine', f * 2, t, .006, v * .18, .9, to); },
    harfe(f, t, len, v, to) { [[1, 1, 2.4], [2, .42, 1.5], [3, .16, .9], [4.01, .07, .5]].forEach(([k, a, d]) => part('sine', f * k, t, .004, v * a, d, to)); },
    marimba(f, t, len, v, to) { part('sine', f, t, .003, v * 1.15, .85, to); part('sine', f * 3.95, t, .002, v * .3, .16, to); part('sine', f * 9.2, t, .001, v * .06, .05, to); },
    klavier(f, t, len, v, to) { const l = F('lowpass', Math.min(3200, f * 5), .3, to); [[1, 1, 2.2], [2, .34, 1.4], [3, .16, .8], [4, .07, .5]].forEach(([k, a, d]) => { part('sine', f * k, t, .009, v * a * .75, d, l); part('sine', f * k * 1.0016, t, .009, v * a * .35, d, l); }); },
    floete(f, t, len, v, to) { const g = G(0, to), e = t + len; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * .85, t + .09); g.gain.setValueAtTime(v * .75, Math.max(t + .1, e - .12)); g.gain.linearRampToValueAtTime(0, e + .22); const o = osc('sine', f, t, e + .3, g), h = G(.14, g); osc('triangle', f * 2, t, e + .3, h); const vb = ac.createOscillator(), vg = ac.createGain(); vb.frequency.value = 4.8; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * .005, t + .5); vb.connect(vg).connect(o.frequency); vb.start(t); vb.stop(e + .3); },
  };
  // Fläche: Akkord mit weiter Lage und None, zwei leicht verstimmte Stimmen je Ton
  const pad = (b, t, len) => { const r = W.bars[b], g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 1.3); g.connect(L.flaeche); const O = []; [[r - 7, .15], [r, .1], [r + 4, .085], [r + 9, .06], [r + 8, .03]].forEach(([k, v]) => { const n = ac.createGain(); n.gain.value = v; n.connect(g); for (const c of [-3, 3]) { const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = hz(deg(k)); o.detune.value = c; o.connect(n); o.start(t); O.push(o); } }); const off = (t1, rel = 1.8) => { g.gain.setTargetAtTime(0, t1, rel / 4); O.forEach(o => o.stop(t1 + rel * 1.6)); }; if (len) off(t + len, 1.8); return { off }; };
  // Natur: gleichmässiges Rauschen ohne einzelne Ereignisse, je Welt anders gefärbt
  const NATUR = { meer: [['lowpass', 420, .5, .6, .09, 160]], raum: [['lowpass', 170, .8, .65, .05, 40]], bach: [['bandpass', 850, .5, .34, .21, 120], ['bandpass', 2600, .7, .1, .33, 400]], wind: [['bandpass', 430, .7, .7, .07, 170]], regen: [['bandpass', 1500, .3, .24, .06, 150]] };
  const rauschen = (() => { const n = ac.sampleRate * 7 | 0, x = ac.sampleRate, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let p = 0, q = 0; const a = new Float32Array(n + x); for (let i = 0; i < n + x; i++) { const w = Math.random() * 2 - 1; p = .985 * p + w * .09; q = .7 * q + w * .25; a[i] = (p + q * .5) * .5; } for (let i = 0; i < n; i++) { const k = i < x ? i / x : 1; d[i] = a[i] * Math.sqrt(k) + (k < 1 ? a[n + i] * Math.sqrt(1 - k) : 0); } return b; })();
  const natur = t => { wind?.(t); const g = G(0, L.natur), S = []; g.gain.setTargetAtTime(1, t, .8); for (const [type, f, q, v, rate, depth] of NATUR[W.natur]) { const s = ac.createBufferSource(), l = ac.createOscillator(), lg = ac.createGain(), b = F(type, f, q, G(v, g)); s.buffer = rauschen; s.loop = true; s.connect(b); l.frequency.value = rate; lg.gain.value = depth; l.connect(lg).connect(b.frequency); s.start(t); l.start(t); S.push(s, l); } wind = t1 => { g.gain.setTargetAtTime(0, t1, .4); S.forEach(s => s.stop(t1 + 2.5)); }; };
  const mix = (t, tau = .9) => { const M = LAGEN[lage]; for (const k of ['flaeche', 'puls', 'lied']) L[k].gain.setTargetAtTime(art === 'an' ? M[k] : 0, t, tau); L.natur.gain.setTargetAtTime(art === 'aus' ? 0 : M.natur * (art === 'natur' ? 1.5 : 1), t, tau); hell.frequency.setTargetAtTime(M.hell, t, tau); };
  const lead = (k, t, len, v, to) => LEAD[W.lead](hz(deg(k, 1)), t, len, v, to);
  const drop = t => { held?.off(t, .9); held = null; };
  const api = {
    get lage() { return lage; }, get bar() { return bar; },
    welt(w, t) { if (!LIEDER[w] || (w === id && wind)) return; id = w; W = LIEDER[w]; bar = beat = 0; next = t + .1; drop(t); natur(t); mix(t); },
    // Lage wechseln. Nach der Landung (von vorn) beginnt das Lied beim ersten Takt
    stimmung(l, t, vorn) { if (l === lage && !vorn) return; const alt = LAGEN[lage], neu = LAGEN[l]; lage = l; if (vorn) bar = 0; if (!neu.halt) { drop(t); if (alt.halt || vorn) { beat = 0; next = t + .15; } } mix(t, neu.halt ? .7 : .5); },
    art(a, t) { art = a; mix(t, .3); },
    leise(on, t) { all.gain.setTargetAtTime(on ? .22 : 1, t, on ? .08 : .5); },
    // Töne des gerade klingenden Akkords, damit Geräusche nie daneben liegen
    ton: n => hz(deg(W.bars[bar] + [0, 2, 4, 7, 9, 11, 14][n % 7], 1)),
    // Der nächste Takt der Melodie als Antwort auf eine richtige Lösung
    takt(t) { bar = (bar + 1) % 8; if (LAGEN[lage].halt && art === 'an') { drop(t); held = pad(bar, t); } let u = t + .02; const s = .2; for (const [k, d] of W.lied[bar]) { lead(k, u, Math.max(.3, d * s), .2, solo); u += d * s; } lead(W.bars[bar], t + .02, .5, .07, solo); },
    // Alles bis zum Zeitpunkt t1 vorausplanen
    plan(t0, t1) {
      if (!wind) { natur(t0); mix(t0, .4); } if (next < t0) next = t0 + .05; const M = LAGEN[lage];
      while (next < t1) {
        if (art === 'an') {
          const s = 60 / (M.tempo || W.tempo), r = W.bars[bar];
          if (M.halt) { if (!held) held = pad(bar, next); }
          else if (beat % 4 === 0) { pad(bar, next, s * 4); let u = next; for (const [k, d] of W.lied[bar]) { lead(k, u, d * s, .15, L.lied); u += d * s; } }
          if (M.puls) { if (M.halt) part('sine', hz(deg(r)), next, .02, .13, .8, L.puls); else { part('sine', hz(deg(r, -1)), next, .015, beat % 2 ? .09 : .2, s * 1.4, L.puls); [2, 4].forEach((k, i) => part('triangle', hz(deg(r + k)), next + s * (i + 1) / 3 * 1.5 % s, .008, .035, .5, L.puls)); } }
          next += s; if (++beat % 4 === 0 && !M.halt) bar = (bar + 1) % 8;
        } else next += .5;
      }
    },
  };
  return api;
}
