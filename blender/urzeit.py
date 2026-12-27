import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *; import lib
def build():
    reset(4); SD = (-.62, .55, .42); S_ = lib.S; S_.view_settings.exposure = 1.0; FOG.update(col=(.42, .50, .56), sun=(1.35, .95, .55), k=.0030, d=SD, h=-1., hk=.07, pow=3.)
    camera(2.6, 6.); sun(SD, (1, .80, .56), 6.5, 1.0); r = np.random.RandomState(3)
    def W(w):
        t = w.n('TexSky', _sky_type='MULTIPLE_SCATTERING', _sun_disc=False, _sun_elevation=math.radians(24), _sun_rotation=math.radians(-48)); return clouds(w, t.outputs[0], SD), .16
    world(W)
    riv = lambda y: np.sin(y*.09)*2.2*smooth(2, 20, y)
    def h(x, y): d = np.abs(x-riv(y)); w = 2.2+y*.035; return -1.2 + np.minimum(2.2, np.maximum(0, d-w)*.55) + fbm(P3(x*.13, y*.13), 5, 2)*1.5*smooth(w, w+5, d) + np.maximum(0, d-14)*.16 + .05*fbm(P3(x*1.7, y*1.7), 3, 5)
    rk = rockmat('fels', (.19, .125, .085), (.42, .30, .20), (.10, .15, .03), .5, 1.); isl = rockmat('insel', (.17, .105, .075), (.46, .31, .20), (.11, .17, .03), .52, 2.2, strat=6.)
    m = M('boden'); n = m.noise(.9, m.pos(), 8); n2 = m.noise(14, m.pos(), 6); z = m.n('SeparateXYZ', i0=m.pos()).outputs[2]; c = m.mix(m.ramp(n, (.4, 0.), (.6, 1.)), (.10, .15, .02), (.2, .22, .04)); c = m.mix(m.ramp(m.math('ADD', z, m.math('MULTIPLY', n, .8)), (0., 1.), (.12, 0.)), c, (.16, .10, .06)); c = m.mix(.6, c, m.ramp(n2, (.2, .3), (.7, 1.2)), 'MULTIPLY'); gm = m.done(m.bsdf(Base__Color=c, Roughness=.9, Normal=m.bump(n2, .7, .08)))
    obj(terrain(h, -45, 45, .5, 75, 500, 700, 1.7), gm)
    m = M('wasser', (1, 0, 0)); v = m.n('Mapping', Vector=m.pos(), Scale=(1, .45, 1)).outputs[0]; b = m.bump(m.math('ADD', m.noise(2.2, v, 5), m.math('MULTIPLY', m.noise(9, v, 4), .3)), .22, .12); wm = m.done(m.bsdf(Base__Color=(.012, .055, .05), Roughness=.04, IOR=1.33, Normal=b)); obj(mesh([[-9, 0, -.82], [9, 0, -.82], [9, 90, -.82], [-9, 90, -.82]], [[0, 1, 2, 3]]), wm)
    # Pflanzen
    fm = leafmat('farn', (.09, .17, .03), (.16, .22, .035), .5); gmx = leafmat('gras', (.12, .19, .03), (.25, .25, .06), .5); lm = leafmat('laub', (.07, .13, .025), (.12, .17, .03), .4); bk = barkmat('rinde', (.07, .045, .03), (.24, .16, .11))
    def cyc(H, s, n=24, L=1.5, d=1.7): # Baumfarn
        q = np.random.RandomState(s); t = np.linspace(0, 1, 14); lx, ly = q.normal(0, .12*H, 2); pa = np.stack([lx*t**2, ly*t**2, H*t-.3], -1); v, f = tube(pa, (.16+.05*np.sin(t*60))*(1.25-.5*t)*max(.5, H/5), 12, .35, s); B = Buf().add(v, f); tr = B.mesh(); F = fern(L, 30, 12, d, .26, s); fv = np.empty(len(F.vertices)*3, np.float32); F.vertices.foreach_get('co', fv); fv = fv.reshape(-1, 3); ff = np.empty(len(F.loops), np.int32); F.loops.foreach_get('vertex_index', ff); fc = np.empty(len(F.vertices)*4, np.float32); F.color_attributes[0].data.foreach_get('color', fc); a = np.arange(n)*2.4; R = rotm(q.normal(.25, .3, n)+.15, q.normal(0, .15, n), a); v, f, c = spread((fv, ff.reshape(-1, 4)), np.repeat(pa[-1:], n, 0), R, .8+.4*q.rand(n), np.repeat((.75+.5*q.rand(n))[:, None], 3, 1)); c = c*np.tile(fc.reshape(-1, 4)[:, :3], (n, 1)); return tr, mesh(v, f, c)
    pal = [cyc(H, i, 26, L) for i, (H, L) in enumerate([(4.5, 1.9), (6.5, 2.2), (3, 1.6), (8, 2.4)])]
    def plant(lst, pts, rot, sc, idx, lay='mid'):
        T = [proto(a, bk) for a, _ in lst]; F = [proto(b, fm if lst is pal else lm) for _, b in lst]; [scatter(pts, rot, sc, X, lay, idx) for X in (T, F)]
    ferns = [proto(cyc(.35, 20+i, 13, L, 1.5)[1], fm) for i, L in enumerate((.9, 1.15, .75))]; tufts = [proto(grass(40, .5, .25, i), gmx) for i in range(4)]
    y = r.rand(26)**.8*50+9; s = np.where(r.rand(26) < .5, -1, 1); x = riv(y)+s*(5.4+y*.09+r.rand(26)*(5+y*.3)); plant(pal, np.stack([x, y, h(x, y)-.1], -1), r.rand(26)*6.28, .8+.5*r.rand(26), r.randint(0, 4, 26))
    big = [tree(15, 5, 26, (.34, .13), 1.0, r0=.62, spreadA=1.0, first=.52, kids=(9, 6, 5), umbrella=.55), tree(12, 8, 26, (.34, .13), .95, r0=.5, spreadA=.95, first=.5, kids=(8, 6, 5), umbrella=.5)]
    P = np.array([[-17, 28], [16.5, 27], [22, 44], [-26, 48], [-21, 64], [31, 38], [-34, 36], [21, 66]]); x, y = P.T; plant(big, np.stack([x, y, h(x, y)-.2], -1), r.rand(8)*6.28, .85+.35*r.rand(8), r.randint(0, 2, 8))
    n = 2600; y = r.rand(n)**1.5*52+3; x = riv(y)+(r.rand(n)-.5)*(20+y*1.1); z = h(x, y); k = (z > -.6); scatter(np.stack([x, y, z-.05], -1)[k], r.rand(k.sum())*6.28, .55+.75*r.rand(k.sum()), ferns)
    n = 90000; y = r.rand(n)**1.7*48+2; x = riv(y)+(r.rand(n)-.5)*(12+y*1.2); z = h(x, y); k = (z > -.72) & (fbm(P3(x*.35, y*.35), 3, 8) > -.25); scatter(np.stack([x, y, z-.03], -1)[k], r.rand(k.sum())*6.28, .5+.9*r.rand(k.sum()), tufts)
    rocks = [proto(rock(i, 6), rk) for i in range(5)]; n = 130; y = r.rand(n)**1.3*50+4; x = riv(y)+np.where(r.rand(n) < .5, -1, 1)*(1.9+y*.035+r.gamma(1.2, 1.6, n)); scatter(np.stack([x, y, np.maximum(h(x, y), -.95)], -1), r.rand((n))*6.28, .16+.55*r.rand(n)**2.2, rocks)
    # Felsbogen
    t = np.linspace(0, 1, 60); a = np.pi*(1-t); pa = np.stack([1+9.5*np.cos(a), 52+2*np.sin(t*5), -2.5+11*np.sin(a)**.8], -1); v, f = tube(pa, 1.55+.5*np.sin(t*9)+.9*np.abs(np.cos(a))**3, 90, 0); v = v+(v-np.repeat(pa, 90, 0))*(.55*(ridge(v*.45, 6, 3)-.95))[:, None]; obj(mesh(v, f), rockmat('bogen', (.17, .105, .075), (.45, .31, .20), (.10, .16, .03), .42, .55, strat=1.6))
    # Schwebende Inseln mit Wasserfall
    fm2 = M('fall', (0, 0, 1)); uv = fm2.n('Mapping', Vector=fm2.pos(), Scale=(6, 6, .22)).outputs[0]; nn = fm2.noise(1.5, uv, 6, .6); al = fm2.math('MULTIPLY', fm2.ramp(nn, (.36, 0.), (.6, 1.)), fm2.col()); mr = fm2.t.nodes[-1]; sh = fm2.n('MixShader', i0=al, i1=fm2.n('BsdfTransparent').outputs[0], i2=fm2.n('MixShader', i0=.5, i1=fm2.n('BsdfTranslucent', Color=(1, 1, 1)).outputs[0], i2=fm2.n('BsdfDiffuse', Color=(1, 1, 1)).outputs[0]).outputs[0]).outputs[0]; fall = fm2.done(sh); an = [q.name for q in fm2.t.nodes if q.type == 'MATH' and q.operation == 'MULTIPLY'][0]; fall['alpha'] = an
    def wfall(x, y, z, w, H, lay):
        nx, nz = 16, 40; u = np.linspace(-1, 1, nx); q = np.linspace(0, 1, nz); U, Q = np.meshgrid(u, q); X = x+U*w*(1-.25*Q)+.1*w*np.sin(Q*5); Y = y-.9*w*np.sqrt(Q)*1.2+.12*w*np.cos(U*7); Z = z-H*Q; c = (1-np.abs(U)**4)*smooth(1, .55, Q)*smooth(0, .02, Q+.01); obj(mesh(np.stack([X, Y, Z], -1).reshape(-1, 3), gridf(nx, nz), np.repeat(c.reshape(-1, 1), 3, 1)), fall, lay)
    IS = [island(i+2, 7, 1.7) for i in range(3)]
    for (x, y, z, s, i, lay) in [(4.6, 27, 11.2, 2.7, 0, 'mid'), (-6.2, 40, 18.5, 4.2, 1, 'mid'), (15, 78, 33, 6.5, 2, 'far'), (-30, 85, 30, 8, 0, 'far'), (1, 120, 60, 8, 1, 'far')]:
        obj(IS[i], isl, lay, (x, y, z), (0, 0, i*2.1), s); n = int(10+s*5); a = r.rand(n)*6.28; d = np.sqrt(r.rand(n))*.72*s; top = np.stack([x+np.cos(a)*d, y+np.sin(a)*d, np.full(n, z+.12*s)], -1); scatter(top, r.rand(n)*6.28, .7+.7*r.rand(n), ferns, lay); n = 500; a = r.rand(n)*6.28; d = np.sqrt(r.rand(n))*.9*s; scatter(np.stack([x+np.cos(a)*d, y+np.sin(a)*d, z+.13*s*(1-(d/s)**3)], -1), r.rand(n)*6.28, .8+.8*r.rand(n), tufts, lay)
        q = 1 if s < 5 else 2; pt = np.array([[x-.2*s, y, z+.1*s]]); plant(big, pt, [i*1.], [.09*s+.12], [i], lay); plant(pal, np.array([[x+.35*s, y-.3*s, z+.1*s], [x+.1*s, y-.5*s, z+.1*s], [x-.5*s, y-.4*s, z+.05*s]]), [0, 1, 2], [.13*s, .1*s, .09*s], [0, 1, 2], lay)
        wfall(x+.12*s, y-.93*s, z+.06*s, .26*s, s*2.6, lay)
    # Lianen
    vm = leafmat('liane', (.10, .15, .03), (.16, .19, .04), .3); B = Buf()
    for i in range(60): a = r.rand()*6.28; x, y, z, s = [(4.6, 27, 11.2, 2.7), (-6.2, 40, 18.5, 4.2)][i % 2]; q = np.array([x+np.cos(a)*s*.93, y+np.sin(a)*s*.93, z-.02*s]); L = s*(.3+r.rand()*.9); t = np.linspace(0, 1, 12); pa = q+np.stack([.06*np.sin(t*7+i), .06*np.cos(t*6), -L*t], -1); v, f = tube(pa, .018+.0*t, 5); B.add(v, f); nn = int(L*16); p = q+np.stack([r.normal(0, .06, nn), r.normal(0, .06, nn), -L*r.rand(nn)], -1); v, f, c = spread(leafcard(.16, .06, 2), p, rotm(r.normal(-1, .5, nn), r.normal(0, .5, nn), r.rand(nn)*6.28), .6+.8*r.rand(nn), np.repeat((.6+.7*r.rand(nn))[:, None], 3, 1)); B.add(v, f, c)
    obj(B.mesh(), vm)
    # Leuchtpilze und Blüten am Ufer
    for j, c in enumerate([(1, .12, .28), (.05, .8, .7), (1, .45, .05), (.45, .15, 1)]):
        B = Buf()
        for q in range(5):
            a = r.rand()*6.28; d = .28*q**.6; H = .3+.45*r.rand(); t = np.linspace(0, 1, 7); pa = np.stack([math.cos(a)*d+.06*t*t, math.sin(a)*d+0*t, H*t], -1); v, f = tube(pa, .022*(1.4-t*.6), 8); B.add(v, f, (.8, .75, .65)); u = np.linspace(0, 1, 9); v, f = tube(np.stack([pa[-1, 0]+0*u, pa[-1, 1]+0*u, H-.05+.13*u**.6], -1), .17*np.sqrt(np.maximum(1-u**2, .0004))+.002, 20); B.add(v, f, c)
        pm = M('pilz%d' % j, (0, 0, .55)); cc = pm.col(); mm = pm.done(pm.bsdf(Base__Color=cc, Roughness=.35, Subsurface__Weight=.4, Subsurface__Radius=(.1, .05, .03), Emission__Color=c, Emission__Strength=.75)); n = 26; y = r.rand(n)**1.2*26+5; x = riv(y)+np.where(r.rand(n) < .5, -1, 1)*(2.9+y*.04+r.rand(n)*2.6); scatter(np.stack([x, y, h(x, y)-.02], -1), r.rand(n)*6.28, .7+.9*r.rand(n), [proto(B.mesh(), mm)])
    bl = Buf(); 
    for q in range(7): v, f = leafcard(.09, .035, 2, .1); R = rotm(np.array([.5]), np.array([0.]), np.array([q*.9]))[0]; bl.add(v@R.T+[0, 0, .5], f, (1, 1, 1))
    v, f = tube([[0, 0, 0], [.01, 0, .25], [0, 0, .5]], .006, 4); bl.add(v, f, (.2, .4, .08)); fl = [proto(bl.mesh(), leafmat('bl%d' % i, c, c, .4)) for i, c in enumerate([(.9, .12, .2), (.95, .55, .08), (.55, .2, .85), (.95, .85, .8)])]; n = 1500; y = r.rand(n)**1.3*30+3; x = riv(y)+(r.rand(n)-.5)*(14+y); z = h(x, y); k = (z > -.6) & (fbm(P3(x*.3, y*.3), 2, 21) > .1); fr_ = [scatter(np.stack([x, y, z-.05], -1)[k][i::4], r.rand(len(x[k][i::4]))*6.28, .7+.7*r.rand(len(x[k][i::4])), [fl[i]]) for i in range(4)]
    # Berge und Vulkan
    fr = rockmat('berg', (.10, .095, .06), (.24, .19, .13), (.07, .10, .03), .62, .05, .9)
    def H(x, y): return -14+ridge(P3(x*.012, y*.012), 7, 6)*34*smooth(95, 190, y)*(.5+.5*smooth(5, 90, np.abs(x+8)))
    obj(terrain(H, -240, 240, 80, 330, 520, 300), fr, 'far')
    def V(x, y): d = np.hypot(x-26, y-330); a = np.arctan2(y-330, x-26); g = ridge(np.stack([np.cos(a)*2.4, np.sin(a)*2.4, d*.004], -1), 5, 2); return -20+165*np.exp(-d/88)*(1-.0*d)*(.86+.16*g)-np.maximum(0, 14-d)*2.4
    obj(terrain(V, -190, 240, 200, 420, 420, 260), rockmat('vulkan', (.09, .06, .05), (.22, .14, .10), None, .5, .03, .9), 'far')
    # Vordergrund
    P = np.array([[-1.75, 2.9, 1.25], [1.9, 3.0, 1.1], [-2.9, 4, 1.5], [3.1, 4.2, 1.4], [-1.25, 2.3, .55], [1.35, 2.2, .5]]); scatter(P-np.array([0, 0, .55]), r.rand(6)*6.28, [1.15, 1.05, 1.4, 1.35, .7, .65], ferns, 'near')
    n = 500; x = np.where(r.rand(n) < .5, -1, 1)*(.8+r.rand(n)*2.6); y = 2+r.rand(n)*1.8; scatter(np.stack([x, y, 1.0-.42*y+.32*np.abs(x)-.45], -1), r.rand(n)*6.28, .7+.7*r.rand(n), tufts, 'near')
cli('urzeit', build)
