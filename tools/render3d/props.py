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

@contextmanager
def laptop(w=4.4, h=2.7, body='#DCE4F0', screen=W, open_=104, keys='#FFFFFF', bezel=INK):
    """底座在 z=0，螢幕立在後緣"""
    dep = w * .64
    with at((0, 0, .1), (90, 0, 0)): plate(w, dep, body, (0, 0, 0), d=.16, r=.2)
    with at((0, dep * .13, .19)):
        cols, kw = 12, (w - .7) / 12
        for i in range(cols):
            for j in range(4):
                if j == 3 and 3 <= i <= 8: continue
                box(kw * .84, dep * .52 / 4 * .82, .05, keys, (-(w - .7) / 2 + kw * (i + .5), dep * .2 - j * dep * .13, 0), r=.022)
        box(kw * 5.8, dep * .52 / 4 * .82, .05, keys, (0, dep * .2 - 3 * dep * .13, 0), r=.022)
    with at((0, -dep * .3, .185)): plate(w * .3, dep * .24, '#C9D4E5', rot=(90, 0, 0), d=.02, r=.06)
    with at((0, dep / 2 - .06, .16), (-(open_ - 90), 0, 0)):
        with at((0, 0, h / 2)):
            plate(w, h, body, (0, .05, 0), d=.1, r=.2)
            plate(w - .06, h - .06, bezel, (0, -.01, 0), d=.06, r=.18)
            with face(.08):
                ui(0, 0, w - .26, h - .26, screen, r=.1, t=.03, b=.008)
                with face(.12): yield

def card(x, z, w, h, pic, accent, up=0, lines_=2, mat=W, btn=True):
    """介面裡的內容卡：圖＋兩行字＋按鈕"""
    ui(x, z, w, h, mat, r=.1, up=up, t=.08)
    with face(2 * (_front[-1] + up + .076)):
        ui(x, z + h * .2, w - .14, h * .46, pic, r=.07, t=.05)
        for i in range(lines_): ui(x - (w - .2) / 2 + (w - .2) * (.42 if i else .5), z - h * (.13 + .13 * i), (w - .2) * (.84 if i == 0 else .6), h * .06, '#C3CFE0', t=.03)
        if btn: ui(x + w * .22, z - h * .37, w * .36, h * .11, accent, t=.05)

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

@contextmanager
def bubble(w, h, mat, loc=(0, 0, 0), rot=(0, 0, 0), tail='l', d=.22, r=None, s=1):
    """對話泡泡：with 裡面用 face(d) 放東西"""
    r = min(w, h) * .32 if r is None else r
    with at(loc, rot, s):
        plate(w, h, mat, d=d, r=r, b=.07)
        sx = -1 if tail == 'l' else 1
        t = [(sx * (w / 2 - r * 1.15), -h / 2 + .06), (sx * (w / 2 - r * .1), -h / 2 - h * .24), (sx * (w / 2 - r * .25), -h / 2 + r * .7)]
        poly(round_pts(t, .06), d * .94, mat, b=.05)
        yield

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

def cube_logo(txt, s, mat, ink=INK, loc=(0, 0, 0), rot=(0, 0, 0), size=None, dx=0, dz=0):
    """印著字的方塊（JS、TS…）"""
    with at(loc, rot):
        box(s, s, s, mat, (0, 0, s / 2), r=s * .13)
        z = size or s * .52
        text(txt, z, ink, (dx, -s / 2 - .02, s * .47 + dz), d=.08, b=.018, font='Inter-Black.otf')
        text(txt, z, ink, (s / 2 + .02, 0, s * .47 + dz), (0, 0, 90), d=.08, b=.018, font='Inter-Black.otf')

def person(mat, skin='#FFD3A6', loc=(0, 0, 0), s=1, hair=INK):
    """棋子一樣的小人：代表使用者"""
    with at(loc, s=s):
        cyl(.42, .72, mat, (0, 0, .36), r2=.2, b=.09)
        sph(.34, skin, (0, 0, .98))

def plus(s, mat, loc=(0, 0, 0), rot=(0, 0, 0), t=.24):
    with at(loc, rot, s):
        plate(1, .34, mat, d=t, r=.1); plate(.34, 1, mat, d=t * .98, r=.1)

def sparkle(s, mat='#FFD45E', loc=(0, 0, 0), rot=(0, 0, 0)):
    pts = []
    for i in range(4):
        a = rad(90 * i); b = rad(90 * i + 45)
        pts += [(math.cos(a), math.sin(a)), (.3 * math.cos(b), .3 * math.sin(b))]
    poly(round_pts(pts, .3, 6), .34, (mat, 'gloss') if isinstance(mat, str) else mat, loc, rot, s=s, b=.12)

def heart(s, mat, loc=(0, 0, 0), rot=(0, 0, 0), d=.4): return poly(heart_pts(1), d, mat, loc, rot, s=s, b=.17, seg=6)
def bolt(s, mat, loc=(0, 0, 0), rot=(0, 0, 0), d=.36): return poly(round_pts(BOLT, .1), d, mat, loc, rot, s=s, b=.11)
def gear(R, mat, loc=(0, 0, 0), rot=(0, 0, 0), n=9, d=.36, hole=W):
    with at(loc, rot):
        poly(round_pts(gear_pts(R, R * .8, n), R * .06, 3), d, mat, b=.06)
        cyl(R * .36, d + .08, hole, rot=(90, 0, 0), b=.05)
def check(s, mat, loc=(0, 0, 0), rot=(0, 0, 0), r=.13): return tube([(-.5 * s, 0, 0), (-.12 * s, 0, -.38 * s), (.56 * s, 0, .42 * s)], r * s, mat, loc, rot)
def play(s, mat, loc=(0, 0, 0), rot=(0, 0, 0), d=.3): return poly(round_pts([(-.5, .62), (-.5, -.62), (.62, 0)], .16), d, mat, loc, rot, s=s, b=.09)
def arrow(l, mat, loc=(0, 0, 0), rot=(0, 0, 0), w=.24, head=.42, d=.24, s=1): return poly(round_pts(arrow_pts(l, w, head), .05, 4), d, mat, loc, rot, b=.06, s=s)
