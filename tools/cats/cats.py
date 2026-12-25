"""
貓的原圖 → public/art/k-<名稱>.webp：去背、裁掉空白、縮放後放進 640×640 的透明畫布，腳貼著下緣。

  python tools/cats/cats.py [名稱 …]

讀 raw/<名稱>.png（沒有的跳過）。去背用 BiRefNet lite 的 ONNX 檔，路徑寫在環境變數 BIREFNET。
"""
import os
import sys
from pathlib import Path

import numpy as np
import onnxruntime as ort
from PIL import Image, ImageDraw
from scipy.ndimage import binary_dilation, binary_erosion, binary_fill_holes, distance_transform_edt, gaussian_filter, label

HERE = Path(__file__).parent.resolve()
RAW = Path(os.environ.get('RAW') or HERE / 'raw')
OUT = Path(os.environ.get('ART') or HERE / '../../public/art')
SIDE = 640

# 名稱 → 設定
#   fit   最寬、最高佔畫布幾成
#   bust  只有上半身：下緣修成往兩側收的圓弧
#   flip  左右翻面
#   ledge 趴在邊緣上：(邊緣的 y, [(爪子中心 x, 半寬), …])，邊緣以下只留爪子
#   table 坐在圓桌後面：桌面以下（桌腳、貓腳）拿掉，沿著桌緣收邊。寫桌面的形狀：
#         (中心 x, 半寬, 後緣的 y, 後緣弧高, 前緣的 y, 前緣弧高)
#   warm  桌子、椅子、紙箱會被當成背景去掉：背景是冷色，用顏色把暖色的東西補回來（數字越大，越不會把地上的影子算進去）
#   solid 一定要留下的東西，沿著邊緣描一圈：[(x, y), …]
#   like  和另一隻同一個輪廓、同一個位置，只換表情（兩張疊起來才不會跳）
#   frame 和另一隻是同一個身體，但手的位置不同：用那一隻的大小與位置，輪廓是自己的
#   ball  把筷子上的點切成單獨一張：(中心 x, 中心 y, 半徑大約多少)
LAPTOP = [(29, 421), (31, 416.5), (36, 413.5), (280, 420), (289, 422.5), (296, 427.5), (299.5, 434), (318.5, 499), (366, 651), (438, 653), (527, 664), (552, 668), (610, 676.5), (614, 677.5), (614, 686.5),
          (600, 693), (580, 696.5), (540, 701), (500, 704.5), (460, 708), (420, 711.5), (400, 713.5), (380, 714.5), (360, 713.5), (340, 711), (215, 695), (160, 686.5), (120, 678), (112, 675), (109.5, 669), (104, 650), (53, 500)]

CATS = {
    'dot': dict(flip=True, ball=(738, 316, 44)), 'dot-blink': dict(like='dot'),
    'polite': dict(), 'polite-peek': dict(ledge=(677, [(247, 84), (604, 84)])),
    'huh': dict(), 'pop': dict(bust=True), 'pop-open': dict(like='pop'),
    'clap': dict(), 'clap-close': dict(frame='clap'), 'which': dict(), 'wow': dict(), 'plate': dict(table=(446, 428.5, 704.7, 50.6, 737.3, 65)), 'void': dict(),
    'happy': dict(), 'side': dict(bust=True), 'please': dict(bust=True), 'cry': dict(bust=True), 'type': dict(solid=LAPTOP), 'plan': dict(table=(445, 427, 701.6, 36, 736, 46.8), warm=0), 'box': dict(warm=.05), 'flat': dict(),
    'cough': dict(bust=True), 'gasp': dict(bust=True), 'hide': dict(), 'suit': dict(table=(416, 404, 687, 0, 717, 160)), 'banana': dict(), 'jam': dict(bust=True)
}


def matte(net, im):
    """每個像素有多少是貓：0–1"""
    a = np.asarray(im.resize((1024, 1024), Image.LANCZOS), np.float32) / 255
    a = (a - [.485, .456, .406]) / [.229, .224, .225]
    y = net.run(None, {net.get_inputs()[0].name: a.transpose(2, 0, 1)[None].astype(np.float32)})[-1][0, 0]
    y = 1 / (1 + np.exp(-y)); y = (y - y.min()) / (y.max() - y.min())
    y = np.asarray(Image.fromarray((y * 255).astype(np.uint8)).resize(im.size, Image.LANCZOS), np.float32) / 255
    return np.clip((y - .02) / .96, 0, 1)


def foreground(rgb, al):
    """毛的邊緣混到了背景的顏色：用附近的純貓毛與純背景，推回貓毛本來的顏色"""
    out = rgb.copy(); cat = (al > .97).astype(np.float32); bg = (al < .03).astype(np.float32)
    F, B = np.zeros_like(rgb), np.zeros_like(rgb); has_f, has_b = np.zeros_like(al), np.zeros_like(al)
    spread = lambda m, s: np.stack([gaussian_filter(rgb[..., c] * m, s) for c in range(3)], -1)
    for s in (3, 8, 20):
        for mask, tone, has in ((cat, F, has_f), (bg, B, has_b)):
            k = gaussian_filter(mask, s); new = (has == 0) & (k > 1e-3)
            tone[new] = spread(mask, s)[new] / k[new][:, None]; has[new] = 1
    e = (al >= .03) & (al <= .97); a = al[e][:, None]
    guess = (rgb[e] - (1 - a) * B[e]) / np.maximum(a, .08); w = np.clip(a * 1.2 - .1, 0, 1)
    out[e] = np.clip(guess * w + F[e] * (1 - w), 0, 1)
    return out


def tidy(al):
    """去掉沒有連在貓身上的小碎片"""
    parts, n = label(al > .3)
    if n < 2: return al
    size = np.bincount(parts.ravel()); size[0] = 0
    keep = np.isin(parts, np.where(size > size.max() * .02)[0])
    return al * np.clip(gaussian_filter(keep.astype(np.float32), 2) * 2, 0, 1)


def disc(size, table):
    """桌面的形狀：後緣與前緣兩條弧線之間"""
    H, W = size; cx, rx, y1, a1, y2, a2 = table; x, y = np.arange(W)[None], np.arange(H)[:, None]; k = np.sqrt(np.clip(1 - ((x - cx) / rx) ** 2, 0, 1))
    return np.clip(np.minimum(np.minimum(y - (y1 - a1 * k), y2 + a2 * k - y), rx - np.abs(x - cx)) + .5, 0, 1), y2 + a2 * k


def shape(size, points, k=4):
    """描出來的形狀"""
    H, W = size; page = Image.new('L', (W * k, H * k)); ImageDraw.Draw(page).polygon([(x * k, y * k) for x, y in points], fill=255)
    return np.asarray(page.resize((W, H), Image.BOX), np.float32) / 255


def warm_things(rgb, least):
    """暖色的部分佔幾成，中間的小洞補滿"""
    m = np.clip((rgb[..., 0] - rgb[..., 2] - least) / .1, 0, 1); parts, n = label(m > .5); size = np.bincount(parts.ravel()); size[0] = 0
    big = np.isin(parts, np.where(size > size.max() * .05)[0]); m = m * np.clip(gaussian_filter(big.astype(np.float32), 2) * 2, 0, 1)
    return np.where(binary_fill_holes(big), np.maximum(m, binary_erosion(binary_fill_holes(big), iterations=2)), m)


def cutout(net, src, al=None, table=None, warm=None, solid=None):
    im = Image.open(src).convert('RGB'); rgb = np.asarray(im, np.float32) / 255
    if al is None: al = tidy(matte(net, im))
    if warm is not None: al = np.maximum(al, warm_things(rgb, warm))
    if solid: al = np.maximum(al, shape(al.shape, solid))
    if table: top, edge = disc(al.shape, table); al = np.maximum(al * (np.arange(al.shape[0])[:, None] < edge), top)
    return np.dstack([foreground(rgb, al), al])


def picture(a):
    return Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA')


def split_ball(a, at):
    """筷子夾著的藍點 → 拿掉點的貓、單獨的點"""
    H, W = a.shape[:2]; yy, xx = np.mgrid[0:H, 0:W]; r, b, al = a[..., 0], a[..., 2], a[..., 3]
    near = np.hypot(xx - at[0], yy - at[1]) < at[2] * 1.4; blue = np.clip((b - r - .05) / .12, 0, 1) * near; m = (blue > .6) & (al > .5)
    x0, x1, y0, y1 = xx[m].min(), xx[m].max(), yy[m].min(), yy[m].max(); cx, cy, R = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0 + y1 - y0) / 4
    cat = a.copy(); cat[..., 3] = al * (1 - blue); cat[..., 3][(cat[..., 3] < .12) & near] = 0
    # 被筷子遮住的地方，用最近的藍色補起來
    far = np.hypot(xx - cx, yy - cy); stick = binary_dilation((blue < .8) & (yy > cy) & (far < R + 4) & (r > b * .75), iterations=5); hole = stick | (far > R - 1.5)
    near_blue = distance_transform_edt(hole, return_distances=False, return_indices=True); fill = a[..., :3][tuple(near_blue)]
    fill = np.stack([gaussian_filter(fill[..., c], 3.5) for c in range(3)], -1); w = gaussian_filter(hole.astype(np.float32), 1.4)[..., None]; rgb = a[..., :3] * (1 - w) + fill * w
    grey = (rgb @ np.array([.3, .59, .11]))[..., None]; rgb = (rgb - grey) * .62 + grey      # 收一點飽和度，靠近主色
    s, X, Y = int(R + 3), round(cx), round(cy)
    return cat, np.dstack([rgb, np.clip(R + .2 - far, 0, 1)])[Y - s:Y + s, X - s:X + s]


def over_ledge(a, y, paws):
    """邊緣以下只留爪子"""
    H, W = a.shape[:2]; yy, xx = np.mgrid[0:H, 0:W]
    paw = np.max([np.clip((1.08 - np.abs((xx - x) / w) ** 4 - np.clip((yy - y) / (w * .8), 0, None) ** 4) * 6, 0, 1) for x, w in paws], 0)
    a = a.copy(); a[..., 3] *= np.where(yy < y, 1, paw); return a


def arc(im, depth=.2):
    """上半身的下緣原本是一刀切平，改成往兩側收的圓弧"""
    w, h = im.size; x = np.linspace(-1, 1, w)[None]; y = np.arange(h)[:, None]
    edge = h - 1 - depth * w * (1 - np.sqrt(np.clip(1 - x ** 2, 0, 1)))
    a = np.asarray(im).copy(); a[..., 3] = (a[..., 3] * np.clip(edge - y + .5, 0, 1)).astype(np.uint8)
    return Image.fromarray(a, 'RGBA')


def place(im, box, fit=(1, 1), bust=False, flip=False, **_):
    im = im.crop(box)
    if bust: im = arc(im)
    if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    k = min(SIDE * fit[0] / im.width, SIDE * fit[1] / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    page = Image.new('RGBA', (SIDE, SIDE)); page.alpha_composite(im, ((SIDE - im.width) // 2, SIDE - im.height))
    return page


def bounds(im):
    return im.getchannel('A').point(lambda v: 255 * (v > 12)).getbbox()


def save(im, name, quality=84):
    to = OUT / f'k-{name}.webp'; im.save(to, quality=quality, method=6, alpha_quality=90); print(f'{to.name}　{to.stat().st_size // 1024} KB', flush=True)


def make(net, name):
    o = CATS.get(name, {}); base = o.get('like')
    if 'frame' in o:
        return save(place(picture(whole(net, name)), bounds(picture(whole(net, o['frame']))), **CATS.get(o['frame'], {})), name)
    if base:
        # 同一隻貓的另一格：輪廓和位置都照原本那一格
        first = whole(net, base); a = cutout(net, RAW / f'{name}.png', whole.alpha[base]); a[..., 3] = first[..., 3]
        return save(place(picture(a), bounds(picture(first)), **CATS.get(base, {})), name)
    a = whole(net, name); save(place(picture(a), bounds(picture(a)), **o), name)
    if name in whole.ball:
        ball = picture(whole.ball[name]); save(ball.transpose(Image.FLIP_LEFT_RIGHT) if o.get('flip') else ball, f'{name}-ball', 88)


def whole(net, name):
    if name not in whole.done:
        o = CATS.get(name, {}); a = cutout(net, RAW / f'{name}.png', **{k: o[k] for k in ('table', 'warm', 'solid') if k in o}); whole.alpha[name] = a[..., 3].copy()
        if 'ledge' in o: a = over_ledge(a, *o['ledge'])
        if 'ball' in o: a, whole.ball[name] = split_ball(a, o['ball'])
        whole.done[name] = a
    return whole.done[name]


whole.done, whole.alpha, whole.ball = {}, {}, {}


# 轉圈貓的五個角度：正面、右前、右、右後、背面；數字是四隻腳的中心在圖寬的哪裡，轉起來以它為軸
SPIN = {'oiia0': .57, 'oiia1': .53, 'oiia2': .54, 'oiia3': .57, 'oiia4': .49}


def turntable(net, side=360):
    """五個角度 → 八格連續圖，剩下三格左右翻面。每一格一樣高，才不會忽大忽小"""
    views = [picture(cutout(net, RAW / f'{n}.png')) for n in SPIN]; views = [v.crop(bounds(v)) for v in views]; axis = [*SPIN.values()]
    tall = side * min(.97, *(v.height / v.width / 2 / max(x, 1 - x) for v, x in zip(views, axis)))
    strip = Image.new('RGBA', (side * 8, side))
    for i in range(8):
        k = i if i < 5 else 8 - i; v = views[k]; v = v.resize((round(v.width * tall / v.height), round(tall)), Image.LANCZOS); left = round(side / 2 - v.width * axis[k])
        cell = Image.new('RGBA', (side, side)); cell.alpha_composite(v, (max(0, left), side - v.height)); strip.paste(cell if i < 5 else cell.transpose(Image.FLIP_LEFT_RIGHT), (side * i, 0))
    save(strip, 'oiia')


if __name__ == '__main__':
    options = ort.SessionOptions(); options.intra_op_num_threads = 4
    net = ort.InferenceSession(os.environ['BIREFNET'], options, providers=['CPUExecutionProvider'])
    for n in sys.argv[1:] or [*CATS, 'oiia']:
        if n == 'oiia' and all((RAW / f'{v}.png').exists() for v in SPIN): turntable(net)
        elif (RAW / f'{n}.png').exists(): make(net, n)
