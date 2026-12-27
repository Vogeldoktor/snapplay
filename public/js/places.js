// Wo die Bewohner in den gerechneten Bildern leben und wie sich jede Welt bewegt.
// x, y: Bildmitte 0, volle Bildhöhe 1. s: Höhe des Wesens. z: Tiefe (0 fern, 1 nah). haze: Dunst. vx: zieht quer durchs Bild.
// kind: 1 schwimmen, 2 pulsieren, 3 Flügelschlag, 4 stehen und atmen, 5 schlängeln, 6 zappeln
export { MINI } from './mini.js';
const steht = { kind: 4, amp: .012 }, vogel = { frames: 16, atlas: [4, 4] };
export const PLACES = {
  tiefsee: {
    schwarm: [{ f: ['fisch0', 'fisch1', 'fisch2'], n: 33, s: .021, x: -.07, y: .07, z: .8, box: [.24, .11], bob: .03, kind: 6, amp: .06 }, { f: ['fisch1', 'fisch0'], n: 30, s: .012, x: .10, y: .24, z: .4, box: [.18, .07], bob: .03, kind: 6, amp: .06, haze: .35 }],
    qualle: [{ f: 'qualle', s: .155, x: .13, y: .17, z: .9, bob: .025, kind: 2, amp: .09, call: 'glas' }, { f: 'qualle', s: .08, x: -.14, y: .27, z: .5, bob: .02, kind: 2, amp: .09, haze: .3, call: 'glas' }, { f: 'qualle', s: .055, x: .02, y: .13, z: .35, bob: .02, kind: 2, amp: .09, haze: .45, call: 'glas' }],
    wal: [{ f: 'wal', s: .13, x: -.5, y: .27, z: .3, vx: .011, span: 1.9, arc: .03, kind: 1, amp: .10, haze: .42, call: 'wal' }],
    schildkroete: [{ f: 'schildkroete', s: .10, x: .3, y: .02, z: .9, vx: -.014, span: 1.5, arc: .05, kind: 3, amp: .035, turn: .06, haze: .1 }],
    manta: [{ f: 'manta', s: .13, x: .6, y: .33, z: .6, vx: .019, span: 1.7, arc: -.04, kind: 3, amp: .08, turn: .05, haze: .22, call: 'wal' }] },
  orbit: {
    astro: [{ f: 'astro', s: .135, x: .03, y: .06, z: 1, bob: .018, turn: .28 }],
    komet: [{ s: .10, asp: 3, x: 0, y: .31, z: .1, vx: .028, span: 2.4, arc: .06, tilt: -.16, call: 'glas' }],
    station: [{ f: 'station', s: .085, x: -.03, y: .37, z: .3, bob: .008, bs: .2, turn: .07 }],
    qualle: [{ f: 'sternqualle', s: .12, x: -.17, y: .16, z: .9, bob: .025, kind: 2, amp: .09, call: 'glas' }, { f: 'sternqualle', s: .07, x: .16, y: -.10, z: .7, bob: .02, kind: 2, amp: .09, call: 'glas' }],
    sternwal: [{ f: 'sternwal', s: .13, x: .4, y: .24, z: .35, vx: .012, span: 1.9, arc: .05, kind: 1, amp: .10, call: 'wal' }] },
  urzeit: {
    langhals: [{ f: 'langhals', s: .25, x: -.155, y: -.015, z: .9, ...steht, haze: .10, call: 'brumm' }, { f: 'langhals', s: .075, x: -.075, y: -.075, z: .4, ...steht, haze: .5, call: 'brumm' }],
    flugsaurier: [{ f: 'flugsaurier', s: .12, x: 0, y: .27, z: .8, vx: .034, span: 1.6, arc: .05, ...vogel, call: 'ruf' }, { f: 'flugsaurier', s: .055, x: .7, y: .38, z: .4, vx: -.022, span: 1.6, ...vogel, haze: .3, call: 'ruf' }],
    trike: [{ f: 'trike', s: .095, x: .165, y: -.175, z: 1, ...steht, flip: -1, call: 'brumm' }],
    trex: [{ f: 'trex', s: .115, x: .15, y: -.065, z: .6, ...steht, flip: -1, haze: .26, call: 'brumm' }],
    falter: [{ f: ['falter_urzeit0', 'falter_urzeit1', 'falter_urzeit2'], n: 15, s: .024, x: .08, y: -.09, z: 1, box: [.3, .16], bob: .02, flap: 1 }] },
  gipfel: {
    ballon: [{ f: 'ballon0', s: .19, x: .115, y: .05, z: .9, bob: .02, bs: .3, turn: .04 }, { f: 'ballon1', s: .085, x: -.165, y: .06, z: .4, bob: .015, bs: .25, turn: .04, haze: .16 }, { f: 'ballon2', s: .055, x: .0, y: .30, z: .2, bob: .012, bs: .2, haze: .3 }, { f: 'ballon3', s: .045, x: .21, y: .33, z: .2, bob: .012, bs: .2, haze: .35 }],
    adler: [{ f: 'adler', s: .12, x: .1, y: .32, z: .8, vx: .032, span: 1.6, arc: .06, ...vogel, call: 'ruf' }, { f: 'adler', s: .05, x: .6, y: .22, z: .4, vx: -.02, span: 1.6, ...vogel, haze: .2, call: 'ruf' }],
    murmel: [{ f: 'murmel', s: .085, x: .175, y: -.265, z: 1, ...steht, flip: -1, call: 'ruf' }],
    steinbock: [{ f: 'steinbock', s: .12, x: .195, y: -.145, z: 1, ...steht, flip: -1, call: 'brumm' }],
    falter: [{ f: ['falter_gipfel0', 'falter_gipfel1', 'falter_gipfel2'], n: 15, s: .021, x: .13, y: -.17, z: 1, box: [.24, .14], bob: .02, flap: 1 }] },
  nacht: {
    katze: [{ f: 'katze', s: .125, x: -.165, y: -.155, z: 1, ...steht, amp: .006, call: 'katze' }],
    bahn: [{ f: 'bahn', s: .03, x: 0, y: .115, z: .3, vx: .05, span: 1.9, haze: .12, call: 'gong' }],
    eule: [{ f: 'eule', s: .12, x: .2, y: .22, z: .9, vx: -.036, span: 1.6, arc: .05, ...vogel, call: 'ruf' }],
    ballon: [{ f: 'lampion', s: .13, x: -.11, y: .17, z: .8, bob: .02, bs: .3, turn: .05 }, { f: 'lampion', s: .06, x: .09, y: .30, z: .4, bob: .015, bs: .25, turn: .05, haze: .12 }],
    drache: [{ f: 'drache', s: .075, x: .3, y: .25, z: .5, vx: .024, span: 1.9, arc: .05, kind: 5, amp: .11, call: 'gong' }] } };
export const WOWS = {
  tiefsee: { f: ['wal'], s: .42, y: .06, arc: .09, dur: 7, kind: 1, amp: .10 }, orbit: { f: ['sternwal'], s: .42, y: .06, arc: .09, dur: 7, kind: 1, amp: .10 },
  urzeit: { f: ['trex'], s: .56, y: -.08, dur: 5.5, move: 'step', kind: 4, amp: .014 }, gipfel: { f: ['ballon0', 'ballon1', 'ballon2', 'ballon3'], s: .40, dur: 7.5, move: 'rise' }, nacht: { f: ['drache'], s: .26, y: .08, arc: .08, dur: 6.5, kind: 5, amp: .12 } };
// sun: Lichtquelle im Bild, ray/rays: Strahlen, fog/mist: ziehender Dunst, flow: Wolken, sea: Lichtnetz am Grund, calm: Ruheton bei offener Frage
export const MOOD = {
  tiefsee: { sun: [-.04, .66], ray: [.55, .95, 1], rays: .42, fog: [.16, .56, .74], mist: .10, flow: .05, wind: 2.4, glow: 1, sea: .3, calm: [.05, .21, .32] },
  orbit: { sun: [.6, .4], ray: [1, .8, .6], rays: 0, fog: [.30, .16, .40], mist: 0, flow: 0, wind: 1, glow: 1, fall: 1, calm: [.13, .09, .19] },
  urzeit: { sun: [-.42, .46], ray: [1, .86, .56], rays: .40, fog: [.93, .88, .74], mist: .42, flow: .07, wind: 1.5, fall: 1, calm: [.27, .33, .25] },
  gipfel: { sun: [-.52, .48], ray: [1, .93, .8], rays: .22, fog: [.88, .92, .97], mist: .38, flow: .08, wind: 1, fall: 1, calm: [.27, .38, .46] },
  nacht: { sun: [.02, .43], ray: [.6, .62, 1], rays: .06, fog: [.42, .20, .42], mist: .16, flow: .04, wind: .8, glow: .5, calm: [.10, .08, .17] } };
