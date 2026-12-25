"""後端開發的封面"""
from things import *
from props import _front
from covers_frontend import tag, person, code
from covers_uiux import magnifier
G, L, D, Y, R, B = '#12A078', '#B5EAD7', '#0B4A3C', '#FFC23D', '#FF7A59', '#2F86E8'
TINT = '#E0F6EE'

def hexa(R_, mat, loc, rot=(0, 0, 0), d=.4): return poly(round_pts(ngon_pts(R_, 6, 30), R_ * .12), d, mat, loc, rot, b=.09)
def cable(pts, c=INK, r=.07): tube(pts, r, c, smooth=True)

def c43():                                      # Node.js：伺服器入門
    server(4, 2.4, 1.5, .56, W, '#D6F2E7', loc=(.55, .5, 0), rot=(0, 0, -10)); cat('cheer', (.55, .4, 2.24), (0, 0, -6), .5, collar=G)
    hexa(.92, ('#5FA04E', 'gloss'), (-2.05, -.3, 1.85), (0, 0, 18)); 
    with at((-2.05, -.3, 1.85), (0, 0, 18)): text('JS', .78, W, (0, -.23, -.02), d=.08, b=.014, font='Inter-Black.otf')
    cable([(-2.0, -.2, .95), (-1.9, -.7, .15), (-.9, -1.0, .1), (-.3, -.5, .3)], G)
    with at((2.45, -1.0, .72), (0, 5, -18)):
        with window(1.5, 1.25, INK, '#26375A', d=.14, r=.16): text('200 OK', .25, '#6FE3B0', (0, -_front[-1] - .05, -.16), d=.03, b=.004, font='Inter-Bold.otf')
    ball(-2.6, -1.4, .22, Y); ball(.6, -1.75, .15, R)

def c44():                                      # SQL
    database(1.25, 3, (B, G, Y), .1, .62, (-.95, .4, 0)); cat('sit', (-.95, .3, 2.1), (0, 0, 6), .5, collar=G)
    with at((1.65, .1, 1.6), (-4, 0, -16)):
        plate(2.7, 2.5, W, d=.18, r=.2)
        with face(.18):
            ui(0, .92, 2.4, .42, G, r=.12, t=.08)
            for i in range(3):
                for j in range(4): ui(-.8 + i * .8, .4 - j * .44, .7, .34, ('#FFE08A' if (i, j) in ((1, 1), (2, 1), (0, 1)) else '#E8F0F6'), r=.08, t=.09 if j == 1 else .05)
    key(.62, Y, (-2.6, -.9, .85), (0, -18, 20)); ball(.45, -1.5, .22, R); ball(2.75, -1.4, .15, Y)

def plug(mat, loc, rot=(0, 0, 0), s=1):
    with at(loc, rot, s): cyl(.62, .95, (mat, 'gloss'), (0, 0, 0), b=.16); cyl(.4, .3, W, (0, 0, -.6), b=.06); [box(.16, .24, .55, ('#DCE4F0', 'metal'), (x, 0, .68), r=.04) for x in (-.26, .26)]
def socket(mat, loc, rot=(0, 0, 0), s=1):
    with at(loc, rot, s): cyl(.66, 1.0, (mat, 'gloss'), (0, 0, 0), b=.16); cyl(.4, .3, W, (0, 0, -.62), b=.06); [box(.2, .28, .1, INK, (x, 0, .5), r=.03) for x in (-.26, .26)]
def c45():                                      # REST API：插頭和插座
    plug(R, (-.95, .4, 2.2), (0, 90, 0), 1.15); socket(G, (1.55, .4, 2.2), (0, -90, 0), 1.15)
    cable([(-1.9, .4, 2.2), (-2.7, .3, 2.2), (-3.0, .1, 1.3), (-2.2, -.2, .5), (-3.3, -.4, .15)], R, .12); cable([(2.5, .4, 2.2), (3.2, .3, 2.0), (3.0, .1, .9), (3.6, .0, .2)], G, .12)
    for a in (-40, 0, 40): capsule((.3 + .5 * math.sin(rad(a)), .3, 2.95 + .0 + .35 * math.cos(rad(a))), (.3 + .8 * math.sin(rad(a)), .3, 2.95 + .62 * math.cos(rad(a))), .06, Y)
    cat('sit', (-1.35, -.95, 0), (0, 0, 14), .62, collar=R)
    tag('GET', 1.1, W, G, (.55, -1.0, .75), (0, -4, -6), .34); tag('/users', 1.5, INK, '#6FE3B0', (2.05, -1.1, .62), (0, 4, -14), .3); ball(.95, -1.75, .16, Y)

def c46():                                      # 驗證與授權
    padlock(1.45, Y, '#E6ECF5', (-1.0, .3, .1), (0, 0, 12)); key(1.15, R, (.95, -.75, 1.0), (0, 40, -14))
    with at((1.75, .3, 2.75), (0, 7, -18)):
        plate(2.1, 1.5, W, d=.14, r=.2)
        with face(.14): avatar(-.55, .12, .36, G, up=.02); lines(.02, .3, .8, 3, '#C3CFE0', h=.1, gap=.22); ui(0, -.52, 1.8, .2, L, r=.06); dot(.85, .6, .24, G, up=.05, t=.12)
        with face(.4): check(.26, W, (.85, -_front[-1] - .05, .6), r=.16)
    with bubble(1.5, .75, D, (-2.45, -.9, .85), (0, -5, 18), 'r'):
        for i in range(4): sph(.085, (W, 'gloss'), (-.42 + i * .28, -.14, 0))
    ball(2.6, -1.2, .24, Y); ball(.1, -1.55, .16, W)

def c47():                                      # Docker：載貨櫃的鯨魚
    whale(1.32, '#2F86E8', (.15, .1, 1.18), (0, 0, 10))
    Cc = (R, Y, G, W, '#FF9A5A', L)
    for i, (x, z) in enumerate(((-1.35, 2.28), (-.55, 2.28), (.25, 2.28), (-.95, 2.76), (-.15, 2.76), (-.55, 3.24))): container(.76, .8, .45, Cc[i], (x + .1, .1 + x * -.12, z), (0, 0, 10))
    for x, y, s in ((-2.6, -.8, .8), (-1.6, -1.2, .62), (2.5, -.8, .7), (1.5, -1.25, .85), (-.2, -1.35, .7)): blob([(x, y, .12, s * .62, s * .5, .24), (x + s * .5, y + .1, .06, s * .4, s * .4, .18)], '#BFE3FF', it=5)
    tube([(-1.25, .1, 2.05), (-1.25, .1, 2.1)], .01, W); ball(2.75, -1.6, .2, Y)

def leaf(s, mat, vein, loc, rot=(0, 0, 0)):
    with at(loc, rot, s):
        P = curve_profile([(0, -1.25), (.62, -.55), (.7, .2), (.36, .95), (0, 1.5), (-.36, .95), (-.7, .2), (-.62, -.55), (0, -1.25)], 8)[:-1]
        poly(P, .34, (mat, 'gloss'), b=.13, seg=6); tube([(0, -.2, 1.15), (0, -.22, -1.6)], .06, vein)
        for z in (.55, .1, -.35): 
            for sx in (-1, 1): tube([(0, -.2, z - .16), (sx * .36, -.19, z + .1)], .035, vein)
def c48():                                      # MongoDB：葉子與文件
    leaf(1.18, '#13AA52', '#C8F2DA', (-1.15, .4, 1.95), (0, 8, 12))
    for i, (x, y, z, r) in enumerate(((1.9, .8, 2.5, -8), (1.6, .3, 2.2, -12), (1.3, -.3, 1.85, -16))):
        with at((x, y, z), (0, 0, r)):
            plate(2.1, 2.5, (L, '#DDF5EA', W)[i], d=.12, r=.18)
            if i == 2:
                with face(.12): code(-.85, .9, [(0, [(.16, D)]), (1, [(.5, G), (.6, Y)]), (1, [(.4, G), (.75, R)]), (1, [(.62, G), (.3, B)]), (2, [(.4, G), (.5, Y)]), (2, [(.5, G), (.4, R)]), (0, [(.16, D)])])
    ball(-2.7, -1.1, .3, Y); ball(-.2, -1.5, .2, R); ball(2.8, -1.3, .16, G)

def c80():                                      # 串接大型語言模型
    server(3, 1.8, 1.3, .62, W, '#D6F2E7', loc=(-2.0, .6, 0), rot=(0, 0, 16))
    with bubble(2.9, 1.75, W, (1.05, .4, 2.45), (0, 0, -10), 'l', d=.3):
        with face(.3): lines(-1.1, .42, 1.9, 3, '#B9D6CB', h=.14, gap=.32, last=.5); ui(.32, -.22, .1, .26, G, r=.02)
        sparkle(.36, Y, (1.1, -.3, .5))
    cable([(-1.2, .1, .5), (-.4, -.5, .15), (.3, -.7, .3), (.55, -.3, 1.1)], Y, .09)
    with at((1.35, -.75, 0), (0, 0, -12)): robot(.66, W, G, '#8CFFD2', wave=True)
    tag('POST /chat', 1.95, INK, '#6FE3B0', (-1.2, -1.45, .42), (0, 0, 8), .27)
    for i in range(3): sph(.12, ((Y, R, W)[i], 'gloss'), (-.75 + i * .33, -.75 - i * .06, .78 + .18 * i))
    ball(2.85, -1.2, .24, R)

def parcel(s, loc, rot=(0, 0, 0), c='#E9BE86', t=W):
    with at(loc, rot): box(s, s * .8, s * .74, c, (0, 0, s * .37), r=.05); box(s * .2, s * .82, s * .76, t, (0, 0, s * .372), r=.02)
def c49():                                      # 電商 API：伺服器連著輸送帶
    server(4, 1.9, 1.35, .64, '#EAF7F1', '#BFEADB', loc=(-1.95, .7, 0), rot=(0, 0, 14))
    with at((.95, -.3, 0), (0, 0, -8)):
        box(4.2, 1.35, .22, INK, (0, 0, .78), r=.1)
        for i in range(9): cyl(.09, 1.4, '#8FA6B8', (-1.85 + i * .46, 0, .9), (90, 0, 0), b=.02)
        for x in (-1.7, 1.7): box(.16, 1.1, .7, '#8FA6B8', (x, 0, .35), r=.04)
        parcel(.95, (-1.3, 0, .97), (0, 0, 6)); parcel(1.15, (.15, 0, .97), (0, 0, -6), '#F2CE9C', R); bag(.72, Y, W, (1.5, .0, .97), (0, 0, -12))
    card_pay(1.5, B, (1.9, .6, 3.05), (0, 10, -14)); 
    with at((.05, .3, 3.0), (0, -6, 6)): dotb(G)
    ball(-2.7, -1.2, .24, Y); ball(2.8, -1.6, .2, R)
def dotb(c): cyl(.46, .2, (c, 'gloss'), rot=(90, 0, 0), b=.07); check(.5, W, (0, -.16, 0), r=.15)

def bell(s, mat, loc, rot=(0, 0, 0)):
    with at(loc, rot, s):
        lathe(curve_profile([(1.15, 0), (1.12, .12), (.86, .5), (.78, 1.2), (.55, 1.75), (.2, 1.98), (.0, 2.0)], 7), (mat, 'gloss')); sph(.17, (mat, 'gloss'), (0, 0, 2.08)); sph(.3, '#E09A12', (0, 0, -.06)); torus(1.13, .08, (mat, 'gloss'), (0, 0, .05))
def c50():                                      # 即時通知
    bell(1.18, Y, (-.1, .3, .75), (0, 14, 0)); sph(.42, (R, 'gloss'), (1.0, -.55, 2.95)); text('3', .5, W, (1.0, -.99, 2.95), d=.05, b=.01, font='Inter-Black.otf')
    for sx in (-1, 1):
        for r in (1.75, 2.2): tube([(-.1 + sx * r * math.cos(rad(a)), .3, 1.9 + r * math.sin(rad(a))) for a in range(-24, 25, 6)], .07, L if r < 2 else '#3E8F78')
    for x, y, z, r, c, i in ((-2.35, -.75, .95, 16, G, 'chat-circle-dots'), (2.35, -.75, 1.15, -16, B, 'shopping-cart-simple')):
        with at((x, y, z), (0, 0, r)):
            plate(1.9, .82, W, d=.16, r=.22)
            with face(.16): dot(-.6, 0, .27, c, t=.08); lines(-.2, .13, .92, 2, '#B9C8DD', h=.1, gap=.25)
            icon(i, .3, W, (-.6, -.2, 0), d=.04, b=.004)
    ball(.55, -1.6, .2, R); ball(-1.15, -1.55, .14, W)

def c51():                                      # 微服務
    Q = {'g': (0, 0, 1.95), 'a': (-1.95, .3, 3.0), 'b': (1.95, .3, 3.0), 'c': (-2.35, -.3, 1.05), 'd': (2.35, -.3, 1.05), 'e': (0, -.9, .5)}
    for k in 'abcde': tube([Q['g'], Q[k]], .075, '#6FCBAE')
    for k, t in zip('abcde', (.55, .5, .45, .6, .5)): p = Vector(Q['g']).lerp(Vector(Q[k]), t); sph(.13, (Y, 'glow'), tuple(p))
    for k, c, i, r in (('a', B, 'user', 14), ('b', R, 'shopping-cart-simple', -14), ('c', Y, 'package', 20), ('d', '#8B7BFF', 'credit-card', -20), ('e', '#3BB6E8', 'envelope-simple', 0)):
        with at(Q[k], (0, 0, r)): box(1.08, .95, 1.0, c, r=.2); icon(i, .62, W, (0, -.51, 0), d=.07, b=.008)
    with at(Q['g'], (0, 0, 0)): hexa(.98, W, (0, 0, 0), d=.9); icon('shield-check', .95, G, (0, -.5, 0), d=.1, b=.015)
    ball(-1.3, -1.6, .18, R); ball(1.75, -1.7, .14, Y)
