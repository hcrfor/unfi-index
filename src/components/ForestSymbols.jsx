// 조사 도면의 평면 수관 기호: 숲 유형별 배지 기호와 첫 화면의 표본점 도면

// 24x24 도면 위 수관 배치 [x, y, 반지름]
const TYPE_CROWNS = {
  가로수: [[4.5, 8, 3.2], [12, 8, 3.2], [19.5, 8, 3.2]],
  마을숲: [[12, 12, 6], [4, 18, 2.5], [20, 18, 2.5]],
  도시숲: [[7, 7, 4], [17, 7, 4], [7, 17, 4], [17, 17, 4]],
  경관숲: [[5, 13, 3], [12, 8, 4.2], [19, 13, 3]],
  학교숲: [[4, 4, 2.6], [12, 4, 2.6], [20, 4, 2.6], [4, 12, 2.6], [4, 20, 2.6]],
};

// 수관과 함께 그리는 선: 가로수는 차도, 경관숲은 능선, 학교숲은 건물
const TYPE_LINES = {
  가로수: 'M1 15.5H23M1 21H23',
  경관숲: 'M1 21C6 21 7 17.5 12 17.5S18 21 23 21',
  학교숲: 'M10.5 10.5H21.5V21.5H10.5Z',
};

export function ForestTypeSymbol({ type }) {
  const crowns = TYPE_CROWNS[type];
  if (!crowns) return null;
  return (
    <svg className="forest-symbol" viewBox="0 0 24 24" aria-hidden="true">
      {crowns.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="currentColor" />)}
      {TYPE_LINES[type] && (
        <path d={TYPE_LINES[type]} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      )}
    </svg>
  );
}

// 가장자리가 물결치는 수관 외곽선
function crownPath(cx, cy, r, lobes) {
  const at = (i) => {
    const angle = (i / lobes) * Math.PI * 2;
    return `${(cx + r * Math.cos(angle)).toFixed(1)} ${(cy + r * Math.sin(angle)).toFixed(1)}`;
  };
  const arc = (r * Math.sin(Math.PI / lobes) * 1.15).toFixed(1);
  const arcs = Array.from({ length: lobes }, (_, i) => `A${arc} ${arc} 0 0 1 ${at(i + 1)}`);
  return `M${at(0)}${arcs.join('')}Z`;
}

// 도면 위 나무 [x, y, 수관 반지름, 물결 수, 색상 클래스]
const PLAN_TREES = [
  [88, 82, 30, 11, 'type-city'],
  [146, 58, 20, 9, 'type-scenic'],
  [192, 96, 25, 10, 'type-village'],
  [78, 150, 23, 9, 'type-school'],
  [134, 186, 29, 11, 'type-city'],
  [188, 176, 17, 8, 'type-street'],
];

/** 반경 11.3m 원형 표본점을 위에서 내려다본 도면 */
export function PlotPlan() {
  return (
    <svg className="plot-plan" viewBox="0 0 260 260" role="img" aria-label="반경 11.3m 원형 표본점 도면">
      {PLAN_TREES.map(([x, y, r, lobes, typeClass]) => (
        <g key={`${x}-${y}`} className={`plan-tree ${typeClass}`}>
          <path d={crownPath(x, y, r, lobes)} />
          <circle cx={x} cy={y} r="2.5" />
        </g>
      ))}
      <circle className="plan-boundary" cx="130" cy="130" r="112" />
      <path className="plan-center" d="M130 120V140M120 130H140" />
      <path className="plan-radius" d="M130 130H242" />
      <text className="plan-label" x="212" y="146" textAnchor="middle">11.3m</text>
    </svg>
  );
}
