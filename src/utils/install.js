// 핸드폰 홈 화면에 단독 앱으로 설치하는 기능 (Android는 설치 창, iPhone은 공유 메뉴 안내)
import { useSyncExternalStore } from 'react';

const ua = navigator.userAgent;
// iPadOS는 Mac으로 표시되므로 터치 여부로 구분한다
const isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isAndroid = /Android/i.test(ua);

let promptEvent = null;
let installed = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const listeners = new Set();
const notify = () => listeners.forEach((listener) => listener());

// 화면이 그려지기 전에 이벤트가 올 수 있어 모듈을 읽을 때 바로 등록한다
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  promptEvent = event;
  notify();
});
window.addEventListener('appinstalled', () => {
  promptEvent = null;
  installed = true;
  notify();
});

function getMode() {
  if (installed) return 'hidden';
  if (promptEvent) return 'prompt';
  if (isIOS) return 'ios';
  if (isAndroid) return 'android';
  return 'hidden';
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** 'prompt'(설치 창 가능) | 'ios' | 'android'(직접 추가 안내) | 'hidden'(이미 설치했거나 PC) */
export function useInstallMode() {
  return useSyncExternalStore(subscribe, getMode);
}

/** 브라우저 설치 창을 연다. 한 이벤트로는 한 번만 열 수 있다 */
export async function promptInstall() {
  const event = promptEvent;
  if (!event) return;
  promptEvent = null;
  try {
    await event.prompt();
    await event.userChoice;
  } catch (error) {
    console.warn('설치 창을 열지 못했습니다.', error);
  }
  notify();
}

export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((error) => {
      console.warn('서비스 워커를 등록하지 못했습니다.', error);
    });
  });
}
