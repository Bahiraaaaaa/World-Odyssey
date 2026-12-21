/**
 * 歷史地圖模組（map.js）
 * 使用 Leaflet 1.9.4 與 Esri World Physical Map 物理地形底圖，
 * 搭配 timeline.json 七個歷史階段、政治狀態圖例與 GeoJSON 疆界載入機制。
 * 注意：政治陣營與政治實體類型為獨立欄位，且絕不以現代國界偽裝歷史疆界。
 */

import {
  loadTimeline,
  loadMapIndex,
  loadPoliticalStatuses,
  loadMapEntities,
  loadBoundaryGeoJson
} from "./data-loader.js";

const BASEMAP_CONFIG = {
  url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Physical_Map/MapServer/tile/{z}/{y}/{x}",
  options: {
    attribution:
      '底圖 &copy; <a href="https://www.esri.com/" target="_blank" rel="noopener noreferrer">Esri</a> · Source: U.S. National Park Service, Natural Earth（僅物理地形，不含現代國界）',
    minZoom: 2,
    maxNativeZoom: 8,
    maxZoom: 8,
    noWrap: false
  }
};

const FALLBACK_STATUS_STYLE = {
  labelZh: "未分類狀態",
  labelEn: "Unclassified",
  color: "#7a7250",
  fillOpacity: 0.4,
  strokeColor: "#4f4931",
  dashArray: "4 3"
};

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function createState() {
  return {
    initialized: false,
    initializing: false,
    map: null,
    tileLayer: null,
    tileErrorShown: false,
    geoJsonLayer: null,
    selectedLayer: null,
    requestToken: 0,
    timeline: null,
    mapIndex: null,
    statusMap: new Map(),
    statusList: [],
    entityTypeMap: new Map(),
    entities: {},
    activePeriodId: null,
    activeYear: null
  };
}

function getElements() {
  return {
    viewMap: document.getElementById("view-map"),
    mapCanvas: document.getElementById("historical-map"),
    mapOverlayBanner: document.getElementById("map-overlay-banner"),
    periodControls: document.getElementById("map-period-controls"),
    yearControls: document.getElementById("map-year-controls"),
    readoutPeriodTitle: document.getElementById("map-period-title"),
    readoutPeriodSummary: document.getElementById("map-period-summary"),
    readoutYearBadge: document.getElementById("map-year-badge"),
    statusBanner: document.getElementById("map-status-banner"),
    entityPanel: document.getElementById("map-entity-panel"),
    legendList: document.getElementById("map-legend-list"),
    tileNotice: document.getElementById("map-tile-notice")
  };
}

function setBanner(el, type, message) {
  if (!el) return;
  if (!message) {
    el.hidden = true;
    el.textContent = "";
    el.className = "map-status-banner";
    return;
  }
  el.hidden = false;
  el.className = `map-status-banner is-${type}`;
  el.textContent = message;
}

function setOverlayBanner(el, type, title, detail) {
  if (!el) return;
  if (!title) {
    el.hidden = true;
    el.innerHTML = "";
    el.className = "map-overlay-banner";
    return;
  }
  el.hidden = false;
  el.className = `map-overlay-banner is-${type}`;
  el.innerHTML = `<strong>${escapeHtml(title)}</strong>${detail ? `<span>${escapeHtml(detail)}</span>` : ""}`;
}

function buildStatusMaps(statusJson) {
  const statusMap = new Map();
  const statusList = [];
  const entityTypeMap = new Map();

  if (statusJson && Array.isArray(statusJson.statuses)) {
    statusJson.statuses.forEach((item) => {
      if (item && item.key) {
        statusMap.set(item.key, item);
        statusList.push(item);
      }
    });
  }

  if (statusJson && Array.isArray(statusJson.entityTypes)) {
    statusJson.entityTypes.forEach((item) => {
      if (item && item.key) {
        entityTypeMap.set(item.key, item);
      }
    });
  }

  return { statusMap, statusList, entityTypeMap };
}

function getStatusInfo(state, key) {
  return state.statusMap.get(key) || FALLBACK_STATUS_STYLE;
}

function getEntityTypeLabel(state, key) {
  const info = state.entityTypeMap.get(key);
  if (info) {
    return `${info.labelZh}（${info.labelEn}）`;
  }
  return key ? `未分類類型（${key}）` : "資料未提供";
}

function getFeatureStyle(state, feature, isSelected = false) {
  const statusKey = feature?.properties?.statusKey;
  const status = getStatusInfo(state, statusKey);
  const isPoint = feature?.geometry?.type === "Point";

  return {
    color: isSelected ? "#2c1d12" : status.strokeColor || "#4f4931",
    weight: isSelected ? 3 : isPoint ? 2.2 : 1.6,
    dashArray: isSelected ? null : isPoint ? null : status.dashArray || null,
    fillColor: status.color || "#7a7250",
    fillOpacity: isSelected
      ? Math.min((status.fillOpacity ?? 0.42) + 0.3, 0.9)
      : isPoint
        ? 0.85
        : status.fillOpacity ?? 0.42,
    radius: isSelected ? 11 : 8
  };
}

function renderLegend(state, elements) {
  const { legendList } = elements;
  if (!legendList) return;

  if (!state.statusList.length) {
    legendList.innerHTML = `<li class="legend-empty">無法載入政治狀態圖例資料。</li>`;
    return;
  }

  legendList.innerHTML = state.statusList
    .map((item) => {
      const borderStyle = item.dashArray ? "dashed" : "solid";
      return `
        <li class="legend-item">
          <span
            class="legend-swatch"
            style="background-color: ${escapeHtml(item.color)}; border-color: ${escapeHtml(item.strokeColor)}; border-style: ${borderStyle};"
            aria-hidden="true"
          ></span>
          <span class="legend-text">
            <strong>${escapeHtml(item.labelZh)}</strong>
            <small>${escapeHtml(item.labelEn)}</small>
          </span>
        </li>
      `;
    })
    .join("");
}

function renderEmptyEntityPanel(elements, year, reason) {
  if (!elements.entityPanel) return;
  const yearLabel = year ? `${year} 年` : "尚未選擇年份";
  elements.entityPanel.innerHTML = `
    <p class="entity-placeholder">
      ${escapeHtml(reason || `請在地圖上點擊 ${yearLabel} 的政治實體以檢視詳細資訊。`)}
    </p>
  `;
}

function renderEntityInfo(state, elements, feature) {
  if (!elements.entityPanel) return;

  const props = feature?.properties || {};
  const entityId = props.entityId || "";
  const dictEntry = entityId ? state.entities[entityId] : null;
  const hasMissingEntityMeta = !dictEntry;

  const nameZh = dictEntry?.nameZh || props.nameZh || (entityId ? `未登錄實體（${entityId}）` : "未知政治實體");
  const nameEn = dictEntry?.nameEn || props.nameEn || "Unknown Entity";
  const year = props.year || state.activeYear || "未指定";
  const entityTypeKey = props.entityType || dictEntry?.defaultEntityType || "";
  const statusInfo = getStatusInfo(state, props.statusKey);
  const alignmentInfo = props.alignment ? getStatusInfo(state, props.alignment) : null;
  const summary =
    props.summary || dictEntry?.notes || "尚無該政治實體於此年份之簡短歷史說明。";
  const archiveId = props.countryArchiveId ?? dictEntry?.countryArchiveId ?? null;
  const isTest = Boolean(props.isTestData || dictEntry?.isTestData);
  const referenceDate = props.referenceDate || "";
  const sourceDataset = props.sourceDataset || dictEntry?.sourceDataset || "";

  const testBadge = isTest
    ? `<span class="entity-test-badge">測試資料 · 非真實歷史實體</span>`
    : "";

  const missingMetaNote = hasMissingEntityMeta
    ? `<p class="entity-meta-warning">提醒：entities.json 尚未收錄此實體（${escapeHtml(entityId || "無 ID")}）的基本字典資料，已先顯示圖層內附欄位。</p>`
    : "";

  const alignmentRow = alignmentInfo
    ? `
        <div class="entity-field">
          <dt>政治陣營</dt>
          <dd>${escapeHtml(alignmentInfo.labelZh)}（${escapeHtml(alignmentInfo.labelEn)}）</dd>
        </div>
      `
    : `
        <div class="entity-field">
          <dt>政治陣營</dt>
          <dd class="entity-unverified">尚未判定（CShapes 2.0 不含二戰陣營欄位）</dd>
        </div>
      `;

  const sourceMetaHtml = sourceDataset
    ? `<p class="entity-source-note">資料來源：${escapeHtml(sourceDataset)}${referenceDate ? `（基準日：${escapeHtml(referenceDate)}）` : ""}</p>`
    : "";

  const archiveHtml = archiveId
    ? `<span class="entity-archive-reserved">國家檔案預留 ID：<code>${escapeHtml(archiveId)}</code>（檔案頁面尚未建置）</span>`
    : `<span class="entity-archive-reserved">國家檔案連結：尚未建置（預留欄位）</span>`;

  elements.entityPanel.innerHTML = `
    <div class="entity-card">
      ${testBadge}
      <h3 class="entity-name-zh">${escapeHtml(nameZh)}</h3>
      <p class="entity-name-en">${escapeHtml(nameEn)}</p>
      <dl class="entity-fields">
        <div class="entity-field">
          <dt>指定年份</dt>
          <dd>${escapeHtml(year)} 年${referenceDate ? `（${escapeHtml(referenceDate)}）` : ""}</dd>
        </div>
        <div class="entity-field">
          <dt>政治實體類型</dt>
          <dd>${escapeHtml(getEntityTypeLabel(state, entityTypeKey))}</dd>
        </div>
        <div class="entity-field">
          <dt>當時政治狀態（圖層分類）</dt>
          <dd class="entity-status-value">
            <span
              class="legend-swatch legend-swatch--sm"
              style="background-color: ${escapeHtml(statusInfo.color)}; border-color: ${escapeHtml(statusInfo.strokeColor)}; border-style: ${statusInfo.dashArray ? "dashed" : "solid"};"
              aria-hidden="true"
            ></span>
            <span>${escapeHtml(statusInfo.labelZh)}（${escapeHtml(statusInfo.labelEn)}）</span>
          </dd>
        </div>
        ${alignmentRow}
      </dl>
      <div class="entity-summary">
        <strong>簡短歷史說明</strong>
        <p>${escapeHtml(summary)}</p>
      </div>
      ${sourceMetaHtml}
      ${missingMetaNote}
      <div class="entity-archive-slot">
        ${archiveHtml}
      </div>
    </div>
  `;
}

function buildPopupContent(state, feature) {
  const props = feature?.properties || {};
  const dictEntry = props.entityId ? state.entities[props.entityId] : null;
  const nameZh = dictEntry?.nameZh || props.nameZh || props.entityId || "未知政治實體";
  const statusInfo = getStatusInfo(state, props.statusKey);
  const entityTypeKey = props.entityType || dictEntry?.defaultEntityType || "";
  const year = props.year || state.activeYear || "";

  return `
    <div class="map-popup">
      <div class="map-popup-title">${escapeHtml(nameZh)}</div>
      <div class="map-popup-row"><strong>年份：</strong>${escapeHtml(year)} 年</div>
      <div class="map-popup-row"><strong>類型：</strong>${escapeHtml(getEntityTypeLabel(state, entityTypeKey))}</div>
      <div class="map-popup-row"><strong>狀態：</strong>${escapeHtml(statusInfo.labelZh)}</div>
    </div>
  `;
}

function clearGeoJsonLayer(state) {
  if (state.geoJsonLayer && state.map) {
    state.map.removeLayer(state.geoJsonLayer);
  }
  state.geoJsonLayer = null;
  state.selectedLayer = null;
}

function renderPeriodControls(state, elements) {
  const { periodControls } = elements;
  if (!periodControls) return;

  const periods = state.timeline?.periods || [];
  if (!periods.length) {
    periodControls.innerHTML = `<p class="controls-error">無法載入 timeline.json 歷史階段資料。</p>`;
    return;
  }

  periodControls.innerHTML = periods
    .map((period) => {
      const isActive = period.id === state.activePeriodId;
      return `
        <button
          type="button"
          class="period-btn${isActive ? " is-active" : ""}"
          data-period-id="${escapeHtml(period.id)}"
          aria-pressed="${String(isActive)}"
        >
          <span class="period-btn-years">${escapeHtml(period.startYear)}–${escapeHtml(period.endYear)}</span>
          <span class="period-btn-title">${escapeHtml(period.titleZh)}</span>
        </button>
      `;
    })
    .join("");
}

function renderYearControls(state, elements) {
  const { yearControls } = elements;
  if (!yearControls) return;

  const years = state.mapIndex?.years || [];
  if (!years.length) {
    yearControls.innerHTML = `<p class="controls-error">無法載入 map-index.json 年份索引。</p>`;
    return;
  }

  yearControls.innerHTML = years
    .map((entry) => {
      const isActive = entry.year === state.activeYear;
      const isInPeriod = entry.periodId === state.activePeriodId;
      const hasHistorical = entry.dataStatus === "historical" && Boolean(entry.boundaryFile);
      const tagClass = entry.isTestData
        ? " year-btn--test"
        : hasHistorical
          ? " year-btn--has-data"
          : "";
      const indicatorDot = entry.isTestData
        ? `<span class="year-test-dot" title="此年份目前掛載測試資料" aria-label="測試資料"></span>`
        : hasHistorical
          ? `<span class="year-data-dot" title="此年份已載入歷史疆界資料" aria-label="已建置歷史疆界"></span>`
          : "";
      return `
        <button
          type="button"
          class="year-btn${isInPeriod ? " is-in-period" : ""}${isActive ? " is-active" : ""}${tagClass}"
          data-year="${escapeHtml(entry.year)}"
          aria-pressed="${String(isActive)}"
        >
          <span>${escapeHtml(entry.year)}</span>
          ${indicatorDot}
        </button>
      `;
    })
    .join("");
}

function updateReadout(state, elements) {
  const periods = state.timeline?.periods || [];
  const period = periods.find((p) => p.id === state.activePeriodId) || null;

  if (elements.readoutPeriodTitle) {
    elements.readoutPeriodTitle.textContent = period
      ? `${period.startYear}–${period.endYear}｜${period.titleZh}（${period.titleEn}）`
      : "尚未選定歷史階段";
  }

  if (elements.readoutPeriodSummary) {
    elements.readoutPeriodSummary.textContent = period?.summary || "";
  }

  if (elements.readoutYearBadge) {
    elements.readoutYearBadge.textContent = state.activeYear ? `${state.activeYear} 年` : "—";
  }
}

async function selectYear(year, state, elements) {
  const yearEntries = state.mapIndex?.years || [];
  const entry = yearEntries.find((item) => item.year === Number(year));
  if (!entry) {
    setBanner(elements.statusBanner, "error", `找不到 ${year} 年的索引設定。`);
    return;
  }

  state.activeYear = entry.year;
  state.activePeriodId = entry.periodId;

  // 立即更新控制項與文字
  renderPeriodControls(state, elements);
  renderYearControls(state, elements);
  updateReadout(state, elements);

  // 先移除前一年份圖層，避免任何重複疊加
  clearGeoJsonLayer(state);

  const token = ++state.requestToken;

  // 若此年份尚未建立疆界資料，明確提示且絕不以現代國界代替
  if (!entry.boundaryFile) {
    setBanner(
      elements.statusBanner,
      "empty",
      `${entry.year} 年尚無歷史疆界 GeoJSON 資料。目前僅顯示無國界物理地形底圖，未以現代疆界代替。`
    );
    setOverlayBanner(
      elements.mapOverlayBanner,
      "empty",
      `${entry.year} 年：尚無歷史疆界資料`,
      "真實歷史疆界資料尚未建置，底圖僅供地理參考。"
    );
    renderEmptyEntityPanel(
      elements,
      entry.year,
      `${entry.year} 年尚無可點擊之歷史疆界圖層。目前僅 1939 年（1939-09-01）已匯入 CShapes 2.0 歷史疆界資料。`
    );
    return;
  }

  // 若有指定 GeoJSON，執行載入並檢查 Leaflet 可用性
  setBanner(elements.statusBanner, "loading", `正在載入 ${entry.year} 年圖層資料⋯`);
  setOverlayBanner(elements.mapOverlayBanner, "", "", "");

  const geoResult = await loadBoundaryGeoJson(entry.boundaryFile);
  if (token !== state.requestToken) {
    return; // 已有較新的年份切換請求，放棄過期回應
  }

  if (!geoResult.ok) {
    setBanner(
      elements.statusBanner,
      "error",
      `${entry.year} 年圖層載入失敗：${geoResult.message}（${entry.boundaryFile}）`
    );
    setOverlayBanner(
      elements.mapOverlayBanner,
      "error",
      `${entry.year} 年圖層載入失敗`,
      geoResult.message
    );
    renderEmptyEntityPanel(elements, entry.year, `無法載入 ${entry.year} 年圖層資料：${geoResult.message}`);
    return;
  }

  const isTestData = Boolean(entry.isTestData || geoResult.data.metadata?.isTestData);
  const featureCount = geoResult.data.features.length;

  if (featureCount === 0) {
    setBanner(
      elements.statusBanner,
      "empty",
      `${entry.year} 年 GeoJSON 檔案已載入，但目前不含任何政治實體圖徵（0 筆）。`
    );
    setOverlayBanner(
      elements.mapOverlayBanner,
      "empty",
      `${entry.year} 年：圖層為空白`,
      "此年份之 GeoJSON 檔案尚未加入疆界圖徵。"
    );
    renderEmptyEntityPanel(elements, entry.year, `${entry.year} 年目前沒有可檢視的政治實體圖徵。`);
    return;
  }

  if (!state.map || typeof window.L === "undefined") {
    setBanner(
      elements.statusBanner,
      "error",
      "Leaflet 函式庫未載入，無法在地圖上繪製 GeoJSON 圖層。"
    );
    renderEmptyEntityPanel(elements, entry.year, "地圖引擎尚未載入完成，無法互動選取政治實體。");
    return;
  }

  // 建立單一 GeoJSON 圖層並加入地圖（同時支援多邊形與代表點位）
  const layer = window.L.geoJSON(geoResult.data, {
    pointToLayer: (feature, latlng) => window.L.circleMarker(latlng, getFeatureStyle(state, feature, false)),
    style: (feature) => getFeatureStyle(state, feature, false),
    onEachFeature: (feature, featureLayer) => {
      featureLayer.bindPopup(() => buildPopupContent(state, feature));

      featureLayer.on("click", () => {
        if (state.selectedLayer && state.selectedLayer !== featureLayer) {
          state.selectedLayer.setStyle(
            getFeatureStyle(state, state.selectedLayer.feature, false)
          );
        }
        state.selectedLayer = featureLayer;
        featureLayer.setStyle(getFeatureStyle(state, feature, true));
        if (typeof featureLayer.bringToFront === "function") {
          featureLayer.bringToFront();
        }
        renderEntityInfo(state, elements, feature);
      });

      featureLayer.on("mouseover", () => {
        if (state.selectedLayer !== featureLayer) {
          featureLayer.setStyle(getFeatureStyle(state, feature, true));
        }
      });

      featureLayer.on("mouseout", () => {
        if (state.selectedLayer !== featureLayer) {
          featureLayer.setStyle(getFeatureStyle(state, feature, false));
        }
      });
    }
  });

  state.geoJsonLayer = layer;
  layer.addTo(state.map);

  if (isTestData) {
    setBanner(
      elements.statusBanner,
      "test",
      `目前載入 ${entry.year} 年「架構測試 GeoJSON」（共 ${featureCount} 個示範方塊，位於大西洋公海），非真實歷史疆界！`
    );
    setOverlayBanner(
      elements.mapOverlayBanner,
      "test",
      "目前為架構測試資料（非真實歷史疆界）",
      "示範幾何方塊位於大西洋公海，可點擊檢視欄位與著色效果。"
    );
    // 測試圖層載入時平滑縮放至可見範圍，方便驗證互動
    try {
      const bounds = layer.getBounds();
      if (bounds.isValid()) {
        state.map.fitBounds(bounds.pad(1.6), { maxZoom: 4, animate: true });
      }
    } catch {
      // 忽略 fitBounds 例外，維持目前視角
    }
    renderEmptyEntityPanel(
      elements,
      entry.year,
      `已載入 ${entry.year} 年架構測試圖層（${featureCount} 筆），請點擊地圖上的示範方塊檢視欄位。`
    );
  } else {
    const refDate = entry.referenceDate || geoResult.data.metadata?.referenceDate || "";
    const sourceLabel = geoResult.data.metadata?.source || "CShapes 2.0";
    const isPointLayer = (entry.geometryType || geoResult.data.metadata?.geometryType) === "point";
    if (isPointLayer) {
      setBanner(
        elements.statusBanner,
        "info",
        `已載入 ${entry.year} 年核心國家代表點位（基準日期：${refDate || entry.year}，共 ${featureCount} 國）。點位僅供地理參考，不代表實際領土或軍事控制範圍。`
      );
      setOverlayBanner(elements.mapOverlayBanner, "", "", "");
      renderEmptyEntityPanel(
        elements,
        entry.year,
        `已載入 ${entry.year} 年核心國家代表點位（${refDate || entry.year}，共 ${featureCount} 國），請點擊地圖上任一點位檢視歷史狀態。`
      );
    } else {
      setBanner(
        elements.statusBanner,
        "info",
        `已載入 ${entry.year} 年歷史疆界（基準日期：${refDate || entry.year}，共 ${featureCount} 個政治實體；來源：${sourceLabel}，CC BY-NC-SA 4.0）。`
      );
      setOverlayBanner(elements.mapOverlayBanner, "", "", "");
      renderEmptyEntityPanel(
        elements,
        entry.year,
        `已載入 ${entry.year} 年歷史疆界（${refDate || entry.year}，共 ${featureCount} 筆），請點擊地圖上任一國家或領地檢視資訊。`
      );
    }
  }
}

function selectPeriod(periodId, state, elements) {
  const periodYears = state.mapIndex?.periodYears?.[periodId];
  if (Array.isArray(periodYears) && periodYears.length > 0) {
    selectYear(periodYears[0], state, elements);
    return;
  }

  const period = state.timeline?.periods?.find((p) => p.id === periodId);
  if (period) {
    selectYear(period.startYear, state, elements);
  }
}

function initLeafletInstance(state, elements) {
  if (!elements.mapCanvas) {
    return false;
  }

  if (typeof window.L === "undefined") {
    elements.mapCanvas.innerHTML = `
      <div class="map-fallback-error" role="alert">
        <h3>無法載入 Leaflet 地圖引擎</h3>
        <p>請檢查網路連線或確認 CDN（unpkg.com）是否可正常存取。其他網站頁面與歷史階段資訊仍可正常使用。</p>
      </div>
    `;
    setBanner(
      elements.statusBanner,
      "error",
      "Leaflet 載入失敗，地圖互動已停用；但仍可切換檢視歷史階段與圖例。"
    );
    return false;
  }

  try {
    const map = window.L.map(elements.mapCanvas, {
      center: [24, 15],
      zoom: 2,
      minZoom: 2,
      maxZoom: 8,
      worldCopyJump: true,
      maxBounds: [
        [-85, -200],
        [85, 200]
      ],
      maxBoundsViscosity: 0.6,
      zoomControl: true,
      attributionControl: true
    });

    const tileLayer = window.L.tileLayer(BASEMAP_CONFIG.url, BASEMAP_CONFIG.options);
    tileLayer.on("tileerror", () => {
      if (!state.tileErrorShown && elements.tileNotice) {
        state.tileErrorShown = true;
        elements.tileNotice.hidden = false;
        elements.tileNotice.textContent =
          "部分物理地形底圖圖磚目前無法載入（可能處於離線或網路受限環境），GeoJSON 圖層與控制面板仍可運作。";
      }
    });
    tileLayer.addTo(map);

    state.map = map;
    state.tileLayer = tileLayer;
    return true;
  } catch (err) {
    setBanner(
      elements.statusBanner,
      "error",
      `初始化 Leaflet 地圖時發生錯誤：${err instanceof Error ? err.message : String(err)}`
    );
    return false;
  }
}

function bindControlEvents(state, elements) {
  if (elements.periodControls) {
    elements.periodControls.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-period-id]");
      if (!btn) return;
      selectPeriod(btn.dataset.periodId, state, elements);
    });
  }

  if (elements.yearControls) {
    elements.yearControls.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-year]");
      if (!btn) return;
      selectYear(Number(btn.dataset.year), state, elements);
    });
  }
}

async function bootstrapMap(state, elements) {
  if (state.initialized || state.initializing) {
    if (state.map) {
      window.requestAnimationFrame(() => state.map.invalidateSize());
    }
    return;
  }

  state.initializing = true;
  bindControlEvents(state, elements);

  // 平行載入所有地圖基礎設定資料（單一檔案失敗不影響其他顯示）
  const [timelineRes, indexRes, statusRes, entitiesRes] = await Promise.all([
    loadTimeline(),
    loadMapIndex(),
    loadPoliticalStatuses(),
    loadMapEntities()
  ]);

  if (timelineRes.ok) {
    state.timeline = timelineRes.data;
  } else {
    setBanner(elements.statusBanner, "error", `無法載入 timeline.json：${timelineRes.message}`);
  }

  if (indexRes.ok) {
    state.mapIndex = indexRes.data;
  } else {
    setBanner(elements.statusBanner, "error", `無法載入 map-index.json：${indexRes.message}`);
  }

  if (statusRes.ok) {
    const built = buildStatusMaps(statusRes.data);
    state.statusMap = built.statusMap;
    state.statusList = built.statusList;
    state.entityTypeMap = built.entityTypeMap;
  }
  renderLegend(state, elements);

  if (entitiesRes.ok && entitiesRes.data?.entities) {
    state.entities = entitiesRes.data.entities;
  }

  // 初始化 Leaflet 地圖實例
  initLeafletInstance(state, elements);

  // 先渲染控制項並選取預設年份
  const defaultYear = state.mapIndex?.defaultYear ?? state.mapIndex?.years?.[0]?.year ?? null;
  if (defaultYear !== null) {
    await selectYear(defaultYear, state, elements);
  } else {
    renderPeriodControls(state, elements);
    renderYearControls(state, elements);
    updateReadout(state, elements);
  }

  state.initialized = true;
  state.initializing = false;

  if (state.map) {
    window.setTimeout(() => state.map.invalidateSize(), 60);
  }
}

/**
 * 初始化地圖模組。
 * 使用 MutationObserver 監聽 #view-map 的顯示狀態，
 * 確保僅於頁面可見時建立 Leaflet 容器，避免 hidden 狀態下尺寸異常。
 */
export function initMap() {
  const elements = getElements();
  if (!elements.viewMap || !elements.mapCanvas) {
    return;
  }

  const state = createState();

  const handleVisibility = () => {
    if (!elements.viewMap.hidden) {
      bootstrapMap(state, elements);
    }
  };

  // 若初始進入網址即為 #map，立即啟動
  handleVisibility();

  // 監聽後續切換至歷史地圖頁面（不需改動 navigation.js）
  const observer = new MutationObserver(handleVisibility);
  observer.observe(elements.viewMap, {
    attributes: true,
    attributeFilter: ["hidden"]
  });

  window.addEventListener("resize", () => {
    if (state.map && !elements.viewMap.hidden) {
      state.map.invalidateSize();
    }
  });
}
