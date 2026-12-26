"""STYLE.BOLT: Iquique · modelado de autos (beta 13). Diseños propios y genéricos: no copian marca ni modelo real.
Uso: python3 tools/autos_blender.py models/autos.json [carpeta_previas]   (pip install bpy)
Ejes del juego: x lateral, y arriba, z hacia adelante. Cada auto sale en dos detalles (hi: el del jugador, lo: tráfico)."""
import bpy, bmesh, sys, json, base64, math
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
BODY, ACC, GLASS, RUB, PLA, CHR, HEAD, TAIL, WHT, DARKM = range(10)

# Estaciones: z, ancho relativo, piso, alto de hombro, y del capó/techo, ancho arriba, tipo
SPEC = {  # beta 15.4: parabrisas más tendido, cintura que sube hacia atrás, camioneta doble cabina, SUV con pilar trasero
 'sedan': dict(L=4.5, W=1.8, wb=1.35, belt=.92, roof=1.43, cowl=1.04, rf=.12, rr=-.9, deck=-1.6, bp=-.24, cp=-1.02, hoodF=.83, deckR=1.0, tum=.74, clad=0, kick=.05),
 'hatch': dict(L=3.9, W=1.74, wb=1.2, belt=.94, roof=1.47, cowl=1.0, rf=.16, rr=-1.5, deck=-1.84, bp=-.26, cp=-1.08, hoodF=.85, deckR=1.02, tum=.76, clad=0, kick=.07),
 'suv': dict(L=4.6, W=1.9, wb=1.45, belt=1.05, roof=1.72, cowl=1.12, rf=.36, rr=-1.84, deck=-2.2, bp=-.16, cp=-1.04, hoodF=1.0, deckR=1.12, tum=.78, clad=1, kick=.06, quarter=1),
 'pickup': dict(L=5.0, W=1.9, wb=1.6, belt=1.05, roof=1.72, cowl=1.12, rf=.42, rr=-1.0, deck=-1.14, bp=-.08, cp=-.93, hoodF=1.0, deckR=1.09, tum=.79, clad=1, bed=1, kick=.03),
}
lerp = lambda a, b, t: a + (b - a) * t

def cage(S):
    L2, W2, B, R = S['L'] / 2, S['W'] / 2, S['belt'], S['roof']; BK = B + S['kick']
    bel = lambda z: lerp(B, BK, min(1, max(0, (S['cowl'] - z) / (S['cowl'] - S['deck']))) ** 1.5)
    def plan(z):  # planta: frente y cola redondeados
        u = abs(z) / L2; return W2 * (1 - (.12 if z > 0 else .08) * max(0, (u - .66) / .34) ** 2.6)
    def hood(z):  # altura capó / maletero
        if z >= S['cowl']: t = (z - S['cowl']) / (L2 - S['cowl']); return lerp(B + .035, S['hoodF'], t ** 2)
        t = (S['deck'] - z) / max(.05, L2 + S['deck']); return lerp(BK + .03, S['deckR'], max(0, t))
    st = []
    def sec(z, top, xr, ybot=None, shoulder=None, kind='h', sx=1.):
        w = plan(z) * sx; sh = shoulder if shoulder is not None else min(bel(z) - .015, top - .035); yb = ybot if ybot is not None else (.27 if S['clad'] else .2)
        ym = lerp(yb, sh, .56)
        P = [(0, yb), (w * .8, yb), (w * .965, yb + .05), (w * .995, lerp(yb, ym, .5)), (w, ym), (w * .985, sh - .06)]
        if kind == 'h': P += [(w * .93, sh + .005), (w * .74, top - .012), (w * .4, top + .012), (0, top + .022)]
        else: P += [(w * .925, bel(z)), (xr, top - .05), (xr * .74, top), (0, top + .02)]
        st.append((z, P, kind))
    rise = .1
    # frente
    sec(L2, S['hoodF'] - .1, 0, ybot=.27 + rise * S['clad'], shoulder=S['hoodF'] - .16, sx=.93)
    sec(L2 - .07, S['hoodF'] - .005, 0, ybot=.23 + rise * S['clad'], sx=.985)
    sec(L2 - .32, hood(L2 - .32), 0, ybot=.2 + rise * S['clad'])
    for t in (.62, .3): z = lerp(S['cowl'], L2, t); sec(z, hood(z), 0)
    sec(S['cowl'] + .03, hood(S['cowl'] + .03), 0)
    ic = len(st); sec(S['cowl'] - .05, B + .05, W2 * .9, kind='c')
    # habitáculo
    xr = W2 * S['tum']
    sec(S['rf'], R - .035, xr * .97, kind='g'); irf = len(st) - 1
    sec(S['rf'] - .16, R - .008, xr, kind='g')
    sec(S['bp'] + .05, R, xr * 1.01, kind='g'); ib = len(st) - 1
    sec(S['bp'] - .05, R, xr * 1.01, kind='g')
    if S['cp'] - S['rr'] < .0 or True:
        sec(S['cp'], R - .012, xr * .99, kind='g'); icp = len(st) - 1
        if S.get('quarter'): sec(S['cp'] - .09, R - .014, xr * .99, kind='g'); sec(S['rr'] + .3, R - .03, xr * .975, kind='g')
        if S['rr'] < S['cp'] - .1: sec(S['rr'], R - .05, xr * .95, kind='g')
        elif S['rr'] > S['cp'] + .1:  # sedán: la luneta empieza antes del pilar C
            st.pop(); sec(S['rr'], R - .03, xr * .97, kind='g'); icp = len(st) - 1
    irr = len(st) - 1
    ide = len(st); sec(S['deck'], BK + .045, W2 * .9, kind='c')
    if S['deck'] > -L2 + .5:
        for t in (.35, .72): z = lerp(S['deck'], -L2, t); sec(z, hood(z), 0)
    sec(-L2 + .1, S['deckR'] + (0 if S['deck'] > -L2 + .5 else .0), 0, ybot=.27 + rise * S['clad'], sx=.99)
    sec(-L2, S['deckR'] - .1, 0, ybot=.32 + rise * S['clad'], shoulder=S['deckR'] - .16, sx=.93)
    bm = bmesh.new(); cr = bm.edges.layers.float.new('crease_edge'); V = []
    for z, P, k in st:
        row = [bm.verts.new((x, y, z)) for x, y in P]
        if k == 'c':  # base del parabrisas: la fila del techo cae casi al borde del capó
            w = P[4][0]; ys = P[9][1]
            for j, (x, y) in enumerate([(w * .925, bel(z)), (w * .84, ys - .025), (w * .5, ys), (0, ys + .012)]): row[6 + j].co = (x, y, z)
        V.append(row)
    n = len(V)
    for i in range(n - 1):
        for j in range(9):
            f = bm.faces.new((V[i][j], V[i][j + 1], V[i + 1][j + 1], V[i + 1][j])); m = BODY
            if j <= 1 or (S['clad'] and j == 2): m = PLA
            if ic <= i < irf and j >= 7: m = GLASS
            if irr <= i < ide and j >= 7: m = GLASS
            if j == 6 and irf <= i < irr or (j == 6 and i == irf - 1): m = GLASS
            if j == 6 and i == ib: m = PLA
            if j == 6 and i >= icp and i < ide:
                m = (PLA if i == icp else GLASS if i == icp + 1 else BODY) if S.get('quarter') else BODY
            f.material_index = m; f.smooth = True
    for row, rv in ((V[0], 0), (V[-1], 1)):
        for a in range(4):
            q = [row[a], row[a + 1], row[8 - a], row[9 - a]]
            f = bm.faces.new(q if rv else q[::-1]); f.material_index = PLA if a == 0 and False else BODY; f.smooth = True
    def crease(a, b, c):
        e = bm.edges.get((a, b)); 
        if e: e[cr] = c
    for i in range(n - 1):
        crease(V[i][6], V[i + 1][6], .7); crease(V[i][2], V[i + 1][2], .5); crease(V[i][4], V[i + 1][4], .42)
        if ic <= i < ide: crease(V[i][7], V[i + 1][7], .7)
    for j in range(6, 9):
        for i in (ic, irf, irr, ide): crease(V[i][j], V[i][j + 1], .65)
    for j in range(9): crease(V[0][j], V[0][j + 1], .5); crease(V[-1][j], V[-1][j + 1], .5)
    g = bmesh.ops.mirror(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], axis='X', merge_dist=1e-4)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm

def obj(bm, name):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    for k in range(10): me.materials.append(MATS[k])
    return o
def applied(o):
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bm = bmesh.new(); bm.from_mesh(me); return bm

class Out:
    def __init__(s): s.v = []; s.n = []; s.m = []
    def tri(s, P, N, m): s.v += P; s.n += N; s.m += [m] * 3
    def bm(s, bm, flat=False):
        bm.normal_update(); bmesh.ops.triangulate(bm, faces=bm.faces)
        me = bpy.data.meshes.new('t'); bm.to_mesh(me)
        try: me.set_sharp_from_angle(angle=math.radians(38))
        except Exception: pass
        cn = me.corner_normals
        for p in me.polygons:
            s.tri([tuple(me.vertices[me.loops[l].vertex_index].co) for l in p.loop_indices], [tuple(p.normal if flat else cn[l].vector) for l in p.loop_indices], p.material_index)

def build(mk, hi):
    S = SPEC[mk]; L2, W2, wb = S['L'] / 2, S['W'] / 2, S['wb']
    o = obj(cage(S), mk); md = o.modifiers.new('s', 'SUBSURF'); md.levels = md.render_levels = 3 if hi else 2; md.subdivision_type = 'CATMULL_CLARK'
    bm = applied(o); bpy.data.objects.remove(o)
    # vidrios hundidos con goma alrededor
    gf = [f for f in bm.faces if f.material_index == GLASS]
    r = bmesh.ops.inset_region(bm, faces=gf, thickness=.02, depth=-.007, use_even_offset=True)
    for f in r['faces']: f.material_index = RUB
    base = obj(bm, mk + '_b')
    # arcos de rueda y caja de la camioneta
    cut = bmesh.new(); seg = 40 if hi else 20
    for sx in (-1, 1):
        for z in (wb, -wb):
            bmesh.ops.create_cone(cut, cap_ends=True, segments=seg, radius1=.402, radius2=.402, depth=.5, matrix=Matrix.Translation((sx * (W2 - .06), .375, z)) @ Matrix.Rotation(math.pi / 2, 4, 'Y'))
    for f in cut.faces: f.material_index = RUB; f.smooth = len(f.verts) == 4
    if S.get('bed'):
        bmesh.ops.create_cube(cut, size=1, matrix=Matrix.Translation((0, 1.05, (S['deck'] - .1 - L2 + .13) / 2)) @ Matrix.Diagonal((S['W'] - .3, .9, (S['deck'] - .1) - (-L2 + .13), 1)))
        for f in cut.faces[-6:]: f.material_index = PLA
    co = obj(cut, 'cut'); md = base.modifiers.new('b', 'BOOLEAN'); md.object = co; md.operation = 'DIFFERENCE'; md.solver = 'EXACT'; md.material_mode = 'INDEX'
    bm = applied(base); bpy.data.objects.remove(co); bpy.data.objects.remove(base)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    if 1:  # menos triángulos donde la forma es casi plana
        o = obj(bm, 'd'); md = o.modifiers.new('d', 'DECIMATE'); md.ratio = .4 if hi else .36; md.use_symmetry = True; md.symmetry_axis = 'X'; bm = applied(o); bpy.data.objects.remove(o)
    bm.normal_update(); T = BVHTree.FromBMesh(bm); out = Out()
    door = Out(); body = bm.copy(); out.bm(bm)
    def hit(p, d):
        h = T.ray_cast(Vector(p), Vector(d).normalized(), 6); return (h[0], h[1]) if h[0] else (None, None)
    def patch(fn, d, nu, nv, m, off=.004, tgt=None):
        """fn(u,v)->punto de partida; se proyecta sobre la carrocería en la dirección d"""
        G = [[None] * (nv + 1) for _ in range(nu + 1)]
        for i in range(nu + 1):
            for j in range(nv + 1):
                p, n = hit(fn(i / nu, j / nv), d)
                if p: G[i][j] = (p + n * off, n)
        for i in range(nu):
            for j in range(nv):
                q = [G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1]]
                if any(a is None for a in q): continue
                nn = (q[1][0] - q[0][0]).cross(q[3][0] - q[0][0])
                if nn.dot(q[0][1]) < 0: q = q[::-1]
                for t in ((0, 1, 2), (0, 2, 3)): (tgt or out).tri([tuple(q[k][0]) for k in t], [tuple(q[k][1]) for k in t], m)
    def rrect(x0, x1, y0, y1, z, r=.35, slant=0.):  # rectángulo de esquinas suaves
        def f(u, v):
            a, b = u * 2 - 1, v * 2 - 1; k = 1 - r * abs(b) ** 6 * .12; b2 = b * (1 - r * abs(a) ** 6)
            x = lerp(x0, x1, .5 + .5 * a * k); return (x, lerp(y0, y1, .5 + .5 * b2) + slant * (u - .5), z)
        return f
    k = 2 if hi else 1; F = 3.; hf = S['hoodF']; hb = S['deckR']; cl = S['clad']
    # --- frente
    out_dir = lambda sx, a: (-sx * math.sin(a), 0, -math.cos(a))
    y0, y1 = hf - .2, hf - .075
    patch(rrect(-W2 * .46, W2 * .46, hf - .27 - .03 * cl, hf - .1, F), (0, 0, -1), 6 * k, 3 * k, RUB, .005)
    for i in range(4 if hi else 2):
        y = lerp(hf - .25 - .03 * cl, hf - .12, (i + .5) / (4 if hi else 2)); patch(rrect(-W2 * .44, W2 * .44, y - .006, y + .006, F, 0), (0, 0, -1), 6 * k, 1, CHR, .012)
    patch(rrect(-W2 * .6, W2 * .6, .3 + .08 * cl, .41 + .1 * cl, F), (0, 0, -1), 6 * k, 2, RUB, .005)
    if cl: patch(rrect(-W2 * .4, W2 * .4, .3, .37, F), (0, 0, -1), 4, 1, CHR, .008)
    for sx in (-1, 1):
        a = .5; dx = math.tan(a)
        def lamp(x0, x1, ya, yb, sl=.03):
            f = rrect(x0, x1, ya, yb, 0, .5, sl)
            return lambda u, v: (sx * (f(u, v)[0] + (3 - L2) * dx), f(u, v)[1], 3.)
        patch(lamp(W2 * .56, W2 * 1.2, y0, y1), out_dir(sx, a), 6 * k, 3 * k, RUB, .005)
        for c in (W2 * .72, W2 * .92):
            rr = .036
            def lens(u, v, c=c): t = u * 2 * math.pi; return (sx * (c + rr * v * math.cos(t) + (3 - L2) * dx), (y0 + y1) / 2 + .012 + rr * v * math.sin(t) + .04 * (c / W2 - .85), 3.)
            patch(lens, out_dir(sx, a), 10 if hi else 6, 1, HEAD, .011)
        patch(lamp(W2 * .6, W2 * 1.14, y0 + .012, y0 + .026), out_dir(sx, a), 6 * k, 1, HEAD, .011)
        patch(rrect(sx * W2 * .66, sx * W2 * .82, .33 + .08 * cl, .4 + .1 * cl, F), (0, 0, -1), 2, 1, WHT, .012)
        # --- cola
        def tl(x0, x1, ya, yb):
            f = rrect(x0, x1, ya, yb, 0, .5, .02); return lambda u, v: (sx * (f(u, v)[0] + (3 - L2) * math.tan(.45)), f(u, v)[1], -3.)
        td = (-sx * math.sin(.45), 0, math.cos(.45))
        if mk in ('suv', 'hatch', 'pickup'): bx = (W2 * .76, W2 * 1.16, hb - .27, hb - .09)
        else: bx = (W2 * .5, W2 * 1.2, hb - .2, hb - .075)
        patch(tl(*bx), td, 5 * k, 3 * k, RUB, .004)
        patch(tl(lerp(bx[0], bx[1], .05), lerp(bx[0], bx[1], .95), lerp(bx[2], bx[3], .42), lerp(bx[2], bx[3], .93)), td, 5 * k, 2, TAIL, .01)
        patch(tl(lerp(bx[0], bx[1], .1), lerp(bx[0], bx[1], .5), lerp(bx[2], bx[3], .1), lerp(bx[2], bx[3], .34)), td, 3, 1, WHT, .01)
        patch(rrect(sx * W2 * .6, sx * W2 * .84, .4 + .06 * cl, .43 + .06 * cl, -F), (0, 0, 1), 2, 1, TAIL, .006)
    # patentes blancas con letras
    for z, y in ((F, .47 + .06 * cl), (-F, (hb - .28) if mk == 'sedan' else .56 + .06 * cl)):
        d = (0, 0, -1 if z > 0 else 1); patch(rrect(-.17, .17, y - .055, y + .055, z, 0), d, 2, 1, WHT, .014)
        if hi:
            for i in range(6): x = -.125 + i * .05 + (.0); patch(rrect(x - .012, x + .012, y - .024, y + .024, z, 0), d, 1, 1, RUB, .017)
    patch(rrect(-W2 * .5, W2 * .5, .3 + .06 * cl, .4 + .06 * cl, -F), (0, 0, 1), 4 * k, 1, RUB, .004)
    # --- costados: líneas de puerta, manillas, moldura, bisel del arco
    def line(P, w, m, sx, off=.0025, tgt=None):
        prev = None
        for i, (y, z) in enumerate(P):
            q = P[min(i + 1, len(P) - 1)]; p = P[max(i - 1, 0)]; t = Vector((0, q[0] - p[0], q[1] - p[1])).normalized(); s = Vector((0, -t.z, t.y)) * w / 2
            h = [hit((sx * 3, y + e * s.y, z + e * s.z), (-sx, 0, 0)) for e in (-1, 1)]
            if h[0][0] is None or h[1][0] is None: prev = None; continue
            cur = [(h[e][0] + h[e][1] * off, h[e][1]) for e in (0, 1)]
            if prev:
                a = [prev[0], prev[1], cur[1], cur[0]]
                if (a[1][0] - a[0][0]).cross(a[3][0] - a[0][0]).dot(a[0][1]) < 0: a = a[::-1]
                for t3 in ((0, 1, 2), (0, 2, 3)): (tgt or out).tri([tuple(a[x][0]) for x in t3], [tuple(a[x][1]) for x in t3], m)
            prev = cur
    B = S['belt']; BK = B + S['kick']; bl = lambda z: lerp(B, BK, min(1, max(0, (S['cowl'] - z) / (S['cowl'] - S['deck']))) ** 1.5); zf = S['cowl'] - .12; zb = S['bp']; ze = max(S['cp'] + (.12 if mk != 'suv' else 0), -wb + .28); n = 9 if hi else 4
    if mk == 'pickup': ze = S['cp'] + .06
    ys = .33 + .1 * cl
    for sx in (-1, 1):
        vert = lambda z: [(lerp(ys, bl(z) - .02, i / n), z + .02 * math.sin(i / n * 3.1)) for i in range(n + 1)]
        if hi or True:
            line(vert(zf), .009, RUB, sx); line(vert(zb), .009, RUB, sx); line(vert(ze), .009, RUB, sx)
            line([(ys, lerp(zf, ze, i / 6)) for i in range(7)], .009, RUB, sx)
        if S.get('bed'): line(vert(S['deck'] - .06), .012, RUB, sx)
        line([(bl(lerp(zf + .1, S['deck'] + .1, i / 10)) - .004, lerp(zf + .1, S['deck'] + .1, i / 10)) for i in range(11)], .018, CHR if mk == 'sedan' else RUB, sx, .006)
        for zz in (zb + .16, ze + .16):
            p, nn = hit((sx * 3, bl(zz) - .12, zz), (-sx, 0, 0))
            if p: box(out, (p.x + sx * .014, p.y, p.z), (.022, .024, .17), ACC)
        for z in (wb, -wb):  # labio del guardabarros
            line([(.375 + .42 * math.sin(a), z + .42 * math.cos(a)) for a in np.linspace(-.12, math.pi + .12, 25 if hi else 13)], .045, PLA if cl else BODY, sx, .008)
        if cl: line([(.52, lerp(wb - .5, -wb + .5, i / 5)) for i in range(6)], .06, PLA, sx, .01)
        # espejo
        mp = (sx * (W2 * .93 + .1), B + .09, S['cowl'] - .3); blob(out, mp, (.105, .068, .06), ACC, 2 if hi else 1); box(out, (mp[0] - sx * .1, mp[1] - .055, mp[2]), (.12, .025, .05), RUB)
        box(out, (mp[0], mp[1], mp[2] - .058), (.15, .09, .012), CHR)
    # líneas de capó y maletero (vistas desde arriba)
    def top_line(P, w, m, off=.002):
        prev = None
        for i, (x, z) in enumerate(P):
            q = P[min(i + 1, len(P) - 1)]; p = P[max(i - 1, 0)]; t = Vector((q[0] - p[0], 0, q[1] - p[1])).normalized(); s = Vector((t.z, 0, -t.x)) * w / 2
            h = [hit((x + e * s.x, 3, z + e * s.z), (0, -1, 0)) for e in (-1, 1)]
            if not h[0][0] or not h[1][0]: prev = None; continue
            cur = [(h[e][0] + h[e][1] * off, h[e][1]) for e in (0, 1)]
            if prev:
                a = [prev[0], prev[1], cur[1], cur[0]]
                if (a[1][0] - a[0][0]).cross(a[3][0] - a[0][0]).y < 0: a = a[::-1]
                for t3 in ((0, 1, 2), (0, 2, 3)): out.tri([tuple(a[x][0]) for x in t3], [tuple(a[x][1]) for x in t3], m)
            prev = cur
    for sx in (-1, 1):
        top_line([(sx * lerp(W2 * .8, W2 * .66, (i / n) ** 2), lerp(S['cowl'] + .06, L2 - .13, i / n)) for i in range(n + 1)], .009, RUB)
        if mk == 'sedan': top_line([(sx * W2 * .74, lerp(S['deck'] - .06, -L2 + .1, i / 4)) for i in range(5)], .009, RUB)
        if hi:  # limpiaparabrisas
            top_line([(sx * .02 + .35 * sx * i / 5 - (.1), S['cowl'] - .1 - .05 * math.sin(i / 5 * 1.4)) for i in range(6)], .016, RUB, .012)
    top_line([(lerp(-W2 * .66, W2 * .66, i / (2 * n)), L2 - .13 - .0 * i) for i in range(2 * n + 1)], .009, RUB)
    if mk == 'suv':
        for sx in (-1, 1): box(out, (sx * W2 * .7, S['roof'] + .012, -.7), (.035, .035, 1.7), CHR)
    if mk in ('suv', 'hatch'):  # alerón sobre la luneta
        box(out, (0, S['roof'] - .085, S['rr'] - .05), (W2 * 1.3, .05, .2), BODY)
    if hi or mk != 'pickup': box(out, (0, S['roof'] + .02, max(S['rr'], S['cp']) + .16), (.035, .06, .16), RUB)
    if mk == 'pickup':  # barra antivuelco
        for sx in (-1, 1): box(out, (sx * (W2 - .24), 1.3, S['deck'] - .28), (.06, .55, .06), RUB)
        box(out, (0, 1.57, S['deck'] - .28), (S['W'] - .42, .06, .06), RUB)
    box(out, (W2 * .55, .27 + .08 * cl, -L2 + .06), (.07, .05, .14), CHR)
    # puerta del piloto (lado izquierdo, +x): piel de la carrocería entre las líneas de la puerta
    for f in [f for f in body.faces if not (f.calc_center_median().x > W2 * .5 and zb < f.calc_center_median().z < zf and f.calc_center_median().y > ys)]: body.faces.remove(f)
    door.bm(body)
    return out, door, (zf, zb)

def box(out, c, s, m):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation(c) @ Matrix.Diagonal((*s, 1)))
    for f in bm.faces: f.material_index = m
    out.bm(bm, True)
def blob(out, c, s, m, sub):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub + 1, radius=1, matrix=Matrix.Translation(c) @ Matrix.Diagonal((*s, 1)))
    for v in bm.verts:  # más cuadrado que una esfera
        d = Vector(((v.co.x - c[0]) / s[0], (v.co.y - c[1]) / s[1], (v.co.z - c[2]) / s[2])); k = 1 / max(.75, max(abs(d.x), abs(d.y), abs(d.z)) ** .5); v.co = Vector(c) + Vector((d.x * k * s[0], d.y * k * s[1], d.z * k * s[2]))
    for f in bm.faces: f.material_index = m; f.smooth = True
    out.bm(bm)

def wheel(hi, style):
    """Rueda centrada, eje x, cara exterior hacia +x y también hacia -x (se usa en ambos lados)."""
    out = Out(); N = 36 if hi else 16; R = .36; hw = .115
    prof = [(-hw, .235), (-hw - .006, .30), (-hw + .012, .342), (-hw + .035, R), (hw - .035, R), (hw - .012, .342), (hw + .006, .30), (hw, .235)] if hi else [(-hw, .235), (-hw, .325), (-hw + .03, R), (hw - .03, R), (hw, .325), (hw, .235)]
    def lathe(P, m, N=N):
        bm = bmesh.new(); rows = [[bm.verts.new((x, r * math.cos(a), r * math.sin(a))) for x, r in P] for a in np.linspace(0, 2 * math.pi, N, endpoint=False)]
        for i in range(N):
            for j in range(len(P) - 1): f = bm.faces.new((rows[i][j], rows[(i + 1) % N][j], rows[(i + 1) % N][j + 1], rows[i][j + 1])); f.material_index = m; f.smooth = True
        out.bm(bm)
    lathe(prof, RUB)
    for s in (-1, 1):
        q = [(s * hw * .98, .238), (s * hw * 1.04, .23), (s * hw * .98, .218), (s * hw * .5, .21)]; lathe(q if s < 0 else q[::-1], CHR)
        q = [(s * hw * .3, .215), (s * hw * .3, .0001)]; lathe(q if s < 0 else q[::-1], RUB, N // 2)
        if hi: q = [(s * hw * .42, .15), (s * hw * .42, .06)]; lathe(q if s < 0 else q[::-1], DARKM, 20)
        q = [(s * hw * .3, .05), (s * hw * .86, .046), (s * hw * .92, .03), (s * hw * .92, .0001)]; lathe(q if s < 0 else q[::-1], CHR, 12 if hi else 6)
        ns = 5
        for i in range(ns):
            for dd in ((-.16, .16) if style == 0 else (0,)):
                a = i / ns * 2 * math.pi; bm = bmesh.new(); wi, wo = (.02, .014) if style == 0 else (.038, .05)
                def pt(r, off, x): return (s * x, r * math.cos(a) - off * math.sin(a), r * math.sin(a) + off * math.cos(a))
                o1 = dd * .22; o2 = dd * .5
                A = [bm.verts.new(pt(.035, o1 - wi, hw * .84)), bm.verts.new(pt(.035, o1 + wi, hw * .84)), bm.verts.new(pt(.222, o2 + wo, hw * .97)), bm.verts.new(pt(.222, o2 - wo, hw * .97))]
                Bk = [bm.verts.new(pt(.035, o1 - wi * 1.5, hw * .5)), bm.verts.new(pt(.035, o1 + wi * 1.5, hw * .5)), bm.verts.new(pt(.222, o2 + wo * 1.4, hw * .62)), bm.verts.new(pt(.222, o2 - wo * 1.4, hw * .62))]
                bm.faces.new(A); bm.faces.new((A[1], Bk[1], Bk[2], A[2])); bm.faces.new((A[3], Bk[3], Bk[0], A[0]))
                bm.normal_update()
                if bm.faces[:][0].normal.x * s < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
                for f in bm.faces: f.material_index = CHR
                out.bm(bm, True)
    return out

def pack(out):
    v = np.array(out.v, np.float32); n = np.array(out.n, np.float32); m = np.repeat(np.array(out.m[::1], np.uint8), 1)
    q = np.round(v * 8000).astype(np.int16); nq = np.round(np.clip(n, -1, 1) * 127).astype(np.int8)
    key = np.concatenate([q.astype(np.int32), nq.astype(np.int32), m[:, None].astype(np.int32)], 1); u, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.reshape(-1)
    b = lambda a: base64.b64encode(a.tobytes()).decode()
    return dict(n=len(u), t=len(inv) // 3, p=b(u[:, :3].astype(np.int16)), q=b(u[:, 3:6].astype(np.int8)), m=b(u[:, 6].astype(np.uint8)), i=b(inv.astype(np.uint16 if len(u) < 65536 else np.uint32)))

if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS = [bpy.data.materials.new('m%d' % i) for i in range(10)]; J = {'v': 1, 'k': 8000, 'autos': {}, 'rueda': {}}; raw = {}
    for mk in SPEC:
        J['autos'][mk] = {}
        for lod in ('hi', 'lo'):
            o, d, dz = build(mk, lod == 'hi'); J['autos'][mk][lod] = pack(o); raw[mk + lod] = o; print(mk, lod, len(o.m) // 3)
            if lod == 'hi': J['autos'][mk]['door'] = pack(d); J['autos'][mk]['dz'] = [round(x, 3) for x in dz]
    for st in (0, 1):
        for lod in ('hi', 'lo'): w = wheel(lod == 'hi', st); J['rueda'][f'{lod}{st}'] = pack(w); print('rueda', lod, st, len(w.m) // 3)
    json.dump(J, open(sys.argv[1], 'w'), separators=(',', ':'))
