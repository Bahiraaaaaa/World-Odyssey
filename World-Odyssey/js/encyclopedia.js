/**
 * 統一百科閱讀模板模組（encyclopedia.js）
 * 讓歷史事件（event）、國家檔案（country）、人物檔案（person）共用同一套閱讀模板。
 */

import { loadEncyclopediaIndex, loadEncyclopediaEntry } from "./data-loader.js";

const ROUTE_TO_TYPE = {
  events: "event",
  countries: "country",
  people: "person"
};

const TYPE_TO_ROUTE = {
  event: "events",
  country: "countries",
  person: "people"
};

const TYPE_LABELS = {
  event: "歷史事件",
  country: "國家檔案",
  person: "人物檔案"
};

let isInitialized = false;

function createEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined && text !== null) el.textContent = String(text);
  return el;
}

function isSafeHttpUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function buildRelatedGroup(titleZh, items, entryType, onSelectEntry) {
  const group = createEl("div", "encyclopedia-related-group");
  group.appendChild(createEl("h4", "encyclopedia-related-subtitle", titleZh));

  if (!Array.isArray(items) || items.length === 0) {
    group.appendChild(createEl("p", "encyclopedia-empty-note", "尚無關聯條目。"));
    return group;
  }

  const list = createEl("ul", "encyclopedia-tag-list");
  items.forEach((item) => {
    const li = createEl("li");
    const btn = createEl("button", "encyclopedia-related-btn", item?.nameZh || item?.id || "未命名條目");
    btn.type = "button";
    if (item?.id) {
      btn.addEventListener("click", () => {
        if (typeof onSelectEntry === "function") {
          onSelectEntry(entryType, item.id);
        }
      });
    }
    li.appendChild(btn);
    list.appendChild(li);
  });

  group.appendChild(list);
  return group;
}

/**
 * 共用百科條目渲染函式（事件、國家、人物共用）。
 */
export function renderEncyclopediaEntry(container, entry, options = {}) {
  if (!container || !entry) return;

  const { onSelectEntry } = options;
  const article = createEl("article", "encyclopedia-entry");

  // 1. 標題區
  const header = createEl("header", "encyclopedia-entry-header");
  const badge = createEl("span", "encyclopedia-type-badge", TYPE_LABELS[entry.type] || "百科條目");
  header.appendChild(badge);
  header.appendChild(createEl("h2", "encyclopedia-entry-title", entry.nameZh || "未命名條目"));
  if (entry.nameEn) {
    header.appendChild(createEl("p", "encyclopedia-entry-en", entry.nameEn));
  }
  if (entry.subtitle) {
    header.appendChild(createEl("p", "encyclopedia-entry-subtitle", entry.subtitle));
  }
  article.appendChild(header);

  // 2. 基本資訊區
  const basic = entry.basicInfo || {};
  const basicSection = createEl("section", "encyclopedia-section");
  basicSection.appendChild(createEl("h3", "encyclopedia-section-title", "基本資訊"));
  const dl = createEl("dl", "encyclopedia-basic-list");

  if (basic.date) {
    const row = createEl("div", "encyclopedia-basic-row");
    row.appendChild(createEl("dt", null, "日期／時期"));
    row.appendChild(createEl("dd", null, basic.date));
    dl.appendChild(row);
  }
  if (basic.periodLabel) {
    const row = createEl("div", "encyclopedia-basic-row");
    row.appendChild(createEl("dt", null, "所屬歷史階段"));
    row.appendChild(createEl("dd", null, basic.periodLabel));
    dl.appendChild(row);
  }
  if (Array.isArray(basic.fields)) {
    basic.fields.forEach((f) => {
      if (!f || !f.label) return;
      const row = createEl("div", "encyclopedia-basic-row");
      row.appendChild(createEl("dt", null, f.label));
      row.appendChild(createEl("dd", null, f.value ?? "—"));
      dl.appendChild(row);
    });
  }
  basicSection.appendChild(dl);
  article.appendChild(basicSection);

  // 3. 主要內容區
  if (Array.isArray(entry.sections) && entry.sections.length > 0) {
    entry.sections.forEach((sec) => {
      const secEl = createEl("section", "encyclopedia-section");
      secEl.appendChild(createEl("h3", "encyclopedia-section-title", sec.title || "章節"));
      if (Array.isArray(sec.paragraphs)) {
        sec.paragraphs.forEach((pText) => {
          secEl.appendChild(createEl("p", "encyclopedia-paragraph", pText));
        });
      }
      article.appendChild(secEl);
    });
  }

  // 4. 相關資料區
  const related = entry.related || {};
  const relatedSection = createEl("section", "encyclopedia-section");
  relatedSection.appendChild(createEl("h3", "encyclopedia-section-title", "相關資料"));
  const relatedGrid = createEl("div", "encyclopedia-related-grid");
  relatedGrid.appendChild(buildRelatedGroup("相關事件", related.events, "event", onSelectEntry));
  relatedGrid.appendChild(buildRelatedGroup("相關國家", related.countries, "country", onSelectEntry));
  relatedGrid.appendChild(buildRelatedGroup("相關人物", related.people, "person", onSelectEntry));
  relatedSection.appendChild(relatedGrid);
  article.appendChild(relatedSection);

  // 5. 參考資料區
  const sourcesSection = createEl("section", "encyclopedia-section");
  sourcesSection.appendChild(createEl("h3", "encyclopedia-section-title", "參考資料"));
  if (Array.isArray(entry.sources) && entry.sources.length > 0) {
    const ul = createEl("ul", "encyclopedia-sources-list");
    entry.sources.forEach((src) => {
      const li = createEl("li", "encyclopedia-source-item");
      const parts = [src.title || "未命名來源"];
      if (src.authorOrOrg) parts.push(src.authorOrOrg);
      if (src.year) parts.push(`(${src.year})`);
      li.appendChild(createEl("span", null, parts.join(" · ")));

      if (isSafeHttpUrl(src.url)) {
        const link = createEl("a", "encyclopedia-source-link", "檢視原始來源");
        link.href = src.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        li.appendChild(document.createTextNode(" "));
        li.appendChild(link);
      }
      ul.appendChild(li);
    });
    sourcesSection.appendChild(ul);
  } else {
    sourcesSection.appendChild(createEl("p", "encyclopedia-empty-note", "尚無登錄參考資料。"));
  }
  article.appendChild(sourcesSection);

  container.replaceChildren(article);
}

function getContainersForType(type) {
  const route = TYPE_TO_ROUTE[type];
  if (!route) return null;
  return {
    listEl: document.getElementById(`encyclopedia-list-${route}`),
    detailEl: document.getElementById(`encyclopedia-detail-${route}`)
  };
}

async function openEntry(type, id) {
  const containers = getContainersForType(type);
  if (!containers || !containers.detailEl) return;

  const { detailEl } = containers;
  detailEl.replaceChildren(createEl("p", "encyclopedia-loading", "正在載入條目資料⋯"));

  const res = await loadEncyclopediaEntry(type, id);
  if (!res.ok) {
    const msg =
      res.errorType === "HTTP_ERROR" && res.status === 404
        ? `此條目尚未建立（${id}）。`
        : `無法載入條目資料：${res.message}`;
    detailEl.replaceChildren(createEl("p", "encyclopedia-notice", msg));
    return;
  }

  renderEncyclopediaEntry(detailEl, res.data, {
    onSelectEntry: (targetType, targetId) => {
      const targetRoute = TYPE_TO_ROUTE[targetType];
      if (targetRoute) {
        window.location.hash = `#${targetRoute}/${targetId}`;
      }
    }
  });
}

async function loadTypeView(type, requestedEntryId = null) {
  const containers = getContainersForType(type);
  if (!containers || !containers.listEl || !containers.detailEl) return;

  const { listEl, detailEl } = containers;
  const indexRes = await loadEncyclopediaIndex(type);

  if (!indexRes.ok) {
    listEl.replaceChildren(
      createEl("p", "encyclopedia-error", `無法載入目錄索引：${indexRes.message}`)
    );
    return;
  }

  const entries = indexRes.data?.entries || [];
  if (entries.length === 0) {
    listEl.replaceChildren(createEl("p", "encyclopedia-empty-note", "目前尚無收錄條目。"));
    detailEl.replaceChildren(createEl("p", "encyclopedia-empty-note", "請選擇條目以檢視內容。"));
    return;
  }

  const fragment = document.createDocumentFragment();
  entries.forEach((item) => {
    const btn = createEl("button", "encyclopedia-index-btn");
    btn.type = "button";
    btn.dataset.entryId = item.id;
    btn.appendChild(createEl("strong", null, item.nameZh));
    if (item.nameEn) {
      btn.appendChild(createEl("small", null, item.nameEn));
    }
    btn.addEventListener("click", () => {
      const route = TYPE_TO_ROUTE[type];
      window.location.hash = `#${route}/${item.id}`;
    });
    fragment.appendChild(btn);
  });
  listEl.replaceChildren(fragment);

  const targetId = requestedEntryId || entries[0].id;
  await openEntry(type, targetId);
}

/**
 * 初始化統一百科閱讀模組。
 */
export function initEncyclopedia() {
  if (isInitialized) return;
  isInitialized = true;

  const handleRoute = (routeKey, entryId) => {
    const type = ROUTE_TO_TYPE[routeKey];
    if (type) {
      loadTypeView(type, entryId);
    }
  };

  window.addEventListener("wo:routechange", (event) => {
    const { routeKey, entryId } = event.detail || {};
    handleRoute(routeKey, entryId);
  });

  // 若初始載入即位於 events / countries / people
  const rawHash = (window.location.hash || "").replace(/^#/, "").trim().toLowerCase();
  const [routeKey, entryId] = rawHash.split("/");
  if (ROUTE_TO_TYPE[routeKey]) {
    handleRoute(routeKey, entryId || null);
  }
}
