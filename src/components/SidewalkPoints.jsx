import { STREET_TREE_OFFSET_M } from '../utils/sidewalk';
import './SidewalkPoints.css';

// 차도를 바라보고 좌우 20m 지점의 UTM-K 좌표. 현장에서 중심점 좌표는 입력하지 않으므로 표시하지 않는다 (카드와 지도 모달에서 함께 사용)
export default function SidewalkPoints({ points }) {
  const rows = [
    { key: 'left', label: `왼쪽 ${STREET_TREE_OFFSET_M}m`, point: points.left },
    { key: 'right', label: `오른쪽 ${STREET_TREE_OFFSET_M}m`, point: points.right },
  ];

  return (
    <div className="sidewalk-points">
      {rows.map(({ key, label, point }) => (
        <div key={key} className={`sidewalk-point ${key}`}>
          <span className="sidewalk-point-label">{label}</span>
          <span className="sidewalk-point-value">X {Math.round(point.x)}</span>
          <span className="sidewalk-point-value">Y {Math.round(point.y)}</span>
        </div>
      ))}
    </div>
  );
}
