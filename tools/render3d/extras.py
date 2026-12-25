"""
封面以外的 3D 圖：領域圖示、首頁的兩張路徑卡、貓咪的各種狀態、成就獎章、講師頭像。
python extras.py <輸出資料夾> <名稱…>   （前面加 px=600 n=32 可以改尺寸與取樣，用來試算）
"""
import sys

from things import *
from props import _front
from covers_graphic import nib
from covers_uiux import magnifier

B, G, R, Y, V, P, O, I = '#3672B5', '#12A078', '#FF6B5E', '#FFC23D', '#8B5CF6', '#F0568F', '#F59E0B', '#4F5BEB'

# ───────── 領域圖示：小小一張也要認得出來，所以一次只放一兩個大物件 ─────────
def d_frontend():
    with at((0, 0, 1.55), (0, 0, -14)):
        with window(3.3, 2.5, W, '#3F8FEA', d=.3, r=.32, lights=(W, W, W)): text('</>', 1.12, ('#2F7BD9', 'gloss'), (0, -.26, -.2), d=.2, b=.03, font='Inter-Black.otf')
    cursor((.95, -.75, 1.25), 1.0, Y, W, (0, 0, -8))
def d_backend():
    server(3, 2.7, 1.7, .92, W, '#BFEBD9', loc=(0, 0, 0), rot=(0, 0, -16)); database(.72, 2, (G, '#5FD3AE'), .08, .46, (1.05, -1.35, 0))
def d_data():
    for i, (h, c) in enumerate(((1.1, '#B9C0FF'), (1.9, '#7E88F5'), (2.8, I))): box(.86, .86, h, c, (-1.1 + i * 1.08, .1, h / 2), r=.13)
    tube([(-1.5, -.8, 1.5), (-.5, -.8, 2.15), (.25, -.8, 1.95), (1.35, -.8, 3.2)], .11, (Y, 'gloss')); poly(round_pts([(-.3, -.24), (.3, -.24), (0, .34)], .08), .22, (Y, 'gloss'), (1.45, -.8, 3.32), (0, 42, 0), b=.05)
def d_uiux():
    with at((-.35, 0, 1.75), (0, 0, -16)):
        with phone(1.9, 3.4, INK, '#F3EEFF', d=.3, r=.36, notch=False):
            ui(0, .82, 1.44, 1.1, V, r=.16, t=.1); ui(-.36, -.18, .7, .62, '#C9B6FF', r=.14, t=.1); ui(.4, -.18, .7, .62, Y, r=.14, t=.1); ui(0, -1.0, 1.44, .4, V, t=.12)
    toggle(True, 1.35, G, (1.25, -.7, 2.55), (0, 0, -12)); nib(.72, (1.2, -.8, 1.0), (0, 28, 0), V)
def d_graphic():
    palette((R, Y, G, B, P), 1.18, (-.1, .1, 1.45), (-8, 0, -12)); brush(1.9, P, Y, (1.15, -.6, .72), (0, 26, 0), 1.0)
def d_product():
    with at((0, 0, .75), (0, 20, 0)): rocket(1.12, W, O, B)
    for x, y, r in ((-1.0, -.3, .5), (-.4, -.75, .42), (.35, -.7, .5), (.95, -.25, .42), (0, .2, .55)): sph(r, W, (x, y, r * .8))

# ───────── 首頁的兩張路徑卡 ─────────
def p_course():
    """精準推課：從一疊課程裡挑出剛好的那一門"""
    cyl(2.5, .24, B, (0, 0, .12), b=.1, seg=96); cyl(2.24, .08, '#A9CCF2', (0, 0, .26), b=.03, seg=96)
    for x, y, z, a, c, s in ((-1.35, .75, 1.55, 12, '#8B5CF6', 1), (1.55, .85, 1.6, -12, '#F0568F', 1), (.1, .3, 2.0, 0, '#12A078', 1.28)):
        with at((x, y, z), (0, 0, a), s):
            plate(1.5, 2.0, W, d=.18, r=.2)
            with face(.18): ui(0, .38, 1.24, .92, c, r=.13, t=.08); lines(-.6, -.36, 1.16, 2, '#C3CFE0', h=.12, gap=.24); ui(.34, -.76, .5, .2, c, t=.07)
    with at((1.0, -.32, 3.1)): cyl(.44, .2, (Y, 'gloss'), rot=(90, 0, 0), b=.07); check(.42, W, (0, -.16, .02), r=.15)
    cat('cheer', (-1.15, -1.0, .28), (0, 0, -16), .66, collar=R); magnifier(.78, (1.35, -1.1, 1.15), (0, 24, 0))
    ball(.2, -1.7, .14, Y, .42); ball(1.95, -.75, .1, R, .38)
def p_career():
    """斜槓探索：同一個起點，長出不同的路"""
    cyl(2.5, .24, V, (0, 0, .12), b=.1, seg=96); cyl(2.24, .08, '#D3C4FF', (0, 0, .26), b=.03, seg=96)
    paths = (((-.2, -1.2, .4), (-.6, -.2, .7), (-1.5, .5, 1.5), (-1.75, .7, 2.5), R), ((-.2, -1.2, .4), (0, 0, .9), (.1, .6, 2.0), (.15, .8, 3.3), Y), ((-.2, -1.2, .4), (.7, -.3, .6), (1.6, .4, 1.3), (1.85, .7, 2.2), G))
    for *pts, c in paths:
        tube(pts, .13, c, smooth=True)
    for (x, y, z), c, n in (((-1.75, .7, 2.95), R, 'pencil-simple'), ((.15, .8, 3.8), Y, 'star'), ((1.85, .7, 2.65), G, 'code')):
        with at((x, y, z)): cyl(.56, .3, (c, 'gloss'), rot=(90, 0, 0), b=.1); icon(n, .66, W, (0, -.2, 0), d=.1, b=.012)
    sph(.24, (W, 'gloss'), (-.2, -1.2, .45)); cat('draw', (-1.45, -1.05, .28), (0, 0, 4), .66, collar=V)
    ball(1.2, -1.45, .16, Y, .44); ball(.55, -1.8, .1, R, .38); sparkle(.2, Y, (-.75, .4, 3.95)); sparkle(.14, W, (1.1, .4, 3.7))

# ───────── 貓咪 ─────────
def cushion(c, r=1.75, h=.42): blob([(0, 0, h * .6, r, r * .74, h * .72)], c, voxel=.05, it=6); torus(r * .97, .06, W, (0, 0, h * .6), s=(1, .74, 1))
def k_sleep():
    cushion(B); cat_sleep((.05, -.05, .55), (0, 0, 0), 1.12, Y)
    for x, z, s in ((.45, 2.55, .55), (.95, 3.0, .75)): text('z', s * 1.5, (V, 'gloss'), (x, .1, z), (0, 12, 0), d=.14, b=.03, font='Inter-Black.otf')
def k_box():
    carton(2.7, 1.9, 1.35, loc=(0, .1, 0)); cat_peek((0, -.35, 1.42), (0, 0, 0), 1.02); ball(-1.75, -.9, .17, Y); ball(1.8, -.7, .12, R)
    with at((1.55, -.95, .02), (0, 0, -18)): book(.95, .2, .8, P, rot=(90, 0, 0)) if False else box(1.0, .75, .22, P, (0, 0, .11), r=.05)
def k_cheer():
    cyl(1.7, .5, B, (0, 0, .25), b=.1, seg=96); cyl(1.45, .1, '#A9CCF2', (0, 0, .52), b=.03, seg=96); cat('cheer', (0, -.05, .56), (0, 0, 0), 1.0, collar=R)
    for x, z, c, a in ((-1.9, 2.9, Y, 20), (1.85, 3.2, R, -30), (-1.5, 3.8, G, 50), (1.3, 3.95, V, 15), (-2.1, 1.7, P, -20), (2.1, 1.9, B, 40)): plate(.34, .16, (c, 'gloss'), (x, -.2, z), (10, a, 20), d=.07, r=.05)
    sparkle(.24, Y, (.1, .2, 4.05)); sparkle(.15, W, (-.8, .2, 4.2))
def k_lost():
    """404：貓坐在斷掉的虛線盡頭"""
    text('4', 2.5, (B, 'gloss'), (-1.95, .7, 1.05), (0, 0, 8), d=.6, b=.09, font='Inter-Black.otf'); text('4', 2.5, (B, 'gloss'), (1.95, .7, 1.05), (0, 0, -8), d=.6, b=.09, font='Inter-Black.otf')
    torus(.92, .34, (Y, 'gloss'), (0, .7, 1.24), (90, 0, 0)); cat('sit', (0, -.62, 0), (0, 0, 0), .78, collar=R)
    text('?', .85, (R, 'gloss'), (.95, -.4, 2.75), (0, 14, 0), d=.2, b=.04, font='Inter-Black.otf')
def k_peek(): cat_peek((0, 0, 0), (0, 0, 0), 1.25)
def k_blink(): cat_peek((0, 0, 0), (0, 0, 0), 1.25, eyes='closed')
def k_draw():
    cat('draw', (-.55, 0, 0), (0, 0, 0), 1.05, collar=B)
    for x, y, r, c in ((1.05, -1.35, .13, INK), (1.62, -1.2, .11, B), (2.12, -.92, .1, B)): sph(r, c, (x, y, r * .4), s=(1, 1, .5))
def k_search(): cat('sit', (-.55, .1, 0), (0, 0, -8), 1.0, collar=B); magnifier(1.15, (1.15, -.7, 1.55), (0, 20, 0))
def k_plan():
    calendar(3.1, 2.7, B, ((0, 0, Y), (2, 0, G), (1, 1, R), (3, 1, V), (4, 2, B), (2, 2, Y)), (.45, .5, 1.62), (0, 0, -8)); cat('sit', (-1.35, -.75, 0), (0, 0, 16), .8, collar=R); pencil(1.1, .13, Y, (1.35, -.9, .16), (0, 58, 0))
def k_bag():
    bag(1.35, B, W, (.0, .15, 0), (0, 0, 0), 'graduation-cap'); cat_peek((0, -.02, 2.0), (0, 0, 0), .78); ball(-1.4, -.6, .16, Y); ball(1.4, -.5, .12, R)
def k_gift():
    cat('cheer', (-.85, .1, 0), (0, 0, -14), .95, collar=R)
    with at((1.15, -.35, 0), (0, 0, -14)): box(1.35, 1.35, 1.05, Y, (0, 0, .52), r=.08); box(1.5, 1.5, .34, Y, (0, 0, 1.14), r=.08); box(.3, 1.53, 1.36, R, (0, 0, .67), r=.03); box(1.53, .3, 1.36, R, (0, 0, .67), r=.03); [torus(.3, .09, (R, 'gloss'), (sx * .3, 0, 1.56), (90, sx * 28, 0), s=(1.2, .8, 1)) for sx in (-1, 1)]

# ───────── 成就獎章 ─────────
def medal(c, edge, draw):
    with at((0, 0, 1.72), (0, 0, -8)):
        for sx in (-1, 1): poly(round_pts([(sx * .1, -.6), (sx * 1.15, -.6), (sx * 1.2, -1.95), (sx * .72, -1.62), (sx * .3, -1.98)][::sx], .05), .14, (edge, 'gloss'), (0, .16, 0), (0, sx * -10, 0), b=.04)
        poly(round_pts(gear_pts(1.62, 1.46, 12), .12, 5), .34, (Y, 'gloss'), b=.1); cyl(1.2, .44, (c, 'gloss'), rot=(90, 0, 0), b=.07); torus(1.2, .075, ('#FFE08A', 'gloss'), (0, -.2, 0), (90, 0, 0)); draw((0, -.26, 0))
ic = lambda n, s=1.45, pack='ph': (lambda p: icon(n, s, W, p, d=.2, b=.03, pack=pack))
tx = lambda t, s: (lambda p: text(t, s, W, p, d=.2, b=.03, font='Inter-Black.otf'))
MEDALS = dict(m1=(B, '#28598F', ic('browser')), m2=('#8B5CF6', '#6331C9', ic('magic-wand')), m3=(P, '#B3245C', ic('cursor-click')), m4=(O, '#8F5208', ic('graduation-cap')), m5=('#1B9DC4', '#0F6B88', lambda p: atom(.88, W, W, .08, p)),
    m6=('#A259FF', '#6D32D6', ic('figma-logo')), m7=(V, '#4C2A9B', ic('squares-four')), m8=('#2F74C0', '#1B3A5C', tx('TS', 1.05)), m9=('#6C5CE7', '#43248C', ic('sparkle')), m10=(G, '#0A6A50', ic('hard-drives')), m11=('#4F5BEB', '#232A8C', ic('globe-hemisphere-west')), m12=(R, '#B3382C', ic('fire')))

# ───────── 講師 ─────────
def bust(top, hair, style, **k):
    human(top, hair, style=style, loc=(0, 0, -1.55), hands=((-.78, -.2, 1.0), (.78, -.2, 1.0)), elbows=((-.86, .05, 1.35), (.86, .05, 1.35)), **k)
TEACH = dict(t1=lambda: bust('#5FCB9F', '#5B3A29', 'bun', mouth='smile', eyes='happy'), t2=lambda: bust('#3672B5', '#1B2233', 'short', glasses='#1B3A5C'), t3=lambda: bust('#22B8D6', '#3B2A20', 'short', mouth='open'),
    t4=lambda: bust('#1B3A5C', '#2B2F3A', 'short', glasses='#FFC23D', mouth='smile'), t5=lambda: bust('#4F5BEB', '#6B4A33', 'short', eyes='happy', mouth='open'), t6=lambda: bust('#8B5CF6', '#2B1B4D', 'bob'),
    t7=lambda: bust('#C9B6FF', '#7A3B2E', 'bob', glasses='#43248C'), t8=lambda: bust('#F0568F', '#1B2233', 'bun', mouth='open'), t9=lambda: bust('#F59E0B', '#20242E', 'short', glasses='#20242E', mouth='open'))

def cam(z, dist, el, x=0): return dict(target=(x, 0, z), dist=dist, el=el)
SC = {   # 名稱: (場景, 環境色, 鏡頭, 寬高)
    **{k: (globals()[k], '#EEF3FC', cam(z, dist, 12, x), (640, 640)) for k, z, dist, x in (('d_frontend', 1.45, 9.3, .1), ('d_backend', 1.35, 8.8, 0), ('d_data', 1.65, 8.8, 0), ('d_uiux', 1.8, 10.2, .32), ('d_graphic', 1.45, 8.8, .1), ('d_product', 2.15, 10.2, .1))},
    **{k: (globals()[k], '#EEF1FC', cam(z, 12.6, 11), (1000, 1000)) for k, z in (('p_course', 1.75), ('p_career', 2.1))},
    **{k: (globals()[k], '#E6EEFB', cam(z, dist, el, x), (720, 720)) for k, z, dist, el, x in (('k_sleep', 1.35, 11.2, 14, .1), ('k_box', 1.45, 11.2, 12, 0), ('k_cheer', 2.1, 11.6, 9, 0), ('k_lost', 1.5, 13, 10, 0), ('k_draw', 1.35, 10.8, 14, .25), ('k_search', 1.5, 11, 11, .2), ('k_plan', 1.55, 12.8, 11, .2), ('k_bag', 1.7, 10.6, 10, 0), ('k_gift', 1.45, 11.2, 11, 0))},
    'k_peek': (k_peek, '#E6EEFB', cam(.95, 9.0, 5), (720, 720)),
    'k_blink': (k_blink, '#E6EEFB', cam(.95, 9.0, 5), (720, 720)),
    **{k: ((lambda a=a: medal(*a)), '#F3F5FC', cam(1.42, 9.2, 4), (520, 520)) for k, a in MEDALS.items()},
    **{k: (f, '#EEF3FC', cam(1.18, 6.7, 4), (420, 420)) for k, f in TEACH.items()}}
if __name__ == '__main__':
    out, *names = sys.argv[1:]; opt = dict(a.split('=') for a in names if '=' in a); names = [n for n in names if '=' not in n] or list(SC)
    for n in names:
        reset(); fn, tint, cam, (w, h) = SC[n]
        fn()
        k = int(opt.get('px', w)) / w
        studio(tint, floor=n[0] in 'kp' and n not in ('k_peek', 'k_blink')); camera(**{**dict(lens=72), **cam}); render(f'{out}/{n}.png', round(w * k), round(h * k), int(opt.get('n', 48)), int(opt.get('th', 1)))
