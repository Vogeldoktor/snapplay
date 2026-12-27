// Bausteine für die Spielobjekte vor der Kulisse: Material, Zufall, Papierdreiecke.
import * as THREE from '../lib/three.module.min.js';
const v = x => ({ value: x });
// uFocus 1: eine Frage ist offen. Die Kulisse (backdrop.js) wird dann weich, dunkler und ruhig
export const U = { uTime: v(0), uFocus: v(0), uQuiet: v(new THREE.Color('#345')) };
export const time = U.uTime;
export const NOISE = `
float hh(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hh(i), hh(i+vec2(1,0)), f.x), mix(hh(i+vec2(0,1)), hh(i+vec2(1,1)), f.x), f.y); }
float fb(vec2 p){ return vn(p)*.55 + vn(p*2.13+7.1)*.3 + vn(p*4.4+3.7)*.15; }`;
export const mat = ({ basic, flatShading = true, ...o } = {}) => basic ? new THREE.MeshBasicMaterial(o) : new THREE.MeshLambertMaterial({ flatShading, ...o });
export function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Color();
// Sammelt Dreiecke zu einem Netz
export class Bag {
  constructor(r = Math.random) { this.p = []; this.c = []; this.n = []; this.r = r; }
  col(color, n, jit = .06) { for (let i = 0; i < n; i += 3) { C.set(color); const k = 1 + (this.r() - .5) * jit * 2; for (let j = 0; j < 3; j++) this.c.push(C.r * k, C.g * k, C.b * k); } }
  flat(from) { const p = this.p; for (let i = from; i < p.length; i += 9) { A.set(p[i + 3] - p[i], p[i + 4] - p[i + 1], p[i + 5] - p[i + 2]); B.set(p[i + 6] - p[i], p[i + 7] - p[i + 1], p[i + 8] - p[i + 2]); A.cross(B).normalize(); for (let j = 0; j < 3; j++) this.n.push(A.x, A.y, A.z); } }
  tri(color, a, b, c) { const s = this.p.length; this.p.push(...a, ...b, ...c); this.col(color, 3); this.flat(s); return this; }
  geo() { const g = new THREE.BufferGeometry(); for (const [k, x] of [['position', this.p], ['color', this.c], ['normal', this.n]]) g.setAttribute(k, new THREE.Float32BufferAttribute(x, 3)); return g; }
  mesh(o = {}) { return new THREE.Mesh(this.geo(), mat({ vertexColors: true, side: THREE.DoubleSide, flatShading: false, ...o })); }
}
let soft; export const softTex = () => soft ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.25, '#fffb'); q.addColorStop(1, '#fff0'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.userData = { keep: 1 }; return t; })();
export { THREE };
