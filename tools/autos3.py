"""STYLE.BOLT: Iquique · carrocerías 3.0 (beta 15.12). Diseños propios y genéricos: no copian marca ni modelo real.
Uso: python3 tools/autos3.py models/autos.json   (pip install bpy scikit-image scipy)
La forma sale de funciones (lado, techo, frente, cola) unidas con bordes redondeados; vidrios, puertas, focos y parrilla
se recortan sobre esa superficie, y el brillo usa la inclinación exacta de la función: por eso no se ven facetas.
Ejes: x lateral, y arriba, z adelante. Salida: hi (auto manejable), lo (tráfico y estacionados), door."""
import sys, json, base64, math, numpy as np
from skimage.measure import marching_cubes
BODY, ACC, GLASS, RUB, PLA, CHR, HEAD, TAIL, WHT, DARKM, LENS, AMB, SILV, ROOFC, GLASSB, DISC = range(16)
SPEC = {
 'sedan': dict(L=4.5, W=1.8, wb=1.35, yb=.2, belt=.93, kick=.06, hoodF=.74, cowl=1.0, deckR=1.0, roof=1.44, rf=.16, rr=-.92, deck=-1.72, bp=-.22, cp=-1.2, tail='sedan', wr=.36),
 'hatch': dict(L=3.9, W=1.74, wb=1.2, yb=.2, belt=.94, kick=.08, hoodF=.77, cowl=1.0, deckR=1.02, roof=1.49, rf=.2, rr=-1.5, deck=-1.9, bp=-.2, cp=-1.24, tail='hatch', wr=.36),
 'suv': dict(L=4.6, W=1.9, wb=1.45, yb=.27, belt=1.06, kick=.06, hoodF=.92, cowl=1.12, deckR=1.12, roof=1.73, rf=.36, rr=-1.9, deck=-2.24, bp=-.12, cp=-1.1, tail='hatch', wr=.36, clad=1),
 'pickup': dict(L=5.0, W=1.9, wb=1.6, yb=.3, belt=1.07, kick=.02, hoodF=.97, cowl=1.16, deckR=1.09, roof=1.75, rf=.45, rr=-.98, deck=-1.14, bp=-.06, cp=-.93, tail='bed', wr=.36, clad=1),
 'van': dict(L=4.9, W=1.9, wb=1.5, yb=.24, belt=1.1, kick=.0, hoodF=.93, cowl=1.62, deckR=1.12, roof=1.95, rf=.95, rr=-2.36, deck=-2.44, bp=.18, cp=-1.0, tail='van', wr=.36, clad=1),
}
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
lerp = lambda a, b, t: a + (b - a) * t
def smax(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.maximum(a, b) + h * h * k * .25
def smin(a, b, k): return -smax(-a, -b, k)
def spl(P):
    from scipy.interpolate import PchipInterpolator
    x, y = zip(*sorted(P)); return PchipInterpolator(x, y, extrapolate=True)

class Body:
    def __init__(s, mk):
        S = s.S = SPEC[mk]; s.mk = mk; s.L2, s.W2 = S['L'] / 2, S['W'] / 2; L2, W2 = s.L2, s.W2; s.cl = S.get('clad', 0); s.t = S['tail']
        c, hf, B = S['cowl'], S['hoodF'], S['belt']
        # capó y maletero
        P = [(L2 + .3, hf - .1), (L2 - .05, hf), (lerp(c, L2, .55), lerp(hf, B, .72)), (c, B - .012), (c - .4, B + .0)]
        if s.t == 'sedan': P += [(S['deck'] + .3, S['deckR'] + .0), (S['deck'] - .1, S['deckR'] + .015), (-L2 + .03, S['deckR'] + .02), (-L2 - .3, S['deckR'])]
        else: P += [(-L2 - .3, S['deckR'] + .02)]
        s.top = spl(P)
        # línea de techo completa: parabrisas, techo y luneta
        R, rf, rr, dk = S['roof'], S['rf'], S['rr'], S['deck']; sl = (R - B) / (c - rf)
        s.sl = (c - rf) / (R - B); s.slr = (rr - dk) / (R - S['deckR'])
        s.roofY = lambda z: R - .045 * ((z - (rf - .35)) / max(.6, (rf - .35 - rr))) ** 2 * (1 if s.t in ('sedan', 'hatch') else .5)
        s.arch = .393 + .018 * s.cl
    belt = lambda s, z: s.S['belt'] + s.S['kick'] * ss(s.S['cowl'], s.S['deck'], z) - .012
    def ysh(s, z): return lerp(s.S['hoodF'] - .1, s.S['deckR'] - .13, (s.L2 - z) / (2 * s.L2))
    def parts(s, p):
        S = s.S; x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; L2, W2, cl = s.L2, s.W2, s.cl
        # --- costado
        w = W2 * (1 - .022 * (z / L2) ** 2 - .05 * np.maximum(0, np.abs(z) / L2 - .72) ** 2 / .08)
        ysh = s.ysh(z); d = y - ysh
        tuck = .055 * np.clip((.36 - y) / .16, 0, 2) ** 2
        up = np.where(d > 0, .13 * d + .5 * d * d, 0); up = up + .010 * ss(-.012, .02, d) - .010 * np.exp(-(d / .035) ** 2) * ss(L2 - .25, L2 - .8, np.abs(z))
        mid = -.013 * np.exp(-((y - .50 - .05 * cl - .03 * (-z) / L2) / .075) ** 2) * ss(S['wb'] - .42, S['wb'] - .8, np.abs(z)) + .01 * np.maximum(0, (y - .5)) * 0
        r = np.minimum(np.hypot(y - .37, z - S['wb']), np.hypot(y - .37, z + S['wb'])); fl = (.026 + .012 * cl) * ss(.60, s.arch + .035, r)
        side = x - (w - .02 - tuck - up + mid + fl)
        # --- techo, capó
        crown = .055 * (x / W2) ** 2 + .035 * (x / W2) ** 6; hz = ss(S['cowl'] + .05, L2 - .3, z)
        hx = .60 * W2 - .12 * (z - S['cowl']); bulge = .006 * ss(-.045, .03, hx - x) * hz * ss(L2 - .02, L2 - .4, z)
        top = (y - (s.top(z) + .012 - crown + bulge)) * .97
        # --- frente y cola
        hf = S['hoodF']; o = .07 * cl
        vf = -.10 * np.clip((.36 + o - y) / .16, 0, 1.6) ** 2 - .03 * ss(.50 + o, .62 + o, y) - .16 * np.clip((y - hf + .12) / .12, 0, 2) ** 2 - .05 * np.clip(y - .6, 0, 1)
        front = (z - (L2 - .10 * (x / W2) ** 2 - .22 * (x / W2) ** 5 + vf)) * .95
        dr = S['deckR']; t = s.t
        vr = -.09 * np.clip((.38 + o - y) / .16, 0, 1.6) ** 2 - .04 * ss(.55 + o, .67 + o, y)
        if t == 'sedan': vr = vr - .10 * np.clip((dr - .06 - y) / .3, 0, 1) * ss(.62, .72, y) * .35
        elif t in ('hatch', 'van'): vr = vr - .0 * y
        rear = (-z - (L2 - .07 * (x / W2) ** 2 - .15 * (x / W2) ** 6 + vr)) * .97
        bot = S['yb'] - y
        k = .09; bd = smax(smax(side, top, .10 if t != 'bed' else .07), front, .09); bd = smax(bd, rear, .10); bd = smax(bd, bot, .05)
        # --- cabina
        yr = s.roofY(z); B = s.belt(z); H = S['roof'] - S['belt']; h = np.clip((y - S['belt']) / H, -.3, 1.3)
        zc = (S['rf'] + S['rr']) / 2; tm = .185 if t in ('sedan', 'hatch') else .15 if t != 'van' else .10
        cw = W2 * (.935 if t != 'van' else .955) - .02 - tm * h - .05 * h * h - .035 * np.clip((z - zc) / 1.1, -1.4, 1.4) ** 2 * (1 if t != 'van' else .25)
        cs = (x - cw) * .97
        ct = y - (yr - .05 * (x / W2) ** 2 - .03 * (x / W2) ** 4)
        n = math.hypot(1, s.sl); ws = (z - (S['cowl'] - (y - S['belt']) * s.sl - .20 * x * x) - .05 * h * (1 - h) * 1.6) / n
        n = math.hypot(1, s.slr); bw = -(z - (S['deck'] + (y - S['deckR']) * s.slr + (.10 if t == 'sedan' else .05) * x * x)) / n - .02 * h * (1 - h)
        cab = smax(smax(ct, ws, .16), bw, .10 if t != 'bed' else .06); cabS = smax(cab, cs, .075)
        cabS = np.maximum(cabS, S['belt'] - .07 - y)
        if t in ('hatch', 'van'): cabS = smax(cabS, (-z - (L2 - .042 - .07 * (x / W2) ** 2 - .15 * (x / W2) ** 6 - .06 * np.maximum(0, y - S['deckR']))) * .97, .05)
        F = smin(bd, cabS, .035)
        # --- arcos de rueda (planos abajo, como en los autos reales)
        rw = np.maximum(s.arch - r, (W2 - .36) - x) if 0 else np.minimum(s.arch - r, x - (W2 - .34)); 
        return dict(F=F, side=side, top=top, front=front, rear=rear, cs=cs, ct=ct, ws=ws, bw=bw, cab=cab, r=r, bd=bd, cabS=cabS, x=x, y=y, z=z, rw=rw, B=B, ysh=ysh)
    def F(s, p): return s.parts(p)['F']
    def grad(s, p, e=.0025):
        G = np.stack([s.F(p + e * np.eye(3)[i]) - s.F(p - e * np.eye(3)[i]) for i in range(3)], 1); return G / np.maximum(np.linalg.norm(G, axis=1, keepdims=True), 1e-9), np.linalg.norm(G, axis=1) / (2 * e)
    def snap(s, p, it=4, lim=9):
        p0 = p
        for _ in range(it): g, l = s.grad(p); f = s.F(p); p = p - g * np.clip(f / np.maximum(l, .8), -.02, .02)[:, None]
        bad = np.linalg.norm(p - p0, axis=1) > lim; p[bad] = p0[bad]; return p

def base(B, n, h=.022):
    """malla inicial de media carrocería (x>=0), simplificada a n triángulos"""
    import bpy
    L2, W2 = B.L2, B.W2; ax = [np.arange(-W2 - .1, W2 + .1, h), np.arange(.12, B.S['roof'] + .1, h), np.arange(-L2 - .1, L2 + .1, h)]
    g = np.stack(np.meshgrid(*ax, indexing='ij'), -1); f = np.concatenate([B.F(q.reshape(-1, 3)) for q in g]).reshape(g.shape[:3])
    v, t, _, _ = marching_cubes(f, 0, spacing=(h,) * 3); v = v + [a[0] for a in ax]; 
    v = B.snap(v)
    me = bpy.data.meshes.new('m'); me.from_pydata(v.tolist(), [], t.tolist()); o = bpy.data.objects.new('m', me); bpy.context.collection.objects.link(o)
    vg = None; m = o.modifiers.new('d', 'DECIMATE'); m.ratio = n / len(t); m.use_symmetry = True; m.symmetry_axis = 'X'
    dg = bpy.context.evaluated_depsgraph_get(); me2 = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me2.calc_loop_triangles()
    V = np.array([x.co for x in me2.vertices]); T = np.array([x.vertices for x in me2.loop_triangles]); bpy.data.objects.remove(o)
    M = Mesh(B.snap(V, 2), T); M.split(lambda p: p[:, 0], 0, proj=None); M.keep(M.cen()[:, 0] > 0); return M

class Mesh:
    def __init__(s, V, T): s.V, s.T = np.asarray(V, float), np.asarray(T, int)
    def cen(s): return s.V[s.T].mean(1)
    def keep(s, k): s.T = s.T[k]
    def refine(s, fn, res, B=None, mask=None, it=7):
        """parte las aristas largas cerca de la línea fn=0"""
        for _ in range(it):
            P = s.V[s.T]; f = fn(s.V)[s.T]; E = np.stack([np.linalg.norm(P[:, i] - P[:, (i + 1) % 3], axis=1) for i in range(3)], 1)
            c = fn(P.mean(1)); near = np.minimum(np.abs(f).min(1), np.abs(c)) < E.max(1) * .55
            if mask is not None: near &= mask(P.mean(1))
            mark = near & (E.max(1) > res)
            if not mark.any(): break
            j = E.argmax(1); s.cut_edges({tuple(sorted((s.T[i, j[i]], s.T[i, (j[i] + 1) % 3]))) for i in np.where(mark)[0]}, B)
    def cut_edges(s, es, B, pts=None):
        es = list(es); a = np.array(es); mid = (s.V[a[:, 0]] + s.V[a[:, 1]]) / 2 if pts is None else pts
        if B is not None and pts is None: z0 = np.abs(mid[:, 0]) < 1e-6; mid = B.snap(mid, 2, .012); mid[z0, 0] = 0
        n0 = len(s.V); s.V = np.concatenate([s.V, mid]); idx = {e: n0 + i for i, e in enumerate(es)}; out = []
        d2 = lambda i, j: ((s.V[i] - s.V[j]) ** 2).sum()
        for t in s.T:
            m = [idx.get((min(t[i], t[(i + 1) % 3]), max(t[i], t[(i + 1) % 3]))) for i in range(3)]; k = sum(q is not None for q in m)
            if k == 0: out.append(t)
            elif k == 1:
                i = [q is not None for q in m].index(True); a, b, c = t[i], t[(i + 1) % 3], t[(i + 2) % 3]; out += [(a, m[i], c), (m[i], b, c)]
            elif k == 2:
                i = [q is None for q in m].index(True); a, b, c = t[i], t[(i + 1) % 3], t[(i + 2) % 3]; mb, mc = m[(i + 1) % 3], m[(i + 2) % 3]
                out.append((mc, mb, c)); out += [(a, b, mb), (a, mb, mc)] if d2(a, mb) < d2(b, mc) else [(a, b, mc), (b, mb, mc)]
            else: a, b, c = t; out += [(a, m[0], m[2]), (m[0], b, m[1]), (m[2], m[1], c), (m[0], m[1], m[2])]
        s.T = np.array(out)
    def split(s, fn, lv=0., proj=None, mask=None, eps=.0012):
        f = fn(s.V) - lv; f = np.where(np.abs(f) < 1e-7, 1e-7, f)
        E = np.concatenate([s.T[:, [0, 1]], s.T[:, [1, 2]], s.T[:, [2, 0]]])
        if mask is not None: mk = mask(s.cen()); E = np.concatenate([s.T[mk][:, [0, 1]], s.T[mk][:, [1, 2]], s.T[mk][:, [2, 0]]])
        E = np.unique(np.sort(E, 1), axis=0); E = E[f[E[:, 0]] * f[E[:, 1]] < 0]
        if not len(E): return
        a, b = s.V[E[:, 0]], s.V[E[:, 1]]; lo, hi = np.zeros(len(E)), np.ones(len(E)); sa = np.sign(f[E[:, 0]])
        for _ in range(22): m = (lo + hi) / 2; q = np.sign(fn(a + (b - a) * m[:, None]) - lv) == sa; lo = np.where(q, m, lo); hi = np.where(q, hi, m)
        t = (lo + hi) / 2; L = np.linalg.norm(b - a, axis=1); s0 = t * L < eps; s1 = (1 - t) * L < eps
        for w, c in ((s0, 0), (s1, 1)):  # si el corte cae casi en un vértice, se corre el vértice: sin astillas
            s.V[E[w, c]] = (a + (b - a) * t[:, None])[w]
        ok = ~(s0 | s1); E = E[ok]
        if not len(E): return
        p = (a + (b - a) * t[:, None])[ok]
        if proj is not None: q = proj.snap(p, 2, .012); q[np.abs(p[:, 0]) < 1e-6, 0] = 0; p = q
        s.cut_edges([tuple(e) for e in E], None, p)

def poly(P, r=0.):
    """distancia con signo a un polígono (negativa adentro), esquinas redondeadas r"""
    P = np.array(P, float); n = len(P)
    if r:
        c = P.mean(0); Q = []
        ar = np.sum(P[:, 0] * np.roll(P[:, 1], -1) - np.roll(P[:, 0], -1) * P[:, 1]); sg = 1 if ar > 0 else -1
        nm = [np.array([(P[(i + 1) % n] - P[i])[1], -(P[(i + 1) % n] - P[i])[0]]) * sg for i in range(n)]; nm = [q / np.linalg.norm(q) for q in nm]
        for i in range(n):
            a, b = nm[i - 1], nm[i]; A = np.stack([a, b]); rhs = np.array([a @ P[i] - r, b @ P[i] - r]); Q.append(np.linalg.solve(A, rhs) if abs(np.linalg.det(A)) > .05 else P[i] - (a + b) / 2 * r)
        P = np.array(Q)
    def f(u, v):
        d = np.full(u.shape, 1e9); ins = np.zeros(u.shape, bool)
        for i in range(n):
            a, b = P[i - 1], P[i]; e = b - a; w = np.stack([u - a[0], v - a[1]]); h = np.clip((w[0] * e[0] + w[1] * e[1]) / (e @ e), 0, 1)
            d = np.minimum(d, np.hypot(w[0] - e[0] * h, w[1] - e[1] * h)); c = (a[1] > v) != (b[1] > v); 
            with np.errstate(divide='ignore', invalid='ignore'): ins ^= c & (u < (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1]) + a[0])
        return np.where(ins, -d, d) - r
    return f

def slim(M, m, B, n):
    """quita triángulos donde la forma es suave, sin tocar los bordes entre materiales"""
    import bpy
    us_, T = np.unique(M.T, return_inverse=True); V = M.V[us_]; T = T.reshape(-1, 3); T, m = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])], m[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]
    _, idx = np.unique(np.sort(T, 1), axis=0, return_index=True); T, m = T[idx], m[idx]
    if len(T) <= n: return V, T, m
    me = bpy.data.meshes.new('s'); me.from_pydata(V.tolist(), [], T.tolist()); [me.materials.append(bpy.data.materials.new('x')) for _ in range(17)]; me.polygons.foreach_set('material_index', m.astype(np.int32)); o = bpy.data.objects.new('s', me); bpy.context.collection.objects.link(o)
    lo, hi_ = np.full(len(V), 99), np.full(len(V), -1)
    for i in range(3): np.minimum.at(lo, T[:, i], m); np.maximum.at(hi_, T[:, i], m)
    g = o.vertex_groups.new(name='g'); free = lo == hi_; g.add(np.where(free)[0].tolist(), 1., 'REPLACE'); g.add(np.where(~free)[0].tolist(), (.12 if n > 9000 else .3 if n < 1000 else .03), 'REPLACE')
    d = o.modifiers.new('d', 'DECIMATE'); d.ratio = n / len(T); d.vertex_group = 'g'; d.vertex_group_factor = 4.
    dg = bpy.context.evaluated_depsgraph_get(); e = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); e.calc_loop_triangles(); bpy.data.objects.remove(o)
    V = np.array([x.co for x in e.vertices]); T = np.array([x.vertices for x in e.loop_triangles]); m = np.array([e.polygons[x.polygon_index].material_index for x in e.loop_triangles]); return V, T, m

class Out:
    def __init__(s): s.P, s.N, s.M, s.S = [], [], [], []
    def add(s, P, N, m, mirror=True):
        P, N = np.asarray(P, float), np.asarray(N, float); m = np.broadcast_to(m, len(P)); s.P.append(P); s.N.append(N); s.M.append(np.array(m))
        s.S.append(np.full(len(P), bool(mirror)))
    def tris(s, half): k = np.concatenate(s.S) == half; return np.concatenate(s.P)[k], np.concatenate(s.N)[k], np.concatenate(s.M)[k]

def grid(fn, nu, nv, m, out, mirror=True, flip=False, smooth=True):
    """superficie paramétrica con normales suaves"""
    G = np.array([[fn(i / nu, j / nv) for j in range(nv + 1)] for i in range(nu + 1)], float)
    du = np.gradient(G, axis=0); dv = np.gradient(G, axis=1); N = np.cross(du, dv); N /= np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-9)
    if flip: N = -N
    P, Q = [], []
    for i in range(nu):
        for j in range(nv):
            c = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
            for t in ((0, 1, 2), (0, 2, 3)):
                t = t[::-1] if flip else t; a = [G[c[k]] for k in t]; fn_ = np.cross(a[1] - a[0], a[2] - a[0])
                if np.linalg.norm(fn_) < 1e-9: continue
                P.append(a); Q.append([N[c[k]] if smooth else fn_ / np.linalg.norm(fn_) for k in t])
    out.add(P, Q, m, mirror)
def box(out, c, s, m, mirror=True, rx=0., ry=0., rz=0.):
    from itertools import product
    R = np.eye(3)
    for a, ax in ((rx, 0), (ry, 1), (rz, 2)):
        i, j = (ax + 1) % 3, (ax + 2) % 3; r = np.eye(3); r[i, i] = r[j, j] = math.cos(a); r[i, j] = -math.sin(a); r[j, i] = math.sin(a); R = r @ R
    P, N = [], []
    for a in range(3):
        for sg in (-1, 1):
            b, d = (a + 1) % 3, (a + 2) % 3; q = np.zeros((4, 3)); q[:, a] = sg; q[:, b] = np.array([-1, 1, 1, -1]) * sg; q[:, d] = [-1, -1, 1, 1]
            q = q * np.array(s) / 2 @ R.T + c; n = np.zeros(3); n[a] = sg; n = R @ n; P += [q[[0, 1, 2]], q[[0, 2, 3]]]; N += [[n] * 3] * 2
    out.add(P, N, m, mirror)
def egg(out, c, s, m, nu=12, nv=8, pw=.55, mirror=True, cut=None, m2=None):
    """volumen redondeado y algo cuadrado (espejos, manillas)"""
    f = lambda t: math.copysign(abs(t) ** pw, t)
    def fn(u, v): a, b = u * 2 * math.pi, (v - .5) * math.pi; return (c[0] + s[0] * f(math.cos(b)) * f(math.cos(a)), c[1] + s[1] * f(math.sin(b)), c[2] - s[2] * f(math.cos(b)) * f(math.sin(a)))
    grid(fn, nu, nv, m, out, mirror, flip=True)
GLY = {'A': '0011 0110 2021 1121', }  # (no usado)
def plate(out, zf, y, sgn, hi, txt='BX', n=None):
    """patente blanca con letras y números en trazos; sobresale 4 mm"""
    w, h = .18, .065; z = zf
    box(out, (0, y, z), (w * 2 + .02, h * 2 + .014, .012), RUB, False); box(out, (0, y, z + sgn * .006), (w * 2, h * 2, .008), WHT, False)
    if not hi: return
    SEG = {'a': (0, 1, 1, 1), 'b': (1, .5, 1, 1), 'c': (1, 0, 1, .5), 'd': (0, 0, 1, 0), 'e': (0, 0, 0, .5), 'f': (0, .5, 0, 1), 'g': (0, .5, 1, .5)}
    F = {'B': 'abcdefg', 'S': 'afgcd', 'T': 'agd', '1': 'bc', '5': 'afgcd', '2': 'abged', 'F': 'afge', 'H': 'bcefg', '0': 'abcdef', '7': 'abc', '4': 'fgbc', 'L': 'fed', 'P': 'abgfe', 'C': 'afed'}
    s = 'SBLF12'; x0 = -.145; P = []
    for i, ch in enumerate(s):
        cx = x0 + i * .05 + (.012 if i > 1 else 0) + (.012 if i > 3 else 0)
        for k in F[ch]:
            a, b, c, d = SEG[k]; X0, X1 = sorted((cx + a * .028, cx + c * .028)); Y0, Y1 = sorted((y - .036 + b * .072, y - .036 + d * .072)); box(out, (sgn * ((X0 + X1) / 2), (Y0 + Y1) / 2, z + sgn * .0105), (X1 - X0 + .007, Y1 - Y0 + .007, .001), RUB, False)

def build(mk, lv):
    hi, far = lv == 2, lv == 0; B = Body(mk); S = B.S; L2, W2, wb, cl, t = B.L2, B.W2, S['wb'], B.cl, B.t; M = base(B, 9000 if hi else 1100 if far else 2600); out = Out()
    fine = .045 if hi else .4 if far else .11; hf, dr, o = S['hoodF'], S['deckR'], .07 * cl
    pt = B.parts; lay = []  # (función, nivel, material) en orden de pintado
    # ---------- zonas ----------
    up = lambda p: pt(p)
    def side_win(p):  # vidrios laterales: bajo el techo, sobre la cintura, entre los pilares
        q = pt(p); z = q['z']; y = q['y']; end = {'sedan': S['cp'] - .30, 'hatch': S['cp'] - .06, 'suv': S['rr'] + .22, 'pickup': S['cp'] + .02, 'van': S['bp'] + .0}[mk]
        slope = {'sedan': .9, 'hatch': .45, 'suv': .25, 'pickup': .08, 'van': 0}[mk]
        a = smax(q['B'] + .035 - y, q['ct'] + .085, .05); a = smax(a, q['ws'] + .075, .05); a = smax(a, (end + slope * (y - q['B'] - .05)) - z, .07); a = smax(a, q['bw'] + .10, .06)
        return np.maximum(a, .35 * W2 - q['x'])
    piers = [(lambda p: p[:, 2] - S['bp'] + .10 * (p[:, 1] - S['belt']), .032)]
    if mk != 'pickup' and mk != 'van': zq = S['cp'] + (.10 if mk == 'sedan' else .06); piers.append((lambda p: p[:, 2] - zq - .12 * (p[:, 1] - S['belt']), .02))
    if mk == 'suv': piers.append((lambda p: p[:, 2] - S['rr'] - .62 - .3 * (p[:, 1] - S['belt']), .035))
    front_glass = lambda p: (lambda q: np.maximum(smax(smax(q['cs'] + .055, q['ct'] + .05, .06), S['belt'] + .05 + .0 * q['y'] - q['y'], .03), S['rf'] - .12 - q['z']))(pt(p))
    def rear_glass(p):
        q = pt(p); lo = {'sedan': dr + .055, 'hatch': dr + .06, 'suv': dr + .07, 'pickup': S['belt'] + .09, 'van': 1.2}[mk]
        a = smax(smax(q['cs'] + (.075 if t != 'bed' else .12), q['ct'] + .07, .07), lo - q['y'], .05); return np.maximum(a, q['z'] - (S['rr'] + (.05 if t != 'sedan' else .12)))
    sideface = lambda c: (pt(c)['x'] > W2 * .6)
    # faros: plano girado hacia la esquina
    a = .62; ca, sa = math.cos(a), math.sin(a); us = lambda p: np.abs(p[:, 0]) * ca + (L2 - p[:, 2]) * sa; ur = lambda p: np.abs(p[:, 0]) * ca + (L2 + p[:, 2]) * sa
    k = W2 / .9; T0 = hf - .075
    HL = {'sedan': [(.44, T0 - .115), (.47, T0 - .045), (.72, T0 - .005), (1.0, T0 + .055), (1.04, T0 + .02), (.86, T0 - .125), (.62, T0 - .14)],
          'hatch': [(.42, T0 - .10), (.44, T0 - .03), (.70, T0 + .005), (.98, T0 + .06), (.99, T0 + .0), (.84, T0 - .15), (.60, T0 - .16)],
          'suv': [(.46, T0 - .11), (.46, T0 - .01), (.74, T0 + .02), (1.02, T0 + .05), (1.02, T0 - .02), (.84, T0 - .115)],
          'pickup': [(.52, T0 - .18), (.52, T0 + .0), (.76, T0 + .02), (.96, T0 + .04), (.96, T0 - .14), (.82, T0 - .20)],
          'van': [(.50, T0 - .15), (.52, T0 - .02), (.76, T0 + .06), (.98, T0 + .17), (1.0, T0 + .10), (.86, T0 - .13)]}[mk]
    hl = poly([(u * k, v) for u, v in HL], .018); lampF = lambda p: np.where(p[:, 2] > .3, hl(us(p), p[:, 1]), 1.)
    c1 = np.mean(HL, 0); Lc = [(.63 * k, T0 - .078), (.80 * k, T0 - .058)] if mk in ('sedan', 'hatch') else [(.62 * k, T0 - .055), (.78 * k, T0 - .045)] if mk == 'suv' else [(.68 * k, T0 - .09)] if mk == 'pickup' else [(.66 * k, T0 - .07), (.82 * k, T0 - .02)]
    Rl = .04 if mk != 'pickup' else .065
    proj_ = lambda p: np.where(p[:, 2] > .3, np.min([np.hypot(us(p) - cx, p[:, 1] - cy) for cx, cy in Lc], 0), 1.)
    # parrilla y toma de aire
    gw = {'sedan': .40, 'hatch': .36, 'suv': .45, 'pickup': .50, 'van': .42}[mk] * k; g0, g1 = {'sedan': (hf - .20, hf - .10), 'hatch': (hf - .185, hf - .115), 'suv': (hf - .26, hf - .09), 'pickup': (hf - .33, hf - .09), 'van': (hf - .24, hf - .10)}[mk]
    gr = poly([(-gw * .9, g0), (-gw, g1), (gw, g1), (gw * .9, g0)], .02); grille = lambda p: np.where(p[:, 2] > .3, gr(np.abs(p[:, 0]), p[:, 1]), 1.)
    lw = poly([(-.60 * k, .285 + o), (-.52 * k, .43 + o), (.52 * k, .43 + o), (.60 * k, .285 + o)], .02); lower = lambda p: np.where(p[:, 2] > .3, lw(np.abs(p[:, 0]), p[:, 1]), 1.)
    fg = poly([(.70 * k, .30 + o), (.68 * k, .42 + o), (.86 * k, .44 + o), (.84 * k, .32 + o)], .015); fog = lambda p: np.where(p[:, 2] > .3, fg(us(p), p[:, 1]), 1.)
    fogc = lambda p: np.where(p[:, 2] > .3, np.hypot(us(p) - .77 * k, p[:, 1] - .372 - o), 1.)
    # focos traseros
    if mk in ('sedan',): TL = [(.50, dr - .20), (.48, dr - .085), (.80, dr - .06), (1.08, dr - .045), (1.05, dr - .12), (.84, dr - .215)]
    elif mk == 'hatch': TL = [(.60, dr - .20), (.62, dr - .07), (.84, dr + .02), (.98, dr + .03), (1.02, dr - .08), (.86, dr - .24)]
    elif mk == 'suv': TL = [(.52, dr - .20), (.52, dr - .11), (.78, dr - .08), (1.02, dr - .02), (1.02, dr - .13), (.84, dr - .225)]
    elif mk == 'pickup': TL = [(.70, .72), (.70, 1.0), (.84, 1.0), (.84, .72)]
    else: TL = [(.70, .72), (.70, 1.12), (.84, 1.12), (.84, .72)]
    tl = poly([(u * k, v) for u, v in TL], .018); tail = lambda p: np.where(p[:, 2] < -.3, tl(ur(p), p[:, 1]), 1.)
    # puertas y uniones: ranuras de 7 mm
    zf, zb = S['cowl'] - (.16 if mk != 'van' else .62), S['bp']; ys = .33 + .09 * cl; ze = max(S['cp'] - .02, -wb + .10) if mk != 'pickup' else S['cp'] + .05
    dfr = poly([(zb, ys), (zb, 1.05 + .3 * cl), (zf - .1, 1.05 + .3 * cl), (zf + .02, S['belt'] - .1), (zf, ys)], .035)
    drr = poly([(ze, ys), (ze - .0, 1.05 + .3 * cl), (zb, 1.05 + .3 * cl), (zb, ys)], .035)
    door1 = lambda p: np.maximum(dfr(p[:, 2], p[:, 1]), W2 * .55 - np.abs(p[:, 0]))
    door2 = lambda p: np.maximum(smax(drr(p[:, 2], p[:, 1]), .485 - np.hypot(p[:, 1] - .37, p[:, 2] + wb), .03), W2 * .55 - np.abs(p[:, 0]))
    hood = lambda p: (lambda q: np.maximum(smax(q['x'] - (W2 * .86 - .03 * (q['z'] - S['cowl'])), q['z'] - (L2 - .115 - .12 * (q['x'] / W2) ** 2 - .10 * (q['x'] / W2) ** 5), .06), S['cowl'] - .02 - q['z']))(pt(p))
    if t == 'sedan': gate = lambda p: (lambda q: np.maximum(smax(np.maximum(q['x'] - W2 * .74, .60 - q['y']), 0 * q['x'] - 1, .03), q['z'] - (S['deck'] - .06)))(pt(p))
    elif t in ('hatch', 'van'): gate = lambda p: (lambda q: np.maximum(smax(q['x'] - W2 * (.80 if t == 'hatch' else .72), .58 + o - q['y'], .05), q['z'] - (S['rr'] - .02)))(pt(p))
    else: gate = lambda p: np.maximum(smax(np.abs(p[:, 0]) - W2 * .80, .70 - p[:, 1], .04), p[:, 2] + L2 - .35)
    bumpF = lambda p: np.where((p[:, 2] > wb) & (np.abs(p[:, 0]) > W2 * .72), p[:, 1] - (T0 - .115), 1.); bumpR = lambda p: np.where((p[:, 2] < -wb) & (np.abs(p[:, 0]) > W2 * .6), p[:, 1] - (.60 + o), 1.)
    slide = lambda p: np.where((p[:, 2] < zb) & (p[:, 2] > -L2 + .35) & (np.abs(p[:, 0]) > W2 * .6), p[:, 1] - 1.12, 1.)
    fuel = lambda p: np.where(p[:, 0] < 9, np.hypot(p[:, 2] + wb + .06, p[:, 1] - (S['deckR'] - .13)) - .07, 1.)
    F_ = lambda c: c[:, 2] > .3; Rr = lambda c: c[:, 2] < -.3; Sd = lambda c: np.abs(c[:, 0]) > W2 * .55; G = .0035 if hi else .0045
    # ---------- cortes ----------
    def cut(fn, lv, res, mask=None):
        if far and (len(lv) > 1 and lv[0] == -lv[1] or fn in (proj_, fog)): return
        if far: lv = [0.]
        M.refine(lambda p: fn(p) - lv[0], res, B, mask)
        for l in lv: M.split(fn, l, B, mask)
    seam = lambda p: B.S['yb'] + .045 + .06 * cl - p[:, 1] if 0 else (p[:, 1] - (S['yb'] + .05 + .0 * cl))
    cut(side_win, [.014, 0.], fine, Sd)
    for q, h in piers: 
        for l in (-h, h): M.split(q, l, B, lambda c: Sd(c) & (side_win(c) < 0))
    cut(front_glass, [.016, 0.], fine * 1.4, F_ if mk != 'pickup' else (lambda c: c[:, 2] > 0)); cut(rear_glass, [.016, 0.], fine * 1.4, lambda c: c[:, 2] < S['rr'] + .4)
    cut(lampF, [0., -.007], fine * .8, F_); cut(tail, [0., -.006], fine * .8, Rr)
    cut(grille, [.012, 0.], fine, F_); cut(lower, [0.], fine, F_); cut(fog, [0.], fine, F_)
    P_ = lambda c: lampF(c) < 0
    cut(proj_, [Rl + .008, Rl], .02 if hi else .04, P_)
    if hi: cut(proj_, [Rl * .55], .02, P_); cut(fogc, [.03], .02, lambda c: fog(c) < 0)
    drl = lambda p: np.where(p[:, 2] > .3, hl(us(p), p[:, 1]) + .017, 1.); cut(drl, [.0055, -.0055], fine, P_)
    amb = lambda p: us(p) - (.95 if mk != 'pickup' else .92) * k; M.split(amb, 0., B, P_)
    tin = lambda p: np.where(p[:, 2] < -.3, tl(ur(p), p[:, 1]) + .022, 1.); cut(tin, [.009, -.009], fine, lambda c: tail(c) < 0)
    rev = (lambda p: smax(ur(p) - .70 * k, p[:, 1] - (dr - .135), .01)) if mk == 'sedan' else (lambda p: np.where(ur(p) < .95, p[:, 1] - (TL[0][1] + .06), 1.)); cut(tail, [-.036], fine, lambda c: tail(c) < 0); M.split(rev, 0., B, lambda c: tail(c) < -.036)
    for i in range(1, 4 if hi else 1 if far else 2):  # lamas de la parrilla
        sl = lambda p, i=i: p[:, 1] - lerp(g0, g1, i / (4 if hi else 2)); [M.split(sl, l, B, lambda c: grille(c) < 0) for l in (-.005, .005)]
    nl = 5 if hi else 0
    for i in range(nl): [M.split(lambda p, i=i: p[:, 1] - (.305 + o + i * .027), l, B, lambda c: lower(c) < 0) for l in (-.004, .004)]
    for fn, mask in ((door1, Sd), (door2, Sd)) if mk != 'van' else ((door1, Sd),): cut(fn, [G, -G], fine, lambda c, mask=mask: mask(c) & (c[:, 1] < S['belt'] + .06))
    if mk == 'van': door2v = lambda p: np.maximum(poly([(-wb + .46, ys), (-wb + .46, 1.72), (zb, 1.72), (zb, ys)], .04)(p[:, 2], p[:, 1]), W2 * .55 - np.abs(p[:, 0])); cut(door2v, [G, -G], fine, Sd); cut(slide, [-.012, .012], fine, Sd)
    cut(hood, [G, -G], fine * 1.3, F_); cut(gate, [G, -G], fine * 1.3, Rr)
    cut(bumpF, [G, -G], fine * 1.5, F_); cut(bumpR, [G, -G], fine * 1.5, Rr)
    if hi: cut(fuel, [G * .7, -G * .7], .03, lambda c: Sd(c) & (c[:, 2] < 0))
    lowc = lambda p: p[:, 1] - (.36 + .04 * cl if cl else .262); M.split(lowc, 0., B, None)
    archc = lambda p: pt(p)['r'] - (B.arch + .055)
    if mk == 'sedan': rf_ = lambda p: (lambda q: np.maximum(q['cabS'] - q['bd'], q['B'] + .012 - q['y']))(pt(p)); cut(rf_, [0.], fine * 1.5, lambda c: c[:, 1] > .8)
    if cl: cut(archc, [0.], fine * 1.4, Sd)
    wellc = lambda p: pt(p)['r'] - (B.arch + .004); 
    if t == 'bed': bedc = lambda p: np.maximum.reduce([np.abs(p[:, 0]) - (W2 - .145), p[:, 2] - (S['deck'] - .095), -p[:, 2] - (L2 - .155)]); M.split(bedc, 0., None, lambda c: (c[:, 2] < S['deck']) & (c[:, 1] > .9)); cc = M.cen(); M.keep(~((bedc(cc) < 0) & (cc[:, 1] > .9)))
    wl = lambda p: pt(p)['r'] - B.arch; M.refine(wl, .05 if hi else .1, B, lambda c: np.abs(c[:, 0]) > W2 - .5); M.split(wl, 0., B, lambda c: np.abs(c[:, 0]) > W2 - .5)
    M.split(lambda p: p[:, 0] - (W2 - .34), 0., B, lambda c: wl(c) < .0)
    M.keep(~((wl(M.cen()) < 0) & (M.cen()[:, 0] > W2 - .34)))
    # ---------- pintado ----------
    c = M.cen(); q = pt(c); m = np.full(len(c), BODY); gn, _ = B.grad(c); g_ = lambda p: -G < p
    def paint(k, v): m[k] = v
    paint(lowc(c) < 0, PLA); 
    if cl: paint((archc(c) < 0) & (q['x'] > W2 * .6) & (np.abs(q['side']) < .03), PLA)
    band = lambda f: (np.abs(f(c)) < G) & (not far)
    lowside = c[:, 1] < S['belt'] + .0
    paint(band(hood) & F_(c) & (gn[:, 1] > .2), RUB); paint(band(gate) & Rr(c) & (np.abs(gn[:, 0]) < .72), RUB); paint(band(bumpF) & (np.abs(gn[:, 0]) > .3) & (hood(c) > 0), RUB); paint(band(bumpR) & Rr(c), RUB)
    for f in ((door1, door2) if mk != 'van' else (door1, door2v)): paint(band(f) & Sd(c) & (c[:, 1] < S['belt'] + .02 if mk != 'van' or f is door1 else Sd(c)), RUB)
    if mk == 'van': paint((np.abs(slide(c)) < .012) & (not far) & Sd(c), PLA)
    if mk == 'sedan': paint((rf_(c) < 0) & (m == BODY), ROOFC)
    if hi: paint((np.abs(fuel(c)) < G * .7) & (c[:, 2] < 0) & Sd(c), RUB)
    w = side_win(c); s_ = Sd(c) & (c[:, 1] > S['belt'] - .1); paint(s_ & (w < (0 if far else .014)), RUB)
    if mk == 'sedan' and not far: paint(s_ & (w < .014) & (c[:, 1] < q['B'] + .045), CHR)
    paint(s_ & (w < 0), GLASS); 
    for f, h in piers: paint(s_ & (w < .0) & (np.abs(f(c)) < h), RUB)
    a_ = front_glass(c); u_ = (c[:, 2] > S['rf'] - .5) & (q['ws'] > -.05); paint(u_ & (a_ < (0 if far else .016)), RUB); paint(u_ & (a_ < 0), GLASS)
    a_ = rear_glass(c); u_ = (c[:, 2] < S['rr'] + .1) & (np.abs(gn[:, 2]) > .25); paint(u_ & (a_ < (0 if far else .016)), RUB); paint(u_ & (a_ < 0), GLASS)
    f_ = F_(c) & (gn[:, 2] > .05); g = grille(c); paint(f_ & (g < (0 if far else .012)), CHR); paint(f_ & (g < 0), RUB)
    for i in range(1, 4 if hi else 1 if far else 2): paint(f_ & (g < 0) & (np.abs(c[:, 1] - lerp(g0, g1, i / (4 if hi else 2))) < .005), CHR if mk != 'hatch' else PLA)
    paint(f_ & (lower(c) < 0), RUB)
    for i in range(nl): paint(f_ & (lower(c) < 0) & (np.abs(c[:, 1] - (.305 + o + i * .027)) < .004), PLA)
    paint(f_ & (fog(c) < 0), RUB)
    if hi: paint(f_ & (fog(c) < 0) & (fogc(c) < .03), LENS)
    e_ = -.007 if not far else 0.
    h = lampF(c); h_ = F_(c); paint(h_ & (h < 0), RUB); paint(h_ & (h < e_), LENS); r = proj_(c); paint(h_ & (h < e_) & (amb(c) > 0), AMB)
    paint(h_ & (h < e_) & (np.abs(drl(c)) < .0055) & (not far) & (amb(c) < 0), HEAD); paint(h_ & (h < e_) & (r < Rl + .008) & (not far), RUB); paint(h_ & (h < e_) & (r < Rl) & (not far), LENS if hi else HEAD)
    if hi: paint(h_ & (h < 0) & (r < Rl * .55), HEAD)
    h = tail(c); r_ = Rr(c); paint(r_ & (h < 0), RUB); paint(r_ & (h < (0 if far else -.006)), DARKM + 100); paint(r_ & (h < -.036) & (rev(c) < 0), WHT); paint(r_ & (h < (0 if far else -.006)) & (np.abs(tin(c)) < .009) & (not far), TAIL)
    m[m == DARKM + 100] = 16
    paint(c[:, 1] < S['yb'] + .012, RUB)
    M.V, M.T, m = slim(M, m, B, (15000 if hi else 800 if far else 5000)); c = M.cen()
    # ---------- normales exactas ----------
    P = M.V[M.T]; fn = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); ar = np.linalg.norm(fn, axis=1); ok = ar > 1e-9; P, fn, m, c = P[ok], fn[ok] / ar[ok][:, None], m[ok], c[ok]
    N = np.stack([B.grad(P[:, i])[0] for i in range(3)], 1); 
    for i in range(3):
        bad = (N[:, i] * fn).sum(1) < .72
        if bad.any(): n2 = B.grad(P[bad, i] * .75 + c[bad] * .25)[0]; b2 = (n2 * fn[bad]).sum(1) < .72; n2[b2] = fn[bad][b2]; N[bad, i] = n2
    N[:, :, 0] = np.where(np.abs(P[:, :, 0]) < 1e-6, 0, N[:, :, 0]); N /= np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-9)
    out.add(P, N, m)
    nw = 36 if hi else 6 if far else 14; a0 = math.asin((S['yb'] - .37) / B.arch); 
    for zc in (wb, -wb):
        A = [lerp(a0, math.pi - a0, i / nw) for i in range(nw + 1)]; Q = np.array([[W2 * .97, .37 + B.arch * math.sin(a), zc + B.arch * math.cos(a)] for a in A]); X = Q.copy()
        for _ in range(25): X[:, 0] -= np.clip(B.F(X), -.03, .03)
        grid(lambda u, v: (lerp(X[int(round(u * nw)), 0] - .001, W2 - .34, v), Q[int(round(u * nw)), 1], Q[int(round(u * nw)), 2]), nw, 1, RUB, out, True, True)
        grid(lambda u, v: (W2 - .34, lerp(S['yb'], .37 + B.arch * math.sin(A[int(round(u * nw))]), v), zc + B.arch * math.cos(A[int(round(u * nw))]) * 1), nw, 1, RUB, out, True, False)
    door = Out(); kd = (door1(c) < 0) | ((side_win(c) < .014) & (c[:, 2] > zb) & (np.abs(c[:, 0]) > W2 * .55)); kd &= c[:, 0] > 0; door.add(P[kd], N[kd], m[kd], False)
    if far:
        egg(out, (W2 * .93 + .10, S['belt'] + .10, S['cowl'] - .34), (.105, .068, .058), ACC, 5, 3, .8)
        return out, door, (zf, zb)
    # ---------- piezas sueltas ----------
    ray = lambda y, z: float(B.snap(np.array([[W2 * .97, y, z]]), 8)[0, 0])
    yh = S['belt'] - .085; 
    for z in ([zb + .13, ze + .15] if mk not in ('van', 'pickup') else [zb + .13] if mk == 'van' else [zb + .13, ze + .13]):
        x = ray(yh, z); egg(out, (x + .018, yh, z), (.011, .013, .10), BODY if not cl else PLA, 8 if hi else 6, 4, .5); egg(out, (x - .004, yh - .005, z + .01), (.008, .026, .055), RUB, 8 if hi else 6, 4, .7)
    mz = S['cowl'] - (.34 if mk != 'van' else .62); my = S['belt'] + .10; mx = ray(S['belt'] - .02, mz) + .10
    egg(out, (mx, my, mz), (.105, .068, .058), ACC, 14 if hi else 8, 8 if hi else 5, .62); box(out, (mx - .012, my, mz - .052), (.16, .10, .006), CHR); box(out, (mx - .09, my - .06, mz), (.09, .03, .06), RUB, rz=.35)
    if t == 'bed':
        z0, z1, xb, yb_ = -L2 + .155, S['deck'] - .095, W2 - .145, .74; n = 10
        topY = lambda x, z: float(B.snap(np.array([[x, dr + .01, z]]), 6)[0, 1])
        def wall(fn, k, m=PLA, mir=True, fl=False): grid(fn, k, 1, m, out, mir, fl, False)
        wall(lambda u, v: (xb, lerp(yb_, topY(xb, lerp(z0, z1, u)), v), lerp(z0, z1, u)), n, fl=True)
        for zz, fl in ((z0, True), (z1, False)): wall(lambda u, v: (lerp(0, xb, u), lerp(yb_, topY(lerp(0, xb, u), zz), v), zz), n, fl=not fl)
        wall(lambda u, v: (lerp(0, xb, v), yb_, lerp(z0, z1, u)), n, fl=False)
        for x in (W2 - .10,): box(out, (x, dr + .012, (S['deck'] - .12 - L2 + .05) / 2), (.10, .02, L2 + S['deck'] - .12), PLA)
        egg(out, (W2 - .26, 1.36, S['deck'] - .24), (.028, .34, .028), PLA, 8, 4, .7); box(out, (0, 1.66, S['deck'] - .24), (W2 * 2 - .5, .055, .055), PLA, False)
    if mk == 'suv': 
        x = W2 * .66; egg(out, (x, S['roof'] + .015, -.72), (.018, .018, .98), CHR, 8, 6, .5)
        for z in (.12, -1.5): box(out, (x, S['roof'] - .012, z), (.03, .05, .09), RUB)
    if mk in ('suv', 'hatch'):
        z = S['rr'] - .015; egg(out, (0, S['roof'] - .058, z), (W2 * .60, .02, .11), BODY, 14 if hi else 8, 4, .45, False); box(out, (0, S['roof'] - .085, z - .085), (.30, .014, .012), TAIL, False)
    if mk != 'pickup': box(out, (0, S['roof'] - (.012 if t != 'van' else -.01), max(S['rr'], S['cp']) + .2), (.03, .05, .14), RUB, False, rx=-.35)
    box(out, (W2 * .52, S['yb'] + .045, -L2 + .10), (.055, .04, .16), DARKM, False)
    # patentes sobre la superficie real
    zAt = lambda y, sg: float(B.snap(np.array([[0., y, sg * (L2 - .02)]]), 8)[0, 2])
    y = .505 + o; plate(out, zAt(y, 1) + .006, y, 1, hi); y = {'sedan': .80, 'hatch': .74, 'suv': .80, 'pickup': .53, 'van': .84}[mk]; plate(out, zAt(y, -1) - .008, y, -1, hi)
    if hi:
        for sg in (-1, 1): # limpiaparabrisas apoyados
            p0 = np.array([sg * .06 + .12, S['belt'] + .055, S['cowl'] - .03]); 
            for i in range(6):
                a, b = [B.snap(np.array([[p0[0] - .5 * j / 6, p0[1] + .03 * j / 6, p0[2] - .035 * j / 6 - .02]]), 5)[0] for j in (i, i + 1)]; e = (a + b) / 2; box(out, e + [0, .012, .006], (np.linalg.norm(b - a) + .004, .010, .012), RUB, False)
    return out, door, (zf, zb)

def wheel(hi, style, far=False):
    """rueda de aleación: neumático con hombro y banda, llanta con rayos calados, disco de freno y tuercas"""
    out = Out(); N = 36 if hi else 10 if far else 16; R, W = .36, .108
    def lathe(P, m, N=N, sharp=False):
        P = np.array(P); n = len(P) - 1
        grid(lambda u, v: (np.interp(v * n, range(n + 1), P[:, 0]), np.interp(v * n, range(n + 1), P[:, 1]) * math.cos(u * 2 * math.pi), np.interp(v * n, range(n + 1), P[:, 1]) * math.sin(u * 2 * math.pi)), N, n, m, out, True, True)
    half = [(0, R - .004), (.012, R), (.045, R), (.05, R - .007), (.056, R - .001), (W - .026, R - .003), (W - .006, R - .022), (W + .004, R - .055), (W + .006, R - .085), (W - .004, R - .112), (W - .012, R - .12)] if hi else [(0, R), (W - .026, R - .002), (W, R - .03), (W + .004, R - .08), (W - .012, R - .12)]
    if far: lathe([(0, R), (W, R - .015), (W, R - .12)][::-1], RUB); lathe([(W, R - .12), (W - .012, .06)][::-1], CHR); lathe([(W - .012, .06), (W - .012, .001)][::-1], DARKM); return out
    lathe(half[::-1], RUB); r0 = R - .118
    lathe([(W - .012, r0), (W + .001, r0 - .004), (W + .001, r0 - .012), (W - .012, r0 - .018)][::-1], CHR); lathe([(W - .012, r0 - .018), (.02, r0 - .03)][::-1], DARKM)
    lathe([(.03, r0), (.03, .0001)][::-1], RUB, N // 2)
    if hi: lathe([(.045, .165), (.045, .055)][::-1], DISC, 32)
    ns = 5 if style == 0 else 6; a0 = 2 * math.pi / ns; hx = lambda r: W - .012 - .030 * ss(r0, .05, np.array(r)) ** 1.3 - .004
    # disco delantero de la llanta: se recorta por funciones, igual que la carrocería
    nr, nt = (6, ns * 10) if hi else (3, ns * 6); V = []; T = []
    for i in range(nr + 1):
        r = lerp(.004, r0 - .014, i / nr)
        for j in range(nt): th = j / nt * 2 * math.pi; V.append((0, r * math.cos(th), r * math.sin(th)))
    for i in range(nr):
        for j in range(nt): a, b = i * nt + j, i * nt + (j + 1) % nt; T += [(a, b, b + nt), (a, b + nt, a + nt)]
    M = Mesh(V, T)
    def hole(p):
        r = np.hypot(p[:, 1], p[:, 2]); th = np.mod(np.arctan2(p[:, 2], p[:, 1]) + a0 / 2, a0) - a0 / 2
        if style == 0: d = np.abs(np.abs(th) * r - .028 * r / .2 - .010) - (.017 + .006 * ss(.1, .22, r))  # rayo doble
        else: d = np.abs(th) * r - (.034 + .010 * np.cos(r * 28))
        return smax(smax(-d, .062 - r, .015) * -1, 9 * 0 - 9, .01) if 0 else np.minimum(np.minimum(d, r - .062), (r0 - .026) - r)
    if hi: M.refine(hole, .034, None)
    M.split(hole, 0., None, None, .0015); c = M.cen(); M.keep(hole(c) < 0); r = np.hypot(M.V[:, 1], M.V[:, 2])
    e = np.clip(-hole(M.V) / .012, 0, 1); M.V[:, 0] = hx(r) + .0035 * np.sqrt(np.maximum(0, 1 - (1 - e) ** 2)); P = M.V[M.T]; fn = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); s = fn[:, 0] < 0; P[s] = P[s][:, ::-1]
    fn = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); L = np.linalg.norm(fn, axis=1); P, fn = P[L > 1e-10], fn[L > 1e-10]; vn = {}
    key = lambda p: tuple(np.round(p, 5))
    for a, f in zip(P, fn): 
        for p in a: vn[key(p)] = vn.get(key(p), 0) + f
    Nn = np.array([[vn[key(p)] / np.linalg.norm(vn[key(p)]) for p in a] for a in P]); out.add(P, Nn, CHR)
    # canto interior de los rayos (espesor)
    if hi:
        E = {}; 
        for t in M.T:
            for i in range(3): e_ = (t[i], t[(i + 1) % 3]); E[tuple(sorted(e_))] = E.get(tuple(sorted(e_)), 0) + 1
        Q, NQ = [], []
        for (a, b), n in E.items():
            if n != 1 or abs(hole(M.V[[a, b]])).max() > .002: continue
            p, q = M.V[a], M.V[b]
            if min(np.hypot(*p[1:]), np.hypot(*q[1:])) < .02 or min(np.hypot(*p[1:]), np.hypot(*q[1:])) > r0 - .0145: continue
            p2, q2 = p - [.035, 0, 0], q - [.035, 0, 0]; n_ = np.cross(q - p, p2 - p); n_ /= np.linalg.norm(n_) + 1e-12; mid = (p + q) / 2
            if hole(np.array([mid + n_ * .002]))[0] < 0: n_ = -n_; tr = [(q, p, p2), (q, p2, q2)]
            else: tr = [(p, q, p2), (q, q2, p2)]
            for t in tr: Q.append(t); NQ.append([n_] * 3)
        if Q: out.add(Q, NQ, DARKM)
        for i in range(5): a = i / 5 * 2 * math.pi + .3; box(out, (W - .036, .04 * math.cos(a), .04 * math.sin(a)), (.016, .014, .014), DARKM, rx=a)
    lathe([(W - .030, .026), (W - .026, .024), (W - .026, .0001)][::-1], PLA, 16 if hi else 8)
    return out

def pack(out):
    """s: mitad que se refleja al cargar; a: lo que va una sola vez"""
    r = {k: pk(*out.tris(h)) for k, h in (('s', True), ('a', False)) if any(x.any() if h else (~x).any() for x in out.S)}; r['t'] = r.get('s', {'t': 0})['t'] * 2 + r.get('a', {'t': 0})['t']; return r
def pk(P, N, m):
    a = np.linalg.norm(np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]), axis=1) > 2e-8; P, N, m = P[a], N[a], m[a]
    q = np.round(P.reshape(-1, 3) * 8000).astype(np.int32); nq = np.round(np.clip(N.reshape(-1, 3), -1, 1) * 127).astype(np.int32); K = np.concatenate([q, nq, np.repeat(m, 3)[:, None].astype(np.int32)], 1)
    u, inv = np.unique(K, axis=0, return_inverse=True); inv = inv.reshape(-1, 3); inv = inv[(inv[:, 0] != inv[:, 1]) & (inv[:, 1] != inv[:, 2]) & (inv[:, 0] != inv[:, 2])].reshape(-1); b = lambda a: base64.b64encode(a.tobytes()).decode()
    return dict(n=len(u), t=len(inv) // 3, p=b(u[:, :3].astype(np.int16)), q=b(u[:, 3:6].astype(np.int8)), m=b(u[:, 6].astype(np.uint8)), i=b(inv.astype(np.uint16 if len(u) < 65536 else np.uint32)))

if __name__ == '__main__':
    import bpy, os
    bpy.ops.wm.read_factory_settings(use_empty=True); only = sys.argv[2:]; fn = sys.argv[1]
    J = json.load(open(fn)) if only and os.path.exists(fn) else {}
    if J.get('v') != 5: J = {'v': 5, 'k': 8000, 'autos': {}, 'rueda': {}}
    for mk in SPEC:
        if only and mk not in only: continue
        J['autos'][mk] = {}
        for lod in ('hi', 'lo', 'far'):
            o, d, dz = build(mk, {'hi': 2, 'lo': 1, 'far': 0}[lod]); J['autos'][mk][lod] = pack(o); print(mk, lod, J['autos'][mk][lod]['t'], flush=True)
            if lod == 'hi': J['autos'][mk]['door'] = pack(d); J['autos'][mk]['dz'] = [round(x, 3) for x in dz]
    if not only or 'rueda' in only or not J['rueda']:
        for st in (0, 1):
            for lod in ('hi', 'lo', 'far'): w = pack(wheel(lod == 'hi', st, lod == 'far')); J['rueda'][f'{lod}{st}'] = w; print('rueda', lod, st, w['t'])
    json.dump(J, open(fn, 'w'), separators=(',', ':'))
