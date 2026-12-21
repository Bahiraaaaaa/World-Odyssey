/**
 * 應用程式主入口（app.js）
 * 統一匯入並初始化各功能模組，保持模組化架構。
 */

import { initDataLoader } from "./data-loader.js";
import { initNavigation } from "./navigation.js";
import { initSearch } from "./search.js";
import { initMap } from "./map.js";
import { initTimeline } from "./timeline.js";
import { initEncyclopedia } from "./encyclopedia.js";

function initApp() {
  initDataLoader();
  initNavigation();
  initSearch();
  initMap();
  initTimeline();
  initEncyclopedia();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}
