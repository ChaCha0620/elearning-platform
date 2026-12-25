"""縮圖要取哪裡：找出每張照片裡的臉，寫進 focus.json（課程 id → [中心 x, 中心 y, 寬]，都是 0–1）。

沒有臉的照片不寫，build.mjs 會改用主體的重心。
  pip install opencv-python-headless==4.10.0.84 pillow
  python tools/covers/focus.py [課程 id …]
"""
import json, os, sys
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

HERE = Path(__file__).parent
PHOTOS, OUT = Path(os.environ.get('PHOTOS') or HERE / '../../public/covers'), Path(os.environ.get('FOCUS') or HERE / 'focus.json')
found = [cv2.CascadeClassifier(cv2.data.haarcascades + f'haarcascade_{n}.xml') for n in ('frontalface_default', 'frontalface_alt2', 'profileface')]


def faces(gray):
    """同一張臉至少要有兩個分類器或左右翻轉後都認得，才不會把花紋當成臉"""
    votes = []
    for i, c in enumerate(found):
        for flip in (False, True):
            g = cv2.flip(gray, 1) if flip else gray
            for x, y, w, h in c.detectMultiScale(g, 1.08, 6, minSize=(54, 54)):
                votes.append((gray.shape[1] - x - w if flip else x, y, w, h))
    groups = []
    for v in votes:
        cx, cy = v[0] + v[2] / 2, v[1] + v[3] / 2
        near = next((g for g in groups if abs(np.mean([a[0] + a[2] / 2 for a in g]) - cx) < v[2] * .4 and abs(np.mean([a[1] + a[3] / 2 for a in g]) - cy) < v[3] * .4), None)
        near.append(v) if near else groups.append([v])
    return [np.mean(g, axis=0) for g in sorted(groups, key=len, reverse=True) if len(g) >= 3]


old = json.loads(OUT.read_text()) if OUT.exists() else {}
told = json.loads((HERE / 'prompts.json').read_text())['covers']; person = lambda i: i not in told or 'year-old' in told[i]['prompt']     # 描述裡沒有人的照片不找臉
ids = sys.argv[1:] or sorted((p.stem[:-2] for p in PHOTOS.glob('*-p.webp')), key=int)
for i in ids:
    im = np.array(Image.open(PHOTOS / f'{i}-p.webp').convert('L')); H, W = im.shape
    f = faces(cv2.equalizeHist(im)) if person(i) else []; old.pop(i, None)
    if f:
        x, y, w, h = max(f, key=lambda a: a[2])
        old[i] = [round(float((x + w / 2) / W), 3), round(float((y + h * .66) / H), 3), round(float(np.clip(h * 1.95 / H, .4, .62)), 3)]
    print(i, old.get(i, '沒有臉'))
OUT.write_text('{\n' + ',\n'.join(f'  "{k}": {json.dumps(old[k])}' for k in sorted(old, key=int)) + '\n}\n')
