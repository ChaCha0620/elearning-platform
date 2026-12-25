"""把算好的透明圖（out/*.png）轉成網站用的 WebP"""
import os

import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '../..')


def tint(im, deep, strength=.62, fade=.13, floor=0):
    """灰色的影子改成底色的深色，靠近邊緣時淡出；物件本身不受影響。floor 以下很淡的影子直接拿掉"""
    a = np.asarray(im.convert('RGBA')).astype(np.float32) / 255
    rgb, al = a[..., :3], a[..., 3]
    # 影子幾乎全黑而且半透明；物件邊緣的反鋸齒像素比較亮，不會被當成影子
    w = np.clip(1 - rgb.max(-1) / .16, 0, 1) * np.clip((1 - al) / .06, 0, 1)
    d = np.array([int(deep[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
    h, wd = al.shape
    y, x = np.mgrid[0:h, 0:wd]
    edge = np.minimum(np.minimum(x, wd - 1 - x) / wd, np.minimum(y, h - 1 - y) / h)
    soft = np.clip(edge / fade, 0, 1); soft = soft * soft * (3 - 2 * soft)
    out = np.empty_like(a)
    shade = np.clip((al - floor) / (1 - floor), 0, 1) * strength * soft
    # 物件邊緣的像素混到了旁邊的黑影，會變成一圈黑線：算出物件佔幾成，剩下的換成淡的影子
    v = rgb.max(-1)
    near = lambda m, size: np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(size))) / 255
    touch = (al > .5) & (w < .9) & (near((w > .5) & (al > .4), 5) > .5)
    part = np.where(touch, np.clip(v / np.maximum(near(v, 9), 1e-3), .02, 1), 1)
    dark = near(shade * (w > .5), 5) * (1 - part)
    cap = np.dstack([near(rgb[..., c], 5) for c in range(3)])          # 還原出來的顏色不能比旁邊的物件還亮
    edge_rgb, edge_al = np.minimum(rgb / part[..., None], cap), part + dark
    mixed = (edge_rgb * part[..., None] + d * dark[..., None]) / np.maximum(edge_al, 1e-3)[..., None]
    out[..., :3] = np.where((part < 1)[..., None], mixed, rgb * (1 - w[..., None]) + d * w[..., None])
    out[..., 3] = np.where(part < 1, edge_al, al * (1 - w) + shade * w)
    return Image.fromarray((np.clip(out, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA')


def square(im, pad):
    """裁到物件邊緣再補成正方形：小尺寸的圖示才看得清楚"""
    x0, y0, x1, y1 = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
    s = max(x1 - x0, y1 - y0) * (1 + 2 * pad); cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    box = Image.new('RGBA', (round(s), round(s)))
    box.alpha_composite(im.crop((x0, y0, x1, y1)), (round(s / 2 - (x1 - x0) / 2), round(s / 2 - (y1 - y0) / 2)))
    return box


# 場景 → 坐在裡面的貓（圖來自 tools/cats）：造型、中心 x、腳底 y、高，都是畫面的比例；左右翻面；影子的半寬是貓的幾成
CATS = {
    'explore': ('huh', .29, .845, .27, False, .56),
    'search': ('type', .60, .85, .215, False, .56),
    'progress': ('happy', .441, .663, .2, False, .27),
    'p_course': ('polite', .275, .815, .40, False, .56),
    'p_career': ('which', .272, .80, .39, False, .27)
}


def seat(im, name, deep):
    """把貓放進場景：腳下先鋪一片柔和的影子，再放上貓"""
    pose, x, y, tall, flip, wide = CATS[name]
    cat = Image.open(f'{ROOT}/public/art/k-{pose}.webp').convert('RGBA'); cat = cat.crop(cat.getbbox())
    if flip: cat = cat.transpose(Image.FLIP_LEFT_RIGHT)
    k = im.height * tall / cat.height; cat = cat.resize((round(cat.width * k), round(cat.height * k)), Image.LANCZOS)
    left, foot = round(im.width * x - cat.width / 2), round(im.height * y)
    d = np.array([int(deep[i:i + 2], 16) for i in (1, 3, 5)]); gy, gx = np.mgrid[0:im.height, 0:im.width]
    far = np.hypot((gx - im.width * x) / (cat.width * wide), (gy - foot + cat.width * wide * .09) / (cat.width * wide * .29))
    shade = np.dstack([np.broadcast_to(d, (*far.shape, 3)), 255 * .5 * np.clip(1.15 - far, 0, 1) ** 1.6]).astype(np.uint8)
    im.alpha_composite(Image.fromarray(shade, 'RGBA')); im.alpha_composite(cat, (left, foot - cat.height))
    return im


def save(im, width, path, quality=86, alpha=90):
    im.resize((width, round(width * im.height / im.width)), Image.LANCZOS).save(path, 'WEBP', quality=quality, alpha_quality=alpha, method=6)
    print(os.path.basename(path), os.path.getsize(path) // 1024, 'KB', flush=True)


def hero(src, out, name, layer):
    """很淡的影子拿掉、透明度不壓縮，才不會出現一階一階的痕跡"""
    deep = {'explore': '#43248C', 'search': '#1F4E86', 'progress': '#0E5A41'}[name]
    im = tint(Image.open(src), deep, .6, .22, .07 if layer == 'base' else 0)
    if layer == 'base': seat(im, name, deep)
    save(im, 1040, f'{out}/{name}-{layer}.webp', alpha=100)
    save(im, 600, f'{out}/{name}-{layer}-s.webp', alpha=100)


def extra(src, out, name):
    """d 領域圖示、p 首頁路徑卡、m 成就獎章"""
    im, kind = Image.open(src).convert('RGBA'), name[0]
    if kind == 'd': im, width = square(im, .03), 320
    elif kind == 'p':
        deep = '#1F4E86' if name == 'p_course' else '#43248C'
        im, width = seat(tint(im, deep, .55, .16, .08), name, deep), 900
    else: im, width = square(im, .01), 320
    save(im, width, f'{out}/{name.replace("_", "-")}.webp')
