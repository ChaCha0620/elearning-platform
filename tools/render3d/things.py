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

def key(s=1, mat='#FFC23D', loc=(0, 0, 0), rot=(0, 0, 0)):
    with at(loc, rot, s):
        torus(.4, .13, (mat, 'gloss'), (0, 0, .95), (90, 0, 0)); capsule((0, 0, .5), (0, 0, -.75), .12, (mat, 'gloss'))
        box(.34, .2, .14, (mat, 'gloss'), (.2, 0, -.62), r=.04); box(.26, .2, .14, (mat, 'gloss'), (.17, 0, -.36), r=.04)

def rocket(s=1, body=W, accent='#FF6B5E', win='#2F86E8', loc=(0, 0, 0), rot=(0, 0, 0), flame=True):
    with at(loc, rot, s):
        lathe(curve_profile([(.0, 2.95), (.3, 2.5), (.56, 1.7), (.6, .95), (.42, .25)][::-1]), body)
        lathe(curve_profile([(.35, 2.4), (.2, 2.72), (.0, 2.99)]), accent, s=(1.03, 1.03, 1.0))
        cyl(.44, .2, '#C9D4E5', (0, 0, .2), b=.05)
        cyl(.27, .1, W, (0, -.54, 1.62), (84, 0, 0), b=.03); cyl(.2, .14, (win, 'gloss'), (0, -.55, 1.62), (84, 0, 0), b=.03)
        for a in (0, 120, 240):
            with at((0, 0, 0), (0, 0, a - 90)): poly(round_pts([(.45, .95), (1.02, .25), (1.0, -.22), (.42, .25)], .12), .15, accent, b=.05)
        if flame: lathe(curve_profile([(.0, -.95), (.2, -.5), (.32, -.12), (.26, .12)]), ('#FFC23D', 'glow')); lathe(curve_profile([(.0, -.62), (.12, -.36), (.18, -.05), (.14, .12)]), (W, 'glow'), s=(1, 1, 1))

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

def toggle(on=True, w=1.3, mat='#8B5CF6', loc=(0, 0, 0), rot=(0, 0, 0), s=1):
    with at(loc, rot, s):
        plate(w, w * .54, mat if on else '#C9D4E5', d=.24, r=w * .27, b=.09); sph(w * .215, W, ((w * .23) * (1 if on else -1), -.13, 0), s=(1, .7, 1))

def bag(s=1, mat='#FFC23D', mark=W, loc=(0, 0, 0), rot=(0, 0, 0), sym='heart'):
    with at(loc, rot, s):
        box(1.3, .74, 1.5, mat, (0, 0, .75), r=.09)
        for sy in (-1, 1): torus(.3, .05, W, (0, sy * .39, 1.45), (90, 0, 0), arc=180)
        if sym == 'heart': heart(.28, mark, (0, -.42, .7), d=.2)
        elif sym: icon(sym, .72, mark, (0, -.42, .72), d=.08)

def carton(w=2, d=1.5, h=1.2, mat='#E9BE86', loc=(0, 0, 0), rot=(0, 0, 0), front=58):
    """打開的紙箱；front 是前面那片蓋子往外翻的角度"""
    with at(loc, rot):
        t = .07
        box(w, d, t, '#D9A868', (0, 0, t / 2), r=.01)
        for sx in (-1, 1): box(t, d, h, mat, (sx * w / 2, 0, h / 2), r=.02); box(w, t, h, mat, (0, sx * d / 2, h / 2), r=.02)
        for sx in (-1, 1): box(t * .8, d * .96, h * .5, '#F2CE9C', (sx * (w / 2 + h * .17), 0, h + h * .16), (0, sx * 46, 0), r=.02)
        f = rad(front); box(w * .96, t * .8, h * .5, '#F2CE9C', (0, -d / 2 - .02 - h * .25 * math.sin(f), h + h * .25 * math.cos(f)), (front, 0, 0), r=.02); box(w * .96, t * .8, h * .5, '#F2CE9C', (0, d / 2 + h * .17, h + h * .16), (-46, 0, 0), r=.02)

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
def nib(s, loc, rot=(0, 0, 0), body=INK, metal_='#E8EDF5'):
    """鋼筆尖，筆尖朝下"""
    with at(loc, rot, s):
        poly(round_pts([(0, 0), (.5, 1.05), (.42, 1.75), (-.42, 1.75), (-.5, 1.05)], .1), .2, (metal_, 'metal'), b=.06); cyl(.11, .26, INK, (0, 0, 1.12), (90, 0, 0), b=.02); box(.035, .24, .85, INK, (0, 0, .52), r=.01)
        cyl(.44, .5, ('#FFC23D', 'gloss'), (0, 0, 1.95), b=.08); cyl(.4, 1.8, (body, 'gloss'), (0, 0, 3.05), b=.12)

def magnifier(s, loc, rot=(0, 0, 0), ring='#FFC23D', handle=INK, lens='#EAF2FF', thin=1):
    with at(loc, rot, s):
        torus(1, .16 * thin, (ring, 'gloss'), rot=(90, 0, 0)); cyl(.94, .07, (lens, 'gloss'), rot=(90, 0, 0), b=.02)
        capsule((0, 0, -1.2), (0, 0, -2.35), .2 * thin, handle); cyl(.24 * thin, .3, ('#DCE4F0', 'metal'), (0, 0, -1.2), b=.05)
