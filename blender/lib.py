# Werkzeugkasten für die SnapPlay-Welten: Formen, Pflanzen, Materialien und Ebenen-Rendern mit Blender (bpy) und Cycles.
import bpy, math, sys, os, time
import numpy as np
from mathutils import Vector
OUT = os.environ.get('OUT', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out'))+'/'; os.makedirs(OUT, exist_ok=True)
S = bpy.context.scene
FOG = dict(col=(.8,.6,.4), sun=(1,.8,.5), k=.012, d=(0,1,.1), h=0., hk=.0)

def reset(seed=1):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    global S; S = bpy.context.scene; np.random.seed(seed)
    S.world = bpy.data.worlds.new('W'); S.render.engine = 'CYCLES'; c = S.cycles; c.device = 'CPU'
    c.use_adaptive_sampling = True; c.adaptive_threshold = .05; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_prefilter = 'ACCURATE'
    c.max_bounces = 5; c.diffuse_bounces = 2; c.glossy_bounces = 2; c.transmission_bounces = 4; c.transparent_max_bounces = 24; c.volume_bounces = 2; c.sample_clamp_indirect = 4; c.caustics_reflective = c.caustics_refractive = False
    S.render.use_persistent_data = True; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - High Contrast'; S.render.film_transparent = True
    return S
# ---------- Rauschen
def _h(i, j, k, s): n = (i*374761393 + j*668265263 + k*2147483647 + s*1274126177) & 0xffffffff; n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff; return (n ^ (n >> 16)) & 0xffffffff
def noise(p, s=0):
    p = np.asarray(p, float); i = np.floor(p).astype(np.int64); f = p - i; u = f*f*f*(f*(f*6-15)+10); r = 0
    for a in (0,1):
        for b in (0,1):
            for c in (0,1):
                h = _h(i[...,0]+a, i[...,1]+b, i[...,2]+c, s); t = h/4294967296*2*np.pi; z = ((h*7919) & 0xffffffff)/4294967296*2-1; q = np.sqrt(1-z*z)
                d = np.cos(t)*q*(f[...,0]-a) + np.sin(t)*q*(f[...,1]-b) + z*(f[...,2]-c)
                r = r + d*(u[...,0] if a else 1-u[...,0])*(u[...,1] if b else 1-u[...,1])*(u[...,2] if c else 1-u[...,2])
    return r*1.6
def fbm(p, o=5, s=0, g=.5, l=2.03):
    r = 0; a = 1; p = np.asarray(p, float)
    for k in range(o): r = r + a*noise(p, s+k*17); a *= g; p = p*l + 11.3
    return r
def ridge(p, o=5, s=0, g=.5, l=2.07):
    r = 0; a = 1; w = 1; p = np.asarray(p, float)
    for k in range(o): n = (1-np.abs(noise(p, s+k*13)))**2; r = r + a*n*w; w = np.clip(n*1.4, 0, 1); a *= g; p = p*l + 7.7
    return r
def P3(x, y, z=0.): x, y = np.broadcast_arrays(x, y); return np.stack([x, y, np.broadcast_to(z, x.shape)], -1)
smooth = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
# ---------- Netze
LAY = {}
def coll(n):
    c = bpy.data.collections.get(n)
    if not c: c = bpy.data.collections.new(n); S.collection.children.link(c)
    return c
def obj(me, m=None, lay='mid', loc=(0,0,0), rot=(0,0,0), sc=1, name='o', smooth_=True):
    if m:
        me.materials.clear(); me.materials.append(m)
    if smooth_ and len(me.polygons): me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    o = bpy.data.objects.new(name, me); o.location = loc; o.rotation_euler = rot; o.scale = (sc,)*3 if np.isscalar(sc) else sc
    if lay is None: 
        c = coll('proto'); c.objects.link(o)
    else: coll(lay).objects.link(o); o['lay'] = lay
    return o
def mesh(v, f, col=None, n='m'):
    me = bpy.data.meshes.new(n); v = np.asarray(v, np.float32); f = np.asarray(f, np.int32); k = f.shape[1]
    me.vertices.add(len(v)); me.vertices.foreach_set('co', v.ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, k, dtype=np.int32)); 
    if col is not None: a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); c = np.ones((len(v), 4), np.float32); c[:, :3] = col; a.data.foreach_set('color', c.ravel())
    me.update(calc_edges=True); return me
class Buf:
    def __init__(s): s.v = []; s.f = []; s.c = []; s.n = 0
    def add(s, v, f, c=(1,1,1)): v = np.asarray(v, float).reshape(-1, 3); s.v.append(v); s.f.append(np.asarray(f)+s.n); s.c.append(np.broadcast_to(np.asarray(c, float), v.shape)); s.n += len(v); return s
    def mesh(s): return mesh(np.concatenate(s.v), np.concatenate(s.f), np.concatenate(s.c))
def gridf(nx, ny): i = np.arange((ny-1)*nx).reshape(ny-1, nx)[:, :-1].ravel(); return np.stack([i, i+1, i+nx+1, i+nx], 1)
def terrain(f, x0, x1, y0, y1, nx, ny, yp=1.):
    # Gitter, nach vorne feiner
    x = np.linspace(-1, 1, nx); t = np.linspace(0, 1, ny)**yp; y = y0+(y1-y0)*t; X, Y = np.meshgrid(x, y); X = (x0+x1)/2 + X*(x1-x0)/2; return mesh(np.stack([X, Y, f(X, Y)], -1).reshape(-1, 3), gridf(nx, ny))
def tube(path, rad, seg=10, rough=0., s=0, cap=True):
    path = np.asarray(path, float); n = len(path); rad = np.broadcast_to(rad, (n,)); d = np.gradient(path, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True)+1e-9
    u = np.cross(d, [0.31, .17, .93]); u /= np.linalg.norm(u, axis=1, keepdims=True)+1e-9; w = np.cross(d, u); a = np.arange(seg)/seg*2*np.pi
    ring = u[:, None]*np.cos(a)[None, :, None] + w[:, None]*np.sin(a)[None, :, None]; v = path[:, None] + ring*rad[:, None, None]
    if rough: v = v + ring*(rad[:, None]*rough*fbm(v*2.2/max(rad.max(), .05)*.4, 4, s))[..., None]
    f = [[i*seg+j, i*seg+(j+1) % seg, (i+1)*seg+(j+1) % seg, (i+1)*seg+j] for i in range(n-1) for j in range(seg)]; return v.reshape(-1, 3), np.array(f)
def bez(pts, n=20):
    p = np.asarray(pts, float); t = np.linspace(0, len(p)-1, n); q = np.vstack([2*p[0]-p[1], p, 2*p[-1]-p[-2]]); i = np.minimum(t.astype(int), len(p)-2); f = (t-i)[:, None]; a, b, c, d = q[i], q[i+1], q[i+2], q[i+3]
    return .5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f**2+(3*b-a-3*c+d)*f**3)
_ico = {}
def ico(n):
    if n not in _ico:
        import bmesh; bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=n, radius=1); _ico[n] = (np.array([v.co[:] for v in bm.verts]), np.array([[v.index for v in f.verts] for f in bm.faces])); bm.free()
    return _ico[n]
def rock(s=0, n=6, amp=.34, fr=1.3, strata=.05, sc=(1,1,1)):
    v, f = ico(n); r = 1 + amp*(ridge(v*fr+s*3.1, 6, s, .52)-.9) + strata*np.sin((v[:, 2]*9+fbm(v*2, 3, s)*2.5)*2); v = v*r[:, None]; v = v + .05*np.stack([noise(v*7, s+a) for a in (1, 2, 3)], -1); return mesh(v*np.array(sc), f)
def island(s=0, n=7, depth=1.5, top=.16):
    v, f = ico(n); r = np.hypot(v[:, 0], v[:, 1]); z = v[:, 2]; a = 1 + .32*fbm(v*1.1*np.array([1, 1, 0])+s*5, 4, s); x, y = v[:, 0]*a, v[:, 1]*a; q = np.stack([x, y, z*.0], -1)
    up = top*(z**.6 if False else np.abs(z)**.7) + .1*fbm(q*2.3+s, 4, s+3)*smooth(0, .4, z); stre = ridge(np.stack([x*2.1, y*2.1, z*.55], -1)+s, 6, s+5, .55); core = np.abs(z)**1.7*(1-.15*r); lo = -core*depth*(.45+.62*stre)
    k = smooth(0, .25, -z); side = 1 - k*.32*np.abs(z)**.6 + .2*k*(stre-.9); Z = np.where(z > 0, up, lo) - .05*k*np.sin(lo*13+fbm(q*3, 3)*3); return mesh(np.stack([x*side, y*side, Z], -1), f)
# ---------- Pflanzen
def leafcard(L=.12, W=.05, n=3, bend=.25):
    t = np.linspace(0, 1, n+1); w = W*np.sin(np.pi*np.clip(t*.92+.06, 0, 1))**.8; v = []; f = []
    for i, a in enumerate(t): v += [[-w[i], a*L, -bend*L*a*a+w[i]*.35], [0, a*L, -bend*L*a*a], [w[i], a*L, -bend*L*a*a+w[i]*.35]]
    for i in range(n): f += [[i*3, i*3+1, i*3+4, i*3+3], [i*3+1, i*3+2, i*3+5, i*3+4]]
    return np.array(v), np.array(f)
def rotm(a, b, c): ca, sa, cb, sb, cc, sc = np.cos(a), np.sin(a), np.cos(b), np.sin(b), np.cos(c), np.sin(c); return np.stack([np.stack([cc*cb, cc*sb*sa-sc*ca, cc*sb*ca+sc*sa], -1), np.stack([sc*cb, sc*sb*sa+cc*ca, sc*sb*ca-cc*sa], -1), np.stack([-sb, cb*sa, cb*ca], -1)], -2)
def spread(card, pos, R, sc, col): # viele Kopien in einem Netz
    v, f = card; V = np.einsum('nij,kj->nki', R, v)*np.asarray(sc)[:, None, None] + pos[:, None]; F = f[None] + (np.arange(len(pos))*len(v))[:, None, None]; return V.reshape(-1, 3), F.reshape(-1, f.shape[1]), np.repeat(col, len(v), 0)
def fern(L=1., pairs=26, sub=11, droop=.9, w=.3, s=0):
    r = np.random.RandomState(s); B = Buf(); t = np.linspace(0, 1, 24); pa = np.stack([0*t, L*np.sin(t*droop)/droop, L*(.75*t-.75*droop*t*t)], -1); v, f = tube(pa, .012*L*(1-t*.8), 5); B.add(v, f, (.55, .42, .22))
    for i in range(pairs):
        u = .1+.9*(i+.5)/pairs; p = np.array([np.interp(u, t, pa[:, k]) for k in range(3)]); q = np.array([np.interp(min(1, u+.02), t, pa[:, k]) for k in range(3)])-p; q /= np.linalg.norm(q)+1e-9; l = w*L*np.sin(np.pi*min(1, u*.86+.13))**.9
        for d in (1, -1):
            ax = np.array([d, .45*q[1], .45*q[2]-.12]); ax /= np.linalg.norm(ax); up = np.cross(ax, q); m = max(3, int(sub*l/(w*L)+1)); a = (np.arange(m)+.6)/m; c = p + ax*(a*l)[:, None] - np.array([0, 0, 1])*(a*a*l*.25)[:, None]; sl = l*.24*(1-a*.75); wd = l/m*.42
            for e in (1, -1): x = q*e*.9+ax*.45; v = np.stack([c-ax*wd, c+x*sl[:, None]*.55-ax*wd*.8+up*.004, c+x*sl[:, None], c+x*sl[:, None]*.5+ax*wd], 1); g = .75+.5*r.rand(); B.add(v.reshape(-1, 3), np.arange(m*4).reshape(m, 4), (g, g, g))
    return B.mesh()
def grass(n=34, h=.5, R=.22, s=0, w=.012, lean=.6):
    r = np.random.RandomState(s); B = Buf()
    for i in range(n):
        a = r.rand()*6.28; b = r.rand()*6.28; d = R*math.sqrt(r.rand()); H = h*(.45+.75*r.rand()); l = lean*H*(.2+r.rand()); t = np.linspace(0, 1, 6); c = np.stack([d*np.cos(b)+np.cos(a)*l*t*t, d*np.sin(b)+np.sin(a)*l*t*t, H*(t-.18*t*t)], -1); k = np.array([-np.sin(a), np.cos(a), 0]); W = w*(1-t**2.2)[:, None]+.0008
        v = np.stack([c-k*W, c+k*W], 1).reshape(-1, 3); g = np.repeat(.55+.65*t, 2)[:, None]*(.8+.4*r.rand()); B.add(v, [[2*j, 2*j+1, 2*j+3, 2*j+2] for j in range(5)], g*np.ones(3))
    return B.mesh()
def branchy(H=8, s=0, r0=.32, spreadA=.75, lev=4, up=.25, first=.35, kids=(7, 5, 4), umbrella=0.):
    # Baumgerüst; liefert Rinde und Blattpunkte
    r = np.random.RandomState(s); B = Buf(); tips = []
    def go(p, d, L, R, k):
        n = 9 if k else 14; P = [p]; q = p.copy(); e = d.copy()
        for i in range(n): e = e + r.normal(0, .1+.05*k, 3)*np.array([1, 1, .6]) + np.array([0, 0, up*(.1 if k else .02)]); e /= np.linalg.norm(e); q = q + e*L/n; P.append(q)
        P = np.array(P); rad = R*(1-np.linspace(0, 1, n+1)*.72); 
        if k == 0: rad = rad*(1+.9*np.exp(-np.linspace(0, 1, n+1)*14))
        v, f = tube(P, rad, 14 if k == 0 else 8 if k == 1 else 5, .28 if k < 2 else 0, s); B.add(v, f)
        if k >= lev-1: 
            for i in range(2, n+1): tips.append((P[i], e, k))
            return
        m = kids[min(k, len(kids)-1)]
        for i in range(m):
            t = (first if k == 0 else .3) + (1-(first if k == 0 else .3))*(i+.7)/m; j = min(n, int(t*n)+(1 if t*n % 1 > r.rand() else 0)); a = i*2.4+r.rand(); T = np.cross(e, [math.cos(a), math.sin(a), .3]); T /= np.linalg.norm(T); sp = spreadA*(.8+.4*r.rand()); dd = (P[min(n, j+1)]-P[max(0, j-1)]); dd /= np.linalg.norm(dd); nd = dd*math.cos(sp)+T*math.sin(sp); nd[2] *= (1-umbrella); go(P[j], nd/np.linalg.norm(nd), L*(.62-.18*(t if k else t*.8))*(1 if k else 1.0), rad[j]*.62, k+1)
    go(np.zeros(3), np.array([0, 0, 1.]), H, r0, 0); return B, tips
def tree(H=8, s=0, per=16, leaf=(.2, .07), R=.42, **k):
    B, tips = branchy(H, s, **k); r = np.random.RandomState(s+9); p = np.array([t[0] for t in tips]); n = len(p)*per; pos = np.repeat(p, per, 0)+r.normal(0, 1, (n, 3))*np.array([1, 1, .6])*R*.55; M = rotm(r.normal(-.35, .55, n), r.normal(0, .5, n), r.rand(n)*6.28); c = (.7+.6*r.rand(n))[:, None]*np.array([1, 1, 1]); v, f, c = spread(leafcard(*leaf), pos, M, .7+.6*r.rand(n), c); return B.mesh(), mesh(v, f, c)
def fir(H=9, s=0, snow=0., tiers=30):
    r = np.random.RandomState(s); B = Buf(); T = np.linspace(0, 1, 12); v, f = tube(np.stack([.04*np.sin(T*5), 0*T, H*T], -1), .022*H*(1-T*.93), 9, .2, s); B.add(v, f); tw = []; dr = []
    for i in range(tiers):
        t = .1+.88*(i/tiers)**.92; L = H*.27*(1-t)**.82*(.85+.3*r.rand())+.12; m = int(7+5*(1-t))
        for j in range(m):
            a = j/m*6.28+i*1.3+r.rand()*.4; l = L*(.72+.45*r.rand()); u = np.linspace(0, 1, 8); q = np.array([math.cos(a), math.sin(a)]); z = H*t + l*(.12*u-.62*u*u+.24*u**3); pa = np.stack([q[0]*l*u, q[1]*l*u, z], -1); v, f = tube(pa, .012*l*(1-u*.8)+.004, 4); B.add(v, f)
            nn = max(4, int(l*13)); w = (np.arange(nn)+.5)/nn
            for d in (1, -1):
                k = np.stack([np.interp(w, u, pa[:, c]) for c in range(3)], -1); tw.append(k); an = a+d*(.95-.35*w); dr.append(np.stack([an, np.full(nn, -.3), l*(.36*(1-w*.72))*(.8+.4*r.rand(nn))], -1))
            tw.append(pa[-1:]); dr.append(np.array([[a, -.3, l*.2]]))
    p = np.concatenate(tw); d = np.concatenate(dr); n = len(p)
    # Zweig mit Nadeln
    V = []; F = []; q = 0
    for i in range(15):
        y = i/15
        for e in (1, -1): L = .17*(1-y*.5); V += [[-.012, y, 0], [.012, y, 0], [e*L, y+.12, .02+.03*(i % 3-1)]]; F.append([q, q+1, q+2]); q += 3
        V += [[-.012, y, 0], [.012, y, 0], [0, y+.13, .1]]; F.append([q, q+1, q+2]); q += 3
    M = rotm(d[:, 1], 0*d[:, 0], d[:, 0]-1.5708); g = (.65+.7*r.rand(n))[:, None]*np.ones(3); v, f, c = spread((np.array(V), np.array(F)), p, M, d[:, 2]*1.15, g); return B.mesh(), mesh(v, f, c)
# ---------- Verstreuen
_gn = None
def scatter(pts, rot, sc, protos, lay='mid', idx=None, name='s'):
    pts = np.asarray(pts, np.float32); n = len(pts)
    if not n: return
    me = bpy.data.meshes.new(name); me.vertices.add(n); me.vertices.foreach_set('co', pts.ravel()); r = np.random; rot = np.asarray(rot, np.float32)
    if rot.ndim == 1: rot = np.stack([r.normal(0, .08, n), r.normal(0, .08, n), rot], -1).astype(np.float32)
    a = me.attributes.new('rot', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', rot.ravel()); a = me.attributes.new('sc', 'FLOAT', 'POINT'); a.data.foreach_set('value', np.broadcast_to(np.asarray(sc, np.float32), (n,)).copy()); a = me.attributes.new('idx', 'INT', 'POINT'); a.data.foreach_set('value', (r.randint(0, 1000, n) if idx is None else np.asarray(idx)).astype(np.int32))
    c = bpy.data.collections.new('p'+name); [c.objects.link(p) for p in protos]; g = bpy.data.node_groups.new('g'+name, 'GeometryNodeTree'); g.interface.new_socket('G', in_out='INPUT', socket_type='NodeSocketGeometry'); g.interface.new_socket('G', in_out='OUTPUT', socket_type='NodeSocketGeometry'); N = g.nodes; L = g.links
    I = N.new('NodeGroupInput'); O = N.new('NodeGroupOutput'); P = N.new('GeometryNodeInstanceOnPoints'); C = N.new('GeometryNodeCollectionInfo'); C.inputs[0].default_value = c; C.inputs['Separate Children'].default_value = True; C.inputs['Reset Children'].default_value = True; P.inputs['Pick Instance'].default_value = True
    def at(nm, ty): q = N.new('GeometryNodeInputNamedAttribute'); q.data_type = ty; q.inputs[0].default_value = nm; return next(o for o in q.outputs if o.enabled)
    L.new(I.outputs[0], P.inputs['Points']); L.new(C.outputs[0], P.inputs['Instance']); L.new(at('idx', 'INT'), P.inputs['Instance Index']); L.new(at('rot', 'FLOAT_VECTOR'), P.inputs['Rotation']); L.new(at('sc', 'FLOAT'), P.inputs['Scale']); L.new(P.outputs[0], O.inputs[0])
    o = bpy.data.objects.new(name, me); o['lay'] = lay; coll(lay).objects.link(o); m = o.modifiers.new('g', 'NODES'); m.node_group = g; return o
def proto(me, m): return obj(me, m, None)
# ---------- Materialien. mask: (Wasser, Wind, Besonderes)
class M:
    def __init__(s, name, mask=(0,0,0), fog=1.):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear(); s.mask = mask; s.fog = fog; s.m['mask'] = mask
    def n(s, ty, **k):
        q = s.t.nodes.new('ShaderNode'+ty)
        for a, b in k.items():
            if a.startswith('_'): setattr(q, a[1:], b)
            else:
                key = a.replace('__', ' '); i = q.inputs[int(key[1:])] if key[0] == 'i' and key[1:].isdigit() else q.inputs[key]; s.set(i, b)
        return q
    def set(s, i, b):
        if isinstance(b, bpy.types.NodeSocket): s.t.links.new(b, i)
        elif isinstance(b, bpy.types.Node): s.t.links.new(b.outputs[0], i)
        elif i.type == 'RGBA' and not np.isscalar(b): i.default_value = (*b, 1) if len(b) == 3 else b
        else: i.default_value = b
    def math(s, op, a, b=0., c=None, clamp=False):
        q = s.t.nodes.new('ShaderNodeMath'); q.operation = op; q.use_clamp = clamp; s.set(q.inputs[0], a); s.set(q.inputs[1], b)
        if c is not None: s.set(q.inputs[2], c)
        return q.outputs[0]
    def pos(s): return s.n('NewGeometry').outputs['Position']
    def obj(s): return s.n('TexCoord').outputs['Object']
    def noise(s, sc, v=None, d=6, r=.55, dist=0., out=0): return s.n('TexNoise', Vector=v or s.obj(), Scale=sc, Detail=d, Roughness=r, Distortion=dist).outputs[out]
    def ramp(s, f, *st):
        q = s.n('ValToRGB', Fac=f); e = q.color_ramp.elements
        while len(e) < len(st): e.new(.5)
        for a, (p, c) in zip(e, st): a.position = p; a.color = (*c, 1) if not np.isscalar(c) else (c, c, c, 1)
        return q.outputs[0]
    def mix(s, f, a, b, mode='MIX'):
        q = s.t.nodes.new('ShaderNodeMix'); q.data_type = 'RGBA'; q.blend_type = mode; I = [i for i in q.inputs if i.enabled]; s.set(I[0], f); s.set(I[1], a); s.set(I[2], b); return next(o for o in q.outputs if o.enabled)
    def up(s): return s.n('SeparateXYZ', i0=s.n('NewGeometry').outputs['Normal']).outputs[2]
    def col(s): return s.n('VertexColor', _layer_name='Col').outputs[0]
    def rand(s): return s.n('ObjectInfo').outputs['Random']
    def bump(s, h, st=.5, d=.1, nrm=None): return s.n('Bump', Height=h, Strength=st, Distance=d, **({'Normal': nrm} if nrm else {})).outputs[0]
    def bsdf(s, **k): return s.n('BsdfPrincipled', **k).outputs[0]
    def done(s, sh):
        if s.fog:
            lp = s.n('LightPath'); geo = s.n('NewGeometry'); d = s.math('MULTIPLY', lp.outputs['Ray Length'], FOG['k']*s.fog)
            if FOG['hk']: z = s.n('SeparateXYZ', i0=geo.outputs['Position']).outputs[2]; e = s.math('EXPONENT', s.math('MULTIPLY', s.math('SUBTRACT', z, FOG['h']), -FOG['hk'])); d = s.math('MULTIPLY', d, s.math('MINIMUM', s.math('ADD', e, .35), 2.5))
            f = s.math('SUBTRACT', 1., s.math('EXPONENT', s.math('MULTIPLY', d, -1.))); f = s.math('MULTIPLY', f, lp.outputs['Is Camera Ray']); sd = Vector(FOG['d']).normalized(); dt = s.n('VectorMath', _operation='DOT_PRODUCT', i0=geo.outputs['Incoming'], i1=tuple(-sd)).outputs[1]; g = s.math('POWER', s.math('MAXIMUM', dt, 0.), FOG.get('pow', 5.)); em = s.n('Emission', Color=s.mix(g, FOG['col'], FOG['sun']), Strength=1.).outputs[0]; sh = s.n('MixShader', i0=f, i1=sh, i2=em).outputs[0]
        o = s.n('OutputMaterial', Surface=sh); s.m['out'] = o.name; return s.m
def rockmat(name, a, b, moss=None, mth=.45, sc=1., bump=.6, wet=0., snow=None, strat=0.):
    m = M(name); v = m.obj(); n1 = m.noise(1.6*sc, v, 9, .62); n2 = m.noise(9*sc, v, 8, .65); vo = m.n('TexVoronoi', Vector=v, Scale=3.2*sc, _feature='DISTANCE_TO_EDGE').outputs[0]; cr = m.ramp(vo, (0, .0), (.07, 1.))
    if strat: z = m.n('SeparateXYZ', i0=v).outputs[2]; w = m.noise(strat, m.n('CombineXYZ', i0=m.math('MULTIPLY', n1, .5), i2=z).outputs[0], 5); base = m.mix(m.ramp(w, (.35, 0.), (.65, 1.)), a, b)
    else: base = m.mix(m.ramp(n1, (.35, 0.), (.68, 1.)), a, b)
    base = m.mix(.55, base, m.ramp(n2, (.25, .25), (.7, 1.)), 'MULTIPLY'); pt = m.ramp(m.n('NewGeometry').outputs['Pointiness'], (.44, .25), (.52, 1.), (.58, 1.35)); base = m.mix(.8, base, pt, 'MULTIPLY'); h = m.math('ADD', m.math('MULTIPLY', n2, .5), m.math('MULTIPLY', n1, .6)); rough = .85-wet*.55
    if moss: f = m.ramp(m.math('ADD', m.up(), m.math('MULTIPLY', m.math('SUBTRACT', n2, .5), .9)), (mth, 0.), (mth+.16, 1.)); f2 = m.noise(40*sc, v, 4); base = m.mix(f, base, m.mix(f2, tuple(x*.45 for x in moss), tuple(min(1, x*1.5) for x in moss))); h = m.math('ADD', h, m.math('MULTIPLY', f, m.math('MULTIPLY', f2, .35)))
    if snow is not None: f = m.ramp(m.math('ADD', m.up(), m.math('MULTIPLY', m.math('SUBTRACT', n2, .5), .35)), (snow, 0.), (snow+.1, 1.)); base = m.mix(f, base, (.86, .9, .97))
    return m.done(m.bsdf(Base__Color=base, Roughness=rough, Normal=m.bump(h, bump, .25/sc)))
def leafmat(name, a, b, trans=.45, wind=1., hue=.0, rough=.5, em=None):
    m = M(name, (0, wind, 0)); c = m.mix(m.rand(), a, b); c = m.mix(1., c, m.col(), 'MULTIPLY'); d = m.bsdf(Base__Color=c, Roughness=rough); t = m.n('BsdfTranslucent', Color=m.mix(1., c, (1.5, 1.45, .7), 'MULTIPLY')).outputs[0]; sh = m.n('MixShader', i0=trans, i1=d, i2=t).outputs[0]
    if em: sh = m.n('AddShader', i0=sh, i1=m.n('Emission', Color=em, Strength=.3).outputs[0]).outputs[0]
    return m.done(sh)
def barkmat(name, a, b): 
    m = M(name); v = m.n('Mapping', Vector=m.obj(), Scale=(3, 3, .6)).outputs[0]; n = m.noise(4, v, 9, .65, .6); return m.done(m.bsdf(Base__Color=m.mix(m.ramp(n, (.35, 0.), (.65, 1.)), a, b), Roughness=.9, Normal=m.bump(n, .9, .08)))
def glow(name, col, st=5., mask=(0,0,1), fog=.6): m = M(name, mask, fog); return m.done(m.n('Emission', Color=col, Strength=st).outputs[0])
# ---------- Bühne
def camera(z=2.2, pitch=4., fov=62., y=0.):
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); S.collection.objects.link(o); o.location = (0, y, z); o.rotation_euler = (math.radians(90+pitch), 0, 0); c.sensor_fit = 'HORIZONTAL'; c.angle = math.radians(fov); c.clip_end = 5000; S.camera = o; return o
def sun(d, col, e, ang=1.5):
    l = bpy.data.lights.new('s', 'SUN'); l.energy = e; l.color = col; l.angle = math.radians(ang); o = bpy.data.objects.new('s', l); o.rotation_euler = Vector(d).to_track_quat('Z', 'Y').to_euler(); S.collection.objects.link(o); return o
def point(p, col, e, r=.3): l = bpy.data.lights.new('p', 'POINT'); l.energy = e; l.color = col; l.shadow_soft_size = r; o = bpy.data.objects.new('p', l); o.location = p; S.collection.objects.link(o); return o
def world(build): S.world.use_nodes = True; t = S.world.node_tree; t.nodes.clear(); w = M.__new__(M); w.t = t; w.fog = 0; c, st = build(w); bg = w.n('Background', Color=c, Strength=st); o = t.nodes.new('ShaderNodeOutputWorld'); t.links.new(bg.outputs[0], o.inputs[0])
def zenith(sd): # Himmelsrichtung für Weltshader
    return Vector(sd).normalized()
def protohide():
    c = bpy.data.collections.get('proto')
    if c: c.hide_render = True
def render(out, layers=('far', 'mid', 'near'), res=2400, spp=64, sky=True, skyw=1.0, masks=True, only=None):
    protohide(); S.render.resolution_x = S.render.resolution_y = res; S.cycles.samples = spp; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.render.image_settings.color_depth = '16'; O = [o for o in bpy.data.objects if o.get('lay')]
    def cam(l): 
        for o in O: o.visible_camera = o['lay'] == l
    for l in ((['sky'] if sky else [])+list(layers)):
        if only and l not in only: continue
        t = time.time(); cam(l); S.render.film_transparent = l != 'sky'; 
        S.render.filepath = f'{out}_{l}.png'; bpy.ops.render.render(write_still=True); print('RENDER', out, l, round(time.time()-t, 1), flush=True)
    if masks:
        for m in bpy.data.materials:
            if not m.get('mask'): continue
            T = m.node_tree; e = T.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*m['mask'], 1); 
            on = m.node_tree.nodes.get(m['out']) ; a = m.get('alpha'); s = e.outputs[0]
            if a: tr = T.nodes.new('ShaderNodeBsdfTransparent'); mx = T.nodes.new('ShaderNodeMixShader'); T.links.new(next(o for o in T.nodes[a].outputs if o.enabled), mx.inputs[0]); T.links.new(tr.outputs[0], mx.inputs[1]); T.links.new(s, mx.inputs[2]); s = mx.outputs[0]
            T.links.new(s, on.inputs[0])
        S.cycles.samples = 16; S.cycles.use_denoising = False; S.render.resolution_x = S.render.resolution_y = res//2; S.view_settings.view_transform = 'Raw'; S.view_settings.look = 'None'; S.cycles.max_bounces = 0; S.render.film_transparent = True
        for l in layers:
            if only and l not in only: continue
            cam(l); S.render.filepath = f'{out}_{l}_m.png'; bpy.ops.render.render(write_still=True)

def clouds(w, sky, SD, amt=.5, col=(9., 8.2, 7.4), dark=(3.2, 3.3, 3.9), sc=1.):
    # Wolken auf einer Kuppel, zur Sonne hin heller, mit eigenem Schatten
    v = w.n('TexCoord').outputs['Generated']; x = w.n('SeparateXYZ', i0=v); z = w.math('MAXIMUM', x.outputs[2], .0); den = w.math('ADD', z, .12); p = w.n('CombineXYZ', i0=w.math('DIVIDE', x.outputs[0], den), i1=w.math('DIVIDE', x.outputs[1], den), i2=1.7).outputs[0]
    f = lambda q, d=9: w.n('TexNoise', Vector=q, Scale=.62*sc, Detail=d, Roughness=.56, Distortion=.25).outputs[0]
    a = f(p); off = w.n('VectorMath', _operation='ADD', i0=p, i1=(SD[0]*.22, SD[1]*.22, .05)).outputs[0]; b = f(off, 5); m = w.ramp(a, (1-amt-.02, 0.), (1-amt+.10, .85), (1-amt+.2, 1.)); lit = w.ramp(w.math('ADD', w.math('SUBTRACT', a, b), .5), (.40, 0.), (.56, 1.)); thick = w.ramp(a, (1-amt+.02, 1.), (1-amt+.24, .25)); lit = w.math('MULTIPLY', w.math('ADD', w.math('MULTIPLY', lit, .7), .3), thick)
    c = w.mix(lit, dark, col); dt = w.n('VectorMath', _operation='DOT_PRODUCT', i0=v, i1=tuple(Vector(SD).normalized())).outputs[1]; g = w.math('POWER', w.math('MAXIMUM', dt, 0.), 5.); c = w.mix(g, c, w.mix(1., c, (1.7, 1.35, .95), 'MULTIPLY')); hz = w.ramp(z, (0., 0.), (.16, 1.)); return w.mix(w.math('MULTIPLY', m, hz), sky, c)

def verts(me): a = np.empty(len(me.vertices)*3, np.float32); me.vertices.foreach_get('co', a); return a.reshape(-1, 3)
def faces(me): a = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', a); return a.reshape(len(me.polygons), -1)
def cli(name, build):
    build(); a = sys.argv; g = lambda k, d: a[a.index(k)+1] if k in a else d
    render(OUT+name, res=int(g('--res', 560)), spp=int(g('--spp', 14)), masks='--masks' in a, only=g('--only', '').split(',') if '--only' in a else None)
def disc(x, y, z, s, n, r, k=.8): a = r.rand(n)*6.28; d = np.sqrt(r.rand(n))*k*s; return np.stack([x+np.cos(a)*d, y+np.sin(a)*d, z+.13*s*(1-(d/s)**3)], -1)
