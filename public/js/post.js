// Bildnachbearbeitung: Leuchten, weiche Lichter, satte Farben, Vignette.
import { THREE } from './geo.js';
const VS = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
export class Post {
  constructor(r) {
    this.r = r; const T = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o }); this.main = T({ depthBuffer: true, samples: 4 }); this.a = [T(), T()]; this.b = [T(), T()]; this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q); this.c = new THREE.Camera();
    const S = (fs, uniforms) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 u;\n' + fs, uniforms, depthTest: false, depthWrite: false });
    this.bright = S('uniform sampler2D t; uniform vec2 d; void main(){ vec3 c = (texture2D(t,u+d).rgb+texture2D(t,u-d).rgb+texture2D(t,u+vec2(d.x,-d.y)).rgb+texture2D(t,u+vec2(-d.x,d.y)).rgb)*.25; c = min(c, vec3(6.)); float l = max(c.r,max(c.g,c.b)); gl_FragColor = vec4(c*smoothstep(.98,1.7,l), 1.); }', { t: { value: null }, d: { value: new THREE.Vector2() } });
    this.blur = S('uniform sampler2D t; uniform vec2 d; void main(){ gl_FragColor = texture2D(t,u)*.227 + (texture2D(t,u+d*1.38)+texture2D(t,u-d*1.38))*.316 + (texture2D(t,u+d*3.23)+texture2D(t,u-d*3.23))*.0703; }', { t: { value: null }, d: { value: new THREE.Vector2() } });
    this.mix = S(`uniform sampler2D t, a, b; uniform float k, w, time, zap; uniform vec3 tint; void main(){ vec2 q = u-.5; vec3 c; if (zap > .01) { c = vec3(0.); for (int i=0;i<6;i++) c += texture2D(t, .5+q*(1.-float(i)*.018*zap)).rgb; c /= 6.; } else c = texture2D(t,u).rgb;
      c += (texture2D(a,u).rgb*.75 + texture2D(b,u).rgb*1.1)*k; float l = dot(c, vec3(.25,.6,.15)); c = mix(vec3(l), c, 1.16); c *= tint; c = mix(c, c*c*(3.-2.*min(c,1.)), .18*step(c.g,1.)); vec3 h = .72 + .28*(1.-exp(-(c-.72)/.42)); c = mix(c, h, step(.72,c)); c *= 1. - w*dot(q,q)*1.5; c += (fract(sin(dot(u+time,vec2(12.99,78.2)))*43758.5)-.5)*.012; gl_FragColor = vec4(max(c,0.),1.);
      #include <colorspace_fragment>
    }`, { t: { value: null }, a: { value: null }, b: { value: null }, k: { value: .8 }, w: { value: .5 }, time: { value: 0 }, zap: { value: 0 }, tint: { value: new THREE.Color('#fff') } });
  }
  size() { const v = this.r.getDrawingBufferSize(new THREE.Vector2()); this.main.setSize(v.x, v.y); this.a.forEach(t => t.setSize(Math.ceil(v.x / 4), Math.ceil(v.y / 4))); this.b.forEach(t => t.setSize(Math.ceil(v.x / 14), Math.ceil(v.y / 14))); this.v = v; }
  pass(m, to) { this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.s, this.c); }
  render(scene, cam) {
    const { r, a, b, bright, blur, mix } = this; r.setRenderTarget(this.main); r.render(scene, cam); const auto = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    bright.uniforms.t.value = this.main.texture; bright.uniforms.d.value.set(1.2 / this.v.x, 1.2 / this.v.y); this.pass(bright, a[0]);
    const go = (src, [x, y]) => { for (let i = 0; i < 2; i++) { blur.uniforms.t.value = i ? x.texture : src; blur.uniforms.d.value.set(1.25 / x.width, 0); this.pass(blur, i ? y : y); blur.uniforms.t.value = y.texture; blur.uniforms.d.value.set(0, 1.25 / x.height); this.pass(blur, x); } };
    go(a[0].texture, [a[0], a[1]]); go(a[0].texture, b); const u = mix.uniforms; u.t.value = this.main.texture; u.a.value = a[0].texture; u.b.value = b[0].texture; u.time.value = (u.time.value + .013) % 1; this.pass(mix, null); r.shadowMap.autoUpdate = auto;
  }
}
