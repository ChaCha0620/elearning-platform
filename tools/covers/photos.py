"""
照片 → public/covers/<課程 id>-p.webp（1040×650，沒有字）。

  python tools/covers/photos.py [課程 id …]

讀 raw/<id>.png（沒有的跳過）。covers.mjs 裡有寫 ui 的課，照片上的綠色螢幕會換成 ui.mjs 設計的畫面；
RETOUCH 列出要修掉的小瑕疵，例如筆電背面的商標。
"""
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

import screens

HERE = Path(__file__).parent.resolve()
ROOT = HERE / '../..'
RAW = Path(os.environ.get('RAW') or HERE / 'raw')
OUT = Path(os.environ.get('PHOTOS') or ROOT / 'public/covers')

# 課程 id → 要修掉的範圍：小瑕疵是圓（中心 x、y 與半徑），牆上多出來的字是長方形（左、上、右、下），都是照片寬度的比例
RETOUCH = {
    '23': [(.0566, .533, .025)],
    '46': [(.04, .07, .56, .235)],
    '48': [(.08, .11, .43, .295)],
    '59': [(55 / 1024, 540 / 1024, 612 / 1024, 607 / 1024)],
    '74': [(x / 1024, 626 / 1024, .0055) for x in (*range(22, 102, 6), *range(918, 1024, 6))],
    '75': [(0, .265, .318, .565)],
    '77': [(.717, .5605, .021)],
    '47': [(x / 1024, y / 1024, r / 1024) for x, y, r in ((799, 609, 9), (808, 609, 9), (817, 609, 9), (826, 609, 9), (835, 609, 9), (840, 609, 9), (913, 407, 8), (921, 403, 9), (930, 401, 10), (946, 394, 8), (954, 406, 9))],
    '35': [(x / 1024, y / 1024, .0095) for x, y in ((304, 432), (349, 429), (437, 423), (469, 410), (470, 422), (525, 430), (525, 441), (534, 410), (537, 421), (568, 409), (568, 421), (573, 440), (572, 450), (618, 377),
                                                   (620, 394), (622, 410), (626, 430), (632, 447), (652, 394), (658, 421), (142, 563), (173, 559), (172, 577))],
}
# 標題放在上面的封面：照片縮小、放在下方中央，上面和兩側接上同樣的牆與桌面：課程 id → 縮放比例
REFRAME = {'22': .78}
# 模型畫的點字是亂點的，修掉以後換成真的英文點字：課程 id → (文字, 第一點的 x、y)，座標以寬 1024 計
BRAILLE = {'35': ('for all', 372, 404)}
DOTS = {'a': (1,), 'f': (1, 2, 4), 'l': (1, 2, 3), 'o': (1, 3, 5), 'r': (1, 2, 3, 5), ' ': ()}
# 印在紙上的：課程 id → 紙的外圍還有幾像素半透明的邊要一起蓋掉（預設 2）
GROW = {'61': 9}


def spec():
    """每門課要貼進螢幕的畫面：{id: [名稱…]}"""
    js = "import('./tools/covers/covers.mjs').then(({ covers }) => console.log(JSON.stringify(Object.fromEntries(Object.entries(covers).filter(([, c]) => c.ui).map(([id, c]) => [id, [].concat(c.ui)])))))"
    return json.loads(subprocess.check_output(['node', '-e', js], cwd=ROOT))


def clean(im, spots):
    a = np.asarray(im)[..., ::-1].copy(); h, w = a.shape[:2]; mask = np.zeros((h, w), np.uint8)
    for spot in spots:
        if len(spot) == 3: cv2.circle(mask, (round(spot[0] * w), round(spot[1] * w)), round(spot[2] * w), 255, -1)
        else:       # 只參考旁邊 60 像素的牆，才不會染到遠處東西的顏色
            x0, y0, x1, y1 = [round(v * w) for v in spot]; l, t, r, b = max(0, x0 - 60), max(0, y0 - 60), min(w, x1 + 60), min(h, y1 + 60)
            a[t:b, l:r] = smooth(a[t:b, l:r], (x0 - l, y0 - t, x1 - l, y1 - t))
    return Image.fromarray((cv2.inpaint(a, mask, round(w * .006), cv2.INPAINT_TELEA) if mask.any() else a)[..., ::-1])


def reframe(im, scale):
    a = np.asarray(im)[8:-2, 10:-10]; h, w = im.size[1], im.size[0]; small = cv2.resize(a, (round(w * scale), round(h * scale)), interpolation=cv2.INTER_AREA); sh, sw = small.shape[:2]; top, left = h - sh, (w - sw) // 2
    big = cv2.copyMakeBorder(small, top, 0, left, w - sw - left, cv2.BORDER_REPLICATE).astype(np.float32); noise = np.random.default_rng(1).normal(0, 1.1, (h, w, 1))
    def blend(under, over, m, k): m = cv2.GaussianBlur(m.astype(np.float32), (0, 0), k)[..., None]; return under * (1 - m) + (over + noise) * m
    # 兩側：每一列用最外面 14 像素的平均色，牆和桌面的交界才接得齊
    x = np.arange(w); side = big.copy(); side[:, :left + 7] = small[:, :14].mean(1, keepdims=True).repeat(left + 7, 1)[np.r_[np.zeros(top, int), np.arange(sh)]]; side[:, left + sw - 7:] = small[:, -14:].mean(1, keepdims=True).repeat(w - left - sw + 7, 1)[np.r_[np.zeros(top, int), np.arange(sh)]]
    big = blend(big, side, np.tile((x < left + 7) | (x >= left + sw - 7), (h, 1)), 4)
    # 上面：只有牆，整片柔化
    over = np.repeat(cv2.GaussianBlur(big[top + 4:top + 24], (0, 0), 40).mean(0, keepdims=True), h, 0)
    return Image.fromarray(np.clip(blend(big, over, np.tile((np.arange(h) < top + 10)[:, None], (1, w)), 9), 0, 255).astype(np.uint8))


def smooth(a, box):
    """大片的平面（牆、桌面）：從四周的顏色慢慢往中間補，再加回一樣的顆粒"""
    x0, y0, x1, y1 = box; h, w = a.shape[:2]; hole = np.zeros((h, w), np.float32); hole[y0:y1, x0:x1] = 1; keep = 1 - hole; img = a.astype(np.float32); levels = []
    v, k = img * keep[..., None], keep
    while min(k.shape) > 4: levels.append((v, k)); v, k = cv2.pyrDown(v), cv2.pyrDown(k)
    fill = v / np.maximum(k, 1e-4)[..., None]
    for v, k in reversed(levels):
        up = cv2.pyrUp(fill, dstsize=k.shape[::-1]); fill = np.where(k[..., None] > 1e-3, v / np.maximum(k, 1e-4)[..., None] * np.minimum(k, 1)[..., None] + up * (1 - np.minimum(k, 1))[..., None], up)
    base = cv2.GaussianBlur(np.where(hole[..., None] > 0, fill, img).astype(np.float32), (0, 0), 14); grain = (img - cv2.GaussianBlur(img, (0, 0), 2))[max(0, y0 - 40):y0 + 1, x0:x1].std() if y0 > 10 else 1.2
    edge = cv2.GaussianBlur(hole, (0, 0), 7)[..., None]; noise = np.random.default_rng(1).normal(0, min(grain, 2.5), (h, w, 1))
    return np.clip(img * (1 - edge) + (base + noise) * edge, 0, 255).astype(np.uint8)


def braille(im, text, x0, y0, step=19, cell=47, S=4):
    """在紙上壓出凸起的點字：光從左上方來，右下有一點影子"""
    a = np.asarray(im).astype(np.float32); w, h = cell * len(text) + 40, 3 * step + 40; X, Y = np.meshgrid(np.arange(w * S) / S - 20, np.arange(h * S) / S - 20); up = np.zeros_like(X)
    for k, ch in enumerate(text):
        for n in DOTS[ch]:
            cx, cy = k * cell + (n > 3) * step, (n - 1) % 3 * step * .76
            up = np.maximum(up, np.sqrt(np.clip(1 - ((X - cx) / 6.2) ** 2 - ((Y - cy) / 5) ** 2, 0, 1)))
    gy, gx = np.gradient(cv2.GaussianBlur(up, (0, 0), S * .5) * 4.2 * S); light = np.array([-.55, -.6, .58]); light /= np.linalg.norm(light)
    shine = (-gx * light[0] - gy * light[1] + light[2]) / np.sqrt(gx ** 2 + gy ** 2 + 1) / light[2]
    cast = cv2.GaussianBlur(np.roll(up > .2, (round(3 * S), round(3.2 * S)), (0, 1)).astype(np.float32), (0, 0), S * 1.5) * (up < .2)
    tone = cv2.resize(np.clip(1 + (shine - 1) * .62, .5, 1.16) * (1 - .34 * cast), (w, h), interpolation=cv2.INTER_AREA)
    x, y = x0 - 20, y0 - 20; a[y:y + h, x:x + w] *= tone[..., None]
    return Image.fromarray(np.clip(a, 0, 255).round().astype(np.uint8))


if __name__ == '__main__':
    ui = spec(); ids = sys.argv[1:] or sorted((p.stem for p in RAW.glob('*.png')), key=int)
    with tempfile.TemporaryDirectory() as tmp:
        names = sorted({n for i in ids for n in ui.get(i, [])})
        if names: subprocess.run(['node', HERE / 'screens.mjs', tmp, *names], check=True)
        for i in ids:
            src = RAW / f'{i}.png'
            if not src.exists(): print(i, '還沒有照片'); continue
            im = Image.open(src).convert('RGB')
            if i in RETOUCH: im = clean(im, RETOUCH[i])
            if i in BRAILLE: im = braille(im, *BRAILLE[i])
            if i in REFRAME: im = reframe(im, REFRAME[i])
            if i in ui:
                im.save(f'{tmp}/photo.png')
                screens.main(f'{tmp}/photo.png', str(OUT / f'{i}-p.webp'), *[f'{tmp}/{n}.png' for n in ui[i]], paper=ui[i][0] in ('poster', 'book'), grow=GROW.get(i, 2))
            else: im.resize(screens.SIZE, Image.LANCZOS).save(OUT / f'{i}-p.webp', quality=90, method=6)
            print(i, 'OK', flush=True)
