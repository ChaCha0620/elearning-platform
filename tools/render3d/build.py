"""
算圖並轉成網站用的 WebP。算過的（out/ 裡有 PNG）不會重算，想重算就把那張 PNG 刪掉。

  python build.py                    全部：封面、首頁角色、其他圖
  python build.py covers 5 11        只做這幾門課的封面
  python build.py hero search        首頁「搜尋學習目標」那一組
  python build.py extras k_cheer     貓咪、圖示、獎章、頭像
  python build.py covers 5 --fast    先看構圖：小張、低取樣，存在 preview/，不動網站的圖

  --jobs 4    同時算幾張（預設是 CPU 核心數）
"""
import argparse
import os
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

import web

HERE = web.HERE
OUT, PREVIEW = f'{HERE}/out', f'{HERE}/preview'
PUBLIC = os.path.normpath(f'{web.ROOT}/public')
LAYERS = [(name, layer) for name in ('explore', 'search', 'progress') for layer in ('base', 'f1', 'f2')]
EXTRAS = [f'd_{n}' for n in ('frontend', 'backend', 'data', 'uiux', 'graphic', 'product')] + ['p_course', 'p_career'] \
    + [f'k_{n}' for n in ('peek', 'blink', 'cheer', 'box', 'sleep', 'search', 'lost', 'draw', 'plan', 'bag', 'gift')] \
    + [f't{i}' for i in range(1, 10)] + [f'm{i}' for i in range(1, 13)]


def plan(kind, names, fast):
    """[(PNG 檔名, 算圖指令, 轉檔)]"""
    out = PREVIEW if fast else OUT
    jobs = []
    if kind in ('all', 'covers'):
        levels = web.course_levels()
        size = ['520', '325', '12'] if fast else ['1040', '650', '40']
        jobs += [(f'{i}.png', ['covers.py', *size, '1', out, i], lambda src, i=i: web.cover(src, f'{PUBLIC}/covers', *levels[i])) for i in names or levels]
    if kind in ('all', 'hero'):
        size = ['520', '16'] if fast else ['1100', '72']
        jobs += [(f'hero-{n}-{x}.png', ['hero.py', out, *size, '1', n, x], lambda src, n=n, x=x: web.hero(src, f'{PUBLIC}/hero', n, x)) for n, x in LAYERS if not names or n in names]
    if kind in ('all', 'extras'):
        size = ['px=360', 'n=16'] if fast else []
        jobs += [(f'{n}.png', ['extras.py', out, *size, n], lambda src, n=n: web.extra(src, f'{PUBLIC}/art', n)) for n in names or EXTRAS]
    return out, jobs


def run(out, job, fast):
    name, command, convert = job
    src = f'{out}/{name}'
    if fast or not os.path.exists(src):
        done = subprocess.run([sys.executable, *command], cwd=HERE, capture_output=True, text=True)
        if done.returncode or not os.path.exists(src): return f'{name} 算圖失敗：\n{done.stderr[-1500:]}'
        print(done.stdout.strip().splitlines()[-1], flush=True)
    if not fast: convert(src)
    return ''


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('kind', nargs='?', default='all', choices=['all', 'covers', 'hero', 'extras'])
    p.add_argument('names', nargs='*')
    p.add_argument('--fast', action='store_true')
    p.add_argument('--jobs', type=int, default=os.cpu_count())
    a = p.parse_args()
    out, jobs = plan(a.kind, a.names, a.fast)
    for d in (out, f'{PUBLIC}/covers', f'{PUBLIC}/hero', f'{PUBLIC}/art'): os.makedirs(d, exist_ok=True)
    with ThreadPoolExecutor(a.jobs) as pool: errors = [e for e in pool.map(lambda j: run(out, j, a.fast), jobs) if e]
    print(f'{len(jobs) - len(errors)} / {len(jobs)} 張完成')
    if errors: sys.exit('\n'.join(errors))
