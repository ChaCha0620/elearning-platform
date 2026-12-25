# 3D 算圖

首頁的三個角色、領域圖示與成就獎章，都是用這裡的 Python 程式組出場景，再交給 Blender 的 Cycles 算出來的，不是 AI 生圖。課程封面與講師照片（[`tools/covers`](../covers/README.md)）、迷因貓（[`tools/cats`](../cats/README.md)）是另外兩套做法。

圖都是**透明底**，影子再換成頁面底色的同色系，所以換配色不用重算。

## 檔案

| 檔案 | 內容 |
| --- | --- |
| `build.py` | 入口：算圖、轉成 WebP、放進 `public/` |
| `lib.py` | 基本形、材質、燈光、鏡頭、算圖設定 |
| `props.py` | 視窗、手機、卡片等介面道具 |
| `things.py` | 車削物件、立體圖示，以及各領域的代表物 |
| `chars.py` | 首頁的人物 |
| `hero.py` | 首頁三個階段的角色；會漂浮的物件分開算，網頁上才能各自動 |
| `extras.py` | `d_` 領域圖示、`p_` 首頁路徑卡、`m` 獎章 |
| `web.py` | 影子換成底色的同色系、把迷因貓放進場景，再存成 WebP |
| `fonts.py` | 立體中文字用的字型 |

## 場景裡的貓

首頁的三個場景和兩張路徑卡各有一隻迷因貓。貓不在 3D 場景裡，是轉檔時由 `web.py` 放上去的：`CATS` 寫著每個場景用哪一隻、站在哪裡、多高，腳下的影子也在這時候加。所以要先有 `public/art/k-*.webp`，換一隻貓不用重新算圖，改完設定再執行一次 `build.py` 就好。

## 安裝

需要 Python 3.13 與 Node.js；字型在 Debian／Ubuntu 用 `apt install fonts-inter`，其他系統請改 `lib.py` 的 `FONT_DIR`。

```bash
cd tools/render3d
python3.13 -m venv .venv
.venv/bin/pip install -r requirements.txt
npm i --prefix vendor @phosphor-icons/core simple-icons @fontpkg/line-seed-tw-ttf
.venv/bin/python fonts.py
```

## 新增或修改一張圖

1. 在 `extras.py` 寫 `d_<名稱>()`，並在檔案最下面登記鏡頭；座標是 X 向右、Z 向上、-Y 朝向鏡頭。
2. 先看構圖（約 10 秒，存在 `preview/`，不會動到網站的圖）：

   ```bash
   .venv/bin/python build.py extras d_data --fast
   ```

3. 滿意後正式算（一張約 1～2 分鐘；算過的在 `out/`，要重算先刪掉那張 PNG）：

   ```bash
   .venv/bin/python build.py extras d_data
   ```

## 授權

Blender（GPL，只當工具使用，不影響算出來的圖）、Phosphor Icons（MIT）、Simple Icons（CC0，各品牌標誌屬於原公司）、Inter 與 LINE Seed TW（SIL OFL 1.1）。
