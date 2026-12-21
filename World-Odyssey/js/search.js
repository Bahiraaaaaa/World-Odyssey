/**
 * 全站搜尋模組（search.js）
 * 透過 data-loader.js 載入事件、國家、人物三類索引（共 42 筆），
 * 支援中英文即時比對並跳轉至對應百科頁面。
 */

import { loadEncyclopediaIndex } from "./data-loader.js";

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
let cachedItems = null;
let loadError = null;
let loadingPromise = null;

function createEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined && text !== null) el.textContent = String(text);
  return el;
}

async function ensureIndexesLoaded() {
  if (cachedItems) return { ok: true, items: cachedItems };
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    const [eventsRes, countriesRes, peopleRes] = await Promise.all([
      loadEncyclopediaIndex("event"),
      loadEncyclopediaIndex("country"),
      loadEncyclopediaIndex("person")
    ]);

    if (!eventsRes.ok || !countriesRes.ok || !peopleRes.ok) {
      loadError = "無法載入完整搜尋索引，請稍後再試。";
      loadingPromise = null;
      return { ok: false, message: loadError };
    }

    const combined = [
      ...(eventsRes.data?.entries || []),
      ...(countriesRes.data?.entries || []),
      ...(peopleRes.data?.entries || [])
    ];
    cachedItems = combined;
    loadError = null;
    return { ok: true, items: cachedItems };
  })();

  return loadingPromise;
}

function hideResults(resultsEl, inputEl) {
  resultsEl.hidden = true;
  resultsEl.replaceChildren();
  inputEl.setAttribute("aria-expanded", "false");
}

function renderResults(resultsEl, inputEl, matches, onSelect) {
  resultsEl.replaceChildren();

  if (matches.length === 0) {
    resultsEl.appendChild(
      createEl("p", "site-search-empty", "找不到符合的歷史事件、國家或人物")
    );
    resultsEl.hidden = false;
    inputEl.setAttribute("aria-expanded", "true");
    return;
  }

  const list = createEl("ul", "site-search-list");
  matches.forEach((item) => {
    const route = TYPE_TO_ROUTE[item.type];
    if (!route || !item.id) return;

    const li = createEl("li", "site-search-item");
    const btn = createEl("button", "site-search-btn");
    btn.type = "button";

    const titleRow = createEl("span", "site-search-item-title");
    titleRow.appendChild(createEl("strong", null, item.nameZh || item.id));
    titleRow.appendChild(
      createEl("span", "site-search-type-badge", TYPE_LABELS[item.type] || item.type)
    );
    btn.appendChild(titleRow);

    if (item.nameEn) {
      btn.appendChild(createEl("small", "site-search-item-en", item.nameEn));
    }

    btn.addEventListener("click", () => {
      onSelect(route, item.id);
    });

    li.appendChild(btn);
    list.appendChild(li);
  });

  resultsEl.appendChild(list);
  resultsEl.hidden = false;
  inputEl.setAttribute("aria-expanded", "true");
}

/**
 * 初始化全站搜尋模組。
 */
export function initSearch() {
  if (isInitialized) return;

  const container = document.getElementById("site-search");
  const inputEl = document.getElementById("site-search-input");
  const resultsEl = document.getElementById("site-search-results");
  if (!container || !inputEl || !resultsEl) return;

  isInitialized = true;

  const handleSelect = (route, id) => {
    window.location.hash = `#${route}/${id}`;
    hideResults(resultsEl, inputEl);
  };

  inputEl.addEventListener("input", async () => {
    const query = inputEl.value.trim();
    if (!query) {
      hideResults(resultsEl, inputEl);
      return;
    }

    const res = await ensureIndexesLoaded();
    if (!res.ok) {
      resultsEl.replaceChildren(createEl("p", "site-search-error", res.message));
      resultsEl.hidden = false;
      inputEl.setAttribute("aria-expanded", "true");
      return;
    }

    const lowerQuery = query.toLowerCase();
    const matches = res.items.filter((item) => {
      const zh = (item.nameZh || "").toLowerCase();
      const en = (item.nameEn || "").toLowerCase();
      return zh.includes(lowerQuery) || en.includes(lowerQuery);
    });

    renderResults(resultsEl, inputEl, matches, handleSelect);
  });

  inputEl.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      hideResults(resultsEl, inputEl);
      inputEl.blur();
    }
  });

  document.addEventListener("click", (event) => {
    if (!container.contains(event.target)) {
      hideResults(resultsEl, inputEl);
    }
  });
}
