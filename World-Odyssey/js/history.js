/**
 * World Odyssey - 國別歷史探索系統模組 (History Module)
 * 負責載入法、英、德歷史 JSON、渲染國家歷史首頁、時期選單、七大文章區塊、
 * 互動式年代時間軸（支援西元前負數排序）與前後時期切換。
 */
(function (global) {
  'use strict';

  const WorldOdyssey = (global.WorldOdyssey = global.WorldOdyssey || {});

  const HISTORY_FILES = {
    FRA: 'data/history/france.json',
    GBR: 'data/history/uk.json',
    DEU: 'data/history/germany.json'
  };

  const cache = new Map();

  const state = {
    countryId: null,
    countryMeta: null,
    historyData: null,
    sortedPeriods: [],
    currentPeriodIndex: -1,
    activeEventId: null,
    onBackToPanel: null
  };

  const el = {};

  function cacheDom() {
    el.explorer = document.getElementById('history-explorer');
    el.scrollContainer = document.getElementById('history-scroll-container');
    el.backToPanelBtn = document.getElementById('history-back-to-panel-btn');
    el.closeBtn = document.getElementById('history-close-btn');

    el.homeView = document.getElementById('history-home-view');
    el.homeFlag = document.getElementById('history-home-flag');
    el.homeTitleZh = document.getElementById('history-home-title-zh');
    el.homeTitleEn = document.getElementById('history-home-title-en');
    el.homeHeroFigure = document.getElementById('history-hero-figure');
    el.homeHeroImg = document.getElementById('history-hero-img');
    el.homeSummary = document.getElementById('history-home-summary');
    el.homeOverview = document.getElementById('history-home-overview');
    el.periodGrid = document.getElementById('history-period-grid');

    el.periodView = document.getElementById('history-period-view');
    el.backToHomeBtn = document.getElementById('history-back-to-home-btn');
    el.periodBadge = document.getElementById('history-period-badge');
    el.periodTitle = document.getElementById('history-period-title');
    el.periodEra = document.getElementById('history-period-era');
    el.periodIntro = document.getElementById('history-period-intro');

    el.secBackground = document.getElementById('sec-background');
    el.secDevelopment = document.getElementById('sec-development');
    el.secEventsSummary = document.getElementById('sec-events-summary');
    el.secPeople = document.getElementById('sec-people');
    el.secPolitics = document.getElementById('sec-politics');
    el.secImpact = document.getElementById('sec-impact');
    el.secRelations = document.getElementById('sec-relations');

    el.timelineTrack = document.getElementById('history-timeline-track');
    el.timelineDetail = document.getElementById('timeline-event-detail');
    el.periodSources = document.getElementById('history-period-sources');

    el.prevPeriodBtn = document.getElementById('history-prev-period-btn');
    el.overviewPeriodBtn = document.getElementById('history-overview-period-btn');
    el.nextPeriodBtn = document.getElementById('history-next-period-btn');
  }

  /**
   * 檢查指定國家是否支援第二階段國別歷史探索系統
   */
  function isSupported(countryId) {
    return Boolean(HISTORY_FILES[countryId]);
  }

  /**
   * 格式化年份（支援西元前負數與西元正數）
   */
  function formatYear(year, label) {
    if (label) return label;
    if (year === null || year === undefined) return '至今';
    return year < 0 ? `西元前 ${Math.abs(year)} 年` : `西元 ${year} 年`;
  }

  /**
   * 依年代數值排序（由古至今，支援負數西元前）
   */
  function sortByYearAsc(items, key) {
    return [...(items || [])].sort((a, b) => {
      const valA = Number(a[key] ?? 0);
      const valB = Number(b[key] ?? 0);
      return valA - valB;
    });
  }

  /**
   * 載入指定國家的歷史 JSON 資料
   */
  async function loadCountryHistory(countryId) {
    const fileUrl = HISTORY_FILES[countryId];
    if (!fileUrl) {
      throw new Error(`尚未建置 ${countryId} 的國別歷史資料`);
    }
    if (cache.has(countryId)) {
      return cache.get(countryId);
    }
    const response = await fetch(fileUrl);
    if (!response.ok) {
      throw new Error(`無法載入歷史資料（HTTP ${response.status}）`);
    }
    const data = await response.json();
    cache.set(countryId, data);
    return data;
  }

  /**
   * 渲染來源列表
   */
  function renderSourcesList(container, sources) {
    container.innerHTML = '';
    if (!Array.isArray(sources) || sources.length === 0) {
      const li = document.createElement('li');
      li.textContent = '待補充參考來源';
      container.appendChild(li);
      return;
    }
    sources.forEach((src) => {
      const li = document.createElement('li');
      if (src.url) {
        const a = document.createElement('a');
        a.href = src.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = src.title || src.url;
        li.appendChild(a);
      } else {
        const span = document.createElement('span');
        span.textContent = src.title || '歷史文獻';
        li.appendChild(span);
      }
      if (src.author) {
        const meta = document.createElement('span');
        meta.className = 'source-author';
        meta.textContent = ` — ${src.author}`;
        li.appendChild(meta);
      }
      container.appendChild(li);
    });
  }

  /**
   * 渲染國家歷史首頁與時期選單
   */
  function renderHomeView() {
    const data = state.historyData;
    const countryMeta = state.countryMeta;

    el.periodView.classList.add('hidden');
    el.homeView.classList.remove('hidden');

    el.homeTitleZh.textContent = `${data.country_zh}歷史探索`;
    el.homeTitleEn.textContent = `History of ${data.country}`;
    el.homeSummary.textContent = data.history_summary || '';
    el.homeOverview.textContent = data.history_overview || '';

    const flagUrl = countryMeta ? WorldOdyssey.Countries.getFlagUrl(countryMeta.iso2, 160) : '';
    if (flagUrl) {
      el.homeFlag.src = flagUrl;
      el.homeFlag.alt = `${data.country_zh}國旗`;
      el.homeFlag.classList.remove('hidden');
    } else {
      el.homeFlag.classList.add('hidden');
    }

    if (data.hero_image) {
      el.homeHeroImg.src = data.hero_image;
      el.homeHeroImg.alt = `${data.country_zh}代表性歷史圖片`;
      el.homeHeroFigure.classList.remove('hidden');
    } else {
      el.homeHeroFigure.classList.add('hidden');
    }

    el.periodGrid.innerHTML = '';
    state.sortedPeriods.forEach((period, index) => {
      const card = document.createElement('article');
      card.className = 'period-card';
      card.dataset.periodId = period.id;

      const orderBadge = String(period.order || index + 1).padStart(2, '0');
      const startText = formatYear(period.start_year, period.start_label);
      const endText = formatYear(period.end_year, period.end_label);

      card.innerHTML = `
        <div class="period-card-top">
          <span class="period-num">時期 ${orderBadge}</span>
          <span class="period-dates">${startText} — ${endText}</span>
        </div>
        <h4 class="period-card-title"></h4>
        <p class="period-card-summary"></p>
        <button type="button" class="period-enter-btn">進入探索 →</button>
      `;

      card.querySelector('.period-card-title').textContent = period.title;
      card.querySelector('.period-card-summary').textContent = period.summary;
      card.querySelector('.period-enter-btn').addEventListener('click', () => {
        openPeriod(index);
      });

      el.periodGrid.appendChild(card);
    });

    if (el.scrollContainer) el.scrollContainer.scrollTop = 0;
  }

  /**
   * 渲染時間軸選取事件的詳細介紹
   */
  function renderEventDetail(eventObj) {
    if (!eventObj) {
      el.timelineDetail.innerHTML = '<p class="timeline-empty">此時期暫無可展開之時間軸事件。</p>';
      return;
    }

    state.activeEventId = eventObj.id;

    el.timelineTrack.querySelectorAll('.timeline-node').forEach((node) => {
      const isActive = node.dataset.eventId === eventObj.id;
      node.classList.toggle('is-active', isActive);
      node.setAttribute('aria-selected', String(isActive));
    });

    const yearText = formatYear(eventObj.year, eventObj.year_label);

    el.timelineDetail.innerHTML = `
      <div class="event-detail-card is-animating">
        <div class="event-detail-header">
          <span class="event-year-pill"></span>
          <h4 class="event-detail-title"></h4>
        </div>
        <p class="event-detail-desc"></p>
        <div class="event-detail-grid">
          <div class="event-detail-block">
            <h5>📌 事件背景</h5>
            <p class="ev-bg"></p>
          </div>
          <div class="event-detail-block">
            <h5>⚔️ 發展經過</h5>
            <p class="ev-proc"></p>
          </div>
          <div class="event-detail-block">
            <h5>🏛️ 事件結果</h5>
            <p class="ev-res"></p>
          </div>
          <div class="event-detail-block">
            <h5>🌍 歷史影響</h5>
            <p class="ev-imp"></p>
          </div>
        </div>
        <div class="event-meta-tags">
          <div class="event-tag-group">
            <span class="tag-label">相關人物：</span>
            <span class="ev-people"></span>
          </div>
          <div class="event-tag-group">
            <span class="tag-label">相關國家／地區：</span>
            <span class="ev-countries"></span>
          </div>
        </div>
        <figure class="event-figure hidden">
          <img class="event-image" src="" alt="" />
        </figure>
        <div class="event-sources-wrap">
          <h5>📚 事件資料來源</h5>
          <ul class="event-sources-list"></ul>
        </div>
      </div>
    `;

    el.timelineDetail.querySelector('.event-year-pill').textContent = yearText;
    el.timelineDetail.querySelector('.event-detail-title').textContent = eventObj.title;
    el.timelineDetail.querySelector('.event-detail-desc').textContent = eventObj.description || '';
    el.timelineDetail.querySelector('.ev-bg').textContent = eventObj.background || '待補充';
    el.timelineDetail.querySelector('.ev-proc').textContent = eventObj.process || '待補充';
    el.timelineDetail.querySelector('.ev-res').textContent = eventObj.result || '待補充';
    el.timelineDetail.querySelector('.ev-imp').textContent = eventObj.impact || '待補充';

    const peopleText =
      Array.isArray(eventObj.related_people) && eventObj.related_people.length > 0
        ? eventObj.related_people.join('、')
        : '暫無紀錄';
    const countriesText =
      Array.isArray(eventObj.related_countries) && eventObj.related_countries.length > 0
        ? eventObj.related_countries.join('、')
        : '暫無紀錄';

    el.timelineDetail.querySelector('.ev-people').textContent = peopleText;
    el.timelineDetail.querySelector('.ev-countries').textContent = countriesText;

    const fig = el.timelineDetail.querySelector('.event-figure');
    const img = el.timelineDetail.querySelector('.event-image');
    if (eventObj.image) {
      img.src = eventObj.image;
      img.alt = eventObj.title;
      fig.classList.remove('hidden');
    } else {
      fig.classList.add('hidden');
    }

    renderSourcesList(el.timelineDetail.querySelector('.event-sources-list'), eventObj.sources);
  }

  /**
   * 切換並渲染指定索引的歷史時期文章與時間軸
   */
  function openPeriod(index) {
    if (index < 0 || index >= state.sortedPeriods.length) return;
    state.currentPeriodIndex = index;
    const period = state.sortedPeriods[index];
    const sortedEvents = sortByYearAsc(period.events, 'year');

    el.homeView.classList.add('hidden');
    el.periodView.classList.remove('hidden');

    const orderBadge = String(period.order || index + 1).padStart(2, '0');
    const startText = formatYear(period.start_year, period.start_label);
    const endText = formatYear(period.end_year, period.end_label);

    el.periodBadge.textContent = `${state.historyData.country_zh} · 時期 ${orderBadge}`;
    el.periodTitle.textContent = period.title;
    el.periodEra.textContent = `${startText} — ${endText}`;
    el.periodIntro.textContent = period.introduction || period.summary || '';

    const sec = period.sections || {};
    el.secBackground.textContent = sec.background || '';
    el.secDevelopment.textContent = sec.development || '';
    el.secPolitics.textContent = sec.politics || '';
    el.secImpact.textContent = sec.impact || '';
    el.secRelations.textContent = sec.international_relations || '';

    // C. 重要歷史事件（與下方時間軸連動）
    el.secEventsSummary.innerHTML = '';
    sortedEvents.forEach((ev) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'inline-event-link';
      btn.textContent = `${formatYear(ev.year, ev.year_label)}｜${ev.title}`;
      btn.addEventListener('click', () => {
        renderEventDetail(ev);
        el.timelineDetail.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
      const desc = document.createElement('span');
      desc.className = 'inline-event-desc';
      desc.textContent = `：${ev.description}`;
      li.appendChild(btn);
      li.appendChild(desc);
      el.secEventsSummary.appendChild(li);
    });

    // D. 重要歷史人物
    el.secPeople.innerHTML = '';
    if (Array.isArray(period.people) && period.people.length > 0) {
      period.people.forEach((person) => {
        const div = document.createElement('div');
        div.className = 'person-card';
        div.innerHTML = `
          <div class="person-header">
            <strong class="person-name"></strong>
            <span class="person-era"></span>
          </div>
          <p class="person-role"></p>
        `;
        div.querySelector('.person-name').textContent = person.name;
        div.querySelector('.person-era').textContent = person.era || '';
        div.querySelector('.person-role').textContent = person.role || '';
        el.secPeople.appendChild(div);
      });
    } else {
      el.secPeople.innerHTML = '<p class="empty-hint">此時期間人物檔案待補充。</p>';
    }

    // 互動式時間軸（嚴格僅顯示當前時期的事件）
    el.timelineTrack.innerHTML = '';
    sortedEvents.forEach((ev, evIdx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'timeline-node';
      btn.dataset.eventId = ev.id;
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', String(evIdx === 0));
      btn.innerHTML = `
        <span class="timeline-dot" aria-hidden="true"></span>
        <span class="timeline-year"></span>
        <span class="timeline-title"></span>
      `;
      btn.querySelector('.timeline-year').textContent = formatYear(ev.year, ev.year_label);
      btn.querySelector('.timeline-title').textContent = ev.title;
      btn.addEventListener('click', () => {
        renderEventDetail(ev);
      });
      el.timelineTrack.appendChild(btn);
    });

    renderEventDetail(sortedEvents[0] || null);
    renderSourcesList(el.periodSources, period.sources);

    // 前後時期切換按鈕狀態
    const hasPrev = index > 0;
    const hasNext = index < state.sortedPeriods.length - 1;
    el.prevPeriodBtn.disabled = !hasPrev;
    el.nextPeriodBtn.disabled = !hasNext;
    el.prevPeriodBtn.textContent = hasPrev
      ? `← 上一時期：${state.sortedPeriods[index - 1].title}`
      : '← 已是最初時期';
    el.nextPeriodBtn.textContent = hasNext
      ? `下一時期：${state.sortedPeriods[index + 1].title} →`
      : '已是最新時期 →';

    if (el.scrollContainer) el.scrollContainer.scrollTop = 0;
  }

  /**
   * 開啟國別歷史探索系統介面
   */
  async function open(countryMeta, options = {}) {
    if (!countryMeta || !isSupported(countryMeta.id)) return;
    if (!el.explorer) cacheDom();

    state.countryId = countryMeta.id;
    state.countryMeta = countryMeta;
    state.onBackToPanel = typeof options.onBack === 'function' ? options.onBack : null;

    el.explorer.classList.remove('hidden');

    try {
      const data = await loadCountryHistory(countryMeta.id);
      state.historyData = data;
      state.sortedPeriods = sortByYearAsc(data.periods, 'start_year');
      state.currentPeriodIndex = -1;
      renderHomeView();
    } catch (error) {
      console.error('[World Odyssey History] 載入失敗:', error);
      el.homeSummary.textContent = '歷史資料載入失敗，請確認本機伺服器或網路連線狀態。';
    }
  }

  /**
   * 關閉歷史探索系統並返回國家資訊視窗
   */
  function close(triggerCallback = true) {
    if (!el.explorer) return;
    el.explorer.classList.add('hidden');
    if (triggerCallback && typeof state.onBackToPanel === 'function') {
      state.onBackToPanel();
    }
  }

  /**
   * 初始化事件綁定
   */
  function init() {
    cacheDom();
    if (!el.explorer) return;

    el.backToPanelBtn.addEventListener('click', () => close(true));
    el.closeBtn.addEventListener('click', () => close(true));
    el.backToHomeBtn.addEventListener('click', renderHomeView);
    el.overviewPeriodBtn.addEventListener('click', renderHomeView);

    el.prevPeriodBtn.addEventListener('click', () => {
      if (state.currentPeriodIndex > 0) {
        openPeriod(state.currentPeriodIndex - 1);
      }
    });

    el.nextPeriodBtn.addEventListener('click', () => {
      if (state.currentPeriodIndex < state.sortedPeriods.length - 1) {
        openPeriod(state.currentPeriodIndex + 1);
      }
    });
  }

  document.addEventListener('DOMContentLoaded', init);

  WorldOdyssey.History = {
    isSupported,
    open,
    close,
    openPeriod,
    formatYear
  };
})(window);
