/**
 * 導覽模組（navigation.js）
 * 負責共用導覽列、雜湊路由切換（GitHub Pages 相容）、目前位置標示與手機選單控制。
 */

const SITE_TITLE = "World Odyssey｜第二次世界大戰：世界秩序的崩解與重塑";

export const ROUTES = {
  home: {
    viewId: "view-home",
    labelZh: "首頁",
    labelEn: "Home",
    title: SITE_TITLE
  },
  overview: {
    viewId: "view-overview",
    labelZh: "歷史總覽",
    labelEn: "Historical Overview",
    title: "歷史總覽｜World Odyssey"
  },
  map: {
    viewId: "view-map",
    labelZh: "歷史地圖",
    labelEn: "Historical Map",
    title: "歷史地圖｜World Odyssey"
  },
  events: {
    viewId: "view-events",
    labelZh: "歷史事件",
    labelEn: "Historical Events",
    title: "歷史事件｜World Odyssey"
  },
  countries: {
    viewId: "view-countries",
    labelZh: "國家檔案",
    labelEn: "Country Archives",
    title: "國家檔案｜World Odyssey"
  },
  people: {
    viewId: "view-people",
    labelZh: "人物檔案",
    labelEn: "Historical Figures",
    title: "人物檔案｜World Odyssey"
  }
};

const DEFAULT_ROUTE = "home";

function parseRouteFromHash(hash) {
  const cleaned = (hash || "").replace(/^#/, "").trim().toLowerCase();
  if (!cleaned) {
    return { routeKey: DEFAULT_ROUTE, entryId: null };
  }
  const [rawRoute, rawEntryId] = cleaned.split("/");
  if (!Object.prototype.hasOwnProperty.call(ROUTES, rawRoute)) {
    return null;
  }
  return {
    routeKey: rawRoute,
    entryId: rawEntryId || null
  };
}

function setMenuOpen(isOpen, elements) {
  const { navToggle, primaryNav, navBackdrop } = elements;
  if (!navToggle || !primaryNav) return;

  navToggle.setAttribute("aria-expanded", String(isOpen));
  primaryNav.classList.toggle("is-open", isOpen);
  if (navBackdrop) {
    navBackdrop.hidden = !isOpen;
  }
}

function renderRoute(routeKey, elements, options = { focusMain: false }) {
  const route = ROUTES[routeKey] || ROUTES[DEFAULT_ROUTE];
  const { views, navLinks, locationBar, breadcrumbCurrent, mainContent } = elements;

  views.forEach((section) => {
    const isMatch = section.id === route.viewId;
    section.hidden = !isMatch;
    section.classList.toggle("is-active", isMatch);
  });

  navLinks.forEach((link) => {
    const isCurrent = link.dataset.route === routeKey;
    link.classList.toggle("is-active", isCurrent);
    if (isCurrent) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });

  if (locationBar && breadcrumbCurrent) {
    const isHome = routeKey === DEFAULT_ROUTE;
    locationBar.hidden = isHome;
    breadcrumbCurrent.textContent = isHome
      ? ""
      : `${route.labelZh} ${route.labelEn}`;
  }

  document.title = route.title;
  document.body.dataset.currentRoute = routeKey;

  if (options.focusMain && mainContent) {
    window.scrollTo({ top: 0, behavior: "auto" });
    mainContent.focus({ preventScroll: true });
  }
}

/**
 * 初始化共用導覽系統。
 */
export function initNavigation() {
  const elements = {
    navToggle: document.getElementById("nav-toggle"),
    primaryNav: document.getElementById("primary-nav"),
    navBackdrop: document.getElementById("nav-backdrop"),
    navLinks: Array.from(document.querySelectorAll(".nav-link")),
    routeLinks: Array.from(document.querySelectorAll("[data-route]")),
    views: Array.from(document.querySelectorAll(".page-view")),
    locationBar: document.getElementById("location-bar"),
    breadcrumbCurrent: document.getElementById("breadcrumb-current"),
    mainContent: document.getElementById("main-content"),
    explorePortalsLink: document.getElementById("explore-portals-link")
  };

  if (!elements.views.length) {
    return;
  }

  // 手機版選單開關
  if (elements.navToggle) {
    elements.navToggle.addEventListener("click", () => {
      const expanded = elements.navToggle.getAttribute("aria-expanded") === "true";
      setMenuOpen(!expanded, elements);
    });
  }

  if (elements.navBackdrop) {
    elements.navBackdrop.addEventListener("click", () => {
      setMenuOpen(false, elements);
    });
  }

  // ESC 關閉手機選單
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      setMenuOpen(false, elements);
    }
  });

  // 切換視窗回桌面寬度時自動收合手機選單
  window.addEventListener("resize", () => {
    if (window.innerWidth > 900) {
      setMenuOpen(false, elements);
    }
  });

  // 導覽連結點擊後收合手機選單，若重複點擊目前頁面則回到頁頂
  elements.routeLinks.forEach((link) => {
    link.addEventListener("click", () => {
      setMenuOpen(false, elements);
      const targetRoute = link.dataset.route;
      if (targetRoute && document.body.dataset.currentRoute === targetRoute) {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  });

  // 首頁「展開五大檔案室」平滑捲動（不破壞目前雜湊路由）
  if (elements.explorePortalsLink) {
    elements.explorePortalsLink.addEventListener("click", (event) => {
      const portalsSection = document.getElementById("portals-section");
      if (portalsSection) {
        event.preventDefault();
        portalsSection.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  }

  // 監聽瀏覽器 hashchange（含上下頁切換）
  window.addEventListener("hashchange", () => {
    const rawHash = window.location.hash;
    // 跳轉至內容區塊的無障礙連結不改變目前頁面路由
    if (rawHash === "#main-content") {
      return;
    }
    // 若指向首頁內的錨點（如 #portals-section），維持首頁視圖顯示
    if (rawHash === "#portals-section") {
      renderRoute(DEFAULT_ROUTE, elements, { focusMain: false });
      return;
    }

    const parsed = parseRouteFromHash(rawHash);
    const nextRoute = parsed ? parsed.routeKey : DEFAULT_ROUTE;
    const entryId = parsed ? parsed.entryId : null;
    if (!parsed && rawHash) {
      history.replaceState(null, "", `#${DEFAULT_ROUTE}`);
    }
    renderRoute(nextRoute, elements, { focusMain: true });
    window.dispatchEvent(new CustomEvent("wo:routechange", { detail: { routeKey: nextRoute, entryId } }));
  });

  // 初始路由渲染
  const initialHash = window.location.hash;
  if (initialHash === "#portals-section" || initialHash === "#main-content") {
    renderRoute(DEFAULT_ROUTE, elements, { focusMain: false });
  } else {
    const parsedInitial = parseRouteFromHash(initialHash);
    const initialRoute = parsedInitial ? parsedInitial.routeKey : DEFAULT_ROUTE;
    const initialEntryId = parsedInitial ? parsedInitial.entryId : null;
    renderRoute(initialRoute, elements, { focusMain: false });
    window.dispatchEvent(new CustomEvent("wo:routechange", { detail: { routeKey: initialRoute, entryId: initialEntryId } }));
  }
}
