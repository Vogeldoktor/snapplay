// Das Blatt: eine echte Papierfaltung. Jede Fläche kennt die Knicke, die sie bewegen.
import * as THREE from '../lib/three.module.min.js';
const W = 1, L = 1.414, B = 0.2;           // halbe Breite, halbe Länge, Rumpfhöhe
const lerp = (a, b, t) => a + (b - a) * t;
const N = [0, L];
const dir1 = [Math.SQRT1_2, -Math.SQRT1_2];                                  // Knick 1: 45°
const dir2 = [Math.sin(Math.PI / 8), -Math.cos(Math.PI / 8)];                // Knick 2: 22.5°
const side = (p, d) => d[0] * (p[1] - N[1]) - d[1] * (p[0] - N[0]);          // > 0: ausserhalb
function reflect(p, d) {
  const x = p[0] - N[0], y = p[1] - N[1], k = 2 * (x * d[0] + y * d[1]);
  return [k * d[0] - x + N[0], k * d[1] - y + N[1]];
}
// Polygon an einer Linie teilen; f(v) = vorzeichenbehafteter Abstand
function split(poly, f) {
  const pos = [], neg = [];
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b);
    if (fa >= -1e-6) pos.push(a);
    if (fa <= 1e-6) neg.push(a);
    if ((fa > 1e-6 && fb < -1e-6) || (fa < -1e-6 && fb > 1e-6)) {
      const t = fa / (fa - fb), v = { m: [0, 1].map(k => lerp(a.m[k], b.m[k], t)), p: [0, 1].map(k => lerp(a.p[k], b.p[k], t)) };
      pos.push(v); neg.push(v);
    }
  });
  return [pos.length > 2 ? pos : null, neg.length > 2 ? neg : null];
}
function buildFaces() {
  const v = (x, y) => ({ m: [x, y], p: [x, y] });
  let faces = [{ poly: [v(0, -L), v(W, -L), v(W, L), v(0, L)], a: 0, b: 0 }];
  const cut = (f, key, d) => faces.flatMap(fc => {
    const [out, inn] = split(fc.poly, f), r = [];
    if (out) r.push({ ...fc, [key]: 1, poly: d ? out.map(q => ({ m: q.m, p: reflect(q.p, d) })) : out });
    if (inn) r.push({ ...fc, poly: inn });
    return r;
  });
  faces = cut(q => side(q.p, dir1), 'a', dir1);
  faces = cut(q => side(q.p, dir2), 'b', dir2);
  faces = cut(q => q.p[0] - B, 'w', null);
  return faces;
}
const FACES = buildFaces();
function rot(p, d, ang) {                    // um die Knicklinie durch N drehen
  const x = p[0] - N[0], y = p[1] - N[1], z = p[2], c = Math.cos(ang), s = Math.sin(ang), k = (x * d[0] + y * d[1]) * (1 - c);
  return [x * c + d[1] * z * s + d[0] * k + N[0], y * c - d[0] * z * s + d[1] * k + N[1], z * c + (d[0] * y - d[1] * x) * s];
}
export const skin = { img: null };   // eigene Bemalung
export function makeSheetTexture(draw) {
  const c = document.createElement('canvas'); c.width = 724; c.height = 1024;
  const g = c.getContext('2d'); g.fillStyle = '#fffdf6'; g.fillRect(0, 0, 724, 1024);
  draw(g, 724, 1024); if (skin.img) g.drawImage(skin.img, 0, 0, 724, 1024);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
export const worksheet = (title, lines, accent = '#e2442f') => makeSheetTexture((g, w, h) => {
  g.strokeStyle = '#a9c6e0'; g.lineWidth = 2;
  for (let y = 190; y < h; y += 52) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.strokeStyle = accent; g.lineWidth = 4; g.beginPath(); g.moveTo(92, 0); g.lineTo(92, h); g.stroke();
  g.fillStyle = '#1b2233'; g.font = '700 52px Lexend, sans-serif'; g.fillText(title, 116, 116, w - 150);
  g.font = '34px Lexend, sans-serif';
  for (let i = 0; i < 15; i++) { const s = lines[i % lines.length]; if (s) g.fillText(s, 116, 230 + i * 52, w - 150); }
  g.fillStyle = accent; g.beginPath(); g.moveTo(w, h); g.lineTo(w - 190, h); g.lineTo(w, h - 190); g.fill();
});
export const photoSheet = img => makeSheetTexture((g, w, h) => {
  const s = Math.max(w / img.width, h / img.height); g.drawImage(img, (w - img.width * s) / 2, (h - img.height * s) / 2, img.width * s, img.height * s);
});
export class PaperPlane {
  constructor(matFactory) {
    const uv = [], tris = [];
    this.v = [];
    for (const s of [1, -1]) for (const f of FACES) for (let i = 1; i < f.poly.length - 1; i++) {
      const t = s > 0 ? [0, i, i + 1] : [0, i + 1, i];
      for (const k of t) { const q = f.poly[k]; this.v.push({ s, x: q.m[0], y: q.m[1], a: f.a, b: f.b, w: f.w || 0 }); uv.push((s * q.m[0] / W + 1) / 2, (q.m[1] / L + 1) / 2); }
      tris.push(0);
    }
    const g = this.geo = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.v.length * 3), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.v.length * 3), 3));
    this.mat = matFactory({ color: 0xb9b9c4, side: THREE.FrontSide, emissive: 0xffffff, emissiveIntensity: 0.34 });
    this.back = matFactory({ color: 0xb4afa6, side: THREE.BackSide, emissive: 0xffffff, emissiveIntensity: 0.12 });
    this.obj = new THREE.Group(); this.inner = new THREE.Group(); this.obj.add(this.inner);
    this.inner.add(new THREE.Mesh(g, this.mat), new THREE.Mesh(g, this.back));
    this.inner.children.forEach(m => m.frustumCulled = false);
    this.fold(1);
  }
  setSheet(tex) { const old = this.mat.map; this.mat.map = this.mat.emissiveMap = tex; this.mat.needsUpdate = true; if (old && old !== tex) old.dispose(); }
  // t: 0 = flaches Blatt, 1 = fertiger Flieger. flap: Flügelschlag
  fold(t, flap = 0) {
    this.t = t;
    const e = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
    const a1 = e(t / .3) * Math.PI, a2 = e((t - .3) / .3) * Math.PI, h = e((t - .6) / .25) * 1.5, wg = e((t - .75) / .25) * (1.62 + flap);
    const P = this.geo.attributes.position, A = P.array;
    this.v.forEach((v, i) => {
      let p = [v.x, v.y, 0];
      if (v.a) p = rot(p, dir1, a1);
      if (v.b) p = rot(p, dir2, a2);
      const z = p[2] + (v.a + v.b) * .004;
      let u = p[0], x, y;
      if (!v.w) { x = u * Math.cos(h) + z * Math.sin(h); y = -u * Math.sin(h) + z * Math.cos(h); }
      else { const d = u - B, k = h - wg; x = B * Math.cos(h) + d * Math.cos(k) + z * Math.sin(k); y = -B * Math.sin(h) - d * Math.sin(k) + z * Math.cos(k); }
      // Blattebene x/y wird zu x/z: Nase zeigt nach -z
      A[i * 3] = v.s * x; A[i * 3 + 1] = y; A[i * 3 + 2] = -p[1];
    });
    P.needsUpdate = true; this.geo.computeVertexNormals();
  }
}
