"""
標題字體：把 LINE Seed TW Bold 切成只含網站用到的字，分成幾個小檔案，瀏覽器只下載當頁需要的。

用法（只有新增大量文字、標題出現不一樣的字形時才需要重跑）：
  npm pack @fontpkg/line-seed-tw-ttf   # 或從 https://seed.line.me 下載
  pip install fonttools brotli
  python tools/fonts/subset.py LINESeedTW_TTF_Bd.ttf

授權 SIL OFL 1.1；「LINE Seed TW」是保留名稱，所以子集改名為 XYD Display。
"""
import collections
import pathlib
import re
import sys

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / 'src/assets/fonts'
SLICES = 4
LATIN = ''.join(chr(c) for c in range(0x20, 0x7F)) + '×·–—‘’“”•…←→↑↓✓'


def used_characters():
    """依出現在幾個檔案裡排序，常用字放在前面的切片"""
    count = collections.Counter()
    for path in [*(ROOT / 'src').rglob('*.vue'), *(ROOT / 'src').rglob('*.js')]:
        text = path.read_text(encoding='utf8')
        text = re.sub(r'/\*.*?\*/|<!--.*?-->|^\s*//.*?$', '', text, flags=re.S | re.M)
        count.update({c for c in text if 0x3000 <= ord(c) <= 0x9FFF or 0xFF00 <= ord(c) <= 0xFFEF})
    return [c for c, _ in sorted(count.items(), key=lambda x: (-x[1], x[0]))]


def ranges(chars):
    codes, out = sorted(ord(c) for c in chars), []
    for c in codes:
        if out and c == out[-1][1] + 1:
            out[-1][1] = c
        else:
            out.append([c, c])
    return ','.join(f'U+{a:X}' if a == b else f'U+{a:X}-{b:X}' for a, b in out)


def main(source):
    OUT.mkdir(parents=True, exist_ok=True)
    chars = used_characters()
    size = -(-len(chars) // SLICES)
    groups = [LATIN, *[''.join(chars[i:i + size]) for i in range(0, len(chars), size)]]
    css = ['/* 由 tools/fonts/subset.py 產生。LINE Seed TW Bold 的子集，SIL OFL 1.1，授權全文見 OFL.txt */']
    for n, group in enumerate(groups):
        font = TTFont(source)
        have = font.getBestCmap()
        group = [c for c in group if ord(c) in have]
        options = subset.Options(flavor='woff2', layout_features=['kern', 'liga', 'tnum'], hinting=False, desubroutinize=True)
        options.drop_tables += ['DSIG', 'meta', 'vhea', 'vmtx']
        s = subset.Subsetter(options)
        s.populate(unicodes=[ord(c) for c in group])
        s.subset(font)
        for record in font['name'].names:
            if record.nameID in (1, 3, 4, 6, 16):
                record.string = 'XYDDisplay-Bold' if record.nameID in (3, 6) else 'XYD Display'
        name = f'display-{n}.woff2'
        font.flavor = 'woff2'
        font.save(OUT / name)
        css.append(
            "@font-face{font-family:'XYD Display';font-weight:400 900;font-display:swap;"
            f"src:url('./{name}') format('woff2');unicode-range:{ranges(group)}}}")
        print(name, len(group), 'chars', (OUT / name).stat().st_size // 1024, 'KB')
    (OUT / 'display.css').write_text('\n'.join(css) + '\n', encoding='utf8')


if __name__ == '__main__':
    main(sys.argv[1])
