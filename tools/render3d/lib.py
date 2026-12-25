"""3D 元件庫：所有封面、角色、圖示都由這裡的零件組成。座標：X 向右、Z 向上、-Y 朝向鏡頭。"""
import bpy, bmesh, math, os, random, sys, time
from contextlib import contextmanager
from mathutils import Vector, Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
VENDOR = os.path.join(HERE, 'vendor/node_modules')       # 圖示與中文字型，安裝方式見 README
FONT_DIR = '/usr/share/fonts/opentype/inter/'            # apt install fonts-inter
CJK = os.path.join(HERE, 'vendor/cjk.ttf')               # python fonts.py 產生
rad = math.radians
_mats, _fonts, _stack = {}, {}, [None]

# ───────── 顏色與材質 ─────────
def lin(h):
    h = h.lstrip('#')
    c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)

KIND = {               # 粗糙, 金屬, 塗層, 透射
    'clay':  (.48, 0, .25, 0), 'matte': (.75, 0, 0, 0), 'gloss': (.16, 0, .7, 0),
    'metal': (.24, 1, .3, 0),  'glass': (.04, 0, .2, 1), 'frost': (.32, 0, .2, .85), 'glow': (.5, 0, 0, 0)}

def M(color, kind='clay', emit=None):
    key = (color, kind, emit)
    if key in _mats: return _mats[key]
    m = bpy.data.materials.new(color + kind)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    rough, metal, coat, trans = KIND[kind]
    b.inputs['Base Color'].default_value = lin(color)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = .12
    b.inputs['Transmission Weight'].default_value = trans
    b.inputs['IOR'].default_value = 1.35 if trans else 1.5
    if kind == 'glow' or emit:
        b.inputs['Emission Color'].default_value = lin(color)
        b.inputs['Emission Strength'].default_value = emit or 1.6
    _mats[key] = m
    return m

def as_mat(m): return M(*m) if isinstance(m, tuple) else M(m) if isinstance(m, str) else m

# ───────── 群組 ─────────
@contextmanager
def at(loc=(0, 0, 0), rot=(0, 0, 0), s=1):
    e = bpy.data.objects.new('g', None)
    bpy.context.scene.collection.objects.link(e)
    e.location, e.rotation_euler = loc, tuple(rad(a) for a in rot)
    e.scale = (s, s, s) if isinstance(s, (int, float)) else s
    e.parent = _stack[-1]
    _stack.append(e)
    try: yield e
    finally: _stack.pop()

def _obj(data, mat, loc, rot, s, smooth=True, bevel=0, seg=4, angle=38):
    o = bpy.data.objects.new('o', data)
    bpy.context.scene.collection.objects.link(o)
    o.location, o.rotation_euler = loc, tuple(rad(a) for a in rot)
    o.scale = (s, s, s) if isinstance(s, (int, float)) else s
    o.parent = _stack[-1]
    if mat is not None: data.materials.append(as_mat(mat))
    if isinstance(data, bpy.types.Mesh):
        if smooth: data.polygons.foreach_set('use_smooth', [True] * len(data.polygons))
        if bevel:
            b = o.modifiers.new('b', 'BEVEL')
            b.width, b.segments, b.limit_method, b.angle_limit = bevel, seg, 'ANGLE', rad(angle)
            b.harden_normals = True
            n = o.modifiers.new('n', 'WEIGHTED_NORMAL'); n.keep_sharp = True
    return o

def _mesh(bm):
    me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); return me

# ───────── 基本形 ─────────
def box(w, d, h, mat, loc=(0, 0, 0), rot=(0, 0, 0), r=.08, s=1):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
    return _obj(_mesh(bm), mat, loc, rot, s, bevel=min(r, w * .49, d * .49, h * .49), seg=5)

def sph(r, mat, loc=(0, 0, 0), s=1, rot=(0, 0, 0), seg=56):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=r)
    return _obj(_mesh(bm), mat, loc, rot, s)

def cyl(r, h, mat, loc=(0, 0, 0), rot=(0, 0, 0), r2=None, b=.05, seg=64, s=1):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)
    return _obj(_mesh(bm), mat, loc, rot, s, bevel=b, seg=4, angle=30)

def torus(R, r, mat, loc=(0, 0, 0), rot=(0, 0, 0), s=1, seg=96, arc=360):
    if arc < 360:
        n = max(8, int(arc / 6))
        return tube([(R * math.cos(rad(arc * i / n)), R * math.sin(rad(arc * i / n)), 0) for i in range(n + 1)], r, mat, loc, rot, s)
    bm = bmesh.new(); rings = []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        rings.append([bm.verts.new(((R + r * math.cos(t)) * math.cos(a), (R + r * math.cos(t)) * math.sin(a), r * math.sin(t)))
                      for t in (2 * math.pi * j / 24 for j in range(24))])
    for i in range(seg):
        A, B = rings[i], rings[(i + 1) % seg]
        for j in range(24): bm.faces.new((A[j], B[j], B[(j + 1) % 24], A[(j + 1) % 24]))
    return _obj(_mesh(bm), mat, loc, rot, s)

def capsule(a, b, r, mat, r2=None):
    """兩點之間的膠囊；r2 可以讓另一端粗細不同"""
    return tube([a, b], r, mat, radii=[r, r if r2 is None else r2])

def tube(pts, r, mat, loc=(0, 0, 0), rot=(0, 0, 0), s=1, smooth=False, closed=False, radii=None, caps=True):
    cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '3D'
    cu.bevel_depth, cu.bevel_resolution, cu.resolution_u, cu.use_fill_caps = r, 8, 20, True
    if smooth:
        sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts) - 1)
        for i, (bp, p) in enumerate(zip(sp.bezier_points, pts)):
            bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'
            if radii: bp.radius = radii[i] / r
    else:
        sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
        for i, (bp, p) in enumerate(zip(sp.points, pts)):
            bp.co = (*p, 1)
            if radii: bp.radius = radii[i] / r
    sp.use_cyclic_u = closed
    o = _obj(cu, mat, loc, rot, s)
    if caps and not closed:
        for i in (0, -1):
            with at(loc, rot, s): sph(radii[i] if radii else r, mat, pts[i], seg=32)
    return o

def poly(pts, d, mat, loc=(0, 0, 0), rot=(0, 0, 0), b=.04, s=1, seg=4):
    """把 XZ 平面上的輪廓推出厚度"""
    bm = bmesh.new()
    front = [bm.verts.new((x, -d / 2, z)) for x, z in pts]
    back = [bm.verts.new((x, d / 2, z)) for x, z in pts]
    f = bm.faces.new(front); bk = bm.faces.new(reversed(back))
    n = len(pts)
    for i in range(n): bm.faces.new((front[(i + 1) % n], front[i], back[i], back[(i + 1) % n]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _obj(_mesh(bm), mat, loc, rot, s, bevel=b, seg=seg, angle=50)

def rr_pts(w, h, r, n=9):
    r = min(r, w / 2 - 1e-4, h / 2 - 1e-4); out = []
    for cx, cz, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        out += [(cx + r * math.cos(rad(a0 + 90 * i / n)), cz + r * math.sin(rad(a0 + 90 * i / n))) for i in range(n + 1)]
    return out

def plate(w, h, mat, loc=(0, 0, 0), rot=(0, 0, 0), d=.14, r=.18, b=None, s=1):
    return poly(rr_pts(w, h, r), d, mat, loc, rot, b=min(d * .42, .06) if b is None else b, s=s)

def text(t, size, mat, loc=(0, 0, 0), rot=(0, 0, 0), d=.12, b=.02, font='Inter-ExtraBold.otf', align='CENTER', s=1, space=1):
    path = font if font.startswith('/') else CJK if any(ord(c) > 0x2E80 for c in t) else FONT_DIR + font
    if path not in _fonts: _fonts[path] = bpy.data.fonts.load(path)
    cu = bpy.data.curves.new('t', 'FONT')
    b = min(b, size * .03); cu.body, cu.size, cu.font, cu.extrude, cu.bevel_depth, cu.bevel_resolution = t, size, _fonts[path], d / 2, b, 3
    cu.offset = -b * .75
    cu.align_x, cu.align_y, cu.space_character = align, 'CENTER', space
    return _obj(cu, mat, loc, (90 + rot[0], rot[1], rot[2]), s)

# ───────── 圖形輪廓 ─────────
def star_pts(R, r, n=5): return [((R if i % 2 == 0 else r) * math.sin(math.pi * i / n), (R if i % 2 == 0 else r) * math.cos(math.pi * i / n)) for i in range(2 * n)]
def heart_pts(s, n=48): return [(s * 16 * math.sin(t) ** 3 / 17, s * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) / 17) for t in (2 * math.pi * i / n for i in range(n))]
def ngon_pts(r, n, a0=0): return [(r * math.cos(rad(a0) + 2 * math.pi * i / n), r * math.sin(rad(a0) + 2 * math.pi * i / n)) for i in range(n)]
def round_pts(pts, r, n=7):
    """把多邊形的角磨圓"""
    out, k = [], len(pts)
    for i in range(k):
        p, a, c = Vector(pts[i]), Vector(pts[i - 1]), Vector(pts[(i + 1) % k])
        u, v = (a - p), (c - p); q = min(r, u.length * .45, v.length * .45)
        s, e = p + u.normalized() * q, p + v.normalized() * q
        out += [tuple((1 - t) ** 2 * s + 2 * t * (1 - t) * p + t * t * e) for t in (j / n for j in range(n + 1))]
    return out
BOLT = [(.12, 1), (-.62, -.12), (-.08, -.12), (-.2, -1), (.62, .2), (.06, .2), (.42, 1)]
CURSOR = [(0, 0), (0, -1.5), (.36, -1.17), (.62, -1.72), (.9, -1.58), (.65, -1.05), (1.12, -1.02)]
def arrow_pts(l, w, head): return [(-l / 2, -w / 2), (l / 2 - head, -w / 2), (l / 2 - head, -head * .95), (l / 2, 0), (l / 2 - head, head * .95), (l / 2 - head, w / 2), (-l / 2, w / 2)]
def gear_pts(R, r, n):
    out = []
    for i in range(n):
        a = 360 / n
        out += [(q * math.cos(rad(a * (i + f))), q * math.sin(rad(a * (i + f)))) for q, f in ((r, 0), (r, .22), (R, .32), (R, .68), (r, .78))]
    return out

# ───────── 場景、燈光、鏡頭 ─────────
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _mats.clear(); _fonts.clear(); _stack[:] = [None]
    random.seed(7)

def area(loc, size, power, color='#FFFFFF', target=(0, 0, 1.5), shape=None):
    d = bpy.data.lights.new('a', 'AREA'); d.energy, d.size, d.color = power, size, lin(color)[:3]
    o = bpy.data.objects.new('a', d); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.collection.objects.link(o)
    return o

def studio(tint='#DDE8FF', power=1, floor=True, rim='#FFFFFF', key=(-3.6, -5.2, 11.5), amb=.5):
    S = bpy.context.scene
    area(key, 6, 1500 * power, '#FFF8EF')                        # 主光：高而大，影子短而柔
    area((8, -7, 4.5), 5, 300 * power, tint)                     # 補光
    area((4.5, 6.5, 8), 4, 700 * power, rim)                     # 輪廓光
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True
    n = w.node_tree.nodes['Background']; n.inputs[0].default_value = lin(tint); n.inputs[1].default_value = amb * power
    if floor:
        bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=40)
        f = _obj(_mesh(bm), '#FFFFFF', (0, 0, 0), (0, 0, 0), 1, smooth=False); f.is_shadow_catcher = True

def camera(target=(0, 0, 1.6), dist=15, az=0, el=12, lens=72, roll=0):
    S = bpy.context.scene
    c = bpy.data.cameras.new('c'); c.lens = lens
    o = bpy.data.objects.new('c', c); S.collection.objects.link(o)
    t = Vector(target)
    o.location = t + Vector((dist * math.sin(rad(az)) * math.cos(rad(el)), -dist * math.cos(rad(az)) * math.cos(rad(el)), dist * math.sin(rad(el))))
    o.rotation_euler = (t - o.location).to_track_quat('-Z', 'Y').to_euler()
    S.camera = o

def render(path, w=1200, h=750, samples=64, threads=0, bounces=6, view='Khronos PBR Neutral', look='None', exposure=0):
    S = bpy.context.scene
    S.render.engine = 'CYCLES'
    c = S.cycles
    c.device, c.samples, c.use_adaptive_sampling, c.adaptive_threshold = "CPU", samples, True, .045
    c.use_denoising, c.denoiser = True, 'OPENIMAGEDENOISE'
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces = bounces, 3, 3, 6, 8
    c.caustics_reflective = c.caustics_refractive = False
    c.film_transparent_glass = True
    S.render.film_transparent = True
    S.render.resolution_x, S.render.resolution_y, S.render.resolution_percentage = w, h, 100
    S.render.image_settings.file_format, S.render.image_settings.color_mode = 'PNG', 'RGBA'
    S.view_settings.view_transform = view; S.view_settings.look = look; S.view_settings.exposure = exposure
    if threads: S.render.threads_mode, S.render.threads = 'FIXED', threads
    S.render.filepath = path
    t = time.time(); bpy.ops.render.render(write_still=True)
    print(f'OK {os.path.basename(path)} {time.time()-t:.1f}s', flush=True)
