"""把算好的透明圖（out/*.png）轉成網站用的 WebP"""
import json
import os
import subprocess

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '../..')
# 每個領域影子的顏色：和封面底色同色系的深色
DEEP = {'frontendDev': '#173F75', 'uiuxDesign': '#43248C', 'backendDev': '#0B4A3C', 'dataScience': '#232A8C', 'graphicDesign': '#7E1A44', 'productStrategy': '#7A4308'}
# 基礎、進階、實戰的底色一級比一級深，影子也跟著：(顏色再乘多少, 濃度)
SHADE = [(1, .5), (.8, .62), (.42, .8)]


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
    out[..., :3] = rgb * (1 - w[..., None]) + d * w[..., None]
    shade = np.clip((al - floor) / (1 - floor), 0, 1)
    out[..., 3] = al * (1 - w) + shade * w * strength * soft
    return Image.fromarray((np.clip(out, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA')


def darker(color, k):
    return '#' + ''.join(f'{round(int(color[i:i + 2], 16) * k):02x}' for i in (1, 3, 5))


def square(im, pad):
    """裁到物件邊緣再補成正方形：小尺寸的圖示才看得清楚"""
    x0, y0, x1, y1 = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
    s = max(x1 - x0, y1 - y0) * (1 + 2 * pad); cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    box = Image.new('RGBA', (round(s), round(s)))
    box.alpha_composite(im.crop((x0, y0, x1, y1)), (round(s / 2 - (x1 - x0) / 2), round(s / 2 - (y1 - y0) / 2)))
    return box


def save(im, width, path, quality=86, alpha=90):
    im.resize((width, round(width * im.height / im.width)), Image.LANCZOS).save(path, 'WEBP', quality=quality, alpha_quality=alpha, method=6)
    print(os.path.basename(path), os.path.getsize(path) // 1024, 'KB', flush=True)


def course_levels():
    """課程資料裡每門課的領域與程度：{id: [領域, 0 基礎｜1 進階｜2 實戰]}"""
    js = """Promise.all([import('./src/data/courses.js'), import('./src/data/domains.js')]).then(([{ courses, levelRank }, { getDomain }]) =>
      console.log(JSON.stringify(Object.fromEntries(courses.map((c) => [c.id, [getDomain(c.category).key, levelRank(c.level)]])))))"""
    return json.loads(subprocess.check_output(['node', '-e', js], cwd=ROOT))


def cover(src, out, domain, rank):
    k, strength = SHADE[rank]
    im = tint(Image.open(src), darker(DEEP[domain], k), strength)
    name = os.path.splitext(os.path.basename(src))[0]
    save(im, 1040, f'{out}/{name}-l.webp', 84, 88)
    save(im, 600, f'{out}/{name}.webp', 82, 88)


def hero(src, out, name, layer):
    """很淡的影子拿掉、透明度不壓縮，才不會出現一階一階的痕跡"""
    deep = {'explore': '#43248C', 'search': '#1F4E86', 'progress': '#0E5A41'}[name]
    im = tint(Image.open(src), deep, .6, .22, .07 if layer == 'base' else 0)
    save(im, 1040, f'{out}/{name}-{layer}.webp', alpha=100)
    save(im, 600, f'{out}/{name}-{layer}-s.webp', alpha=100)


def extra(src, out, name):
    """d 領域圖示、p 首頁路徑卡、k 貓咪、t 講師頭像、m 成就獎章"""
    im, kind = Image.open(src).convert('RGBA'), name[0]
    if kind == 'd': im, width = square(im, .03), 320
    elif kind == 'p': im, width = tint(im, '#1F4E86' if name == 'p_course' else '#43248C', .55, .16, .08), 900
    elif name in ('k_peek', 'k_blink'): im, width = im.crop(im.getbbox()), 420
    elif kind == 'k': im, width = tint(im, '#27466F', .5, .2, .1), 640
    elif kind == 't': width = 280
    else: im, width = square(im, .01), 320
    save(im, width, f'{out}/{name.replace("_", "-")}.webp')
