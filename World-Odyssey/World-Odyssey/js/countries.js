/**
 * World Odyssey - 國家資料管理模組 (Countries Module)
 * 負責載入 data/countries.json、對應 GeoJSON 圖徵與提供中英文搜尋功能。
 */
(function (global) {
  'use strict';

  const WorldOdyssey = (global.WorldOdyssey = global.WorldOdyssey || {});

  let countriesMap = {};
  let countriesList = [];

  /**
   * 依據 GeoJSON Feature 取得唯一鍵值
   * 部分無標準 ISO3 代碼（id 為 "-99"）的地區改以英文名稱作為鍵值。
   */
  function getFeatureKey(feature) {
    if (!feature) return '';
    if (feature.id && feature.id !== '-99') {
      return String(feature.id);
    }
    return feature.properties && feature.properties.name ? String(feature.properties.name) : '';
  }

  /**
   * 從本地 JSON 載入所有國家基本資料
   */
  async function loadCountries(url = 'data/countries.json') {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`無法載入國家資料（HTTP ${response.status}）`);
    }
    countriesMap = await response.json();
    countriesList = Object.values(countriesMap);
    return countriesMap;
  }

  /**
   * 依國家鍵值取得資料
   */
  function getCountryById(id) {
    return countriesMap[id] || null;
  }

  /**
   * 依 GeoJSON Feature 取得對應國家資料，若無資料則回傳基本結構
   */
  function getCountryByFeature(feature) {
    const key = getFeatureKey(feature);
    if (countriesMap[key]) {
      return countriesMap[key];
    }
    const fallbackName = (feature && feature.properties && feature.properties.name) || 'Unknown Territory';
    return {
      id: key || fallbackName,
      geoName: fallbackName,
      iso2: '',
      nameEn: fallbackName,
      nameZh: fallbackName,
      capitalEn: 'N/A',
      capitalZh: '暫無資料',
      continentEn: 'Unknown',
      continentZh: '未分類',
      summary: '此地區的基本檔案正在整理建置中。'
    };
  }

  /**
   * 依關鍵字搜尋國家（支援中文、英文、別名與代碼）
   */
  function searchCountries(query, limit = 10) {
    const normalized = (query || '').trim().toLowerCase();
    if (!normalized) return [];

    const scored = [];
    for (const country of countriesList) {
      const nameZh = (country.nameZh || '').toLowerCase();
      const nameEn = (country.nameEn || '').toLowerCase();
      const id = (country.id || '').toLowerCase();
      const aliases = Array.isArray(country.aliases)
        ? country.aliases.map((a) => String(a).toLowerCase())
        : [];

      let score = 0;
      if (nameZh === normalized || nameEn === normalized || id === normalized) {
        score = 100;
      } else if (nameZh.startsWith(normalized) || nameEn.startsWith(normalized)) {
        score = 80;
      } else if (aliases.some((alias) => alias === normalized || alias.startsWith(normalized))) {
        score = 75;
      } else if (
        nameZh.includes(normalized) ||
        nameEn.includes(normalized) ||
        aliases.some((alias) => alias.includes(normalized))
      ) {
        score = 50;
      }

      if (score > 0) {
        if (country.featured) score += 10;
        scored.push({ country, score });
      }
    }

    scored.sort((a, b) => b.score - a.score || a.country.nameZh.localeCompare(b.country.nameZh, 'zh-Hant'));
    return scored.slice(0, limit).map((item) => item.country);
  }

  /**
   * 取得國旗圖片 URL（使用公開免付費的 FlagCDN）
   */
  function getFlagUrl(iso2, width = 160) {
    if (!iso2) return '';
    return `https://flagcdn.com/w${width}/${iso2.toLowerCase()}.png`;
  }

  WorldOdyssey.Countries = {
    loadCountries,
    getFeatureKey,
    getCountryById,
    getCountryByFeature,
    searchCountries,
    getFlagUrl
  };
})(window);
