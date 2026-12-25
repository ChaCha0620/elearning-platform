"""
領域圖示、首頁的兩張路徑卡、成就獎章。
python extras.py <輸出資料夾> <名稱…>   （前面加 px=600 n=32 可以改尺寸與取樣，用來試算）
"""
import sys

from things import *
from props import _front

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
    ball(.2, -1.7, .14, Y, .42); ball(1.95, -.75, .1, R, .38)
def p_career():
    """斜槓探索：同一個起點，長出不同的路"""
    cyl(2.5, .24, V, (0, 0, .12), b=.1, seg=96); cyl(2.24, .08, '#D3C4FF', (0, 0, .26), b=.03, seg=96)
    paths = (((-.2, -1.2, .4), (-.6, -.2, .7), (-1.5, .5, 1.5), (-1.75, .7, 2.5), R), ((-.2, -1.2, .4), (0, 0, .9), (.1, .6, 2.0), (.15, .8, 3.3), Y), ((-.2, -1.2, .4), (.7, -.3, .6), (1.6, .4, 1.3), (1.85, .7, 2.2), G))
    for *pts, c in paths:
        tube(pts, .13, c, smooth=True)
    for (x, y, z), c, n in (((-1.75, .7, 2.95), R, 'pencil-simple'), ((.15, .8, 3.8), Y, 'star'), ((1.85, .7, 2.65), G, 'code')):
        with at((x, y, z)): cyl(.56, .3, (c, 'gloss'), rot=(90, 0, 0), b=.1); icon(n, .66, W, (0, -.2, 0), d=.1, b=.012)
    sph(.24, (W, 'gloss'), (-.2, -1.2, .45))
    ball(1.2, -1.45, .16, Y, .44); ball(.55, -1.8, .1, R, .38); sparkle(.2, Y, (-.75, .4, 3.95)); sparkle(.14, W, (1.1, .4, 3.7))

# ───────── 成就獎章 ─────────
def medal(c, edge, draw):
    with at((0, 0, 1.72), (0, 0, -8)):
        for sx in (-1, 1): poly(round_pts([(sx * .1, -.6), (sx * 1.15, -.6), (sx * 1.2, -1.95), (sx * .72, -1.62), (sx * .3, -1.98)][::sx], .05), .14, (edge, 'gloss'), (0, .16, 0), (0, sx * -10, 0), b=.04)
        poly(round_pts(gear_pts(1.62, 1.46, 12), .12, 5), .34, (Y, 'gloss'), b=.1); cyl(1.2, .44, (c, 'gloss'), rot=(90, 0, 0), b=.07); torus(1.2, .075, ('#FFE08A', 'gloss'), (0, -.2, 0), (90, 0, 0)); draw((0, -.26, 0))
ic = lambda n, s=1.45, pack='ph': (lambda p: icon(n, s, W, p, d=.2, b=.03, pack=pack))
tx = lambda t, s: (lambda p: text(t, s, W, p, d=.2, b=.03, font='Inter-Black.otf'))
MEDALS = dict(m1=(B, '#28598F', ic('browser')), m2=('#8B5CF6', '#6331C9', ic('magic-wand')), m3=(P, '#B3245C', ic('cursor-click')), m4=(O, '#8F5208', ic('graduation-cap')), m5=('#1B9DC4', '#0F6B88', lambda p: atom(.88, W, W, .08, p)),
    m6=('#A259FF', '#6D32D6', ic('figma-logo')), m7=(V, '#4C2A9B', ic('squares-four')), m8=('#2F74C0', '#1B3A5C', tx('TS', 1.05)), m9=('#6C5CE7', '#43248C', ic('sparkle')), m10=(G, '#0A6A50', ic('hard-drives')), m11=('#4F5BEB', '#232A8C', ic('globe-hemisphere-west')), m12=(R, '#B3382C', ic('fire')))

def cam(z, dist, el, x=0): return dict(target=(x, 0, z), dist=dist, el=el)
SC = {   # 名稱: (場景, 環境色, 鏡頭, 寬高)
    **{k: (globals()[k], '#EEF3FC', cam(z, dist, 12, x), (640, 640)) for k, z, dist, x in (('d_frontend', 1.45, 9.3, .1), ('d_backend', 1.35, 8.8, 0), ('d_data', 1.65, 8.8, 0), ('d_uiux', 1.8, 10.2, .32), ('d_graphic', 1.45, 8.8, .1), ('d_product', 2.15, 10.2, .1))},
    **{k: (globals()[k], '#EEF1FC', cam(z, 12.6, 11), (1000, 1000)) for k, z in (('p_course', 1.75), ('p_career', 1.77))},
    **{k: ((lambda a=a: medal(*a)), '#F3F5FC', cam(1.42, 9.2, 4), (520, 520)) for k, a in MEDALS.items()}}
if __name__ == '__main__':
    out, *names = sys.argv[1:]; opt = dict(a.split('=') for a in names if '=' in a); names = [n for n in names if '=' not in n] or list(SC)
    for n in names:
        reset(); fn, tint, cam, (w, h) = SC[n]
        fn()
        k = int(opt.get('px', w)) / w
        studio(tint, floor=n[0] == 'p'); camera(**{**dict(lens=72), **cam}); render(f'{out}/{n}.png', round(w * k), round(h * k), int(opt.get('n', 48)), int(opt.get('th', 1)))
