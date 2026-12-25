"""由基本形組成的道具：視窗、手機、筆電、卡片、泡泡、資料庫…"""
from lib import *

_front = [0]
W, INK = '#FFFFFF', '#14233F'
SOFT = '#E9EFF8'

@contextmanager
def face(d):
    """接下來的 ui() 會貼在厚度 d 的板子正面"""
    _front.append(d / 2)
    try: yield
    finally: _front.pop()

def ui(x, z, w, h, mat, r=None, t=.07, up=0, b=None):
    """貼在介面上的方塊；up 是浮起來的距離"""
    return plate(w, h, mat, (x, -_front[-1] - t / 2 - up + .004, z), d=t, r=min(w, h) * .5 if r is None else r, b=b)

def dot(x, z, r, mat, t=.07, up=0):
    return cyl(r, t, mat, (x, -_front[-1] - t / 2 - up + .004, z), (90, 0, 0), b=min(.025, t * .4), seg=40)

def lines(x, z, w, n, mat, h=.1, gap=.2, last=.6):
    """幾行文字；x 是左邊"""
    for i in range(n):
        q = w * (last if i == n - 1 and n > 1 else 1)
        ui(x + q / 2, z - i * gap, q, h, mat)

@contextmanager
def window(w, h, mat=W, bar=SOFT, d=.18, r=.22, lights=('#FF6B5E', '#FFC23D', '#3CCB7F')):
    plate(w, h, mat, d=d, r=r)
    with face(d):
        if bar:
            ui(0, h / 2 - .24, w - .16, .32, bar, r=.13, t=.05)
            for i, c in enumerate(lights): dot(-w / 2 + .3 + i * .2, h / 2 - .24, .062, c, up=.03, t=.06)
        yield

@contextmanager
def phone(w=1.75, h=3.5, body=INK, screen=W, d=.24, r=.32, notch=True):
    plate(w, h, body, d=d, r=r, b=.08)
    with face(d):
        ui(0, 0, w - .16, h - .16, screen, r=r - .07, t=.04, b=.012)
        with face(d + .06):
            if notch: ui(0, h / 2 - .24, .5, .13, body, t=.03)
            yield

def picture(x, z, w, h, sky='#BFE0FF', hill='#4DB6A0', sun='#FFC23D', r=.1, t=.06, up=0):
    """有山有太陽的小圖"""
    ui(x, z, w, h, sky, r=r, t=t, up=up)
    f = 2 * (_front[-1] + up + t - .004)
    with face(f):
        dot(x + w * .24, z + h * .2, h * .13, sun, t=.05)
        y = -_front[-1] - .02
        a = [(-w * .44, -h * .42), (w * .1, -h * .42), (w * .1, -h * .2), (-w * .15, h * .16), (-w * .44, -h * .16)]
        c = [(-w * .12, -h * .42), (w * .44, -h * .42), (w * .44, -h * .1), (w * .2, h * .02)]
        poly(round_pts(a, .06), .04, hill, (x, y, z), b=.012)
        poly(round_pts(c, .06), .05, '#2F8F7C', (x, y - .012, z), b=.012)

def cursor(loc, s=1, mat=INK, edge=W, rot=(0, 0, 0)):
    with at(loc, rot, s):
        poly(round_pts([(x * 1.0, z) for x, z in CURSOR], .1, 5), .2, mat, b=.05)
        poly(round_pts([((x - .42) * 1.24 + .42, (z + .82) * 1.2 - .82) for x, z in CURSOR], .16, 5), .16, edge, (0, .06, 0), b=.05)

def database(r=.9, layers=3, mats=('#FFFFFF',), gap=.1, h=.5, loc=(0, 0, 0), led='#3CCB7F'):
    with at(loc):
        for i in range(layers):
            z = h / 2 + i * (h + gap)
            cyl(r, h, mats[i % len(mats)], (0, 0, z), b=.09)
            for j, c in enumerate((led, '#FFC23D')): sph(.055, (c, 'glow'), (-.34 * r + j * .2, -r * math.cos(math.asin(min(1, abs(-.34 * r + j * .2) / r))) - .0, z), seg=20)

def ball(x, y, r, mat, z=None): return sph(r, mat if not isinstance(mat, str) else (mat, 'gloss'), (x, y, r if z is None else z))

def pencil(l=2.4, r=.17, mat='#3672B5', loc=(0, 0, 0), rot=(0, 0, 0), s=1, tip=INK, wood='#FFDDB0', end='#FF8FA3', ring='#DCE4F0'):
    """筆尖朝下 (-Z)"""
    with at(loc, rot, s):
        cyl(r, l, mat, (0, 0, l / 2 + r * 2.3), seg=6, b=.025)
        cyl(r * .34, r * 1.55, wood, (0, 0, r * 1.52), r2=r * .98, b=.01, seg=40)
        cyl(.012, r * .8, tip, (0, 0, r * .38), r2=r * .35, b=.004, seg=32)
        cyl(r * 1.03, r * .8, (ring, 'metal'), (0, 0, l + r * 2.6), b=.02, seg=40)
        cyl(r * .98, r * 1.3, end, (0, 0, l + r * 3.5), b=.09, seg=40)

def sparkle(s, mat='#FFD45E', loc=(0, 0, 0), rot=(0, 0, 0)):
    pts = []
    for i in range(4):
        a = rad(90 * i); b = rad(90 * i + 45)
        pts += [(math.cos(a), math.sin(a)), (.3 * math.cos(b), .3 * math.sin(b))]
    poly(round_pts(pts, .3, 6), .34, (mat, 'gloss') if isinstance(mat, str) else mat, loc, rot, s=s, b=.12)

def heart(s, mat, loc=(0, 0, 0), rot=(0, 0, 0), d=.4): return poly(heart_pts(1), d, mat, loc, rot, s=s, b=.17, seg=6)
def check(s, mat, loc=(0, 0, 0), rot=(0, 0, 0), r=.13): return tube([(-.5 * s, 0, 0), (-.12 * s, 0, -.38 * s), (.56 * s, 0, .42 * s)], r * s, mat, loc, rot)
def arrow(l, mat, loc=(0, 0, 0), rot=(0, 0, 0), w=.24, head=.42, d=.24, s=1): return poly(round_pts(arrow_pts(l, w, head), .05, 4), d, mat, loc, rot, b=.06, s=s)
