/**
 * World Odyssey - 主應用程式控制模組 (App Module)
 * 整合封面互動、世界地圖、國家搜尋與復古資訊視窗狀態管理。
 */
(function (global) {
  'use strict';

  const WorldOdyssey = (global.WorldOdyssey = global.WorldOdyssey || {});

  const state = {
    activeCountry: null,
    activePortalKey: null,
    searchResults: [],
    searchActiveIndex: -1
  };

  // DOM Elements
  const el = {};

  function cacheDom() {
    el.heroOverlay = document.getElementById('hero-overlay');
    el.startExploreBtn = document.getElementById('start-explore-btn');
    el.brandHomeBtn = document.getElementById('brand-home-btn');

    el.searchInput = document.getElementById('country-search');
    el.searchClear = document.getElementById('search-clear');
    el.searchResults = document.getElementById('search-results');

    el.guideToggleBtn = document.getElementById('guide-toggle-btn');
    el.guideCloseBtn = document.getElementById('guide-close-btn');
    el.guideCard = document.getElementById('guide-card');

    el.countryPanel = document.getElementById('country-panel');
    el.panelClose = document.getElementById('panel-close');
    el.panelFeaturedBadge = document.getElementById('panel-featured-badge');
    el.panelCode = document.getElementById('panel-code');
    el.panelBasicView = document.getElementById('panel-basic-view');
    el.panelFlag = document.getElementById('panel-flag');
    el.panelFlagFallback = document.getElementById('panel-flag-fallback');
    el.panelNameZh = document.getElementById('panel-name-zh');
    el.panelNameEn = document.getElementById('panel-name-en');
    el.panelCapital = document.getElementById('panel-capital');
    el.panelContinent = document.getElementById('panel-continent');
    el.panelSummary = document.getElementById('panel-summary');
    el.panelPortals = document.getElementById('panel-portals');
    el.panelOtherNote = document.getElementById('panel-other-note');

    el.portalDetailView = document.getElementById('portal-detail-view');
    el.portalBackBtn = document.getElementById('portal-back-btn');
    el.portalDetailTitle = document.getElementById('portal-detail-title');
    el.portalDetailSubtitle = document.getElementById('portal-detail-subtitle');
    el.portalDetailOverview = document.getElementById('portal-detail-overview');
    el.portalDetailTopics = document.getElementById('portal-detail-topics');
  }

  /**
   * 顯示或隱藏首頁封面
   */
  function setHeroVisible(visible) {
    if (!el.heroOverlay) return;
    if (visible) {
      el.heroOverlay.classList.remove('is-hidden');
    } else {
      el.heroOverlay.classList.add('is-hidden');
    }
  }

  /**
   * 顯示或收合操作說明卡片
   */
  function setGuideVisible(visible) {
    if (!el.guideCard || !el.guideToggleBtn) return;
    el.guideCard.classList.toggle('hidden', !visible);
    el.guideToggleBtn.setAttribute('aria-expanded', String(visible));
  }

  /**
   * 開啟國家資訊視窗並填入資料
   */
  function openCountryPanel(country) {
    if (!country) return;
    state.activeCountry = country;
    state.activePortalKey = null;

    // 確保切換回基本檔案頁籤
    el.panelBasicView.classList.remove('hidden');
    el.portalDetailView.classList.add('hidden');

    el.panelCode.textContent = country.id || '---';
    el.panelNameZh.textContent = country.nameZh || country.nameEn;
    el.panelNameEn.textContent = country.nameEn || '';
    el.panelCapital.textContent =
      country.capitalZh && country.capitalEn && country.capitalEn !== 'N/A'
        ? `${country.capitalZh} (${country.capitalEn})`
        : country.capitalZh || country.capitalEn || '暫無資料';
    el.panelContinent.textContent =
      country.continentZh && country.continentEn
        ? `${country.continentZh} (${country.continentEn})`
        : country.continentZh || country.continentEn || '未分類';
    el.panelSummary.textContent = country.summary || '暫無國家介紹。';

    // 國旗載入與備援顯示
    const flagUrl = WorldOdyssey.Countries.getFlagUrl(country.iso2, 160);
    el.panelFlagFallback.classList.add('hidden');
    el.panelFlag.classList.remove('hidden');
    if (flagUrl) {
      el.panelFlag.onerror = function () {
        el.panelFlag.classList.add('hidden');
        el.panelFlagFallback.classList.remove('hidden');
      };
      el.panelFlag.src = flagUrl;
      el.panelFlag.alt = `${country.nameZh || country.nameEn}國旗`;
    } else {
      el.panelFlag.classList.add('hidden');
      el.panelFlagFallback.classList.remove('hidden');
    }

    // 重點探索國（法、英、德）三大入口
    const hasPortals = Boolean(country.featured && country.portals);
    el.panelFeaturedBadge.classList.toggle('hidden', !hasPortals);
    el.panelPortals.classList.toggle('hidden', !hasPortals);
    el.panelOtherNote.classList.toggle('hidden', hasPortals);

    el.countryPanel.classList.remove('hidden');
  }

  /**
   * 關閉國家資訊視窗並清除地圖選取
   */
  function closeCountryPanel() {
    if (WorldOdyssey.History) {
      WorldOdyssey.History.close(false);
    }
    el.countryPanel.classList.add('hidden');
    state.activeCountry = null;
    state.activePortalKey = null;
    WorldOdyssey.Map.clearSelection();
  }

  /**
   * 開啟重點國家的三個功能入口（國別歷史 / 當代政治制度 / 國際關係）
   */
  function openPortalDetail(portalKey) {
    const country = state.activeCountry;
    if (!country || !country.portals || !country.portals[portalKey]) return;

    // 若點擊「國別歷史」且已支援第二階段歷史系統，則開啟完整歷史探索介面
    if (portalKey === 'history' && WorldOdyssey.History && WorldOdyssey.History.isSupported(country.id)) {
      state.activePortalKey = portalKey;
      WorldOdyssey.History.open(country, {
        onBack: function () {
          el.portalDetailView.classList.add('hidden');
          el.panelBasicView.classList.remove('hidden');
          el.countryPanel.classList.remove('hidden');
        }
      });
      return;
    }

    state.activePortalKey = portalKey;
    const portalData = country.portals[portalKey];

    el.panelBasicView.classList.add('hidden');
    el.portalDetailView.classList.remove('hidden');

    document.querySelectorAll('.portal-tab').forEach((tab) => {
      tab.classList.toggle('is-active', tab.dataset.portalTab === portalKey);
    });

    el.portalDetailTitle.textContent = portalData.title;
    el.portalDetailSubtitle.textContent = `${country.nameZh}（${country.nameEn}） · ${portalData.subtitle}`;
    el.portalDetailOverview.textContent = portalData.overview;

    el.portalDetailTopics.innerHTML = '';
    (portalData.topics || []).forEach((topic) => {
      const li = document.createElement('li');
      li.textContent = topic;
      el.portalDetailTopics.appendChild(li);
    });
  }

  /**
   * 透過程式選取指定國家（用於搜尋結果點擊與快速按鈕）
   */
  function navigateToCountry(countryId) {
    setHeroVisible(false);
    if (WorldOdyssey.History) {
      WorldOdyssey.History.close(false);
    }
    const selected = WorldOdyssey.Map.selectCountry(countryId, { flyTo: true });
    const country = selected || WorldOdyssey.Countries.getCountryById(countryId);
    if (country) {
      openCountryPanel(country);
    }
  }

  /**
   * 渲染搜尋結果下拉清單
   */
  function renderSearchResults(results) {
    state.searchResults = results;
    state.searchActiveIndex = -1;
    el.searchResults.innerHTML = '';

    const query = el.searchInput.value.trim();
    if (!query) {
      el.searchResults.classList.add('hidden');
      el.searchInput.setAttribute('aria-expanded', 'false');
      return;
    }

    if (results.length === 0) {
      const emptyLi = document.createElement('li');
      emptyLi.className = 'search-empty';
      emptyLi.textContent = `找不到符合「${query}」的國家，請嘗試其他中英文名稱。`;
      el.searchResults.appendChild(emptyLi);
      el.searchResults.classList.remove('hidden');
      el.searchInput.setAttribute('aria-expanded', 'true');
      return;
    }

    results.forEach((country, index) => {
      const li = document.createElement('li');
      li.className = 'search-result-item';
      li.setAttribute('role', 'option');
      li.dataset.index = String(index);

      const mainDiv = document.createElement('div');
      mainDiv.className = 'search-result-main';

      if (country.iso2) {
        const img = document.createElement('img');
        img.className = 'search-result-flag';
        img.src = WorldOdyssey.Countries.getFlagUrl(country.iso2, 40);
        img.alt = '';
        img.onerror = function () {
          img.style.display = 'none';
        };
        mainDiv.appendChild(img);
      }

      const namesDiv = document.createElement('div');
      namesDiv.className = 'search-result-names';
      const zhStrong = document.createElement('strong');
      zhStrong.textContent = country.nameZh;
      const enSmall = document.createElement('small');
      enSmall.textContent = `${country.nameEn} · ${country.continentZh}`;
      namesDiv.appendChild(zhStrong);
      namesDiv.appendChild(enSmall);
      mainDiv.appendChild(namesDiv);
      li.appendChild(mainDiv);

      if (country.featured) {
        const tag = document.createElement('span');
        tag.className = 'search-result-tag';
        tag.textContent = '重點探索';
        li.appendChild(tag);
      }

      li.addEventListener('click', function () {
        selectSearchResult(country);
      });

      el.searchResults.appendChild(li);
    });

    el.searchResults.classList.remove('hidden');
    el.searchInput.setAttribute('aria-expanded', 'true');
  }

  function selectSearchResult(country) {
    el.searchInput.value = `${country.nameZh} ${country.nameEn}`;
    el.searchClear.classList.remove('hidden');
    el.searchResults.classList.add('hidden');
    el.searchInput.setAttribute('aria-expanded', 'false');
    navigateToCountry(country.id);
  }

  function updateSearchHighlight() {
    const items = el.searchResults.querySelectorAll('.search-result-item');
    items.forEach((item, idx) => {
      item.classList.toggle('is-active', idx === state.searchActiveIndex);
    });
  }

  /**
   * 綁定所有 UI 事件
   */
  function bindEvents() {
    el.startExploreBtn.addEventListener('click', function () {
      setHeroVisible(false);
    });

    el.brandHomeBtn.addEventListener('click', function () {
      setHeroVisible(true);
    });

    el.guideToggleBtn.addEventListener('click', function () {
      const isHidden = el.guideCard.classList.contains('hidden');
      setGuideVisible(isHidden);
    });

    el.guideCloseBtn.addEventListener('click', function () {
      setGuideVisible(false);
    });

    el.panelClose.addEventListener('click', closeCountryPanel);

    // 搜尋輸入與鍵盤導覽
    el.searchInput.addEventListener('input', function () {
      const val = el.searchInput.value;
      el.searchClear.classList.toggle('hidden', val.length === 0);
      const results = WorldOdyssey.Countries.searchCountries(val);
      renderSearchResults(results);
    });

    el.searchInput.addEventListener('keydown', function (e) {
      if (state.searchResults.length === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        state.searchActiveIndex = (state.searchActiveIndex + 1) % state.searchResults.length;
        updateSearchHighlight();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        state.searchActiveIndex =
          state.searchActiveIndex <= 0 ? state.searchResults.length - 1 : state.searchActiveIndex - 1;
        updateSearchHighlight();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const target =
          state.searchActiveIndex >= 0 ? state.searchResults[state.searchActiveIndex] : state.searchResults[0];
        if (target) selectSearchResult(target);
      } else if (e.key === 'Escape') {
        el.searchResults.classList.add('hidden');
        el.searchInput.setAttribute('aria-expanded', 'false');
      }
    });

    el.searchClear.addEventListener('click', function () {
      el.searchInput.value = '';
      el.searchClear.classList.add('hidden');
      el.searchResults.classList.add('hidden');
      el.searchInput.setAttribute('aria-expanded', 'false');
      el.searchInput.focus();
    });

    // 點擊外部收合搜尋下拉選單
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.search-wrapper')) {
        el.searchResults.classList.add('hidden');
        el.searchInput.setAttribute('aria-expanded', 'false');
      }
    });

    // 頁首重點國家按鈕 & 非重點國視窗內的推薦按鈕
    document.querySelectorAll('[data-country-id], [data-jump-id]').forEach((btn) => {
      btn.addEventListener('click', function () {
        const targetId = btn.dataset.countryId || btn.dataset.jumpId;
        if (targetId) navigateToCountry(targetId);
      });
    });

    // 三大入口按鈕與切換頁籤
    document.querySelectorAll('[data-portal]').forEach((btn) => {
      btn.addEventListener('click', function () {
        openPortalDetail(btn.dataset.portal);
      });
    });

    document.querySelectorAll('[data-portal-tab]').forEach((tab) => {
      tab.addEventListener('click', function () {
        openPortalDetail(tab.dataset.portalTab);
      });
    });

    el.portalBackBtn.addEventListener('click', function () {
      el.portalDetailView.classList.add('hidden');
      el.panelBasicView.classList.remove('hidden');
    });
  }

  /**
   * 應用程式啟動入口
   */
  async function bootstrap() {
    cacheDom();
    bindEvents();

    try {
      await WorldOdyssey.Countries.loadCountries('data/countries.json');
      WorldOdyssey.Map.init('world-map');
      await WorldOdyssey.Map.loadGeoJson('data/countries.geojson', openCountryPanel);
    } catch (error) {
      console.error('[World Odyssey] 初始化失敗:', error);
      alert('地圖或國家資料載入失敗，請確認您是透過本機伺服器或網頁伺服器開啟本網站。');
    }
  }

  document.addEventListener('DOMContentLoaded', bootstrap);
})(window);
