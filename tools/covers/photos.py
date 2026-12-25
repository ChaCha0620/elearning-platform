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

# 課程 id → 要修掉的範圍（中心 x、y 與半徑，都是照片寬度的比例）
RETOUCH = {'23': [(.0566, .533, .025)]}


def spec():
    """每門課要貼進螢幕的畫面：{id: [名稱…]}；paper 是印在紙上的，明暗要跟著紙走"""
    js = "import('./tools/covers/covers.mjs').then(({ covers }) => console.log(JSON.stringify(Object.fromEntries(Object.entries(covers).filter(([, c]) => c.ui).map(([id, c]) => [id, [].concat(c.ui)])))))"
    return json.loads(subprocess.check_output(['node', '-e', js], cwd=ROOT))


def clean(im, spots):
    a = np.asarray(im)[..., ::-1].copy(); w = a.shape[1]; mask = np.zeros(a.shape[:2], np.uint8)
    for x, y, r in spots: cv2.circle(mask, (round(x * w), round(y * w)), round(r * w), 255, -1)
    return Image.fromarray(cv2.inpaint(a, mask, round(w * .006), cv2.INPAINT_TELEA)[..., ::-1])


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
            if i in ui:
                im.save(f'{tmp}/photo.png')
                screens.main(f'{tmp}/photo.png', str(OUT / f'{i}-p.webp'), *[f'{tmp}/{n}.png' for n in ui[i]], paper=ui[i][0] in ('poster', 'book'))
            else: im.resize(screens.SIZE, Image.LANCZOS).save(OUT / f'{i}-p.webp', quality=90, method=6)
            print(i, 'OK', flush=True)
