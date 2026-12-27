import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *; import lib
def build():
    reset(13); lib.S.view_settings.exposure = 1.1; SD = (-.30, .80, .52); FOG.update(col=(.030, .030, .085), sun=(.12, .05, .12), k=.0060, d=(0, 1, .06), h=0, hk=.03, pow=5.)
    lib.S.cycles.sample_clamp_indirect = 2; camera(2.6, 6.); r = np.random.RandomState(21); sun((-.45, -.25, .8), (.38, .52, 1.), .42, 4); sun(SD, (.45, .55, 1.), .7, 3)
    def W(w):
        v = w.n('TexCoord').outputs['Generated']; z = w.n('SeparateXYZ', i0=v).outputs[2]; c = w.ramp(z, (0., (.20, .055, .11)), (.14, (.055, .030, .10)), (.45, (.010, .014, .05)), (1., (.003, .005, .02))); vo = w.n('TexVoronoi', Vector=v, Scale=190.); hue = w.n('SeparateColor', i0=vo.outputs['Color']).outputs; c = w.mix(1., c, w.mix(w.math('MULTIPLY', w.ramp(vo.outputs['Distance'], (0., 1.), (.08, 0.)), w.math('GREATER_THAN', hue[0], .7)), (0, 0, 0), (2.4, 2.6, 3.2)), 'ADD'); q = w.n('Mapping', Vector=v, Scale=(1, 1, 3.4)).outputs[0]; n = w.noise(2.6, q, 9, .58, .4); return w.mix(w.ramp(n, (.50, 0.), (.72, .85)), c, w.mix(w.ramp(n, (.55, 0.), (.75, 1.)), (.035, .022, .06), (.11, .065, .12))), 1.
    world(W)
    m = M('mond', fog=0); n = m.noise(1.6, None, 10, .6, .3); obj(mesh(*ico(5)), m.done(m.n('Emission', Color=m.mix(m.ramp(n, (.4, 0.), (.62, 1.)), (.42, .42, .48), (1, .93, .80)), Strength=1.5).outputs[0]), 'far', (5, 260, 122), sc=15)
    cu = np.array([[a, b, c] for a in (-.5, .5) for b in (-.5, .5) for c in (0, 1)], float); cf = np.array([[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]); bx = lambda B, s, p, c=(1, 1, 1): B.add(cu*np.array(s)+np.array(p), cf, c)
    wl = M('wand'); v = wl.pos(); n = wl.noise(1.1, v, 9, .65); n2 = wl.noise(12, v, 6); wm = wl.done(wl.bsdf(Base__Color=wl.mix(.8, wl.col(), wl.ramp(n, (.3, .35), (.65, 1.1)), 'MULTIPLY'), Roughness=.85, Normal=wl.bump(wl.math('ADD', n2, n), .35, .04)))
    tr = M('zier'); tm = tr.done(tr.bsdf(Base__Color=tr.mix(.5, tr.col(), tr.ramp(tr.noise(6, tr.pos()), (.3, .5), (.7, 1.)), 'MULTIPLY'), Roughness=.7))
    rf = M('ziegel'); p = rf.n('SeparateXYZ', i0=rf.pos()).outputs; a = rf.math('PINGPONG', p[1], .11); b = rf.math('FRACT', rf.math('MULTIPLY', p[2], 4.2)); hh = rf.math('ADD', rf.math('MULTIPLY', a, 6.), b); rm = rf.done(rf.bsdf(Base__Color=rf.mix(.85, rf.mix(rf.noise(1.4, rf.pos(), 7), (.10, .035, .03), (.24, .085, .055)), rf.ramp(hh, (.1, .35), (.9, 1.1)), 'MULTIPLY'), Roughness=.6, Normal=rf.bump(hh, .7, .06)))
    li = M('licht', (0, 0, 1)); q = li.noise(1.7, li.pos(), 3); lm = li.done(li.n('Emission', Color=li.mix(1., li.col(), li.ramp(q, (.35, .35), (.65, 1.15)), 'MULTIPLY'), Strength=2.4).outputs[0]); dk = M('glas'); dm = dk.done(dk.bsdf(Base__Color=(.01, .014, .03), Roughness=.08))
    WA, TR, RF, LI, DK = Buf(), Buf(), Buf(), Buf(), Buf(); warm = [(1, .56, .18), (1, .66, .30), (1, .44, .12), (1, .72, .42), (.45, .75, 1)]
    cols = [(.42, .16, .12), (.46, .33, .16), (.17, .26, .33), (.48, .42, .33), (.38, .20, .24), (.22, .30, .22), (.50, .30, .17), (.30, .22, .36)]; quay = 6.6; ys = 3.2; TOP = []
    for s in (-1, 1):
        y = ys+(0 if s < 0 else 1.6); k = 0
        while y < 92:
            w = 3.6+1.6*r.rand(); H = 6.4+4.6*r.rand(); c = np.array(cols[(k*3+(s > 0)*2) % 8]); X = s*(quay+3.0); D = 6; yc = y+w/2; bx(WA, [D, w-.03, H], [s*(quay+3.0), yc, -.2], c); gb = 1.6+1.5*r.rand(); fx = s*quay; e = -s
            if k % 3 == 0: # Treppengiebel
                for t in range(5): ww = w*(1-t/5); bx(WA, [.35, ww, gb/5+.02], [fx+s*.17, yc, H-.2+t*gb/5], c*1.05); bx(TR, [.5, ww+.1, .07], [fx+s*.15, yc, H-.2+(t+1)*gb/5], (.6, .55, .48))
            else: WA.add([[fx, yc-w/2, H-.2], [fx, yc+w/2, H-.2], [fx, yc, H-.2+gb]], [[0, 1, 2, 2]], c*1.05)
            for t in (-1, 1): a_ = np.array([[fx+e*.28, yc+t*(w/2+.16), H-.32], [fx+s*D, yc+t*(w/2+.16), H-.32], [fx+s*D, yc, H-.2+gb], [fx+e*.28, yc, H-.2+gb]]); RF.add(np.vstack([a_, a_+[0, 0, .14]]), [[0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1], [2, 6, 7, 3], [0, 3, 7, 4], [1, 5, 6, 2]])
            bx(TR, [.22, w, .16], [fx+e*.06, yc, H-.42], (.55, .5, .44)); bx(TR, [.16, w, .12], [fx+e*.05, yc, 2.62], (.55, .5, .44)); bx(WA, [.55, .55, 1.5], [fx+s*(1.6+r.rand()), yc+.25*w, H-.2+gb*.5], (.3, .17, .13)); TOP.append((fx, yc, H, gb, s))
            nw = 3 if w > 4.3 else 2; fl = int((H-2.9)/1.75)
            def win(yy, zz, ww, hh_, on):
                bx(LI if on is not None else DK, [.04, ww, hh_], [fx+e*.015, yy, zz], on if on is not None else (1, 1, 1)); C = (.72, .68, .60)
                for a_, b_ in (([.1, .07, hh_+.1], [0, -ww/2, -.03]), ([.1, .07, hh_+.1], [0, ww/2, -.03]), ([.1, ww, .07], [0, 0, hh_]), ([.2, ww+.22, .08], [0, 0, -.08]), ([.08, .045, hh_], [0, 0, 0]), ([.08, ww, .04], [0, 0, hh_*.62])): bx(TR, a_, [fx+e*.05, yy+b_[1], zz+b_[2]], C)
            for f in range(fl):
                for q_ in range(nw): on = None if r.rand() > .56 else np.array(warm[r.choice(5, p=[.34, .28, .2, .12, .06])])*(.5+.7*r.rand()); win(yc+(q_-(nw-1)/2)*w/nw*.95, 3.0+f*1.75, .72, 1.12, on)
                if r.rand() < .4: [bx(TR, [.05, .3, 1.15], [fx+e*.04, yc+(q_-(nw-1)/2)*w/nw*.95+t*.54, 2.98+f*1.75], c*.5+[.02, .06, .05]) for q_ in range(nw) for t in (-1, 1)]
            win(yc, H+.15*gb-.1, .5, .62, np.array(warm[r.randint(3)])*.8); ss = np.array(warm[r.randint(4)]); win(yc-.18*w, .55, .46*w, 1.45, ss*1.15); bx(TR, [.1, .8, 1.95], [fx+e*.04, yc+.3*w, 0], (.10, .16, .15)); win(yc+.3*w, 1.5, .5, .35, ss)
            ac = np.array([(.55, .06, .06), (.05, .28, .24), (.6, .32, .05), (.12, .12, .4)][k % 4]); 
            for t in range(8): TR.add([[fx, yc-.44*w+t*.066*w, 2.42], [fx, yc-.44*w+(t+1)*.066*w, 2.42], [fx+e*.85, yc-.44*w+(t+1)*.066*w, 2.02], [fx+e*.85, yc-.44*w+t*.066*w, 2.02]], [[0, 1, 2, 3]], ac if t % 2 else (.75, .70, .62))
            if y < 60: point((fx+e*.7, yc-.15*w, 1.5), tuple(ss), 26, .3)
            y += w; k += 1
    # Turm am Ende
    for a_, b_, c_ in (([5, 5, 24], [1.5, 88, 0], (.30, .26, .30)), ([5.5, 5.5, .5], [1.5, 88, 23], (.5, .45, .4)), ([4, 4, 5], [1.5, 88, 24], (.32, .28, .32))): bx(WA, a_, b_, c_)
    t = np.array([[-2.6, -2.6, 29], [2.6, -2.6, 29], [2.6, 2.6, 29], [-2.6, 2.6, 29], [0, 0, 41]])+[1.5, 88, 0]; RF.add(t, [[0, 1, 4, 4], [1, 2, 4, 4], [2, 3, 4, 4], [3, 0, 4, 4]]); a = np.linspace(0, 2*np.pi, 33)[:-1]; LI.add(np.vstack([[[1.5, 85.42, 20]], np.stack([1.5+1.6*np.cos(a), 85.42+0*a, 20+1.6*np.sin(a)], -1)]), [[0, i+1, (i+1) % 32+1, (i+1) % 32+1] for i in range(32)], (1, .78, .42)); [bx(DK, [.1, .1, 1.15], [1.5, 85.3, 20]), bx(DK, [.85, .1, .1], [1.9, 85.3, 20])]; [bx(LI, [.7, .1, 1.7], [1.5+q, 85.9, 25], (1, .5, .16)) for q in (-1, 1)]; [bx(LI, [.5, .1, 1.1], [1.5, 85.4, 5+q*4], (1, .5, .16)) for q in range(3)]
    ms = [(b.mesh(), m) for b, m in ((WA, wm), (TR, tm), (RF, rm), (LI, lm), (DK, dm))]; O = [obj(a, m, 'mid', smooth_=False) for a, m in ms]
    # Dieselbe Stadt hängt kopfüber am Himmel
    for o in O: q = bpy.data.objects.new('kopf', o.data); q['lay'] = 'far'; coll('far').objects.link(q); q.rotation_euler = (0, math.pi, 0); q.scale = (1.35, 1.35, 1.35); q.location = (0, 16, 47)
    # Kai, Kanal, Brücke
    pf = M('pflaster'); vo = pf.n('TexVoronoi', Vector=pf.pos(), Scale=3.4, _feature='DISTANCE_TO_EDGE').outputs[0]; pm = pf.done(pf.bsdf(Base__Color=pf.mix(pf.ramp(vo, (0, 0.), (.08, 1.)), (.015, .015, .02), pf.mix(pf.noise(2.5, pf.pos()), (.07, .065, .075), (.17, .15, .15))), Roughness=pf.ramp(pf.noise(.8, pf.pos()), (.4, .22), (.6, .6)), Normal=pf.bump(pf.ramp(vo, (0, 0.), (.12, 1.)), .6, .05))); B = Buf(); [bx(B, [4.2, 110, 1.4], [s*5.2, 50, -1.42]) for s in (-1, 1)]; [bx(B, [.35, 110, .16], [s*3.25, 50, -.02]) for s in (-1, 1)]; obj(B.mesh(), pm, smooth_=False)
    m = M('kanal', (1, 0, 0)); v = m.n('Mapping', Vector=m.pos(), Scale=(1, .4, 1)).outputs[0]; wa = m.done(m.bsdf(Base__Color=(.004, .008, .016), Roughness=.045, IOR=1.45, Normal=m.bump(m.math('ADD', m.noise(1.7, v, 5), m.math('MULTIPLY', m.noise(8, v, 4), .25)), .16, .10))); obj(mesh([[-3.3, 0, -.95], [3.3, 0, -.95], [3.3, 110, -.95], [-3.3, 110, -.95]], [[0, 1, 2, 3]]), wa)
    B = Buf(); n_ = 24; x = np.linspace(-3.6, 3.6, n_); zt = .35+1.0*np.cos(x/3.6*1.5); zb = -1.0+1.95*np.sqrt(np.maximum(0, 1-(x/3.2)**2)); v = np.array([[x[i], yy, z_] for i in range(n_) for yy, z_ in ((32, zb[i]), (32, zt[i]+.55), (35, zt[i]+.55), (35, zb[i]))]); B.add(v, [[i*4+j, i*4+(j+1) % 4, (i+1)*4+(j+1) % 4, (i+1)*4+j] for i in range(n_-1) for j in range(4)], (.34, .27, .24)); obj(B.mesh(), wm, smooth_=False)
    # Laternen, Lichterketten, Bäume
    B, G = Buf(), Buf()
    for s in (-1, 1):
        for i in range(10): yy = 6+i*7.2+(s > 0)*3; x = s*3.75; v, f = tube([[x, yy, 0], [x, yy, 1.2], [x, yy, 2.75]], [.07, .035, .03], 8); B.add(v, f); vv, ff = ico(4); G.add(vv*[.15, .15, .2]+[x, yy, 2.95], ff[:, [0, 1, 2, 2]], (1, .62, .26)); bx(B, [.34, .34, .05], [x, yy, 3.14]); (yy < 62) and point((x, yy, 2.9), (1, .58, .25), 52, .15)
    ir = M('eisen'); obj(B.mesh(), ir.done(ir.bsdf(Base__Color=(.015, .017, .02), Roughness=.4, Metallic=.8))); K = Buf(); pc = [(1, .16, .10), (1, .50, .10), (.10, .62, .55), (.95, .20, .45), (1, .75, .3)]
    for i, (yy, z) in enumerate([(13, 7.4), (20, 6.6), (28, 8.0), (38, 7.2), (50, 8.)]):
        t = np.linspace(-1, 1, 26); pa = np.stack([t*6.5, yy+.6*t, z-1.5*(1-t*t)], -1); v, f = tube(pa, .014, 4); K.add(v, f)
        for q in range(1, 13): u = -1+2*q/13; vv, ff = ico(5); R = .19+.10*((q*7+i) % 3)/2; G.add(vv*[R, R, R*(1-.14*0)]*(1+.03*np.cos(np.arctan2(vv[:, 1], vv[:, 0])*14))[:, None]+[u*6.5, yy+.6*u, z-1.5*(1-u*u)-.16-R], ff[:, [0, 1, 2, 2]], np.array(pc[(q+i) % 5])*.8)
        [point((u*6.5, yy, z-1.4), (1, .5, .25), 30, .5) for u in (-.5, .5)]
    obj(K.mesh(), ir.m); obj(G.mesh(), lm)
    gm = leafmat('laub', (.06, .10, .025), (.16, .13, .03), .4); bk = barkmat('rinde', (.04, .03, .025), (.16, .11, .08)); T = [tree(4.6, i, 26, (.16, .06), .42, r0=.12, first=.42, kids=(7, 5, 4)) for i in (2, 5)]; P = np.array([[-5.0, 17, 0], [5.0, 23, 0], [-4.8, 31, 0], [4.8, 40, 0], [-4.8, 50, 0]]); I = [0, 1, 0, 1, 0]; rt = np.zeros((5, 3)); rt[:, 2] = np.arange(5)*1.3; scatter(P, rt, [.72, .74, .8, .8, .85], [proto(a, bk) for a, _ in T], 'mid', I); scatter(P, rt, [.72, .74, .8, .8, .85], [proto(b, gm) for _, b in T], 'mid', I)
    # Vordergrund: Zweige mit Lichtern
    F, V = tree(3.4, 9, 18, (.12, .045), .3, r0=.05, first=.15, kids=(8, 5, 4)); rr = np.array([[-.25, 1.95, 0], [.2, -1.95, 1.]]); pp = np.array([[-4.9, 5.2, 8.6], [4.7, 5.4, 7.3]]); scatter(pp, rr, [.9, .9], [proto(F, bk)], 'near'); scatter(pp, rr, [.9, .9], [proto(V, gm)], 'near')
cli('nacht', build)
