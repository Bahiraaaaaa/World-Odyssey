/**
 * World Odyssey - 互動式世界地圖模組 (Map Module)
 * 基於 Leaflet 與本地 GeoJSON 國界資料，提供古地圖視覺風格、拖曳縮放、懸停提示與選取高亮。
 */
(function (global) {
  'use strict';

  const WorldOdyssey = (global.WorldOdyssey = global.WorldOdyssey || {});

  let mapInstance = null;
  let geoJsonLayer = null;
  let selectedLayer = null;
  let selectedCountryId = null;
  const layerById = new Map();

  const DEFAULT_CENTER = [24, 12];
  const DEFAULT_ZOOM = 2.4;

  /**
   * 取得國家圖層的基本樣式
   */
  function getBaseStyle(country) {
    const isFeatured = Boolean(country && country.featured);
    return {
      color: '#6e5030',
      weight: isFeatured ? 1.3 : 0.9,
      opacity: 0.9,
      fillColor: isFeatured ? '#dec078' : '#e7d8b1',
      fillOpacity: isFeatured ? 0.94 : 0.88
    };
  }

  /**
   * 滑鼠懸停樣式
   */
  function getHoverStyle() {
    return {
      color: '#8b261d',
      weight: 2,
      opacity: 1,
      fillColor: '#f6e7b8',
      fillOpacity: 0.98
    };
  }

  /**
   * 國家被選取時的高亮樣式（明顯區別於一般國家）
   */
  function getSelectedStyle() {
    return {
      color: '#5c140d',
      weight: 2.5,
      opacity: 1,
      fillColor: '#b8442a',
      fillOpacity: 0.95
    };
  }

  /**
   * 繪製復古海圖經緯線網格
   */
  function addCartographicGraticule(map) {
    const gridGroup = L.layerGroup();
    const lineStyle = {
      color: '#7c6a4f',
      weight: 0.6,
      opacity: 0.35,
      dashArray: '4 4',
      interactive: false
    };

    for (let lat = -60; lat <= 60; lat += 30) {
      L.polyline([[lat, -180], [lat, 180]], {
        ...lineStyle,
        weight: lat === 0 ? 1 : 0.6,
        opacity: lat === 0 ? 0.5 : 0.32
      }).addTo(gridGroup);
    }

    for (let lng = -150; lng <= 180; lng += 30) {
      L.polyline([[-82, lng], [82, lng]], lineStyle).addTo(gridGroup);
    }

    gridGroup.addTo(map);
  }

  /**
   * 新增自訂「重置世界視角」控制按鈕
   */
  function addResetControl(map) {
    const ResetControl = L.Control.extend({
      options: { position: 'topleft' },
      onAdd: function () {
        const container = L.DomUtil.create('div', 'leaflet-bar leaflet-control');
        const btn = L.DomUtil.create('a', 'leaflet-control-reset-btn', container);
        btn.href = '#';
        btn.title = '重置世界地圖視角';
        btn.setAttribute('aria-label', '重置世界地圖視角');
        btn.innerHTML = '⌖';

        L.DomEvent.disableClickPropagation(container);
        L.DomEvent.on(btn, 'click', function (e) {
          L.DomEvent.preventDefault(e);
          resetView();
        });
        return container;
      }
    });
    map.addControl(new ResetControl());
  }

  /**
   * 初始化 Leaflet 地圖
   */
  function init(containerId) {
    mapInstance = L.map(containerId, {
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      minZoom: 2,
      maxZoom: 7,
      zoomSnap: 0.25,
      worldCopyJump: false,
      maxBounds: [
        [-84, -190],
        [84, 190]
      ],
      maxBoundsViscosity: 0.85,
      attributionControl: true
    });

    mapInstance.attributionControl.setPrefix('World Odyssey · 羊皮紙世界海圖');
    addCartographicGraticule(mapInstance);
    addResetControl(mapInstance);

    return mapInstance;
  }

  /**
   * 載入 GeoJSON 國界圖層並綁定互動事件
   */
  async function loadGeoJson(url, onCountryClick) {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`無法載入世界國界圖資（HTTP ${response.status}）`);
    }
    const geoData = await response.json();
    const Countries = WorldOdyssey.Countries;

    geoJsonLayer = L.geoJSON(geoData, {
      style: function (feature) {
        const country = Countries.getCountryByFeature(feature);
        return getBaseStyle(country);
      },
      onEachFeature: function (feature, layer) {
        const country = Countries.getCountryByFeature(feature);
        const countryId = country.id;
        layer._countryData = country;
        layerById.set(countryId, layer);

        const tooltipLabel =
          country.nameZh && country.nameZh !== country.nameEn
            ? `<strong>${country.nameZh}</strong> · ${country.nameEn}`
            : `<strong>${country.nameEn}</strong>`;

        layer.bindTooltip(tooltipLabel, {
          sticky: true,
          direction: 'top',
          offset: [0, -8],
          className: 'vintage-tooltip'
        });

        layer.on({
          mouseover: function (e) {
            const target = e.target;
            if (selectedCountryId !== countryId) {
              target.setStyle(getHoverStyle());
            }
            if (!L.Browser.ie && !L.Browser.opera && !L.Browser.edge) {
              target.bringToFront();
            }
          },
          mouseout: function (e) {
            const target = e.target;
            if (selectedCountryId === countryId) {
              target.setStyle(getSelectedStyle());
            } else {
              target.setStyle(getBaseStyle(country));
            }
          },
          click: function () {
            selectCountry(countryId, { flyTo: true });
            if (typeof onCountryClick === 'function') {
              onCountryClick(country);
            }
          }
        });
      }
    }).addTo(mapInstance);

    return geoJsonLayer;
  }

  /**
   * 選取並高亮指定國家，並可選擇是否將地圖移動至該國
   */
  function selectCountry(countryId, options = { flyTo: true }) {
    const targetLayer = layerById.get(countryId);
    if (!targetLayer) return null;

    if (selectedLayer && selectedLayer !== targetLayer) {
      selectedLayer.setStyle(getBaseStyle(selectedLayer._countryData));
    }

    selectedCountryId = countryId;
    selectedLayer = targetLayer;
    selectedLayer.setStyle(getSelectedStyle());

    if (!L.Browser.ie && !L.Browser.opera && !L.Browser.edge) {
      selectedLayer.bringToFront();
    }

    if (options.flyTo && mapInstance) {
      const bounds = selectedLayer.getBounds();
      if (bounds && bounds.isValid()) {
        const isDesktop = global.innerWidth > 640;
        mapInstance.flyToBounds(bounds, {
          paddingTopLeft: [40, 40],
          paddingBottomRight: isDesktop ? [430, 40] : [40, 260],
          maxZoom: 5,
          duration: 0.75
        });
      }
    }

    return selectedLayer._countryData;
  }

  /**
   * 清除目前選取狀態
   */
  function clearSelection() {
    if (selectedLayer) {
      selectedLayer.setStyle(getBaseStyle(selectedLayer._countryData));
    }
    selectedLayer = null;
    selectedCountryId = null;
  }

  /**
   * 重置地圖回全球總覽視角
   */
  function resetView() {
    if (!mapInstance) return;
    mapInstance.flyTo(DEFAULT_CENTER, DEFAULT_ZOOM, { duration: 0.7 });
  }

  /**
   * 取得地圖實例（供測試或進階控制使用）
   */
  function getMapInstance() {
    return mapInstance;
  }

  WorldOdyssey.Map = {
    init,
    loadGeoJson,
    selectCountry,
    clearSelection,
    resetView,
    getMapInstance
  };
})(window);
