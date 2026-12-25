# 迷因貓

站上每一種情況都有一隻專屬的貓，造型參考網路上的經典迷因貓。**參考的是姿勢與表情，圖是用 AI 影像模型重新產生的 3D 風格圖（黑影貓是用程式畫的），沒有使用、也沒有修改任何人的照片。**

名單在 [`src/data/cats.js`](../../src/data/cats.js)：每一隻的名字、參考的迷因、出現在哪裡。畫面上用 `<CatArt pose="名稱" />` 放進去，每一隻的動作寫在 `src/components/common/CatArt.vue`。

## 怎麼選

- **表情要和畫面說的事一樣。** 找不到結果是一臉「蛤？」，購物車是空的就對著空盤子瞪人，密碼打錯會嗆到。想不出為什麼要用這一隻，就換一隻。
- 有商標或明確不能改作的角色不用，例如 Grumpy Cat、Nyan Cat。
- 會讓人不舒服的不用；安慰人的地方（測驗沒過）選哭著還是比讚的那一隻，而不是嘲笑人的。

## 怎麼做

| 步驟 | 檔案 | 做什麼 |
| --- | --- | --- |
| 1. 產圖 | `prompts.json` → `raw/<名稱>.png` | 用文字描述毛色、姿勢和表情，風格都一樣：3D 動畫電影、短毛、柔和的攝影棚光 |
| 2. 修表情 | 同上 | 模型會把表情畫得太正常。先在圖上畫出想要的嘴形、耳朵或手的位置，再只重畫那一塊，邊緣補一圈毛尖 |
| 　 | `void.py` → `raw/void.png` | 黑影貓沒有耳朵、只有兩隻腳站著，模型畫不出來，直接用程式畫出身形和毛 |
| 3. 去背 | `cats.py` | 用 BiRefNet 去背，把沾到背景色的毛修回來，裁好放進 640×640 的透明畫布，腳貼著下緣 |

同一隻貓的另一格（眨眼、張嘴）也是只重畫那一塊，其他地方一個像素都不變，疊起來才不會跳。

首頁主視覺和兩張路徑卡裡的貓，是把這裡做好的圖放進 [3D 場景](../render3d/README.md)，位置寫在 `tools/render3d/web.py` 的 `CATS`。

## 新增或修改一隻

1. 在 `prompts.json` 加一段描述，產生圖片，存成 `tools/cats/raw/<名稱>.png`。背景用單一顏色：白貓配灰藍色，黑貓配淺灰色，邊緣才去得乾淨。
2. 在 `cats.py` 的 `CATS` 加一列（大小、是不是只有上半身、要不要左右翻面）。桌子、筆電這類東西會被當成背景去掉，要另外寫出形狀。再執行：

   ```bash
   BIREFNET=<模型檔的路徑> python tools/cats/cats.py <名稱>
   ```

3. 在 `src/data/cats.js` 登記，並在 `CatArt.vue` 加上動作。`npm test` 會檢查名單、圖檔和畫面用到的有沒有對上。

需要 Python 3.11 以上：

```bash
pip install numpy pillow scipy onnxruntime
```

## 模型與授權

| 項目 | 授權 |
| --- | --- |
| [Z-Image-Turbo](https://huggingface.co/Tongyi-MAI/Z-Image-Turbo)：產圖 | Apache 2.0 |
| [BiRefNet](https://github.com/ZhengPeng7/BiRefNet)：去背 | MIT |

原圖（`raw/`）不放進版本庫。產圖的執行方式和 [課程封面](../covers/README.md#照片的設定) 相同。
