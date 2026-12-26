// c:\Users\han\development\antigraviy\unfi-index\src\components\MapModal.jsx
import React, { useEffect, useRef, useState } from 'react';
import { X, ExternalLink, Navigation } from 'lucide-react';
import { getDirectExcelCoordinates, latLngToUtmk, openKakaoRoute, utmkToLatLng } from '../utils/coordinate';
import { mountMapView } from '../utils/mapView';
import { checkSidewalkGap, computeSidewalkPoints, isStreetTree } from '../utils/sidewalk';
import SidewalkPoints from './SidewalkPoints';
import './MapModal.css';

// 가로수 표본점의 탭 순서: 인도 두 곳 → 차도 한 곳
const TAP_STEPS = [
  '① 격자점에서 가까운 인도 위를 탭하세요.',
  '② 같은 인도를 따라 떨어진 곳을 한 번 더 탭하세요.',
  '③ 인도 옆 차도 위를 탭하세요.',
];

export default function MapModal({ item, onClose, sidewalk, onSidewalkChange }) {
  const mapContainerRef = useRef(null);
  const tapHandlerRef = useRef(null);
  const [mapView, setMapView] = useState(null);

  // 🌟 [보정 0%] 엑셀 파일 'EPSG4326' 열의 위도/경도 수치 100% 순수 원본 사용
  const coords = getDirectExcelCoordinates(item);

  const canSetSidewalk = isStreetTree(item) && coords.isValid;
  // 지도에서 탭한 지점 (UTM-K): [인도 1, 인도 2, 차도]
  const [taps, setTaps] = useState(sidewalk ? [sidewalk.a, sidewalk.b, sidewalk.road] : []);
  const [tapError, setTapError] = useState('');

  const grid = { x: parseFloat(item.coordX), y: parseFloat(item.coordY) };
  const points = taps.length === 3
    ? computeSidewalkPoints(grid, { a: taps[0], b: taps[1], road: taps[2] })
    : null;

  const handleTap = (latLng) => {
    if (!canSetSidewalk || taps.length >= 3) return;
    const next = [...taps, latLngToUtmk(latLng)];

    if (next.length === 2) {
      const gapError = checkSidewalkGap(next[0], next[1]);
      if (gapError) {
        setTapError(gapError);
        return;
      }
    }

    let error = '';
    if (next.length === 3) {
      const nextSidewalk = { a: next[0], b: next[1], road: next[2] };
      if (!computeSidewalkPoints(grid, nextSidewalk)) {
        setTapError('인도 선과 너무 가깝습니다. 차도 안쪽을 탭하세요.');
        return;
      }
      if (!onSidewalkChange(nextSidewalk)) {
        error = '이 기기에 저장하지 못했습니다. 앱을 닫으면 좌표가 사라집니다.';
      }
    }
    setTapError(error);
    setTaps(next);
  };

  const resetTaps = (count) => {
    setTapError('');
    setTaps(taps.slice(0, count));
  };

  // 카카오맵 직접 열기 URL (엑셀 EPSG4326 좌표 연동)
  const kakaoMapDirectUrl = `https://map.kakao.com/link/map/${encodeURIComponent(item.address || item.sampleId)},${coords.lat},${coords.lng}`;

  // 지도는 한 번만 만들고, 탭은 항상 최신 상태의 handleTap으로 처리한다
  useEffect(() => {
    tapHandlerRef.current = handleTap;
  });

  useEffect(() => {
    if (!coords.isValid || !mapContainerRef.current) return;
    const unmount = mountMapView(mapContainerRef.current, { lat: coords.lat, lng: coords.lng }, {
      onTap: (latLng) => tapHandlerRef.current?.(latLng),
      onReady: setMapView,
    });
    return () => {
      setMapView(null);
      unmount();
    };
  }, [coords.lat, coords.lng, coords.isValid]);

  // 탭한 지점 또는 계산 결과를 지도에 표시
  useEffect(() => {
    if (!mapView) return;
    const marker = (point, color, label) => ({ ...utmkToLatLng(point), color, label });

    if (points) {
      mapView.draw({
        line: [points.left, points.right].map(utmkToLatLng),
        markers: [
          marker(points.left, '#29B6F6', '왼쪽'),
          marker(points.center, '#FFEB3B', '중심'),
          marker(points.right, '#FF9800', '오른쪽'),
        ],
      });
    } else {
      mapView.draw({
        line: taps.length === 2 ? taps.map(utmkToLatLng) : null,
        markers: taps.map((tap, i) => marker(tap, '#FFEB3B', `인도 ${i + 1}`)),
      });
    }
    // points는 item과 taps로만 결정된다
  }, [mapView, taps, item]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="map-modal-overlay" onClick={onClose}>
      <div className={`map-modal-card ${canSetSidewalk ? 'with-sidewalk' : ''}`} onClick={(e) => e.stopPropagation()}>
        {/* 모달 헤더 */}
        <div className="map-modal-header">
          <div className="modal-title-box">
            <div className="modal-subtitle">
              표본점 <span className="highlight-id">{item.sampleId}</span> 위성 지도
            </div>
            <h2 className="modal-title">{item.address || '주소 정보 없음'}</h2>
          </div>
          <button className="modal-close-btn" onClick={onClose} aria-label="닫기">
            <X size={22} />
          </button>
        </div>

        {/* 좌표 정보 바 */}
        <div className="modal-coords-bar">
          <div className="coord-tag">
            <span className="coord-label">UTM-K:</span>
            <span className="coord-val">X {item.coordX} / Y {item.coordY}</span>
          </div>
          <div className="coord-tag highlight">
            <span className="coord-label">엑셀 EPSG4326:</span>
            <span className="coord-val">{coords.lat}°, {coords.lng}°</span>
          </div>
          <div className="coord-tag radius">
            <span className="coord-label">시각화:</span>
            <span className="coord-val">반경 11.3m 원</span>
          </div>
        </div>

        {/* 가로수 표본점: 인도 위치 맞추기 안내와 결과 */}
        {canSetSidewalk && (
          <div className={`sidewalk-guide ${points ? 'done' : ''}`}>
            <div className="sidewalk-guide-row">
              <span className="sidewalk-guide-text">
                {points
                  ? `격자점에서 ${points.movedM.toFixed(1)}m 옮김 (차도를 바라보고 좌우)`
                  : TAP_STEPS[taps.length]}
              </span>
              {points ? (
                <button type="button" className="sidewalk-guide-btn" onClick={() => resetTaps(0)}>
                  다시 맞추기
                </button>
              ) : taps.length > 0 && (
                <button type="button" className="sidewalk-guide-btn" onClick={() => resetTaps(taps.length - 1)}>
                  이전
                </button>
              )}
            </div>
            {tapError && <span className="sidewalk-guide-error" role="alert">{tapError}</span>}
            {points && <SidewalkPoints points={points} />}
          </div>
        )}

        {/* 🌟 첫 번째 이미지와 100% 동일하게 렌더링되는 메인 뷰포트 */}
        <div className="map-viewport-wrapper">
          <div ref={mapContainerRef} className="map-viewport" />
        </div>

        {/* 모달 푸터 */}
        <div className="map-modal-footer">
          <div className="map-action-group">
            {/* 🌟 도메인 인증 오류 없는 카카오 실시간 길안내 버튼 */}
            <button
              type="button"
              className="kakaonavi-btn"
              onClick={() => openKakaoRoute(item)}
              title="카카오맵으로 자동차 실시간 길안내를 시작합니다 (인증 불필요)"
            >
              <Navigation size={15} className="navi-icon" />
              <span>카카오 길안내</span>
            </button>

            {/* 🌟 카카오맵 보기 버튼 */}
            <a
              href={kakaoMapDirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="kakaomap-btn"
              title="카카오맵에서 표본점 위치를 확인합니다"
            >
              <ExternalLink size={15} />
              <span>카카오맵 보기</span>
            </a>
          </div>

          <button className="confirm-btn" onClick={onClose}>
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}
