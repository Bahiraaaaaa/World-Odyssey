/**
 * 資料載入模組（data-loader.js）
 * 統一管理 JSON 與 GeoJSON 相對路徑（相容 GitHub Pages 子路徑部署），
 * 並提供具備完整錯誤處理與快取機制的非同步載入介面。
 */

export const DATA_PATHS = {
  timeline: "./data/timeline.json",
  eventsDir: "./data/events/",
  countriesDir: "./data/countries/",
  peopleDir: "./data/people/",
  mapsDir: "./data/maps/",
  mapIndex: "./data/maps/map-index.json",
  mapEntities: "./data/maps/entities.json",
  mapStatus: "./data/maps/status/political-status.json",
  mapBoundariesDir: "./data/maps/boundaries/"
};

const jsonCache = new Map();

/**
 * 讀取並解析 JSON 檔案，統一回傳 { ok, data } 或結構化錯誤物件。
 * @param {string} path - 相對路徑
 * @param {{ useCache?: boolean }} options
 */
export async function fetchJson(path, { useCache = true } = {}) {
  if (!path || typeof path !== "string") {
    return {
      ok: false,
      errorType: "INVALID_PATH",
      message: "資料路徑無效或未提供。",
      path: String(path || "")
    };
  }

  if (useCache && jsonCache.has(path)) {
    return { ok: true, data: jsonCache.get(path) };
  }

  let response;
  try {
    response = await fetch(path, { cache: "no-cache" });
  } catch (err) {
    return {
      ok: false,
      errorType: "NETWORK_ERROR",
      message: "無法連線讀取資料檔案，請確認是否透過 HTTP 伺服器開啟網站。",
      path,
      detail: err instanceof Error ? err.message : String(err)
    };
  }

  if (!response.ok) {
    return {
      ok: false,
      errorType: "HTTP_ERROR",
      status: response.status,
      message:
        response.status === 404
          ? "找不到指定的資料檔案（HTTP 404）。"
          : `載入資料失敗（HTTP ${response.status}）。`,
      path
    };
  }

  let parsed;
  try {
    parsed = await response.json();
  } catch (err) {
    return {
      ok: false,
      errorType: "INVALID_JSON",
      message: "資料檔案不是有效的 JSON 格式，無法解析。",
      path,
      detail: err instanceof Error ? err.message : String(err)
    };
  }

  if (useCache) {
    jsonCache.set(path, parsed);
  }

  return { ok: true, data: parsed };
}

/**
 * 載入既有七階段時間軸資料。
 */
export function loadTimeline() {
  return fetchJson(DATA_PATHS.timeline);
}

/**
 * 載入歷史地圖年份與階段索引資料。
 */
export function loadMapIndex() {
  return fetchJson(DATA_PATHS.mapIndex);
}

/**
 * 載入政治狀態圖例與實體類型對照資料。
 */
export function loadPoliticalStatuses() {
  return fetchJson(DATA_PATHS.mapStatus);
}

/**
 * 載入地圖政治實體字典資料。
 */
export function loadMapEntities() {
  return fetchJson(DATA_PATHS.mapEntities);
}

/**
 * 載入指定年份的 GeoJSON 疆界資料並驗證基本結構。
 * @param {string} path - GeoJSON 相對路徑
 */
export async function loadBoundaryGeoJson(path) {
  const result = await fetchJson(path, { useCache: false });
  if (!result.ok) {
    return result;
  }

  const data = result.data;
  if (!data || typeof data !== "object" || data.type !== "FeatureCollection" || !Array.isArray(data.features)) {
    return {
      ok: false,
      errorType: "INVALID_GEOJSON",
      message: "GeoJSON 格式不正確（缺少 FeatureCollection 或 features 陣列）。",
      path
    };
  }

  return { ok: true, data };
}

const ENCYCLOPEDIA_DIRS = {
  event: DATA_PATHS.eventsDir,
  country: DATA_PATHS.countriesDir,
  person: DATA_PATHS.peopleDir
};

const SAFE_ID_PATTERN = /^[a-z0-9-]+$/;

/**
 * 載入指定類型（event / country / person）的百科目錄索引。
 */
export function loadEncyclopediaIndex(type) {
  const dir = ENCYCLOPEDIA_DIRS[type];
  if (!dir) {
    return Promise.resolve({
      ok: false,
      errorType: "INVALID_TYPE",
      message: `不支援的百科類型：${String(type || "")}`
    });
  }
  return fetchJson(`${dir}index.json`);
}

/**
 * 載入單筆百科條目 JSON。
 */
export function loadEncyclopediaEntry(type, id) {
  const dir = ENCYCLOPEDIA_DIRS[type];
  if (!dir) {
    return Promise.resolve({
      ok: false,
      errorType: "INVALID_TYPE",
      message: `不支援的百科類型：${String(type || "")}`
    });
  }
  if (!id || typeof id !== "string" || !SAFE_ID_PATTERN.test(id)) {
    return Promise.resolve({
      ok: false,
      errorType: "INVALID_ID",
      message: `無效的百科條目 ID：${String(id || "")}`
    });
  }
  return fetchJson(`${dir}${id}.json`);
}

/**
 * 初始化資料載入模組（保留入口介面）。
 */
export function initDataLoader() {
  // 採隨需載入設計，由各功能模組於需要時呼叫對應載入函式
}
