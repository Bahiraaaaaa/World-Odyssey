# World Odyssey｜第二次世界大戰：世界秩序的崩解與重塑

一個以 **1931–1949 年** 第二次世界大戰及戰後國際秩序為核心的互動式歷史學習網站，採靜態網站架構設計，後續將部署至 GitHub Pages。

## 專案定位

透過時間軸、歷史地圖與結構化資料，呈現從戰爭前奏到戰後國際秩序重組的脈絡。本專案為全新建立之架構，目前僅完成 **第一階段：基礎專案架構建立**。

## 技術架構

- **前端核心**：原生 HTML5、CSS3、JavaScript（ES Modules），不使用 React、Vue 等大型框架。
- **資料管理**：以 JSON 檔案管理歷史資料，與程式碼分離。
- **地圖規劃**：預計後續採用 Leaflet 搭配 GeoJSON 歷史地圖資料。
- **部署目標**：GitHub Pages（純靜態網站，不依賴付費後端或資料庫）。

## 資料夾架構

```text
World-Odyssey/
├── index.html          # 網站主入口頁面
├── README.md           # 專案說明文件
├── css/
│   ├── style.css       # 全域樣式入口
│   ├── map.css         # 地圖樣式入口
│   └── pages.css       # 頁面專屬樣式入口
├── js/
│   ├── app.js          # 應用程式主入口，負責載入各模組
│   ├── navigation.js   # 導覽功能模組入口
│   ├── search.js       # 搜尋功能模組入口
│   ├── map.js          # 地圖功能模組入口（預計搭配 Leaflet）
│   ├── timeline.js     # 時間軸功能模組入口
│   └── data-loader.js  # 資料路徑與載入模組入口
├── data/
│   ├── timeline.json   # 1931–1949 七個歷史階段基礎資料
│   ├── events/         # 歷史事件 JSON 資料目錄（預留）
│   ├── countries/      # 國家 JSON 資料目錄（預留）
│   ├── people/         # 人物 JSON 資料目錄（預留）
│   └── maps/           # GeoJSON 地圖資料目錄（預留）
└── assets/
    ├── images/         # 圖片素材目錄（預留）
    ├── icons/          # 圖示素材目錄（預留）
    └── textures/       # 材質紋理目錄（預留）
```

> 註：空目錄在尚未放入檔案前，若需透過 Git 追蹤，可在後續階段視需要加入 `.gitkeep`。

## 本機啟動方式

由於 JavaScript 採用 ES Modules，建議透過本機 HTTP 靜態伺服器開啟，避免直接以 `file://` 開啟造成模組載入限制。

### 方式一：Python 內建伺服器

在專案根目錄執行：

```bash
python -m http.server 8000
```

接著在瀏覽器開啟 `http://localhost:8000/`。

### 方式二：VS Code Live Server

使用 VS Code 開啟專案資料夾，於 `index.html` 按右鍵選擇 **Open with Live Server**。

## 資料來源與授權

- **1939 年歷史疆界資料**：取自 ETH Zurich ICR **CShapes 2.0**（基準日 `1939-09-01`），採 **CC BY-NC-SA 4.0** 授權（**非商業用途、須標示來源、衍生資料採相同方式分享**），不可宣稱為自由商用。完整引用與限制說明請參閱 [DATA_SOURCES.md](./data/maps/DATA_SOURCES.md)。

## 開發狀態

- [x] 第一階段：建立全新專案架構、基礎文件與 `timeline.json` 七階段基本資料
- [x] 第二階段：復古冒險風格首頁、五大功能入口、共用導覽與開發中頁面框架
- [x] 第三階段 A：Leaflet 歷史地圖系統框架（七階段與年份切換、政治狀態圖例、GeoJSON 載入與錯誤處理）
- [x] 第三階段 B1：匯入 1939 年（1939-09-01）CShapes 2.0 真實歷史疆界（172 個政治實體），移除測試方塊
- [ ] 其餘七個年份歷史疆界及後續階段功能（尚未開始）
