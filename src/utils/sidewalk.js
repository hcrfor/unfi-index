// 가로수 표본점의 인도 기준 좌표 계산과 저장. 모든 계산은 UTM-K(m) 평면에서 한다.

export const STREET_TREE_OFFSET_M = 20;

const MIN_SIDEWALK_GAP_M = 5; // 인도 위 두 점의 최소 간격 (가까우면 방향 오차가 커짐)
const MIN_ROAD_GAP_M = 1;     // 차도 지점과 인도 선의 최소 거리
const STORAGE_KEY = 'unfi-index.sidewalk.v1';

export function isStreetTree(item) {
  return item?.type === '가로수';
}

/** 인도 위 두 번째 점이 방향을 정하기에 충분히 떨어져 있는지 확인. 문제가 있으면 안내 문구를 반환 */
export function checkSidewalkGap(a, b) {
  return Math.hypot(b.x - a.x, b.y - a.y) < MIN_SIDEWALK_GAP_M
    ? `두 점이 너무 가깝습니다. ${MIN_SIDEWALK_GAP_M}m 이상 떨어진 인도를 탭하세요.`
    : null;
}

/**
 * 인도 위 두 점(a, b)과 차도 위 한 점(road)으로 조사 좌표를 계산한다.
 * - center: 격자점에서 가장 가까운 인도 선 위의 점 (옮긴 중심점)
 * - left / right: 차도를 바라보고 섰을 때 center에서 왼쪽 / 오른쪽 20m 지점
 * - movedM: 격자점에서 옮긴 거리
 * 계산할 수 없으면 null
 */
export function computeSidewalkPoints(grid, { a, b, road }) {
  if (checkSidewalkGap(a, b)) return null;

  const length = Math.hypot(b.x - a.x, b.y - a.y);
  const ux = (b.x - a.x) / length;
  const uy = (b.y - a.y) / length;

  // 격자점에서 인도 선에 내린 수선의 발
  const along = (grid.x - a.x) * ux + (grid.y - a.y) * uy;
  const center = { x: a.x + along * ux, y: a.y + along * uy };

  // 양수면 a→b 방향의 왼쪽에 차도가 있다
  const roadSide = ux * (road.y - a.y) - uy * (road.x - a.x);
  if (Math.abs(roadSide) < MIN_ROAD_GAP_M) return null;

  // 차도가 a→b의 왼쪽이면, 차도를 바라볼 때 오른손 방향이 a→b
  const s = roadSide > 0 ? 1 : -1;
  const dx = ux * s * STREET_TREE_OFFSET_M;
  const dy = uy * s * STREET_TREE_OFFSET_M;

  return {
    center,
    left: { x: center.x - dx, y: center.y - dy },
    right: { x: center.x + dx, y: center.y + dy },
    movedM: Math.hypot(center.x - grid.x, center.y - grid.y),
  };
}

// 표본점번호는 중복될 수 있어 조사번호와 함께 키로 쓴다
export function sidewalkKey(item) {
  return `${item.sampleId}|${item.surveyId}`;
}

/** 이 기기에 저장된 인도 설정 전체를 읽는다 */
export function loadSidewalks() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

/** 저장에 성공하면 true (사생활 보호 모드 등에서는 실패할 수 있음) */
export function saveSidewalks(sidewalks) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sidewalks));
    return true;
  } catch {
    return false;
  }
}
