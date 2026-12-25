"""
黑影貓的原圖 → raw/void.png。這一隻不是模型產生的：沒有耳朵、兩隻腳站著、舉著一隻捲起來的手，模型一直畫不出來，改用程式畫。

  python tools/cats/void.py

身形由圓柱組成，算出立體的光影；毛順著身體的方向長，輪廓再補一圈毛尖。
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates

SIDE, PAPER = 832, (217, 212, 204)
# (路徑上的點 (x, y, 半徑), 往前多少)：頭、背、胸口、後腳、前腳、舉起來的手、尾巴。頭和背連成一條斜線，看不出脖子
PARTS = [
    ([(490, 280, 95), (493, 285, 95)], 10),
    ([(469, 298, 108), (405, 339, 113), (341, 390, 102), (283, 431, 79), (259, 449, 64)], 0),
    ([(458, 403, 77), (379, 421, 77)], 0),
    ([(248, 449, 59), (223, 538, 42), (195, 628, 33), (178, 705, 29), (192, 712, 24)], 6),
    ([(469, 449, 59), (471, 538, 44), (492, 628, 32), (507, 715, 26), (540, 730, 20)], 10),
    ([(507, 413, 46), (584, 392, 33), (645, 336, 28), (682, 280, 24), (671, 236, 20), (632, 227, 17)], 14),
    ([(254, 387, 36), (210, 318, 26), (173, 241, 22), (169, 177, 20), (197, 139, 18), (248, 142, 14)], -6)
]
EYES = [(434, 266), (526, 268)]


def curve(points, steps=30):
    """通過每一點的平滑曲線"""
    p = np.array(points, float); p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); out = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        out += [.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3) for t in np.linspace(0, 1, steps, endpoint=False)]
    return np.array(out + [p[-2]])


def body(x, y):
    """傳回高度、離輪廓多遠（裡面是負的）、毛的方向"""
    lift, edge = np.zeros_like(x), np.full_like(x, 1e9); fx, fy, total = np.zeros_like(x), np.zeros_like(x), np.full_like(x, 1e-6)
    for points, front in PARTS:
        path = curve(points); along = np.gradient(path[:, :2], axis=0); top, near = np.full_like(x, -80.), np.full_like(x, 1e9); gx, gy = np.zeros_like(x), np.zeros_like(x)
        for (cx, cy, r), (tx, ty) in zip(path, along):
            d = np.hypot(x - cx, y - cy); top = np.maximum(top, np.sqrt(np.clip(r * r - d * d, 0, None)) + front * np.clip(1.2 - d / r, 0, 1))
            closer = d - r < near; near = np.minimum(near, d - r); size = np.hypot(tx, ty) + 1e-6; gx[closer], gy[closer] = tx / size, ty / size
        w = np.exp(-np.clip(near + 14, 0, None) / 7); down = np.sign(gy + 1e-6); fx += gx * down * w; fy += gy * down * w; total += w      # 毛一律往下長
        lift += np.exp(top / 11); edge = np.minimum(edge, near)
    fx, fy = gaussian_filter(fx / total, 7), gaussian_filter(fy / total, 7); size = np.hypot(fx, fy) + 1e-6
    return gaussian_filter(11 * np.log(lift), 4), edge, fx / size, fy / size


def main():
    rng = np.random.default_rng(4); y, x = np.mgrid[0:SIDE, 0:SIDE].astype(np.float32); height, edge, fx, fy = body(x, y)

    def strands(length, width):
        noise = gaussian_filter(rng.normal(size=x.shape), width); f = sum(map_coordinates(noise, [y + fy * i, x + fx * i], order=1, mode='reflect') * (1 - abs(i) / (length + 1)) for i in range(-length, length + 1))
        return (f - f.mean()) / f.std()

    fur = strands(11, .62) * .62 + strands(20, 1.5) * .5
    gy, gx = np.gradient(height); n = np.dstack([-gx, -gy, np.ones_like(x)]); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    key = np.clip(n @ [-.48, -.66, .58], 0, 1) ** 2.2; rim = np.clip(1 - n[..., 2], 0, 1) ** 2.2 * np.clip(n[..., 0] * .85 - n[..., 1] * .4 + .2, 0, 1); bounce = np.clip(n @ [.1, .75, .4], 0, 1) ** 2
    light = (15 + key * 47 + rim * 92 + bounce * 9) * (1 + fur * (.13 + .17 * np.clip(key * 1.6 + rim * 2, 0, 1))); coat = light[..., None] * [.99, .98, 1.09]
    inside = np.clip(.5 - (gaussian_filter(edge.clip(-40, 40), 2.4) + fur * .9) / 1.5, 0, 1)

    # 輪廓的毛尖：往外、順著毛流的短線，越往尾端越細
    big = Image.new('L', (SIDE * 3, SIDE * 3)); pen = ImageDraw.Draw(big); oy, ox = np.gradient(gaussian_filter(edge, 3)); border = np.argwhere(np.abs(edge + 1.5) < 1.2)
    for py, px in border[rng.choice(len(border), 5200)]:
        size = np.hypot(ox[py, px], oy[py, px]) + 1e-6; vx, vy = (o / size * .62 + f * .78 + rng.normal(0, .16) for o, f in ((ox[py, px], fx[py, px]), (oy[py, px], fy[py, px]))); step = rng.uniform(5, 12) / np.hypot(vx, vy) / 6
        for i in range(6):
            pen.line([((px + vx * step * k) * 3, (py + vy * step * k) * 3) for k in (i, i + 1)], fill=int(255 * (1 - i / 6 * .55)), width=max(1, round(3.6 * (1 - i / 6))))
    tips = np.asarray(big.resize((SIDE, SIDE), Image.BOX)).astype(np.float32)[..., None] / 255
    tip_coat = np.dstack([gaussian_filter(coat[..., c] * inside, 5) / (gaussian_filter(inside, 5) + 1e-3) for c in range(3)]) * (1.15 + .25 * np.clip(ox, 0, 1))[..., None]

    shadow = (np.exp(-(((x - 400) / 235) ** 2 + ((y - 742) / 17) ** 2) ** 1.1) * .34)[..., None]
    out = np.array(PAPER) * (1 - shadow) + np.array([108, 104, 99]) * shadow; out = out * (1 - tips) + tip_coat * tips; out = out * (1 - inside[..., None]) + coat * inside[..., None]
    for ex, ey in EYES:
        m = np.clip((1 - np.hypot((x - ex) / 15.5, (y - ey) / 14)) * 13, 0, 1); out += np.array([232, 238, 255]) * (gaussian_filter(m, 8) * .2 * (1 - m))[..., None]
        ball = np.array([252, 251, 244]) * (1 - .13 * np.clip((y - ey) / 14 + .2, 0, 1))[..., None]; slit = np.clip((1 - np.hypot((x - ex) / 2.6, (y - ey) / 9.5)) * 2.6, 0, 1)[..., None]
        out = out * (1 - m[..., None]) + (ball * (1 - slit) + np.array([58, 62, 60]) * slit) * m[..., None]
    to = Path(__file__).parent / 'raw/void.png'; to.parent.mkdir(exist_ok=True); Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(to); print(to)


if __name__ == '__main__':
    main()
