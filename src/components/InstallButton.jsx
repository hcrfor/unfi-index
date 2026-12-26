import { useState } from 'react';
import { Download, EllipsisVertical, Share } from 'lucide-react';
import { promptInstall, useInstallMode } from '../utils/install';
import './InstallButton.css';

/** 첫 화면의 앱 설치 버튼. 이미 앱으로 열었으면 표시하지 않는다 */
export default function InstallButton() {
  const mode = useInstallMode();
  const [guideOpen, setGuideOpen] = useState(false);
  if (mode === 'hidden') return null;

  const hasPrompt = mode === 'prompt';
  const showGuide = guideOpen && !hasPrompt;

  return (
    <div className="install-area">
      <button
        type="button"
        className="install-btn"
        onClick={hasPrompt ? promptInstall : () => setGuideOpen((open) => !open)}
        aria-expanded={hasPrompt ? undefined : showGuide}
      >
        <img className="install-btn-icon" src="/favicon.svg" alt="" />
        <span className="install-btn-text">
          <span className="install-btn-title">앱으로 설치하기</span>
          <span className="install-btn-sub">홈 화면에서 바로 열기</span>
        </span>
        <Download size={24} aria-hidden="true" />
      </button>

      {showGuide && (
        <div className="install-guide">
          {mode === 'ios' ? (
            <ol>
              <li>브라우저의 공유 버튼<Share size={18} aria-hidden="true" />을 누르세요.</li>
              <li>‘홈 화면에 추가’를 누르세요.</li>
              <li>오른쪽 위 ‘추가’를 누르세요.</li>
            </ol>
          ) : (
            <ol>
              <li>브라우저 메뉴<EllipsisVertical size={18} aria-hidden="true" />를 여세요.</li>
              <li>‘앱 설치’ 또는 ‘홈 화면에 추가’를 누르세요.</li>
            </ol>
          )}
          <p>
            카카오톡 등 다른 앱 안에서 열었다면 {mode === 'ios' ? 'Safari' : 'Chrome'}에서 이 주소를 다시 열어 주세요.
          </p>
        </div>
      )}
    </div>
  );
}
