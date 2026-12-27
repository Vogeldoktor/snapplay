// Bühne: Renderer, Licht, Himmel, Kamera, endlose Welt, Bewohner, Flieger, Papierschnipsel, Textkarten.
import { THREE, mat, rng, bend, time, U, NOISE, softTex, quiet } from './geo.js';
import { WORLDS, CHUNK } from './worlds.js';
import { MAKE } from './life.js';
import { Post } from './post.js';
import { PaperPlane, worksheet } from './paper.js';
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), C3 = x => new THREE.Color(x), clear = g => { g.traverse(o => { if (o === g) return; o.geometry?.dispose(); o.material?.dispose?.(); o.dispose?.(); }); g.clear(); };
const SKY = `varying vec3 d; uniform vec3 a,b,c,s,clC,n1,n2,fg; uniform float sr,cl,st,ne,au,uTime,uFocus; uniform vec3 uSunD,uQuiet;
${NOISE}
void main(){ vec3 n = normalize(d); float h = n.y; vec3 k = h>0. ? mix(c,b,smoothstep(0.,.3,h)) : mix(c, fg, smoothstep(0.,-.12,h)*(1.-ne)); k = mix(k,a,smoothstep(.2,.9,h)); vec2 p = n.xz/(abs(h)+.22);
  float q = distance(n, uSunD);
  if (ne > 0.) { vec2 w = vec2(atan(n.x,-n.z)*1.7, n.y*2.2); float f1 = fb(w*1.6 + fb(w*2.3+3.)*1.8), f2 = fb(w*2.1 + 11. + fb(w*1.7)*1.6); k += n1*pow(smoothstep(.42,.85,f1),1.6)*.75*ne + n2*pow(smoothstep(.45,.9,f2),1.6)*.7*ne; k *= .72 + .5*fb(w*5.); }
  if (st > 0.) { vec2 g = vec2(atan(n.x,-n.z)*40., n.y*46.); for (int i=0;i<2;i++) { vec2 e = floor(g), f = fract(g)-.5; float r = hh(e+float(i)*17.); vec2 o = vec2(hh(e+3.1), hh(e+7.7))-.5; float z = length(f-o*.7); k += vec3(1.,.93,.85)*smoothstep(.09*r,0.,z)*step(.72,r)*st*(1.2+.8*sin(uTime*(1.+r*3.)+r*60.))*(ne > 0. ? 1. : smoothstep(.02,.3,h)); g = g*.53+9.; } }
  if (au > 0.) { float x = atan(n.x,-n.z); float y = h - .26 - .09*sin(x*3.+uTime*.12) - .05*sin(x*7.-uTime*.2); float ray = .55+.45*vn(vec2(x*26.+uTime*.3, 1.)); float e = smoothstep(0.,.03,y)*exp(-max(y,0.)*7.)*ray; k += mix(vec3(.15,1.,.6), vec3(.75,.25,1.), smoothstep(.02,.28,y))*e*au*1.1; }
  if (cl > 0. && h > 0.) { vec2 m = p*1.15 + vec2(uTime*.006, uTime*.012); float f = fb(m + fb(m*1.9)*.55), e = smoothstep(.47,.78,f)*smoothstep(.015,.22,h); float lit = clamp((f - fb(m + uSunD.xz*.22 + fb(m*1.9)*.55))*3.+.55, 0., 1.); k = mix(k, mix(clC*.72 + b*.12, clC*1.06 + s*.12, lit), e*cl); k += s*pow(1.-e,2.)*e*exp(-q*2.4)*cl*1.6; }
  k += s*(.5*exp(-q*4.) + .28*exp(-q*13.)); if (sr > 0.) k = mix(k, s*2.6, 1.-smoothstep(sr, sr+.012, q)); ${quiet('k')} gl_FragColor = vec4(k,1.); }`;
export class Engine {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, matchMedia('(pointer: coarse)').matches ? 1.5 : 1.75)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; this.post = new Post(r); this.level = 0;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(62, 1, .1, 420);
    this.env = new THREE.Group(); this.far = new THREE.Group(); this.fx = new THREE.Group(); this.zoo = new THREE.Group(); this.scene.add(this.env, this.far, this.fx, this.zoo);
    const sun = this.sun = new THREE.DirectionalLight(0xffffff, 2); this.hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1.5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 1, far: 90 }); sun.shadow.bias = -.002; sun.shadow.normalBias = .06; sun.target.position.set(0, -3, -13); this.scene.add(sun, sun.target, this.hemi);
    const v = x => ({ value: x }), c = () => v(new THREE.Color());
    this.skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { a: c(), b: c(), c: c(), s: c(), clC: c(), n1: c(), n2: c(), fg: c(), sr: v(.05), cl: v(0), st: v(0), ne: v(0), au: v(0), uTime: time, uSunD: U.uSunD, uFocus: U.uFocus, uQuiet: U.uQuiet }, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: SKY });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), this.skyMat); sky.frustumCulled = false; sky.renderOrder = -10; this.scene.add(sky); this.sky = sky;
    this.plane = new PaperPlane(mat); this.plane.inner.children.forEach(m => m.castShadow = true); this.plane.setSheet(worksheet('Hausaufgaben', ['3 · 7 =', 'das / dass', '⅓ + ⅙ =', 'to go, went, gone', '25 % von 80', 'Wo liegt Chur?']));
    this.scene.add(this.plane.obj);
    this.pos = new THREE.Vector3(0, 1, 0); this.target = new THREE.Vector3(0, 1, 0); this.speed = 9; this.wantSpeed = 9; this.roll = 0; this.spin = 0; this.flow = 0; this.shake = 0; this.kick = 0; this.focus = 0; this.focusGoal = 0; this.look = new THREE.Vector2(); this.lk = new THREE.Vector2();
    this.camGoal = { p: new THREE.Vector3(0, 2.3, 6.4), l: new THREE.Vector3(0, 1.1, -8) }; this.camL = new THREE.Vector3(0, 1.1, -8); this.camP = new THREE.Vector3(0, 2.3, 6.4);
    this.ticks = new Set(); this.auto = true; this.movers = []; this.air = []; this.makeTrail(); this.makeScraps(); this.makeSparks();
    addEventListener('resize', () => this.size()); addEventListener('pointermove', e => this.look.set(e.clientX / innerWidth - .5, e.clientY / innerHeight - .5), { passive: true }); this.size();
    this.last = 0; this.running = true; let slow = 0, n = 0, base = r.getPixelRatio();
    const loop = t => { if (this.running) { requestAnimationFrame(loop);
      // Ältere Geräte: erst Schatten, dann Auflösung und Bewuchs senken, bis es flüssig läuft
      const raw = t - this.last; if (raw < 400 && !document.hidden) { n++; if (raw > 24) slow++; if (n === 80) { if (slow > 40 && this.level < 4) { this.level++; if (this.level === 1) r.shadowMap.autoUpdate = sun.castShadow = false; else { r.setPixelRatio(Math.max(.7, base * [1, 1, .75, .6, .5][this.level])); this.size(); } this.thin(); } n = slow = 0; } }
      const dt = Math.min(.05, (t - this.last) / 1000 || .016); this.last = t; if (!document.hidden) { this.step(dt); this.render(); } } };
    requestAnimationFrame(loop);
  }
  thin() { this.env.traverse(o => { if (o.userData.extra) o.visible = this.level < 2; if (o.isInstancedMesh && o.userData.full === undefined) o.userData.full = o.count; if (o.isInstancedMesh) o.count = Math.round(o.userData.full * [1, .8, .6, .4, .25][this.level]); }); }
  size() { const w = innerWidth, h = innerHeight; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.fov = w / h < .8 ? 62 : 48; this.cam.fov = this.fov; this.cam.updateProjectionMatrix(); this.aspect = w / h; this.post.size(); }
  // halbe sichtbare Breite in Abstand d
  half(d) { return d * Math.tan(this.fov * Math.PI / 360) * this.cam.aspect; }
  setWorld(id, { flights = 99, guest } = {}) {
    const w = this.world = WORLDS.find(x => x.id === id) || WORLDS[0]; [this.env, this.far, this.zoo].forEach(clear); this.show = null;
    const u = this.skyMat.uniforms, A = w.air; u.a.value.set(w.sky[0]); u.b.value.set(w.sky[1]); u.c.value.set(w.sky[2]); u.s.value.set(w.sun.c); u.fg.value.set(w.fog); u.sr.value = w.sun.r; u.clC.value.set(A.clC || '#fff'); u.n1.value.set(A.n1 || '#000'); u.n2.value.set(A.n2 || '#000'); for (const k of ['cl', 'st', 'ne', 'au']) u[k].value = A[k] || 0;
    U.uSunD.value.set(...w.sun.d).normalize(); U.uSunC.value.set(w.sun.c); U.uHaze.value = w.haze; [U.uCaus.value, U.uShade.value, U.uRim.value] = w.shine; U.uQuiet.value.set(w.sky[1]).lerp(C3(w.fog), .5).multiplyScalar(.62); this.post.mix.uniforms.tint.value.set(w.tint);
    this.scene.fog = new THREE.FogExp2(w.fog, w.fogD); const L = w.light; this.sun.color.set(L[0]); this.sun.intensity = L[1]; this.sun.position.set(w.sun.d[0] * 34, 28, w.sun.d[2] * 14 - 13); this.hemi.color.set(L[4]); this.hemi.groundColor.set(L[2]); this.hemi.intensity = L[3];
    this.chunks = []; for (let i = 0; i < 4; i++) { const c = w.chunk(rng(i * 77 + 13), i); c.position.z = 14 - i * CHUNK; this.env.add(c); this.chunks.push(c); }
    (w.still?.() || []).forEach(m => this.env.add(m)); w.far(this.far); this.movers = [];
    w.life.forEach((l, li) => { const own = l.after <= flights; if (!own && guest !== li) return; (own ? l.at : l.at.slice(0, 1)).forEach((p, i) => { const m = new THREE.Group(), o = MAKE[l.k](...(l.args?.[i % l.args.length] || l.arg || [])); m.add(o); m.position.set(...p); m.scale.setScalar(l.s || 1); m.rotation.y = Array.isArray(l.ry) ? l.ry[i] || 0 : l.ry || 0; Object.assign(m.userData, { l, o, v: l.v ?? .6, home: p, ry: m.rotation.y, hop: 0, i }); this.zoo.add(m); this.movers.push(m); }); });
    this.air = []; this.far.traverse(o => { if (o.userData.sway !== undefined || o.userData.rise !== undefined || o.userData.pulse || o.userData.drift) { o.userData.p0 = o.position.clone(); o.userData.s0 = o.scale.clone(); o.userData.o0 = o.material.opacity; this.air.push(o); } });
    const d = w.dots, pts = new Float32Array(d.n * 3), r = rng(4); for (let i = 0; i < d.n; i++) { pts[i * 3] = (r() - .5) * 34; pts[i * 3 + 1] = (r() - .5) * 26 + 3; pts[i * 3 + 2] = -r() * 60 + 6; }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pts, 3)); this.dots = new THREE.Points(pg, new THREE.PointsMaterial({ color: C3(d.color).multiplyScalar(1.25), map: softTex(), size: d.size * 1.7, transparent: true, opacity: d.op ?? .85, fog: false, depthWrite: false })); this.dots.frustumCulled = false; this.env.add(this.dots);
    this.setTrail(this.trailCol); this.scrapCols = [w.accent, '#fffdf6', w.body, w.paper].map(C3); if (this.level) this.thin();
  }
  // Leere Bühne für den Einstieg
  blank(col) { const u = this.skyMat.uniforms, g = C3(col); this.env.visible = this.far.visible = this.zoo.visible = false; for (const k of ['a', 'b', 'c', 'fg']) u[k].value.copy(g); u.s.value.set('#000'); for (const k of ['sr', 'cl', 'st', 'ne', 'au']) u[k].value = 0; U.uCaus.value = U.uShade.value = U.uRim.value = 0; this.sun.color.set('#fff'); this.hemi.color.set('#fff'); this.hemi.groundColor.set('#cfc6b4'); this.hemi.intensity = 2.7; this.sun.intensity = 2.6; }
  setTrail(col) { this.trailCol = col; this.trail.forEach((t, i) => { const c = Array.isArray(col) ? col[i % col.length] : col || this.world.accent; t.material.color.set(c).multiplyScalar(1.6); }); }
  makeTrail() {
    this.trail = [-1, 1].map(s => { const n = 26, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); const ix = []; for (let i = 0; i < n - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ transparent: true, opacity: .6, side: THREE.DoubleSide, fog: false, depthWrite: false })); m.frustumCulled = false; m.userData = { s, h: Array.from({ length: n }, () => [0, 1]) }; this.fx.add(m); return m; });
  }
  makeScraps() {
    const N = this.N = 160, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, .14, 0, -.13, -.1, 0, .13, -.1, 0], 3)); g.computeVertexNormals();
    this.scraps = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false }), N); this.scraps.frustumCulled = false; this.sp = Array.from({ length: N }, () => ({ l: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3() })); this.si = 0; this.fx.add(this.scraps);
    const z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < N; i++) { this.scraps.setMatrixAt(i, z); this.scraps.setColorAt(i, new THREE.Color('#fff')); }
  }
  burst(p, n = 40, pow = 5) { if (calm) n = Math.min(n, 12); for (let i = 0; i < n; i++) { const s = this.sp[this.si]; s.l = 1.6; s.p.copy(p); s.v.set((Math.random() - .5) * pow * 2, Math.random() * pow * 1.2, (Math.random() - .3) * pow); s.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); this.scraps.setColorAt(this.si, this.scrapCols[i % 4]); this.si = (this.si + 1) % this.N; } this.scraps.instanceColor.needsUpdate = true; }
  // Leuchtfunken: Feuerwerk, Lava, Blasen
  makeSparks() { const N = 420, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3).fill(-999), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); this.sparks = new THREE.Points(g, new THREE.PointsMaterial({ size: .55, map: softTex(), vertexColors: true, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); this.sparks.frustumCulled = false; this.fx.add(this.sparks); this.kp = Array.from({ length: N }, () => ({ l: 0, v: new THREE.Vector3(), c: new THREE.Color(), g: 0 })); this.ki = 0; }
  spark(p, n, pow, cols, grav = 4, life = 1.8, dir) { const a = this.sparks.geometry.attributes.position; for (let i = 0; i < n; i++) { const k = this.kp[this.ki]; k.l = k.m = life * (.6 + Math.random() * .6); k.g = grav; k.c.set(cols[i % cols.length]).multiplyScalar(2); const t = Math.random() * 6.28, y = Math.random() * 2 - 1, q = Math.sqrt(1 - y * y), s = pow * (.75 + Math.random() * .4); if (dir) k.v.set(dir[0] + (Math.random() - .5) * pow, dir[1] * (.6 + Math.random() * .6), dir[2] + (Math.random() - .5) * pow); else k.v.set(Math.cos(t) * q * s, y * s, Math.sin(t) * q * s); a.setXYZ(this.ki, p.x, p.y, p.z); this.ki = (this.ki + 1) % this.kp.length; } this.sparksOn = 1; }
  boost(k = 1) { if (!calm) this.kick = Math.max(this.kick, k); }
  barrel() { if (!calm && !this.spin) this.spin = Math.PI * 2; }
  // Grosser Moment: das Wappentier der Welt zieht dicht vorbei, der Himmel macht mit
  wow() {
    if (this.show || !this.zoo.visible) return; const w = this.world, S = { wal: [2.1, 1.2, 6], sternwal: [2, 1.4, 6], trex: [2.1, -4.2, 5], ballon: [2.3, .5, 7], drache: [1.35, 3.2, 6] }[w.wow], many = w.wow === 'ballon' ? 4 : 1, g = new THREE.Group(), cols = [undefined, [['#2f86d6', '#ffffff', '#ffd23f']], [['#8a4bd8', '#ff8fd0', '#ffffff']], [['#22a06b', '#fff2b0', '#ff4b3e']]];
    for (let i = 0; i < many; i++) { const o = MAKE[w.wow](...(many > 1 ? cols[i] || [] : [])); o.position.set(many > 1 ? [-7, 6, -13, 12][i] : 0, many > 1 ? [-4, -6, 0, -1][i] : 0, many > 1 ? -i * 5 : 0); g.add(o); } this.foldGoal = calm ? 0 : 1; g.scale.setScalar(S[0] * (this.aspect < .8 ? .8 : 1)); this.zoo.add(g); let t = 0, sp = 0, x = this.aspect < .8 ? 1 : 1.6; const dur = S[2];
    this.show = (dt, T) => { t += dt * (this.focusGoal === 1 ? 5 : 1); /* die nächste Frage ist da: rasch abtreten */ const k = t / dur; if (k > .72) this.foldGoal = 0; if (k >= 1) { clear(g); g.removeFromParent(); this.show = null; return; } g.children.forEach(o => o.userData.tick?.(T, dt));
      if (many > 1) g.position.set(0, -14 + k * 34, -26); else if (w.wow === 'trex') { g.position.set(-9 * x + k * 9 * x, S[1], -30 + 14 * Math.sin(k * 3.14)); g.rotation.y = 2.5 - k * .6; if (k > .3) this.shake = Math.max(this.shake, .25); } else { g.position.set((-15 + k * 30) * x, S[1] + Math.sin(k * 3.14) * 3, -23 + Math.sin(k * 3.14) * 6); g.rotation.set(0, -1.35 - k * .3, Math.sin(k * 6) * .1); }
      sp -= dt; if (sp < 0) { const R = () => (Math.random() - .5) * 2; if (w.id === 'nacht') { sp = .4; const c = [['#ff4f7a', '#ffd23f'], ['#4fe0ff', '#ffffff'], ['#8dff6a', '#ffd98a'], ['#c78bff', '#ff8fd0']][Math.floor(Math.random() * 4)]; this.spark({ x: R() * 13 * x, y: 7 + Math.random() * 8, z: -32 }, 60, 8, c, 3.2); this.onBang?.(); } else if (w.id === 'urzeit') { sp = .12; this.spark({ x: -34 * .8, y: 16, z: -130 }, 18, 14, ['#ffb52e', '#ff5a1f', '#fff0a0'], 14, 3, [0, 32, 0]); } else if (w.id === 'orbit') { sp = .5; this.spark({ x: R() * 14, y: R() * 7 + 4, z: -34 }, 26, 4, ['#8ff5ff', '#ffb9f2', '#ffffff'], 0); } else if (w.id === 'tiefsee') { sp = .1; this.spark({ x: g.position.x + R() * 3, y: g.position.y + R(), z: g.position.z }, 6, 1.4, ['#bffcff', '#ffffff'], -3, 2.4); } else { sp = .25; this.burst(new THREE.Vector3(R() * 5, 6, -4), 14, 3); } } };
    return true;
  }
  // Bewohner unter dem Finger finden, mit grosszügigem Radius
  touch(cx, cy) { let best = null, bd = 1e9; const v = this._t ||= new THREE.Vector3(), f = innerHeight / (2 * Math.tan(this.cam.fov * Math.PI / 360)); for (const m of this.movers) { v.copy(m.position); const top = { langhals: 3, trex: 2.4, trike: 1.2, steinbock: 1.3, ballon: 1.6, katze: .9, murmel: .8, bahn: 0 }[m.userData.l.k] || 0; v.y += top * m.scale.x; v.applyMatrix4(this.cam.matrixWorldInverse); if (v.z > -1) continue; const b = Math.min(0, v.z + 6); v.x += b * b * bend.value.x; v.y -= b * b * bend.value.y; const d = -v.z, sx = innerWidth / 2 + v.x / d * f, sy = innerHeight / 2 - v.y / d * f, rad = Math.max(44, (l => l === 'falter' ? 8 : 2.1)(m.userData.l.k) * m.scale.x * f / d), q = Math.hypot(sx - cx, sy - cy); if (q < rad && q / rad < bd) { bd = q / rad; best = m; } } if (best) { best.userData.hop = 1; best.userData.o.userData.poke?.(); const p = best.position.clone(); p.y += best.scale.x; this.spark(p, 26, 3.5, ['#ffffff', this.world.accent, this.world.body], 2, 1.2); } return best; }
  camera(p, l) { this.camGoal.p.set(...p); this.camGoal.l.set(...l); }
  resetCamera() { this.camera([0, 2.3, 6.4], [0, 1.1, -8]); }
  step(dt) {
    // focus: 1, solange eine Frage offen ist. Wind, Wasser, Tiere und Fahrt werden dann langsamer. Schub nach der Antwort (wantSpeed über 20) bleibt schnell
    this.focus = damp(this.focus, this.focusGoal, this.focusGoal > this.focus ? 2.4 : 1.3, dt); const F = U.uFocus.value = this.focus, slow = 1 - F * .6;
    time.value += dt * slow; const t = time.value; this.speed = damp(this.speed, this.wantSpeed * (this.wantSpeed > 20 ? 1 : slow), 2.2, dt); const dz = this.speed * dt;
    this.foldAmt = damp(this.foldAmt || 0, this.foldGoal || 0, 2.6, dt); bend.value.x = calm ? 0 : Math.sin(t * .11) * .0011 * (1 - Math.min(1, Math.abs(this.foldAmt))) + (this.foldX || 0) * this.foldAmt; bend.value.y = .0016 - this.foldAmt * .0105;
    for (const c of this.chunks || []) { c.position.z += dz; if (c.position.z > CHUNK + 14) c.position.z -= CHUNK * 4; }
    U.uScroll.value = (U.uScroll.value + dz) % (CHUNK * 64);
    for (const m of this.movers) { const D = m.userData, l = D.l, f = l.fly; m.position.z += dz * D.v; if (f) { const d = dt * slow; m.position.x += f[0] * d; m.position.y += f[1] * d; if (f[2]) m.position.z += f[2] * d; if (m.position.x > 34) m.position.set(-34, D.home[1], D.home[2]); } if (m.position.z > 12) { m.position.z -= l.k === 'bahn' ? 190 : 118; if (f) m.position.x = D.home[0]; } if (l.bob) m.position.y = D.home[1] + Math.sin(t * .7 + D.i * 2) * l.bob; D.hop = Math.max(0, D.hop - dt * .8); const h = D.hop; D.o.position.y = Math.abs(Math.sin(h * 9.4)) * h * 1.5; D.o.rotation.y = h * h * 6.28; D.o.scale.setScalar(1 + Math.sin(h * 3.14) * .22); D.o.userData.tick?.(t + D.i, dt * slow); }
    this.show?.(dt, t);
    for (const o of this.air) { const D = o.userData; if (D.sway !== undefined) { o.material.opacity = D.o0 * (.7 + .5 * Math.sin(t * .4 + D.sway * 1.9)); o.position.x = D.p0.x + Math.sin(t * .13 + D.sway) * 3; } if (D.rise !== undefined) { const k = (t * .05 + D.rise / 12) % 1; o.position.set(D.p0.x * 0 + k * 26 + Math.sin(D.rise * 1.7) * 3, 30 + k * 54, 2); o.scale.setScalar(12 + k * 40); o.scale.y *= .8; o.material.opacity = D.o0 * Math.min(1, k * 6) * (1 - k); } if (D.drift) { o.rotation.z = t * D.drift; o.position.y = D.p0.y + Math.sin(t * .3) * 2; } if (D.pulse) o.material.opacity = .6 + .3 * Math.sin(t * 2.3) * Math.sin(t * 1.1) + (this.show ? .4 : 0); }
    if (this.dots) { this.dots.material.opacity = (this.world.dots.op ?? .85) * (1 - F * .75); const a = this.dots.geometry.attributes.position, d = this.world.dots; for (let i = 0; i < a.count; i++) { let z = a.getZ(i) + dz, y = a.getY(i) + d.vy * dt * slow; if (z > 3.4) z -= 60; if (y > 16) y -= 26; if (y < -10) y += 26; a.setXYZ(i, a.getX(i) + Math.sin(t + i) * dt * .15, y, z); } a.needsUpdate = true; }
    for (const f of [...this.ticks]) f(dt, t);
    const P = this.plane.obj;
    if (this.auto) {
      const px = this.pos.x; this.pos.x = damp(this.pos.x, this.target.x, 6, dt); this.pos.y = damp(this.pos.y, this.target.y, 5, dt); this.pos.z = damp(this.pos.z, this.target.z, 5, dt);
      this.roll = damp(this.roll, (px - this.pos.x) / Math.max(dt, .001) * .13, 7, dt);
      P.position.copy(this.pos); if (!calm) P.position.y += Math.sin(t * 1.7) * .1; if (this.spin) this.spin = Math.max(0, this.spin - dt * 8.5); P.rotation.set((this.target.y - this.pos.y) * .25 + .06, this.roll * .25, Math.max(-1, Math.min(1, this.roll)) + Math.sin(t * 1.1) * .05 + this.spin); P.scale.setScalar(.62);
      if (this.plane.t >= 1) this.plane.fold(1, calm ? 0 : Math.sin(t * 5) * .06);
    }
    const vis = this.auto && this.wantSpeed > 10 && P.visible && this.plane.t >= 1; this.trail.forEach(m => {
      const { s, h } = m.userData; m.visible = vis; const w = .012 + this.flow * .012; h.unshift([P.position.x + s * .5 * Math.cos(P.rotation.z), P.position.y + s * .5 * Math.sin(P.rotation.z)]); h.pop(); const a = m.geometry.attributes.position, len = .14 + this.flow * .05;
      h.forEach((q, i) => { const z = P.position.z + .85 + i * len, k = w * (1 - i / h.length); a.setXYZ(i * 2, q[0] - k, q[1], z); a.setXYZ(i * 2 + 1, q[0] + k, q[1], z); }); a.needsUpdate = true;
    });
    const M = this._m ||= new THREE.Matrix4(), Q = this._q ||= new THREE.Quaternion(), E = this._e ||= new THREE.Euler(), S = this._s ||= new THREE.Vector3(); let any = 0;
    this.sp.forEach((s, i) => { if (s.l <= 0) return; any = 1; s.l -= dt; s.v.y -= 5 * dt; s.v.multiplyScalar(1 - 1.2 * dt); s.p.addScaledVector(s.v, dt); s.r.x += dt * 6; s.r.y += dt * 4; M.compose(s.p, Q.setFromEuler(E.set(s.r.x, s.r.y, s.r.z)), S.setScalar(Math.max(0, Math.min(1.3, s.l * 1.5)))); this.scraps.setMatrixAt(i, M); }); if (any) this.scraps.instanceMatrix.needsUpdate = true;
    if (this.sparksOn) { const a = this.sparks.geometry.attributes.position, c = this.sparks.geometry.attributes.color; let on = 0; this.kp.forEach((k, i) => { if (k.l <= 0) return; on = 1; k.l -= dt; if (k.l <= 0) { a.setXYZ(i, 0, -999, 0); return; } k.v.y -= k.g * dt; k.v.multiplyScalar(1 - .9 * dt); a.setXYZ(i, a.getX(i) + k.v.x * dt, a.getY(i) + k.v.y * dt, a.getZ(i) + k.v.z * dt); const f = Math.min(1, k.l / k.m * 1.6); c.setXYZ(i, k.c.r * f, k.c.g * f, k.c.b * f); }); a.needsUpdate = c.needsUpdate = true; this.sparksOn = on; }
    this.kick = Math.max(0, this.kick - dt * 1.3); const kk = this.kick * this.kick; this.speed += kk * 34 * dt; const zap = this.post.mix.uniforms.zap; zap.value = kk * 1.4; const fv = this.fov + kk * 11; if (Math.abs(fv - this.cam.fov) > .01) { this.cam.fov = fv; this.cam.updateProjectionMatrix(); }
    this.camP.lerp(this.camGoal.p, 1 - Math.exp(-3 * dt)); this.camL.lerp(this.camGoal.l, 1 - Math.exp(-3 * dt)); if (!calm) this.lk.lerp(this.look, 1 - Math.exp(-2.5 * dt)); this.cam.position.set(this.camP.x + this.lk.x * .7 * slow, this.camP.y - this.lk.y * .35 * slow, this.camP.z);
    this.shake = Math.max(0, this.shake - dt * 1.6); this.cam.lookAt(this.camL); if (!calm) this.cam.rotation.z += Math.sin(t * 40) * .02 * this.shake - (this.auto ? this.roll * .035 : 0);
    U.uPush.value.copy(P.position); this.sky.position.copy(this.cam.position); this.far.position.set(this.cam.position.x * .9, 0, 0);
  }
  render() { this.post.render(this.scene, this.cam); }
  project(v) { const p = v.clone().project(this.cam); return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight, z: p.z }; }
  pick(e, objs) { const c = this._rc ||= new THREE.Raycaster(); c.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), this.cam); return c.intersectObjects(objs, false)[0]; }
  // Papierkarte mit Text als 3D-Objekt
  card(text, w = 2.2, h = 1.1, style = {}) {
    const c = document.createElement('canvas'), W = c.width = 512, H = c.height = Math.round(512 * h / w), g = c.getContext('2d'), { paper, ink, accent } = this.world, tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const draw = state => {
      const bg = state === 'ok' ? '#1f9d63' : state === 'no' ? '#c4372b' : style.bg || paper, fg = state === 'ok' || state === 'no' ? '#fff' : ink, f = 46;
      g.clearRect(0, 0, W, H); g.fillStyle = bg; g.beginPath(); g.moveTo(8, 8); g.lineTo(W - 8, 8); g.lineTo(W - 8, H - 8 - f); g.lineTo(W - 8 - f, H - 8); g.lineTo(8, H - 8); g.closePath(); g.fill();
      if (state === 'sel') { g.strokeStyle = accent; g.lineWidth = 18; g.stroke(); }
      g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.moveTo(W - 8, H - 8 - f); g.lineTo(W - 8 - f, H - 8); g.lineTo(W - 8 - f, H - 8 - f); g.fill();
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = 124, L;
      for (; s > 26; s -= 6) { g.font = `700 ${s}px Lexend, sans-serif`; L = [[]]; for (const wd of String(text).split(/\s+/)) { const l = L[L.length - 1]; if (l.length && g.measureText([...l, wd].join(' ')).width > W - 70) L.push([wd]); else l.push(wd); } if (L.length * s * 1.12 < H - 56 && L.every(l => g.measureText(l.join(' ')).width <= W - 62)) break; }
      L.forEach((l, i) => g.fillText(l.join(' '), W / 2, H / 2 + (i - (L.length - 1) / 2) * s * 1.12)); tex.needsUpdate = true;
    }; draw();
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, fog: false })); m.userData = { draw, text, w, h }; m.renderOrder = 2; return m;
  }
  drop(o) { if (!o) return; o.removeFromParent(); o.traverse(x => { x.geometry?.dispose(); x.material?.map?.userData?.keep || x.material?.map?.dispose(); x.material?.dispose?.(); }); }
}
