/**
 * 時間軸模組（timeline.js）
 * 透過 data-loader.js 載入 timeline.json，控制 1931–1949 七個歷史階段的互動時間軸與內容顯示。
 */

import { loadTimeline } from "./data-loader.js";

let isInitialized = false;

function createEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined && text !== null) el.textContent = String(text);
  return el;
}

function renderMessage(container, className, message) {
  container.replaceChildren(createEl("p", className, message));
}

function buildTagSection(titleZh, items, entityType) {
  const section = createEl("section", "timeline-section");
  section.appendChild(createEl("h3", "timeline-section-title", titleZh));

  if (!Array.isArray(items) || items.length === 0) {
    section.appendChild(createEl("p", "timeline-empty-note", "本階段暫無登錄資料。"));
    return section;
  }

  const list = createEl("ul", "timeline-tag-list");
  items.forEach((item) => {
    const li = createEl("li", "timeline-tag-item");
    const span = createEl("span", "timeline-tag", item?.nameZh || item?.id || "未命名項目");
    if (item?.id) {
      span.dataset.entityType = entityType;
      span.dataset.entityId = item.id;
    }
    li.appendChild(span);
    list.appendChild(li);
  });

  section.appendChild(list);
  return section;
}

function renderPeriodDetail(container, period) {
  const wrapper = createEl("article", "timeline-detail");
  wrapper.setAttribute("aria-labelledby", `period-heading-${period.id}`);

  const header = createEl("header", "timeline-detail-header");
  header.appendChild(
    createEl("span", "timeline-detail-years", `${period.startYear}–${period.endYear}`)
  );

  const title = createEl("h2", "timeline-detail-title", period.titleZh || "未命名階段");
  title.id = `period-heading-${period.id}`;
  header.appendChild(title);

  if (period.titleEn) {
    header.appendChild(createEl("p", "timeline-detail-subtitle", period.titleEn));
  }
  wrapper.appendChild(header);

  // 1. 歷史概述
  const summarySection = createEl("section", "timeline-section");
  summarySection.appendChild(createEl("h3", "timeline-section-title", "歷史概述"));
  summarySection.appendChild(
    createEl("p", "timeline-summary-text", period.summary || "尚無本階段歷史概述。")
  );
  wrapper.appendChild(summarySection);

  // 2. 重要歷史發展
  const devSection = createEl("section", "timeline-section");
  devSection.appendChild(createEl("h3", "timeline-section-title", "重要歷史發展"));
  if (Array.isArray(period.developments) && period.developments.length > 0) {
    const ul = createEl("ul", "timeline-dev-list");
    period.developments.forEach((text) => {
      ul.appendChild(createEl("li", "timeline-dev-item", text));
    });
    devSection.appendChild(ul);
  } else {
    devSection.appendChild(createEl("p", "timeline-empty-note", "尚無重要歷史發展紀錄。"));
  }
  wrapper.appendChild(devSection);

  // 3–5. 代表性事件、相關國家、相關人物
  const metaGrid = createEl("div", "timeline-meta-grid");
  metaGrid.appendChild(buildTagSection("代表性事件", period.events, "event"));
  metaGrid.appendChild(buildTagSection("相關國家", period.countries, "country"));
  metaGrid.appendChild(buildTagSection("相關人物", period.people, "person"));
  wrapper.appendChild(metaGrid);

  container.replaceChildren(wrapper);
  container.setAttribute("aria-labelledby", `tab-${period.id}`);
}

function renderTabs(tabsEl, periods, activeId, onSelect) {
  const fragment = document.createDocumentFragment();

  periods.forEach((period, index) => {
    const isActive = period.id === activeId;
    const btn = createEl("button", `timeline-tab${isActive ? " is-active" : ""}`);
    btn.type = "button";
    btn.id = `tab-${period.id}`;
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", String(isActive));
    btn.dataset.periodId = period.id;

    btn.appendChild(createEl("span", "timeline-tab-index", `0${index + 1}`));
    btn.appendChild(
      createEl("span", "timeline-tab-years", `${period.startYear}–${period.endYear}`)
    );
    btn.appendChild(createEl("span", "timeline-tab-title", period.titleZh));

    fragment.appendChild(btn);
  });

  tabsEl.replaceChildren(fragment);

  tabsEl.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-period-id]");
    if (!btn) return;
    onSelect(btn.dataset.periodId);
  });
}

/**
 * 初始化歷史總覽七階段互動時間軸。
 */
export async function initTimeline() {
  if (isInitialized) return;

  const tabsEl = document.getElementById("timeline-tabs");
  const contentEl = document.getElementById("timeline-content");
  if (!tabsEl || !contentEl) return;

  isInitialized = true;

  const result = await loadTimeline();
  if (!result.ok) {
    renderMessage(contentEl, "timeline-error", `無法載入時間軸資料：${result.message}`);
    return;
  }

  const periods = result.data?.periods;
  if (!Array.isArray(periods) || periods.length === 0) {
    renderMessage(contentEl, "timeline-error", "timeline.json 資料格式不正確或缺少歷史階段。");
    return;
  }

  let activeId = periods[0].id;

  const selectPeriod = (periodId) => {
    const target = periods.find((p) => p.id === periodId);
    if (!target) return;
    activeId = target.id;

    const buttons = tabsEl.querySelectorAll("[data-period-id]");
    buttons.forEach((btn) => {
      const isMatch = btn.dataset.periodId === activeId;
      btn.classList.toggle("is-active", isMatch);
      btn.setAttribute("aria-selected", String(isMatch));
    });

    renderPeriodDetail(contentEl, target);
  };

  renderTabs(tabsEl, periods, activeId, selectPeriod);
  renderPeriodDetail(contentEl, periods[0]);
}
