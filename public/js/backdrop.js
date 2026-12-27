// Kulisse: in Blender gerechnete Bildebenen (Himmel, Ferne, Mitte, Vordergrund) und Bewohner, die der Shader bewegt.
// Die Bilder liegen in public/welten, die Bauanleitung dazu in blender/. Koordinaten p: Bildmitte 0, volle Bildhöhe 1.
import { THREE, U, NOISE } from './geo.js';
import { PLACES, WOWS, MOOD, MINI } from './places.js';
const DIR = 'welten/';
const VS = 'varying vec2 s; void main(){ s = position.xy*.5; gl_Position = vec4(position.xy, 0., 1.); }';
// Gemeinsam: Ausschnitt, Faltung und Ruhe bei offener Frage
const HEAD = `varying vec2 s; uniform vec2 uExt, uCut, uPan; uniform float uT, uF, uFold, uZoom; uniform vec3 uCalm;
${NOISE}
vec2 place(vec2 q, float par){ float f = uFold, v = (q.y + .5)*(1. + f*.85), sq = 1. + max(f,0.)*.35*v; if (v > 1.) v = 2. - v; return vec2(q.x*sq, v - .5)*uExt/(1. + uZoom*par) + uPan*par; }
vec3 hush(vec3 c){ float l = dot(c, vec3(.3,.58,.12)); c = mix(c, vec3(l), uF*.35); return mix(c, uCalm, uF*.5); }
`;
const BACK = HEAD + `uniform sampler2D sky, far, mid, mm, fm, mini; uniform float uReady, uWind, uGlow, uFall, uRays, uMist, uFlow, uSea, uH; uniform vec2 uSun; uniform vec3 uRay, uFogc;
vec4 tap(sampler2D t, vec2 p){ vec2 u = p/uCut + .5; if (uF < .02) return texture2D(t, u); float r = .0036*uF, b = uF*1.7; vec2 k = r/uCut; return .25*(texture2D(t, u+k*vec2(1.,.4), b) + texture2D(t, u+k*vec2(-.4,1.), b) + texture2D(t, u-k*vec2(1.,.4), b) + texture2D(t, u+k*vec2(.4,-1.), b)); }
void main(){
  vec2 q = place(s, 0.); vec3 lo = texture2D(mini, q/uCut + .5).rgb; if (uReady <= 0.) { gl_FragColor = vec4(hush(lo), 1.); return; }
  // Wolken ziehen: zwei versetzte Phasen, die ineinander blenden
  float a = fract(uT*.012), b = fract(a + .5), w = abs(a*2. - 1.); vec2 fl = vec2(uFlow, 0.)*(.4 + smoothstep(-.1,.5,q.y)); vec2 qs = q*.94;
  vec3 c = uFlow > 0. ? mix(tap(sky, qs + fl*(a-.5)).rgb, tap(sky, qs + fl*(b-.5)).rgb, w) : tap(sky, qs).rgb;
  vec2 pf = place(s, .22), g1 = pf/uCut + .5; vec3 F = texture2D(fm, g1).rgb; float gust = sin(uT*1.1 + pf.x*23. + pf.y*9.) + .5*sin(uT*2.3 + pf.x*61.);
  vec4 f = tap(far, pf + vec2(gust, 0.)*.0004*F.g*uWind); f.rgb += f.a*F.b*uFall*(vn(vec2(pf.x*420., pf.y*46. + uT*4.6)) - .5)*.30; c = c*(1.-f.a) + f.rgb;
  float mist = fb(vec2(pf.x*3.2 - uT*.022, pf.y*9. + uT*.008)); c = mix(c, uFogc, uMist*smoothstep(.35,.8,mist)*smoothstep(uH+.32, uH+.02, pf.y)*smoothstep(uH-.05, uH+.01, pf.y));
  vec2 pm = place(s, 1.); vec3 M = texture2D(mm, pm/uCut + .5).rgb; float dh = max(uH + .012 - pm.y, .012); vec2 off = vec2(sin(uT*1.25 + pm.x*21. + pm.y*13.) + .5*sin(uT*2.7 + pm.x*47. + pm.y*31.), .35*sin(uT*1.7 + pm.x*33.))*.0011*M.g*uWind;
  vec2 wp = vec2(pm.x/dh, 1./dh); float n1 = 0., n2 = 0.; if (M.r > .02) { n1 = vn(vec2(wp.x*5.5, wp.y*2.2 + uT*.55)); n2 = vn(vec2(wp.x*11. + uT*.35, wp.y*4.6 + uT*.9)); off += vec2(n1 - .5, (n2 - .5)*.6)*dh*.085*M.r; }
  vec4 m = tap(mid, pm + off); vec3 col = m.rgb; float L = dot(col, vec3(.33));
  col += M.r*(smoothstep(.62,.95,n1*.55 + n2*.55)*(.10 + L*.55) - .03)*m.a*(1. - uF*.8);
  col += m.a*M.b*uFall*smoothstep(.3,.6,M.b)*(vn(vec2(pm.x*340., pm.y*38. + uT*5.2)) - .5)*.34; col *= 1. + M.b*uGlow*(.16*sin(uT*1.3 + pm.x*31. + pm.y*17.) + .05)*(1. - uF);
  if (uSea > 0.) { vec2 cq = vec2(wp.x*3.2, wp.y*1.3); float c1 = vn(cq + uT*.32), c2 = vn(cq*1.4 - uT*.26 + 4.); col += col*pow(1. - abs(c1 - c2), 12.)*uSea*smoothstep(uH, uH-.08, pm.y)*(1. - uF*.8); }
  c = c*(1.-m.a) + col;
  if (uRays > 0.) { vec2 d = s*uExt - uSun; float an = atan(d.x, -d.y), r = vn(vec2(an*13. + uT*.05, uT*.09))*vn(vec2(an*31. - uT*.06, 3. + uT*.05)); c += uRay*smoothstep(.12,.62,r)*exp(-length(d)*1.5)*uRays*(1. - uF*.7); }
  c = mix(lo, c, uReady); gl_FragColor = vec4(hush(c) + (hh(s*917. + fract(uT)) - .5)*.008, 1.); }`;
const FRONT = HEAD + `uniform sampler2D near; uniform float uReady, uWind; void main(){ vec2 p = place(s, 3.2)*.9; float k = smoothstep(-.5, .1, p.y); p += vec2(sin(uT*1.1 + p.x*7. + p.y*4.) + .4*sin(uT*2.6 + p.x*15.), 0.)*.0022*(.25 + k)*min(uWind, 1.6); vec4 c = texture2D(near, p/uCut + .5, .6 + uF*2.6); gl_FragColor = vec4(hush(c.rgb/max(c.a,.001))*c.a, c.a)*uReady*(1. - smoothstep(.0,.35,uFold)); }`;
// Bewohner: ein gerechnetes Bild, im Shader verbogen statt abgespielt, deshalb bei jeder Bildrate flüssig
const LIFE_V = `attribute vec4 aI; varying vec2 u; varying float vK; varying float vHaz; uniform vec2 uExt, uPan; uniform vec4 uPos; uniform vec2 uSize; uniform float uT, uFold, uZoom, uTilt, uPar, uMany; uniform vec2 uBox;
void main(){ u = uv; vK = aI.w; vec2 q = position.xy; vec2 at = uPos.xy;
  #ifdef FLAP
    q.y *= abs(sin(uT*(5. + aI.w*2.5) + aI.w*40.))*.62 + .38; float an = aI.w*6.3 + sin(uT*.7 + aI.w*30.)*1.2; q = mat2(cos(an), sin(an), -sin(an), cos(an))*q;
  #endif
  q *= uSize; float c = cos(uTilt), n = sin(uTilt); q = mat2(c, n, -n, c)*q;
  if (uMany > 0.) { float a = uT*(.32 + aI.w*.18) + aI.z*6.28; q *= .7 + aI.w*.6; at += uBox*vec2(aI.x + .22*sin(a) + .10*sin(uT*.9 + aI.w*20.), aI.y + .20*cos(a*1.3 + aI.w*4.)); }
  vec2 p = (at + q - uPan*uPar)*(1. + uZoom*uPar)/uExt; float f = max(uFold, 0.), v = (p.y + .5)/(1. + uFold*.85); gl_Position = vec4(p.x*2./(1. + f*.35*(p.y+.5)), (v - .5)*2., 0., 1.); }`;
const LIFE_F = `varying vec2 u; varying float vK; uniform sampler2D map; uniform float uT, uF, uOp, uKind, uAmp, uFlip, uFrames, uHaze; uniform vec2 uAtlas; uniform vec3 uCalm, uTint; ${NOISE}
void main(){ vec2 q = u; if (uFlip < 0.) q.x = 1. - q.x; float t = uT;
  if (uKind == 1.) q.y += sin(q.x*5.2 + t*1.5)*uAmp*(1. - q.x)*(1.15 - q.x);
  else if (uKind == 2.) { float k = sin(t*2.1 + q.y*2.6); q.x = .5 + (q.x - .5)*(1. + k*uAmp*smoothstep(.45, .8, q.y)); q.x += (sin(q.y*8. + t*1.3)*.035 + sin(q.y*17. - t*1.9)*.012)*smoothstep(.72, .0, q.y); q.y += k*.012; }
  else if (uKind == 3.) { float a = abs(q.x - .52)*2.; q.y += sin(t*1.5 - a*1.4)*uAmp*a*a; }
  else if (uKind == 4.) { q.x += (sin(t*.62 + vK*6.) *.7 + sin(t*1.45)*.3)*uAmp*pow(q.y, 2.2); q.x += sin(t*.9 + 2.)*uAmp*.6*smoothstep(.4, .0, q.x)*smoothstep(.15,.5,q.y); q.y *= 1. + sin(t*1.7)*.006; }
  else if (uKind == 5.) q.y += sin(q.x*9. + t*2.4)*uAmp*(1.05 - q.x*.75);
  else if (uKind == 6.) q.y += sin(q.x*7. + t*(8. + vK*4.) + vK*30.)*uAmp*(1. - q.x);
  if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) discard;
  if (uFrames > 1.) { float n = uAtlas.x*uAtlas.y, i = floor(uMany3()); q = (q + vec2(mod(i, uAtlas.x), uAtlas.y - 1. - floor(i/uAtlas.x)))/uAtlas; }
  vec4 c = texture2D(map, q, uF*1.6); if (c.a < .01) discard; vec3 k = c.rgb/c.a; k = mix(k, uTint, uHaze); float l = dot(k, vec3(.3,.58,.12)); k = mix(mix(k, vec3(l), uF*.35), uCalm, uF*.5); gl_FragColor = vec4(k*c.a, c.a)*uOp; }`.replace('uMany3()', 'mod(t*uFrames*.72 + vK*uFrames, uFrames)');
const KOMET_F = `varying vec2 u; uniform float uT, uF, uOp; ${NOISE} void main(){ vec2 p = vec2(u.x - .86, u.y - .5); float d = length(p*vec2(1.7,1.)*vec2(1., 1.)), x = max(-p.x, 0.); float w = .012 + x*.16, tail = exp(-p.y*p.y/(w*w))*exp(-x*3.1)*step(p.x, .0)*(.72 + .5*vn(vec2(u.x*14. + uT*2.2, u.y*46.))); float w2 = .008 + x*.05, ion = exp(-pow(p.y + x*.10, 2.)/(w2*w2))*exp(-x*2.)*step(p.x,0.); float h = exp(-d*d*900.)*1.6 + exp(-d*d*120.)*.55; vec3 c = vec3(1.,.86,.62)*tail*.8 + vec3(.35,.7,1.)*ion*.7 + vec3(.9,.97,1.)*h; float a = clamp(max(c.r, max(c.g, c.b)), 0., 1.); gl_FragColor = vec4(c, a*.35)*uOp*(1. - uF*.6); }`;
const v = x => ({ value: x }), blend = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
const quad = new THREE.PlaneGeometry(2, 2), one = (() => { const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1); g.index = p.index; g.attributes.position = p.attributes.position; g.attributes.uv = p.attributes.uv; return g; })();
const inst = n => { const g = one.clone(), a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const r = Math.sqrt((i + .5) / n), t = i * 2.4; a.set([n > 1 ? Math.cos(t) * r * .5 : 0, n > 1 ? Math.sin(t) * r * .5 : 0, n > 1 ? i / n : 0, n > 1 ? (i * .618) % 1 : 0], i * 4); } g.setAttribute('aI', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n; return g; };
export const picture = f => DIR + 'wesen/' + f + '.webp';

export class Backdrop {
  constructor(r) {
    this.r = r; this.on = false; this.id = ''; this.cam = new THREE.Camera(); this.back = new THREE.Scene(); this.lifeS = new THREE.Scene(); this.front = new THREE.Scene(); this.items = []; this.cache = new Map(); this.job = 0; this.zoom = 0; this.blankTex = new THREE.DataTexture(new Uint8Array(4), 1, 1); this.blankTex.needsUpdate = true;
    const B = this.blankTex; this.u = { uExt: v(new THREE.Vector2(1, 1)), uCut: v(new THREE.Vector2(1, 1)), uPan: v(new THREE.Vector2()), uT: v(0), uF: U.uFocus, uFold: v(0), uZoom: v(0), uCalm: v(new THREE.Vector3(.2, .3, .4)), uReady: v(0), uWind: v(1), uGlow: v(0), uFall: v(0), uRays: v(0), uMist: v(0), uFlow: v(0), uSea: v(0), uH: v(-.0875), uSun: v(new THREE.Vector2()), uRay: v(new THREE.Vector3(1, 1, 1)), uFogc: v(new THREE.Vector3(1, 1, 1)), sky: v(B), far: v(B), mid: v(B), near: v(B), mm: v(B), fm: v(B), mini: v(B) };
    const mk = (fs, o, sc) => { const m = new THREE.Mesh(quad, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false, ...o })); m.frustumCulled = false; sc.add(m); }; mk(BACK, {}, this.back); mk(FRONT, blend, this.front);
  }
  size(w, h) { this.w = w; this.h = h; const a = w / h, tall = a < .75; if (this.tall !== undefined && this.tall !== tall && this.id) { this.tall = tall; const { id, opt } = this; this.id = ''; this.set(id, opt); } this.tall = tall; const cw = tall ? .625 : 1, ch = tall ? 1 : .625, k = 1 / 1.09; this.u.uCut.value.set(cw, ch); const y = Math.min(ch * k, cw * k / a); this.u.uExt.value.set(y * a, y); }
  // Texturen einzeln hochladen, damit nichts ruckelt
  tex(url, mips = true) {
    if (this.cache.has(url)) return this.cache.get(url);
    const p = (async () => { const i = new Image(); i.decoding = 'async'; i.src = url; await i.decode(); const t = new THREE.Texture(i); t.premultiplyAlpha = true; t.generateMipmaps = mips; t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = 1; t.needsUpdate = true; await new Promise(r => setTimeout(r, 16)); this.r.initTexture(t); return t; })(); this.cache.set(url, p); p.catch(() => this.cache.delete(url)); return p;
  }
  files(id, tall = this.tall) { const d = DIR + id + '/' + (tall ? 'h' : 'q') + '_'; return { sky: d + 'sky.webp', far: d + 'far.webp', mid: d + 'mid.webp', near: d + 'near.webp', mm: d + 'mid_m.webp', fm: d + 'far_m.webp' }; }
  async set(id, opt) {
    this.on = true; this.opt = opt; const { w, seen } = opt, key = seen.join(); if (this.id === id && this.seen === key) return; const same = this.id === id; this.id = id; this.seen = key; const job = ++this.job, u = this.u, m = MOOD[id];
    if (!same) { u.uReady.value = 0; this.fadeIn = false; Object.assign(this, { sun: m.sun }); for (const k of ['Wind', 'Glow', 'Fall', 'Rays', 'Mist', 'Flow', 'Sea']) u['u' + k].value = m[k.toLowerCase()] || 0; u.uSun.value.set(...m.sun); u.uRay.value.set(...m.ray); u.uFogc.value.set(...m.fog); u.uCalm.value.set(...m.calm); this.miniT?.dispose(); const i = new Image(); i.onload = () => { if (job !== this.job) return; const t = this.miniT = new THREE.Texture(i); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; u.mini.value = t; }; i.src = MINI[id][this.tall ? 0 : 1]; }
    this.clear(); const F = this.files(id), keep = new Set(Object.values(F));
    try {
      if (!same) { const got = {}; await Promise.all(Object.entries(F).map(async ([k, f]) => got[k] = await this.tex(f, k !== 'mm' && k !== 'fm'))); if (job !== this.job) return; for (const k in got) u[k].value = got[k]; this.fadeIn = true; }
      const L = []; w.life.forEach((l, li) => { if (!seen.includes(li)) return; (PLACES[id][l.k] || []).forEach((p, i) => L.push([l, p, i])); });
      for (const [l, p, i] of L) { const names = p.f ? [].concat(p.f) : [], ts = []; for (const n of names) { keep.add(picture(n)); ts.push(await this.tex(picture(n))); } if (job !== this.job) return; this.add(l, p, i, ts); }
      for (const n of WOWS[id].f) { keep.add(picture(n)); await this.tex(picture(n)); } if (job !== this.job) return;
    } catch { if (job === this.job && !same) { this.id = ''; this.fadeIn = false; } }
    if (job === this.job) for (const [k, p] of this.cache) if (!keep.has(k)) { this.cache.delete(k); p.then(t => t.dispose(), () => {}); }
  }
  // Nachbarwelten nur in den Zwischenspeicher des Browsers holen
  ahead(ids) { if (navigator.connection?.saveData) return; for (const id of ids) for (const f of Object.values(this.files(id))) if (!this.cache.has(f)) fetch(f, { priority: 'low' }).catch(() => {}); }
  sprite(p, t, n = 1) {
    const im = t?.image, A = p.atlas || [1, 1], asp = im ? (im.width / A[0]) / (im.height / A[1]) : p.asp || 2, m = new THREE.Mesh(inst(n), new THREE.ShaderMaterial({ ...blend, vertexShader: LIFE_V, fragmentShader: p.f ? LIFE_F : KOMET_F, defines: p.flap ? { FLAP: 1 } : {}, uniforms: { ...Object.fromEntries(['uExt', 'uPan', 'uT', 'uF', 'uFold', 'uZoom', 'uCalm'].map(k => [k, this.u[k]])), map: v(t || null), uPos: v(new THREE.Vector4()), uSize: v(new THREE.Vector2(p.s * asp, p.s)), uTilt: v(0), uPar: v(p.z ?? .6), uMany: v(n > 1 ? 1 : 0), uBox: v(new THREE.Vector2(...(p.box || [0, 0]))), uOp: v(1), uKind: v(p.kind || 0), uAmp: v(p.amp || 0), uFlip: v(1), uFrames: v(p.frames || 1), uAtlas: v(new THREE.Vector2(...A)), uHaze: v(p.haze || 0), uTint: v(this.u.uFogc.value) } })); m.frustumCulled = false; m.renderOrder = p.z ?? .6; return m;
  }
  add(l, p, i, ts) { const n = p.n || 1, k = Math.max(1, ts.length); for (let j = 0; j < k; j++) { const m = this.sprite(p, ts[j], Math.ceil(n / k)); m.userData = { l, p, i, j, hop: 0, x: p.x, y: p.y, o: { userData: { call: p.call } } }; this.lifeS.add(m); this.items.push(m); } }
  clear() { this.items.forEach(m => { m.geometry.dispose(); m.material.dispose(); }); this.lifeS.clear(); this.items = []; this.big = null; }
  // Grosser Moment: das Wappentier zieht dicht vorbei
  wow() { const W = WOWS[this.id]; if (!W || this.big) return false; const g = []; this.big = { W, g, t: 0 }; W.f.forEach((n, i) => { const p = this.cache.get(picture(n)); p?.then(t => { if (!this.big || this.big.g !== g) return; const m = this.sprite({ ...W, f: n, z: 1.8, s: W.s * (this.tall ? 1 : .8) }, t); m.renderOrder = 9; m.userData = { i }; this.lifeS.add(m); g.push(m); }); }); return W.dur; }
  end() { this.big?.g.forEach(m => { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); }); this.big = null; }
  // Bewohner unter dem Finger; Rückgabe mit Bildschirmpunkt
  hit(cx, cy) { const e = this.u.uExt.value, P = this.u.uPan.value, x = (cx / this.w - .5) * e.x, y = (.5 - cy / this.h) * e.y, pad = 26 / this.h * e.y; let best = null, bd = 1; for (const m of this.items) { const D = m.userData, U_ = m.material.uniforms, s = U_.uSize.value, b = U_.uBox.value, q = D.p.z ?? .6, dx = Math.abs(x - D.x + P.x * q) / (s.x * .46 + b.x * .6 + pad), dy = Math.abs(y - D.y + P.y * q) / (s.y * .46 + b.y * .6 + pad), d = Math.max(dx, dy); if (d < bd && U_.uOp.value > .4) { bd = d; best = m; } } if (!best) return null; best.userData.hop = 1; const D = best.userData; return { m: best, x: ((D.x - P.x * (D.p.z ?? .6)) / e.x + .5) * this.w, y: (.5 - (D.y - P.y * (D.p.z ?? .6)) / e.y) * this.h }; }
  step(dt, t, { pan, speed, fold, kick, quick }) {
    const u = this.u, F = U.uFocus.value; u.uT.value = t; u.uFold.value = fold; if (this.fadeIn) u.uReady.value = Math.min(1, u.uReady.value + dt * 1.6); u.uPan.value.set(pan[0], pan[1]);
    this.zoom += (Math.min(1, Math.max(0, (speed - 8) / 34)) * .05 + kick * .05 + .012 * Math.sin(t * .09) + .012 - this.zoom) * (1 - Math.exp(-2 * dt)); u.uZoom.value = this.zoom;
    for (const m of this.items) { const D = m.userData, p = D.p, q = m.material.uniforms; let x = p.x, y = p.y, flip = p.flip || 1, op = 1;
      if (p.vx) { const W = p.span || 1.7, k = (((p.x + t * p.vx) / W) % 1 + 1) % 1; x = (k - .5) * W; if (p.vx < 0) flip = -1; op = Math.min(1, (1 - Math.abs(k * 2 - 1)) * 14); y += (p.arc || 0) * (1 - (k * 2 - 1) ** 2); }
      if (p.bob) { y += Math.sin(t * (p.bs || .5) + D.i * 2.1) * p.bob; x += Math.sin(t * .23 + D.i * 1.7) * p.bob * .7; } D.hop = Math.max(0, D.hop - dt * .9); const h = D.hop; D.x = x; D.y = y; q.uPos.value.set(x, y + Math.abs(Math.sin(h * 9.4)) * h * .012, 0, 0); const S = 1 + Math.sin(h * 3.14) * .14, im = m.material.uniforms.map.value?.image, A = p.atlas || [1, 1], asp = im ? (im.width / A[0]) / (im.height / A[1]) : p.asp || 2; q.uSize.value.set(p.s * asp * S, p.s * S); q.uTilt.value = (p.tilt || 0) * flip + (p.turn || 0) * Math.sin(t * .31 + D.i * 2.); q.uFlip.value = flip; q.uOp.value = op * (1 - F * .35) * (1 - Math.min(1, Math.max(0, fold) * .6)) * u.uReady.value; m.visible = q.uOp.value > .01; }
    const B = this.big; if (B) { B.t += dt * (quick ? 5 : 1); const k = B.t / B.W.dur, W = B.W; if (k >= 1) { this.end(); return; } const e = u.uExt.value, half = e.x / 2;
      for (const m of B.g) { const q = m.material.uniforms, i = m.userData.i, sz = q.uSize.value; let x, y, tilt = 0; const io = Math.sin(Math.min(1, k * 1.6, (1 - k) * 3) * Math.PI / 2);
        if (W.move === 'rise') { x = [-.10, .17, -.26, .05][i % 4] * (half > .35 ? 1.6 : 1); y = -e.y * .85 + (k * 1.9 + [0, -.12, .1, -.3][i % 4]) * e.y; tilt = Math.sin(B.t + i) * .04; } else if (W.move === 'step') { x = half + sz.x * .5 - io * (half + sz.x * .27); y = W.y + Math.abs(Math.sin(B.t * 3.2)) * .006 * (1 - io) + Math.sin(B.t * 9) * .002; q.uFlip.value = -1; } else { x = -half - sz.x * .55 + k * (half * 2 + sz.x * 1.1); y = W.y + Math.sin(k * 3.14) * W.arc; tilt = Math.cos(k * 3.14) * .14; }
        q.uPos.value.set(x, y, 0, 0); q.uTilt.value = tilt; q.uOp.value = Math.min(1, io * 3); } }
  }
  draw() { const r = this.r; r.autoClear = false; r.render(this.back, this.cam); r.render(this.lifeS, this.cam); r.render(this.front, this.cam); r.autoClear = true; }
}
