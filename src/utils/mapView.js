// 카카오 지도(1순위)와 Leaflet + VWorld 항공사진(대체)을 같은 방식으로 다루는 지도 생성 유틸

const PLOT_RADIUS_M = 11.3;

function markerHtml({ color, label }) {
  const text = label
    ? `<span style="position:absolute;left:50%;bottom:18px;transform:translateX(-50%);padding:2px 7px;border-radius:6px;background:rgba(0,0,0,0.78);color:#fff;font-size:12px;font-weight:700;line-height:1.4;white-space:nowrap;">${label}</span>`
    : '';
  return `<div style="position:relative;width:14px;height:14px;box-sizing:border-box;background:${color};border:2px solid #000;border-radius:50%;box-shadow:0 0 6px rgba(0,0,0,0.6);pointer-events:none;">${text}</div>`;
}

function createKakaoView(container, coords, onTap) {
  const { maps } = window.kakao;
  const toLatLng = (p) => new maps.LatLng(p.lat, p.lng);
  const center = toLatLng(coords);

  const map = new maps.Map(container, { center, level: 2 });
  map.setMapTypeId(maps.MapTypeId.HYBRID);
  map.addControl(new maps.MapTypeControl(), maps.ControlPosition.TOPRIGHT);
  map.addControl(new maps.ZoomControl(), maps.ControlPosition.RIGHT);

  // 반경 11.3m 빨간 선 테두리 원
  const circle = new maps.Circle({
    center,
    radius: PLOT_RADIUS_M,
    strokeWeight: 2.5,
    strokeColor: '#FF0000',
    strokeOpacity: 1.0,
    fillColor: '#FF0000',
    fillOpacity: 0.15,
  });
  circle.setMap(map);

  const addMarker = (marker) => {
    const overlay = new maps.CustomOverlay({
      position: toLatLng(marker),
      content: markerHtml(marker),
      xAnchor: 0.5,
      yAnchor: 0.5,
    });
    overlay.setMap(map);
    return overlay;
  };
  addMarker({ ...coords, color: '#00FF00' });

  // 원 위를 탭한 경우도 받되, 지도와 원에서 같은 탭이 두 번 전달되면 한 번만 처리한다
  let lastTapAt = -Infinity;
  const handleClick = (event) => {
    const now = performance.now();
    if (now - lastTapAt < 50) return;
    lastTapAt = now;
    onTap({ lat: event.latLng.getLat(), lng: event.latLng.getLng() });
  };
  maps.event.addListener(map, 'click', handleClick);
  maps.event.addListener(circle, 'click', handleClick);

  let drawn = [];
  return {
    draw({ line, markers }) {
      drawn.forEach((shape) => shape.setMap(null));
      drawn = markers.map(addMarker);
      if (line) {
        const polyline = new maps.Polyline({
          path: line.map(toLatLng),
          strokeWeight: 4,
          strokeColor: '#FFEB3B',
          strokeOpacity: 1,
        });
        polyline.setMap(map);
        drawn.push(polyline);
      }
    },
    resize() {
      const current = map.getCenter();
      map.relayout();
      map.setCenter(current);
    },
    destroy() {
      container.innerHTML = '';
    },
  };
}

function createLeafletView(container, coords, onTap) {
  const L = window.L;
  const map = L.map(container, {
    zoomControl: true,
    attributionControl: false,
    maxZoom: 19,
  }).setView([coords.lat, coords.lng], 18);

  // 국토교통부/국토지리정보원 정사 항공사진과 지명/도로 레이어
  L.tileLayer('https://xdworld.vworld.kr/2d/Satellite/service/{z}/{x}/{y}.jpeg', { maxZoom: 19 }).addTo(map);
  L.tileLayer('https://xdworld.vworld.kr/2d/Hybrid/service/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(map);

  // 반경 11.3m 빨간 선 테두리 원
  L.circle([coords.lat, coords.lng], {
    color: '#FF0000',
    fillColor: '#FF0000',
    fillOpacity: 0.15,
    radius: PLOT_RADIUS_M,
    weight: 2.5,
    interactive: false,
  }).addTo(map);

  const addMarker = (marker, target) =>
    L.marker([marker.lat, marker.lng], {
      interactive: false,
      icon: L.divIcon({ className: '', html: markerHtml(marker), iconSize: [14, 14], iconAnchor: [7, 7] }),
    }).addTo(target);
  addMarker({ ...coords, color: '#00FF00' }, map);

  map.on('click', (event) => onTap({ lat: event.latlng.lat, lng: event.latlng.lng }));

  const drawn = L.layerGroup().addTo(map);
  return {
    draw({ line, markers }) {
      drawn.clearLayers();
      if (line) {
        L.polyline(line.map((p) => [p.lat, p.lng]), { color: '#FFEB3B', weight: 4, interactive: false }).addTo(drawn);
      }
      markers.forEach((marker) => addMarker(marker, drawn));
    },
    resize() {
      map.invalidateSize();
    },
    destroy() {
      map.remove();
    },
  };
}

function loadLeaflet(onLoad) {
  if (!document.getElementById('leaflet-css')) {
    const link = document.createElement('link');
    link.id = 'leaflet-css';
    link.rel = 'stylesheet';
    link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    document.head.appendChild(link);
  }
  if (window.L) {
    onLoad();
    return;
  }
  let script = document.getElementById('leaflet-js');
  if (!script) {
    script = document.createElement('script');
    script.id = 'leaflet-js';
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    document.head.appendChild(script);
  }
  script.addEventListener('load', onLoad);
}

/**
 * 지도를 만들고 준비되면 onReady(view)를 호출한다. 반환된 함수를 호출하면 지도를 정리한다.
 * view: { draw({ line, markers }) } - 이전에 그린 선과 점을 지우고 새로 그린다 (좌표는 {lat, lng})
 */
export function mountMapView(container, coords, { onTap, onReady }) {
  let view = null;
  let cancelled = false;

  // 안내 문구 길이에 따라 지도 영역 크기가 바뀌므로 다시 맞춘다
  const observer = new ResizeObserver(() => view?.resize());

  const start = (create) => {
    if (cancelled || view) return;
    view = create(container, coords, onTap);
    observer.observe(container);
    onReady(view);
  };

  const startKakao = () => {
    if (cancelled) return;
    try {
      start(createKakaoView);
    } catch (e) {
      console.warn('카카오 지도를 표시하지 못해 VWorld 항공사진으로 대체합니다.', e);
      container.innerHTML = '';
      loadLeaflet(() => start(createLeafletView));
    }
  };

  if (window.kakao?.maps?.load) window.kakao.maps.load(startKakao);
  else if (window.kakao?.maps) startKakao();
  else loadLeaflet(() => start(createLeafletView));

  return () => {
    cancelled = true;
    observer.disconnect();
    view?.destroy();
  };
}
