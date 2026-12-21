# 地圖資料來源與授權說明（DATA_SOURCES.md）

本目錄存放 World Odyssey 互動式歷史地圖之疆界、實體與政治狀態資料。本文件用於保留原始資料來源、學術引用、授權條款與資料限制說明。

## 一、1939 年歷史疆界資料（`boundaries/1939.geojson`）

- **代表性地圖日期**：`1939-09-01`（1939 年 9 月 1 日）
- **資料集名稱**：CShapes 2.0
- **發布單位**：ETH Zurich – International Conflict Research (ICR)
- **官方網站**：https://icr.ethz.ch/data/cshapes/
- **原始下載檔**：`CShapes-2.0.geojson`（原始大小約 25.12 MB，共 710 筆國家／領地時期圖徵）
- **學術引用**：
  > Schvitz, Guy, Seraina Rüegger, Luc Girardin, Lars-Erik Cederman, Nils Weidmann, and Kristian Skrede Gleditsch. 2022. "Mapping The International System, 1886-2017: The CShapes 2.0 Dataset." *Journal of Conflict Resolution* 66(1): 144–61.

### 授權條款（CC BY-NC-SA 4.0）

- **授權名稱**：Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International (`CC BY-NC-SA 4.0`)
- **授權全文**：https://creativecommons.org/licenses/by-nc-sa/4.0/
- **重要注意事項**：
  1. **姓名標示（BY）**：使用本資料須保留上述作者、資料集名稱、官方網站與授權標示。
  2. **非商業性（NC）**：**本資料不得宣稱為完全自由商用，僅限非商業性質之教育與學習展示使用。**
  3. **相同方式分享（SA）**：由 CShapes 2.0 篩選、簡化及轉換產生之 `data/maps/boundaries/1939.geojson` 與相關衍生屬性（`data/maps/entities.json` 中對應自 CShapes 之紀錄）亦須以相同之 **CC BY-NC-SA 4.0** 授權分享。
- **公開 GitHub Pages 評估**：World Odyssey 為非商業、教育學習導向之靜態網站，於保留完整學術引用、授權聲明與相同方式分享條款前提下，符合 CC BY-NC-SA 4.0 之使用條件；若未來轉為商業用途，須停止使用 CShapes 2.0 資料或另行取得授權。

## 二、資料轉換與處理說明

1. **日期篩選**：依 `gwsyear`/`gwsmonth`/`gwsday` 與 `gweyear`/`gwemonth`/`gweday` 欄位，篩選於 `1939-09-01` 有效之圖徵，共取得 **172 筆**不重複 `gwcode` 政治實體（0 筆重複）。
2. **識別碼與字典對應**：以 `gw-<gwcode>` 作為 `entityId`，對應至 `data/maps/entities.json`（並保留原始 `gwcode`、`sourceName`、`validFrom`、`validTo`、`areaSqKm`、`capital`）。
3. **檔案最佳化**：座標四捨五入至小數點後 2 位，並以約 0.08° 最小間距簡化（避免多邊形環少於 4 點），同時移除冗餘欄位 `cap_geom`。檔案自未壓縮切片約 4.07 MB 縮減至 **1.29 MB**（1,320.1 KB）。
4. **欄位分離原則**：
   - `entityType`（政治實體類型）：`sovereign_state`（63）、`colony_or_special`（89）、`international_admin`（12）、`occupied_zone`（3）、`other_entity`（5）。
   - `statusKey`（地圖著色狀態）：暫僅依實體性質區分為 `other`、`colony_or_special`、`occupied`。
   - `alignment`（二戰政治陣營）：**全部保留 `null`**，未依據 1939-09-01 之後的參戰狀況進行回填。

## 三、已知資料限制與無法完整呈現之實體

ETH Zurich 公開匯出之 `CShapes-2.0.geojson`（及 `.csv`、`.sql`）**不含** 2018 年草案說明文件所提之 `status`、`owner`（`ruledby`）欄位，亦**不含**二戰陣營或即時戰線欄位。依 CShapes 2.0 編碼原則（僅記錄法定 *de jure* 變更、排除面積小於 10,000 km² 或未獲承認／戰後逆轉之暫時佔領區），下列歷史狀態在 `1939.geojson` 中無法完整呈現或須另行查證：

- **奧地利（`gw-305`）**：1938 年 3 月已發生德奧合併（Anschluss），惟 CShapes 2.0 仍保留獨立多邊形（1919–2019）。
- **捷克斯洛伐克（`gw-315`）**：CShapes 2.0 反映 1938 年秋慕尼黑協定與第一次維也納仲裁割地，但**未拆分** 1939 年 3 月成立之波希米亞-摩拉維亞保護國與斯洛伐克共和國。
- **阿爾巴尼亞（`gw-339`）**：1939 年 4 月已遭義大利入侵吞併，惟 CShapes 2.0 仍保留獨立多邊形。
- **衣索比亞（`gw-530`）**：1936 年已遭義大利佔領，惟 CShapes 2.0 仍保留獨立多邊形。
- **滿洲國與中國淪陷區（`gw-710`）**：CShapes 2.0 說明文件明確指出排除「日本佔領滿洲」等未獲國際承認且戰後逆轉之領土變更，故中華民國保留完整單一多邊形，未繪製滿洲國或日軍佔領區。
- **但澤自由市、克萊佩達（Memel）地區、唐努圖瓦等**：面積過小或未獲 CShapes 2.0 單獨拆分。
- **1939-09-01 當日各國戰爭／中立／陣營狀態**：如英法於 1939-09-03 才對德宣戰、義大利宣告非交戰、美蘇於 1939-09-01 尚未與德處於戰爭狀態等；因 CShapes 2.0 不含陣營欄位，**本階段未自行推測或回填任何 `axis`/`allied`/`neutral` 陣營判定**。
- **政治實體類型補充核對**：因公開版 GeoJSON 未附 `owner` / `status` 欄位，本階段的 `entityType` 與中文歷史名稱（如大英國協自治領、國際聯盟委任統治地、英法荷葡義美日等附屬領地）係依 1939 年歷史常識初步標註，後續階段若需學術級核實可再逐筆查證覆核。
- **第四階段 B 核心國家修正**：保留全部 172 筆幾何不重繪，僅針對 12 個核心國家及奧地利、捷克斯洛伐克、阿爾巴尼亞、衣索比亞補充 `1939-09-01` 當日之 `statusKey`、`alignment` 與 `summary` 歷史註記。

---

## 四、1942 年與 1945 年核心國家代表點位（`boundaries/1942.geojson`、`boundaries/1945.geojson`）

- **代表性地圖日期**：
  - `1942-06-01`（全球戰爭轉折期，太平洋中途島戰役與歐陸軸心國擴張極盛期）
  - `1945-09-02`（日本簽署降書、第二次世界大戰正式結束日）
- **資料集名稱**：World Odyssey 人工整理核心國家代表點位（12 國）
- **原始資料來源**：由 World Odyssey 專案團隊依據二戰歷史文獻人工整理各國首都或戰時政治中心之經緯度座標，並逐國編寫該基準日之政治狀態與歷史摘要。
- **授權條款**：本專案原創整理資料（CC BY-NC-SA 4.0，與本專案地圖資料一致）。
- **資料限制**：
  1. **僅為代表點位（Point）**：點位僅代表國家歷史資訊的地理參考位置（首都或戰時陪都），**不代表國家領土疆界或實際軍事控制範圍**。
  2. **不繪製無可靠來源之佔領區多邊形**：因 CShapes 2.0 不記錄二戰軍事佔領區，且未引入未經授權驗證之外部多邊形，故不以 1939 年或現代疆界冒充 1942／1945 年疆界。
  3. **特殊政權與流亡政府**：針對政權分裂（如 1942 年法國）、本土遭佔領但流亡政府存在（如 1942 年波蘭、南斯拉夫）、協同作戰（如 1942 年芬蘭）、戰敗轉向（如 1945 年義大利）、盟軍分區佔領（如 1945 年德日）及波羅的海三國併入爭議（1945 年蘇聯），皆於 `summary` 欄位明確說明。
