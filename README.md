# 聖誕狂熱 Santa Mania

一年只有一個晚上，把禮物送到全世界小孩手上的像素風點擊遊戲。

- **點擊送禮**：點「送禮！」或點地圖上天黑的地區。
- **夜晚會移動**：夜色由東往西掃過地圖，只有天黑的地區能送禮，天亮這一輪就結束（約 30 秒到 3 分鐘）。
- **每輪結束跳一年**：送出的禮物換成「信念」，在北極工坊買永久升級、開拓新地區。
- **小孩會長大**：收過禮物的小孩幾年後長大成家長，每年平安夜在自己的地區自動幫忙送禮。
- **祝福卡**：每晚會有流星出現兩次，從隨機卡片中挑一張當晚有效的加成。

## 開發

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # 輸出到 dist/
```

數值平衡都在 `src/config.ts`，文字（中文、英文）都在 `src/i18n.ts`。

## 授權

像素字型：[俐方體 11 號 Cubic 11](https://github.com/ACh-K/Cubic-11)，SIL Open Font License，見 `public/fonts/Cubic_11_LICENSE.txt`。
