"""
首頁三個階段的主角。layer：base 角色與場景、f1/f2 會漂浮的物件（分開算，網頁上才能各自動）
python hero.py <輸出資料夾> <邊長> <取樣> <執行緒> <名稱> <layer>
"""
import sys

from chars import *
from props import _front

def disc(c1, c2, r=2.55):
    cyl(r, .26, c1, (0, 0, .13), b=.1, seg=96); cyl(r - .3, .08, c2, (0, 0, .28), b=.03, seg=96)

def sign(w, txt, mat, loc, rot, flip=False, ink=W):
    h, t = .62, .34
    p = [(-w / 2, -h / 2), (w / 2 - t, -h / 2), (w / 2, 0), (w / 2 - t, h / 2), (-w / 2, h / 2)]
    if flip: p = [(-x, z) for x, z in reversed(p)]
    with at(loc, rot):
        poly(round_pts(p, .09), .2, mat, b=.05)
        arrow(.62, ink, (0, -.12, 0), (0, 180 if flip else 0, 0), w=.12, head=.2, d=.08)

def explore(layer):
    if layer == 'base':
        disc('#8B5CF6', '#C9B6FF')
        z = .32
        human('#8B5CF6', '#4C2A9B', light='#B79CFF', mouth='wavy', style='bob', loc=(-.35, .2, z), rot=(0, 0, 4), head_rot=(-4, 5, 8))
        with at((1.62, .55, z)):
            cyl(.1, 3.5, '#D9BE98', (0, 0, 1.75), b=.04); sph(.17, '#FFC23D', (0, 0, 3.55))
            sign(1.5, '', '#FF7A59', (.12, -.14, 2.98), (0, -5, -10)); sign(1.42, '', '#3672B5', (-.02, -.14, 2.24), (0, 4, 14), flip=True); sign(1.3, '', '#17A673', (.1, -.14, 1.52), (0, -3, -6))
        cat('sit', (-1.6, -1.0, z), (0, 0, 12), .56, collar='#8B5CF6', look=(14, 9))
        for x, y, r, c in ((.95, -1.55, .15, '#FFC23D'), (-.55, -1.85, .11, '#FF7A59'), (.35, -1.75, .09, W)): sph(r, (c, 'gloss'), (x, y, z + r))
    elif layer == 'f1':
        text('?', 1.5, ('#8B5CF6', 'gloss'), (-1.75, -.1, 4.45), (4, 14, 16), d=.34, b=.07, font='Inter-Black.otf')
        text('?', .82, ('#FFC23D', 'gloss'), (-2.55, .2, 3.05), (0, -16, 20), d=.22, b=.045, font='Inter-Black.otf')
    else:
        text('?', .98, ('#C9B6FF', 'gloss'), (.72, .2, 5.0), (0, -10, -10), d=.24, b=.05, font='Inter-Black.otf')
        sparkle(.24, '#FFC23D', (2.55, 0, 4.75)); sparkle(.15, W, (-.55, 0, 5.25))

def search(layer):
    if layer == 'base':
        disc('#3672B5', '#A9CCF2'); z = .32
        with at((.95, .75, z), (0, 0, -14)):              # 螢幕：搜尋列＋課程卡
            cyl(.62, .1, '#DCE4F0', (0, .1, .05), b=.04); cyl(.12, .8, '#C9D4E5', (0, .1, .45), b=.02)
            with at((0, 0, 2.02), (-3, 0, 0)):
                plate(3.5, 2.5, INK, d=.22, r=.24, b=.08)
                with face(.22):
                    ui(0, 0, 3.28, 2.28, '#F3F7FD', r=.17, t=.03, b=.01)
                    with face(.27):
                        ui(0, .82, 2.8, .36, W, t=.08); dot(1.16, .82, .13, '#3672B5', up=.06); lines(-1.22, .82, 1.1, 1, '#B9C8DD', h=.09)
                        for i, (x, c) in enumerate(((-.98, '#FF9F8E'), (0, '#FFC23D'), (.98, '#5FCB9F'))):
                            ui(x, -.32, .84, 1.42, W, r=.1, t=.07)
                            with face(.41): ui(x, .06, .72, .5, c, r=.07, t=.05); lines(x - .32, -.38, .62, 2, '#C3CFE0', h=.08, gap=.16)
                        dot(.98 + .28, .3, .19, '#17A673', up=.1, t=.1); 
                        with face(.68): check(.2, W, (1.26, -_front[-1] - .06, .3), r=.17)
        human('#3672B5', '#1B2A4A', light='#7FB0E6', glasses='#1B3A5C', style='short', loc=(-1.15, -.1, z), rot=(0, 0, 14), head_rot=(-3, -4, 10),
              hands=((-.98, -.62, 1.62), (.86, -.72, 2.1)), elbows=((-.86, .1, 1.35), (.84, .05, 1.45)))
        cat('sit', (.62, -1.35, z), (0, 0, 16), .54, collar='#FF7A59')
        sph(.14, ('#FFC23D', 'gloss'), (1.75, -1.2, z + .14)); sph(.1, ('#FF7A59', 'gloss'), (-1.95, -1.0, z + .1))
    elif layer == 'f1':                                   # 放大鏡
        with at((.12, -1.02, 2.85), (0, 26, -6)):
            torus(.55, .1, ('#FFC23D', 'gloss'), rot=(90, 0, 0)); cyl(.5, .05, ('#DDEBFF', 'gloss'), rot=(90, 0, 0), b=.02)
            capsule((0, 0, -.62), (0, 0, -1.3), .12, '#1B3A5C'); cyl(.13, .16, ('#DCE4F0', 'metal'), (0, 0, -.66), b=.03)
    else:
        with at((-2.45, -.2, 4.2), (0, 9, 18)):
            plate(1.15, 1.35, W, d=.14, r=.17)
            with face(.14): picture(0, .24, .97, .62, r=.1); lines(-.44, -.27, .86, 2, '#C3CFE0', h=.09, gap=.19)
        sparkle(.22, '#FFC23D', (2.65, 0, 4.55)); sparkle(.14, W, (-1.3, 0, 5.15))

def progress(layer):
    if layer == 'base':
        disc('#0B8F68', '#A6E3CB'); z = .32
        H = (.55, 1.0, 1.5, 2.05); C = ('#BDEBD8', '#7FD9B6', '#3DBF92', '#12A078')
        for i, (h, c) in enumerate(zip(H, C)): box(.92, .92, h, c, (-1.5 + i * 1.0, .35, z + h / 2), r=.09)
        human('#0B8F68', '#0F3D31', light='#5FD3AE', style='bun', eyes='happy', mouth='open', loc=(1.5, .35, z + 2.05), s=.78, rot=(0, 0, 6), head_rot=(-5, 4, 0),
              hands=((-1.0, -.12, 2.75), (.95, -.3, 1.75)), elbows=((-.92, .0, 2.05), (.88, .05, 1.4)))
        with at((1.86, .3, z + 2.05), (0, 7, 0)):        # 旗子
            cyl(.045, 2.9, W, (0, 0, 1.45), b=.01); sph(.09, '#FFC23D', (0, 0, 2.93))
            poly(round_pts([(.03, 2.8), (1.12, 2.5), (.03, 2.12)], .08), .1, ('#FF7A59', 'gloss'), b=.035)
        cat('cheer', (-.5, .12, z + 1.0), (0, 0, 14), .5, collar='#FFC23D')
        pts = [(-1.5, -.6, z + 1.15), (-.5, -.6, z + .55), (.5, -.6, z + 2.0), (1.5, -.6, z + 1.3)]
        sph(.15, ('#FFC23D', 'gloss'), (-1.35, -1.45, z + .15)); sph(.1, ('#FF7A59', 'gloss'), (.9, -1.6, z + .1)); sph(.12, (W, 'gloss'), (0, -1.75, z + .12))
    elif layer == 'f1':                                   # 雷達圖
        with at((-1.85, .1, 4.35), (0, -8, 20)):
            plate(1.75, 1.75, W, d=.16, r=.3)
            with face(.16):
                y = -_front[-1]
                for r, c in ((.66, '#DDF3EA'), (.4, '#BDEBD8')): poly(ngon_pts(r, 6, 90), .04, c, (0, y - (.02 if r > .5 else .05), 0), b=.012)
                q = (.62, .34, .55, .42, .6, .36)
                P = [(q[i] * math.cos(rad(90 + 60 * i)), q[i] * math.sin(rad(90 + 60 * i))) for i in range(6)]
                poly(round_pts(P, .05), .05, '#17A673', (0, y - .1, 0), b=.015)
                for x, k in P: sph(.06, ('#FFC23D', 'gloss'), (x, y - .15, k))
    else:
        sparkle(.26, '#FFC23D', (.35, 0, 5.0)); sparkle(.16, W, (-.3, 0, 5.6)); poly(round_pts(star_pts(.3, .15), .05), .2, ('#FFC23D', 'gloss'), (3.05, 0, 4.1), (0, 14, -10), b=.07)

SCENES = dict(explore=(explore, '#EFE8FF'), search=(search, '#E2EDFB'), progress=(progress, '#E2F6EE'))
if __name__ == '__main__':
    out, (px, n, threads), (name, layer) = sys.argv[1], map(int, sys.argv[2:5]), sys.argv[5:7]
    reset(); fn, tint = SCENES[name]; fn(layer)
    studio(tint, floor=layer == 'base'); camera((0, 0, 2.7), 16.6, 0, 9, 72)
    render(f'{out}/hero-{name}-{layer}.png', px, px, n, threads)
