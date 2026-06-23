# 數獨遊戲 · Sudoku

一個純前端、無依賴的網頁版數獨遊戲，可直接部署至 GitHub Pages。

**🎮 [線上試玩 Demo](https://your-username.github.io/sudoku/)**

---

## 功能特色

- **三種難度**：簡單、中等、困難
- **唯一解保證**：使用回溯演算法，每局謎題只有唯一解
- **筆記模式**：按 `N` 鍵切換，在格子中記錄候選數字
- **提示功能**：每局提供 3 次提示機會
- **計時器**：自動計時，記錄完成時間
- **錯誤追蹤**：最多允許 3 次錯誤，超過則遊戲結束
- **進度條**：即時顯示完成進度
- **深色模式**：自動跟隨系統設定
- **鍵盤支援**：方向鍵移動格子，數字鍵輸入，Backspace 清除

## 鍵盤操作

| 按鍵 | 動作 |
|------|------|
| `↑ ↓ ← →` | 移動選取格子 |
| `1`–`9` | 輸入數字 |
| `Backspace` / `Delete` | 清除數字 |
| `N` | 切換筆記模式 |

## 專案結構

```
sudoku/
├── index.html          # 主頁面
├── css/
│   └── style.css       # 樣式（含深色模式）
├── js/
│   ├── sudoku.js       # 數獨邏輯引擎（生成/驗證）
│   └── app.js          # 遊戲應用邏輯
└── README.md
```

## 部署至 GitHub Pages

1. 將此專案 push 到你的 GitHub repository
2. 進入 **Settings → Pages**
3. Source 選擇 `main` 分支，資料夾選 `/ (root)`
4. 儲存後，幾分鐘內即可透過 `https://你的帳號.github.io/sudoku/` 訪問

## 本地執行

直接用瀏覽器開啟 `index.html` 即可，不需要任何伺服器或安裝套件。

## 技術說明

- **純原生 JavaScript**，不依賴任何外部框架或函式庫
- 謎題生成使用帶隨機化的回溯演算法（Backtracking）
- 唯一解驗證使用解計數器（限制最多找 2 個解）
- 深色模式透過 CSS `prefers-color-scheme` media query 自動切換

## 授權

MIT License
