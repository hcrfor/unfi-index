// 유형별 색상은 index.css의 --type-* 변수를 사용한다
const TYPE_CLASSES = {
  가로수: 'type-street',
  마을숲: 'type-village',
  도시숲: 'type-city',
  경관숲: 'type-scenic',
  학교숲: 'type-school',
};

export function forestTypeClass(type) {
  return TYPE_CLASSES[type] ?? '';
}
