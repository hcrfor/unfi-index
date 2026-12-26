import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, 
  Database,
  Info,
  MapPin,
  Navigation,
  X
} from 'lucide-react';
import MapModal from './components/MapModal';
import SidewalkPoints from './components/SidewalkPoints';
import InstallButton from './components/InstallButton';
import { ForestTypeSymbol, PlotPlan } from './components/ForestSymbols';
import { forestTypeClass } from './utils/forestType';
import { openKakaoRoute } from './utils/coordinate';
import { computeSidewalkPoints, isStreetTree, loadSidewalks, saveSidewalks, sidewalkKey } from './utils/sidewalk';
import './App.css';

// 가로수 표본점 전용: 지도에서 맞춘 인도 기준 좌표 (맞추기 전에는 설정 버튼 표시)
function SidewalkSection({ item, sidewalk, onOpenMap }) {
  if (!isStreetTree(item)) return null;

  const grid = { x: parseFloat(item.coordX), y: parseFloat(item.coordY) };
  const points = sidewalk ? computeSidewalkPoints(grid, sidewalk) : null;

  return (
    <div className="grid-item full-width">
      <span className="grid-label">차도를 바라보고 좌우 20m 좌표 (UTM-K)</span>
      {points ? (
        <SidewalkPoints points={points} />
      ) : (
        <button type="button" className="sidewalk-set-btn" onClick={onOpenMap}>
          지도에서 인도 위치 맞추기
        </button>
      )}
    </div>
  );
}

function App() {
  // 상태 관리
  const [pdfData, setPdfData] = useState([]);       // 파싱된 표본점 데이터 전체 목록
  const [searchTerm, setSearchTerm] = useState(''); // 검색창 입력값
  const searchInputRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);  // 로딩 상태 (JSON 패치)
  const [selectedMapItem, setSelectedMapItem] = useState(null); // 지도 모달용 선택된 표본점 item
  const [startSidewalkEdit, setStartSidewalkEdit] = useState(false); // 지도를 열자마자 인도 맞추기를 시작할지
  const [sidewalks, setSidewalks] = useState(loadSidewalks); // 가로수 표본점별 인도 설정 (이 기기에 저장)

  // 검색어를 한 번에 지우고 바로 새 번호를 입력할 수 있게 한다
  const clearSearch = () => {
    setSearchTerm('');
    searchInputRef.current?.focus();
  };

  const openMap = (item, startEdit = false) => {
    setStartSidewalkEdit(startEdit);
    setSelectedMapItem(item);
  };

  // 지도에서 맞춘 인도 설정을 저장 (null이면 삭제). 기기 저장에 실패하면 false
  const handleSidewalkChange = (item, sidewalk) => {
    const next = { ...loadSidewalks(), ...sidewalks };
    if (sidewalk) next[sidewalkKey(item)] = sidewalk;
    else delete next[sidewalkKey(item)];
    setSidewalks(next);
    return saveSidewalks(next);
  };

  // 컴포넌트 시작 시 public/data.json 정적 데이터 패치
  useEffect(() => {
    fetch('/data.json')
      .then((res) => {
        if (!res.ok) {
          throw new Error('data.json 없음');
        }
        return res.json();
      })
      .then((data) => {
        setPdfData(data);
        setIsLoading(false);
      })
      .catch((err) => {
        console.warn('사전 빌드된 data.json이 감지되지 않았습니다. 가이드 화면으로 진입합니다.', err);
        setPdfData([]);
        setIsLoading(false);
      });
  }, []);

  // 원하는 표본점번호(뒤에서 6자리 또는 전체 표본점번호)를 검색 (검색어가 없으면 빈 배열)
  const cleanSearch = searchTerm.trim();
  const filteredData = cleanSearch
    ? pdfData.filter((item) => {
        const fullId = item.sampleId;
        const last6Digits = fullId.length >= 6 ? fullId.slice(-6) : fullId;

        // 검색어가 전체 표본점번호에 포함되거나, 뒤 6자리에 매칭되는지 확인
        return fullId.includes(cleanSearch) || last6Digits.includes(cleanSearch);
      })
    : [];

  // 검색어 하이라이팅 유틸리티 함수
  const highlightSearchText = (text, highlight) => {
    if (!highlight.trim()) return text;
    const regex = new RegExp(`(${highlight})`, 'gi');
    const parts = text.split(regex);
    return parts.map((part, index) => 
      regex.test(part) ? <span key={index} className="highlight">{part}</span> : part
    );
  };

  return (
    <div className="app-container">
      {/* 고정 상단 헤더 */}
      <header className="app-header">
        <h1>UNIF INDEX 조회</h1>
        <p>도시산림자원조사 표본점 위치 확인</p>
      </header>

      <main className="app-content">
        {/* 1. 데이터를 불러오는 중일 때 */}
        {isLoading && (
          <div className="loading-box">
            <div className="loading-spinner"></div>
            <div className="loading-text">데이터베이스 불러오는 중...</div>
          </div>
        )}

        {/* 2. 데이터가 완전히 없는 경우 - 가이드 화면 노출 */}
        {!isLoading && pdfData.length === 0 && (
          <div className="loading-box">
            <Database size={56} className="setup-icon" />
            <h2 className="setup-title">
              표본점 데이터베이스 빌드 필요
            </h2>
            <div className="setup-steps">
              <p className="setup-steps-title">
                사용 방법 안내
              </p>
              <p>
                1. <strong>프로젝트 폴더</strong> 루트에 <code>2026 전국 인덱스.xlsx</code> 파일이 존재하는지 확인해 주세요.
              </p>
              <p>
                2. 터미널(콘솔) 창에서 아래 명령어를 한 번 실행해 주세요:
                <code className="setup-command">
                  npm run parse
                </code>
              </p>
              <p>
                3. 변환이 완료되면 웹 브라우저를 새로고침(F5) 해주시면 즉시 조회가 시작됩니다!
              </p>
            </div>
            <div className="setup-note">
              <Info size={18} />
              <span>엑셀 데이터를 고속 JSON 데이터베이스로 변환하여 검색합니다.</span>
            </div>
          </div>
        )}

        {/* 3. 데이터가 탑재된 정상 상태 대시보드 */}
        {!isLoading && pdfData.length > 0 && (
          <div className="dashboard-container">
            {/* 실시간 검색창 - 모바일 숫자 패드를 위해 inputMode/pattern 속성 부여 */}
            <div className="search-wrapper">
              <Search className="search-icon" />
              <input 
                ref={searchInputRef}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                className="search-input"
                placeholder="표본점번호 검색 (전체 또는 뒤 6자리)"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onFocus={(e) => e.target.select()} // 이전 번호를 전체 선택해 바로 덮어쓰게 함
              />
              {searchTerm && (
                <button type="button" className="search-clear-btn" onClick={clearSearch} aria-label="검색어 지우기">
                  <X size={22} />
                </button>
              )}
            </div>

            {/* 통계 요약 바 (검색어가 입력되었을 때만 노출) */}
            {searchTerm.trim() && (
              <div className="stats-bar">
                총 {pdfData.length.toLocaleString()}개 표본점 중 {filteredData.length.toLocaleString()}개 검색됨
              </div>
            )}

            {/* 표본점 카드 리스트 */}
            <div className="list-container">
              {!searchTerm.trim() ? (
                <div className="empty-state">
                  <PlotPlan />
                  <p className="empty-title">조회할 표본점번호를 입력하세요.</p>
                  <p className="empty-hint">전체 번호 또는 뒤 6자리를 입력하면 바로 검색됩니다.</p>
                  <InstallButton />
                </div>
              ) : filteredData.length === 0 ? (
                <div className="empty-state">
                  <p className="empty-title">일치하는 표본점이 없습니다.</p>
                  <p className="empty-hint">번호를 다시 확인해 주세요.</p>
                </div>
              ) : (
                filteredData.map((item, idx) => (
                  <div 
                    key={idx} 
                    className={`sample-card ${forestTypeClass(item.type)}`}
                  >
                    {/* 카드 헤더: 라벨과 유형 배지 */}
                    <div className="card-header">
                      <div className="card-id-label">표본점번호</div>
                      <div className="card-type-badge">
                        <ForestTypeSymbol type={item.type} />
                        {item.type}
                      </div>
                    </div>
                    {/* 큰 표본점번호 */}
                    <div className="card-id">
                      {highlightSearchText(item.sampleId, searchTerm)}
                    </div>
                    
                    <div className="address-text-full">{item.address}</div>
                    <div className="address-actions">
                      {/* 카드 내 카카오 실시간 자동차 길안내 버튼 */}
                      <button
                        className="card-route-btn"
                        onClick={() => openKakaoRoute(item)}
                        title="카카오맵으로 자동차 실시간 길안내 시작"
                      >
                        <Navigation size={16} className="route-icon" />
                        <span>카카오 길안내</span>
                      </button>
                      {/* 위성 지도 및 반경 11.3m 위치보기 버튼 */}
                      <button
                        className="location-view-btn"
                        onClick={() => openMap(item)}
                        title="위성 지도 및 반경 11.3m 원 보기"
                      >
                        <MapPin size={17} />
                        <span>위치보기</span>
                      </button>
                    </div>

                    {/* 상세 정보 그리드 영역 - 한 화면에 팝업 없이 모두 표시 */}
                    <div className="card-body-grid">
                      <div className="grid-item">
                        <span className="grid-label">X 좌표</span>
                        <span className="grid-value">{item.coordX}</span>
                      </div>
                      <div className="grid-item">
                        <span className="grid-label">Y 좌표</span>
                        <span className="grid-value">{item.coordY}</span>
                      </div>
                      <SidewalkSection
                        item={item}
                        sidewalk={sidewalks[sidewalkKey(item)]}
                        onOpenMap={() => openMap(item, true)}
                      />
                      <div className="grid-item">
                        <span className="grid-label">조사번호</span>
                        <span className="grid-value survey-id">{item.surveyId}</span>
                      </div>
                      <div className="grid-item">
                        <span className="grid-label">표고</span>
                        <span className="grid-value">{item.elevation ? `${item.elevation}m` : '-'}</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </main>

      {/* 지도 모달 팝업 */}
      {selectedMapItem && (
        <MapModal 
          item={selectedMapItem} 
          sidewalk={sidewalks[sidewalkKey(selectedMapItem)]}
          startSidewalkEdit={startSidewalkEdit}
          onSidewalkChange={(sidewalk) => handleSidewalkChange(selectedMapItem, sidewalk)}
          onClose={() => setSelectedMapItem(null)} 
        />
      )}
    </div>
  );
}

export default App;
