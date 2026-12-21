# WORLD ODYSSEY 世界漫遊

> **世界歷史與國際關係探索平台**（第一階段 MVP）

以復古冒險遊戲與古老羊皮紙世界海圖為視覺核心，讓使用者透過互動式世界地圖點擊或搜尋不同國家，探索基本國情檔案，並為法國、英國、德國提供「國別歷史」、「當代政治制度」與「國際關係」三大探索入口。

## 專案架構

```text
World-Odyssey/
├── index.html          # 主頁面結構（首頁封面、頂部導覽、地圖畫布與國家資訊視窗）
├── css/
│   └── style.css       # 復古羊皮紙／RPG 冒險風格與響應式設計
├── js/
│   ├── countries.js    # 國家資料載入、GeoJSON 鍵值對應與中英文搜尋模組
│   ├── map.js          # Leaflet 世界地圖初始化、國界渲染、懸停提示與高亮選取
│   └── app.js          # 應用程式狀態控制、搜尋互動與資訊視窗邏輯
├── data/
│   ├── countries.json  # 180 個國家／地區的中英文基本資料與法、英、德三大入口內容
│   └── countries.geojson # 離線保存的全球國家邊界 GeoJSON 圖資
└── README.md
```

## 第一階段已實現功能

- **復古冒險風格首頁封面**：`WORLD ODYSSEY 世界漫遊` 標題、羅盤徽章與「開始探索」互動入口。
- **互動式世界地圖（Leaflet + GeoJSON）**：
  - 支援拖曳、縮放（滑鼠滾輪與 `+`/`−` 按鈕）及重置世界視角（`⌖`）。
  - 滑鼠懸停國家顯示中英文國名提示並高亮邊界。
  - 點擊國家後呈現明顯的選取色彩變化並開啟國家資訊視窗。
- **國家資訊視窗**：
  - 顯示國旗、中文名稱、英文名稱、首都、所屬洲別與國情簡介（涵蓋全圖 180 個國家／地區）。
  - **法國、英國、德國**額外提供「國別歷史」、「當代政治制度」、「國際關係」三個可切換之探索入口與第一階段預覽內容。
- **中英文國家搜尋**：支援中文、英文、別名與代碼即時搜尋，點選結果後自動飛躍定位、高亮國家並開啟資訊視窗。
- **響應式版面**：支援桌面瀏覽器，並為平板與手機預留底部抽屜式資訊視窗。

## 使用之免費開源工具與外部資料來源

- **Leaflet** (`1.9.4`)：開源互動式地圖函式庫
- **Google Fonts**：`Cinzel`、`Noto Serif TC`、`Crimson Pro`
- **johan/world.geo.json**：公開世界國界 GeoJSON 資料（已下載並保存於 `data/countries.geojson`）
- **FlagCDN**：免費公開國旗圖片服務（含無法連線時的備援圖示）

## 如何在本機啟動

由於瀏覽器安全性限制（`fetch()` 讀取本地 JSON/GeoJSON 需透過 HTTP 協定），請使用任意靜態伺服器啟動：

### 方法一：Windows PowerShell（無需安裝額外套件）

```powershell
# 在專案根目錄執行（或使用 VS Code Live Server）
python -m http.server 8080
```

若系統有安裝 Python，執行後開啟 `http://localhost:8080` 即可。

### 方法二：VS Code Live Server

1. 以 VS Code 開啟 `World-Odyssey` 資料夾。
2. 安裝並啟用 **Live Server** 擴充套件。
3. 右鍵點擊 `index.html` 選擇 **Open with Live Server**。

### 部署至 GitHub Pages

本專案為純靜態網頁架構（無需後端與建置工具），直接將倉庫推送至 GitHub 並於 **Settings → Pages** 選擇 `main` 分支根目錄即可部署。
