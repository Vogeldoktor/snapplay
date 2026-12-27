// Bausteine: gebogene Welt, Licht, Wind, Wasser, weiche und kantige Geometrie.
import * as THREE from '../lib/three.module.min.js';
const v = x => ({ value: x });
export const U = { uBend: v(new THREE.Vector2(0, .0016)), uTime: v(0), uScroll: v(0), uSunD: v(new THREE.Vector3(0, .3, -1)), uSunC: v(new THREE.Color('#fff')), uHaze: v(.6), uCaus: v(0), uShade: v(.3), uRim: v(.35), uPush: v(new THREE.Vector3(0, -99, 0)), uFocus: v(0), uQuiet: v(new THREE.Color('#345')) };
export const bend = U.uBend, time = U.uTime;
export const NOISE = `
float hh(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hh(i), hh(i+vec2(1,0)), f.x), mix(hh(i+vec2(0,1)), hh(i+vec2(1,1)), f.x), f.y); }
float fb(vec2 p){ return vn(p)*.55 + vn(p*2.13+7.1)*.3 + vn(p*4.4+3.7)*.15; }`;
// Ruhe beim Denken: Solange eine Frage offen ist (uFocus 1), verliert der Hintergrund Kontrast und Farbe. Spielobjekte haben fog: false und bleiben klar.
export const quiet = (c, far = '1.') => `{ float qk = uFocus * ${far}; vec3 qc = ${c}; qc = mix(qc, vec3(dot(qc, vec3(.25,.6,.15))), qk*.4); ${c} = mix(min(qc, mix(vec3(9.), vec3(1.), qk)), uQuiet, qk*.55); }`;
const FOG = `#ifdef USE_FOG
  vec3 vd = vW - cameraPosition; float fd = length(vd), ff = 1. - exp(-fogDensity*fogDensity*fd*fd), sg = pow(max(dot(vd/fd, uSunD), 0.), 5.);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(fogColor, uSunC, sg*uHaze), ff);
  ${quiet('gl_FragColor.rgb', 'smoothstep(5., 20., fd)')}
#endif`;
const DECL = 'uniform vec2 uBend; uniform float uTime, uScroll; uniform vec3 uPush; varying vec3 vW;\n';
const PROJ = `#include <project_vertex>
  vec4 wP = vec4(transformed, 1.);
  #ifdef USE_INSTANCING
    wP = instanceMatrix * wP;
  #endif
  vW = (modelMatrix * wP).xyz;
  float bz = min(0., mvPosition.z + 6.); mvPosition.x += bz*bz*uBend.x; mvPosition.y -= bz*bz*uBend.y; gl_Position = projectionMatrix * mvPosition;`;
// opt: wind (Gräser), swim {ax, amp, freq, speed, off}, flap (Flügel), pulse (Quallen), detail (Malstruktur), glow (leuchtet, >1 überstrahlt)
export function mat(opt = {}) {
  const { wind, swim, flap, pulse, detail = 0, basic, noBend, glow, flatShading = true, ...o } = opt;
  const m = basic || glow ? new THREE.MeshBasicMaterial(o) : new THREE.MeshLambertMaterial({ flatShading, ...o });
  if (glow) m.color.multiplyScalar(glow);
  if (noBend) m.onBeforeCompile = s => { s.uniforms.uFocus = U.uFocus; s.uniforms.uQuiet = U.uQuiet; s.fragmentShader = 'uniform float uFocus; uniform vec3 uQuiet;\n' + s.fragmentShader.replace('#include <fog_fragment>', quiet('gl_FragColor.rgb')); };
  else m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    let vs = DECL + s.vertexShader.replace('#include <project_vertex>', PROJ), add = '';
    if (wind) add += `
      #ifdef USE_INSTANCING
        vec3 ip = instanceMatrix[3].xyz; float wv = sin(uTime*1.8 + ip.x*.5 + ip.z*.35) + .5*sin(uTime*3.1 + ip.z); transformed.x += wv * position.y*position.y * ${wind.toFixed(3)}; transformed.z += cos(uTime*1.3+ip.x) * position.y*position.y * ${(wind * .5).toFixed(3)};
        vec3 wp0 = (modelMatrix * vec4(ip, 1.)).xyz; vec3 dp = wp0 - uPush; float pu = exp(-dot(dp.xz, dp.xz)*.12) * smoothstep(7., 1., dp.y*-1.); transformed.xz += normalize(dp.xz + .001) * pu * position.y * .8;
      #else
        transformed.x += sin(uTime*1.3 + position.z*.35 + position.y*.4) * max(0., position.y + 4.) * ${wind.toFixed(3)};
      #endif`;
    if (swim) add += `\n float sk = smoothstep(${(swim.from ?? -3).toFixed(2)}, ${(swim.to ?? 3).toFixed(2)}, position.z); transformed.${swim.ax} += sin(position.z*${swim.freq.toFixed(2)} - uTime*${swim.speed.toFixed(2)}) * ${swim.amp.toFixed(3)} * (.12 + sk);`;
    if (flap) add += `\n float fx = abs(position.x); transformed.y += sin(uTime*${flap.speed.toFixed(2)} - fx*${(flap.lag ?? .5).toFixed(2)}) * fx*fx * ${flap.amp.toFixed(3)};`;
    if (pulse) add += `\n float pl = sin(uTime*2.4 + position.y*1.6); transformed.xz *= 1. + pl*.13*smoothstep(.6,-1.,position.y); transformed.x += sin(uTime*1.7+position.y*1.8)*.14*smoothstep(0.,-3.,position.y)*2.;`;
    if (add) vs = vs.replace('#include <begin_vertex>', '#include <begin_vertex>' + add);
    s.vertexShader = vs;
    let fs = 'uniform float uTime, uScroll, uHaze, uCaus, uShade, uRim, uFocus; uniform vec3 uSunD, uSunC, uQuiet; varying vec3 vW;\n' + NOISE + '\n' + s.fragmentShader.replace('#include <fog_fragment>', FOG);
    if (detail) fs = fs.replace('#include <color_fragment>', `#include <color_fragment>\n vec2 dq = vec2(vW.x + vW.y*.7, vW.z - uScroll + vW.y*.3); float dn = fb(dq*.5)*.6 + vn(dq*2.7)*.4; diffuseColor.rgb *= 1. + (dn-.5)*${(detail * 1.5).toFixed(2)};`);
    if (!basic && !glow) fs = fs.replace('#include <opaque_fragment>', `
      vec3 vvn = normalize(vViewPosition); float fr = pow(1. - clamp(abs(dot(normal, vvn)), 0., 1.), 2.6); outgoingLight += uSunC * fr * uRim * (.4 + diffuseColor.rgb);
      vec2 sp = vec2(vW.x, vW.z - uScroll); outgoingLight *= 1. - uShade * smoothstep(.42, .66, fb(sp*.055 + uTime*.018));
      if (uCaus > 0.) { vec2 cq = sp*.55 + vW.y*.2; float c1 = vn(cq + uTime*.35), c2 = vn(cq*1.3 - uTime*.28 + 4.); float cc = pow(1. - abs(c1 - c2), 14.); outgoingLight += diffuseColor.rgb * uSunC * cc * uCaus; }
      #include <opaque_fragment>`);
    s.fragmentShader = fs;
  };
  m.customProgramCacheKey = () => JSON.stringify([!!noBend, wind, swim, flap, pulse, detail, !!basic, !!glow]);
  return m;
}
export function waterMat({ deep, shallow, sky, glint = '#fff', speed = 1, kind = 0 }) {
  const c = x => v(new THREE.Color(x));
  return new THREE.ShaderMaterial({ fog: true, transparent: false, uniforms: { ...U, uD: c(deep), uS: c(shallow), uK: c(sky), uG: c(glint), uV: v(speed), fogColor: v(new THREE.Color()), fogDensity: v(0) },
    vertexShader: DECL + 'void main(){ vec3 transformed = position; vW = (modelMatrix*vec4(position,1.)).xyz; vec4 mvPosition = modelViewMatrix*vec4(position,1.); float bz = min(0., mvPosition.z+6.); mvPosition.x += bz*bz*uBend.x; mvPosition.y -= bz*bz*uBend.y; gl_Position = projectionMatrix*mvPosition; }',
    fragmentShader: `uniform float uTime, uScroll, uHaze, uV, fogDensity, uFocus; uniform vec3 uQuiet, uSunD, uSunC, uD, uS, uK, uG, fogColor; varying vec3 vW;\n${NOISE}
    void main(){ vec2 p = vec2(vW.x, vW.z - uScroll); float t = uTime*uV; vec3 V = normalize(cameraPosition - vW);
      ${kind === 1 ? `// nasse Strasse: Lichter ziehen sich als Streifen in die Tiefe
      float wob = vn(p*vec2(1.6,.8))*1.4; float cx = floor((p.x + wob*.5)*.9), cz = floor(p.y*.09); float r1 = hh(vec2(cx, cz)), r2 = hh(vec2(cx+9., cz+3.)); vec3 neon = r2 < .35 ? vec3(1.,.42,.12) : r2 < .6 ? vec3(1.,.12,.3) : r2 < .8 ? vec3(.1,.9,.75) : vec3(1.,.8,.3);
      float puddle = smoothstep(.38,.62, fb(p*.22)); float streak = smoothstep(.45,1.,r1) * smoothstep(.5,.1,abs(fract((p.x+wob*.5)*.9)-.5)) * (.5+.5*vn(vec2(p.x*3., p.y*5. + t*.6))); vec3 col = mix(uD, uS, vn(p*2.)*.4) + neon*streak*(.25+1.5*puddle) + uK*puddle*.35;
      if (abs(vW.x) < .12 && fract(p.y*.16) < .5) col += vec3(.7,.6,.4)*.5;` : `
      float dst = length(cameraPosition-vW), sm = 1./(1.+dst*.035); float a = vn(p*vec2(.45,.9)+vec2(t*.3,t*.8)), b = vn(p*vec2(.9,2.1)-vec2(t*.5,-t*.6)), d = vn(p*vec2(2.1,5.2)+vec2(-t*.6,t*1.4)); vec3 N = normalize(vec3(((a-.5)*.5+(d-.5)*.35)*sm, 1.1, ((b-.5)*.7+(d-.5)*.4)*sm)); float fr = pow(1.-max(dot(N,V),0.),3.);
      vec3 col = mix(uD, uS, smoothstep(.3,.8,a*.6+b*.4)); col = mix(col, uK, clamp(fr*.95+.06,0.,.72)); vec3 H = normalize(V+uSunD); col += uG * pow(max(dot(N,H),0.),90.)*3.5; col += uG * smoothstep(.76,.83,d*.6+b*.4)*.6*sm;`}
      vec3 vd = vW-cameraPosition; float fd = length(vd), ff = 1.-exp(-fogDensity*fogDensity*fd*fd); gl_FragColor = vec4(mix(col, mix(fogColor,uSunC,pow(max(dot(vd/fd,uSunD),0.),5.)*uHaze), ff), 1.); ${quiet('gl_FragColor.rgb', 'smoothstep(5., 20., fd)')} }` });
}
export function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// Rauschen, das sich nach LEN in z wiederholt: Abschnitte passen nahtlos aneinander
const H = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export function pn(x, z, cells, L = 48) { const s = cells / L, X = x * s, Z = z * s, i = Math.floor(X), j = Math.floor(Z), f = t => t * t * (3 - 2 * t), a = f(X - i), b = f(Z - j), w = k => ((k % cells) + cells) % cells; return (H(i, w(j)) * (1 - a) + H(i + 1, w(j)) * a) * (1 - b) + (H(i, w(j + 1)) * (1 - a) + H(i + 1, w(j + 1)) * a) * b; }
export const hills = (x, z) => pn(x, z, 5) * .55 + pn(x + 31, z, 11) * .3 + pn(x + 77, z, 24) * .15;
const cache = {}, prim = {
  box: () => new THREE.BoxGeometry(1, 1, 1), cone: () => new THREE.ConeGeometry(1, 1, 5), cone8: () => new THREE.ConeGeometry(1, 1, 8), cyl: () => new THREE.CylinderGeometry(1, 1, 1, 6), cyl12: () => new THREE.CylinderGeometry(1, 1, 1, 14), taper: () => new THREE.CylinderGeometry(.6, 1, 1, 7),
  ico: () => new THREE.IcosahedronGeometry(1, 0), ball: () => new THREE.IcosahedronGeometry(1, 1), sph: () => new THREE.SphereGeometry(1, 14, 10), bead: () => new THREE.SphereGeometry(1, 8, 5), torus: () => new THREE.TorusGeometry(1, .12, 7, 20), torn: () => new THREE.TorusGeometry(1, .045, 5, 24),
};
const getPrim = n => cache[n] ||= prim[n]();
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), V = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Color(), NM = new THREE.Matrix3();
export class Bag {
  constructor(r = Math.random) { this.p = []; this.c = []; this.n = []; this.r = r; }
  // Geometrie mit weichen Normalen übernehmen. color: Farbe oder f(x,y,z,ny) in lokalen Koordinaten
  put(g, color, pos = [0, 0, 0], sc = [1, 1, 1], rot = [0, 0, 0], jag = 0) {
    M.compose(P.set(...pos), Q.setFromEuler(E.set(...rot)), S.set(...sc)); NM.getNormalMatrix(M); const a = g.attributes.position, nn = g.attributes.normal, cc = g.attributes.color, ix = g.index, n = ix ? ix.count : a.count, fn = typeof color === 'function', k = 1 + (this.r() - .5) * .14; if (!fn && color) C.set(color);
    for (let i = 0; i < n; i++) { const q = ix ? ix.getX(i) : i; V.fromBufferAttribute(a, q); if (fn) C.set(color(V.x, V.y, V.z)); else if (!color) C.fromBufferAttribute(cc, q); this.c.push(C.r * k, C.g * k, C.b * k); if (jag) V.multiplyScalar(1 + jag * Math.sin(V.x * 5.9 + V.y * 7.2 + pos[0]) * Math.sin(V.z * 6.7 + V.y * 3.1 + pos[2])); V.applyMatrix4(M); this.p.push(V.x, V.y, V.z); A.fromBufferAttribute(nn, q).applyMatrix3(NM).normalize(); this.n.push(A.x, A.y, A.z); }
    return this;
  }
  col(color, n, jit = .06) { for (let i = 0; i < n; i += 3) { C.set(color); const k = 1 + (this.r() - .5) * jit * 2; for (let j = 0; j < 3; j++) this.c.push(C.r * k, C.g * k, C.b * k); } }
  flat(from) { const p = this.p; for (let i = from; i < p.length; i += 9) { A.set(p[i + 3] - p[i], p[i + 4] - p[i + 1], p[i + 5] - p[i + 2]); B.set(p[i + 6] - p[i], p[i + 7] - p[i + 1], p[i + 8] - p[i + 2]); A.cross(B).normalize(); for (let j = 0; j < 3; j++) this.n.push(A.x, A.y, A.z); } }
  add(name, color, pos, sc = [1, 1, 1], rot = [0, 0, 0], jag = 0) {
    if (/sph|bead|torus|torn|cyl12/.test(name)) return this.put(getPrim(name), color, pos, sc, rot, jag);
    const g = getPrim(name), a = g.attributes.position, ix = g.index, n = ix ? ix.count : a.count, s = this.p.length; M.compose(P.set(...pos), Q.setFromEuler(E.set(...rot)), S.set(...sc));
    for (let i = 0; i < n; i++) { V.fromBufferAttribute(a, ix ? ix.getX(i) : i); if (jag) V.multiplyScalar(1 + jag * Math.sin(V.x * 12.9 + V.y * 78.2 + V.z * 37.7 + pos[0])); V.applyMatrix4(M); this.p.push(V.x, V.y, V.z); }
    this.col(color, n); this.flat(s); return this;
  }
  tri(color, a, b, c) { const s = this.p.length; this.p.push(...a, ...b, ...c); this.col(color, 3); this.flat(s); return this; }
  quad(color, a, b, c, d) { return this.tri(color, a, b, c).tri(color, a, c, d); }
  geo() { const g = new THREE.BufferGeometry(); for (const [k, x] of [['position', this.p], ['color', this.c], ['normal', this.n]]) g.setAttribute(k, new THREE.Float32BufferAttribute(x, 3)); return g; }
  mesh(o = {}) { const m = new THREE.Mesh(this.geo(), mat({ vertexColors: true, side: THREE.DoubleSide, flatShading: false, ...o })); if (!o.basic && !o.glow && !o.transparent) m.castShadow = m.receiveShadow = true; return m; }
}
// Schlauchförmiger Körper: path(t) → [x,y,z], rad(t) → [breite, höhe], col(t, winkel) → Farbe
export function loft(n, seg, path, rad, col) {
  const p = [], c = [], ix = [], T = new THREE.Vector3(), X = new THREE.Vector3(), X0 = new THREE.Vector3(), Y = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i <= n; i++) { const t = i / n, a = path(t), q = path(Math.min(1, t + .01)), o = path(Math.max(0, t - .01)); T.set(q[0] - o[0], q[1] - o[1], q[2] - o[2]).normalize(); X.crossVectors(Math.abs(T.y) > .97 ? A.set(0, 0, -1) : up, T).normalize(); if (i && X.dot(X0) < 0) X.negate(); X0.copy(X); Y.crossVectors(T, X); const r = [].concat(rad(t));
    for (let j = 0; j <= seg; j++) { const w = j / seg * Math.PI * 2, x = Math.cos(w) * r[0], y = Math.sin(w) * (r[1] ?? r[0]); p.push(a[0] + X.x * x + Y.x * y, a[1] + X.y * x + Y.y * y, a[2] + X.z * x + Y.z * y); C.set(col(t, Math.sin(w), Math.cos(w))); c.push(C.r, C.g, C.b); if (i < n && j < seg) { const k = i * (seg + 1) + j; ix.push(k, k + 1, k + seg + 1, k + 1, k + seg + 2, k + seg + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
export const spline = pts => { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))); return t => { const q = c.getPoint(t); return [q.x, q.y, q.z]; }; };
export const curve = list => t => { const x = t * (list.length - 1), i = Math.min(list.length - 2, Math.floor(x)), f = x - i, s = f * f * (3 - 2 * f), a = list[i], b = list[i + 1]; return Array.isArray(a) ? a.map((q, k) => q + (b[k] - q) * s) : a + (b - a) * s; };
export function blob(seed = 1, amt = .22, n = 16) { return cache['blob' + seed + amt + n] ||= (() => { const g = new THREE.SphereGeometry(1, n, Math.round(n * .7)), a = g.attributes.position; for (let i = 0; i < a.count; i++) { V.fromBufferAttribute(a, i); const k = 1 + amt * (Math.sin(V.x * 3.1 + seed * 3) * Math.cos(V.y * 3.7 + seed) + .6 * Math.sin(V.z * 6.3 + V.x * 5 + seed * 7) + .35 * Math.sin(V.y * 11 + V.z * 9)); a.setXYZ(i, V.x * k, V.y * k, V.z * k); } g.computeVertexNormals(); return g; })(); }
// Weiches Gelände mit nahtlosen Normalen
export function ground(L, h, color, { wx = 80, nx = 72, nz = 34, ...o } = {}) {
  const p = [], n = [], c = [], ix = [], e = .25; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const t = i / nx * 2 - 1, x = Math.sign(t) * (Math.abs(t) ** 1.7) * wx, z = -j / nz * L, y = h(x, z); V.set(h(x - e, z) - h(x + e, z), 2 * e, h(x, z - e) - h(x, z + e)).normalize(); p.push(x, y, z); n.push(V.x, V.y, V.z); C.set(color(y, x, z, V.y)); c.push(C.r, C.g, C.b); if (i < nx && j < nz) { const k = j * (nx + 1) + i; ix.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1); } }
  const g = new THREE.BufferGeometry(); for (const [k, x] of [['position', p], ['normal', n], ['color', c]]) g.setAttribute(k, new THREE.Float32BufferAttribute(x, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, mat({ vertexColors: true, flatShading: false, detail: .55, ...o })); m.receiveShadow = true; return m;
}
// viele gleiche Pflanzen: place(i) → [x,y,z,grösse,drehung,farbe]
export function sow(geo, n, place, o = {}) {
  const m = new THREE.InstancedMesh(geo, mat({ side: THREE.DoubleSide, flatShading: false, ...o }), n); let k = 0; for (let i = 0; i < n; i++) { const q = place(i); if (!q) continue; const [x, y, z, s, r = 0, col = '#fff', sy = s] = q; M.compose(P.set(x, y, z), Q.setFromEuler(E.set(0, r, 0)), S.set(s, sy, s)); m.setMatrixAt(k, M); m.setColorAt(k++, C.set(col)); } m.count = k; m.frustumCulled = false; return m;
}
export const blade = (w = .07, h = 1, lean = .35, n = 4) => { const p = [], nn = [], c = [], ix = []; for (let i = 0; i <= n; i++) { const t = i / n, k = w * (1 - t ** 1.6), y = h * t, z = lean * t * t, s = .45 + .75 * t; p.push(-k, y, z, k, y, z); nn.push(-.4, .8, .5, .4, .8, .5); c.push(s, s, s, s, s, s); if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); return g; };
export const merge = list => { const b = new Bag(() => .5); list.forEach(([g, c, ...r]) => b.put(g, c, ...r)); return b.geo(); };
// Büschel: mehrere Halme auf einmal
export const tuft = (k = 5, w = .07, h = 1, lean = .4) => { const b = blade(w, h, lean), L = []; for (let i = 0; i < k; i++) L.push([b, null, [Math.cos(i * 2.4) * .16, 0, Math.sin(i * 2.4) * .16], [1, .7 + (i * .37 % 1) * .5, 1], [0, i * 2.4, 0]]); return merge(L); };
// Palmwedel: gebogen, gefiedert
export function frond(b, col, [x, y, z], len, ang, droop = 1.1, w = .34) { const n = 9, c = Math.cos(ang), s = Math.sin(ang), at = t => { const r = len * Math.sin(t * droop) / droop, h = len * (.42 * Math.sin(t * 2.2) - t * t * .55); return [x + c * r, y + h, z + s * r]; }; const cc = new THREE.Color(col); for (let i = 0; i < n; i++) { const t = i / n, a = at(t), m = at(t + .07), e = at((i + 1) / n), k = w * len * .42 * Math.sin((t * .9 + .12) * 3.05); const shade = '#' + cc.clone().multiplyScalar(.75 + t * .6).getHexString(); for (const d of [1, -1]) { const tip = [m[0] - s * k * d + c * k * .5, m[1] - k * .35, m[2] + c * k * d + s * k * .5]; d > 0 ? b.tri(shade, a, tip, e) : b.tri(shade, a, e, tip); } } return b; }
let soft; export const softTex = () => soft ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.25, '#fffb'); q.addColorStop(1, '#fff0'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.userData = { keep: 1 }; return t; })();
let puff; export const puffTex = () => puff ||= (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'), r = rng(3); for (let i = 0; i < 46; i++) { const x = 40 + r() * 176, y = 84 - Math.sin((x - 40) / 176 * 3.14) * 40 * r(), s = 16 + r() * 24, q = g.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, '#ffffff66'); q.addColorStop(1, '#fff0'); g.fillStyle = q; g.fillRect(0, 0, 256, 128); } const t = new THREE.CanvasTexture(c); t.userData = { keep: 1 }; return t; })();
export const spr = (color, s, tex = softTex(), o = {}) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, ...o })); m.scale.set(...(Array.isArray(s) ? s : [s, s, 1])); return m; };
export { THREE };
