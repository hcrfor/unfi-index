import { STREET_TREE_OFFSET_M } from '../utils/sidewalk';
import './SidewalkPoints.css';

// 인도 기준으로 계산한 중심점과 좌우 지점의 UTM-K 좌표 (카드와 지도 모달에서 함께 사용)
export default function SidewalkPoints({ points }) {
  const rows = [
    { key: 'left', label: `왼쪽 ${STREET_TREE_OFFSET_M}m`, point: points.left },
    { key: 'center', label: '옮긴 중심점', point: points.center },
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
