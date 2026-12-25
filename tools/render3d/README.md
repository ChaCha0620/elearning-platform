# 3D 算圖

首頁的三個角色、貓咪、領域圖示與成就獎章，都是用這裡的 Python 程式組出場景，再交給 Blender 的 Cycles 算出來的，不是 AI 生圖。課程封面與講師照片是另一套做法，見 [`tools/covers`](../covers/README.md)。

圖都是**透明底**，影子再換成頁面底色的同色系，所以換配色不用重算。

## 檔案

| 檔案 | 內容 |
| --- | --- |
| `build.py` | 入口：算圖、轉成 WebP、放進 `public/` |
| `lib.py` | 基本形、材質、燈光、鏡頭、算圖設定 |
| `props.py` | 視窗、手機、卡片等介面道具 |
| `things.py` | 車削物件、立體圖示，以及各領域的代表物 |
| `cat.py` | 貓咪：頭上的黑花紋和握筆的手來自 Logo |
| `chars.py` | 首頁的人物 |
| `hero.py` | 首頁三個階段的角色；會漂浮的物件分開算，網頁上才能各自動 |
| `extras.py` | `d_` 領域圖示、`p_` 首頁路徑卡、`k_` 貓咪、`m` 獎章 |
| `web.py` | 影子換成底色的同色系，再存成 WebP |
| `fonts.py` | 立體中文字用的字型 |

## 貓咪怎麼做的

早期的貓是把球和圓柱疊在一起，接縫明顯、眼睛是兩個黑點，看起來呆呆的。`cat.py` 改用「距離函式」描述整隻貓：頭、口鼻、脖子、肩膀與腳各是一個形狀，彼此平滑地融在一起，再用 marching cubes 轉成一整塊網格，花紋直接上在頂點顏色。

看起來聰明，靠的是這幾件事：

- 頭身比接近真貓：頭小一點，脖子與背拉長，坐姿挺直。
- 杏仁形的眼睛，外側微微上揚；瞳孔大小適中，有虹膜和反光，視線看著手上的東西。
- 有口鼻、鬍鬚和清楚的眉骨，嘴角只微微上揚。
- 每個姿勢都在做事：畫路線、查資料、排課表，而不是只坐在旁邊。

姿勢由 `cat(pose=…)` 決定：`sit` 坐著、`draw` 拿筆、`hold` 舉東西、`cheer` 舉一隻手、`both` 舉兩隻手；`cat_peek` 是從邊緣探頭，`cat_sleep` 是趴著睡。`look=(x, y)` 控制看哪裡，`glasses` 可以戴眼鏡。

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

1. 在 `extras.py` 寫 `k_<名稱>()`，並在檔案最下面登記鏡頭；座標是 X 向右、Z 向上、-Y 朝向鏡頭。
2. 先看構圖（約 10 秒，存在 `preview/`，不會動到網站的圖）：

   ```bash
   .venv/bin/python build.py extras k_box --fast
   ```

3. 滿意後正式算（一張約 1～2 分鐘；算過的在 `out/`，要重算先刪掉那張 PNG）：

   ```bash
   .venv/bin/python build.py extras k_box
   ```

## 授權

Blender（GPL，只當工具使用，不影響算出來的圖）、Phosphor Icons（MIT）、Simple Icons（CC0，各品牌標誌屬於原公司）、Inter 與 LINE Seed TW（SIL OFL 1.1）。
