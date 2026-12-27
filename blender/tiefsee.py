import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *; import lib
def build():
    reset(7); lib.S.cycles.diffuse_bounces = 2; lib.S.view_settings.exposure = .45; SD = (-.18, .32, .93); FOG.update(col=(.004, .055, .17), sun=(.06, .62, .85), k=.024, d=(0, .62, .78), h=0, hk=.0, pow=5.)
    camera(3., 7.); r = np.random.RandomState(5); sun(SD, (.55, .95, 1), 13., .6); sun((.6, -.7, .4), (.45, .6, 1.), 1.2, 30)
    def W(w): v = w.n('TexCoord').outputs['Generated']; dt = w.n('VectorMath', _operation='DOT_PRODUCT', i0=v, i1=(0, .62, .78)).outputs[1]; g = w.math('POWER', w.math('MAXIMUM', dt, 0.), 5.); return w.mix(g, (.004, .055, .17), (.06, .62, .85)), 1.
    world(W)
    # Lichtnetz der Wellen als Blende über der Szene
    c = M('netz', fog=0); p = c.n('Mapping', Vector=c.pos(), Scale=(.42, .42, .42)).outputs[0]; w1 = c.n('TexVoronoi', _feature='DISTANCE_TO_EDGE', Vector=c.n('VectorMath', _operation='ADD', i0=p, i1=c.noise(.8, p, 3, .5, 0, 1)).outputs[0], Scale=1.1).outputs[0]; k = c.ramp(w1, (0., 1.6), (.05, 1.), (.16, .22)); cm = c.done(c.n('BsdfTransparent', Color=k).outputs[0]); o = obj(mesh([[-90, -30, 40], [90, -30, 40], [90, 130, 40], [-90, 130, 40]], [[0, 1, 2, 3]]), cm, 'licht'); o['lay'] = 'licht'
    h = lambda x, y: -.9+fbm(P3(x*.09, y*.09), 4, 3)*1.5+np.maximum(0, np.abs(x)-5-y*.05)**1.2*.16+.055*np.sin((y+fbm(P3(x*.3, y*.3), 3, 5)*2.4)*5.2)*smooth(8, 3, np.abs(x))
    m = M('sand'); n = m.noise(30, m.pos(), 5); n2 = m.noise(.5, m.pos(), 6); sm = m.done(m.bsdf(Base__Color=m.mix(m.ramp(n2, (.4, 0.), (.65, 1.)), m.mix(n, (.105, .10, .085), (.19, .175, .135)), (.12, .17, .14)), Roughness=.9, Normal=m.bump(n, .3, .03))); obj(terrain(h, -60, 60, .5, 90, 460, 620, 1.7), sm)
    rk = rockmat('riff', (.05, .075, .08), (.17, .19, .17), (.16, .10, .11), .35, 1.4, 1.)
    def coralmat(nm, a, b, em=.0, sss=.3, sc=14, mask=(0, 0, 0)): m = M(nm, mask); n = m.n('TexVoronoi', Vector=m.obj(), Scale=sc*3).outputs[0]; rr = m.rand(); c = m.mix(rr, a, b); c2 = m.mix(m.ramp(m.up(), (.0, 0.), (.9, 1.)), c, m.mix(.45, c, (1, .95, .85))); return m.done(m.bsdf(Base__Color=c2, Roughness=.55, Normal=m.bump(n, .6, .03), Subsurface__Weight=sss, Subsurface__Radius=(.08, .04, .03), Emission__Color=c, Emission__Strength=em))
    P = [((.85, .16, .10), (.95, .35, .06)), ((.9, .12, .35), (.55, .14, .75)), ((.95, .62, .10), (.85, .85, .30)), ((.08, .55, .55), (.12, .35, .85))]
    cms = [coralmat('k%d' % i, a, b, .10) for i, (a, b) in enumerate(P)]
    def ast(s, flat=False): # Geweihkoralle, Fächer
        B, t = branchy(.9, s, r0=.075, spreadA=.62, lev=4, up=1.6, first=.12, kids=(8, 5, 3)); v = np.concatenate(B.v); f = B.f; 
        if flat: v = v*np.array([1.5, .12, 1.35]); 
        return mesh(v, np.concatenate(f))
    def hirn(s): v, f = ico(6); q = v*2.2+fbm(v*1.8, 3, s)[:, None]*.9; g = np.abs(noise(q*2.3, s))**.6; return mesh(v*(1+.10*g+.12*fbm(v*1.3, 3, s+2))[:, None]*np.array([1, 1, .72]), f)
    def schwamm(s):
        q = np.random.RandomState(s); B = Buf()
        for i in range(8): a = q.rand()*6.28; d = .1+.33*q.rand(); H = .5+.9*q.rand(); t = np.linspace(0, 1, 22); u = np.concatenate([t, t[::-1]]); R = np.concatenate([.085+.05*t, .06+.045*t[::-1]]); pa = np.stack([np.cos(a)*(d+.25*u*u), np.sin(a)*(d+.25*u*u), H*u-.05], -1); pa += np.random.normal(0, 1e-5, pa.shape); v, f = tube(pa, R, 20); v += .012*noise(v*16, s)[:, None]; B.add(v, f)
        return B.mesh()
    def teller(s): nx, nz = 80, 26; a = np.linspace(0, 2*np.pi, nx); q = np.linspace(0, 1, nz); A, Q = np.meshgrid(a, q); R = Q*(1+.22*fbm(P3(np.cos(A)*1.6, np.sin(A)*1.6, s*3.), 4, s)); Z = .75-.55*np.exp(-Q*9)*1.35+.16*Q+.03*np.sin(A*37)*Q**2; return mesh(np.stack([R*np.cos(A), R*np.sin(A), Z], -1).reshape(-1, 3), gridf(nx, nz))
    protos = [[proto(ast(s), cms[i]) for i, s in ((0, 1), (1, 2), (2, 3))], [proto(ast(s, 1), cms[i]) for i, s in ((1, 5), (0, 6), (3, 4))], [proto(hirn(i), cms[j]) for i, j in ((1, 2), (2, 1), (3, 3))], [proto(schwamm(i), cms[j]) for i, j in ((1, 2), (2, 1), (3, 0))], [proto(teller(i), cms[j]) for i, j in ((1, 0), (2, 3), (4, 2))]]
    S_ = [1.35, 1.5, .62, 1.05, 1.15]
    def riff(x, y, z, sc=1., lay='mid', T=None):
        n = len(x); ty = r.randint(0, 5, n) if T is None else T
        for i in range(5): k = ty == i; scatter(np.stack([x, y, z], -1)[k], r.rand(k.sum())*6.28, S_[i]*sc*(.55+.8*r.rand(k.sum())), protos[i], lay)
    n = 330; y = r.rand(n)**1.25*42+4; x = np.where(r.rand(n) < .5, -1, 1)*(2.6+y*.10+r.gamma(1.3, 2.4, n)); riff(x, y, h(x, y)-.05, 1.)
    rocks = [proto(rock(i, 6, .45, 1.2, .03), rk) for i in range(4)]; n = 70; y = r.rand(n)*50+6; x = np.where(r.rand(n) < .5, -1, 1)*(4+y*.1+r.rand(n)*11); scatter(np.stack([x, y, h(x, y)], -1), r.rand(n)*6.28, .5+1.1*r.rand(n), rocks)
    # Riffsäulen und schwebende Riffe
    for (x, y, s, H) in [(-10.5, 24, 2.7, 13), (11, 30, 3.1, 17), (-17, 44, 4, 24), (18, 52, 4.6, 26)]:
        v, f = ico(7); a = np.arctan2(v[:, 1], v[:, 0]); z = v[:, 2]; R = (1+.55*(ridge(np.stack([v[:, 0]*1.5, v[:, 1]*1.5, z*H/s*.55], -1)+x, 6, 3)-.9))*(1-np.abs(z)**9)**.3*(1.15-.35*z*z+.3*np.maximum(0, -z)); q = np.stack([np.cos(a)*R*s, np.sin(a)*R*s, z*H*.5+H*.5-2], -1); obj(mesh(q, f), rk, 'mid', (x, y, 0)); n = 90; i = r.randint(0, len(q), n*3); i = i[v[i, 1] < .2][:n]; p = q[i]*.97+[x, y, 0]; riff(p[:, 0], p[:, 1], p[:, 2], .8)
    for (x, y, z, s, i, lay) in [(4.9, 25, 10.4, 2.5, 1, 'mid'), (-5.6, 34, 14.2, 3.2, 2, 'mid'), (10, 52, 23, 4.6, 3, 'far')]:
        obj(island(i+5, 7, 1.35), rk, lay, (x, y, z), (0, 0, i*2.), s); p = disc(x, y, z, s, 60, r, .88); riff(*p.T, .75*(1 if s < 4 else 1.5), lay)
    # Leuchtpflanzen
    for i, c in enumerate([(.05, 1, .75), (1, .12, .75), (.35, .25, 1), (1, .6, .08)]):
        g = glow('l%d' % i, c, 3.); st = leafmat('st%d' % i, (.03, .12, .12), (.05, .16, .12), .3)
        for j in range(4):
            y = 7+r.rand()*26; x = (1 if (i+j) % 2 else -1)*(3.1+y*.11+r.rand()*3); z = float(h(np.array(x), np.array(y))); H = 1.8+2.6*r.rand(); lx = r.normal(0, .6); t = np.linspace(0, 1, 16); pa = np.stack([x+lx*t*t+.12*np.sin(t*6), y+0*t, z-.1+H*t], -1); v, f = tube(pa, .05*(1.2-t*.8), 8); obj(mesh(v, f, np.ones((len(v), 3))), st); B = Buf()
            for q in range(9): a = q*.7; e = pa[-1]; L = .5+.3*r.rand(); u = np.linspace(0, 1, 8); pb = np.stack([e[0]+np.cos(a)*L*u, e[1]+np.sin(a)*L*u, e[2]+L*(.9*u-1.0*u*u)], -1); v, f = tube(pb, .014, 5); B.add(v, f); vv, ff = ico(2); B.add(vv*.055+pb[-1], np.c_[ff, ff[:, 0]][:, :3].repeat(1, 0)[:, [0, 1, 2, 2]])
            obj(B.mesh(), g); point(pa[-1], c, 26, .25)
    # Seetang
    km = leafmat('tang', (.10, .13, .02), (.18, .20, .04), .55, 1.); T = []
    for s in range(4):
        q = np.random.RandomState(s); B = Buf(); 
        for a in range(3): L = 5+4*q.rand(); t = np.linspace(0, 1, 40); pa = np.stack([.5*np.sin(t*4+a+s)*t+.2*a, .5*np.cos(t*3+a)*t, L*t], -1); v, f = tube(pa, .02, 5); B.add(v, f); m_ = int(L*7); u = q.rand(m_); p = np.stack([np.interp(u, t, pa[:, c]) for c in range(3)], -1); v, f, c = spread(leafcard(.62, .06, 5, .5), p, rotm(q.normal(.35, .3, m_), q.normal(0, .3, m_), q.rand(m_)*6.28), .6+.7*q.rand(m_), np.repeat((.6+.7*q.rand(m_))[:, None], 3, 1)); B.add(v, f, c)
        T.append(proto(B.mesh(), km))
    n = 110; y = 9+r.rand(n)*45; x = np.where(r.rand(n) < .5, -1, 1)*(6.2+y*.13+r.rand(n)*8); scatter(np.stack([x, y, h(x, y)-.1], -1), r.rand(n)*6.28, .7+.8*r.rand(n), T)
    # Walgerippe als Tor
    bn = M('knochen'); nn = bn.noise(5, None, 7); bm = bn.done(bn.bsdf(Base__Color=bn.mix(bn.ramp(nn, (.4, 0.), (.7, 1.)), (.75, .72, .60), (.34, .38, .30)), Roughness=.7, Normal=bn.bump(nn, .4, .05)))
    B = Buf(); 
    for i in range(9):
        y = 30+i*2.3; w = 4.4*math.sin(.7+i*.23); H = 6.6*math.sin(.8+i*.2)
        for s in (1, -1): pa = bez([[0, y, H], [s*w*.75, y+.2, H*.93], [s*w*1.05, y+.5, H*.45], [s*w*.8, y+1.1, -1.4]], 26); v, f = tube(pa, .19*(1-.55*np.linspace(0, 1, 26)**2), 10, .15, i); B.add(v, f)
        v, f = ico(4); g = (1-f.astype(float)*0); B.add(v*np.array([.42, .75, .4])*(1+.25*fbm(v*2, 3, i))[:, None]+[0, y+.2, H+.05], f[:, [0, 1, 2, 2]])
    obj(B.mesh(), bm)
    # Ferne
    H2 = lambda x, y: -6+ridge(P3(x*.017, y*.017), 6, 4)*24*smooth(6, 60, np.abs(x)); obj(terrain(H2, -160, 160, 60, 150, 320, 160), rk, 'far')
    # Vordergrund
    x = np.array([-2.0, 2.15, -1.55, 1.6, -2.9, 3.0]); y = np.array([3.4, 3.5, 2.7, 2.7, 4.6, 4.6]); riff(x, y, np.array([1.35, 1.25, 1.15, 1.1, 1.5, 1.45])-.35, .62, 'near', np.array([0, 1, 4, 0, 1, 3]))
    scatter([[-3.4, 5.2, -.6], [3.7, 5.4, -.7]], [0, 2], [.75, .8], T, 'near')
cli('tiefsee', build)
