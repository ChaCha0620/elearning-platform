# 課程封面與講師照片

83 張課程封面和 9 位講師的照片都從這裡來：**照片由 AI 影像模型產生，照片裡的人都不是真實人物**；螢幕裡的作品畫面、標題排版和裁切是自己寫的程式。

## 一張封面怎麼做出來

| 步驟 | 檔案 | 做什麼 |
| --- | --- | --- |
| 1. 照片 | `prompts.json` → `raw/<id>.png` | 每門課一段描述，用影像模型產生 1024×640 的照片。需要螢幕的照片，螢幕是整片純綠色 |
| 2. 作品畫面 | `ui.mjs`、`screens.mjs` | 用 HTML 設計實戰課的成品畫面（購物網站、聊天室、儀表板…），共 25 個 |
| 3. 合成 | `screens.py`、`photos.py` | 找出綠色螢幕的四邊與圓角，依透視把畫面貼上去，保留瀏海、手指與反光；順便修掉照片裡不該有的字和商標，存成 `public/covers/<id>-p.webp` |
| 4. 縮圖位置 | `focus.py` → `focus.json` | 照片裡有人的話，找出臉在哪裡，縮圖才不會裁到臉 |
| 5. 排版 | `covers.mjs`、`logos.mjs`、`build.mjs` | 標題、一句話說明、工具標誌；輸出卡片、大圖與縮圖，並記下照片的主色與主體位置（`src/data/coverMeta.js`） |

排版會自己避開主體：從每一行字的高度找出人或物品的邊緣，決定標題多大、照片要不要往旁邊移，以及底色多濃；照片下方有桌面時，標題會留在牆面上。標題碰到主體、壓到手或道具，或文字和底色的對比低於 3.5，執行時都會提醒。

| 檔案 | 尺寸 | 用在哪裡 |
| --- | --- | --- |
| `<id>.webp` | 600×375 | 課程卡 |
| `<id>-l.webp` | 1040×650 | 課程頁的主圖 |
| `<id>-p.webp` | 1040×650 | 沒有字的照片：上課頁、作品、證書 |
| `<id>-s.webp` | 240×150 | 購物車、課表這類小圖，只留主體 |

## 安裝

需要 Node.js 與 Python 3.11 以上。

```bash
npm i --prefix tools/covers/vendor simple-icons @fontsource/noto-sans-tc @fontsource/noto-serif-tc @fontsource/montserrat playwright
```

```bash
npx --prefix tools/covers/vendor playwright install chromium
```

```bash
pip install opencv-python-headless==4.10.0.84 pillow numpy
```

## 新增或修改一張封面

1. 在 `covers.mjs` 加一列：標題（每行越短越好，用 `[ ]` 框住最重要的那一行）、一句話說明、標誌與文字顏色。
2. 把照片存成 `tools/covers/raw/<課程 id>.png`，寬高比 1.6。主體放在畫面的左邊或右邊三分之一，另一半留乾淨的牆面；用別的照片也可以，但要確認有授權。
3. 照片裡有螢幕的話，讓它是純綠色，並在 `ui.mjs` 設計畫面，再到 `covers.mjs` 寫上 `ui: '名稱'`。
4. 依序執行（後面都可以加課程 id，只做那幾門）：

   ```bash
   python tools/covers/photos.py 5
   ```

   ```bash
   python tools/covers/focus.py 5
   ```

   ```bash
   node tools/covers/build.mjs 5
   ```

自動排版不合意時，在 `covers.mjs` 那一列加上這些設定：

| 設定 | 作用 |
| --- | --- |
| `side` | 標題在左邊（預設）、`right` 右邊，或 `top` 上面置中：適合一整排的東西，例如三種裝置 |
| `style`、`on` | 標題的樣式：`block` 色塊（`on` 是色塊的顏色）、`line` 細線、`serif` 明體 |
| `shift` | 照片往外移幾像素，讓主體離標題遠一點 |
| `width`、`size` | 標題最寬幾像素、最大幾像素 |
| `veil`、`tint` | 標題後面暗角的濃度（0–1）與顏色；照片太亮、太花時用 |
| `bottom` | 下方留白幾像素，標題就不會壓到桌面上的東西 |
| `extra` | 標題下方的裝飾，目前只有 `charts`（長條與折線圖） |
| `focus` | 縮圖取哪裡：`[中心 x, 中心 y, 寬]`，都是 0–1；側臉或兩個人的照片，自動找臉會找不到 |

`npm test` 會檢查每門課的四張圖都在、沒有多出來的檔案。

## 照片的設定

模型是 [Z-Image-Turbo](https://huggingface.co/Tongyi-MAI/Z-Image-Turbo)，用 Hugging Face `diffusers` 的 `ZImagePipeline` 執行。封面 1024×640、6 步；講師半身照 832×1040、8 步。前幾步先用一半的解析度決定構圖，再放大到原尺寸走完，沒有顯示卡的電腦也跑得動，一張約一分半到四分鐘。

- 同一位講師的描述（年齡、髮型、眼鏡、衣服）在每張照片都一樣，才會是同一張臉。
- 描述裡寫明「沒有文字、沒有商標」，也不要提到「課程封面」：模型會真的把這幾個字畫在牆上。
- 每張都要看過。模型偶爾還是會畫出商標、假的招牌、亂碼或不合理的東西：小地方在 `photos.py` 的 `RETOUCH` 標出圓形或方形的範圍，會用旁邊的牆面補掉；主體畫錯就重拍一張。
- 海報、書封這類印在紙上的，模型常在紙外面多畫一圈半透明的邊，`photos.py` 的 `GROW` 設定往外多蓋幾像素。
- 無障礙設計那張封面的點字，模型畫的是亂點，所以由 `photos.py` 換成真的點字：英文的 for all（給所有人）。
- 講師照用 [BiRefNet](https://github.com/ZhengPeng7/BiRefNet) 去背，存在 `public/instructors/`。

## 授權

| 素材 | 授權 |
| --- | --- |
| Z-Image-Turbo | Apache 2.0 |
| BiRefNet | MIT |
| 思源黑體、思源宋體、Montserrat | SIL Open Font License 1.1 |
| Simple Icons | CC0，各品牌標誌屬於原公司，只用來表示課程會用到的工具 |
