"""
課程封面：每門課一個場景，寫在 covers_<領域>.py 的 c<課程 id>()。
python covers.py <寬> <高> <取樣> <執行緒> <輸出資料夾> <id…>
"""
import importlib
import re as _re
import sys

from things import *

MODULES = ('covers_frontend', 'covers_uiux', 'covers_backend', 'covers_data', 'covers_graphic', 'covers_product')
CAMERA = dict(target=(0, 0, 1.72), dist=15.5, el=11, lens=72)      # 同一套鏡頭與燈光，八十幾張才像一家人
SCENES = {}
for _m in MODULES:
    _mod = importlib.import_module(_m)
    for _k, _v in vars(_mod).items():
        if _re.fullmatch(r'c\d+', _k): SCENES[int(_k[1:])] = (_v, _mod.TINT if hasattr(_mod, 'TINT') else '#E3EEFF', getattr(_mod, 'CAM', {}).get(int(_k[1:]), {}))

if __name__ == '__main__':
    w, h, samples, threads = map(int, sys.argv[1:5]); out = sys.argv[5]
    for i in [int(x) for x in sys.argv[6:]] or sorted(SCENES):
        reset(); scene, tint, cam = SCENES[i]
        scene(); studio(tint); camera(**{**CAMERA, **cam}); render(f'{out}/{i}.png', w, h, samples, threads)
