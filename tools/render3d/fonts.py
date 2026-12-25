"""
立體的中文字：把字型裁成只剩用得到的字，並合併重疊的筆畫（不合併，推出厚度後會破面）。
python fonts.py          要多幾個字時，加在 TEXT 裡再執行
"""
import glob
import os

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.ttLib.removeOverlaps import removeOverlaps

TEXT = '好懂永字光發佈基礎進階實戰一點學易'
VENDOR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'vendor')

if __name__ == '__main__':
    source = glob.glob(f'{VENDOR}/node_modules/@fontpkg/line-seed-tw-ttf/**/LINESeedTW_TTF_Eb.ttf', recursive=True)[0]
    options = subset.Options(); options.layout_features = []; options.name_IDs = ['*']
    font, cut = TTFont(source), subset.Subsetter(options)
    cut.populate(text=TEXT); cut.subset(font); removeOverlaps(font)
    font.save(f'{VENDOR}/cjk.ttf'); print('OK vendor/cjk.ttf')
