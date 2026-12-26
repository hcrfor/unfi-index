# UNIF INDEX 조회 (unfi-index)

전국 표본점(가로수·마을숲·도시숲·경관숲·학교숲)을 표본점번호로 검색하고, 위성 지도와 카카오 길안내로 위치를 확인하는 모바일 중심 웹앱. React 19 + Vite, JavaScript(TypeScript 아님), 백엔드 없음.

## 명령어

- `npm run dev` : 개발 서버
- `npm run build` : 프로덕션 빌드 (`dist/`, git 제외)
- `npm run lint` : oxlint
- `npm run parse` : 엑셀 → `public/data.json` 재생성 (Python, pandas, openpyxl 필요)

자동 테스트는 없다. 변경 후 `lint`와 `build`를 실행한다.

## 데이터 흐름

`2026 전국 인덱스.xlsx` → `parse-excel.py` → `public/data.json` → `src/App.jsx`가 `/data.json`을 fetch

- `public/data.json`은 생성물이므로 직접 수정하지 않는다. 엑셀을 고치고 `npm run parse`를 실행한 뒤 두 파일을 함께 커밋한다.
- `parse-excel.py`는 오류가 나도 종료 코드 0으로 끝난다. 출력의 `[완료] 총 N개` 문구로 성공을 확인한다.
- 필수 열: 표본점번호, 유형, 주소, 조사번호, 표고, POINT_X, POINT_Y. 선택 열: EPSG4326 (`"위도, 경도"` 문자열).
- JSON의 값은 모두 문자열이고 결측치는 `-`이다.
- 표본점번호는 12자리이며 유일하지 않을 수 있다. React key나 조회 키로 단독 사용하지 않는다.

## 좌표 규칙

- `src/utils/coordinate.js`의 `getDirectExcelCoordinates`가 유일한 좌표 진입점이다.
- 엑셀 EPSG4326 값이 있으면 보정 없이 그대로 쓴다. 과거에 보정을 넣었다가 의도적으로 제거했으므로 오프셋을 다시 추가하지 않는다.
- EPSG4326이 없는 행만 POINT_X/Y(EPSG:5179)를 proj4로 변환한다.
- 지도의 빨간 원은 반경 11.3m이다.
- 가로수 표본점의 중심점은 100m 격자점이라 인도 위가 아닐 수 있다. 조사 지침상 가까운 인도로 중심점을 옮기고, 차도를 바라본 기준으로 좌우 20m 지점을 잡는다.
- 지도 모달에서 인도 두 곳과 차도 한 곳을 탭하면 `src/utils/sidewalk.js`가 UTM-K 평면에서 계산한다. 맞추기를 시작했을 때만 탭을 받고 '저장'을 눌러야 저장한다(지도를 보다가 실수로 저장되는 것을 막기 위함). 탭한 지점은 localStorage에만 저장되고 기기 간에 공유되지 않는다. 원본 격자점 좌표는 바꾸지 않는다. 현장에서는 좌우 좌표만 입력하므로 옮긴 중심점은 지도에 점으로만 보이고 좌표는 표시하지 않는다.

## 지도와 길안내

- `src/utils/mapView.js`: 카카오 지도 SDK(HYBRID)를 먼저 쓰고, SDK가 없거나 실패하면 Leaflet + VWorld 항공사진으로 대체한다. 지도 기능을 바꿀 때는 두 구현을 함께 고친다.
- 카카오 지도 JS 키는 `index.html`에 있으며 브라우저에 공개되는 키다. 카카오 개발자 콘솔에 등록된 도메인에서만 동작한다.
- `openKakaoRoute`는 Android(intent), iOS(URL scheme), PC(웹)로 나뉜다. 카카오내비 SDK의 도메인 인증 오류를 피하려고 URL 방식을 택했다.

## 앱 설치 (PWA)

- `public/manifest.webmanifest`, `public/icons/`, `public/sw.js`로 홈 화면에 단독 앱(standalone)으로 설치된다. 설치 버튼은 `src/components/InstallButton.jsx`, 설치 상태는 `src/utils/install.js`가 맡는다.
- `sw.js`는 같은 도메인 파일만 네트워크 우선으로 받고, 연결이 안 될 때만 저장본을 쓴다. 배포한 내용이 바로 보이도록 캐시 우선으로 바꾸지 않는다.

## 현재 앱에서 쓰지 않는 파일

초기 PDF 방식의 잔재: `parse-pdf.js`, `parse-pdf.py`, `debug-pdfjs.js`, `debug-text.py`, `src/utils/pdfParser.js`, `public/sample_text*.txt`. `App.jsx`의 `pdfData`는 이름만 남은 것이고 내용은 엑셀 데이터다.

## 작업 방식

- UI 문구와 주석은 한국어로 쓴다.
- 현장에서 스마트폰으로 쓰는 앱이므로 UI 변경은 모바일 폭에서 확인한다.
