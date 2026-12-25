"""
把設計好的畫面（ui.mjs → screens.mjs 輸出的 PNG）貼進照片裡的螢幕、海報或書封。
照片裡要貼圖的地方是純綠色（或純洋紅色）；這裡找出它的四邊，依透視變形後貼上，保留手指、反光與明暗，再去掉邊緣的綠光。

  python screens.py <照片> <輸出.webp> <畫面.png> [第二個畫面.png …]     多個畫面由左到右對應；三個時依外框比例對應
                                                                  加上 paper：印在紙上的，明暗完全跟著紙走
"""
import sys

import cv2
import numpy as np
from PIL import Image

SIZE = (1040, 650)


def keyness(im):
    """有多像去背用的顏色：綠色看 G 比 R、B 高多少，洋紅相反；整張照片取比較多的那一種"""
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    green, magenta = g - np.maximum(r, b), np.minimum(r, b) - g
    return (green, 1) if (green > 90).sum() >= (magenta > 90).sum() else (magenta, -1)


def corners(mask):
    """四邊各自用直線擬合再求交點：螢幕是圓角或被手指遮住一點也找得到"""
    pts = cv2.convexHull(max(cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea))[:, 0].astype(np.float32)
    eps, quad = 0.01, None
    while quad is None or len(quad) > 4:
        quad = cv2.approxPolyDP(pts[:, None], eps * cv2.arcLength(pts[:, None], True), True)[:, 0]; eps += 0.004
    if len(quad) < 4: quad = cv2.boxPoints(cv2.minAreaRect(pts))
    n = len(pts); dense = np.concatenate([pts[i] + (pts[(i + 1) % n] - pts[i]) * t[:, None] for i in range(n) for t in [np.linspace(0, 1, max(2, int(np.linalg.norm(pts[(i + 1) % n] - pts[i]))), endpoint=False)]])
    lines = []
    for i in range(4):
        a, b = quad[i], quad[(i + 1) % 4]; d = b - a; L = np.linalg.norm(d); t = ((dense - a) @ d) / (L * L); off = np.abs((dense - a) @ np.array([-d[1], d[0]])) / L
        near = dense[(t > 0.16) & (t < 0.84) & (off < 0.05 * L + 4)]
        vx, vy, x, y = cv2.fitLine(near if len(near) > 6 else np.array([a, b]), cv2.DIST_HUBER, 0, 0.01, 0.01).ravel(); lines.append((np.array([x, y]), np.array([vx, vy])))
    def cross(p, q): t = np.linalg.solve(np.stack([p[1], -q[1]], 1), q[0] - p[0]); return p[0] + p[1] * t[0]
    q = np.array([cross(lines[i - 1], lines[i]) for i in range(4)], np.float32)
    # 排成左上、右上、右下、左下
    c = q.mean(0); q = q[np.argsort(np.arctan2(*(q - c).T[::-1]))]
    return np.roll(q, -int(np.argmin(q.sum(1))), 0)


def paste(im, key, sign, mask, ui, shine):
    h, w = mask.shape; quad = corners(mask); up = 3; uh, uw = ui.shape[:2]
    # 往外多 1.5 像素，邊緣才不會露出原本的顏色
    c = quad.mean(0); quad = quad + (quad - c) / np.linalg.norm(quad - c, axis=1, keepdims=True) * 1.5
    H = cv2.getPerspectiveTransform(np.float32([[0, 0], [uw, 0], [uw, uh], [0, uh]]), quad.astype(np.float32) * up)
    flat = cv2.resize(cv2.warpPerspective(ui, H, (w * up, h * up), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_REPLICATE), (w, h), interpolation=cv2.INTER_AREA)
    near = cv2.dilate(mask, np.ones((9, 9), np.uint8)) > 0
    ref = np.median(key[mask > 0]); alpha = np.clip((key - 0.12 * ref) / (0.62 * ref), 0, 1) * near
    # 螢幕裡的細線（內框、反光的邊）一起蓋掉；手指比細線寬得多，會留著
    alpha = np.maximum(alpha, cv2.GaussianBlur((cv2.erode(mask, np.ones((3, 3), np.uint8)) > 0).astype(np.float32), (0, 0), 0.8))
    # 螢幕本來的明暗：拿掉細節，只留大面積的反光與陰影
    level = im[..., 1] if sign > 0 else (im[..., 0] + im[..., 2]) / 2
    shade = level / np.median(level[mask > 0]); hold = (mask > 0).astype(np.float32)
    k = (0, 0); soft = cv2.GaussianBlur(np.where(mask > 0, shade, 0).astype(np.float32), k, 7) / np.maximum(cv2.GaussianBlur(hold, k, 7), 1e-3)
    flat = np.clip(flat * (1 + (soft - 1) * shine)[..., None], 0, 255)
    return im * (1 - alpha[..., None]) + flat * alpha[..., None], near


def tidy(im, key, sign, touched):
    """螢幕換掉之後，周圍不能還有綠光（或洋紅光）"""
    mask = touched.astype(np.uint8); grow = lambda n: cv2.dilate(mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n)))
    # 外框上殘留的綠色細線：用旁邊的顏色補起來
    dots = ((key > 22) & (grow(25) > 0) & ~touched).astype(np.uint8)
    im = cv2.inpaint(np.clip(im + 0.5, 0, 255).astype(np.uint8), cv2.dilate(dots, np.ones((3, 3), np.uint8)) & (1 - mask), 4, cv2.INPAINT_TELEA).astype(np.float32)
    # 反射在附近的光：緊貼螢幕的全部去掉；遠一點的只處理灰色的東西（鍵盤、觸控板），植物才不會變灰
    r, g, b = im[..., 0].copy(), im[..., 1].copy(), im[..., 2].copy(); soft = lambda n, k: cv2.GaussianBlur(grow(n).astype(np.float32), (0, 0), k)
    grey = np.clip(1 - (np.abs(r - b) - 16) / 22, 0, 1); zone = np.maximum(soft(31, 8), soft(301, 40) * grey)
    zone[cv2.erode(mask, np.ones((13, 13), np.uint8)) > 0] = 0
    if sign > 0: im[..., 1] = g - np.maximum(0, g - np.maximum(r, b)) * zone
    else:
        extra = np.maximum(0, np.minimum(r, b) - g) * zone; im[..., 0] = r - extra; im[..., 2] = b - extra
    return im


def main(src, out, *uis, paper=False):
    im = np.asarray(Image.open(src).convert('RGB').resize(SIZE, Image.LANCZOS)).astype(np.float32)
    key, sign = keyness(im); solid = (key > 0.55 * np.percentile(key, 99.5)).astype(np.uint8)
    solid = cv2.morphologyEx(cv2.copyMakeBorder(solid, 20, 20, 20, 20, cv2.BORDER_REPLICATE), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))[20:-20, 20:-20]
    n, label, stat, _ = cv2.connectedComponentsWithStats(solid); pick = sorted(range(1, n), key=lambda i: -stat[i][4])[:len(uis)]
    images = [np.asarray(Image.open(u).convert('RGB')).astype(np.float32) for u in uis]
    if len(uis) == 3:            # 筆電、平板、手機：依外框的寬高比對應
        pick.sort(key=lambda i: -stat[i][2] / stat[i][3])
        tail = sorted(pick[1:], key=lambda i: -stat[i][4]); pick = [pick[0], *tail]
    else: pick.sort(key=lambda i: stat[i][0])
    touched = np.zeros(solid.shape, bool)
    for i, ui in zip(pick, images):
        im, near = paste(im, key, sign, (label == i).astype(np.uint8), ui, 0.9 if paper else 0.55); touched |= near
    im = tidy(im, key, sign, touched)
    Image.fromarray(np.clip(im + 0.5, 0, 255).astype(np.uint8)).save(out, quality=90, method=6)


if __name__ == '__main__': main(*[a for a in sys.argv[1:] if a != 'paper'], paper='paper' in sys.argv)
