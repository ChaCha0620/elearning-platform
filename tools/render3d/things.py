"""代表物：車削（旋轉）出來的物件、向量圖示立體化，以及六個領域各自的東西"""
from chars import *
from props import _front
from lib import _obj, _mesh
from svgelements import Path, SVG
import re

def lathe(profile, mat, loc=(0, 0, 0), rot=(0, 0, 0), s=1, seg=72, b=0, smooth=True):
    """profile: [(半徑, 高度)…] 由下往上，繞 Z 軸轉一圈"""
    bm = bmesh.new(); rings = []
    for r, z in profile:
        rings.append([bm.verts.new((max(r, 1e-4) * math.cos(2 * math.pi * i / seg), max(r, 1e-4) * math.sin(2 * math.pi * i / seg), z)) for i in range(seg)])
    for A, B in zip(rings, rings[1:]):
        for i in range(seg): bm.faces.new((A[i], A[(i + 1) % seg], B[(i + 1) % seg], B[i]))
    bm.faces.new(list(reversed(rings[0]))); bm.faces.new(rings[-1])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-3); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = _obj(_mesh(bm), mat, loc, rot, s, bevel=b, seg=3, angle=45)
    if not b:
        e = o.modifiers.new('e', 'EDGE_SPLIT'); e.split_angle = rad(50)
    return o

def curve_profile(pts, n=8):
    """把幾個控制點內插成平滑輪廓 (Catmull-Rom)"""
    P = [pts[0]] + list(pts) + [pts[-1]]; out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = (Vector(p) for p in P[i - 1:i + 3])
        for j in range(n):
            t = j / n
            out.append(tuple(.5 * ((2 * p1) + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3)))
    return out + [tuple(pts[-1])]

def icon(name, size, mat, loc=(0, 0, 0), rot=(0, 0, 0), d=.22, b=.035, pack='ph', s=1):
    """把 Phosphor（MIT）或 simple-icons（CC0）的向量圖示推出厚度"""
    f = f'{VENDOR}/@phosphor-icons/core/assets/fill/{name}-fill.svg' if pack == 'ph' else f'{VENDOR}/simple-icons/icons/{name}.svg'
    svg = open(f).read(); vb = [float(x) for x in re.search(r'viewBox="([^"]+)"', svg).group(1).split()]
    cu = bpy.data.curves.new('i', 'CURVE'); cu.dimensions, cu.fill_mode = '2D', 'BOTH'
    k = size / vb[3]
    for dd in re.findall(r'<path[^>]*\sd="([^"]+)"', svg):
        for sub in Path(dd).as_subpaths():
            pts = []
            for seg in Path(sub):
                nm = type(seg).__name__
                if nm == 'Move': continue
                n = 1 if nm in ('Line', 'Close') else max(5, min(20, int(seg.length() / vb[3] * 60)))
                for i in range(n):
                    p = seg.point(i / n); q = ((p.x - vb[2] / 2) * k, -(p.y - vb[3] / 2) * k)
                    if not pts or (abs(q[0] - pts[-1][0]) + abs(q[1] - pts[-1][1])) > 1e-4: pts.append(q)
            if len(pts) > 1 and abs(pts[0][0] - pts[-1][0]) + abs(pts[0][1] - pts[-1][1]) < 1e-4: pts.pop()
            if len(pts) < 3: continue
            sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1); sp.use_cyclic_u = True
            for bp, p in zip(sp.points, pts): bp.co = (*p, 0, 1)
    cu.extrude, cu.bevel_depth, cu.bevel_resolution, cu.offset = d / 2, b, 3, -b * .55
    return _obj(cu, mat, loc, (90 + rot[0], rot[1], rot[2]), s)

# ───────── 工程 ─────────
def atom(R, mat, core, r=.09, loc=(0, 0, 0), rot=(0, 0, 0)):
    with at(loc, rot):
        sph(R * .27, core)
        for a in range(3):
            with at((0, 0, 0), (0, 60 * a, 0)): torus(R, r, mat, rot=(90, 0, 0), s=(1, .38, 1))

def vmark(s, a='#42B883', b='#35495E', loc=(0, 0, 0), rot=(0, 0, 0), d=.5):
    with at(loc, rot, s):
        poly([(-1, .87), (-.6, .87), (0, -.17), (.6, .87), (1, .87), (0, -.87)][::-1], d, a, b=.05)
        poly([(-.6, .87), (-.25, .87), (0, .43), (.25, .87), (.6, .87), (0, -.17)][::-1], d * 1.25, b, b=.05)

def server(n=3, w=1.9, d=1.3, h=.6, body=W, face_='#DDF3EA', led='#3CCB7F', loc=(0, 0, 0), rot=(0, 0, 0), s=1):
    with at(loc, rot, s):
        for i in range(n):
            with at((0, 0, h / 2 + i * h)):
                box(w, d, h - .05, body, r=.1)
                with face(d):
                    ui(0, 0, w - .22, h - .24, face_, r=.09, t=.04)
                    with face(d + .06):
                        dot(-w / 2 + .3, 0, .065, (led, 'glow')); dot(-w / 2 + .5, 0, .065, ('#FFC23D', 'glow'))
                        for k in range(5): ui(w / 2 - .32 - k * .13, 0, .055, h - .36, '#9FB6C9', t=.03)

def padlock(s=1, body='#FFC23D', shackle='#E6ECF5', loc=(0, 0, 0), rot=(0, 0, 0), open_=False):
    with at(loc, rot, s):
        plate(1.5, 1.22, (body, 'gloss'), (0, 0, .61), d=.62, r=.26, b=.13)
        with at((0, 0, 1.12 + (.22 if open_ else 0)), (0, 0, 35 if open_ else 0)):
            tube([(-.44, 0, 0), (-.44, 0, .42)] + [(-.44 * math.cos(rad(a)), 0, .42 + .44 * math.sin(rad(a))) for a in range(12, 180, 12)] + [(.44, 0, .42), (.44, 0, .18 if open_ else 0)], .12, (shackle, 'metal'), caps=False)
        with at((0, -.34, .68)): cyl(.15, .08, INK, rot=(90, 0, 0), b=.02); box(.11, .08, .32, INK, (0, 0, -.2), r=.03)

def key(s=1, mat='#FFC23D', loc=(0, 0, 0), rot=(0, 0, 0)):
    with at(loc, rot, s):
        torus(.4, .13, (mat, 'gloss'), (0, 0, .95), (90, 0, 0)); capsule((0, 0, .5), (0, 0, -.75), .12, (mat, 'gloss'))
        box(.34, .2, .14, (mat, 'gloss'), (.2, 0, -.62), r=.04); box(.26, .2, .14, (mat, 'gloss'), (.17, 0, -.36), r=.04)

def container(w, d, h, mat, loc=(0, 0, 0), rot=(0, 0, 0)):
    with at(loc, rot):
        box(w, d, h, mat, r=.05)
        n = max(3, int(w / .17))
        for i in range(n): box(.06, d + .05, h * .74, mat, ((i + .5) / n * (w * .88) - w * .44, 0, 0), r=.02)

def whale(s=1, mat='#2F86E8', loc=(0, 0, 0), rot=(0, 0, 0)):
    with at(loc, rot, s):
        m = patched(mat, '#EAF4FF', [(-.35, -.25, -.62, 1.7, 1.25, .56)], soft=.02)
        P = [(-1.55, .0, .0, .62, .78, .6), (-1.05, 0, .06, .82, .9, .74), (-.45, 0, .06, .9, .9, .76), (.15, 0, .02, .85, .8, .66), (.7, 0, .02, .72, .62, .52), (1.15, 0, .12, .55, .46, .4), (1.5, 0, .32, .4, .34, .32), (1.76, 0, .58, .28, .25, .28), (1.92, 0, .86, .2, .19, .24)]
        blob(P, m, voxel=.045, it=16)
        blob([(2.02, .36, 1.18, .26, .46, .1, -20, -26, -24), (2.02, -.36, 1.18, .26, .46, .1, 20, -26, 24), (1.97, 0, 1.06, .2, .2, .12)], mat, voxel=.035, it=8)
        blob([(-.45, -.98, -.2, .46, .3, .11, 30, 22, -18)], mat, it=5)
        sph(.095, (INK, 'gloss'), (-1.42, -.74, .16)); sph(.03, (W, 'glow'), (-1.45, -.83, .2)); tube([(-1.98, -.42, -.1), (-1.72, -.66, -.2), (-1.42, -.76, -.14)], .03, INK, smooth=True)

def panda(s=1, loc=(0, 0, 0), rot=(0, 0, 0)):
    K = '#20242F'
    with at(loc, rot, s):
        blob([(0, 0, .78, .82, .7, .78)], W); blob([(0, .02, 1.28, .74, .6, .34)], K)
        for sx in (-1, 1):
            blob([(sx * .5, -.55, .24, .3, .42, .26)], K, it=4); sph(.17, '#E9EDF3', (sx * .52, -.93, .27), s=(1, .4, 1))
            blob([(sx * .66, -.35, 1.05, .24, .24, .3), (sx * .5, -.6, .86, .22, .22, .22)], K, it=5)
        with at((0, -.08, 2.05)):
            blob([(0, 0, 0, 1.0, .82, .8), (0, -.5, -.22, .46, .4, .3)], W, it=8)
            for sx in (-1, 1):
                blob([(sx * .74, .05, .66, .28, .2, .28)], K, it=4); blob([(sx * .4, -.72, .06, .22, .12, .27, 0, sx * 26, 0)], K, it=4)
                sph(.085, (W, 'gloss'), (sx * .37, -.845, .08)); sph(.05, (K, 'gloss'), (sx * .36, -.905, .08))
            blob([(0, -.9, -.14, .13, .07, .08)], K, voxel=.02, it=3); tube([(-.12, -.88, -.3), (0, -.91, -.36), (.12, -.88, -.3)], .024, K, smooth=True)

def snake(s=1, a='#3B82F6', b='#FFC23D', loc=(0, 0, 0), rot=(0, 0, 0)):
    """盤起來的蛇：兩色，呼應 Python"""
    with at(loc, rot, s):
        n = 60; pts = [((1.05 - .32 * t) * math.cos(t * 13.2 + 1.2), (1.05 - .32 * t) * math.sin(t * 13.2 + 1.2), .26 + t * .95) for t in (i / n for i in range(n + 1))]
        k = n // 2
        tube(pts[:k + 1], .27, a, radii=[.09 + .18 * min(1, i / 12) for i in range(k + 1)], caps=False); tube(pts[k:], .27, b, caps=False)
        e = Vector(pts[-1])
        tube([tuple(e), (e.x * .6 - .1, e.y - .5, 1.7), (.0, -.55, 2.1), (.0, -.78, 2.42)], .27, b, smooth=True)
        blob([(0, -.98, 2.52, .44, .5, .34), (0, -1.3, 2.44, .32, .28, .22)], b, it=6)
        for sx in (-1, 1): sph(.13, W, (sx * .25, -1.18, 2.76)); sph(.075, (INK, 'gloss'), (sx * .26, -1.275, 2.78))
        tube([(0, -1.5, 2.36), (0, -1.78, 2.3)], .03, '#FF6B5E'); tube([(0, -1.78, 2.3), (.09, -1.93, 2.32)], .025, '#FF6B5E'); tube([(0, -1.78, 2.3), (-.09, -1.93, 2.32)], .025, '#FF6B5E')

def robot(s=1, body=W, accent='#4A55E8', glow='#5CE1FF', loc=(0, 0, 0), rot=(0, 0, 0), wave=True, legs=True, happy=True):
    with at(loc, rot, s):
        box(1.0, .8, .86, body, (0, 0, .92), r=.24); plate(.56, .3, accent, (0, -.42, .98), d=.08, r=.1); sph(.07, (glow, 'glow'), (-.12, -.48, .98)); sph(.07, ('#FFC23D', 'glow'), (.12, -.48, .98))
        if legs:
            for sx in (-1, 1): capsule((sx * .26, 0, .5), (sx * .26, 0, .24), .13, '#AFBBD0'); blob([(sx * .27, -.08, .12, .22, .3, .13)], accent, it=4)
        for sx in (-1, 1):
            h = (sx * .98, -.2, 1.72) if (wave and sx > 0) else (sx * .86, -.24, .68)
            tube([(sx * .5, 0, 1.14), (sx * .8, -.05, 1.14 if h[2] > 1 else .96), h], .1, '#AFBBD0', smooth=True); sph(.17, accent, h)
        cyl(.16, .2, '#AFBBD0', (0, 0, 1.42), b=.03)
        with at((0, 0, 2.02), (-2, 3, 0)):
            box(1.62, 1.16, 1.06, body, r=.34); plate(1.26, .7, INK, (0, -.56, 0), d=.12, r=.26)
            for sx in (-1, 1):
                if happy: tube([(sx * .3 - .13, -.64, -.02), (sx * .3, -.64, .12), (sx * .3 + .13, -.64, -.02)], .042, (glow, 'glow'), smooth=True)
                else: sph(.105, (glow, 'glow'), (sx * .3, -.62, .04), s=(1, .4, 1.3))
                cyl(.2, .16, accent, (sx * .86, 0, 0), (0, 90, 0), b=.05)
            capsule((0, 0, .5), (0, 0, .82), .04, '#AFBBD0'); sph(.12, ('#FF7A59', 'gloss'), (0, 0, .92))

def rocket(s=1, body=W, accent='#FF6B5E', win='#2F86E8', loc=(0, 0, 0), rot=(0, 0, 0), flame=True):
    with at(loc, rot, s):
        lathe(curve_profile([(.0, 2.95), (.3, 2.5), (.56, 1.7), (.6, .95), (.42, .25)][::-1]), body)
        lathe(curve_profile([(.35, 2.4), (.2, 2.72), (.0, 2.99)]), accent, s=(1.03, 1.03, 1.0))
        cyl(.44, .2, '#C9D4E5', (0, 0, .2), b=.05)
        cyl(.27, .1, W, (0, -.54, 1.62), (84, 0, 0), b=.03); cyl(.2, .14, (win, 'gloss'), (0, -.55, 1.62), (84, 0, 0), b=.03)
        for a in (0, 120, 240):
            with at((0, 0, 0), (0, 0, a - 90)): poly(round_pts([(.45, .95), (1.02, .25), (1.0, -.22), (.42, .25)], .12), .15, accent, b=.05)
        if flame: lathe(curve_profile([(.0, -.95), (.2, -.5), (.32, -.12), (.26, .12)]), ('#FFC23D', 'glow')); lathe(curve_profile([(.0, -.62), (.12, -.36), (.18, -.05), (.14, .12)]), (W, 'glow'), s=(1, 1, 1))

def gauge(R, needle=62, loc=(0, 0, 0), rot=(0, 0, 0), cols=('#FF6B5E', '#FFC23D', '#3CCB7F'), body=W):
    with at(loc, rot):
        pts = [(R * math.cos(rad(a)), R * math.sin(rad(a))) for a in range(-14, 195, 6)]
        poly(round_pts([(-R * 1.02, -R * .34)] and pts, .02, 2), .3, body, b=.09)
        for i, c in enumerate(cols): 
            with at((0, -.2, 0)): tube([(R * .76 * math.cos(rad(a)), 0, R * .76 * math.sin(rad(a))) for a in range(176 - 58 * i - 52, 177 - 58 * i, 4)][::-1], R * .085, c)
        with at((0, -.27, 0), (0, -needle, 0)): poly(round_pts([(-.09, -.1), (.09, -.1), (.025, R * .62), (-.025, R * .62)], .02, 3), .08, INK, b=.02)
        cyl(R * .14, .2, INK, (0, -.24, 0), (90, 0, 0), b=.05)

# ───────── 設計 ─────────
def swatches(cols, loc=(0, 0, 0), rot=(0, 0, 0), w=.62, h=2.1, spread=19, s=1):
    with at(loc, rot, s):
        n = len(cols)
        for i, c in enumerate(cols):
            with at((0, .07 * i, 0), (0, spread * (i - (n - 1) / 2), 0)):
                plate(w, h, W, (0, 0, h * .42), d=.06, r=.1, b=.018)
                with face(.06): ui(0, h * .42 + .22, w - .1, h - .58, c, r=.07, t=.03, b=.01); lines(-w * .34, h * .42 - h / 2 + .24, w * .6, 1, '#C3CFE0', h=.06)
        cyl(.1, .5, ('#DCE4F0', 'metal'), (0, .12, 0), (90, 0, 0), b=.03)

def brush(l=2.2, mat='#F0568F', paint='#FFC23D', loc=(0, 0, 0), rot=(0, 0, 0), s=1):
    with at(loc, rot, s):
        lathe(curve_profile([(.05, l + .75), (.12, l + .3), (.16, .95), (.12, .62)][::-1]), (mat, 'gloss')); cyl(.15, .42, ('#DCE4F0', 'metal'), (0, 0, .46), b=.03)
        lathe(curve_profile([(.0, -.42), (.1, -.24), (.18, .0), (.15, .28)]), paint)

def palette(cols, s=1, loc=(0, 0, 0), rot=(0, 0, 0), wood='#F3D6A8'):
    with at(loc, rot, s):
        P = curve_profile([(-1.5, 0), (-1.1, .95), (0, 1.2), (1.15, .92), (1.52, .1), (1.0, -.55), (.42, -.42), (.1, -.92), (-.7, -.95), (-1.35, -.6), (-1.5, 0)], 6)[:-1]
        poly(P[::-1], .18, wood, b=.06)
        for (x, z), c in zip(((-.95, .12), (-.62, .68), (.02, .84), (.66, .62), (1.06, .12)), cols): blob([(x, -.13, z, .23, .12, .21)], (c, 'gloss'), it=4)
        cyl(.2, .06, '#C9A873', (-.42, -.09, -.42), (90, 0, 0), b=.02)

def sticky(w, mat, loc=(0, 0, 0), rot=(0, 0, 0), n=2, ink='#8A6A1A'):
    with at(loc, rot):
        plate(w, w, mat, d=.05, r=.05, b=.015)
        if n:
            with face(.05): lines(-w * .34, w * .2, w * .68, n, ink, h=w * .07, gap=w * .19)

def bulb(s=1, glow='#FFC23D', loc=(0, 0, 0), rot=(0, 0, 0)):
    with at(loc, rot, s):
        lathe(curve_profile([(.32, .62), (.38, .85), (.72, 1.35), (.8, 1.72), (.72, 2.1), (.45, 2.42), (.2, 2.52), (.0, 2.54)]), (glow, 'gloss'))
        for i in range(3): torus(.33 - .02 * i, .085, ('#C9D4E5', 'metal'), (0, 0, .55 - i * .16))
        cyl(.3, .5, '#AFBBD0', (0, 0, .38), b=.06); sph(.17, INK, (0, 0, .1), s=(1, 1, .6))
        for a in range(-60, 61, 30):
            with at((0, 0, 1.7), (0, a, 0)): capsule((0, 0, 1.12), (0, 0, 1.36), .055, glow)

def stopwatch(R=1.1, mat='#8B5CF6', loc=(0, 0, 0), rot=(0, 0, 0), arc=250):
    with at(loc, rot):
        cyl(R, .42, mat, rot=(90, 0, 0), b=.1); cyl(R * .82, .46, W, rot=(90, 0, 0), b=.04)
        cyl(.16, .24, mat, (0, 0, R + .1), b=.04); cyl(.25, .16, INK, (0, 0, R + .28), b=.05)
        with at((0, -.25, 0)):
            tube([(R * .6 * math.sin(rad(a)), 0, R * .6 * math.cos(rad(a))) for a in range(0, arc + 1, 5)], .085, '#FFC23D')
            capsule((0, -.05, 0), (R * .42 * math.sin(rad(arc)), -.05, R * .42 * math.cos(rad(arc))), .055, INK); sph(.11, INK, (0, -.05, 0))

def toggle(on=True, w=1.3, mat='#8B5CF6', loc=(0, 0, 0), rot=(0, 0, 0), s=1):
    with at(loc, rot, s):
        plate(w, w * .54, mat if on else '#C9D4E5', d=.24, r=w * .27, b=.09); sph(w * .215, W, ((w * .23) * (1 if on else -1), -.13, 0), s=(1, .7, 1))

def slider(v, w=2, mat='#8B5CF6', loc=(0, 0, 0), rot=(0, 0, 0)):
    with at(loc, rot):
        capsule((-w / 2, 0, 0), (w / 2, 0, 0), .09, '#D9E1EE'); capsule((-w / 2, -.02, 0), (-w / 2 + w * v, -.02, 0), .095, mat); sph(.22, W, (-w / 2 + w * v, -.05, 0)); torus(.2, .05, mat, (-w / 2 + w * v, -.12, 0), (90, 0, 0))

def book(w, h, d, cover, loc=(0, 0, 0), rot=(0, 0, 0), page='#FFF9EE'):
    """站著的書，封面朝鏡頭，書背在左"""
    with at(loc, rot):
        box(w - .06, d - .1, h - .12, page, (.02, 0, h / 2), r=.02)
        plate(w, h, cover, (0, -d / 2, h / 2), d=.07, r=.06, b=.02); plate(w, h, cover, (0, d / 2, h / 2), d=.07, r=.06, b=.02)
        box(.09, d + .06, h, cover, (-w / 2 + .03, 0, h / 2), r=.04)

def poster(w, h, bg, loc=(0, 0, 0), rot=(0, 0, 0), kind=0, a='#FFC23D', b='#2F86E8', ink=INK):
    with at(loc, rot):
        plate(w, h, bg, d=.07, r=.05, b=.02)
        with face(.07):
            if kind == 0: dot(w * .12, h * .14, w * .3, a, t=.05); ui(-w * .2, -h * .02, w * .42, w * .42, b, r=.03, t=.09); lines(-w * .38, -h * .3, w * .72, 3, ink, h=h * .035, gap=h * .065)
            elif kind == 1: 
                for i in range(4): ui(-w * .33 + i * w * .22, h * .1, w * .13, h * (.28 + .12 * i), (a, b, '#FF7A59', ink)[i], r=.02, t=.05)
                lines(-w * .38, -h * .32, w * .6, 2, ink, h=h * .04, gap=h * .08)
            else: text('Aa', w * .62, ink, (0, -_front[-1] - .03, h * .08), d=.06, b=.012, font='Inter-Black.otf'); lines(-w * .3, -h * .28, w * .6, 2, a, h=h * .04, gap=h * .08)

def mug(s=1, mat=W, band='#F0568F', loc=(0, 0, 0), rot=(0, 0, 0), drink='#7A4A2B'):
    with at(loc, rot, s):
        lathe([(.42, .0), (.5, .06), (.53, 1.05), (.5, 1.1), (.46, 1.05), (.45, .9), (.0, .9)], mat, b=.02); cyl(.45, .04, (drink, 'gloss'), (0, 0, .93), b=.005)
        cyl(.545, .3, band, (0, 0, .5), b=.02); torus(.28, .075, mat, (.62, 0, .55), (90, 0, 0), s=(1, 1.12, 1))

def bag(s=1, mat='#FFC23D', mark=W, loc=(0, 0, 0), rot=(0, 0, 0), sym='heart'):
    with at(loc, rot, s):
        box(1.3, .74, 1.5, mat, (0, 0, .75), r=.09)
        for sy in (-1, 1): torus(.3, .05, W, (0, sy * .39, 1.45), (90, 0, 0), arc=180)
        if sym == 'heart': heart(.28, mark, (0, -.42, .7), d=.2)
        elif sym: icon(sym, .72, mark, (0, -.42, .72), d=.08)

def card_pay(w=1.6, mat='#6C5CE7', loc=(0, 0, 0), rot=(0, 0, 0)):
    with at(loc, rot):
        plate(w, w * .63, (mat, 'gloss'), d=.08, r=.13)
        with face(.08): ui(-w * .3, w * .1, w * .17, w * .13, '#FFD98A', r=.04); lines(-w * .38, -w * .12, w * .72, 2, '#FFFFFF', h=w * .045, gap=w * .1)

def coin(r=.42, mat='#FFC23D', loc=(0, 0, 0), rot=(0, 0, 0), t='$'):
    with at(loc, rot):
        cyl(r, .14, (mat, 'gloss'), rot=(90, 0, 0), b=.045); torus(r * .8, .028, ('#E09A12', 'gloss'), (0, -.075, 0), (90, 0, 0))
        if t: text(t, r * 1.2, ('#C97F06', 'gloss'), (0, -.08, 0), d=.05, b=.012, font='Inter-Black.otf')

def carton(w=2, d=1.5, h=1.2, mat='#E9BE86', loc=(0, 0, 0), rot=(0, 0, 0)):
    """打開的紙箱"""
    with at(loc, rot):
        t = .07
        box(w, d, t, '#D9A868', (0, 0, t / 2), r=.01)
        for sx in (-1, 1): box(t, d, h, mat, (sx * w / 2, 0, h / 2), r=.02); box(w, t, h, mat, (0, sx * d / 2, h / 2), r=.02)
        for sx in (-1, 1): box(t * .8, d * .96, h * .5, '#F2CE9C', (sx * (w / 2 + h * .17), 0, h + h * .16), (0, sx * 46, 0), r=.02)
        box(w * .96, t * .8, h * .5, '#F2CE9C', (0, -d / 2 - h * .19, h + h * .12), (58, 0, 0), r=.02); box(w * .96, t * .8, h * .5, '#F2CE9C', (0, d / 2 + h * .17, h + h * .16), (-46, 0, 0), r=.02)

def plant(s=1, pot='#FF7A59', leaf='#12A078', loc=(0, 0, 0), rot=(0, 0, 0), n=3):
    with at(loc, rot, s):
        lathe([(.4, 0), (.46, .03), (.6, .8), (.68, .82), (.68, 1.0), (.58, 1.0), (.55, .9), (0, .9)], pot, b=.025); cyl(.55, .05, '#6B4A33', (0, 0, .9), b=.01)
        tube([(0, 0, .85), (.03, 0, 1.6), (0, 0, 2.3 if n > 2 else 1.75)], .065, leaf, smooth=True)
        L = [(-.42, 1.62, -52), (.45, 1.95, 50), (-.36, 2.35, -38)][:n] + ([(.05, 2.66, 6)] if n > 2 else [(.36, 1.86, 40)])
        for x, z, a in L: blob([(x, -.04, z, .2, .08, .42, 0, a, 0)], leaf, voxel=.025, it=4)

def compass(R=1.2, mat='#F59E0B', loc=(0, 0, 0), rot=(0, 0, 0), a=32):
    with at(loc, rot):
        cyl(R, .34, (mat, 'gloss'), rot=(90, 0, 0), b=.1); cyl(R * .82, .38, W, rot=(90, 0, 0), b=.04); torus(.2, .07, ('#DCE4F0', 'metal'), (0, 0, R + .16), (90, 0, 0))
        for i in range(8): 
            with at((0, -.2, 0), (0, 45 * i, 0)): box(.05, .04, .16 if i % 2 else .24, '#9AA9BF', (0, 0, R * .66), r=.012)
        with at((0, -.26, 0), (0, a, 0)):
            poly([(-.17, 0), (.17, 0), (0, R * .56)], .1, '#FF6B5E', b=.03); poly([(.17, 0), (-.17, 0), (0, -R * .56)], .1, '#2B3A55', b=.03)
        sph(.09, W, (0, -.34, 0))

def clipboard(w=2, h=2.7, mat='#F59E0B', loc=(0, 0, 0), rot=(0, 0, 0), done=2, ticks='#17A673', rows=4):
    with at(loc, rot):
        plate(w, h, mat, d=.16, r=.2)
        with face(.16):
            ui(0, -.08, w - .3, h - .5, W, r=.1, t=.05)
            with face(.24):
                for i in range(rows):
                    z = h / 2 - .72 - i * (h - 1.0) / rows
                    ui(-w * .28, z, .26, .26, ticks if i < done else '#DDE5F0', r=.07)
                    if i < done: check(.17, W, (-w * .28, -_front[-1] - .085, z), r=.18)
                    lines(-w * .14, z, w * (.46 if i % 2 else .54), 1, '#C3CFE0', h=.1)
        plate(.8, .3, ('#DCE4F0', 'metal'), (0, -.12, h / 2 - .04), d=.2, r=.1)

def calendar(w=2.6, h=2.3, mat='#2F86E8', cells=(), loc=(0, 0, 0), rot=(0, 0, 0), cols=5, rows=3):
    with at(loc, rot):
        plate(w, h, W, d=.2, r=.22)
        with face(.2):
            ui(0, h / 2 - .3, w - .14, .44, mat, r=.15, t=.07)
            cw, ch = (w - .34) / cols, (h - .86) / rows
            for i in range(cols):
                for j in range(rows):
                    c = dict(((a, b), q) for a, b, q in cells).get((i, j))
                    ui(-(w - .34) / 2 + cw * (i + .5), h / 2 - .66 - ch * (j + .5), cw * .82, ch * .78, c or '#EAF0F8', r=.08, t=.1 if c else .04)
        for sx in (-1, 1): capsule((sx * w * .26, 0, h / 2 - .06), (sx * w * .26, 0, h / 2 + .22), .07, INK)

def pin(s=1, mat='#FF6B5E', loc=(0, 0, 0), rot=(0, 0, 0)):
    with at(loc, rot, s):
        lathe(curve_profile([(.0, .0), (.16, .4), (.46, .9), (.6, 1.3), (.585, 1.52), (.47, 1.78), (.27, 1.93), (.0, 1.98)]), (mat, 'gloss')); sph(.27, W, (0, -.46, 1.4), s=(1, .62, 1))

def megaphone(s=1, mat='#FF6B5E', loc=(0, 0, 0), rot=(0, 0, 0)):
    with at(loc, rot, s):
        with at((0, 0, 0), (0, 90, 0)): lathe([(.26, -.7), (.3, -.66), (.36, -.1), (.86, .95), (.92, 1.0), (.86, 1.05), (.78, .98), (.0, .3)], (mat, 'gloss')); cyl(.33, .42, W, (0, 0, -.82), b=.07); torus(.88, .06, W, (0, 0, 1.0))
        box(.22, .24, .6, W, (-.42, 0, -.5), (0, 14, 0), r=.07)
        for i, r in enumerate((.35, .62)): torus(r, .055, '#FFC23D', (1.12, 0, 0), (90, 40, 0), arc=80)

def trophy(s=1, mat='#FFC23D', loc=(0, 0, 0), rot=(0, 0, 0), base=INK):
    with at(loc, rot, s):
        cyl(.62, .3, base, (0, 0, .15), b=.06); cyl(.44, .16, base, (0, 0, .36), b=.05)
        lathe(curve_profile([(.34, .44), (.12, .62), (.13, .92), (.5, 1.2), (.74, 1.75), (.78, 2.2), (.7, 2.2), (.66, 1.8), (.4, 1.35), (.0, 1.25)], 6), (mat, 'gloss'))
        for sx in (-1, 1): torus(.33, .07, (mat, 'gloss'), (sx * .82, 0, 1.75), (90, 0, 0), s=(.85, 1.1, 1))
        poly(round_pts(star_pts(.27, .13), .03), .12, W, (0, -.72, 1.78), (-8, 0, 0), b=.03)

def tray(w, d, mat, loc=(0, 0, 0), rot=(0, 0, 0), h=.24):
    with at(loc, rot):
        with at((0, 0, h / 2), (90, 0, 0)): plate(w, d, mat, d=h, r=.28, b=.08)
def pedestal(r, h, mat, loc=(0, 0, 0)): cyl(r, h, mat, (loc[0], loc[1], loc[2] + h / 2), b=.09, seg=96)
def screen(w, h, frame=INK, inner='#F5F8FD', loc=(0, 0, 0), rot=(0, 0, 0), stand=True):
    """桌上型螢幕；with screen(...) 內用 ui()，z=0 是螢幕中央"""
    @contextmanager
    def go():
        with at(loc, rot):
            if stand: cyl(.72, .12, '#DCE4F0', (0, .12, .06), b=.04); cyl(.14, .9, '#C9D4E5', (0, .16, .5), b=.02)
            with at((0, 0, (.62 if stand else 0) + h / 2)):
                plate(w, h, frame, d=.2, r=.22, b=.07)
                with face(.2):
                    ui(0, 0, w - .2, h - .2, inner, r=.15, t=.03, b=.01)
                    with face(.25): yield
    return go()
def bars(x, z, hs, cols, w=.24, gap=.36):
    for i, h in enumerate(hs): ui(x + i * gap, z + h / 2, w, h, cols[i % len(cols)], r=.05, t=.1)
def donut(x, z, R, parts, r=.1):
    a = 90
    for f, c in parts:
        n = max(3, int(f * 40)); y = -_front[-1] - .05
        tube([(x + R * math.cos(rad(a - 360 * f * i / n)), y, z + R * math.sin(rad(a - 360 * f * i / n))) for i in range(n + 1)], r, c, caps=False); a -= 360 * f
def avatar(x, z, r, mat, up=0, skin='#FFD0A0'):
    dot(x, z, r, mat, up=up); y = -_front[-1] - .08 - up
    sph(r * .36, skin, (x, y, z + r * .2), s=(1, .4, 1)); blob([(x, y + .01, z - r * .5, r * .56, .03, r * .34)], W, voxel=.02, it=2)
