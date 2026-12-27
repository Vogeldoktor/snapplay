// Bühne: Renderer, Licht, Kamera, Kulisse (backdrop.js), Flieger, Papierschnipsel, Textkarten.
import { THREE, mat, rng, time, U, softTex } from './geo.js';
import { WORLDS } from './worlds.js';
import { Backdrop } from './backdrop.js';
import { PaperPlane, worksheet } from './paper.js';
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), C3 = x => new THREE.Color(x), clear = g => { g.traverse(o => { if (o === g) return; o.geometry?.dispose(); o.material?.dispose?.(); o.dispose?.(); }); g.clear(); };
export class Engine {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); this.level = 0; this.bd = new Backdrop(r);
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(62, 1, .1, 420); this.env = new THREE.Group(); this.far = new THREE.Group(); this.fx = new THREE.Group(); this.zoo = new THREE.Group(); this.scene.add(this.env, this.far, this.fx, this.zoo);
    const sun = this.sun = new THREE.DirectionalLight(0xffffff, 2); this.hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1.5); sun.target.position.set(0, -3, -13); this.scene.add(sun, sun.target, this.hemi);
    this.plane = new PaperPlane(mat); this.plane.setSheet(worksheet('Hausaufgaben', ['3 · 7 =', 'das / dass', '⅓ + ⅙ =', 'to go, went, gone', '25 % von 80', 'Wo liegt Chur?']));
    this.scene.add(this.plane.obj);
    this.pos = new THREE.Vector3(0, 1, 0); this.target = new THREE.Vector3(0, 1, 0); this.speed = 9; this.wantSpeed = 9; this.roll = 0; this.spin = 0; this.flow = 0; this.shake = 0; this.kick = 0; this.focus = 0; this.focusGoal = 0; this.look = new THREE.Vector2(); this.lk = new THREE.Vector2();
    this.camGoal = { p: new THREE.Vector3(0, 2.3, 6.4), l: new THREE.Vector3(0, 1.1, -8) }; this.camL = new THREE.Vector3(0, 1.1, -8); this.camP = new THREE.Vector3(0, 2.3, 6.4);
    this.ticks = new Set(); this.auto = true; this.makeTrail(); this.makeScraps(); this.makeSparks();
    addEventListener('resize', () => this.size()); addEventListener('pointermove', e => this.look.set(e.clientX / innerWidth - .5, e.clientY / innerHeight - .5), { passive: true }); this.size();
    this.last = 0; this.running = true; let slow = 0, n = 0;
    const loop = t => { if (this.running) { requestAnimationFrame(loop);
      // Ältere Geräte: Auflösung senken, bis es flüssig läuft
      const raw = t - this.last; if (raw < 400 && !document.hidden) { n++; if (raw > 26) slow++; if (n === 80) { if (slow > 40 && this.level < 4) { this.level++; this.size(); } n = slow = 0; } }
      const dt = Math.min(.05, (t - this.last) / 1000 || .016); this.last = t; if (!document.hidden) { this.step(dt); this.render(); } } };
    requestAnimationFrame(loop);
  }
  // Volle Bildschirmschärfe, begrenzt über die Zahl der Bildpunkte statt über das Verhältnis: Handys mit grosser Anzeige bekämen sonst nur einen Bruchteil ihrer Auflösung
  size() { const w = innerWidth, h = innerHeight, max = matchMedia('(pointer: coarse)').matches ? 2.6e6 : 4.2e6; this.r.setPixelRatio(Math.min(devicePixelRatio || 1, Math.sqrt(max / (w * h))) * [1, .82, .66, .54, .44][this.level]); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.fov = w / h < .8 ? 62 : 48; this.cam.fov = this.fov; this.cam.updateProjectionMatrix(); this.aspect = w / h; this.bd.size(w, h); }
  // halbe sichtbare Breite in Abstand d
  half(d) { return d * Math.tan(this.fov * Math.PI / 360) * this.cam.aspect; }
  setWorld(id, { flights = 99, guest } = {}) {
    const w = this.world = WORLDS.find(x => x.id === id) || WORLDS[0]; clear(this.env); this.show = null; this.bd.end(); this.bd.on = true;
    U.uQuiet.value.set(w.sky[1]).lerp(C3(w.fog), .5).multiplyScalar(.62); const L = w.light; this.sun.color.set(L[0]); this.sun.intensity = L[1]; this.sun.position.set(w.sun.d[0] * 34, 28, 14); this.hemi.color.set(L[4]); this.hemi.groundColor.set(L[2]); this.hemi.intensity = L[3];
    this.bd.set(w.id, { w, seen: w.life.map((l, i) => i).filter(i => w.life[i].after <= flights || i === guest) });
    const d = w.dots, pts = new Float32Array(d.n * 3), r = rng(4); for (let i = 0; i < d.n; i++) { pts[i * 3] = (r() - .5) * 34; pts[i * 3 + 1] = (r() - .5) * 26 + 3; pts[i * 3 + 2] = -r() * 60 + 6; }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pts, 3)); this.dots = new THREE.Points(pg, new THREE.PointsMaterial({ color: C3(d.color), map: softTex(), size: d.size, transparent: true, opacity: d.op ?? .85, fog: false, depthWrite: false })); this.dots.frustumCulled = false; this.env.add(this.dots);
    this.setTrail(this.trailCol); this.scrapCols = [w.accent, '#fffdf6', w.body, w.paper].map(C3);
  }
  // Die beiden Nachbarwelten vorab laden, damit das Blättern ohne Warten geht
  ahead() { const i = WORLDS.indexOf(this.world), n = WORLDS.length; this.bd.ahead([WORLDS[(i + 1) % n].id, WORLDS[(i + n - 1) % n].id]); }
  // Leere Bühne für den Einstieg
  blank(col) { this.bd.on = false; this.r.setClearColor(col); this.env.visible = this.far.visible = this.zoo.visible = false; this.sun.color.set('#fff'); this.hemi.color.set('#fff'); this.hemi.groundColor.set('#cfc6b4'); this.hemi.intensity = 2.2; this.sun.intensity = 2; }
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
    if (this.show || !this.zoo.visible) return; const dur = this.bd.wow(); if (!dur) return; const w = this.world, x = this.aspect < .8 ? 1 : 1.6; this.foldGoal = calm ? 0 : 1; let t = 0, sp = 0;
    this.show = dt => { t += dt * (this.focusGoal === 1 ? 5 : 1); /* die nächste Frage ist da: rasch abtreten */ const k = t / dur; if (k > .3) this.foldGoal = 0; if (k >= 1) { this.show = null; return; } if (w.id === 'urzeit' && k > .06 && k < .3) this.shake = Math.max(this.shake, .22);
      sp -= dt; if (sp < 0 && this.focusGoal !== 1) { const R = () => (Math.random() - .5) * 2; if (w.id === 'nacht') { sp = .4; const c = [['#ff4f7a', '#ffd23f'], ['#4fe0ff', '#ffffff'], ['#8dff6a', '#ffd98a'], ['#c78bff', '#ff8fd0']][Math.floor(Math.random() * 4)]; this.spark({ x: R() * 13 * x, y: 7 + Math.random() * 8, z: -32 }, 60, 8, c, 3.2); this.onBang?.(); } else if (w.id === 'orbit') { sp = .5; this.spark({ x: R() * 14, y: R() * 7 + 4, z: -34 }, 26, 4, ['#8ff5ff', '#ffb9f2', '#ffffff'], 0); } else if (w.id === 'tiefsee') { sp = .1; this.spark({ x: R() * 6 * x, y: R() * 4, z: -12 }, 5, 1.2, ['#bffcff', '#ffffff'], -3, 2.4); } else { sp = .3; this.burst(new THREE.Vector3(R() * 5, 6, -4), 8, 2.4); } } };
    return true;
  }
  // Bewohner unter dem Finger finden, mit grosszügigem Radius
  touch(cx, cy) { const h = this.bd.hit(cx, cy); if (!h) return null; const p = this.at(h.x, h.y, 7); this.spark(p, 26, 2.4, ['#ffffff', this.world.accent, this.world.body], 2, 1.2); return h.m; }
  // Punkt im Raum unter einem Bildschirmpunkt, d Einheiten vor der Kamera
  at(sx, sy, d) { const c = this.cam, v = new THREE.Vector3(sx / innerWidth * 2 - 1, 1 - sy / innerHeight * 2, .5).unproject(c).sub(c.position).normalize(); return v.multiplyScalar(d).add(c.position); }
  camera(p, l) { this.camGoal.p.set(...p); this.camGoal.l.set(...l); }
  resetCamera() { this.camera([0, 2.3, 6.4], [0, 1.1, -8]); }
  step(dt) {
    // focus: 1, solange eine Frage offen ist. Wind, Wasser, Tiere und Fahrt werden dann langsamer. Schub nach der Antwort (wantSpeed über 20) bleibt schnell
    this.focus = damp(this.focus, this.focusGoal, this.focusGoal > this.focus ? 2.4 : 1.3, dt); const F = U.uFocus.value = this.focus, slow = 1 - F * .6;
    time.value += dt * slow; const t = time.value; this.speed = damp(this.speed, this.wantSpeed * (this.wantSpeed > 20 ? 1 : slow), 2.2, dt); const dz = this.speed * dt;
    this.foldAmt = damp(this.foldAmt || 0, this.foldGoal || 0, 2.6, dt);
    this.show?.(dt, t);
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
    this.kick = Math.max(0, this.kick - dt * 1.3); const kk = this.kick * this.kick; this.speed += kk * 34 * dt; const fv = this.fov + kk * 11; if (Math.abs(fv - this.cam.fov) > .01) { this.cam.fov = fv; this.cam.updateProjectionMatrix(); }
    this.camP.lerp(this.camGoal.p, 1 - Math.exp(-3 * dt)); this.camL.lerp(this.camGoal.l, 1 - Math.exp(-3 * dt)); if (!calm) this.lk.lerp(this.look, 1 - Math.exp(-2.5 * dt)); this.cam.position.set(this.camP.x + this.lk.x * .7 * slow, this.camP.y - this.lk.y * .35 * slow, this.camP.z);
    this.shake = Math.max(0, this.shake - dt * 1.6); this.cam.lookAt(this.camL); if (!calm) this.cam.rotation.z += Math.sin(t * 40) * .02 * this.shake - (this.auto ? this.roll * .035 : 0);
    // Blickwinkel verschiebt die Ebenen gegeneinander, nahe stärker als ferne
    const cl = (x, m) => Math.max(-m, Math.min(m, x)); if (this.bd.on) this.bd.step(dt, t, { pan: calm ? [0, 0] : [cl((this.cam.position.x * .55 + this.pos.x * .12 + Math.sin(t * .13) * .35) * .009, .014), cl(((this.camL.y - this.cam.position.y) * .12 - this.lk.y * .5 + Math.sin(t * .17) * .2) * .009, .012)], speed: this.speed, fold: this.foldAmt, kick: kk, quick: this.focusGoal === 1 });
  }
  render() { const r = this.r; if (this.bd.on) { this.bd.draw(); r.autoClear = false; r.clearDepth(); r.render(this.scene, this.cam); r.autoClear = true; } else r.render(this.scene, this.cam); }
  project(v) { const p = v.clone().project(this.cam); return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight, z: p.z }; }
  pick(e, objs) { const c = this._rc ||= new THREE.Raycaster(); c.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), this.cam); return c.intersectObjects(objs, false)[0]; }
  // Papierkarte mit Text als 3D-Objekt
  card(text, w = 2.2, h = 1.1, style = {}) {
    const c = document.createElement('canvas'), K = 2, W = 512, H = Math.round(512 * h / w), g = (c.width = W * K, c.height = H * K, c.getContext('2d')), { paper, ink, accent } = this.world, tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const draw = state => {
      const bg = state === 'ok' ? '#1f9d63' : state === 'no' ? '#c4372b' : style.bg || paper, fg = state === 'ok' || state === 'no' ? '#fff' : ink, f = 46;
      g.setTransform(K, 0, 0, K, 0, 0); g.clearRect(0, 0, W, H); g.fillStyle = bg; g.beginPath(); g.moveTo(8, 8); g.lineTo(W - 8, 8); g.lineTo(W - 8, H - 8 - f); g.lineTo(W - 8 - f, H - 8); g.lineTo(8, H - 8); g.closePath(); g.fill();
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
