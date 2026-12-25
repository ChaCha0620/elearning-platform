"""Logo 的貓。身體與頭用距離函數（SDF）平滑接合，再依位置上色：側分的黑花紋、眼線、耳內、眼珠。"""
import numpy as np
from skimage.measure import marching_cubes

from props import *
from lib import _obj

WHITE, BLACK, PINK, LINE = '#FBFAF8', '#1D2330', '#EFA9A6', '#151A24'
rgb = lambda h: np.array(lin(h)[:3], np.float32)

# ───────── 距離函數 ─────────
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def V(*a): return np.array(a, np.float32)
def euler(rx=0, ry=0, rz=0):
    return np.array(Matrix.Rotation(rad(rz), 3, 'Z') @ Matrix.Rotation(rad(ry), 3, 'Y') @ Matrix.Rotation(rad(rx), 3, 'X'), np.float32)
def ell(P, c, r, rot=None):
    q = P - V(*c)
    if rot: q = q @ euler(*rot)
    r = V(*r); a = np.linalg.norm(q / r, axis=-1); b = np.linalg.norm(q / (r * r), axis=-1)
    return a * (a - 1) / np.maximum(b, 1e-6)
def cone(P, a, b, ra, rb):
    a, b = V(*a), V(*b); ab = b - a; t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1)
    return np.linalg.norm(P - a - t[..., None] * ab, axis=-1) - (ra + (rb - ra) * t)
def chain(P, pts, radii, k=.02):
    d = None
    for i in range(len(pts) - 1): c = cone(P, pts[i], pts[i + 1], radii[i], radii[i + 1]); d = c if d is None else smin(d, c, k)
    return d
def union(k, *ds):
    d = ds[0]
    for e in ds[1:]: d = smin(d, e, k)
    return d

def solid(f, lo, hi, voxel, color, kind='clay', sss=.0, loc=(0, 0, 0), rot=(0, 0, 0), s=1):
    """把距離函數變成網格；color(P) 給每個頂點的顏色"""
    ax = [np.arange(a, b + voxel, voxel, dtype=np.float32) for a, b in zip(lo, hi)]
    P = np.stack(np.meshgrid(*ax, indexing='ij'), -1)
    D = np.concatenate([f(p) for p in np.array_split(P, max(1, P.shape[0] // 24))])
    v, faces, _, _ = marching_cubes(D, 0, spacing=(voxel,) * 3)
    v = (v + V(*lo)).astype(np.float32)
    me = bpy.data.meshes.new('m'); me.from_pydata(v.tolist(), [], faces[:, ::-1].tolist())
    c = np.concatenate([color(v), np.ones((len(v), 1), np.float32)], 1).astype(np.float32)
    me.attributes.new('c', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', c.ravel())
    m = M('#FFFFFF', kind).copy(); N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']
    a = N.new('ShaderNodeAttribute'); a.attribute_name = 'c'; L.new(a.outputs['Color'], b.inputs['Base Color'])
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (.1, .06, .05); b.inputs['Subsurface Scale'].default_value = .5
    return _obj(me, m, loc, rot, s)

def mix(a, b, t): return a + (b - a) * t[..., None]

# ───────── 頭 ─────────
EYE = dict(x=.335, z=.06, tilt=13, w=.225, up=.128, low=.15)

def ear_frame(sx):
    base, tip = V(sx * .50, .06, .50), V(sx * .70, .10, 1.36)
    a = (tip - base) / np.linalg.norm(tip - base); f = V(sx * .30, -1, .10); f = f - (f @ a) * a; f /= np.linalg.norm(f)
    return base, a, np.cross(a, f), f, float(np.linalg.norm(tip - base))
def ear(P, sx, grow=0, shift=0, flat=2.0):
    """耳朵：三角形、前面凹進去"""
    b, a, u, f, h = ear_frame(sx); q = P - b; t = q @ a; x = q @ u; y = q @ f - shift
    k = np.clip(t / h, 0, 1); r = (.36 * (1 - k ** 1.35) + .045) + grow
    return (np.sqrt(x * x + (y * flat) ** 2 + np.maximum(0, t - h) ** 2 * 4 + np.maximum(0, -t) ** 2) - r) * .55

def eye_frame(sx):
    f = V(sx * .36, -.93, .05); f /= np.linalg.norm(f); r = np.cross(f, V(0, 0, 1)); r /= np.linalg.norm(r); u = np.cross(r, f)
    if r[0] < 0: r = -r
    t = rad(EYE['tilt']) * sx; return f, r * math.cos(t) + u * math.sin(t), u * math.cos(t) - r * math.sin(t)
def almond(P, sx, up, low, w=None):
    """杏仁形的眼眶；負值在裡面"""
    w = w or EYE['w']; f, r, u = eye_frame(sx); q = P - V(sx * EYE['x'], -.7, EYE['z']); a, b = q @ r, q @ u
    a = a - sx * .02
    R1, R2 = (w * w + up * up) / (2 * up), (w * w + low * low) / (2 * low)
    return np.maximum(np.hypot(a, b + R1 - up) - R1, np.hypot(a, b - R2 + low) - R2), a * sx, b

def skull(P):
    d = union(.16, ell(P, (0, .10, .10), (.80, .74, .70)), ell(P, (.40, -.16, -.16), (.42, .42, .36)), ell(P, (-.40, -.16, -.16), (.42, .42, .36)))
    d = smin(d, cone(P, (0, -.42, .18), (0, -.86, -.17), .23, .13), .16)               # 鼻樑
    d = smin(d, ell(P, (0, -.66, -.30), (.33, .30, .22)), .12)                          # 口鼻
    d = union(.05, d, ell(P, (.135, -.84, -.29), (.17, .15, .13)), ell(P, (-.135, -.84, -.29), (.17, .15, .13)))
    d = smin(d, ell(P, (0, -.76, -.46), (.14, .13, .09)), .07)                          # 下巴
    for sx in (-1, 1):
        d = smin(d, ell(P, (sx * .33, -.50, .30), (.27, .17, .10), (0, sx * -8, 0)), .10)      # 眉骨
        d = smin(d, ell(P, (sx * .66, .0, -.30), (.20, .26, .17), (0, sx * 28, 0)), .12)        # 臉頰的毛
        d = smin(d, smax(ear(P, sx), -ear(P, sx, -.075, .125, 2.6), .03), .09)
    return d

HAIR = 'A'
def hair(P):
    """側分的黑花紋：分線在左邊，往右蓋過耳朵；1 是黑色"""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    if HAIR == 'A': line = np.interp(x, [-1.1, -.34, -.24, -.17, -.05, .12, .32, .55, .74, .95, 1.2], [1.2, 1.1, .86, .72, .61, .51, .44, .33, .15, -.14, -.3]).astype(np.float32)
    else: line = np.interp(x, [-1.1, -.78, -.52, -.30, -.17, -.05, .12, .32, .55, .74, .95, 1.2], [-.1, .12, .37, .56, .68, .60, .50, .43, .32, .14, -.14, -.3]).astype(np.float32)
    k = step(-.022, .022, z - line + .10 * np.clip(y, -1, 1))
    b, a, u, f, h = ear_frame(-1); q = P - b; t = q @ a
    if HAIR == 'A': return np.clip(k - step(-.02, .10, t) * step(-.05, .0, -(ear(P, -1) - .12)), 0, 1)
    return k

def cat_head(eyes='open', loc=(0, 0, 0), rot=(0, 0, 0), s=1, look=(0, 0), iris='#F0A81E', glasses=None, voxel=.016):
    """臉朝 -Y。eyes: open 看著前方、happy 笑瞇、sleep 閉著；look：視線往（右, 上）偏幾度"""
    up, low = EYE['up'], EYE['low']; is_open = eyes == 'open'
    def f(P):
        d = skull(P)
        if is_open:
            for sx in (-1, 1):
                a, _, _ = almond(P, sx, up, low); fr, _, _ = eye_frame(sx); depth = (P - V(sx * EYE['x'], -.7, EYE['z'])) @ fr
                d = smax(d, -np.maximum(a, -.26 - depth), .022)
        return d
    def color(P):
        c = np.broadcast_to(rgb(WHITE), P.shape).copy()
        for sx in (-1, 1):
            inner = step(.012, -.02, ear(P, sx, -.075, .125, 2.6)) * step(.02, .12, (P - ear_frame(sx)[0]) @ ear_frame(sx)[1])
            c = mix(c, rgb(BLACK), hair(P)) if sx == -1 else c
            c = mix(c, rgb(PINK), inner)
            front = step(-.25, -.40, P[:, 1])
            if is_open:
                a, x, z = almond(P, sx, up, low); wide = .010 + .020 * step(-.02, .08, z) + .026 * step(.08, .26, x)
                c = mix(c, rgb(LINE), step(wide + .010, wide - .006, a) * front)
        return c
    # 沿著臉的表面取點：(x, z) → 表面上的 y
    def on(pts, lift=0):
        xs = np.linspace(-1.5, .3, 720, dtype=np.float32); out = []
        for x, z in pts:
            d = skull(np.stack([np.full(720, x, np.float32), xs, np.full(720, z, np.float32)], -1)); i = int(np.argmax(d < 0)); out.append((x, float(xs[i]) - lift, z))
        return out
    with at(loc, rot, s):
        solid(f, (-1.15, -1.12, -.80), (1.15, .98, 1.52), voxel, color, sss=.12)
        for sx in (-1, 1):
            fr, r, u = eye_frame(sx)
            if is_open:
                t = np.linspace(-.6, .6, 600, dtype=np.float32); q = V(sx * EYE['x'], -.7, EYE['z']) + t[:, None] * fr
                p = q[int(np.nonzero(skull(q) < 0)[0].max())]; R = .30; o = p - fr * (R - .022)
                g = fr * .80 + V(0, -1, .02) * .20; g = euler(0, 0, look[0]) @ (g / np.linalg.norm(g)); g[2] += math.sin(rad(look[1])); g /= np.linalg.norm(g)
                gr = np.cross(g, V(0, 0, 1)); gr /= np.linalg.norm(gr); gu = np.cross(gr, g)
                eyeball(R, tuple(o), g, gr, gu, iris)
                for a, b, k in ((-.085, .085, .046), (.075, -.075, .020)):
                    n = fr * .9 + r * (a / R * (1 if sx > 0 else 1)) + u * (b / R); n /= np.linalg.norm(n); sph(k, ('#FFFFFF', 'glow'), tuple(o + n * (R - k * .30)), s=1, seg=24)
            else:
                k = 1 if eyes == 'happy' else -1; e = [(-.19, 0), (-.10, .075), (0, .10), (.10, .075), (.19, 0)]; tl = rad(EYE['tilt'] * .6) * sx
                pts = [(sx * EYE['x'] + a * math.cos(tl) - k * b * math.sin(tl), EYE['z'] - .02 + a * math.sin(tl) + k * b * math.cos(tl)) for a, b in e]
                tube(on(pts, -.004), .026, LINE, smooth=True, radii=[.010, .024, .028, .024, .010])
            # 眉毛：右邊挑高一點，像在思考
            z0 = .345 + (.035 if sx > 0 else 0) + (.02 if not is_open else 0)
            if sx < 0 or True:
                b = on([(sx * .20, z0 - .015), (sx * .31, z0 + .035), (sx * .45, z0 + .020)], .002); tube(b, .018, '#4A5468' if hair(np.array(b, np.float32)).mean() < .5 else '#5B667C', smooth=True, radii=[.009, .019, .006])
            for i, (z, dz, l) in enumerate(((-.235, .10, .80), (-.29, -.02, .86), (-.345, -.13, .78))):
                p = on([(sx * .20, z)])[0]; tube([p, (sx * (.20 + l * .5), p[1] + .02, z + dz * .6 + .02), (sx * (.20 + l), p[1] + .26, z + dz)], .007, '#C4CCD8', smooth=True, radii=[.008, .006, .0015], caps=False)
        nx = on([(0, -.165)])[0]
        solid(lambda P: union(.035, ell(P, (-.036, 0, .014), (.040, .034, .030)), ell(P, (.036, 0, .014), (.040, .034, .030)), ell(P, (0, .002, -.022), (.026, .030, .028))), (-.1, -.06, -.08), (.1, .06, .07), .005, lambda P: np.broadcast_to(rgb('#D9777B'), P.shape), 'gloss', loc=(0, nx[1] - .004, -.165))
        tube(on([(0, -.20), (0, -.262)], .001), .009, '#5A3F48', smooth=True)
        tube(on([(0, -.262), (-.05, -.300), (-.115, -.302), (-.165, -.268)], .001), .011, '#5A3F48', smooth=True, radii=[.009, .012, .011, .005])
        tube(on([(0, -.262), (.05, -.300), (.125, -.298), (.205, -.232)], .001), .011, '#5A3F48', smooth=True, radii=[.009, .012, .012, .005])
        if glasses:
            for sx in (-1, 1):
                fr, r, u = eye_frame(sx); c = V(sx * .345, -.905, .045); n = fr * .35 + V(0, -1, .02) * .65
                e = Vector(n).to_track_quat('Z', 'Y').to_euler(); a = tuple(math.degrees(x) for x in e)
                torus(.285, .021, glasses, tuple(c), a, seg=72)
                tube(on([(sx * .60, .075), (sx * .70, .10), (sx * .76, .13)], .012), .015, glasses, smooth=True)
            tube([(-.075, -.955, .075), (0, -.985, .105), (.075, -.955, .075)], .019, glasses, smooth=True)

def eyeball(R, o, g, gr, gu, iris):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=160, v_segments=80, radius=R); me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free()
    v = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', v); n = v.reshape(-1, 3) / R
    x, y, z = n @ gr, n @ gu, n @ g; rr = np.hypot(x, y); ang = np.arctan2(y, x)
    base, deep, lite = rgb(iris), rgb(iris) * .42, np.minimum(1, rgb(iris) * 1.8 + .08)
    c = mix(np.broadcast_to(lite, n.shape), base, step(.36, .58, rr + .02 * np.sin(ang * 23) + .015 * np.sin(ang * 41 + 1))); c = mix(c, deep, step(.58, .70, rr)); c = c * (1 - .16 * step(.0, .6, y))[:, None]
    c = mix(c, rgb('#10141C'), step(.72, .76, rr)); c = mix(c, rgb('#0B0E14'), step(1.04, .96, np.hypot(x / .32, y / .41))); c = np.where((z < 0)[:, None], rgb('#10141C'), c)
    me.attributes.new('c', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.concatenate([c, np.ones((len(c), 1))], 1).astype(np.float32).ravel())
    m = M('#FFFFFF', 'gloss').copy(); N, L = m.node_tree.nodes, m.node_tree.links; a = N.new('ShaderNodeAttribute'); a.attribute_name = 'c'; b = N['Principled BSDF']; L.new(a.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = .05; b.inputs['Coat Weight'].default_value = 1; b.inputs['Coat Roughness'].default_value = .02
    return _obj(me, m, o, (0, 0, 0), 1)

# ───────── 身體 ─────────
def paw(P, c, w=.125, l=.19, h=.095, rot=(0, 0, 0)):
    """腳掌，前緣有三道淺淺的趾縫"""
    q = (P - V(*c)) @ euler(*rot); d = ell(q, (0, 0, 0), (w, l, h))
    for x in (-.5, 0, .5): d = smax(d, -cone(q, (x * w, -l * .72, h * .35), (x * w * 1.05, -l * 1.05, -h * .5), .008, .012), .02)
    return d

ARM = dict(rest=((.27, -.34, 1.06), (.235, -.45, .55), (.215, -.52, .16)),          # 肩膀、手肘、手腕
           up=((.30, -.30, 1.10), (.60, -.46, 1.16), (.76, -.56, 1.66)),
           write=((.29, -.32, 1.08), (.56, -.62, .74), (.70, -1.02, .84)))

def torso(P, left, right, raised):
    d = union(.22, ell(P, (0, .20, .60), (.54, .56, .56)), ell(P, (0, -.12, 1.10), (.39, .36, .50)))
    d = smin(d, cone(P, (0, -.10, 1.35), (0, -.10, 1.86), .30, .26), .16)
    for sx in (-1, 1):
        d = smin(d, ell(P, (sx * .40, .12, .42), (.27, .46, .39), (0, sx * 6, sx * 8)), .10)
        d = smin(d, paw(P, (sx * .47, -.40, .095), .125, .24, .095, (0, 0, sx * -10)), .06)
    for sx, k in ((-1, left), (1, right)):
        a, b, c = [(sx * x, y, z) for x, y, z in ARM[k]]
        d = smin(d, chain(P, (a, b, c), (.165, .125, .105), .04), .07)
        if k == 'rest': d = smin(d, paw(P, (c[0], c[1] - .07, .09), .125, .19, .09), .05)
        elif k == 'up': d = smin(d, ell(P, (c[0] + sx * .03, c[1] - .03, c[2] + .11), (.125, .105, .15), (0, sx * 12, 0)), .05)
        else:                                       # 握筆：手掌在筆後面，三根指頭繞到前面
            d = smin(d, ell(P, (c[0] + .02, c[1] - .05, c[2] + .02), (.14, .13, .125)), .05)
            for i in range(3): d = smin(d, chain(P, ((c[0] - .03, c[1] - .08, c[2] + .085 - i * .078), (c[0] + .05, c[1] - .235, c[2] + .075 - i * .078), (c[0] + .16, c[1] - .20, c[2] + .06 - i * .078)), (.045, .046, .038), .02), .025)
    return d

def fur(P):
    """身體的花紋：背上一片黑"""
    x, y, z = P[:, 0], P[:, 1], P[:, 2]
    k = step(.03, -.03, ell(P, (.46, .62, .74), (.40, .50, .52), (0, 0, -20)))
    return mix(np.broadcast_to(rgb(WHITE), P.shape), rgb(BLACK), k)

def tail(pts, r=.105, tip=.32):
    """白尾巴黑尖"""
    sp = np.array(pts, np.float32); n = len(sp)
    # Catmull-Rom 取樣，粗細往尾端收一點
    P_ = np.vstack([2 * sp[0] - sp[1], sp, 2 * sp[-1] - sp[-2]]); out = []
    for i in range(1, n):
        a, b, c, d = P_[i - 1:i + 3]
        for t in np.linspace(0, 1, 12, endpoint=i == n - 1): out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    out = np.array(out); cut = int(len(out) * (1 - tip)); rr = lambda i: r * (.92 + .22 * math.sin(math.pi * min(1, i / len(out) * 1.05)))
    R_ = [rr(i) for i in range(len(out))]
    tube([tuple(p) for p in out[:cut + 1]], r, WHITE, radii=R_[:cut + 1]); tube([tuple(p) for p in out[cut:]], r, BLACK, radii=[x * 1.02 for x in R_[cut:]])

def pen(l=1.5, r=.075, c='#22304F', trim='#F2B632'):
    """鋼筆，筆尖在原點，沿 +Z 往上"""
    cyl(.012, .30, (trim, 'metal'), (0, 0, .15), r2=r * .62, b=.004); cyl(r * .62, .18, (c, 'gloss'), (0, 0, .38), r2=r * .9, b=.004)
    cyl(r * .98, .05, (trim, 'metal'), (0, 0, .49), b=.01); cyl(r, l - .75, (c, 'gloss'), (0, 0, .5 + (l - .75) / 2), b=.012)
    cyl(r * 1.04, .045, (trim, 'metal'), (0, 0, l - .27), b=.008); cyl(r, .26, (c, 'gloss'), (0, 0, l - .12), r2=r * .82, b=.03)

def cat(pose='sit', loc=(0, 0, 0), rot=(0, 0, 0), s=1, collar='#3672B5', eyes=None, glasses=None, voxel=.02, **head):
    """坐著的貓；pose: sit 坐好、draw 握筆、hold 手上拿著東西、cheer 舉起一隻手"""
    left, right = dict(sit=('rest', 'rest'), draw=('rest', 'write'), cheer=('rest', 'up'), hold=('rest', 'up'), both=('up', 'up'))[pose]
    with at(loc, rot, s):
        solid(lambda P: torso(P, left, right, pose), (-1.15, -1.40, -.03), (1.15, .95, 2.02), voxel, fur, sss=.12)
        tail([(.10, .70, .14), (.62, .78, .12), (.98, .34, .11), (.92, -.22, .10), (.62, -.62, .10), (.30, -.86, .10)] if pose != 'draw' else [(.10, .70, .14), (-.62, .80, .12), (-1.0, .34, .11), (-.95, -.22, .10), (-.66, -.62, .10), (-.36, -.86, .10)])
        torus(.302, .052, (collar, 'gloss'), (0, -.105, 1.60), (10, 0, 0)); cyl(.105, .035, ('#F2B632', 'metal'), (0, -.455, 1.475), (78, 0, 0), b=.012)
        h = dict(sit=((0, -.16, 2.18), (2, 0, 0)), draw=((.02, -.17, 2.18), (6, 4, 7)), cheer=((-.02, -.15, 2.19), (-5, -5, 0)), hold=((-.02, -.16, 2.18), (1, 5, 10)), both=((0, -.15, 2.19), (-6, 0, 0)))[pose]
        cat_head(eyes or ('happy' if pose in ('cheer', 'both') else 'open'), h[0], h[1], .80, glasses=glasses, **head)
        if pose == 'draw':
            with at((1.06, -1.44, .02), (-15, -17, 0)): pen(1.72, .074, collar)

def cat_sleep(loc=(0, 0, 0), rot=(0, 0, 0), s=1, collar='#3672B5', voxel=.022, **k):
    """捲起來睡，頭枕在前腳上"""
    def f(P):
        d = union(.20, ell(P, (.22, .14, .44), (.86, .66, .45)), ell(P, (.74, -.10, .38), (.44, .46, .38)), ell(P, (-.42, .02, .38), (.46, .46, .36)))
        for y, x in ((-.70, -.62), (-.60, -.28)): d = smin(d, cone(P, (-.30, -.22, .22), (x, y, .11), .20, .11), .10)
        return smin(d, paw(P, (.42, -.66, .09), .12, .22, .09, (0, 0, 74)), .06)
    def color(P): return mix(np.broadcast_to(rgb(WHITE), P.shape), rgb(BLACK), step(.03, -.03, ell(P, (.62, .30, .82), (.58, .52, .36))))
    with at(loc, rot, s):
        solid(f, (-1.1, -1.1, -.03), (1.4, 1.0, 1.05), voxel, color, sss=.12)
        tail([(1.10, .22, .20), (1.38, -.20, .15), (1.12, -.72, .12), (.52, -.98, .11), (-.05, -.98, .11), (-.40, -.92, .10)])
        torus(.30, .05, (collar, 'gloss'), (-.50, -.20, .60), (52, -24, 0))
        cat_head('sleep', (-.60, -.36, .70), (12, -10, -10), .74, **k)

def cat_peek(loc=(0, 0, 0), rot=(0, 0, 0), s=1, eyes='open', cut=-.34, voxel=.02, **k):
    """只露出頭、一點點肩膀和兩隻手，放在箱子或桌緣上；cut 以下切平"""
    def f(P):
        d = union(.16, ell(P, (0, .34, -.22), (.52, .40, .62)), ell(P, (0, .26, .10), (.36, .32, .40)))
        for sx in (-1, 1): d = smin(d, cone(P, (sx * .40, .18, -.10), (sx * .56, -.40, .02), .17, .115), .10); d = smin(d, paw(P, (sx * .57, -.62, .06), .15, .21, .11, (0, 0, sx * -6)), .05)
        return smax(d, cut - P[..., 2], .02)
    with at(loc, rot, s):
        solid(f, (-1.0, -1.0, -.36), (1.0, .85, .75), voxel, lambda P: np.broadcast_to(rgb(WHITE), P.shape), sss=.12)
        cat_head(eyes, (0, -.02, .74), (4, 0, 0), .92, **k)

if __name__ == '__main__':
    out, px, n, *rest = sys.argv[1:]; opt = dict(a.split('=') for a in rest)
    HAIR = opt.get('hair', 'A'); reset(); k = dict(glasses=(opt['g'], 'gloss') if 'g' in opt else None, iris=opt.get('iris', '#F0A81E'), look=(float(opt.get('lx', 0)), float(opt.get('ly', 0)))); a = (float(opt.get('rx', 0)), 0, float(opt.get('rz', 0))); body = 'pose' in opt
    {'sleep': cat_sleep, 'peek': cat_peek}[opt['pose']](rot=a, **(k if opt['pose'] == 'peek' else {})) if opt.get('pose') in ('sleep', 'peek') else cat(opt['pose'], rot=a, **k) if body else cat_head(opt.get('eyes', 'open'), (0, 0, 0), a, 1, **k)
    studio('#E6EEFB', floor=body); camera((0, 0, 1.55) if body else (0, 0, .28), 10.6 if body else 7.6, float(opt.get('az', 0)), 8 if body else 4, 72); render(out, int(px), int(px), int(n), int(opt.get('th', 2)))
