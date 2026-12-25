# 3D 算圖

網站上的課程封面、首頁角色、貓咪、領域圖示、成就獎章與講師頭像，都是用這裡的 Python 程式組出場景，再交給 Blender 的 Cycles 算出來的。沒有用到圖庫照片，也不是 AI 生圖。

圖都是**透明底**：封面的底色由 CSS 依領域與程度上色（`src/utils/courseArt.js`），所以同一張圖可以放在卡片、課程頁與課表裡，換配色也不用重算。

## 檔案

| 檔案 | 內容 |
| --- | --- |
| `build.py` | 入口：算圖、轉成 WebP、放進 `public/` |
| `lib.py` | 基本形、材質、燈光、鏡頭、算圖設定 |
| `props.py` | 視窗、手機、筆電、卡片等介面道具 |
| `things.py` | 車削物件、立體圖示，以及各領域的代表物 |
| `chars.py` | 貓咪（頭上的黑花紋和握筆的手來自 Logo）與人物 |
| `covers.py`、`covers_*.py` | 課程封面，`c5()` 就是課程 5 的場景 |
| `hero.py` | 首頁三個階段的角色；會漂浮的物件分開算，網頁上才能各自動 |
| `extras.py` | `d_` 領域圖示、`p_` 首頁路徑卡、`k_` 貓咪、`t` 講師、`m` 獎章 |
| `web.py` | 影子換成底色的同色系，再存成 WebP |
| `fonts.py` | 立體中文字用的字型 |

## 安裝

需要 Python 3.13 與 Node.js；字型在 Debian／Ubuntu 用 `apt install fonts-inter`，其他系統請改 `lib.py` 的 `FONT_DIR`。

```bash
cd tools/render3d
python3.13 -m venv .venv
.venv/bin/pip install -r requirements.txt
npm i --prefix vendor @phosphor-icons/core simple-icons @fontpkg/line-seed-tw-ttf
.venv/bin/python fonts.py
```

## 新增或修改一張封面

1. 在對應領域的 `covers_*.py` 寫 `c<課程 id>()`；座標是 X 向右、Z 向上、-Y 朝向鏡頭。
2. 先看構圖（約 10 秒，存在 `preview/`，不會動到網站的圖）：

   ```bash
   .venv/bin/python build.py covers 5 --fast
   ```

3. 滿意後正式算（一張約 1～2 分鐘；算過的在 `out/`，要重算先刪掉那張 PNG）：

   ```bash
   .venv/bin/python build.py covers 5
   ```

每張封面只放一個主角和兩三樣小東西：卡片上最小只有 80 像素寬，東西一多就看不出是什麼。

`tests/data.test.js` 會檢查每門課都有封面，新增課程忘了做圖會直接測試失敗。

## 授權

Blender（GPL，只當工具使用，不影響算出來的圖）、Phosphor Icons（MIT）、Simple Icons（CC0，各品牌標誌屬於原公司）、Inter 與 LINE Seed TW（SIL OFL 1.1）。
